import os, json, tempfile, threading, sqlite3
from pathlib import Path
from contextlib import closing
import requests
from backend.cloud_support import connect, ai_post
from fastapi import FastAPI, UploadFile, File, HTTPException, Request, Response, Depends
import hashlib, hmac, secrets, time, re
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from fastapi import Form
from collections import defaultdict, deque
from io import BytesIO
from PIL import Image
import base64
from fastapi.responses import JSONResponse, StreamingResponse
# Load speech engine only when needed.

ROOT = Path(__file__).resolve().parent.parent
DB = Path(os.getenv('TATLAN_DB',str(Path(__file__).with_name('tatlan.db'))))
if os.getenv('CLOUD_MODE')=='1' and not all(os.getenv(k) for k in ('DATABASE_URL','GEMINI_API_KEY')):
    raise RuntimeError('Set DATABASE_URL and GEMINI_API_KEY before cloud startup')
app = FastAPI(title='TatLan API')
lock = threading.Lock()
model = None
with closing(connect(DB)) as db:
    db.execute('CREATE TABLE IF NOT EXISTS proposals (id INTEGER PRIMARY KEY, draft TEXT NOT NULL)')
    db.execute('CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, phone TEXT UNIQUE, password TEXT NOT NULL, profile TEXT NOT NULL)')
    db.execute('CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL)')
    if os.getenv('DATABASE_URL'): db.execute('ALTER TABLE proposals ADD COLUMN IF NOT EXISTS owner TEXT')
    elif 'owner' not in [r[1] for r in db.execute('PRAGMA table_info(proposals)')]: db.execute('ALTER TABLE proposals ADD COLUMN owner TEXT')
    db.commit()

class Profile(BaseModel):
    name: str = Field(min_length=2,max_length=100)
    phone: str = Field(pattern=r'^09[0-9]{9}$')
    region: str = Field(min_length=1,max_length=100)
    township: str = Field(min_length=1,max_length=100)
    ward: str = Field(min_length=1,max_length=100)
    role: str = Field(pattern=r'^(seeker|supporter)$')
    badges: list[str] = Field(default_factory=list,max_length=20)

class Signup(Profile):
    password: str = Field(min_length=8,max_length=128)

class Login(BaseModel):
    phone: str
    password: str = Field(max_length=128)
    remember: bool = False

def digest(password, salt):
    return hashlib.pbkdf2_hmac('sha256',password.encode(),bytes.fromhex(salt),600000).hex()

def token_hash(token):
    return hashlib.sha256(token.encode()).hexdigest()

def current(request: Request):
    token=request.cookies.get('tatlan_session','')
    with closing(connect(DB)) as db:
        row=db.execute('SELECT users.profile FROM sessions JOIN users ON users.id=sessions.user_id WHERE token=? AND expires>?',(token_hash(token),int(time.time()))).fetchone()
    if not row: raise HTTPException(401,'Please sign in')
    return json.loads(row[0])

def session(request, response, uid, remember):
    token=secrets.token_urlsafe(32); ttl=2592000 if remember else 86400
    with closing(connect(DB)) as db:
        db.execute('DELETE FROM sessions WHERE expires<=? OR token=?',(int(time.time()),token_hash(request.cookies.get('tatlan_session',''))))
        db.execute('INSERT INTO sessions VALUES (?,?,?)',(token_hash(token),uid,int(time.time())+ttl)); db.commit()
    response.set_cookie('tatlan_session',token,httponly=True,samesite='strict',secure=os.getenv('COOKIE_SECURE')=='1',max_age=ttl if remember else None)

@app.post('/api/auth/register')
def register(body: Signup, request: Request, response: Response):
    throttle("register:"+request.client.host,5)
    uid=secrets.token_hex(16); salt=secrets.token_hex(16)
    profile=body.model_dump(exclude={'password'}); profile.update(id=uid,phoneRaw=body.phone)
    try:
        with closing(connect(DB)) as db:
            db.execute('INSERT INTO users VALUES (?,?,?,?)',(uid,body.phone,salt+':'+digest(body.password,salt),json.dumps(profile))); db.commit()
    except sqlite3.IntegrityError: raise HTTPException(409,'Phone already registered')
    session(request,response,uid,True); return profile

@app.post('/api/auth/login')
def login(body: Login, request: Request, response: Response):
    throttle("login:"+request.client.host,10)
    with closing(connect(DB)) as db:
        row=db.execute('SELECT id,password,profile FROM users WHERE phone=?',(body.phone,)).fetchone()
    salt,expected=row[1].split(':') if row else ('00'*16,'00'*32)
    valid=hmac.compare_digest(digest(body.password,salt),expected)
    if not row or not valid: raise HTTPException(401,'Invalid phone or password')
    session(request,response,row[0],body.remember); return json.loads(row[2])

@app.get('/api/auth/me')
def me(user=Depends(current)): return user

@app.post('/api/auth/logout')
def logout(request: Request,response: Response):
    with closing(connect(DB)) as db:
        db.execute('DELETE FROM sessions WHERE token=?',(token_hash(request.cookies.get('tatlan_session','')),)); db.commit()
    response.delete_cookie('tatlan_session'); return {'ok':True}

@app.put('/api/auth/me')
def update_profile(body: Profile,user=Depends(current)):
    profile=body.model_dump(); profile.update(id=user['id'],phoneRaw=body.phone)
    try:
        with closing(connect(DB)) as db:
            db.execute('UPDATE users SET phone=?,profile=? WHERE id=?',(body.phone,json.dumps(profile),user['id'])); db.commit()
    except sqlite3.IntegrityError: raise HTTPException(409,'Phone already registered')
    return profile

@app.get('/api/health')
def health():
    return {'status':'ok'}

@app.get('/api/ai/status')
def ai_status(user=Depends(current)):
    if os.getenv('GEMINI_API_KEY'): return {'ollama':True,'installed':True,'model':os.getenv('GEMINI_MODEL','gemini-2.5-flash')}
    try:
        r=requests.get(os.getenv('OLLAMA_URL','http://127.0.0.1:11434')+'/api/tags',timeout=5); r.raise_for_status()
        names=[x.get('name') for x in r.json().get('models',[])]
        return {'ollama':True,'model':os.getenv('OLLAMA_MODEL','qwen2.5:3b'),'installed':os.getenv('OLLAMA_MODEL','qwen2.5:3b') in names}
    except requests.RequestException:
        return {'ollama':False,'installed':False}

@app.post('/api/transcribe')
def transcribe(audio: UploadFile = File(...), user=Depends(current)):
    global model
    if os.getenv('CLOUD_MODE')=='1' and os.getenv('ENABLE_CLOUD_VOICE')!='1':
        raise HTTPException(503,'Cloud voice requires a speech-enabled server; type your idea for now.')
    throttle("voice:"+user["id"],4)
    data = audio.file.read(30*1024*1024+1)
    if not data or len(data)>30*1024*1024:
        raise HTTPException(400,'Empty audio or exceeds 30 MB')
    with tempfile.NamedTemporaryFile(delete=False, suffix='.webm') as f:
        f.write(data); path=f.name
    try:
        with lock:
            if model is None:
                from faster_whisper import WhisperModel
                model=WhisperModel(os.getenv('WHISPER_MODEL','medium'),device='cpu',compute_type='int8')
            # Decode ourselves to avoid incompatible PyAV metadata_errors keyword.
            import av
            import numpy as np
            resampler = av.AudioResampler(format='s16', layout='mono', rate=16000)
            parts = []
            with av.open(path, mode='r') as container:
                for frame in container.decode(audio=0):
                    for out in resampler.resample(frame):
                        parts.append(out.to_ndarray().reshape(-1))
                        if len(parts)>20000: raise HTTPException(400, "Audio too long")
                for out in resampler.resample(None):
                    parts.append(out.to_ndarray().reshape(-1))
            if not parts:
                raise HTTPException(400, 'No audio detected')
            samples = np.concatenate(parts).astype(np.float32) / 32768.0
            if len(samples)>16000*125: raise HTTPException(400,'Audio exceeds two minutes')
            segments,_=model.transcribe(samples,language='my',task='transcribe',beam_size=3,vad_filter=True,condition_on_previous_text=False)
            chunks=[{'start':s.start,'end':s.end,'text':s.text.strip()} for s in segments]
        return {'text':' '.join(c['text'] for c in chunks),'chunks':chunks}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500,'Transcription failed: '+str(e)) from e
    finally:
        os.unlink(path)

class Idea(BaseModel):
    idea: str = Field(min_length=1,max_length=12000)
    category: str = Field(max_length=200)
    amount: int = Field(gt=0,le=100000000000)
    tools: str = Field(max_length=2000)
    language: str = 'my'

@app.post('/api/analyze')
def analyze(body: Idea,user=Depends(current)):
    throttle('ai:'+user['id'],6)
    prompt = ('Write a short business proposal from the data only. '
              'Return JSON strings: title, plan, use, milestone. '
              'One short sentence per field. Do not invent facts. '
              'Missing facts: မဖော်ပြထားပါ / Not mentioned. Language: '
              + ('Burmese' if body.language == 'my' else 'English')
              + '. Data: ' + body.model_dump_json())
    try:
        r = ai_post(os.getenv('OLLAMA_URL','http://127.0.0.1:11434')+'/api/generate',
            json={'model':os.getenv('OLLAMA_MODEL','qwen2.5:3b'), 'prompt':prompt,
                  'stream':False, 'format':{'type':'object','properties':{k:{'type':'string'} for k in ('title','plan','use','milestone')},'required':['title','plan','use','milestone']}, 'keep_alive':'10m',
                  'options':{'num_ctx':4096,'num_predict':768,'temperature':0.1}},
            timeout=(10,300))
        r.raise_for_status()
        d = json.loads(r.json()['response'])
        keys = ('title','plan','use','milestone')
        if not isinstance(d,dict) or any(not isinstance(d.get(k),str) or not d[k].strip() for k in keys):
            raise ValueError('Incomplete AI draft')
        vals = [d[k].strip() for k in keys]
        return {'draft':[vals[0],body.category,vals[1],f'{body.amount:,} MMK',body.tools or '—',vals[2],vals[3]]}
    except requests.exceptions.Timeout:
        raise HTTPException(504,'AI timed out. Please retry.')
    except requests.exceptions.ConnectionError:
        raise HTTPException(503,'Ollama is not running or unreachable.')
    except (ValueError, KeyError, TypeError):
        raise HTTPException(502,'AI returned an incomplete draft. Please retry.')
    except requests.exceptions.RequestException:
        raise HTTPException(502,'Ollama request failed. Check Ollama and the installed model.')

class Proposal(BaseModel):
    draft: list[str] = Field(min_length=7,max_length=7)

@app.post('/api/proposals')
def publish(body: Proposal,user=Depends(current)):
    if any(len(x)>12000 for x in body.draft) or not body.draft[0].strip():
        raise HTTPException(400,'Invalid proposal')
    with closing(connect(DB)) as db:
        cur=db.execute('INSERT INTO proposals(draft,owner) VALUES (?,?)',(json.dumps(body.draft,ensure_ascii=False),user['id'])); db.commit()
        return {'id':cur.lastrowid}

@app.get('/api/proposals')
def proposals(user=Depends(current)):
    with closing(connect(DB)) as db:
        return [{'id':i,'draft':json.loads(d)} for i,d in db.execute('SELECT id,draft FROM proposals WHERE owner=? ORDER BY id DESC',(user['id'],))]



with closing(connect(DB)) as db:
    db.executescript("""CREATE TABLE IF NOT EXISTS offers(id INTEGER PRIMARY KEY, proposal INTEGER, sender TEXT, owner TEXT, message TEXT, status TEXT DEFAULT 'pending');
    CREATE TABLE IF NOT EXISTS stories(id INTEGER PRIMARY KEY, owner TEXT, title TEXT, lesson TEXT, category INTEGER, photo TEXT);
    CREATE TABLE IF NOT EXISTS bookmarks(owner TEXT, story INTEGER, PRIMARY KEY(owner,story));
    CREATE TABLE IF NOT EXISTS notifications(id INTEGER PRIMARY KEY, owner TEXT, message TEXT, seen INTEGER DEFAULT 0);""")
    db.commit()

@app.middleware('http')
async def guard(request: Request, call_next):
    if request.method in ('POST','PUT','DELETE','PATCH'):
        origin=request.headers.get('origin')
        from urllib.parse import urlsplit
        if origin and urlsplit(origin).netloc != request.headers.get('host'):
            return JSONResponse({'detail':'Cross-origin write denied'},403)
    response=await call_next(request)
    response.headers['X-Content-Type-Options']='nosniff'
    response.headers['Referrer-Policy']='same-origin'
    response.headers['X-Frame-Options']='DENY'
    return response

limits=defaultdict(deque)
limit_lock=threading.Lock()
def throttle(key, maximum=10):
    now=time.monotonic()
    with limit_lock:
        q=limits[key]
        while q and q[0]<now-60: q.popleft()
        if len(q)>=maximum: raise HTTPException(429,'Please wait before retrying')
        q.append(now)

def notify(db,owner,message):
    db.execute('INSERT INTO notifications(owner,message) VALUES (?,?)',(owner,message))

@app.get('/api/community')
def community():
    with closing(connect(DB)) as db:
        rows=db.execute('SELECT p.id,p.draft FROM proposals p JOIN users u ON u.id=p.owner ORDER BY p.id DESC LIMIT 200').fetchall()
        return [{'id':i,'draft':json.loads(d)} for i,d in rows]

class Offer(BaseModel):
    message:str=Field(min_length=2,max_length=2000)
@app.post('/api/community/{pid}/offers')
def offer(pid:int,body:Offer,user=Depends(current)):
    throttle('offer:'+user['id'])
    with closing(connect(DB)) as db:
        row=db.execute('SELECT owner FROM proposals WHERE id=?',(pid,)).fetchone()
        if not row or not row[0]: raise HTTPException(404,'Proposal not found')
        if row[0]==user['id']: raise HTTPException(400,'Cannot support your own proposal')
        cur=db.execute('INSERT INTO offers(proposal,sender,owner,message) VALUES (?,?,?,?)',(pid,user['id'],row[0],body.message))
        notify(db,row[0],'New support offer for proposal #'+str(pid)); db.commit(); return {'id':cur.lastrowid}
@app.get('/api/offers')
def offers(user=Depends(current)):
    with closing(connect(DB)) as db:
        return [dict(zip(('id','proposal','message','status','incoming'),(i,p,m,s,o==user['id']))) for i,p,m,s,o in db.execute('SELECT id,proposal,message,status,owner FROM offers WHERE owner=? OR sender=? ORDER BY id DESC',(user['id'],user['id']))]
class Decision(BaseModel):
    status:str=Field(pattern='^(accepted|declined)$')
@app.put('/api/offers/{oid}')
def decide(oid:int,body:Decision,user=Depends(current)):
    with closing(connect(DB)) as db:
        row=db.execute("SELECT sender FROM offers WHERE id=? AND owner=? AND status='pending'",(oid,user['id'])).fetchone()
        if not row: raise HTTPException(404,'Pending offer not found')
        db.execute('UPDATE offers SET status=? WHERE id=?',(body.status,oid)); notify(db,row[0],'Support offer '+body.status); db.commit(); return {'ok':True}
@app.get('/api/stories')
def stories():
    with closing(connect(DB)) as db:
        return [dict(zip(('id','title','lesson','category','photo'),r)) for r in db.execute('SELECT id,title,lesson,category,photo FROM stories ORDER BY id DESC LIMIT 100')]
@app.post('/api/stories')
def story(heading:str=Form(...),lesson:str=Form(...),category:int=Form(...),photo:UploadFile|None=File(None),user=Depends(current)):
    throttle('story:'+user['id'])
    if not heading.strip() or len(heading)>150 or not lesson.strip() or len(lesson)>5000 or category not in range(5): raise HTTPException(400,'Invalid story')
    encoded=None
    if photo and photo.filename:
        raw=photo.file.read(5*1024*1024+1)
        if len(raw)>5*1024*1024: raise HTTPException(400,'Photo exceeds 5 MB')
        try:
            im=Image.open(BytesIO(raw)); im.thumbnail((1200,1200)); out=BytesIO(); im.convert('RGB').save(out,'JPEG',quality=80); encoded='data:image/jpeg;base64,'+base64.b64encode(out.getvalue()).decode()
        except Exception: raise HTTPException(400,'Invalid photo')
    with closing(connect(DB)) as db:
        cur=db.execute('INSERT INTO stories(owner,title,lesson,category,photo) VALUES (?,?,?,?,?)',(user['id'],heading,lesson,category,encoded)); db.commit(); return {'id':cur.lastrowid}
@app.get('/api/bookmarks')
def bookmarks(user=Depends(current)):
    with closing(connect(DB)) as db: return [r[0] for r in db.execute('SELECT story FROM bookmarks WHERE owner=?',(user['id'],))]
@app.post('/api/bookmarks/{sid}')
def bookmark(sid:int,user=Depends(current)):
    with closing(connect(DB)) as db:
        if not db.execute('SELECT 1 FROM stories WHERE id=?',(sid,)).fetchone(): raise HTTPException(404,'Story not found')
        cur=db.execute('DELETE FROM bookmarks WHERE owner=? AND story=?',(user['id'],sid)); saved=not cur.rowcount
        if saved: db.execute('INSERT INTO bookmarks VALUES (?,?)',(user['id'],sid))
        db.commit(); return {'saved':saved}
@app.get('/api/notifications')
def notifications(user=Depends(current)):
    with closing(connect(DB)) as db: return [dict(zip(('id','message','seen'),r)) for r in db.execute('SELECT id,message,seen FROM notifications WHERE owner=? ORDER BY id DESC LIMIT 100',(user['id'],))]
@app.post('/api/notifications/read')
def read_notifications(user=Depends(current)):
    with closing(connect(DB)) as db: db.execute('UPDATE notifications SET seen=1 WHERE owner=?',(user['id'],)); db.commit(); return {'ok':True}
class PlannerIdea(BaseModel):
    idea: str = Field(min_length=1,max_length=1800)
    language: str = 'my'
    context: str = Field(default='',max_length=3000)

@app.post('/api/planner/voice')
def planner_voice(request: Request, audio: UploadFile = File(...), user=Depends(current)):
    return transcribe(audio, user)

@app.post('/api/planner/draft')
def planner_draft(body: PlannerIdea, request: Request, user=Depends(current)):
    throttle('planner:'+user['id'],6)
    keys=('title','story','milestone')
    prompt='Write a concise business campaign draft in '+('Burmese' if body.language=='my' else 'English')+'. Use only supplied facts; do not invent costs or claims. Return JSON title, story, milestone. Title max 60 characters. Story max 500 characters. Milestone is a suggested first step. Input: '+body.model_dump_json()
    try:
        response=ai_post(os.getenv('OLLAMA_URL','http://127.0.0.1:11434')+'/api/generate',json={'model':os.getenv('OLLAMA_MODEL','qwen2.5:3b'),'prompt':prompt,'stream':False,'format':{'type':'object','properties':{k:{'type':'string'} for k in keys},'required':list(keys)},'keep_alive':'10m','options':{'num_ctx':2048,'num_predict':512,'temperature':0.1}},timeout=(10,300))
        response.raise_for_status()
        result=json.loads(response.json()['response'])
        if any(not isinstance(result.get(k),str) or not result[k].strip() for k in keys): raise ValueError('Incomplete draft')
        return {k:result[k].strip()[:(90 if k=='title' else 1800)] for k in keys}
    except requests.Timeout: raise HTTPException(504,'AI timed out; retry.')
    except requests.RequestException: raise HTTPException(503,'Ollama unavailable; check model and server.')
    except (ValueError,KeyError,TypeError,AttributeError): raise HTTPException(502,'Incomplete AI response; retry.')

with closing(connect(DB)) as db:
    db.executescript("CREATE TABLE IF NOT EXISTS workspace(owner TEXT PRIMARY KEY, state TEXT NOT NULL); CREATE TABLE IF NOT EXISTS mentor_messages(id INTEGER PRIMARY KEY, owner TEXT, role TEXT, content TEXT);")
    db.commit()

@app.get('/api/workspace')
def workspace(user=Depends(current)):
    with closing(connect(DB)) as db:
        row=db.execute('SELECT state FROM workspace WHERE owner=?',(user['id'],)).fetchone()
    return json.loads(row[0]) if row else None

@app.put('/api/workspace')
def save_workspace(state: dict, user=Depends(current)):
    raw=json.dumps(state,ensure_ascii=False)
    if len(raw.encode())>12_000_000: raise HTTPException(413,'Workspace too large')
    with closing(connect(DB)) as db:
        db.execute('INSERT INTO workspace VALUES (?,?) ON CONFLICT(owner) DO UPDATE SET state=excluded.state',(user['id'],raw)); db.commit()
    return {'ok':True}

class MentorQuestion(BaseModel):
    message: str = Field(min_length=1,max_length=3000)
    language: str = 'my'

@app.get('/api/mentor/chat')
def mentor_history(user=Depends(current)):
    with closing(connect(DB)) as db:
        return [{'role':r,'content':c} for r,c in db.execute('SELECT role,content FROM mentor_messages WHERE owner=? ORDER BY id',(user['id'],))]

@app.delete('/api/mentor/chat')
def mentor_clear(user=Depends(current)):
    with closing(connect(DB)) as db:
        db.execute('DELETE FROM mentor_messages WHERE owner=?',(user['id'],)); db.commit()
    return {'ok':True}

# Keep the mentor independent of the proposal model settings.
def mentor_prompt(body):
    if body.language == 'my':
        return ('သင်သည် TatLan ၏ အသေးစားစီးပွားရေး အကြံပေးဖြစ်သည်။ '
                'မေးခွန်းကို မြန်မာလို ရှင်းရှင်းလင်းလင်း ဖြေပါ။ လက်တွေ့လုပ်နိုင်သော အဆင့် ၃ ဆင့်ပေးပါ။ '
                'စာကြောင်းများ မထပ်ပါနှင့်။ ဈေးနှုန်းအတိအကျ မသိလျှင် မခန့်မှန်းပါနှင့်။ '
                'ဥပမာ - အွန်လိုင်းဆိုင်စရန် ပစ္စည်းအမျိုးအစားရွေးပါ။ ကုန်ကျစရိတ်တွက်ပါ။ ဖောက်သည်အနည်းငယ်နှင့် စမ်းရောင်းပါ။ '
                'Answer the actual question, not the example. Use simple Burmese; English business terms are allowed.')
    return 'You are TatLan business mentor. Answer the actual question in English with three practical steps. Label estimates and risks; never invent prices or guarantee profit.'

def mentor_valid(answer):
    import re
    compact=re.sub(r'\s+', '', answer)
    if len(compact)<12: return False
    # Detect repeated phrases even in Burmese text without word spaces.
    if re.search(r'(.{4,40}?)\1{2,}', compact): return False
    return True

def mentor_generate(body,user):
    # Use only previous user questions, not potentially corrupt AI answers.
    with closing(connect(DB)) as db:
        rows=db.execute("SELECT content FROM mentor_messages WHERE owner=? AND role='user' ORDER BY id DESC LIMIT 2",(user['id'],)).fetchall()
    context='\n'.join(c[:300] for (c,) in reversed(rows))
    messages=[{'role':'system','content':mentor_prompt(body)}, {'role':'user','content':('Earlier questions (context only):\n'+context+'\nCurrent question: ' if context else '')+body.message}]
    url=os.getenv('OLLAMA_URL','http://127.0.0.1:11434')+'/api/chat'
    for attempt in range(2):
        r=ai_post(url,json={'model':os.getenv('MENTOR_MODEL',os.getenv('OLLAMA_MODEL','qwen2.5:3b')),'messages':messages,'stream':False,'keep_alive':'30m','options':{'num_ctx':4096,'num_predict':512,'temperature':0.35 if attempt==0 else 0.55,'repeat_penalty':1.18,'repeat_last_n':256,'top_p':0.9}},timeout=(10,180))
        r.raise_for_status(); obj=r.json(); answer=obj['message']['content'].strip()
        if mentor_valid(answer) and obj.get('done_reason')!='length':
            with closing(connect(DB)) as db:
                db.executemany('INSERT INTO mentor_messages(owner,role,content) VALUES (?,?,?)',[(user['id'],'user',body.message),(user['id'],'assistant',answer)]); db.commit()
            return answer
        messages[0]['content']+=' Keep the answer short. Avoid repeating any phrase. Use at most three short sentences.'
    raise ValueError('AI produced repetitive or incomplete text')

@app.post('/api/mentor/chat')
def mentor_chat(body: MentorQuestion,user=Depends(current)):
    throttle('mentor:'+user['id'],6)
    try: return {'reply':mentor_generate(body,user)}
    except requests.Timeout: raise HTTPException(504,'AI timed out; retry.')
    except (requests.RequestException,ValueError,KeyError,TypeError,sqlite3.Error): raise HTTPException(502,'AI response could not be verified; try a shorter question or English.')

@app.post('/api/mentor/stream')
def mentor_stream(body: MentorQuestion,user=Depends(current)):
    throttle('mentor:'+user['id'],6)
    def event(**data): return json.dumps(data,ensure_ascii=False)+'\n'
    def generate():
        try:
            # Buffer before display so rejected answers never appear in chat.
            answer=mentor_generate(body,user)
            yield event(delta=answer)
            yield event(done=True)
        except (requests.RequestException,ValueError,KeyError,TypeError,sqlite3.Error):
            yield event(error='AI အဖြေ မပြည့်စုံပါ။ မေးခွန်းတိုတို သို့မဟုတ် English ဖြင့် ပြန်မေးပါ။' if body.language=='my' else 'AI response incomplete. Try a shorter question.')
    return StreamingResponse(generate(),media_type='application/x-ndjson',headers={'Cache-Control':'no-cache','X-Accel-Buffering':'no'})

app.mount('/',StaticFiles(directory=ROOT/'frontend',html=True),name='frontend')
