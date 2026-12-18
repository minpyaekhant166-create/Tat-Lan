const $ = (s) => document.querySelector(s),
  app = $("#app"),
  dialog = $("dialog");
const initial = () => ({
  my: true,
  role: "",
  page: "",
  campaigns: [],
  events: [],
  stories: [],
  draft: {},
  mentor: null,
});
let db = initial(), timer;
const T = (en, my) => (db.my ? my : en),
  E = (x) =>
    String(x ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
const icon = (x) => `<i data-lucide="${x}"></i>`,
  money = (n) => Number(n).toLocaleString("en-US") + " " + T("MMK", "ကျပ်");
const btn = (a, t, c = "btn") =>
  `<button type="button" class="${c}" data-a="${a}">${t}</button>`;
const save = () => { if(typeof persist==='function')persist(); };
function toast(s) {
  clearTimeout(timer);
  $("output").textContent = s;
  timer = setTimeout(() => ($("output").textContent = ""), 3400);
}
function modal(title, body) {
  dialog.innerHTML = `<div class="row"><h2>${title}</h2>${btn("close", icon("x"), "close")}</div><div class="stack">${body}</div>`;
  dialog.querySelector("button").ariaLabel = T("Close", "ပိတ်မည်");
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  lucide.createIcons();
}
function go(p, role = db.role) {
  db.role = role;
  db.page = p;
  render();
  window.scrollTo(0, 0);
}
const cats = () => [
  T("Bakery", "မုန့်ဖုတ်"),
  T("Tailoring", "အပ်ချုပ်"),
  T("Farming", "စိုက်ပျိုးရေး"),
  T("Crafts", "လက်မှုပညာ"),
  T("Retail", "လက်လီ"),
  T("Food & drink", "စားသောက်ကုန်"),
];
const names = ["May Thazin", "Ei Mon", "Nandar", "Hnin Wai", "Su Su", "Thiri"];
const kind = () => [
  T("Donation", "အလှူငွေ"),
  T("Zero-interest loan", "အတိုးမဲ့ချေးငွေ"),
  T("Equipment", "ပစ္စည်း"),
  T("Mentoring", "လမ်းညွှန်မှု"),
];
function campaigns() {
  let data = [
    [
      T("A second oven for May’s bakery", "မေ့မုန့်ဆိုင်အတွက် ဒုတိယမီးဖို"),
      T(
        "I turn down breakfast orders because my oven only fits one tray. A second oven will help me bake 40 more buns each morning for two nearby tea shops.",
        "တစ်ကြိမ်မှာ တစ်ဗန်းပဲဖုတ်နိုင်လို့ မနက်စာအော်ဒါတွေ လက်မခံနိုင်ပါ။ မီးဖိုတစ်လုံးထပ်ရရင် လက်ဖက်ရည်ဆိုင်နှစ်ဆိုင်အတွက် မုန့်အလုံး ၄၀ ပိုဖုတ်နိုင်ပါမယ်။",
      ),
      "Yangon",
      320000,
      224000,
      "both",
    ],
    [
      T("School uniforms sewn in Mandalay", "မန္တလေးမှ ကျောင်းဝတ်စုံများ"),
      T(
        "With a new overlocker, my sister and I can finish the seams ourselves and deliver our first 60 uniforms before school starts.",
        "အနားသတ်စက်အသစ်ရရင် ညီမနဲ့အတူ ကျောင်းမဖွင့်မီ ဝတ်စုံ ၆၀ ကိုယ်တိုင်ချုပ်ပြီး ပို့နိုင်ပါမယ်။",
      ),
      "Mandalay",
      500000,
      205000,
      "1",
    ],
    [
      T("Fresh greens through the dry season", "နွေရာသီအတွက် ဟင်းသီးဟင်းရွက်များ"),
      T(
        "I need drip hoses and a water tank to keep our lettuce growing. I plan to supply three market stalls every week.",
        "ဆလတ်ပင်တွေ ရေရအောင် ရေပိုက်နဲ့ ရေကန်လိုပါတယ်။ အပတ်တိုင်း ဈေးဆိုင်သုံးဆိုင်ကို ပို့ဖို့ရည်ရွယ်ပါတယ်။",
      ),
      "Kalaw",
      240000,
      186000,
      "0",
    ],
    [
      T("Keep our handlooms weaving", "ရက်ကန်းထည်လုပ်ငန်း ဆက်လက်လည်ပတ်ရန်"),
      T(
        "Buying cotton in bulk will keep four weavers busy for a month. Our goal is a first collection of 24 scarves.",
        "ချည်များ ဝယ်ယူပြီး ရက်ကန်းသမားလေးဦးနဲ့ တစ်လအတွင်း ပဝါ ၂၄ ထည်ရက်ချင်ပါတယ်။",
      ),
      "Inle",
      400000,
      120000,
      "both",
    ],
    [
      T("A village shop closer to home", "အိမ်အနီး ရွာကုန်စုံဆိုင်"),
      T(
        "New shelves and wholesale stock will bring soap, rice and other essentials to 30 families in my village.",
        "စင်နဲ့ ကုန်ပစ္စည်းများဝယ်ပြီး ရွာက မိသားစု ၃၀ အတွက် ဆပ်ပြာ၊ ဆန်နဲ့ အခြားအသုံးအဆောင်များ ရောင်းချချင်ပါတယ်။",
      ),
      "Bago",
      350000,
      287000,
      "1",
    ],
    [
      T("A breakfast corner for our tea shop", "လက်ဖက်ရည်ဆိုင်တွင် မနက်စာရောင်းရန်"),
      T(
        "A large steamer and two tables will let us serve fresh dumplings to morning commuters. We will start with 20 plates a day.",
        "ပေါင်းအိုးကြီးနဲ့ စားပွဲနှစ်လုံးဝယ်ပြီး မနက်ခင်းခရီးသည်တွေကို တစ်နေ့ ဖက်ထုပ်ပွဲ ၂၀ စတင်ရောင်းချပါမယ်။",
      ),
      "Taunggyi",
      200000,
      100000,
      "both",
    ],
  ];
  return [
    ...db.campaigns,
    ...data.map(([title, story, city, goal, base, type], cat) => ({
      id: cat,
      cat,
      title,
      story,
      city: T(
        city,
        ["ရန်ကုန်", "မန္တလေး", "ကလော", "အင်းလေး", "ပဲခူး", "တောင်ကြီး"][cat],
      ),
      goal,
      base,
      type,
      name: names[cat],
    })),
  ];
}
const find = (id) => campaigns().find((c) => c.id == id),
  events = (c) => db.events.filter((e) => e.id == c.id);
const total = (c, k) =>
    events(c).reduce((s, e) => s + (e.k == k ? e.amount : 0), 0),
  raised = (c) => c.base + total(c, 0) + total(c, 1);
function progress(c) {
  let n = raised(c),
    pct = Math.floor((n * 100) / c.goal);
  return `<div class="bar"><div style="width:${pct}%"></div></div><div class="row"><b>${money(n)}</b><b>${pct}%</b></div><small>${T("Goal", "ရည်မှန်းချက်")} · ${money(c.goal)}</small>`;
}
const pic = (i) => `<img class="cover" alt="" src="${i}.webp">`;
function card(c) {
  return btn(
    "view:" + c.id,
    portrait(c) +
      `<div class="pad"><div class="tag">${cats()[c.cat]} · ${E(c.city)}</div><h3 style="margin:8px 0">${E(c.title)}</h3><small>${E(c.name)}</small>${progress(c)}</div>`,
    "card",
  );
}
function home() {
  return `<section class="landing"><h1>${T("When women rise, <span>we all rise.</span>", "အမျိုးသမီးတွေ တိုးတက်ရင် <span>အားလုံး တိုးတက်မယ်။</span>")}</h1><p>${T("Women across Myanmar are building businesses with help from their neighbors. How would you like to take part?", "မြန်မာအမျိုးသမီးများ လုပ်ငန်းထူထောင်ရန်၊ အကြံပေးများရှာဖွေရန်နှင့် အချင်းချင်း ကူညီရန် အသိုင်းအဝိုင်း။")}</p><div class="paths">${[0, 1].map((i) => btn(i ? "support" : "grow", `<span class="ico">${icon(i ? "heart-handshake" : "sprout")}</span><h2>${i ? T("Support women", "အမျိုးသမီးများကို ကူညီမယ်") : T("Grow my business", "လုပ်ငန်း တိုးချဲ့မယ်")}</h2><p>${i ? T("Give a loan, donate tools or share what you know.", "ငွေကြေး၊ ကျွမ်းကျင်မှုနဲ့ ပစ္စည်းများ ကူညီပေးပါ။") : T("Plan your costs, ask a mentor and raise funds.", "အစီအစဉ်ဆွဲပြီး ရန်ပုံငွေနဲ့ အကြံဉာဏ် ရယူပါ။")}</p><span class="btn">${i ? T("Find a business", "ကူညီမယ်") : T("Get started", "စတင်မယ်")}</span>`, "path")).join("")}</div></section>`;
}
const grow = () => db.role === "grow";
function render() {
  if(typeof accountReady!=='undefined'&&!accountReady)return;
  syncPeople();
  dialog.close();
  dialog.innerHTML = "";
  save();
  document.documentElement.lang = db.my ? "my" : "en";
  const pages = {
    home: T("Home", "ပင်မစာမျက်နှာ"),
    community: communityLabel(),
    dash: T("My business", "ကျွန်မ၏လုပ်ငန်း"),
    create: T("Campaign planner", "အစီအစဉ်"),
    discover: T("Discover", "ရှာဖွေရန်"),
    impact: T("My impact", "ကူညီမှုများ"),
    mentors: T("Mentorship", "အကြံပေး"),
    stories: T("Stories", "အတွေ့အကြုံများ"),
    mentorAI: "AI Business Mentor",
    personal: T("My profile","ကိုယ်ပိုင်အကောင့်"),
  };
  let nav = grow()
    ? ["home", "dash", "create", "community", "mentors", "stories"]
    : ["home", "discover", "impact", "community", "mentors", "stories"];
  nav.push("mentorAI");
  const navIcons = {
    home: "house",
    dash: "briefcase-business",
    create: "file-plus-2",
    community: "users-round",
    mentors: "hand-heart",
    stories: "book-open",
    discover: "compass",
    impact: "heart-handshake",
    mentorAI: "sparkles",
  };
  const content = db.role
    ? `<nav>${nav.map((k) => btn(k, icon(navIcons[k]) + `<span>${pages[k]}</span>`, db.page === k || (db.page === "profile" && k === "community") ? "on" : "")).join("")}</nav><main class="page">${{ home, community, profile, dash, detail, create, discover, impact, mentors, stories, mentorAI, personal }[db.page]()}</main>`
    : `<main>${home()}</main>`;
  app.innerHTML = `<header><div class="brand"><img src="logo.png" alt=""><span>Tat<b>Lan</b></span></div><div class="flex tools">${!db.role ? btn("community", icon("users") + communityLabel(), "flex communityLink") : ""}${db.role ? btn("switch", icon("repeat") + (db.page === "community" || db.page === "profile" ? (grow() ? T("Switch to supporter", "ကူညီသူအဖြစ်ပြောင်း") : T("Switch to founder", "လုပ်ငန်းရှင်အဖြစ်ပြောင်း")) : T("Switch role", "အခန်းကဏ္ဍပြောင်း")), "flex") : btn("help", icon("circle-help") + T("How it works", "အသုံးပြုပုံ"), "flex")}<label class="lang">${icon("globe")}${T("English", "မြန်မာ")}${icon("chevron-down")}<select aria-label="Language" id="lang"><option>English</option><option ${db.my ? "selected" : ""}>မြန်မာ</option></select></label>${themeButton()}${btn("personal",icon("circle-user")+E(account.name),"profile-top")}</div></header>${content}<footer><span>© TatLan · ${T("Prototype · Account workspace saved", "နမူနာစနစ် · အကောင့်အလိုက် သိမ်းထားသည်")}</span>${btn("reset", icon("rotate-ccw") + T("Reset demo", "အစမှပြန်စမည်"), "flex")}</footer>`;
  if(db.page==='mentorAI')loadMentor();
  lucide.createIcons();
  $("nav .on")?.scrollIntoView({ block: "nearest", inline: "center" });
}

function field(key, title, val = "", type = "text", extra = "") {
  return `<label>${title}${type === "area" ? `<textarea name="${key}" required rows="5" maxlength="1800" ${extra}>${E(val)}</textarea>` : `<input name="${key}" type="${type}" required value="${E(val)}" ${type === "text" ? 'maxlength="90"' : ""} ${extra}>`}</label>`;
}
function select(k, t, list, v) {
  return `<label>${t}<select name="${k}">${list.map(([key, label]) => `<option value="${key}" ${key == v ? "selected" : ""}>${label}</option>`).join("")}</select></label>`;
}
const catSelect = (v) =>
  select(
    "cat",
    T("Business category", "လုပ်ငန်းအမျိုးအစား"),
    cats().map((x, i) => [i, x]),
    v,
  );
const submit = (t) => `<button class="btn">${t}</button>`,
  heading = (a, b) => `<h1>${a}</h1><p>${b}</p>`;
function draft(d) {
  let first = [
    T(
      "Take five preorders before baking the first batch.",
      "ပထမအသုတ်မဖုတ်မီ အော်ဒါငါးခု ကြိုလက်ခံမယ်။",
    ),
    T(
      "Fit three customers and record the fabric cost of each order.",
      "ဖောက်သည်သုံးဦးအတွက် တိုင်းပြီး အထည်စရိတ်မှတ်မယ်။",
    ),
    T(
      "Test one planting bed and secure a buyer at the market.",
      "စိုက်ခင်းတစ်ခု စမ်းပြီး ဈေးမှာ ဝယ်သူရှာမယ်။",
    ),
    T(
      "Make three samples and ask customers to vote on a design.",
      "နမူနာသုံးခုလုပ်ပြီး ဝယ်သူတွေကို ပုံစံရွေးခိုင်းမယ်။",
    ),
    T(
      "Stock five essentials and track daily sales.",
      "အခြေခံကုန်ငါးမျိုးတင်ပြီး နေ့စဉ်ရောင်းအားမှတ်မယ်။",
    ),
    T(
      "Test a small menu with five paying customers.",
      "ဖောက်သည်ငါးဦးနဲ့ မီနူးသစ် စမ်းမယ်။",
    ),
  ][d.cat];
  return first;
}
function log(list) {
  return (
    list
      .map(
        (e) =>
          `<div class="entry"><b>${kind()[e.k]} · ${E(find(e.id)?.title || e.name)}</b><p>${e.amount ? money(e.amount) : E(e.text)}</p>${e.response ? `<div class="mint">${E(e.response)}</div>` : ""}${e.k === 3 && !grow() && !e.response ? btn("reply:" + db.events.indexOf(e), T("Send advice", "အကြံပြုမည်"), "tag") : ""}</div>`,
      )
      .join("") || `<p>${T("No activity yet.", "လှုပ်ရှားမှု မရှိသေးပါ။")}</p>`
  );
}
function discover() {
  return (
    heading(
      T("Discover businesses", "လုပ်ငန်းများရှာဖွေရန်"),
      T(
        "Meet women building businesses across Myanmar.",
        "မြန်မာနိုင်ငံတစ်ဝန်းက အမျိုးသမီးလုပ်ငန်းရှင်များကို တွေ့ဆုံပါ။",
      ),
    ) +
    communityStrip() +
    `<div class="filters flex wrap"><input type="search" id="query" placeholder="${T("Search businesses, names or cities", "လုပ်ငန်း၊ အမည်၊ မြို့ ရှာရန်")}"><select aria-label="${T("Category", "အမျိုးအစား")}" id="filter"><option value="">${T("All categories", "အမျိုးအစားအားလုံး")}</option>${cats()
      .map((x, i) => `<option value="${i}">${x}</option>`)
      .join(
        "",
      )}</select></div><div class="grid" id="results">${campaigns().map(card).join("")}</div>`
  );
}

function estimate(p) {
  let n = Number(p.units),
    cost = Number(p.cost),
    price = Number(p.price);
  if (!n || !cost || !price || n < 1 || cost < 0 || price < 0) return "";
  let profit = n * price - cost;
  return `<div class="mint stack"><div class="row"><span>${T("Break-even price per item", "အရှုံးမရှိ တစ်ခုဈေး")}</span><b>${money(Math.ceil(cost / n))}</b></div><div class="row"><span>${profit < 0 ? T("Batch loss", "တစ်သုတ်အရှုံး") : T("Batch surplus", "တစ်သုတ်အမြတ်")}</span><b>${money(Math.abs(profit))}</b></div><small>${T("Assumes every item sells at this price.", "ပစ္စည်းအားလုံး ဒီဈေးနဲ့ရောင်းရပါက။")}</small></div>`;
}
function calculator() {
  let p = db.pricing || { units: 20, cost: 16000, price: 1000 };
  modal(
    T("Price a batch", "တစ်သုတ်စာ ဈေးတွက်မည်"),
    `<form id="price" class="stack"><p>${T("Hnin Wai’s worksheet · Include materials, packaging and your time. Replace the sample figures with yours.", "နှင်းဝေ၏ လေ့ကျင့်ခန်း · ကုန်ကြမ်း၊ ထုပ်ပိုးခနှင့် လုပ်အားခ ထည့်တွက်ပါ။ နမူနာကိန်းဂဏန်းများ ပြောင်းနိုင်သည်။")}</p>${field("cost", T("Total cost for one batch (MMK)", "တစ်သုတ်စာကုန်ကျငွေ (ကျပ်)"), p.cost, "number", 'min="1" max="999999999"')}<div class="split">${field("units", T("Items to sell", "ရောင်းမည့်အရေအတွက်"), p.units, "number", 'min="1" max="100000"')}${field("price", T("Price each (MMK)", "တစ်ခုဈေး (ကျပ်)"), p.price, "number", 'min="1" max="999999999"')}</div><div id="estimate" aria-live="polite">${estimate(p)}</div>${submit(T("Save to my business", "လုပ်ငန်းတွင်သိမ်းမည်"))}</form>`,
  );
}

function mentorsList() {
  return [
    ...(db.mentor ? [db.mentor] : []),
    ...[
      T("Pricing & profit", "ဈေးနှုန်းနှင့် အမြတ်"),
      T("Finding customers", "ဖောက်သည်ရှာဖွေမှု"),
      T("Managing stock", "ကုန်ပစ္စည်းစီမံမှု"),
    ].map((skill, i) => ({
      name: names[i + 3],
      cat: i + 3,
      skill,
      advice: [
        T(
          "Add up ingredients, packaging and your time for a batch. Divide by the number of items, then add a margin before quoting a price.",
          "ကုန်ကြမ်း၊ ထုပ်ပိုးခနဲ့ လုပ်အားခပေါင်းပြီး အရေအတွက်နဲ့စားပါ။ အမြတ်ထည့်ပြီးမှ ဈေးသတ်မှတ်ပါ။",
        ),
        T(
          "Show a sample to five neighbors. Ask each for one referral and track which introduction leads to an order.",
          "အိမ်နီးချင်းငါးဦးကို နမူနာပြပါ။ မိတ်ဆက်ပေးဖို့တောင်းပြီး ဘယ်သူ့ဆီက အော်ဒါရလဲ မှတ်ပါ။",
        ),
        T(
          "Record what sold each evening for a week. Reorder the fastest sellers first and keep a two-day reserve.",
          "တစ်ပတ်စာ နေ့စဉ်ရောင်းအားမှတ်ပါ။ အရောင်းရဆုံးကို အရင်မှာပြီး နှစ်ရက်စာအပိုထားပါ။",
        ),
      ][i],
    })),
  ];
}
function mentors() {
  return (
    heading(
      T("Community mentors", "လမ်းညွှန်အကြံပေးများ"),
      grow()
        ? T(
            "Choose the expertise you need and ask a question. Sample mentors send an instant demo reply.",
            "လိုအပ်သော ပညာရပ်ရွေးပြီး မေးပါ။ နမူနာအကြံပေးများက ချက်ချင်းပြန်ဖြေပါမည်။",
          )
        : T(
            "Offer your experience to a woman growing her business.",
            "လုပ်ငန်းတိုးချဲ့နေသူကို အတွေ့အကြုံမျှဝေပါ။",
          ),
    ) +
    (grow()
      ? btn(
          "calc",
          icon("calculator") +
            T("Try Hnin Wai’s pricing worksheet", "နှင်းဝေ၏ ဈေးတွက်နည်း စမ်းမည်"),
          "btn outline",
        )
      : btn(
          "join",
          db.mentor
            ? T("Edit mentor profile", "ကိုယ်ရေးပြင်မည်")
            : T("Become a mentor", "အကြံပေးလုပ်မည်"),
        )) +
    `<div class="grid">${mentorsList()
      .map((m, i) =>
        btn(
          "ask:" + i,
          pic(m.cat) +
            `<div class="pad stack"><h3>${E(m.name)}</h3><p>${E(m.skill)}</p><b class="tag">${grow() ? T("Ask for guidance", "အကြံတောင်းမည်") : T("View profile", "ကိုယ်ရေးကြည့်မည်")}</b></div>`,
          "card",
        ),
      )
      .join("")}</div>` +
    (!grow() && db.mentor
      ? `<br><div class="box"><h3>${T("Your requests", "မေးခွန်းများ")}</h3>${log(db.events.filter((e) => e.custom))}</div>`
      : "")
  );
}
function storyList() {
  return [
    ...db.stories,
    ...[
      [
        T("How I found my first five customers", "ပထမဆုံးဖောက်သည်ငါးဦး ရှာတွေ့ပုံ"),
        T(
          "I baked one tray of coconut buns and took samples to two tea shops. Everyone liked them, but nobody ordered. The next day I brought a small order book with prices and a delivery time. Five people signed up before lunch. Now I take orders on Thursday and bake only what I need on Friday.",
          "အုန်းမုန့်တစ်ဗန်းဖုတ်ပြီး လက်ဖက်ရည်ဆိုင်နှစ်ဆိုင်ကို မြည်းစမ်းဖို့ပေးတယ်။ ကြိုက်ပေမယ့် ဘယ်သူမှမမှာဘူး။ နောက်နေ့ ဈေးနှုန်းနဲ့ ပို့ချိန်ပါတဲ့ အော်ဒါစာအုပ်ယူသွားတော့ နေ့လယ်မတိုင်ခင် ငါးယောက်မှာတယ်။ အခု ကြာသပတေးမှာ အော်ဒါယူပြီး သောကြာမှာ လိုသလောက်ပဲဖုတ်တယ်။",
        ),
      ],
      [
        T("One notebook saved my tailoring season", "အပ်ချုပ်ရာသီကို ကယ်ခဲ့တဲ့ စာအုပ်တစ်အုပ်"),
        T(
          "I once promised twelve uniforms in one weekend. I stayed up both nights and still missed a deadline. Now I draw a box for each sewing slot in a notebook. When the boxes fill up, I offer a later date before I take a deposit.",
          "တစ်ခါက စနေတနင်္ဂနွေမှာ ဝတ်စုံ ၁၂ စုံချုပ်ပေးဖို့ ကတိပေးခဲ့တယ်။ နှစ်ညလုံးချုပ်ပေမယ့် မမီဘူး။ အခု စာအုပ်ထဲမှာ ချုပ်နိုင်တဲ့အချိန်တိုင်း အကွက်ဆွဲတယ်။ အကွက်ပြည့်ရင် စရန်မယူမီ ရက်သစ်ပေးတယ်။",
        ),
      ],
      [
        T("Selling greens by subscription", "ဟင်းရွက်ကို အပတ်စဉ်ပို့ရောင်းခြင်း"),
        T(
          "My harvest used to wilt at the market. I asked families to reserve a weekly basket and choose a pickup point. Ten regular orders let me plan the next planting and spend less time waiting at the stall.",
          "ဈေးမှာ ဟင်းရွက်တွေ ညှိုးသွားတတ်တယ်။ မိသားစုတွေကို အပတ်စဉ် တစ်ခြင်းစီ ကြိုမှာပြီး လာယူမယ့်နေရာ ရွေးခိုင်းတယ်။ ပုံမှန်အော်ဒါဆယ်ခုကြောင့် နောက်အကြိမ် စိုက်ဖို့ စီစဉ်နိုင်ခဲ့တယ်။",
        ),
      ],
    ].map(([title, story], cat) => ({ title, story, cat, name: names[cat] })),
  ];
}

const steps = () => [
  T("Your idea", "စိတ်ကူး"),
  T("Costs", "ကုန်ကျစရိတ်"),
  T("Your story", "အကြောင်းအရာ"),
  T("Preview", "အကြိုကြည့်ရန်"),
];
const funds = (d) => d.items.reduce((n, x) => n + (Number(x.price) || 0), 0);
function prepare() {
  const d = db.draft;
  d.step ??= 0;
  d.cat ??= 0;
  d.items ??= [{ item: d.tools || "", price: d.goal || "" }];
  return d;
}
function capture() {
  let f = $("#plan");
  if (!f) return;
  const d = prepare(),
    values = data(f);
  if (d.step === 1)
    d.items = d.items.map((_, j) => ({
      item: values["item" + j],
      price: values["price" + j],
    }));
  for (let [k, v] of Object.entries(values))
    if (!/^(price|item)\d+$/.test(k)) d[k] = v;
  d.goal = funds(d);
  d.tools = d.items.map((x) => x.item).join(", ");
  save();
}
function stepTo(n) {
  db.draft.step = n;
  go("create");
}
const portrait = (c) =>
  c.photo ? `<img class="cover" src="${E(c.photo)}" alt="">` : pic(c.cat);
function costTable(c) {
  return c.items
    ? `<section><h3>${T("Where the money goes", "ငွေသုံးစွဲမည့်နေရာ")}</h3>${c.items.map((x) => `<div class="row entry"><span>${E(x.item)}</span><b>${money(x.price)}</b></div>`).join("")}<div class="row entry"><b>${T("Total", "စုစုပေါင်း")}</b><b>${money(c.goal)}</b></div></section>`
    : "";
}
function byline(c) {
  if (c.id != null)
    return personLink(person(owner(c)), c.city + " · " + cats()[c.cat]);
  return `<div class="flex"><span class="avatar">${E(c.name.slice(0, 1))}</span><div><b>${E(c.name)}</b><p>${E(c.city)} · ${cats()[c.cat]}</p></div></div>`;
}
function narrative(c) {
  return `<div class="stack narrative">${byline(c)}<p class="preserve">${E(c.story)}</p>${c.milestone ? `<div class="quote"><b>${T("My first milestone", "ပထမပန်းတိုင်")}</b><p>${E(c.milestone)}</p></div>` : ""}${costTable(c)}</div>`;
}
function create() {
  let d = prepare(),
    s = d.step;
  let q = [
    T("What do you want to make or sell?", "ဘာထုတ်လုပ်၊ ဘာရောင်းချင်သလဲ။"),
    T("What will it cost to get started?", "စတင်ဖို့ ဘယ်လောက်ကုန်မလဲ။"),
    T("Tell it in your own words", "ကိုယ့်အကြောင်း ကိုယ်တိုင်ရေးပါ"),
    T("Does this feel like you?", "ပြောချင်တာတွေ စုံပြီလား။"),
  ];
  let hints = [
    T(
      "Start with one customer. What have they asked you for that you can’t offer yet?",
      "ဖောက်သည်တစ်ဦးက တောင်းဆိုထားပြီး သင်မလုပ်ပေးနိုင်သေးတာကို ရေးပါ။",
    ),
    T(
      "List the things you need to buy. We’ll add them up to set your funding goal.",
      "ဝယ်ယူရန်လိုအပ်သည့် ပစ္စည်းများ ရေးပါ။ စုစုပေါင်းက ရန်ပုံငွေပန်းတိုင်ပါ။",
    ),
    T(
      "Your idea is here, along with a suggested first step. Change anything before sharing.",
      "စိတ်ကူးနဲ့ ပထမခြေလှမ်း အကြံပြုချက်ကို မမျှဝေမီ ပြင်နိုင်ပါတယ်။",
    ),
    T(
      "This is what supporters will see. Publishing adds it to this browser’s demo board.",
      "ကူညီသူတွေ မြင်ရမယ့်ပုံပါ။ ဒီဘရောက်ဇာရဲ့ နမူနာဘုတ်မှာ တင်ပါမယ်။",
    ),
  ];
  let content = "";
  if (s === 0)
    content = `${!d.title && !d.idea ? btn("sample", icon("book-open") + T("Try Khin May’s bakery example", "ခင်မေ့မုန့်ဆိုင် နမူနာသုံးမည်"), "flex tag") : ""}${field("idea", T("My idea", "စိတ်ကူး"), d.idea, "area", `placeholder="${T("Two tea shops near my house have asked for fresh coconut buns every morning…", "အိမ်နားက လက်ဖက်ရည်ဆိုင်နှစ်ဆိုင်က မနက်တိုင်း အုန်းမုန့်မှာချင်တယ်…")}"`)}${catSelect(d.cat)}${field("title", T("Campaign title", "ခေါင်းစဉ်"), d.title)}<div class="split">${field("name", T("Your public name", "ဖော်ပြမည့်အမည်"), d.name || db.campaigns[0]?.name)}${field("city", T("Town or township", "မြို့ သို့မဟုတ် မြို့နယ်"), d.city || db.campaigns[0]?.city)}</div>`;
  if (s === 1)
    content = `${d.items.map((x, j) => `<div class="costline">${field("item" + j, T("Item", "ပစ္စည်း") + " " + (j + 1), x.item)}${field("price" + j, T("Cost (MMK)", "စရိတ် (ကျပ်)"), x.price, "number", 'min="1" max="999999999"')}${d.items.length > 1 ? btn("remove:" + j, icon("trash-2") + `<span class="sr">${T("Remove", "ဖယ်မည်")}</span>`, "close") : ""}</div>`).join("")}${d.items.length < 12 ? btn("add", icon("plus") + T("Add another cost", "ထပ်ထည့်မည်"), "flex tag") : ""}<div class="row mint"><b>${T("Your goal", "ရည်မှန်းငွေ")}</b><h3 id="sum">${money(funds(d))}</h3></div>${select(
      "type",
      T("Which kinds of funding will you accept?", "ဘယ်အကူအညီမျိုး လက်ခံမလဲ။"),
      [
        ["both", T("Donations and loans", "အလှူနှင့်ချေးငွေ")],
        [0, kind()[0]],
        [1, kind()[1]],
      ],
      d.type,
    )}<small>${T("Donations are gifts. Only choose loans if you plan to pay back the full amount. Equipment offers stay separate.", "အလှူငွေ ပြန်ဆပ်ရန်မလိုပါ။ အတိုးမဲ့ချေးငွေကို အပြည့်ပြန်ဆပ်ရန်လိုပါသည်။ ပစ္စည်းများ သီးခြားဖြစ်သည်။")}</small>`;
  if (s === 2)
    content = `${field("story", T("What would this support change?", "အကူအညီရရင် ဘာပြောင်းလဲမလဲ။"), d.story, "area")}${field("milestone", T("My first milestone", "ပထမပန်းတိုင်"), d.milestone, "area", 'style="height:105px"')}<label>${T("Campaign photo (optional)", "ဓာတ်ပုံ (မထည့်လည်းရသည်)")}<input type="file" accept="image/jpeg,image/png,image/webp" id="photo"></label>${d.photo ? btn("dropPhoto", T("Remove photo", "ပုံဖယ်မည်"), "tag") : `<small>${T("We’ll use a sample photo for your category unless you add your own.", "ဓာတ်ပုံမထည့်ပါက နမူနာပုံ သုံးပါမည်။")}</small>`}`;
  if (s === 3)
    content = `<h2>${E(d.title)}</h2>${narrative(d)}<b>${d.type === "both" ? T("Donations and interest-free loans", "အလှူနှင့် အတိုးမဲ့ချေးငွေ") : kind()[d.type]}</b>`;
  return `<div class="row wrap plannerTop"><div class="steps">${steps()
    .map((t, j) =>
      j < s
        ? btn("step:" + j, icon("check") + t, "done")
        : `<span class="${j === s ? "active" : ""}">${j + 1}. ${t}</span>`,
    )
    .join(
      "",
    )}</div>${btn("dash", T("Save & exit", "သိမ်းပြီးထွက်မည်"), "tag")}</div><div class="columns"><form id="plan" class="stack"><h1>${q[s]}</h1><p>${hints[s]}</p>${content}${s===0 || s===2 ? aiControls() : ""}<div class="row wrap">${s ? btn("step:" + (s - 1), T("Back", "နောက်သို့"), "outline btn") : "<span></span>"}${submit([T("Plan my budget", "ဘတ်ဂျက်ဆွဲမည်"), T("Draft my story", "မူကြမ်းရေးမည်"), T("Preview campaign", "အကြိုကြည့်မည်"), T("Publish campaign", "တင်မည်")][s])}</div></form><aside class="side"><div class="box preview">${portrait(d)}<div class="pad stack"><small>${T("Campaign preview", "အကြိုမြင်ကွင်း")}</small><h3 id="sampleTitle">${E(d.title || T("Your business", "သင့်လုပ်ငန်း"))}</h3><p id="sampleName">${E([d.name, d.city].filter(Boolean).join(" · "))}</p><b id="sampleGoal">${money(funds(d))}</b></div></div>${aiPreview(d)}<small>${icon("cloud-check")} ${T("Saved in this browser · AI drafts are optional", "ဒီဘရောက်ဇာတွင် သိမ်းထားသည် · AI မူကြမ်း ရေးနိုင်သည်")}</small></aside></div>`;
}
function nextStep(d) {
  if (d.step === 1) {
    if (!d.aiGenerated && (d.idea !== d.lastIdea || !d.story)) d.story = d.idea;
    if (!d.aiGenerated && (d.lastCat != d.cat || !d.milestone)) d.milestone = draft(d);
    d.lastCat = d.cat;
    d.lastIdea = d.idea;
  }
  if (d.step < 3) return stepTo(d.step + 1);
  let c = { ...d, id: Date.now(), base: 0 };
  db.campaigns.unshift(c);
  db.draft = {};
  db.current = c.id;
  db.origin = "dash";
  go("detail");
  modal(
    T("Your campaign is live", "တင်ပြီးပါပြီ"),
    `<p>${E(c.title)} · ${money(c.goal)}</p><p>${T("Try the supporter view to see how a neighbor can help, or ask a mentor about your first milestone.", "ကူညီသူအဖြစ် ကြည့်ပါ သို့မဟုတ် ပထမပန်းတိုင်အတွက် အကြံတောင်းပါ။")}</p>${btn("asSupporter:" + c.id, T("View as supporter", "ကူညီသူအဖြစ် ကြည့်မည်"))}${btn("mentors", T("Find a mentor", "အကြံပေးရှာမည်"), "btn outline")}`,
  );
}

function view(c) {
  db.origin = db.page === "detail" ? db.origin : db.page;
  db.current = c.id;
  go("detail");
}
function backTitle() {
  if (db.origin === "profile") return E(person(db.person).name);
  if (db.origin === "community") return communityLabel();
  return grow()
    ? T("My business", "ကျွန်မ၏လုပ်ငန်း")
    : db.origin === "impact"
      ? T("My impact", "ကူညီမှုများ")
      : T("All businesses", "လုပ်ငန်းအားလုံး");
}
function detail() {
  let c = find(db.current),
    remaining = c.goal - raised(c),
    own = db.campaigns.includes(c),
    list = events(c);
  let target = ["community", "profile"].includes(db.origin)
    ? db.origin
    : grow()
      ? "dash"
      : db.origin === "impact"
        ? "impact"
        : "discover";
  let offers = [
    T("Donate", "လှူမည်"),
    T("Lend at 0%", "အတိုးမဲ့ချေးမည်"),
    T("Offer equipment", "ပစ္စည်းပေးမည်"),
  ];
  return `<div class="crumb">${btn(target, backTitle(), "tag")} / ${cats()[c.cat]}</div><h1>${E(c.title)}</h1>
<div class="columns campaign"><article class="stack">${portrait(c)}${narrative(c)}
<section class="stack"><div class="row wrap"><h3>${T("From the founder", "လုပ်ငန်းရှင်ထံမှ")}</h3>${grow() && own ? btn("update:" + c.id, T("Post an update", "သတင်းတင်မည်"), "tag") : ""}</div>${updates(c)}<p>${T("Campaign opened in", "စတင်သည့်နေရာ")} ${E(c.city)} · ${money(c.goal)}</p></section></article>
<aside class="side"><div class="box stack">${btn("person:" + owner(c), icon("user-round") + T("Meet ", "ကိုယ်ရေးကြည့်ရန် ") + E(c.name), "flex tag")}<h2>${remaining ? money(remaining) : T("Goal reached", "ပန်းတိုင်ရောက်ပါပြီ")}</h2>${remaining ? `<p>${T("still needed", "လိုသေးသည်")}</p>` : ""}<div>${progress(c)}</div>
${grow() && !own ? btn("asSupporter:" + c.id, T("Support this business", "ကူညီမည်")) : grow() ? `<div>${kind()[0]} · ${money(total(c, 0))}<br>${T("To repay at 0%", "အတိုးမဲ့ပြန်ဆပ်ရန်")} · ${money(total(c, 1))}</div>${btn("asSupporter:" + c.id, T("View as supporter", "ကူညီသူအဖြစ် ကြည့်မည်"))}${btn("mentors", T("Ask a mentor", "အကြံတောင်းမည်"), "btn outline")}` : offers.map((x, k) => (k === 2 || ((c.type === "both" || c.type == k) && remaining) ? btn("give:" + c.id + ":" + k, x, k === 2 ? "btn outline" : "btn") : "")).join("")}
${!grow() ? `<small>${T("Demo offers only. Nothing changes hands.", "နမူနာသာဖြစ်ပြီး အမှန်တကယ် မလွှဲပါ။")}</small>` : ""}</div>
${list.length ? `<div class="box"><h3>${T("Community support", "ကူညီမှုများ")}</h3>${supportLog(list)}</div>` : ""}</aside></div>`;
}
function supportLog(list) {
  return list
    .map(
      (e) =>
        `<div class="entry"><b>${E(e.from || T("A neighbor", "အိမ်နီးချင်း"))}</b><p>${kind()[e.k]} · ${e.amount ? money(e.amount) : E(e.text)}</p>${e.note ? `<p class="personal">“${E(e.note)}”</p>` : ""}${e.thanks ? `<div class="mint">${T("Reply", "စာပြန်")} · ${E(e.thanks)}</div>` : grow() ? btn("thanks:" + db.events.indexOf(e), T("Say thank you", "ကျေးဇူးတင်စာရေးမည်"), "tag") : ""}</div>`,
    )
    .join("");
}
function updates(c) {
  return (c.updates || [])
    .map(
      (u) =>
        `<div class="quote"><small>${new Date(u.time).toLocaleDateString(db.my ? "my-MM" : "en-GB", { month: "short", day: "numeric" })}</small><p class="preserve">${E(u.text)}</p></div>`,
    )
    .join("");
}
function give(c, k) {
  let max = c.goal - raised(c);
  modal(
    [
      T("Make a donation", "အလှူငွေထည့်မည်"),
      T("Offer a loan", "ချေးငွေပေးမည်"),
      T("Offer equipment", "ပစ္စည်းပေးမည်"),
    ][k],
    `<form id="pledge" data-id="${c.id}" data-k="${k}" class="stack"><b>${E(c.title)} · ${E(c.name)}</b>
${
  k == 2
    ? `${c.tools ? `<p>${T("Shopping list", "လိုအပ်ချက်")} · ${E(c.tools)}</p>` : ""}${field("text", T("Item and quantity", "ပစ္စည်းနှင့် အရေအတွက်"))}`
    : `<p>${k ? T("The founder will owe exactly what you lend. There is no interest.", "ချေးငွေပမာဏ အတိအကျကို အတိုးမဲ့ပြန်ဆပ်ရပါမည်။") : T("This is a gift. The founder won’t owe you anything.", "အလှူငွေဖြစ်ပြီး ပြန်ဆပ်ရန် မလိုပါ။")}</p>${field("amount", T("Your amount (MMK)", "ငွေပမာဏ (ကျပ်)"), Math.min(10000, max), "number", `min="1" max="${max}"`)}<div class="flex wrap">${[
        5000,
        15000,
        30000,
        max,
      ]
        .filter((v, j, a) => v <= max && a.indexOf(v) === j)
        .map((v) =>
          btn(
            "amount:" + v,
            v === max
              ? T("Fund the rest", "ကျန်ငွေအားလုံး")
              : v.toLocaleString("en-US"),
            "chip",
          ),
        )
        .join(
          "",
        )}</div><div id="effect">${effect(c, Math.min(10000, max))}</div>`
}
${field("from", T("Display name", "ဖော်ပြမည့်အမည်"), db.supporter || T("A neighbor", "အိမ်နီးချင်း"))}<label>${T("A note for", "စာတိုပေးရန်")} ${E(c.name)} ${T("(optional)", "(မရေးလည်းရသည်)")}<textarea name="note" rows="2" maxlength="300"></textarea></label><small>${T("Simulation only. No payment or delivery will be made.", "နမူနာသာဖြစ်၍ ငွေ သို့မဟုတ် ပစ္စည်း မလွှဲပါ။")}</small>${submit(T("Confirm offer", "အတည်ပြုမည်"))}${btn("close", T("Cancel", "ပယ်ဖျက်မည်"), "tag")}</form>`,
  );
}
function effect(c, n) {
  let r = c.goal - raised(c) - n;
  return n < 1 || r < 0
    ? `<p>${T("Maximum", "အများဆုံး")} ${money(c.goal - raised(c))}</p>`
    : `<small>${T("After your offer", "ကူညီပြီးနောက်")}</small>${progress({ ...c, base: c.base + n })}<p>${money(r)} ${T("left to raise", "လိုသေးသည်")}</p>`;
}
function dash() {
  let c = db.campaigns[0],
    d = db.draft,
    started = d.title || d.idea || d.step,
    mentor = db.events.filter((e) => e.k === 3);
  let title = started
    ? T("Pick up where you left off", "ဆက်ရေးမယ်")
    : c
      ? T("Welcome back, ", "ပြန်လည်ကြိုဆိုပါတယ်၊ ") + E(c.name)
      : T("Let’s start with your idea", "စိတ်ကူးကနေ စတင်မယ်");
  return `${c ? `<div class="row wrap myline">${personLink(person(owner(c)))}${btn("person:" + owner(c), T("My profile", "ကိုယ်ရေးကြည့်မည်"), "chip")}</div>` : ""}<div class="workspace"><div><b class="tag">${T("My business", "ကျွန်မ၏လုပ်ငန်း")}</b><h1>${title}</h1><p>${started ? E(d.title || d.idea.slice(0, 100)) + " · " + steps()[d.step || 0] : c ? T("Keep supporters in the loop. Share a small win or tell them what you still need.", "ကူညီသူများကို တိုးတက်မှုနဲ့ လိုအပ်ချက် ပြောပြပါ။") : T("A few sentences and a list of costs are enough. You can save your work and come back before anyone sees it.", "စာကြောင်းအနည်းငယ်နဲ့ ကုန်ကျစရိတ်စာရင်းကနေ စပါ။ မမျှဝေမီ သိမ်းပြီး ပြန်လာနိုင်ပါတယ်။")}</p><div class="flex wrap">${btn("create", started ? T("Continue draft", "ဆက်ရေးမည်") : T("Start a campaign", "စီမံကိန်းစမည်"))}${!started && !c ? btn("sample", T("Try a bakery example", "မုန့်ဆိုင်နမူနာသုံးမည်"), "tag") : c ? btn("update:" + c.id, T("Post an update", "သတင်းတင်မည်"), "tag") : ""}</div></div><div class="workspaceArt"></div></div>${communityStrip()}
${db.campaigns.map((x) => `<section class="columns project"><div>${card(x)}</div><div class="box"><div class="row wrap"><h3>${T("Support received", "ရရှိသောအကူအညီ")}</h3>${btn("view:" + x.id, T("Manage campaign", "စီမံမည်"), "tag")}</div><div class="entry">${kind()[0]} · ${money(total(x, 0))}<br>${T("To repay at 0%", "အတိုးမဲ့ပြန်ဆပ်ရန်")} · ${money(total(x, 1))}</div>${supportLog(events(x)) || `<p>${T("See your campaign through a supporter’s eyes and try the first offer.", "ကူညီသူအဖြစ် ကြည့်ပြီး ပထမဆုံး ကူညီမှုကို စမ်းပါ။")}</p>`}${btn("asSupporter:" + x.id, T("View as supporter", "ကူညီသူအဖြစ် ကြည့်မည်"), "tag")}</div></section>`).join("")}
${db.pricing ? `<div class="box entry stack" style="padding:20px;margin-top:24px"><h3>${T("My pricing worksheet", "ဈေးတွက်စာရင်း")}</h3><p>${E(db.pricing.units)} × ${money(db.pricing.price)}</p>${estimate(db.pricing)}${btn("calc", T("Adjust figures", "ပြင်ဆင်မည်"), "tag")}</div>` : ""}<div class="split resources"><section class="box"><h3>${T("Mentor inbox", "အကြံပေးစာများ")}</h3>${mentor.length ? log(mentor) : `<p>${T("Unsure what to charge? Hnin Wai can walk you through the cost of a first order.", "ဈေးဘယ်လိုသတ်မှတ်မလဲ။ နှင်းဝေက ပထမအော်ဒါ စရိတ်တွက်ပုံကို ပြောပြနိုင်ပါတယ်။")}</p>`}${btn("mentors", T("Meet the mentors", "အကြံပေးများတွေ့ရန်"), "tag")}</section><section class="box"><b class="tag">${T("From the community", "အသိုင်းအဝိုင်းမှ")}</b>${featured(d.cat ?? c?.cat ?? 0)}</section></div>`;
}
function featured(cat) {
  let l = storyList(),
    idx = l.findIndex((s) => s.cat == cat);
  if (idx < 0) idx = 0;
  let s = l[idx];
  return `<h3>${E(s.title)}</h3><p>${E(s.story.slice(0, 96))}…</p>${btn("story:" + idx, T("Read", "ဖတ်မည်") + " · " + E(s.name), "tag")}`;
}
function impact() {
  let supported = campaigns().filter((c) => events(c).length);
  return (
    heading(
      T("My impact", "ကူညီမှုများ"),
      T(
        "Follow the businesses you’ve backed and read replies from founders.",
        "ကူညီထားသောလုပ်ငန်းများနဲ့ ပြန်စာများ ကြည့်ပါ။",
      ),
    ) +
    `<div class="split">${[0, 1].map((k) => `<div class="mint"><p>${kind()[k]}</p><h2>${money(db.events.reduce((n, e) => n + (e.k === k ? e.amount : 0), 0))}</h2></div>`).join("")}</div>${supported.map((c) => `<div class="columns project">${card(c)}<div class="box stack">${updates(c)}${supportLog(events(c))}</div></div>`).join("") || `<div class="entry">${btn("discover", T("Find your first business to support", "ကူညီရန် လုပ်ငန်းရှာမည်"))}</div>`}${db.mentor ? `<div class="box"><h3>${T("Mentoring requests", "အကြံတောင်းမှု")}</h3>${log(db.events.filter((e) => e.custom))}</div>` : ""}`
  );
}

function stories() {
  return `<div class="row wrap"><h1>${T("Community stories", "အသိုင်းအဝိုင်းအတွေ့အကြုံများ")}</h1>${btn("share", icon("pen-line") + T("Share a story", "အတွေ့အကြုံမျှဝေမည်"))}</div><p>${T("First orders, pricing mistakes and lessons worth keeping.", "ပထမဆုံးအော်ဒါ၊ ဈေးနှုန်းအမှားနဲ့ မှတ်သားစရာ သင်ခန်းစာများ။")}</p><div class="filters flex wrap"><input type="search" id="storySearch" placeholder="${T("Search stories or authors", "စာ သို့မဟုတ် ရေးသူ ရှာပါ")}"><select id="storyCat" aria-label="${T("Category", "အမျိုးအစား")}"><option value="">${T("All categories", "အမျိုးအစားအားလုံး")}</option>${cats()
    .map((t, i) => `<option value="${i}">${t}</option>`)
    .join(
      "",
    )}</select>${btn("saved", icon("bookmark") + T("Saved", "သိမ်းထားသောစာများ"), "btn outline")}</div><div id="shelf" class="grid">${shelf()}</div>`;
}
const storyKey = (s) => s.id || "sample-" + s.cat;
function shelf(q = "", v = "", saved = false) {
  return (
    storyList()
      .map((s, i) => {
        let kept = db.saved?.includes(storyKey(s));
        if (
          (saved && !kept) ||
          (v !== "" && s.cat != v) ||
          ![s.title, s.story, s.name]
            .join(" ")
            .toLowerCase()
            .includes(q.toLowerCase())
        )
          return "";
        return `<article class="storyCard">${btn("story:" + i, pic(s.cat) + `<div class="pad stack"><b class="tag">${E(s.name)} · ${cats()[s.cat]}</b><h3>${E(s.title)}</h3><p>${E(s.story.slice(0, 92))}${s.story.length > 92 ? "…" : ""}</p></div>`, "card")}${btn("keep:" + i, icon(kept ? "bookmark-check" : "bookmark") + `<span class="sr">${kept ? T("Unsave", "ဖယ်ရန်") : T("Save", "သိမ်းရန်")}</span>`, "mark " + (kept ? "kept" : ""))}</article>`;
      })
      .join("") ||
    T("No stories here yet. Try another filter.", "မတွေ့ပါ။ စစ်ထုတ်ပုံ ပြောင်းကြည့်ပါ။")
  );
}
function refreshShelf() {
  $("#shelf").innerHTML = shelf(
    $("#storySearch").value,
    $("#storyCat").value,
    !!$(".filters .kept"),
  );
  lucide.createIcons();
}
function noteForm(task, i, title, label) {
  modal(
    title,
    `<form class="stack" id="${task}" data-id="${i}">${field("text", label, "", "area", 'maxlength="500"')}${submit(T("Share", "မျှဝေမည်"))}</form>`,
  );
}
async function loadPhoto(file) {
  if (!file) return;
  let d = db.draft,
    f = $("#plan");
  try {
    f.querySelector("button:not([type])").disabled = true;
    let bitmap = await createImageBitmap(file),
      canvas = document.createElement("canvas");
    let scale = Math.min(1, 880 / Math.max(bitmap.width, bitmap.height));
    canvas.width = bitmap.width * scale;
    canvas.height = bitmap.height * scale;
    canvas
      .getContext("2d")
      .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    if (d !== db.draft) return;
    let photo = canvas.toDataURL("image/jpeg", 0.78);
    if (photo.length + JSON.stringify(db).length > 1900000)
      throw Error("space");
    d.photo = photo;
    save();
    if ($("#plan") === f) render();
  } catch {
    toast(
      T(
        "Couldn’t save that photo. Try a smaller JPEG.",
        "ပုံကို မသိမ်းနိုင်ပါ။ ပိုသေးသော JPEG သုံးပါ။",
      ),
    );
  } finally {
    f.querySelector("button:not([type])").disabled = false;
  }
}

// Community data is shared by both demo roles. Stable IDs keep threads attached across languages.
const communityLabel = () => T("Community", "အသိုင်းအဝိုင်း");
const following = (id) => db.follows?.includes(id);
const places = () => [
  T("Yangon", "ရန်ကုန်"),
  T("Mandalay", "မန္တလေး"),
  T("Kalaw", "ကလော"),
  T("Inle", "အင်းလေး"),
  T("Bago", "ပဲခူး"),
  T("Taunggyi", "တောင်ကြီး"),
];
const norm = (s) => s.trim().toLowerCase();
function area(city) {
  let i = [
    "yangon",
    "mandalay",
    "kalaw",
    "inle",
    "bago",
    "taunggyi",
    "ရန်ကုန်",
    "မန္တလေး",
    "ကလော",
    "အင်းလေး",
    "ပဲခူး",
    "တောင်ကြီး",
  ].indexOf(norm(city));
  return i < 0 ? norm(city) : "town" + (i % 6);
}
function owner(c) {
  return c.id < 6 ? "p" + c.id : "u" + (c.founder || c.id);
}
function syncPeople() {
  db.social ??= Date.now();
  let known = new Map();
  for (let c of [...db.campaigns].reverse()) {
    let key = norm(c.name) + "@" + area(c.city);
    c.founder ??= known.get(key) || c.id;
    known.set(key, c.founder);
  }
  db.profiles ??= {};
  db.posts ??= [];
  db.replies ??= [];
  db.follows ??= [];
  db.hearts ??= [];
}
function people() {
  let bios = [
    T(
      "My mother taught me to knead dough by feel. I still bake in her kitchen, a few streets from the tea shops that take my first tray.",
      "အမေက မုန့်သားနယ်နည်း သင်ပေးခဲ့တယ်။ ပထမဗန်းကို မှာတဲ့ လက်ဖက်ရည်ဆိုင်တွေနဲ့ လမ်းနည်းနည်းပဲဝေးတဲ့ အမေ့မီးဖိုချောင်မှာ အခုထိ ဖုတ်နေတယ်။",
    ),
    T(
      "My sister cuts the fabric and I sew. We leave a little extra cloth in each hem so the uniform can grow with its owner.",
      "ညီမက အထည်ညှပ်ပြီး ကျွန်မက ချုပ်တယ်။ ကလေးတွေ ကြီးလာရင် ပြင်လို့ရအောင် အနားမှာ အစပိုချန်ထားတယ်။",
    ),
    T(
      "I grow leafy greens on a small hillside plot. I like the part of the morning when the baskets are full and the road is still quiet.",
      "တောင်စောင်းမှာ ဟင်းရွက်စိုက်ပါတယ်။ ခြင်းတွေပြည့်ပြီး လမ်းပေါ်မှာ တိတ်ဆိတ်နေသေးတဲ့ မနက်ခင်းကို ကြိုက်တယ်။",
    ),
    T(
      "Four of us share a weaving room. I keep the order book and teach new weavers how to price their hours at the loom.",
      "လေးယောက်အတူ ရက်ကန်းရက်ပါတယ်။ အော်ဒါမှတ်ပြီး ရက်ကန်းသမားသစ်တွေကို လုပ်အားခတွက်နည်း သင်ပေးတယ်။",
    ),
    T(
      "I sell rice and beans by the cup. Every Friday I ask families what they had to go into town to buy. That’s how I choose new stock.",
      "ဆန်နဲ့ ပဲကို ခွက်နဲ့ရောင်းတယ်။ သောကြာတိုင်း မြို့ထဲမှာ ဘာသွားဝယ်ရလဲ မေးပြီး ဆိုင်တင်မယ့်ပစ္စည်း ရွေးတယ်။",
    ),
    T(
      "I run a tea shop with my aunt. Our regulars are market vendors who stop for a cup before unpacking their stalls.",
      "အဒေါ်နဲ့ လက်ဖက်ရည်ဆိုင် ဖွင့်ထားတယ်။ ဈေးဆိုင်မခင်းခင် လက်ဖက်ရည်ဝင်သောက်တဲ့ ဈေးသည်တွေက ဖောက်သည်တွေပါ။",
    ),
  ];
  let offers = [
    T("Taking preorders", "ကြိုတင်အော်ဒါ"),
    T("Uniform alterations", "ဝတ်စုံပြင်နည်း"),
    T("Seedling swaps", "ပျိုးပင်လဲလှယ်ခြင်း"),
    T("Pricing handmade goods", "လက်မှုထည်ဈေးတွက်နည်း"),
    T("Finding customers", "ဖောက်သည်ရှာနည်း"),
    T("Stock planning", "ကုန်စည်စီမံနည်း"),
  ];
  let neighbors = [
    "Mya Nwe",
    "Khin Htay",
    "Nan Mya",
    "Yin Yin",
    "Aye Mon",
    "Cherry",
  ];
  let posts = [
    T(
      "Our walking group can collect breakfast orders on Saturdays. Is there a bakery near the market that takes orders for ten?",
      "စနေနေ့ မနက်စာ အော်ဒါတွေ စုပေးနိုင်ပါတယ်။ ဈေးနားမှာ ဆယ်ယောက်စာ လက်ခံတဲ့ မုန့်ဆိုင်ရှိလား။",
    ),
    T(
      "I have two bundles of white cotton left after a school fair. Would a tailor like them for collars or pockets?",
      "ကျောင်းဈေးပွဲပြီးလို့ အဖြူရောင်ချည်ထည် နှစ်ထုပ်ပိုနေတယ်။ ကော်လာနဲ့ အိတ်ကပ်ချုပ်ဖို့ ယူချင်သူရှိလား။",
    ),
    T(
      "I’m taking a cart to the morning market on Thursday. I have space for two more baskets of greens.",
      "ကြာသပတေးနေ့ မနက်ဈေးကို လှည်းနဲ့သွားမယ်။ ဟင်းရွက်ခြင်းနှစ်ခြင်း ထပ်တင်လို့ရပါတယ်။",
    ),
    T(
      "Our guesthouse needs six locally woven scarves for a small display. Who has samples to show?",
      "တည်းခိုခန်းမှာ ပြဖို့ ဒေသထွက် ပဝါခြောက်ထည် လိုပါတယ်။ နမူနာပြနိုင်သူ ရှိလား။",
    ),
    T(
      "Would anyone like to split the delivery cost on a sack of red beans next week?",
      "နောက်အပတ် ပဲနီတစ်အိတ် ပို့ခကို မျှပေးချင်သူ ရှိလား။",
    ),
    T(
      "Three of us are trying to cut down on takeaway packaging. Can we bring our own containers for breakfast?",
      "ကျွန်မတို့သုံးယောက် ထုပ်ပိုးပစ္စည်း လျှော့ချချင်ပါတယ်။ မနက်စာဝယ်ဖို့ ကိုယ့်ဘူးယူလာလို့ရလား။",
    ),
  ];
  let all = campaigns(),
    result = [];
  for (let i = 0; i < 6; i++) {
    let c = find(i);
    result.push({
      id: "p" + i,
      name: c.name,
      city: c.city,
      zone: "town" + i,
      img: i,
      bio: bios[i],
      skill: offers[i],
      works: [c],
    });
    result.push({
      id: "n" + i,
      name: neighbors[i],
      city: c.city,
      zone: "town" + i,
      bio: posts[i],
      neighbor: true,
      works: [],
    });
  }
  for (let c of db.campaigns) {
    let id = owner(c);
    if (result.some((p) => p.id === id)) continue;
    result.push({
      id,
      name: c.name,
      city: c.city,
      zone: area(c.city),
      bio: c.idea || c.story,
      works: all.filter((w) => owner(w) === id),
      mine: true,
      ...db.profiles[id],
    });
  }
  return result;
}
const person = (id) => people().find((p) => p.id === id);
const author = () =>
  grow()
    ? db.speaking || people().find((p) => p.mine)?.id || "guest"
    : "visitor";
function identity(id) {
  return (
    person(id) || {
      id,
      name:
        id === "visitor"
          ? db.supporter || T("A neighbor", "အိမ်နီးချင်း")
          : T("Local founder", "ဒေသခံလုပ်ငန်းရှင်"),
      city: "",
      guest: true,
    }
  );
}
function face(p) {
  return p.img != null
    ? `<img class="face" alt="" src="${p.img}.webp">`
    : p.photo
      ? `<img class="face" alt="" src="${E(p.photo)}">`
      : `<span class="face letter">${E(p.name.trim().slice(0, 1))}</span>`;
}
function personLink(p, sub) {
  let body =
    face(p) +
    `<span><strong>${E(p.name)}</strong><small>${E(sub ?? p.city)}</small></span>`;
  return p.guest
    ? `<div class="person">${body}</div>`
    : btn("person:" + p.id, body, "person");
}
function followBtn(p) {
  return p.mine && grow()
    ? btn("editBio:" + p.id, T("Edit profile", "ကိုယ်ရေးပြင်မည်"), "chip")
    : btn(
        "follow:" + p.id,
        icon(following(p.id) ? "check" : "user-plus") +
          (following(p.id)
            ? T("Following", "စောင့်ကြည့်နေသည်")
            : T("Follow", "စောင့်ကြည့်မည်")),
        following(p.id) ? "chip flex" : "btn compact",
      );
}
function age(time) {
  let elapsed = Math.max(0, Math.floor((Date.now() - time) / 60000));
  return elapsed < 1
    ? T("Just now", "ယခုပင်")
    : elapsed < 60
      ? elapsed + T(" min ago", " မိနစ်ခန့်က")
      : elapsed < 1440
        ? Math.floor(elapsed / 60) + T(" hr ago", " နာရီခန့်က")
        : new Date(time).toLocaleDateString(db.my ? "my-MM" : "en-GB", {
            day: "numeric",
            month: "short",
          });
}
function feedData() {
  let seed = [
    T(
      "At 6:30 the tea shop called back. They wanted another tray! I wrote the order on a flour bag because I couldn’t find my notebook.",
      "၆ နာရီခွဲမှာ လက်ဖက်ရည်ဆိုင်က နောက်တစ်ဗန်း ထပ်မှာတယ်။ စာအုပ်ရှာမတွေ့လို့ ဂျုံအိတ်ပေါ်မှာ မှတ်လိုက်ရတယ်။",
    ),
    T(
      "The first uniforms are ready. We left the hems loose until the children try them on this weekend. Does anyone have a spare measuring tape for fitting day?",
      "ပထမဆုံး ကျောင်းဝတ်စုံတွေ ရပါပြီ။ ဒီအပတ် ကလေးတွေ စမ်းဝတ်ပြီးမှ အနားသတ်မယ်။ တိုင်းကြိုး အပိုရှိသူရှိလား။",
    ),
    T(
      "We picked this basket before the mist lifted. Two families asked for half baskets this week, so I’m trying a smaller size.",
      "မြူမကွဲခင် ဒီတစ်ခြင်း ခူးပြီးပြီ။ နှစ်အိမ်က တစ်ဝက်ပဲ တောင်းလို့ ခြင်းငယ်လေးတွေ စမ်းနေတယ်။",
    ),
    T(
      "My aunt recognized the pattern on our new scarf. She used to weave it in red, so we kept a red stripe for her.",
      "အဒေါ်က ပဝါသစ်ရဲ့ အဆင်ကို မှတ်မိတယ်။ သူက အနီနဲ့ ရက်ခဲ့လို့ သူ့အတွက် အနီတစ်ကြောင်း ထည့်ထားတယ်။",
    ),
    T(
      "A neighbor asked if she could bring her own jar. Now we weigh the empty jar first and refill it with rice or beans.",
      "အိမ်နီးချင်းက ကိုယ့်ပုလင်းယူလာလို့ရမလား မေးတယ်။ အခု ပုလင်းအလွတ်ကို အရင်ချိန်ပြီးမှ ဆန်နဲ့ ပဲ ထည့်ပေးနေပြီ။",
    ),
    T(
      "We steamed 20 portions for the morning market and had two left by eight. Next time I’ll make a few extra for the bus drivers.",
      "မနက်ဈေးအတွက် ပွဲ ၂၀ ပေါင်းတာ ရှစ်နာရီမှာ နှစ်ပွဲပဲကျန်တယ်။ နောက်တစ်ခါ ကားဆရာတွေအတွက် ပိုလုပ်မယ်။",
    ),
  ];
  let list = [...db.posts];
  for (let p of people()) {
    if (p.mine) continue;
    let i = +p.id.slice(1);
    list.push({
      key: p.id,
      by: p.id,
      zone: p.zone,
      text: p.neighbor ? p.bio : seed[i],
      img: p.img,
      cid: p.neighbor ? null : i,
      time:
        db.social -
        60000 * ([23, 118, 235, 410, 910, 1600][i] + (p.neighbor ? 330 : 0)),
    });
  }
  for (let c of db.campaigns) {
    let base = { by: owner(c), zone: area(c.city), cid: c.id };
    list.push({
      ...base,
      key: "launch" + c.id,
      text: c.story,
      photo: c.photo,
      time: c.id,
      launch: true,
    });
    for (let u of c.updates || [])
      list.push({
        ...base,
        key: "update" + u.time,
        text: u.text,
        time: u.time,
      });
  }
  for (let s of db.stories) {
    let p = people().find((p) => p.mine && norm(p.name) === norm(s.name));
    if (p)
      list.push({
        key: "story" + s.id,
        by: p.id,
        zone: p.zone,
        text: s.story,
        title: s.title,
        time: Number(s.id) || db.social,
      });
  }
  return list.sort((a, b) => b.time - a.time);
}
function postCard(post) {
  let p = identity(post.by),
    c = post.cid != null ? find(post.cid) : null,
    liked = db.hearts.includes(post.key),
    replies = db.replies.filter((r) => r.key === post.key);
  return `<article class="box dispatch" id="post-${post.key}"><div class="row">${personLink(p, [townName(post.zone), age(post.time)].filter(Boolean).join(" · "))}${!p.guest && p.id !== db.person && !(p.mine && grow()) ? followBtn(p) : ""}</div>
${post.title ? `<h3>${E(post.title)}</h3>` : ""}<p class="preserve">${E(post.text)}</p>
${post.img != null || post.photo ? `<img class="scene" alt="${E(c?.title)}" src="${post.photo ? E(post.photo) : "work" + post.img + ".webp"}">` : ""}
${c ? btn("view:" + c.id, `<span>${E(c.title)}</span><b>${Math.floor((100 * raised(c)) / c.goal)}% ${T("funded", "ရရှိ")}</b>`, "row linked") : ""}
<div class="flex actions">${btn("heart:" + post.key, icon("heart") + (liked ? T("Cheered", "အားပေးပြီး") : T("Cheer", "အားပေးမည်")), "flex " + (liked ? "liked" : ""))}${btn("comment:" + post.key, icon("message-circle") + T("Reply", "စာပြန်မည်") + (replies.length ? " (" + replies.length + ")" : ""), "flex")}</div>
${replies.map((r) => `<div class="comment">${personLink(identity(r.by), age(r.time))}<p>${E(r.text)}</p></div>`).join("")}</article>`;
}
function zones() {
  return [...new Set(people().map((p) => p.zone))];
}
function townName(z) {
  return people().find((p) => p.zone === z)?.city || "";
}
function local() {
  return db.area || people().find((p) => p.mine)?.zone || "town0";
}
function hub() {
  return T("Neighborhoods", "ရပ်ကွက်များ");
}
function profile() {
  let p = person(db.person),
    related = people().filter((x) => x.id !== p.id && x.zone === p.zone),
    posts = feedData().filter((x) => x.by === p.id);
  return `<div class="crumb">${btn("community", communityLabel(), "tag")} / ${E(p.name)}</div>
<section class="box identity">${p.img != null || p.photo ? `<img class="founderPic" src="${p.img != null ? p.img + ".webp" : E(p.photo)}" alt="${E(p.name)}">` : face(p)}
<div class="stack"><div class="row wrap"><h1>${E(p.name)}</h1>${followBtn(p)}</div>
${btn("zone:" + zones().indexOf(p.zone), icon("map-pin") + E(p.city), "flex tag")}
<p>${E(p.bio)}</p>${p.skill ? `<b>${T("Ask me about", "မေးမြန်းနိုင်သည်")} · ${E(p.skill)}</b>` : ""}
${p.mine && grow() ? btn("compose:" + p.id, T("Post to my neighborhood", "ရပ်ကွက်တွင်ရေးမည်"), "flex tag") : posts.length ? btn("comment:" + posts[0].key, icon("message-circle") + T("Reply to latest post", "နောက်ဆုံးစာကို ပြန်ဖြေမည်"), "flex tag") : ""}</div></section>
<div class="columns social"><div class="stack"><h2>${T("Recent posts", "နောက်ဆုံးစာများ")}</h2>${posts.map(postCard).join("")}</div><aside class="stack">${p.works.length ? `<h3>${T("Campaigns", "စီမံကိန်းများ")}</h3>${p.works.map(card).join("")}` : ""}${p.img < 3 ? btn("story:" + storyList().findIndex((s) => !s.id && s.cat === p.img), icon("book-open") + T("Read my story", "အတွေ့အကြုံ ဖတ်ရန်"), "flex tag") : ""}${related.length ? `<h3>${T("In the neighborhood", "အနီးအနားမှ")}</h3>${related.map((x) => personLink(x)).join("")}` : ""}</aside></div>`;
}

function notices() {
  let posts = feedData(),
    items = [];
  for (let r of db.replies) {
    let post = posts.find((x) => x.key === r.key);
    if (!post) continue;
    let own = (id) =>
      grow() ? id === "guest" || id.startsWith("u") : id === "visitor";
    if (
      !own(r.by) &&
      (own(post.by) ||
        db.replies.some(
          (x) => x.key === post.key && x.time < r.time && own(x.by),
        ))
    ) {
      items.push({
        time: r.time,
        title: identity(r.by).name + " · " + T("Replied", "စာပြန်သည်"),
        text: r.text,
        a: "thread:" + post.key,
      });
    }
  }
  for (let e of db.events) {
    let c = find(e.id);
    if (!c) continue;
    if (grow() && db.campaigns.includes(c))
      items.push({
        time: e.time || 0,
        title: (e.from || T("A neighbor", "အိမ်နီးချင်း")) + " · " + kind()[e.k],
        text:
          c.title +
          " · " +
          (e.amount ? money(e.amount) : e.text) +
          (e.note ? " — " + e.note : ""),
        a: "view:" + c.id,
      });
    if (!grow() && e.thanks)
      items.push({
        time: e.thanked || e.time || 0,
        title: c.name + " · " + T("Thank-you", "ကျေးဇူးတင်စာ"),
        text: e.thanks,
        a: "impact",
      });
  }
  return items.sort((a, b) => b.time - a.time);
}
function activity() {
  let list = notices();
  return `<div class="stack"><h2>${T("Your activity", "သင့်လှုပ်ရှားမှု")}</h2><p>${T("Replies and support for your current role.", "ယခုအခန်းကဏ္ဍအတွက် ပြန်စာနှင့် ကူညီမှုများ။")}</p>${list.map((x) => btn(x.a, `<b>${E(x.title)}</b><p>${E(x.text)}</p><small>${x.time ? age(x.time) : ""}</small>`, "box notification")).join("") || `<div class="box stack"><h3>${T("No replies yet", "ပြန်စာ မရှိသေးပါ")}</h3><p>${T("Ask a question in your neighborhood. Replies will appear here.", "သင့်ရပ်ကွက်မှာ မေးခွန်းမေးပါ။ ပြန်စာတွေ ဒီမှာ တွေ့ရပါမယ်။")}</p>${btn("compose", T("Start a conversation", "စကားစမည်"), "tag")}</div>`}</div>`;
}

function community() {
  let tab = db.tab || "for",
    z = local(),
    list = people(),
    nearby = list.filter((p) => p.zone === z),
    all = feedData(),
    backed = new Set(
      campaigns()
        .filter((c) => events(c).length)
        .map(owner),
    );
  let rank = (p) =>
    db.follows.includes(p.by) ||
    backed.has(p.by) ||
    p.by === author() ||
    db.replies.some((r) => r.key === p.key && r.by === author())
      ? 2
      : p.zone === z
        ? 1
        : 0;
  let feed =
    tab === "place"
      ? all.filter((p) => p.zone === z)
      : tab === "follow"
        ? all.filter((p) => following(p.by))
        : all.sort((a, b) => rank(b) - rank(a) || b.time - a.time);
  let tabs = [
    ["for", T("For you", "သင့်အတွက်")],
    ["follow", T("Following", "စောင့်ကြည့်ထားသည်")],
    ["place", T("Neighborhood", "ရပ်ကွက်")],
    ["people", T("People", "လူများ")],
    [
      "activity",
      T("Activity", "လှုပ်ရှားမှု") +
        (notices().length ? " (" + notices().length + ")" : ""),
    ],
  ];
  let localList =
    tab === "follow" ? list.filter((p) => following(p.id)) : nearby;
  return `<div class="row wrap"><h1>${communityLabel()}</h1>${btn("compose", icon("pen-line") + T("Write a post", "စာရေးမည်"))}</div>
<div class="row wrap topics"><div class="flex wrap">${tabs.map(([v, t]) => btn("feed:" + v, t, tab === v ? "selected" : "")).join("")}</div><label class="place">${icon("map-pin")}<select id="district" aria-label="${hub()}">${zones()
    .map(
      (key, j) =>
        `<option value="${j}" ${z === key ? "selected" : ""}>${E(townName(key))}</option>`,
    )
    .join("")}</select></label></div>
${
  tab === "people"
    ? `<input id="who" type="search" placeholder="${T("Search by name, town or skill", "အမည်၊ မြို့၊ ကျွမ်းကျင်မှု ရှာရန်")}"><div class="grid" id="members">${directory("")}</div>`
    : `<div class="columns social"><div class="stack">${tab === "activity" ? activity() : `${tab === "place" ? `<h2>${E(townName(z))}</h2>` : tab === "for" ? `<p>${T("People you follow or support come first, then news from", "သင်အားပေးသူများနောက်တွင် ဖော်ပြမည့် ဒေသသတင်း")} ${E(townName(z))}.</p>` : ""}${feed.map(postCard).join("") || `<div class="box stack"><h3>${T("Whose work would you like to follow?", "ဘယ်သူ့လုပ်ငန်းကို စောင့်ကြည့်ချင်လဲ။")}</h3>${btn("feed:people", T("Meet the community", "အဖွဲ့ဝင်များတွေ့ရန်"), "tag")}</div>`}`}</div>
<aside class="stack"><div class="box stack"><h3>${tab === "follow" ? tabs[1][1] : T("Neighbors in ", "အနီးအနားမှ ") + E(townName(z))}</h3>${localList.map((p) => personLink(p, p.skill || p.city)).join("")}${btn("feed:people", T("Browse all members", "အဖွဲ့ဝင်အားလုံး"), "tag")}</div><div class="box stack"><h3>${hub()}</h3>${zones()
        .map((key, j) =>
          btn(
            "zone:" + j,
            E(townName(key)) + icon("map-pin"),
            "row " + (z === key ? "tag" : ""),
          ),
        )
        .join("")}</div></aside></div>`
}`;
}
function directory(q) {
  return (
    people()
      .filter((p) =>
        norm([p.name, p.city, p.skill, p.bio].join(" ")).includes(norm(q)),
      )
      .map(
        (p) =>
          `<div class="box stack">${personLink(p)}<p>${E(p.skill || p.bio.slice(0, 110))}</p><div class="flex wrap">${followBtn(p)}${btn("person:" + p.id, T("Profile", "ကိုယ်ရေး"), "tag")}</div></div>`,
      )
      .join("") || T("No members found.", "မတွေ့ပါ။")
  );
}
function rememberProfile(id) {
  db.person = id;
  go("profile");
}
function redraw(key) {
  let ref = key && document.getElementById("post-" + key),
    top = ref?.getBoundingClientRect().top;
  render();
  let next = key && document.getElementById("post-" + key);
  if (next && ref) window.scrollBy(0, next.getBoundingClientRect().top - top);
}
function writePost(id) {
  let mine = people().filter((p) => p.mine),
    personId = id || author(),
    p = identity(personId);
  modal(
    T("Neighborhood post", "ရပ်ကွက်စာ"),
    `<form class="stack" id="write">${
      grow() && mine.length
        ? select(
            "by",
            T("Posting as", "ရေးသားသူ"),
            mine.map((a) => [a.id, a.name]),
            personId,
          )
        : `<b>${E(p.name)}</b>`
    }${select(
      "zone",
      T("Share in", "မျှဝေမည့်နေရာ"),
      zones().map((z, j) => [j, townName(z)]),
      zones().indexOf(id ? p.zone : local()),
    )}${field("text", T("What can you offer or use a hand with?", "ဘာကူညီနိုင်လဲ၊ ဘာလိုအပ်လဲ။"), "", "area")}<small>${T("Visible to both roles in this browser. Leave out personal contact details.", "ဤဘရောက်ဇာမှာ နှစ်ဖက်လုံး မြင်နိုင်ပါတယ်။ ကိုယ်ရေးဆက်သွယ်ရန် အချက်အလက် မထည့်ပါနှင့်။")}</small>${submit(T("Share post", "မျှဝေမည်"))}</form>`,
  );
}
function editProfile(p) {
  modal(
    T("Edit profile", "ကိုယ်ရေးပြင်ရန်"),
    `<form id="bio" data-id="${p.id}" class="stack">${field("name", T("Public name", "အမည်"), p.name)}${field("bio", T("About me", "ကိုယ်ရေးအကျဉ်း"), p.bio, "area")}${field("skill", T("Ask me about", "မေးမြန်းနိုင်သည်"), p.skill || cats()[p.works[0].cat])}<label>${T("Profile photo (optional)", "ကိုယ်ရေးဓာတ်ပုံ (မထည့်လည်းရသည်)")}<input type="file" accept="image/jpeg,image/png,image/webp" id="headshot"></label>${submit(T("Save profile", "သိမ်းမည်"))}</form>`,
  );
}

function communityStrip() {
  return btn(
    "community",
    '<span class="faces">' +
      [0, 1, 2].map((i) => face(person("p" + i))).join("") +
      "</span><span>" +
      T("Meet your neighbors", "အိမ်နီးချင်းများနှင့် တွေ့မည်") +
      "<small>" +
      T(
        "See what people are making, offering and looking for.",
        "ဒေသတွင်း ကူညီမှုများနှင့် လိုအပ်ချက်များ ကြည့်ပါ။",
      ) +
      "</small></span>",
    "neighborStrip flex",
  );
}
db.stories.forEach((s, i) => (s.id ??= "legacy" + i));
document.addEventListener("click", (ev) => {
  let el = ev.target.closest("[data-a]");
  if (!el) return;
  let [a, i, k] = el.dataset.a.split(":");
  if (a === "switch" && ["community", "profile"].includes(db.page))
    return go(db.page, grow() ? "support" : "grow");
  if (a === "switch") a = grow() ? "support" : "grow";
  switch (a) {
    case "thread": {
      let post = feedData().find((x) => x.key === i);
      db.area = post.zone;
      db.tab = "place";
      db.person = null;
      go("community");
      document
        .getElementById("post-" + i)
        ?.lastElementChild.scrollIntoView({ block: "center" });
      return;
    }
    case "community":
      db.person = null;
      return go("community", db.role || "support");
    case "person":
      return rememberProfile(i);
    case "zone":
      db.area = zones()[+i];
      db.tab = "place";
      db.person = null;
      return go("community");
    case "feed":
      db.tab = i;
      db.person = null;
      return go("community");
    case "editBio":
      return editProfile(person(i));
    case "compose":
      return writePost(i);
    case "follow": {
      let current = following(i),
        query = $("#who")?.value;
      db.follows = current
        ? db.follows.filter((x) => x !== i)
        : [...db.follows, i];
      redraw(el.closest(".dispatch")?.id.slice(5));
      if (query) {
        $("#who").value = query;
        $("#members").innerHTML = directory(query);
        lucide.createIcons();
      }
      return toast(
        (current
          ? T("Unfollowed", "စောင့်ကြည့်မှုရပ်သည်")
          : T("Following", "စောင့်ကြည့်ထားသည်")) +
          " · " +
          person(i).name,
      );
    }
    case "heart":
      db.hearts = db.hearts.includes(i)
        ? db.hearts.filter((x) => x !== i)
        : [...db.hearts, i];
      return redraw(i);
    case "comment": {
      let post = feedData().find((x) => x.key === i);
      return modal(
        T("Reply to ", "စာပြန်ရန် ") + E(identity(post.by).name),
        `<p>${E(post.text.slice(0, 220))}</p><form id="comment" data-id="${i}" class="stack">${field("text", T("Public reply as ", "ပြန်စာရေးသူ ") + E(identity(author()).name), "", "area")}${submit(T("Post reply", "စာပြန်မည်"))}</form>`,
      );
    }

    case "calc":
      return calculator();
    case "step":
      return stepTo(+i);
    case "add":
      capture();
      db.draft.items.push({ item: "", price: "" });
      render();
      return [...document.querySelectorAll("[name^=item]")].at(-1).focus();
    case "remove":
      capture();
      db.draft.items.splice(+i, 1);
      db.draft.goal = funds(db.draft);
      return render();
    case "dropPhoto":
      delete db.draft.photo;
      return render();
    case "amount": {
      let input = $("#pledge input[name=amount]");
      input.value = i;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }
    case "asSupporter":
      db.current = i;
      db.origin = "discover";
      return go("detail", "support");
    case "thanks":
      return noteForm(
        "thanks",
        i,
        T("Send a thank-you", "ကျေးဇူးတင်စာပို့မည်"),
        T("A message for", "စာလက်ခံသူ") +
          " " +
          E(db.events[i].from || T("your supporter", "ကူညီသူ")),
      );
    case "update":
      return noteForm(
        "update",
        i,
        E(find(i).title),
        T(
          "What happened since you last wrote?",
          "နောက်ဆုံးရေးပြီးကတည်းက ဘာထူးခြားလဲ။",
        ),
      );
    case "saved":
      el.classList.toggle("kept");
      return refreshShelf();
    case "keep": {
      let key = storyKey(storyList()[i]);
      db.saved ??= [];
      db.saved = db.saved.includes(key)
        ? db.saved.filter((x) => x !== key)
        : [...db.saved, key];
      save();
      return refreshShelf();
    }

    case "personal": return go("personal",db.role||"grow");
    case "mentorAI": return go("mentorAI",db.role||"grow");
    case "home":
      return go("home", db.role || "grow");
    case "theme":
      return toggleTheme();
    case "grow":
      return go("dash", "grow");
    case "support":
      return go("discover", "support");
    case "help":
      return modal(
        T("How it works", "အသုံးပြုပုံ"),
        `<h3>${T("Grow my business", "လုပ်ငန်း တိုးချဲ့မယ်")}</h3><p>${T("Use the planner to turn a business idea into a campaign. Publish it, ask mentors for advice and track support.", "လုပ်ငန်းစိတ်ကူးကို အစီအစဉ်ရေးပြီး တင်ပါ။ အကြံတောင်းပြီး ကူညီမှုများကြည့်ပါ။")}</p><h3>${T("Support women", "အမျိုးသမီးများကို ကူညီမယ်")}</h3><p>${T("Discover campaigns, donate, lend at 0% interest, offer tools or become a mentor. Switch roles to see your impact.", "စီမံကိန်းရှာပြီး လှူဒါန်း၊ အတိုးမဲ့ချေး၊ ပစ္စည်းပေး သို့မဟုတ် အကြံပေးပါ။ ကူညီမှုကြည့်ဖို့ အခန်းကဏ္ဍပြောင်းပါ။")}</p><p class="note">${T("This is a simulation with fictional profiles. Changes stay in this browser. Use sample data only.", "နမူနာလူပုဂ္ဂိုလ်များဖြင့် သရုပ်ပြခြင်းဖြစ်သည်။ ဤဘရောက်ဇာတွင်သာ သိမ်းပါမည်။ နမူနာအချက်အလက်ကိုသာ သုံးပါ။")}</p>${btn("close", T("Got it", "နားလည်ပါပြီ"))}`,
      );
    case "close":
      return dialog.close();
    case "reset":
      return modal(
        T("Reset demo?", "အစမှပြန်စမလား။"),
        T(
          "Clear your drafts, campaigns, stories and offers on this browser and restore the samples?",
          "ဤဘရောက်ဇာမှ မူကြမ်း၊ စီမံကိန်း၊ အတွေ့အကြုံနှင့် ကူညီမှုများကို ဖျက်ပြီး နမူနာများ ပြန်ထားမလား။",
        ) + btn("clear", T("Reset demo", "အစမှပြန်စမည်")),
      );
    case "clear":
      db = initial();
      return go("", "");
    case "sample":
      db.draft = {
        step: 0,
        items: [
          { item: T("Flour and coconut", "ဂျုံနှင့်အုန်းသီး"), price: 55000 },
          { item: T("Two baking trays", "မုန့်ဗန်းနှစ်ချပ်"), price: 30000 },
          { item: T("Paper bags", "စက္ကူအိတ်"), price: 15000 },
        ],
        name: "Khin May",
        city: "Yangon",
        cat: 0,
        title: T("May’s home bakery", "မေ့အိမ်တွင်းမုန့်ဆိုင်"),
        idea: T(
          "I will bake coconut buns for nearby tea shops and take breakfast orders from my neighbors.",
          "လက်ဖက်ရည်ဆိုင်တွေအတွက် အုန်းမုန့်ဖုတ်ပြီး အိမ်နီးချင်းတွေဆီက မနက်စာအော်ဒါ လက်ခံပါမယ်။",
        ),
        tools: T("Flour, coconut and a baking tray", "ဂျုံမှုန့်၊ အုန်းသီးနှင့် မုန့်ဗန်း"),
        goal: 100000,
        type: "both",
      };
      return go("create");
    case "view":
      return view(find(i));
    case "give":
      return give(find(i), Number(k));
    case "story": {
      let s = storyList()[i];
      return modal(
        E(s.title),
        pic(s.cat) +
          `<b>${E(s.name)}</b>${!s.id ? btn("person:p" + s.cat, T("View profile", "ကိုယ်ရေးကြည့်မည်"), "tag") : ""}<p class="preserve">${E(s.story)}</p>` +
          btn(
            grow() ? "create" : "discover",
            grow()
              ? T("Plan my business", "အစီအစဉ်ဆွဲမည်")
              : T("Explore businesses", "လုပ်ငန်းရှာမည်"),
          ),
      );
    }
    case "share":
      return modal(
        T("Share a story", "အတွေ့အကြုံမျှဝေရန်"),
        `<form id="post" class="stack">${field("name", T("Your name", "အမည်"))}${field("title", T("Title", "ခေါင်းစဉ်"))}${catSelect(0)}${field("story", T("What worked for you?", "ဘယ်လိုအောင်မြင်ခဲ့သလဲ။"), "", "area")}${submit(T("Publish story", "မျှဝေမည်"))}</form>`,
      );
    case "join":
      return modal(
        T("Mentor profile", "အကြံပေးကိုယ်ရေး"),
        `<form id="join" class="stack">${field("name", T("Name", "အမည်"), db.mentor?.name)}${field("skill", T("Expertise", "ကျွမ်းကျင်မှု"), db.mentor?.skill)}${catSelect(db.mentor?.cat)}${submit(T("Save profile", "သိမ်းမည်"))}</form>`,
      );
    case "ask": {
      let m = mentorsList()[i];
      return modal(
        E(m.name),
        pic(m.cat) +
          `<b>${E(m.skill)}</b>` +
          (grow()
            ? `<form class="stack" id="ask" data-id="${i}">${field("text", T("Your question", "မေးခွန်း"), "", "area")}${submit(T("Request mentorship", "အကြံတောင်းမည်"))}</form>`
            : E(
                m.advice ||
                  T(
                    "Your mentor profile is visible to entrepreneurs.",
                    "သင့်ကိုယ်ရေးကို လုပ်ငန်းရှင်များ မြင်နိုင်ပါပြီ။",
                  ),
              )),
      );
    }
    case "reply":
      return modal(
        T("Mentor reply", "အကြံပြန်ပေးရန်"),
        `<form class="stack" id="reply" data-id="${i}">${E(db.events[i].text)}${field("response", T("Advice", "အကြံပြုချက်"), "", "area")}${submit(T("Send", "ပို့မည်"))}</form>`,
      );
    default:
      go(a);
  }
});
const data = (f) => Object.fromEntries(new FormData(f));
document.addEventListener("input", (e) => {
  let t = e.target;
  t.setCustomValidity?.("");
  if (t.form?.id === "plan") {
    capture();
    let d = db.draft;
    $("#sampleTitle").textContent = d.title || "";
    $("#sampleName").textContent = [d.name, d.city].filter(Boolean).join(" · ");
    $("#sampleGoal").textContent = money(d.goal);
    if ($("#sum")) $("#sum").textContent = money(d.goal);
    if (t.name === "cat" && !d.photo) $(".preview img").src = d.cat + ".webp";
  }
  if (t.id === "who") {
    $("#members").innerHTML = directory(t.value);
    lucide.createIcons();
  }
  if (t.form?.id === "price") $("#estimate").innerHTML = estimate(data(t.form));
  if (t.name === "amount")
    $("#effect").innerHTML = effect(find(t.form.dataset.id), Number(t.value));
  if (["storySearch", "storyCat"].includes(t.id)) refreshShelf();
  if (["filter", "query"].includes(t.id)) {
    let v = $("#filter").value,
      q = $("#query").value.toLowerCase().trim();
    $("#results").innerHTML =
      campaigns()
        .filter(
          (c) =>
            (!v || c.cat == v) &&
            [c.title, c.city, c.name, cats()[c.cat]]
              .join(" ")
              .toLowerCase()
              .includes(q),
        )
        .map(card)
        .join("") || T("No matches. Try another search.", "မတွေ့ပါ။ ထပ်ရှာပါ။");
  }
});
document.addEventListener("change", (e) => {
  if (e.target.id === "district") {
    db.area = zones()[+e.target.value];
    db.tab = "place";
    return go("community");
  }
  if (e.target.id === "photo") return loadPhoto(e.target.files[0]);
  if (e.target.id === "lang") {
    db.my = !!e.target.selectedIndex;
    render();
  }
});
document.addEventListener("submit", async (e) => {
  e.preventDefault();
  let f = e.target,
    o = data(f),
    i = f.dataset.id;
  for (let el of f.querySelectorAll("input,textarea"))
    if (el.required && !el.value.trim()) {
      el.setCustomValidity(T("Please enter text.", "စာထည့်ပါ။"));
      el.reportValidity();
      return;
    }
  switch (f.id) {
    case "write": {
      let by = o.by || author(),
        zone = zones()[+o.zone],
        time = Date.now();
      db.posts.unshift({ by, zone, text: o.text, time, key: "post" + time });
      db.tab = "place";
      db.area = zone;
      db.person = null;
      go("community");
      return toast(T("Post shared", "မျှဝေပြီးပါပြီ"));
    }
    case "comment": {
      db.replies.push({ time: Date.now(), by: author(), key: i, text: o.text });
      redraw(i);
      document
        .getElementById("post-" + i)
        ?.lastElementChild.scrollIntoView({ block: "center" });
      return;
    }
    case "bio": {
      let p = person(i),
        photo = p.photo,
        upload = $("#headshot").files[0];
      if (upload) {
        try {
          let bitmap = await createImageBitmap(upload),
            canvas = document.createElement("canvas"),
            size = Math.min(bitmap.width, bitmap.height);
          canvas.width = canvas.height = 320;
          canvas
            .getContext("2d")
            .drawImage(
              bitmap,
              (bitmap.width - size) / 2,
              (bitmap.height - size) / 2,
              size,
              size,
              0,
              0,
              320,
              320,
            );
          bitmap.close();
          photo = canvas.toDataURL("image/jpeg", 0.8);
        } catch {
          return $("#headshot").setCustomValidity(
            T("Select a valid image", "မှန်ကန်သောပုံ ရွေးပါ။"),
          );
        }
        if (!f.isConnected) return;
      }
      db.profiles[i] = { ...o, photo };
      p.works.forEach((c) => (c.name = o.name));
      render();
      return toast(T("Profile updated", "ပြင်ပြီးပါပြီ"));
    }

    case "price":
      db.pricing = o;
      go("dash");
      $(".page .entry.stack").scrollIntoView({ block: "center" });
      return;
    case "plan":
      capture();
      return nextStep(db.draft);
    case "update": {
      let c = find(i);
      c.updates ??= [];
      c.updates.unshift({ time: Date.now(), text: o.text });
      view(c);
      return toast(T("Update posted", "သတင်းတင်ပြီးပါပြီ"));
    }
    case "thanks":
      db.events[i].thanked = Date.now();
      db.events[i].thanks = o.text;
      render();
      return toast(
        T("Thank-you saved in My impact", "ကူညီမှုများတွင် ကျေးဇူးတင်စာ သိမ်းပြီးပါပြီ"),
      );
    case "pledge": {
      let k = Number(f.dataset.k),
        c = find(i);
      db.supporter = o.from;
      db.events.unshift({
        time: Date.now(),
        from: o.from,
        note: o.note,
        id: i,
        k,
        amount: Number(o.amount) || 0,
        text: o.text,
      });
      render();
      return modal(
        T("Offer recorded", "ကူညီမှု မှတ်တမ်းတင်ပြီးပါပြီ"),
        `<h3>${E(c.title)}</h3><p>${kind()[k]} · ${o.amount ? money(o.amount) : E(o.text)}</p><div>${progress(c)}</div>${btn("impact", T("View my impact", "ကူညီမှုကြည့်မည်"))}${btn("grow", T("Switch to entrepreneur", "လုပ်ငန်းရှင်အဖြစ် ပြောင်းမည်"), "btn outline")}`,
      );
    }
    case "post":
      db.stories.unshift({ ...o, id: Date.now() });
      return go("stories");
    case "join":
      db.mentor = o;
      return go("mentors");
    case "ask": {
      let m = mentorsList()[i];
      db.events.unshift({
        name: m.name,
        k: 3,
        text: o.text,
        response: m.advice || "",
        custom: !m.advice,
      });
      go("dash");
      $(".resources").scrollIntoView({ block: "center" });
      return toast(T("Question sent", "မေးခွန်းပို့ပြီးပါပြီ"));
    }
    case "reply":
      db.events[i].response = o.response;
      render();
      return toast(T("Reply sent", "စာပြန်ပြီးပါပြီ"));
  }
});

function aiControls(){return `<section class="ai-tools"><div class="flex wrap"><button type="button" id="ai-record" class="tag">🎙 ${T('Record / Stop (max 2 min)','အသံဖမ်း / ရပ် (၂ မိနစ်)')}</button><button type="button" id="ai-generate" class="btn">✦ ${T('Generate AI draft','AI ဖြင့် မူကြမ်းရေးရန်')}</button></div><small id="ai-status" role="status"></small></section>`;}
function aiPreview(d){return `<section class="box ai-preview"><h3>✦ ${T('AI draft','AI မူကြမ်း')}</h3>${d.aiGenerated?`<h4>${E(d.title)}</h4><p class="preserve">${E(d.story)}</p><b>${T('First milestone','ပထမပန်းတိုင်')}</b><p class="preserve">${E(d.milestone)}</p>`:`<p>${T('Your generated draft will appear here.','AI ရေးပေးသော မူကြမ်း ဤနေရာတွင် ပေါ်မည်။')}</p>`}</section>`;}
let aiRecorder=null, aiBusy=false;
async function plannerRequest(url,body){const res=await fetch(url,{method:'POST',body:body instanceof FormData?body:JSON.stringify(body),headers:body instanceof FormData?{}:{'Content-Type':'application/json'}});const result=await res.json();if(!res.ok)throw Error(typeof result.detail==='string'?result.detail:'Request failed');return result;}
function aiStatus(msg){const el=$('#ai-status');if(el)el.textContent=msg;}
document.addEventListener('click',async e=>{const id=e.target.closest('button')?.id;if(!['ai-record','ai-generate'].includes(id))return;if(id==='ai-record'&&aiRecorder?.state==='recording'){aiRecorder.stop();return;}if(aiBusy||aiRecorder?.state==='recording')return;const d=prepare();capture();aiBusy=true;let tick;try{if(id==='ai-record'){if(!navigator.mediaDevices?.getUserMedia)throw Error('Microphone requires HTTPS or localhost');const stream=await navigator.mediaDevices.getUserMedia({audio:true});try{aiRecorder=new MediaRecorder(stream);}catch(err){stream.getTracks().forEach(t=>t.stop());throw err;}const parts=[];aiRecorder.ondataavailable=x=>{if(x.data.size)parts.push(x.data);};aiRecorder.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());aiBusy=true;try{aiStatus(T('Transcribing…','အသံမှ စာပြောင်းနေသည်…'));const form=new FormData();form.append('audio',new Blob(parts,{type:aiRecorder.mimeType}),'voice.webm');const out=await plannerRequest('/api/planner/voice',form);if(!out.text?.trim())throw Error('No speech detected');if(db.draft===d){capture();const key=d.step===2?'story':'idea';d[key]=[d[key],out.text].filter(Boolean).join('\n').slice(0,1800);render();aiStatus(T('Transcription ready','စာသားရရှိပါပြီ'));}}catch(err){aiStatus(err.message);}finally{aiBusy=false;aiRecorder=null;}};aiRecorder.start();setTimeout(()=>{if(aiRecorder?.state==='recording')aiRecorder.stop()},120000);aiStatus(T('Recording… press again to stop','အသံဖမ်းနေသည်… ရပ်ရန် ထပ်နှိပ်ပါ'));return;}const idea=(d.step===2?d.story||d.idea:d.idea)||'';if(!idea.trim())throw Error(T('Enter your idea first','စိတ်ကူး အရင်ရေးပါ'));let seconds=0;aiStatus(T('Generating…','မူကြမ်းရေးနေသည်…'));tick=setInterval(()=>aiStatus(T('Generating… ','မူကြမ်းရေးနေသည်… ')+ ++seconds+'s'),1000);const out=await plannerRequest('/api/planner/draft',{idea,language:db.my?'my':'en',context:JSON.stringify({items:d.items,category:cats()[d.cat]}).slice(0,3000)});if(db.draft===d){capture();Object.assign(d,out,{aiGenerated:true});render();aiStatus(T('Draft ready — review before publishing','မူကြမ်းရပါပြီ။ မတင်မီ စစ်ဆေးပါ။'));}}catch(err){aiStatus(err.message);}finally{clearInterval(tick);aiBusy=false;}});
