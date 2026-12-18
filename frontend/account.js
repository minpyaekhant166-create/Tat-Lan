let account=null, syncQueue=Promise.resolve(), mentorBusy=false, mentorMessages=[], mentorLoaded=false, accountReady=false;
const themePreferenceKey='tatlan-theme';
function readThemePreference(){
  try{return localStorage.getItem(themePreferenceKey);}
  catch(error){console.warn('Unable to read the TatLan theme preference.',error);return null;}
}
function saveThemePreference(theme){
  try{localStorage.setItem(themePreferenceKey,theme);}
  catch(error){console.warn('Unable to save the TatLan theme preference.',error);}
}
function currentTheme(){return document.documentElement.dataset.theme==='dark'?'dark':'light';}
function themeLabel(){
  const dark=currentTheme()==='dark',english=dark?'Switch to light mode':'Switch to dark mode';
  return accountReady?T(english,dark?'အလင်းပုံစံသို့ ပြောင်းရန်':'အမှောင်ပုံစံသို့ ပြောင်းရန်'):english;
}
function themeButton(className='theme-toggle'){
  const dark=currentTheme()==='dark',label=themeLabel();
  return `<button type="button" class="${className}" data-a="theme" aria-label="${label}" aria-pressed="${dark}" title="${label}">${icon(dark?'sun':'moon')}</button>`;
}
function refreshThemeButtons(){
  const dark=currentTheme()==='dark',label=themeLabel();
  document.querySelectorAll('.theme-toggle').forEach(button=>{
    button.setAttribute('aria-label',label);
    button.setAttribute('aria-pressed',String(dark));
    button.title=label;
    button.innerHTML=icon(dark?'sun':'moon');
  });
  lucide.createIcons();
}
function toggleTheme(){
  const theme=currentTheme()==='dark'?'light':'dark';
  document.documentElement.dataset.theme=theme;
  saveThemePreference(theme);
  refreshThemeButtons();
}
document.documentElement.dataset.theme=readThemePreference()==='dark'?'dark':'light';
async function api(path,method='GET',body){if(location.protocol==='file:')throw Error('Run ./start.sh and open the app URL it launches to use login and signup.');let r;try{r=await fetch(path,{method,headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});}catch{throw Error('Cannot reach the TatLan server.');}let v;try{v=await r.json();}catch{throw Error(`TatLan returned a non-API response (${r.status}). Run ./start.sh and open the URL it launches.`);}if(!r.ok)throw Error(typeof v.detail==='string'?v.detail:JSON.stringify(v.detail));return v;}
function persist(){if(!account)return;const snapshot=JSON.parse(JSON.stringify(db));syncQueue=syncQueue.catch(()=>{}).then(()=>api('/api/workspace','PUT',snapshot)).catch(e=>toast(e.message));}
function authScreen(signup=false){
  const locations=window.MYANMAR_LOCATIONS;
  const regionOptions=signup?locations.map(region=>`<option value="${E(region.name)}">${E(region.name)}</option>`).join(''):'';
  const signupFields=signup?`<div class="auth-fields"><label>Full name<input name="name" autocomplete="name" placeholder="e.g. Ma Aye Chan" required minlength="2" maxlength="100"></label><label>Phone / Viber<input name="phone" type="tel" autocomplete="tel" inputmode="numeric" pattern="09[0-9]{9}" placeholder="09xxxxxxxxx" required></label></div><label>Region / State<select id="signup-region" name="region" required><option value="" selected disabled>Select region or state</option>${regionOptions}</select></label><div class="auth-fields"><label>Township<select id="signup-township" name="township" required disabled><option value="" selected disabled>Select a region first</option></select></label><label>Ward<input name="ward" placeholder="e.g. Ward 3" required maxlength="100"></label></div><fieldset class="auth-role"><legend>I'm joining as</legend><label><input type="radio" name="role" value="seeker" checked><span>Seeking support</span></label><label><input type="radio" name="role" value="supporter"><span>Offering support</span></label></fieldset><label class="auth-password"><span class="auth-label-row">Password <small>At least 8 characters</small></span><input name="password" type="password" autocomplete="new-password" placeholder="Create a password" minlength="8" required></label><fieldset class="auth-badges"><legend>Anything you'd like to share? <small>(optional)</small></legend><p>Optional badges appear on your profile.</p><div class="auth-chips"><label><input type="checkbox" name="badge_single_mom" data-badge="Single Mom"><span>+ Single Mom</span></label><label><input type="checkbox" name="badge_home_founder" data-badge="Home-Based Founder"><span>+ Home-Based Founder</span></label><label><input type="checkbox" name="badge_disability" data-badge="Woman with Disability"><span>+ Woman with Disability</span></label></div></fieldset>`:`<label>Phone / Viber<input name="phone" type="tel" autocomplete="tel" inputmode="numeric" pattern="09[0-9]{9}" placeholder="09xxxxxxxxx" required></label><label class="auth-password"><span class="auth-label-row">Password</span><input name="password" type="password" autocomplete="current-password" placeholder="Enter your password" minlength="8" required></label><label class="auth-remember"><input type="checkbox" name="remember" checked><span>Remember me</span></label>`;
  app.innerHTML=`<div class="auth-shell"><header class="auth-header"><div class="auth-brand"><img src="logo.png" alt=""><span><b>TatLan</b><small>Women's Community &amp; Support</small></span></div>${themeButton('theme-toggle auth-theme-toggle')}</header><main class="auth-layout"><section class="auth-hero"><h1>Small ideas.<br><em>Shared strength.</em></h1></section><section class="auth-card"><p class="auth-kicker">Your TatLan account</p><div class="auth-tabs" role="tablist" aria-label="Account access"><button id="auth-login-tab" type="button" role="tab" aria-selected="${!signup}" class="${signup?'':'selected'}">Log in</button><button id="auth-signup-tab" type="button" role="tab" aria-selected="${signup}" class="${signup?'selected':''}">Sign up</button></div><div class="auth-content"><h2>${signup?'Create your account':'Welcome back'}</h2><p class="auth-intro">${signup?"A few details and you're part of the community.":"Log in to track your proposals, supporters and preferences."}</p><form id="account-form" class="auth-form">${signupFields}<button class="btn">${signup?'Create my account':'Log in'} <span aria-hidden="true">→</span></button><p id="auth-error" role="status"></p></form><p class="auth-switch">${signup?'Already on TatLan?':'New to TatLan?'} <button id="auth-toggle" type="button">${signup?'Log in':'Create an account'}</button></p><p class="auth-privacy">Demo only. Never use a real password.</p></div></section></main></div>`;
  lucide.createIcons();
  if(location.protocol==='file:'){
    $('#auth-error').textContent='Run ./start.sh and use the browser page it opens to create an account.';
    $('#account-form button').disabled=true;
  }
  $('#auth-login-tab').onclick=()=>authScreen(false);
  $('#auth-signup-tab').onclick=()=>authScreen(true);
  $('#auth-toggle').onclick=()=>authScreen(!signup);
  if(signup){
    const regionSelect=$('#signup-region'),townshipSelect=$('#signup-township');
    regionSelect.onchange=()=>{
      const region=locations.find(item=>item.name===regionSelect.value);
      townshipSelect.innerHTML=`<option value="" selected disabled>Select township</option>${region.townships.map(name=>`<option value="${E(name)}">${E(name)}</option>`).join('')}`;
      townshipSelect.disabled=false;
    };
  }
  $('#account-form').onsubmit=async e=>{
    e.preventDefault();
    e.stopPropagation();
    const f=e.currentTarget,button=f.querySelector('button');
    button.disabled=true;
    try{
      const v=data(f);
      let payload;
      if(signup){
        payload={...v,badges:[...f.querySelectorAll('[data-badge]:checked')].map(x=>x.dataset.badge)};
        for(const x of f.querySelectorAll('[data-badge]'))delete payload[x.name];
      }else payload={phone:v.phone,password:v.password,remember:f.elements.remember.checked};
      account=await api('/api/auth/'+(signup?'register':'login'),'POST',payload);
      await loadAccount();
    }catch(err){
      $('#auth-error').textContent=err.message;
      button.disabled=false;
    }
  };
}
async function loadAccount(){const saved=await api('/api/workspace');db=saved&&typeof saved==='object'?{...initial(),...saved}:initial();db.role=db.role||(account.role==='supporter'?'support':'grow');db.page=db.page||'dash';mentorLoaded=false;mentorMessages=[];accountReady=true;render();}
function personal(){return `<div class="stack"><h1>${T('My profile','ကိုယ်ပိုင်အကောင့်')}</h1><section class="box"><h2>${E(account.name)}</h2><p>${E(account.phone)} · ${E(account.region)} · ${E(account.township)}</p><form id="personal-form" class="stack">${field('name',T('Name','အမည်'),account.name)}${field('region',T('Region','တိုင်း / ပြည်နယ်'),account.region)}${field('township',T('Township','မြို့နယ်'),account.township)}<button class="btn">${T('Save','သိမ်းရန်')}</button></form></section><div class="account-stats"><section class="box"><h2>${db.campaigns.length}</h2>${T('My campaigns','ကိုယ်ပိုင်စီမံကိန်း')}</section><section class="box"><h2>${db.stories.length}</h2>${T('My stories','ကိုယ်ပိုင်အတွေ့အကြုံ')}</section></div><h2>${T('My campaigns','ကိုယ်ပိုင်စီမံကိန်းများ')}</h2>${db.campaigns.map(card).join('')||'<p>—</p>'}<button id="account-logout" class="tag">${T('Logout','အကောင့်ထွက်ရန်')}</button></div>`;}
function mentorAI(){return `<section class="box mentor-panel"><h1>✦ TatLan AI Mentor</h1><p>${T('Practical business guidance for women. AI advice may be inaccurate; verify costs and risks.','အမျိုးသမီးများအတွက် လုပ်ငန်းအကြံပေး။ AI အကြံပြုချက်နှင့် ကုန်ကျစရိတ်များကို ပြန်စစ်ဆေးပါ။')}</p><div class="flex wrap">${['လုပ်ငန်းစတင်ရန်','အရင်းအနှီးတွက်ရန်','ရောင်းဈေးသတ်မှတ်ရန်','ဖောက်သည်ရှာရန်'].map(x=>`<button class="tag mentor-suggestion">${x}</button>`).join('')}</div><div id="mentor-log" aria-live="polite">${mentorMessages.map(m=>`<div class="mentor-bubble ${m.role==='user'?'mine':''}">${E(m.content)}</div>`).join('')||'<p>မင်္ဂလာပါ။ သင့်လုပ်ငန်းအကြောင်း မေးမြန်းနိုင်ပါတယ်။</p>'}</div><form id="mentor-form" class="stack"><textarea id="mentor-input" maxlength="3000" required placeholder="သိချင်တာ မေးပါ..."></textarea><div class="flex wrap"><button type="button" id="mentor-voice" class="tag">🎙 အသံဖမ်း / ရပ်</button><button class="btn" ${mentorBusy?'disabled':''}>${T('Send','ပို့ရန်')}</button><button type="button" id="mentor-proposal" class="tag">${T('Chat to proposal','မူကြမ်းသို့ ပြောင်းရန်')}</button><button type="button" id="mentor-clear" class="tag">${T('Clear chat','စကားဝိုင်းဖျက်ရန်')}</button></div><small id="mentor-status" role="status"></small></form></section>`;}
async function loadMentor(){if(mentorLoaded)return;try{mentorMessages=await api('/api/mentor/chat');mentorLoaded=true;if(db.page==='mentorAI')render();}catch(e){toast(e.message);}}
let mentorRecorder=null;
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;if(b.classList.contains('mentor-suggestion')){$('#mentor-input').value=b.textContent;return;}if(b.id==='account-logout'){await syncQueue;await api('/api/auth/logout','POST');account=null;accountReady=false;db=initial();authScreen();}if(b.id==='mentor-clear'&&!mentorBusy&&confirm('Clear chat?')){await api('/api/mentor/chat','DELETE');mentorMessages=[];render();}if(b.id==='mentor-proposal'&&!mentorBusy){const text=mentorMessages.filter(m=>m.role==='user').map(m=>m.content).join('\n');if(!text)return toast('မေးခွန်း အရင်မေးပါ');if(db.draft.idea&&!confirm('Replace current draft idea?'))return;db.draft={...db.draft,step:1,idea:text.slice(0,1800),aiGenerated:false};go('create','grow');}if(b.id==='mentor-voice'){if(mentorRecorder?.state==='recording'){mentorRecorder.stop();return;}try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});const rec=new MediaRecorder(stream);mentorRecorder=rec;const chunks=[];rec.ondataavailable=e=>chunks.push(e.data);rec.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());try{const f=new FormData();f.append('audio',new Blob(chunks,{type:rec.mimeType}),'voice.webm');const out=await plannerRequest('/api/planner/voice',f);if($('#mentor-input'))$('#mentor-input').value=out.text; }catch(e){toast(e.message);}finally{mentorRecorder=null;}};rec.start();setTimeout(()=>{if(rec.state==='recording')rec.stop();},120000);$('#mentor-status').textContent='အသံဖမ်းနေသည်';}catch(e){toast(e.message);}}});
document.addEventListener('submit',async e=>{if(!['mentor-form','personal-form'].includes(e.target.id))return;e.preventDefault();e.stopImmediatePropagation();if(e.target.id==='personal-form'){try{account=await api('/api/auth/me','PUT',{...account,...data(e.target)});render();toast('Saved');}catch(e){toast(e.message);}return;}if(mentorBusy)return;const message=$('#mentor-input').value.trim();if(!message)return;mentorBusy=true;$('#mentor-status').textContent='AI စဉ်းစားနေသည်…';e.target.querySelector('button.btn').disabled=true;const pending={role:'assistant',content:''};const question={role:'user',content:message};mentorMessages.push(question,pending);if(db.page==='mentorAI')render();try{const r=await fetch('/api/mentor/stream',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message,language:db.my?'my':'en'})});if(!r.ok)throw Error('AI request failed: '+r.status);const reader=r.body.getReader(),decoder=new TextDecoder();let buffer='',done=false;function consume(line){if(!line.trim())return;const v=JSON.parse(line);if(v.error)throw Error(v.error);if(v.delta){pending.content+=v.delta;const log=$('#mentor-log');if(log&&db.page==='mentorAI'){const bubble=log.lastElementChild;if(bubble)bubble.textContent=pending.content;log.scrollTop=log.scrollHeight;}}if(v.done)done=true;}while(true){const x=await reader.read();if(x.done)break;buffer+=decoder.decode(x.value,{stream:true});let i;while((i=buffer.indexOf('\n'))>=0){consume(buffer.slice(0,i));buffer=buffer.slice(i+1);}}buffer+=decoder.decode();if(buffer.trim())consume(buffer);if(!done)throw Error('AI response interrupted; retry.');}catch(err){mentorMessages=mentorMessages.filter(m=>m!==pending&&m!==question);if(db.page==='mentorAI'){render();if($('#mentor-input'))$('#mentor-input').value=message;if($('#mentor-status'))$('#mentor-status').textContent=err.message;}}finally{mentorBusy=false;if($('#mentor-form button.btn'))$('#mentor-form button.btn').disabled=false;}},true);
async function boot(){try{account=await api('/api/auth/me');await loadAccount();}catch{authScreen();}}
boot();
