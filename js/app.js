const langs={en:"English",ru:"Русский",uz:"O‘zbekcha",tr:"Türkçe"};
const VERSION='8.1';  // увеличивайте при каждом обновлении здесь и в index.html (?v=)
let timer,levels={},syn={},total=0,topics={},ipa=[],en=[];
const app=document.getElementById('app');
const mix=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function el(tag,text,cls){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;app.append(e);return e}
// плавающие кнопки внизу: «Назад» ведёт на предыдущий экран, «Домой» на главный
const nav=document.getElementById('nav'),backText={ru:'Назад',en:'Back',uz:'Orqaga',tr:'Geri'},homeText={ru:'Домой',en:'Home',uz:'Bosh sahifa',tr:'Ana sayfa'};
function backTo(screen){
  const [back,home]=nav.children;
  back.textContent='⬅️ '+backText[native];back.onclick=screen;
  home.textContent='🏠 '+homeText[native];home.onclick=menu;
  nav.hidden=false;
}
let native='ru',target='en';
try{native=localStorage.native||native;target=localStorage.target||target}catch(e){}
// то же правило имён, что и в tools/make_audio.py
function fileName(text){
  return text.replace(/[<>:"\/\\|?*]/g,'').replace(/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?=\.|$)/i,'$1_');
}
let player=null;
function stopAll(){  // остановить звук и переход к следующей карточке
  clearTimeout(timer);
  const a=player;player=null;
  if(a)a.pause();
  if(window.speechSynthesis)speechSynthesis.cancel();
}
// done вызывается, когда слово дозвучало
function say(word,lang=target,done){
  if(player){const old=player;player=null;old.pause()}
  // эти файлы названы с маленькой буквы, а GitHub различает регистр
  const text=word.replace(/ \(.*\)/,'').replace(/^(March|May|Земля|Yer|Dünya)$/,m=>m.toLowerCase());
  const a=player=new Audio(`audio/${lang}/${encodeURIComponent(fileName(text))}.mp3`);
  a.playbackRate=settings.speed;
  a.onended=()=>{if(player===a&&done)done()};
  a.play().catch(()=>{if(player===a)speak(text,lang,done)});
}
function speak(text,lang,done){
  if(!window.speechSynthesis){if(done)done();else alert("🔇");return}
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(text);
  u.lang={en:"en-GB",ru:"ru-RU",uz:"uz-UZ",tr:"tr-TR"}[lang];
  if(done)u.onend=u.onerror=done;
  u.rate=.85*settings.speed;speechSynthesis.speak(u);
}
// Новый пункт настроек: добавьте строку в options (values: варианты по кругу)
const options=[
  {key:'size',values:[20,30,40,50,10],label:{ru:'Карточек за раз',en:'Cards per set',uz:'Bir martada kartalar',tr:'Set başına kart'}},
  {key:'auto',values:[false,true],label:{ru:'Автовоспроизведение',en:'Autoplay audio',uz:'Avtomatik ovoz',tr:'Otomatik ses'}},
  {key:'listen',values:[false,true],label:{ru:'На слух (слово скрыто)',en:'Listening (word hidden)',uz:'Tinglab topish (so‘z yashirin)',tr:'Dinleme (kelime gizli)'}},
  {key:'sayRight',values:[false,true],label:{ru:'Озвучивать правильный ответ',en:'Read the correct answer aloud',uz:'To‘g‘ri javobni ovozli aytish',tr:'Doğru cevabı seslendir'}},
  {key:'speed',values:[1,1.25,0.75],label:{ru:'Скорость озвучки',en:'Audio speed',uz:'Ovoz tezligi',tr:'Ses hızı'}},
  {key:'ipa',values:[true,false],label:{ru:'Транскрипция',en:'Transcription',uz:'Transkripsiya',tr:'Transkripsiyon'}},
  {key:'theme',values:['auto','light','dark'],label:{ru:'Тема',en:'Theme',uz:'Mavzu',tr:'Tema'}}
];
const titles={ru:'Настройки',en:'Settings',uz:'Sozlamalar',tr:'Ayarlar'};
const resetText={ru:'Сбросить прогресс',en:'Reset progress',uz:'Natijalarni o‘chirish',tr:'İlerlemeyi sıfırla'};
const sure={ru:'Нажмите ещё раз',en:'Tap again',uz:'Yana bosing',tr:'Tekrar dokunun'};
function load(k){try{return JSON.parse(localStorage[k]||'{}')}catch(e){return{}}}
function store(k,v){try{localStorage[k]=JSON.stringify(v)}catch(e){}}
let settings=load('settings'),progress=load('progress'),errors=load('errors'),topic='';
for(const o of options)if(!o.values.includes(settings[o.key]))settings[o.key]=o.values[0];
function applyTheme(){document.documentElement.dataset.theme=settings.theme}
function show(v){return v===true?'✅':v===false?'⬜':v==='auto'?'📱':v==='light'?'☀️':v==='dark'?'🌙':v>=10?v:v+'×'}
function settingsScreen(){
  app.textContent='';
  el('h1','⚙️ '+titles[native]);
  for(const o of options)el('button',o.label[native]+': '+show(settings[o.key])).onclick=()=>{
    settings[o.key]=o.values[(o.values.indexOf(settings[o.key])+1)%o.values.length];
    store('settings',settings);applyTheme();settingsScreen();
  };
  const r=el('button','🗑 '+resetText[native]);
  let armed=false;
  r.onclick=()=>{
    if(!armed){armed=true;r.textContent='❗ '+sure[native];return}
    progress={};store('progress',progress);errors={};store('errors',errors);r.textContent='✅';
  };
  backTo(menu);
}
function picker(label,value,set){
  el('p',label);const s=el('select','');
  for(const k in langs)s.add(new Option(langs[k],k,false,k===value));
  s.onchange=()=>set(s.value);
}
// короткие названия (для кнопки «Продолжить») и полные (для списка)
const order=['📘','🗣','🧸','🔬','🎓','💼','🏋','📅'];
const sections={'📘':'NGSL','🗣':'NGSL-Spoken','🧸':'NDL','🔬':'NAWL','🎓':'TSL','💼':'BSL','🏋':'FEL','📅':'NGSL Supplemental'};
const fullNames={'📘':'New General Service List (NGSL)','🗣':'NGSL-Spoken (NGSL-S)','🧸':'New Dolch List (NDL)','🔬':'New Academic Word List (NAWL)','🎓':'TOEIC Service List (TSL)','💼':'Business Service List (BSL)','🏋':'Fitness English List (FEL)','📅':'NGSL Supplemental'};
// названия на языке ученика; английский оригинал показываем мелко под ними
const PROJECT='New General Service List Project';
const localNames={
  '📚':{ru:'Самые нужные слова',uz:'Eng kerakli so‘zlar',tr:'En Gerekli Kelimeler'},
  '📘':{ru:'Основные слова',uz:'Asosiy so‘zlar',tr:'Temel Kelimeler'},
  '🗣':{ru:'Слова разговорной речи',uz:'Og‘zaki nutq so‘zlari',tr:'Konuşma Dili Kelimeleri'},
  '🧸':{ru:'Первые слова для детей',uz:'Bolalar uchun ilk so‘zlar',tr:'Çocuklar İçin İlk Kelimeler'},
  '🔬':{ru:'Академические слова',uz:'Akademik so‘zlar',tr:'Akademik Kelimeler'},
  '🎓':{ru:'Слова для экзамена TOEIC',uz:'TOEIC imtihoni so‘zlari',tr:'TOEIC Sınavı Kelimeleri'},
  '💼':{ru:'Деловые слова',uz:'Biznes so‘zlari',tr:'İş Dünyası Kelimeleri'},
  '🏋':{ru:'Слова о фитнесе',uz:'Fitnes so‘zlari',tr:'Fitness Kelimeleri'},
  '📅':{ru:'Дни, месяцы и числа',uz:'Kunlar, oylar va sonlar',tr:'Günler, Aylar ve Sayılar'}
};
// заголовок или кнопка раздела: значок, крупное название, мелкий оригинал
function named(tag,icon){
  const original=fullNames[icon]||PROJECT,local=localNames[icon][native];
  const e=el(tag,'','named'),text=document.createElement('span');
  text.textContent=local||original;
  if(local){const s=document.createElement('small');s.lang='en';s.textContent=original;text.append(s)}
  e.append(icon,text);
  return e;
}
// Экран «Words»: новый источник слов добавляйте кнопкой сюда
function wordsScreen(){
  stopAll();
  app.textContent='';
  el('h1','🌍 Words');
  const next=nextPart();
  if(next)el('button',`▶️ ${go[native]}: ${sections[next.name]} · ${next.label}`).onclick=()=>start(next);
  const due=dueWords();
  if(due.length)el('button',`🔁 ${reviewText[native]} · ${due.length}`).onclick=()=>review(due);
  named('button','📚').onclick=projectScreen;
  backTo(menu);
}
function projectScreen(){
  app.textContent='';
  named('h1','📚');
  for(const name of order)if(topics[name])named('button',name).onclick=()=>levelsScreen(name);
  backTo(wordsScreen);
  el('p','NGSL, NAWL © Browne, Culligan & Phillips. NGSL-Spoken, NDL, TSL, BSL, FEL © Browne & Culligan. newgeneralservicelist.com. CC BY-SA 4.0').style.cssText='font-size:12px;text-align:center;opacity:.7';
}
// Главный экран: новые разделы бота добавляйте рядом с кнопкой «🌍 Words»
function menu(){
  stopAll();
  app.textContent='';nav.hidden=true;
  picker({ru:"Мой язык",en:"My language",uz:"Mening tilim",tr:"Dilim"}[native],native,v=>{if(v===target)target=native;native=v;menu()});
  picker({ru:"Учу",en:"Learning",uz:"O‘rganaman",tr:"Öğreniyorum"}[native],target,v=>{if(v===native)native=target;target=v;menu()});
  try{localStorage.native=native;localStorage.target=target}catch(e){}
  const words=el('button','🌍 Words');words.onclick=wordsScreen;
  const head=el('h1','');head.append(words);
  el('button','⚙️ '+titles[native]).onclick=settingsScreen;
  el('p',`v${VERSION} · ${en.length} 📚`).style.textAlign='center';
}
const go={ru:'Продолжить',en:'Continue',uz:'Davom etish',tr:'Devam et'};
const reviewText={ru:'Повторить ошибки',en:'Review mistakes',uz:'Xatolarni takrorlash',tr:'Hataları tekrarla'};
// Ошибки: errors[язык][id слова]={n:сколько раз подряд вспомнили, t:когда повторить}
const DAYS=[1,3,7];  // через сколько дней повторять; после последнего раза слово считается выученным
function remember(id,good){
  const list=errors[target]=errors[target]||{};
  const n=good?list[id].n+1:0;
  if(n>DAYS.length)delete list[id];
  else{
    const d=new Date();
    if(n){d.setHours(0,0,0,0);d.setDate(d.getDate()+DAYS[n-1])}
    list[id]={n,t:+d};
  }
  store('errors',errors);
}
// все слова всех разделов без повторов: [слово, перевод, id]
function allPairs(){
  const i=Object.keys(langs),byId=new Map();
  for(const name of order)for(const p of (topics[name]||'').split(';')){
    const w=p.split(',');
    if(w.length>i.length)byId.set(w[i.length],[w[i.indexOf(target)],w[i.indexOf(native)],w[i.length]]);
  }
  return byId;
}
function dueWords(){
  const list=errors[target]||{},now=Date.now();
  const ids=Object.keys(list).filter(id=>list[id].t<=now).sort((a,b)=>list[a].t-list[b].t);
  if(!ids.length)return[];
  const byId=allPairs();
  return ids.filter(id=>byId.has(id)).map(id=>byId.get(id));
}
function review(due){
  current=topic='';
  const words=due.slice(0,settings.size);total=words.length;
  play([...allPairs().values()],mix(words),0,0);
}
let current='';  // открытый раздел; пусто во время повторения ошибок
function partsOf(name){
  const i=Object.keys(langs);
  const rows=topics[name].split(';').map(p=>p.split(','));
  const pair=w=>[w[i.indexOf(target)],w[i.indexOf(native)],w[i.length]];
  const pool=rows.map(pair), n=settings.size, out=[];
  for(const level of [...new Set(levels[name])].sort()){
    const all=rows.filter((w,k)=>levels[name][k]===level).map(pair);
    for(let p=0;p*n<all.length;p++){
      out.push({name,pool,words:all.slice(p*n,p*n+n),
        key:target+name+(level==='A1'?'':level)+(p?'#'+p:'')+(n===20?'':':'+n),
        label:level+(all.length>n?` · ${p+1}`:'')});
    }
  }
  return out;
}
function start(part){
  listY=scrollY;scrollTo(0,0);
  current=part.name;topic=part.key;total=part.words.length;
  try{localStorage.last=part.name}catch(e){}
  play(part.pool,mix([...part.words]),0,0);
}
// первая непройденная часть, начиная с последнего открытого раздела
function nextPart(){
  let last;
  try{last=localStorage.last}catch(e){}
  const names_=[...order].filter(n=>topics[n]);
  if(names_.includes(last))names_.unshift(last);
  for(const n of names_){
    const part=partsOf(n).find(p=>progress[p.key]===undefined);
    if(part)return part;
  }
}
const explainText={ru:'Объяснение',en:'Explanation',uz:'Izoh',tr:'Açıklama'};
let defs={};  // объяснения английских слов: id слова -> текст (data/definitions.json)
// объяснения на родном языке лежат по 100 id в файле: слово 557 в data/explain/5.json
const explainFiles={};
function explain(id){
  const n=Math.floor(id/100);
  explainFiles[n]=explainFiles[n]||get(`explain/${n}.json`).catch(()=>({}));
  return explainFiles[n].then(d=>d[id]);
}
let listY=0;  // место в списке частей, чтобы вернуться к нему после карточек
function levelsScreen(name,y=0){
  app.textContent='';
  named('h1',name);
  for(const part of partsOf(name)){
    const done=progress[part.key];
    el('button',part.label+(done===undefined?` · ${part.words.length}`:` · ${done}/${part.words.length}`)).onclick=()=>start(part);
  }
  backTo(projectScreen);
  scrollTo(0,y);
}
function play(all,queue,score,mistakes){
  app.textContent='';
  if(!queue.length){
    el('h1','🎉');
    if(topic){progress[topic]=Math.max(score,progress[topic]||0);store('progress',progress)}
    el('p',`✅ ${score}/${total}   ❌ ${mistakes}`);
    backTo(wordsScreen);
    return;
  }
  const [word,right,id,repeat]=queue[0];
  backTo(()=>{stopAll();if(current)levelsScreen(current,listY);else wordsScreen()});
  el('p',`📚 ${queue.length}`);
  // режим «на слух»: слово, транскрипция и синоним видны только после ответа
  const listen=settings.listen,hints=[];
  const wordRow=el('div','','word'),wordBox=document.createElement('span');
  wordBox.textContent=listen?'🎧':word;wordRow.append(wordBox);
  let go_on=null,held=false;  // go_on: переход дальше, появляется после ответа
  if(target==='en'&&settings.ipa){const i=en.indexOf(word);hints.push(el('p','['+ipa[i]+']','ipa'))}
  if(syn[target+word]){const s=el('p','≈ '+syn[target+word]);s.style.textAlign='center';hints.push(s)}
  if(listen)for(const h of hints)h.style.visibility='hidden';
  // объяснение на родном языке и пример; перевод примера виден после ответа, чтобы не выдать его
  const info=document.createElement('button'),box=el('div','','def');
  info.className='info';info.textContent='ℹ️';info.ariaLabel=info.title=explainText[native];info.ariaExpanded='false';
  info.hidden=box.hidden=true;wordRow.append(info);
  explain(id).then(x=>{
    // пока объяснение не написано, показываем английское из definitions.json
    const own=x&&x[native],meaning=own||(target==='en'||native==='en'?defs[id]:''),ex=x&&x.ex;
    if(!meaning&&!ex)return;
    info.hidden=false;
    const line=(text,lang,cls)=>{const p=document.createElement('p');p.textContent=text;p.lang=lang;p.className=cls;box.append(p)};
    info.onclick=()=>{
      // открыли после ответа: карточка ждёт, пока не нажмут «Продолжить»
      if(go_on&&!held){held=true;stopAll();box.hidden=false}else box.hidden=!box.hidden;
      info.ariaExpanded=String(!box.hidden);
      box.textContent='';
      if(meaning)line(meaning,own?native:'en','');
      if(ex&&(!listen||go_on))line('💬 '+ex[target],target,'ex');
      if(ex&&go_on)line(ex[native],native,'tr');
      if(held){
        const more=document.createElement('button');
        more.textContent='▶️ '+go[native];more.onclick=()=>{held=false;go_on()};box.append(more);
      }
    };
  });
  el('button','🔊').onclick=()=>say(word);
  if(settings.auto||listen)say(word);
  // другие верные переводы этого же слова в варианты не попадают
  // на слух не попадают и слова, которые звучат так же (two, too)
  const sounds=new Map(listen&&target==='en'?en.map((w,i)=>[w,ipa[i]]):[]);
  const sound=w=>sounds.get(w)||w.replace(/ \(.*\)/,'').toLowerCase();
  const same=listen?w=>sound(w)===sound(word):w=>w===word;
  const valid=new Set(all.filter(w=>same(w[0])).map(w=>w[1]));
  const others=mix([...new Set(all.map(w=>w[1]))].filter(t=>t!==right&&!valid.has(t))).slice(0,3);
  const buttons=mix([right,...others]).map(t=>{const b=el('button',t);b.onclick=()=>answer(b,t);return b});
  function answer(b,t){
    const good=t===right;
    // при повторении верный ответ с первого раза отодвигает слово дальше
    if(!good)remember(id,false);else if(!current&&!repeat)remember(id,true);
    buttons.forEach(x=>{x.disabled=true;if(x.textContent===right)x.className='ok'});
    if(!good)b.className='no';
    if(listen){wordBox.textContent=word;for(const h of hints)h.style.visibility=''}
    const rest=queue.slice(1);
    if(!good)rest.push([word,right,id,true]);
    const next=go_on=()=>{if(!held)play(all,rest,score+(good&&!repeat?1:0),mistakes+(good?0:1))};
    const pause=good?(listen?1200:600):(listen?2000:1500);
    if(!settings.sayRight){timer=setTimeout(next,pause);return}
    // ждём, пока ответ дозвучит; если звук завис, идём дальше через 6 секунд
    const began=Date.now();
    timer=setTimeout(()=>{stopAll();next()},6000);
    say(right,native,()=>{
      if(held)return;
      clearTimeout(timer);
      timer=setTimeout(next,Math.max(300,pause-(Date.now()-began)));
    });
  }
}
const tg=window.Telegram?.WebApp;
tg?.ready();
tg?.expand();
// полный экран на телефоне; в старых версиях Telegram остаётся обычное окно
if(tg?.isVersionAtLeast('8.0')&&/^(android|ios)/.test(tg.platform))tg.requestFullscreen();
applyTheme();
// новый раздел: добавьте файл сюда, а значок в order, sections, fullNames и localNames
const FILES={'📘':'ngsl.json','🗣':'ngsl-spoken.json','🎓':'tsl.json','🔬':'nawl.json','📅':'ngsl-supplemental.json','💼':'bsl.json','🏋':'fel.json','🧸':'ndl.json'};
const get=f=>fetch('data/'+f,{cache:'no-cache'}).then(r=>r.json());
get('definitions.json').then(d=>{defs=d}).catch(()=>{});  // без объяснений приложение тоже работает
Promise.all(Object.values(FILES).map(get)).then(lists=>{
  const seen=new Set();
  Object.keys(FILES).forEach((icon,n)=>{
    const ws=lists[n];
    topics[icon]=ws.map(w=>[...Object.keys(langs).map(k=>w[k]),w.id].join(',')).join(';');
    levels[icon]=ws.map(w=>icon==='🗣'||icon==='🧸'?'A1':icon==='🔬'?'B2':w.level);
    for(const w of ws){
      if(seen.has(w.id))continue;
      seen.add(w.id);en.push(w.en);ipa.push(w.ipa);
      for(const k in w.syn||{})syn[k+w[k]]=w.syn[k];
    }
  });
  menu();
}).catch(()=>{app.textContent='⚠️ json'});
