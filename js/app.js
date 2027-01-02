const langs={en:"English",ru:"Русский",uz:"O‘zbekcha",tr:"Türkçe"};
const VERSION='16.24';  // увеличивайте при каждом обновлении здесь и в index.html (?v=)
// тестовая копия лежит в папке test/ того же сайта (см. tools/publish_test.sh): прогресс у неё свой, озвучка общая
const TEST=location.pathname.includes('/test/'),DISK=TEST?'test.':'';
if(TEST)document.documentElement.classList.add('test');
// Языки для «Учу». Китайский (js/chinese.js) можно только изучать: приложение и объяснения на него не переведены
const studied={...langs,zh:'中文'};
const langTag=lang=>lang==='zh'?'zh-Hans':lang;  // для атрибута lang: без пометки телефон может взять японский вид иероглифов
let timer,levels={},syn={},total=0,topics={},groups={},ipa=[],en=[];
const app=document.getElementById('app');
const mix=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function el(tag,text,cls){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;app.append(e);return e}
function icon(name){
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.setAttribute('viewBox','0 0 24 24');s.setAttribute('class','icon');s.setAttribute('aria-hidden','true');
  s.innerHTML=ICONS[name];return s;
}
// значок перед текстом элемента
function withIcon(e,name){if(e.textContent)e.prepend(' ');e.prepend(icon(name));return e}
// Полоса вверху, всегда на месте: слева «Назад» с названием открытого экрана, справа настройки, звук и тема
const bar=document.createElement('header');
bar.id='bar';
for(const id of ['back','gear','sound','theme']){const b=document.createElement('button');b.id=id;bar.append(b)}
const [backButton,gearButton]=bar.children;
// настройки открываются поверх экрана: он ждёт под ними таким, каким его оставили
const panel=document.createElement('main');panel.id='panel';panel.hidden=true;
document.body.append(bar,panel);
const backText={ru:'Назад',en:'Back',uz:'Orqaga',tr:'Geri'};
// Открытый экран: back куда ведёт «Назад» (у главного пусто), title название,
// redraw как показать его заново (у игры и упражнений пусто: они начались бы сначала)
let here={};
// «Назад» открывает экран на том же месте, где его оставили. Место запоминаем при каждом нажатии.
// У игры и её настройки, у урока и его упражнений название одно, а места разные
const places={},placeKey=()=>`${here.title} ${!here.redraw}`;
app.addEventListener('click',()=>{places[placeKey()]=scrollY},true);
function backTo(back,title,redraw){
  here={title,redraw,back:back&&(()=>{stopAll();back();scrollTo(0,places[placeKey()]||0)})};
  if(!panel.hidden)hidePanel();
  showBack(here.back,title);
}
let backAt=-1e3;  // когда нажали «Назад» в прошлый раз
function showBack(back,title){
  backButton.hidden=!back;backButton.textContent='';
  if(!back)return;
  const text=document.createElement('span');text.textContent=title;
  backButton.append(icon('chevron-left'),text);backButton.ariaLabel=backButton.title=`${backText[native]}: ${title}`;
  backButton.onclick=()=>{  // случайное двойное нажатие не уводит на два экрана
    const now=performance.now();if(now-backAt<300)return;
    backAt=now;back();
  };
  fitBack();
}
// Длинное название пишем мельче, чтобы вошло целиком. Слова рвём, только если без этого буквы были бы слишком мелкие
function fitBack(){
  const text=backButton.querySelector('span');
  if(!text)return;
  const fit=min=>{
    for(let size=18;size*settings.scale>=min*100;size--){
      text.style.fontSize=size+'px';
      if(text.scrollHeight<=text.clientHeight+1&&text.scrollWidth<=text.clientWidth)return true;
    }
  };
  text.classList.add('whole');
  if(!fit(13)){text.classList.remove('whole');fit(11)}
}
// Пока открыты настройки, экран под ними ждёт, пока их закроют
let waiting=null;
const whenShown=next=>{if(panel.hidden)next();else waiting=next};
function later(next,ms){  // переход дальше через ms
  clearTimeout(timer);waiting=null;
  timer=setTimeout(()=>whenShown(next),ms);
}
const away=()=>document.hidden||!panel.hidden;  // ученик не видит экран: часы в играх стоят
let native='ru',target='en';
try{native=localStorage[DISK+'native']||native;target=localStorage[DISK+'target']||target}catch(e){}
if(!studied[target])target=native==='en'?'ru':'en';
// то же правило имён, что и file_name в tools/voices.py
function fileName(text){
  return text.replace(/[<>:"\/\\|?*]/g,'').replace(/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?=\.|$)/i,'$1_');
}
let player=null;
let onSound=null;  // что сделать на открытом экране, когда звук включили или выключили
function stopAll(){  // остановить звук и переход к следующей карточке
  clearTimeout(timer);waiting=onSound=null;
  const a=player;player=null;
  if(a)a.pause();
  if(window.speechSynthesis)speechSynthesis.cancel();
}
// звук выключили: обрываем то, что звучит, и идём дальше, как будто оно дозвучало
function quiet(){
  while(player){const a=player;a.pause();if(a.onended)a.onended();else player=null}
  if(window.speechSynthesis)speechSynthesis.cancel();
}
// done вызывается, когда слово дозвучало
function say(word,lang=target,done,missing){
  const slash=word.indexOf(' / ');
  if(slash>0){say(word.slice(0,slash),lang,()=>say(word.slice(slash+3),lang,done,missing));return}
  if(player){const old=player;player=null;old.pause()}
  // эти файлы названы с маленькой буквы, а GitHub различает регистр
  const text=word.replace(/ \(.*\)/,'').replace(/^(March|May|Земля|Yer|Dünya)$/,m=>m.toLowerCase());
  const files=[...new Set([voiceOf(lang),lang])].map(l=>soundFile(l,fileName(text)));
  playFile(files,done,end=>{if(canSay(lang))speak(lang==='zh'?text.split(' ')[0]:text,lang,end);else{end();if(missing)missing()}});
}
// у этих китайских слов по два чтения, поэтому в имени записи есть ещё и пиньинь: «打 dǎ»
const voiced=pair=>target==='zh'&&/^[打系啊]$/.test(pair[0])?`${pair[0]} ${pinyinOf(pair[2])}`:pair[0];
// папка записей: у американского английского своя
const voiceOf=lang=>lang==='en'&&settings.accent==='american'?'en-US':lang;
// Записи у теста общие с обычной версией. В его папке audio/ лежат только новые, которых у учеников ещё нет: их список кладёт tools/publish_test.sh
let newSounds=[];
const loadNewSounds=()=>fetch('audio/list.json',{cache:'no-cache'}).then(r=>r.json()).then(x=>{newSounds=x}).catch(()=>{});
const soundFile=(folder,name)=>`${TEST&&!newSounds.includes(folder+'/'+name)?'../':''}audio/${folder}/${encodeURIComponent(name)}.mp3`;
// играет первую запись, которая нашлась; если нет ни одной, вызывает none
function playFile(files,done,none){
  const a=player=new Audio(files[0]);
  const end=()=>{if(player!==a)return;player=null;if(done)done()};  // звук могли остановить раньше, тогда done не нужен
  a.defaultPlaybackRate=a.playbackRate=settings.speed;a.onended=end;
  const play=i=>a.play().catch(()=>{
    if(player!==a)return;
    if(i+1<files.length){a.src=files[i+1];play(i+1)}else none(end);
  });
  play(0);
}
// Записи может не быть у нового китайского слова, тогда его читает голос телефона, если он китайский. Гонконгский голос не годится: там другие звуки
const canSay=lang=>lang!=='zh'||!!window.speechSynthesis&&speechSynthesis.getVoices().some(v=>/^(zh|cmn)/i.test(v.lang)&&!/hk|mo/i.test(v.lang));
const noSoundText={ru:'Озвучка появится позже',en:'Audio is coming later',uz:'Ovoz keyinroq qo‘shiladi',tr:'Ses daha sonra eklenecek'};
// короткое сообщение внизу экрана, исчезает само
function notice(text){
  document.querySelector('.notice')?.remove();
  const p=document.createElement('p');p.className='notice';p.textContent=text;p.setAttribute('role','status');
  document.body.append(p);setTimeout(()=>p.remove(),2000);
}
const soundLater=()=>notice(noSoundText[native]);
// кнопка «Прослушать»: звучит и при выключенном звуке, а если прочитать нечем, говорит об этом
const sayNow=word=>say(word,target,null,soundLater);
function speak(text,lang,done){
  if(!window.speechSynthesis){if(done)done();return}
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(text);
  u.lang={en:"en-GB",ru:"ru-RU",uz:"uz-UZ",tr:"tr-TR",zh:"zh-CN"}[lang];
  if(done)u.onend=u.onerror=done;
  u.rate=.85*settings.speed;speechSynthesis.speak(u);
}
const soundText={ru:'Звук',en:'Sound',uz:'Ovoz',tr:'Ses'};
// Новый пункт настроек: добавьте строку в options (values: варианты по кругу, с list:true выбор из списка;
// с sound:true работает, только когда включён звук)
const options=[
  {key:'scale',values:[70,80,90,100,110,120,130,140],step:true,normal:100,label:{ru:'Размер интерфейса',en:'Interface size',uz:'Interfeys o‘lchami',tr:'Arayüz boyutu'}},
  {key:'size',values:[20,30,40,50,60,70,80,90,100],list:true,label:{ru:'Карточек за раз',en:'Cards per set',uz:'Bir martada kartalar',tr:'Set başına kart'}},
  {key:'auto',values:[false,true],label:soundText},
  {key:'listen',values:[false,true],sound:true,label:{ru:'На слух (слово скрыто)',en:'Listening (word hidden)',uz:'Tinglab topish (so‘z yashirin)',tr:'Dinleme (kelime gizli)'}},
  {key:'sayRight',values:[false,true],sound:true,label:{ru:'Озвучивать правильный ответ',en:'Read the correct answer aloud',uz:'To‘g‘ri javobni ovozli aytish',tr:'Doğru cevabı seslendir'}},
  // после ответа карточка ждёт «Продолжить»; если выключено, следующая приходит сама
  {key:'explain',values:[true,false],label:{ru:'Кнопка «Продолжить»',en:'“Continue” button',uz:'«Davom etish» tugmasi',tr:'“Devam et” düğmesi'}},
  {key:'speed',values:[1,1.25,0.75],label:{ru:'Скорость озвучки',en:'Audio speed',uz:'Ovoz tezligi',tr:'Ses hızı'}},
  {key:'accent',values:['british','american'],label:{ru:'Английский',en:'English',uz:'Ingliz tili',tr:'İngilizce'}},
  {key:'ipa',values:[true,false],label:{ru:'Транскрипция',en:'Transcription',uz:'Transkripsiya',tr:'Transkripsiyon'}},
  {key:'theme',values:['auto','light','dark'],label:{ru:'Тема',en:'Theme',uz:'Mavzu',tr:'Tema'}}
];
const titles={ru:'Настройки',en:'Settings',uz:'Sozlamalar',tr:'Ayarlar'};
const resetText={ru:'Сбросить прогресс',en:'Reset progress',uz:'Natijalarni o‘chirish',tr:'İlerlemeyi sıfırla'};
const sure={ru:'Нажмите ещё раз',en:'Tap again',uz:'Yana bosing',tr:'Tekrar dokunun'};
function load(k){try{return JSON.parse(localStorage[DISK+k]||'{}')}catch(e){return{}}}
function store(k,v){try{localStorage[DISK+k]=JSON.stringify(v)}catch(e){}}
let settings=load('settings'),progress=load('progress'),stats=load('stats'),wordStats=load('wordStats'),errors=load('errors'),paused=load('paused'),best=load('best'),topic='';
for(const o of options)if(!o.values.includes(settings[o.key]))settings[o.key]=o.normal||o.values[0];
// До 15.6 звук включался в нескольких местах. Был включён хоть в одном, остаётся включённым
if(!settings.oneSound){settings.auto=[settings.auto,settings.listen,settings.sayRight,settings.memorySound].includes(true);delete settings.memorySound;settings.oneSound=1}
function applyTheme(){document.documentElement.dataset.theme=settings.theme;applyScale();themeButton();muteButton();gear()}
// Кнопка темы вверху справа, одна на все экраны. Показывает тему, которая включится по нажатию; «как в телефоне» есть в настройках
const themeText={ru:'Сменить тему',en:'Switch theme',uz:'Mavzuni almashtirish',tr:'Temayı değiştir'};
const systemDark=matchMedia('(prefers-color-scheme:dark)');
function themeButton(){
  const b=document.getElementById('theme'),dark=settings.theme==='auto'?systemDark.matches:settings.theme==='dark';
  b.textContent='';b.append(icon(dark?'sun':'moon'));b.ariaLabel=b.title=themeText[native];
  b.onclick=()=>{
    settings.theme=dark?'light':'dark';store('settings',settings);applyTheme();
    document.querySelector('.option.theme')?.lastChild.replaceWith(show(settings.theme));  // открыты настройки
  };
}
systemDark.addEventListener?.('change',themeButton);
// Кнопка звука рядом с темой, одна на всё приложение, та же, что «Звук» в настройках (settings.auto).
// Звук выключен: слова сами не звучат ни в карточках, ни в играх, а кнопка «Прослушать» работает всегда
function muteButton(){
  const b=document.getElementById('sound');
  b.textContent='';b.append(icon(settings.auto?'volume-2':'volume-x'));b.ariaLabel=b.title=soundText[native];b.setAttribute('aria-pressed',settings.auto);
  b.onclick=()=>{
    settings.auto=!settings.auto;store('settings',settings);muteButton();
    if(!settings.auto)quiet();
    if(panel.hidden)onSound?.();else settingsScreen();
  };
}
// Масштаб: zoom увеличивает всё сразу, шрифты и кнопки. Размеры экрана для css считаем сами (--H, --W),
// потому что 100vh внутри zoom разные браузеры понимают по-разному
function applyScale(){
  const s=document.documentElement.style,z=settings.scale/100,h=innerHeight,w=innerWidth;  // размеры до смены масштаба: потом страница может на миг расползтись
  s.zoom=z;s.setProperty('--zoom',z);
  s.setProperty('--H',h/z+'px');s.setProperty('--W',w/z+'px');
  fitBack();
}
addEventListener('resize',applyScale);
const accentText={british:{ru:'британский',en:'British',uz:'britancha',tr:'İngiliz'},american:{ru:'американский',en:'American',uz:'amerikancha',tr:'Amerikan'}};
function show(v){
  const name={true:'toggle-right',false:'toggle-left',auto:'sun-moon',light:'sun',dark:'moon'}[v];
  if(!name){const e=document.createElement('span');e.textContent=accentText[v]?.[native]||(v>=10?v:v+'×');return e}
  const i=icon(name);if(v===true)i.classList.add('on');
  return i;
}
function gear(){
  gearButton.textContent='';gearButton.append(icon('settings'));gearButton.ariaLabel=gearButton.title=titles[native];
  gearButton.setAttribute('aria-pressed',!panel.hidden);gearButton.onclick=()=>panel.hidden?settingsScreen():closeSettings();
}
let before=null;  // что было, когда открыли настройки: {settings, auto, y, wiped}
// от темы экран не зависит, а смену звука он узнаёт через onSound
const choices=()=>JSON.stringify({...settings,theme:0,auto:0});
function openPanel(){
  before={settings:choices(),auto:settings.auto,y:scrollY};
  app.hidden=true;panel.hidden=false;gear();scrollTo(0,0);document.dispatchEvent(new Event('away'));
}
function hidePanel(){
  panel.hidden=true;panel.textContent='';app.hidden=false;gear();document.dispatchEvent(new Event('away'));
}
function closeSettings(){
  const {settings:old,auto,y,wiped}=before,next=waiting;
  if(wiped){menu();return}  // прогресс сброшен: прежний экран показывает старые числа
  hidePanel();waiting=null;showBack(here.back,here.title);scrollTo(0,y);
  if(next)next();  // следующая карточка сама откроется с начала
  else if(here.redraw&&choices()!==old){here.redraw();scrollTo(0,y)}
  else if(settings.auto!==auto)onSound?.();
}
function settingsScreen(){
  if(panel.hidden)openPanel();
  panel.textContent='';
  const el=(tag,text,cls='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cls;panel.append(e);return e};
  for(const o of options){
    if(o.step){  // меньше и больше: размер меняется сразу
      const row=el('div','','option step'),name=document.createElement('span'),value=document.createElement('span'),keys=document.createElement('div');
      name.textContent=o.label[native];value.textContent=settings[o.key]+'%';row.append(name,keys);
      const button=(d,i)=>{
        const b=document.createElement('button'),v=o.values[o.values.indexOf(settings[o.key])+d];
        b.append(icon(i));b.ariaLabel=`${o.label[native]} ${d<0?'−':'+'}`;b.disabled=v===undefined;
        b.onclick=()=>{settings[o.key]=v;store('settings',settings);applyTheme();settingsScreen()};keys.append(b);
      };
      button(-1,'minus');keys.append(value);button(1,'plus');
      continue;
    }
    if(o.list){  // у каждого размера набора своя статистика: размер входит в ключ набора (см. partsOf)
      const b=el('button',o.label[native],'option');b.append(show(settings[o.key]));
      b.onclick=()=>choose(o.label[native],o.values.map(v=>({value:v,text:v})),settings[o.key],v=>{
        settings[o.key]=v;store('settings',settings);settingsScreen();
      });
      continue;
    }
    const now=o.sound&&!settings.auto?false:settings[o.key];
    const b=el('button',o.label[native],'option');b.append(show(now));
    if(o.key==='theme')b.classList.add('theme');if(o.values.includes(true))b.setAttribute('aria-pressed',now);
    b.onclick=()=>{
      settings[o.key]=o.values[(o.values.indexOf(now)+1)%o.values.length];
      if(o.sound&&settings[o.key])settings.auto=true;
      store('settings',settings);applyTheme();settingsScreen();
    };
  }
  const r=withIcon(el('button',resetText[native]),'trash-2');
  let armed=false;
  r.onclick=()=>{
    if(!armed){armed=true;r.textContent=sure[native];withIcon(r,'triangle-alert');return}
    progress={};store('progress',progress);errors={};store('errors',errors);stats={};store('stats',stats);wordStats={};store('wordStats',wordStats);paused={};store('paused',paused);best={};store('best',best);grammarDone={};store('grammar',grammarDone);grammarPaused={};store('grammarPaused',grammarPaused);before.wiped=true;r.textContent='';withIcon(r,'check');
  };
  showBack(closeSettings,titles[native]);
}
// окно выбора внутри приложения вместо системного; items: {value,text,lang}, lang добавляет флаг
function choose(title,items,value,set){
  const d=document.createElement('dialog'),h=document.createElement('h2');
  const box=document.createElement('div');d.append(box);  // поля внутри box: нажатие по самому d это нажатие мимо окна
  h.textContent=title;box.append(h);d.ariaLabel=title;
  for(const x of items){
    const b=pickButton(x.text,x.lang,x.value===value?'check':'');
    b.setAttribute('aria-pressed',x.value===value);b.autofocus=x.value===value;
    b.onclick=()=>{d.close();if(x.value!==value)set(x.value)};box.append(b);
  }
  d.onclick=e=>{if(e.target===d)d.close()};  // нажатие мимо окна закрывает его
  d.onclose=()=>d.remove();
  document.body.append(d);d.showModal();
}
function pickButton(text,lang,iconName){
  const b=document.createElement('button'),t=document.createElement('span');
  b.className='pick';t.textContent=text;
  if(lang){const f=document.createElement('img');f.src=`img/flags/${lang}.svg`;f.alt='';f.className='flag';b.append(f)}
  b.append(t);if(iconName)b.append(icon(iconName));
  return b;
}
function picker(row,label,value,set,list){
  const box=document.createElement('div'),name=document.createElement('p');
  name.textContent=label;
  const b=pickButton(list[value],value,'chevron-down');b.ariaLabel=`${label}: ${list[value]}`;
  b.onclick=()=>choose(label,Object.keys(list).map(k=>({value:k,text:list[k]+(k==='zh'?` (${chineseText[native]})`:''),lang:k})),value,set);
  box.append(name,b);row.append(box);
}
// короткие названия (для кнопки «Продолжить») и полные (для списка)
// эмодзи здесь только внутренние метки разделов (на них завязан сохранённый прогресс), на экране их значки из topicIcons
const order=['📘','🗣','🧸','🔬','🎓','💼','🏋','📅'];
const sections={'📘':'NGSL','🗣':'NGSL-Spoken','🧸':'NDL','🔬':'NAWL','🎓':'TSL','💼':'BSL','🏋':'FEL','📅':'NGSL Supplemental'};
const fullNames={'📘':'New General Service List (NGSL)','🗣':'NGSL-Spoken (NGSL-S)','🧸':'New Dolch List (NDL)','🔬':'New Academic Word List (NAWL)','🎓':'TOEIC Service List (TSL)','💼':'Business Service List (BSL)','🏋':'Fitness English List (FEL)','📅':'NGSL Supplemental'};
const topicIcons={'📚':'library','📘':'book','🗣':'message-circle','🧸':'shapes','🔬':'graduation-cap','🎓':'file-check','💼':'briefcase','🏋':'dumbbell','📅':'calendar'};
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
const titleOf=name=>localNames[name][native]||fullNames[name]||PROJECT;
// под полосой с названием раздела: мелкий оригинал и сколько слов
function bookLine(name){
  const p=el('p',`${amountText[native]}: ${countWords(name==='📚'?'':name)}`,'about');
  if(localNames[name][native]){const s=document.createElement('span');s.lang='en';s.textContent=fullNames[name]||PROJECT;p.prepend(s,document.createElement('br'))}
}
// кнопка раздела: значок, крупное название, мелкий оригинал
function named(tag,name){
  const amount=document.createElement('small');amount.className='amount';
  amount.textContent=`${amountText[native]}: ${countWords(name==='📚'?'':name)}`;
  const original=fullNames[name]||PROJECT,local=localNames[name][native];
  const e=el(tag,'','named'),text=document.createElement('span');
  text.textContent=local||original;
  if(local){const s=document.createElement('small');s.lang='en';s.textContent=original;text.append(s)}
  text.append(amount);
  e.append(icon(topicIcons[name]),text);
  return e;
}
const amountText={ru:'Слов',en:'Words',uz:'So‘zlar',tr:'Kelime'};
const wordsText={ru:'Слова',en:'Words',uz:'So‘zlar',tr:'Kelimeler'};
// Экран «Слова»: новый источник слов добавляйте кнопкой сюда
function wordsScreen(){
  stopAll();
  app.textContent='';scrollTo(0,0);
  continueButton(wordsScreen);
  reviewButton(false,wordsScreen);
  named('button','📚').onclick=projectScreen;
  gamesButton();
  if(TEST)reportsButton();
  if(target==='zh'&&settings.ipa)tonesTable();
  backTo(menu,wordsText[native],wordsScreen);
}
// inGame: ошибки, которые исправляются как в игре (набор букв, вставка), их повтор в «Мини-играх»;
// ошибки с выбором перевода повторяются в разделе «Слова»
function reviewButton(inGame,from){
  const due=dueWords(inGame);
  if(due.length)withIcon(el('button',`${reviewText[native]} · ${due.length}`),'rotate-ccw').onclick=()=>review(due,inGame,from);
}
function continueButton(from){
  const next=nextPart();
  if(next)withIcon(el('button',`${go[native]}: ${nameOf(next)}`),'play').onclick=()=>start(next,from);
}
// раздел и набор, а у прерванного ещё сколько слов осталось
const nameOf=part=>`${sections[part.name]} · ${part.label}${pausedOf(part.key)?` · ${leftOf(part.key)}`:''}`;
function projectScreen(){
  app.textContent='';scrollTo(0,0);
  bookLine('📚');
  for(const name of order)if(wordsOf(name).length)named('button',name).onclick=()=>levelsScreen(name);
  backTo(wordsScreen,titleOf('📚'),projectScreen);
  el('p','NGSL, NAWL © Browne, Culligan & Phillips. NGSL-Spoken, NDL, TSL, BSL, FEL © Browne & Culligan. newgeneralservicelist.com. CC BY-SA 4.0. NAWL, FEL: wordfreq © Robyn Speer, CC BY-SA 4.0').style.cssText='font-size:12px;text-align:center;opacity:.7';
}
// Главный экран: новые разделы бота добавляйте рядом с кнопкой «Слова»
function menu(){
  stopAll();
  app.textContent='';scrollTo(0,0);backTo();themeButton();muteButton();gear();
  const pair=el('div','','languages');  // два языка в один ряд
  picker(pair,{ru:"Мой язык",en:"My language",uz:"Mening tilim",tr:"Dilim"}[native],native,v=>{if(v===target)target=native;native=v;menu()},langs);
  picker(pair,{ru:"Учу",en:"Learning",uz:"O‘rganaman",tr:"Öğreniyorum"}[native],target,v=>{
    const learn=()=>{if(v===native)native=langs[target]?target:v==='en'?'ru':'en';target=v;menu()};
    // пока загружались китайские слова, могли выбрать другое или уйти с экрана
    if(v==='zh')loadChinese().then(()=>{if(pair.isConnected)whenShown(learn)},()=>notice(offlineText[native]));else learn();
  },studied);
  try{localStorage[DISK+'native']=native;localStorage[DISK+'target']=target}catch(e){}
  if(target==='zh')document.fonts?.load('1em Pinyin');  // шрифт для пиньиня заранее, чтобы на карточке буквы не прыгали
  const words=el('button','','named'),text=document.createElement('span'),amount=document.createElement('small');
  text.textContent=wordsText[native];amount.className='amount';amount.textContent=`${amountText[native]}: ${countWords()}`;
  text.append(amount);words.append(icon('globe'),text);words.onclick=wordsScreen;
  const head=el('h1','');head.append(words);
  if(TEST){lessonsButton();audioButton()}
  // внизу экрана мелко: версия и сколько человек сейчас учатся
  const foot=el('footer',''),version=document.createElement('p'),now=document.createElement('p');
  version.textContent=`Debira v${VERSION}${TEST?' · TEST':''}`;now.className='online';foot.append(version,now);showOnline();
}
// Сколько человек сейчас в приложении: отметки хранятся в базе Firebase Realtime Database,
// правила базы лежат в tools/firebase-rules.json. Если адрес пустой или база недоступна,
// строка на главном экране не показывается.
const ONLINE_URL='https://debira-3f90c-default-rtdb.europe-west1.firebasedatabase.app';
const onlineText={ru:'Сейчас учатся',en:'Learning now',uz:'Hozir o‘rganmoqda',tr:'Şu an öğrenen'};
const BEAT=60000;  // как часто отмечаемся; кто молчит дольше 2,5 таких промежутков, тот вышел
let online=0,me='';
try{me=localStorage.me=localStorage.me||crypto.randomUUID()}catch(e){me=String(Math.random()).slice(2)}  // случайный номер, без имени
function showOnline(){
  const p=document.querySelector('.online');
  if(p){p.hidden=!online;p.textContent=`${onlineText[native]}: ${online}`}
}
async function beat(){
  if(document.hidden)return;
  try{
    const put=await fetch(`${ONLINE_URL}/online/${me}.json`,{method:'PUT',body:'{".sv":"timestamp"}'});
    if(!put.ok)throw 0;
    const r=await fetch(`${ONLINE_URL}/online.json?orderBy="$value"&limitToLast=1000`);
    if(!r.ok)throw 0;
    // сравниваем с самой свежей отметкой, а не с часами телефона: они могут врать
    const t=Object.values(await r.json()||{}),last=Math.max(...t);
    online=t.filter(x=>x>last-BEAT*2.5).length;
  }catch(e){online=0}
  showOnline();
}
if(ONLINE_URL){
  beat();setInterval(beat,BEAT);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)fetch(`${ONLINE_URL}/online/${me}.json`,{method:'DELETE',keepalive:true}).catch(()=>{});
    else beat();
  });
}
const go={ru:'Продолжить',en:'Continue',uz:'Davom etish',tr:'Devam et'};
const reviewText={ru:'Повторить ошибки',en:'Review mistakes',uz:'Xatolarni takrorlash',tr:'Hataları tekrarla'};
// Ошибки: errors[язык][id слова]={n:сколько раз подряд вспомнили, t:когда повторить}
const DAYS=[1,3,7];  // через сколько дней повторять; после последнего раза слово считается выученным
// kind: из какой игры ошибка, так её и повторяем. 's': «Собери слово», набором букв; 'f': «Вставь слово», вставкой в предложение.
// Если есть обе отметки, слово нужно набрать
function remember(id,good,kind){
  const list=errors[target]=errors[target]||{};
  if(good&&!list[id])return;  // слова уже нет в ошибках
  const n=good?list[id].n+1:0;
  if(n>DAYS.length)delete list[id];
  else{
    const d=new Date();
    if(n){d.setHours(0,0,0,0);d.setDate(d.getDate()+DAYS[n-1])}
    const old=list[id]||{};
    list[id]={n,t:+d,...(kind==='s'||old.s)&&{s:1},...(kind==='f'||old.f)&&{f:1}};
  }
  store('errors',errors);
}
// Карточка есть, только если слово существует и в родном, и в изучаемом языке.
// ABSENT: id слова и языки, где его нет: артикли a и the, shall
const ABSENT={6605:['ru','uz','tr'],6654:['ru','uz','tr'],1122:['ru']};
// в узбекском и турецком нет рода, поэтому при их изучении «он», «она» и «оно» это одна карточка
const genderless=()=>target==='uz'||target==='tr';
const MERGED=[  // id: какие слова объединить; карточка получает первый id, её объяснение лежит в поле neutral
  {id:['560','568','559'],en:'he / she / it',ru:'он / она / оно',uz:'u',tr:'o'},
  {id:['828','1277','893'],en:'himself / herself / itself',ru:'сам / сама / само',uz:'o‘zi',tr:'kendisi'}
];
const mergedOf=id=>genderless()?MERGED.find(m=>m.id.includes(id)):undefined;
// слова раздела для выбранной пары языков: {pair:[слово, перевод, id], level}
function wordsOf(name){
  const i=Object.keys(langs),zh=target==='zh',out=[],seen=new Set();
  (topics[name]||'').split('\n').forEach((p,k)=>{
    const w=p.split('\t');
    if(w.length<=i.length)return;
    let id=w[i.length],pair=[zh?chinese[id]?.zh:w[i.indexOf(target)],zh&&chinese[id]?.to?.[native]||w[i.indexOf(native)],id];
    if(!pair[0]||ABSENT[id]?.some(l=>l===target||l===native))return;  // пусто: такого слова в китайском нет
    const m=mergedOf(id);
    if(m){id=m.id[0];pair=[m[target],m[native],id]}
    // разные английские слова могут дать одну и ту же пару: allow и permit это «разрешать» = «izin vermek»
    const key=pair[0]+'='+pair[1];
    if(seen.has(key))return;
    seen.add(key);
    out.push({pair,level:levels[name][k],...groups[name][k]});
  });
  return out;
}
// все слова всех разделов без повторов: [слово, перевод, id]
function allPairs(){
  const byId=new Map();
  for(const name of order)for(const {pair} of wordsOf(name))byId.set(pair[2],pair);
  return byId;
}
// Верен ли такой перевод слова. Одно слово бывает в списках не раз и с разными переводами: 参加 это и «посещать», и «участвовать»
let rightPairs={};
function isRight(word,text){
  const key=native+'>'+target;
  if(rightPairs.key!==key)rightPairs={key,set:new Set([...allPairs().values()].map(p=>p[0]+'='+p[1]))};
  return rightPairs.set.has(word+'='+text);
}
// эти два слова нельзя показывать рядом: перевод одного подходит и другому, и верный ответ посчитался бы ошибкой
const clash=(a,b)=>isRight(a[0],b[1])||isRight(b[0],a[1]);
// сколько слов в разделе (без name во всех разделах) для выбранной пары языков
function countWords(name){
  return name?wordsOf(name).length:new Set([...allPairs().values()].map(p=>p[0]+'='+p[1])).size;
}
function dueWords(inGame){
  const list=errors[target]||{},now=Date.now();
  const ids=Object.keys(list).filter(id=>list[id].t<=now&&!!(list[id].s||list[id].f)===inGame).sort((a,b)=>list[a].t-list[b].t);
  if(!ids.length)return[];
  const byId=allPairs();
  return ids.filter(id=>byId.has(id)).map(id=>byId.get(id));
}
// Экран, с которого открыли карточки: туда ведёт «Назад» и из карточек, и с итога.
// Следующие карточки и повтор открываются с итога, поэтому from у них пустой и экран остаётся прежним
let cardsFrom=wordsScreen;
let cardsName='';  // название открытого набора
let likeGame=false;  // повторяем ошибки из игры, тем же способом
function review(due,inGame,from=cardsFrom){
  current=topic=cardsName='';cardsFrom=from;likeGame=inGame;
  const words=due.slice(0,settings.size);total=words.length;
  play([...allPairs().values()],mix(words),0,0);
}
let current='';  // открытый раздел; пусто во время повторения ошибок
function partsOf(name){
  if(settings.sort!=='freq')return groupsOf(name).flatMap(g=>g.parts);
  const rows=wordsOf(name),pool=rows.map(w=>w.pair),n=settings.size,out=[];
  for(const level of [...new Set(rows.map(w=>w.level))].sort()){
    const all=rows.filter(w=>w.level===level).map(w=>w.pair);
    for(let p=0;p*n<all.length;p++){
      out.push({name,pool,words:all.slice(p*n,p*n+n),
        key:target+name+(level==='A1'?'':level)+(p?'#'+p:'')+(n===20?'':':'+n),
        label:level+(all.length>n?` · ${p+1}`:'')});
    }
  }
  return out;
}
// Порядок карточек: по частоте (уровни A1, A2...), по части речи или по категориям.
// Группы слова (pos и cat) записаны в data/*.json, их названия в js/groups.js
const SORTS=['freq','pos','cat'];
if(!SORTS.includes(settings.sort))settings.sort='freq';
// группы раздела: [{id, label, count, parts}]; у каждого порядка свои наборы и своя статистика
function groupsOf(name){
  const by=settings.sort,all=wordsOf(name),n=settings.size;
  return Object.keys(GROUPS[by]).map(id=>{
    // лёгкие слова первыми, внутри уровня порядок раздела
    const words=all.filter(w=>w[by]===id).sort((a,b)=>a.level<b.level?-1:a.level>b.level?1:0).map(w=>w.pair);
    const label=GROUPS[by][id][native],parts=[];
    // неверные варианты берём из той же группы, а если она слишком мала, из всего раздела
    const pool=new Set(words.map(w=>w[1])).size<6?all.map(w=>w.pair):words;
    for(let p=0;p*n<words.length;p++)parts.push({name,pool,words:words.slice(p*n,p*n+n),
      key:`${target}${name}@${by}:${id}${p?'#'+p:''}${n===20?'':':'+n}`,
      label:label+(words.length>n?` · ${p+1}`:'')});
    return {id,label,count:words.length,parts};
  }).filter(g=>g.count);
}
// Прерванные наборы: paused['родной>ключ набора']={name, sort, size, q:[[id, повтор]], score, mistakes, t}.
// Запись обновляется после каждого ответа, поэтому набор продолжается с того же места,
// даже если нажать «Назад», сменить порядок или размер набора либо закрыть приложение
const leftText={ru:'осталось',en:'left',uz:'qoldi',tr:'kaldı'};
const pausedOf=key=>paused[native+'>'+key];
const leftOf=key=>`${leftText[native]}: ${pausedOf(key).q.length}`;
function keep(queue,score,mistakes){
  if(!topic)return;  // при повторении ошибок оставшиеся слова и так хранятся в errors
  const id=native+'>'+topic;
  if(queue.length)paused[id]={...paused[id],q:queue.map(w=>w[3]?[w[2],1]:[w[2]]),score,mistakes,t:Date.now()};
  else delete paused[id];
  store('paused',paused);
}
// последний прерванный набор для выбранной пары языков
function pausedPart(){
  const ids=Object.keys(paused).filter(k=>k.startsWith(native+'>'+target)).sort((a,b)=>paused[b].t-paused[a].t);
  for(const id of ids){
    const p=paused[id],part=partsWith(p.sort,p.size,p.name).find(x=>native+'>'+x.key===id);
    if(part)return part;
  }
}
// Наборы раздела с другим порядком и размером. Порядок и размер каждого набора записаны в его ключе (см. partsOf)
function partsWith(sort,size,name){
  const old={sort:settings.sort,size:settings.size};
  try{Object.assign(settings,{sort,size});return partsOf(name)}finally{Object.assign(settings,old)}
}
const sortOf=key=>key.match(/@(\w+):/)?.[1]||'freq',sizeOf=key=>+(key.match(/:(\d+)$/)?.[1]||20);
function start(part,from=cardsFrom){
  cardsFrom=from;cardsName=part.label;current=part.name;topic=part.key;total=part.words.length;
  try{localStorage[DISK+'last']=part.name}catch(e){}
  const id=native+'>'+topic,byId=new Map(part.words.map(w=>[w[2],w])),old=paused[id];
  // если набор с тех пор изменился (другие слова), начинаем его заново
  if(old?.q.every(([w])=>byId.has(w))){
    keep(old.q.map(([w,again])=>[...byId.get(w),!!again]),old.score,old.mistakes);
    play(part.pool,old.q.map(([w,again])=>[...byId.get(w),!!again]),old.score,old.mistakes);return;
  }
  // открытые, но не начатые наборы не копим
  for(const k in paused)if(paused[k].fresh)delete paused[k];
  const queue=mix([...part.words]);
  paused[id]={name:part.name,sort:sortOf(part.key),size:sizeOf(part.key),fresh:1};
  keep(queue,0,0);
  play(part.pool,queue,0,0);
}
// прерванный набор, а если его нет, первая непройденная часть, начиная с последнего открытого раздела
function nextPart(){
  const stopped=pausedPart();
  if(stopped)return stopped;
  let last;
  try{last=localStorage[DISK+'last']}catch(e){}
  const names_=[...order].filter(n=>topics[n]);
  if(names_.includes(last))names_.unshift(last);
  for(const n of names_){
    const part=partsOf(n).find(p=>progress[p.key]===undefined);
    if(part)return part;
  }
}
const sayText={ru:'Прослушать',en:'Listen',uz:'Tinglash',tr:'Dinle'};
const explainText={ru:'Подробности',en:'Details',uz:'Batafsil',tr:'Ayrıntılar'};
// объяснения на родном языке лежат по 100 id в файле: слово 557 в data/explain/5.json
const explainFiles={};
const explainFile=f=>explainFiles[f]=explainFiles[f]||get(`explain/${f}.json`).catch(()=>{delete explainFiles[f];return{}});  // не загрузилось: в следующий раз пробуем снова
function explain(id){
  const n=Math.floor(id/100),zh=target==='zh';
  return Promise.all([explainFile(n),zh&&explainFile('zh/'+n)]).then(([d,own])=>{
    const x=mergedOf(id)?d[id]?.neutral:d[id];
    if(!zh||!x)return x;
    return own[id]&&{...x,...own[id],ex:{...x.ex,...own[id].ex}};  // у китайского свой пример, а где нужно, и своё объяснение
  });
}
// Счётчики набора: n раз пройден до конца, ok верных с первого раза, no ошибок
const statText={ru:['Повторов','Верно','Ошибок'],en:['Rounds','Correct','Wrong'],uz:['Takror','To‘g‘ri','Xato'],tr:['Tekrar','Doğru','Yanlış']};
function statOf(key,size){
  const done=progress[key]===undefined?undefined:Math.min(progress[key],size);  // набор пройден до появления счётчиков: берём лучший результат
  return stats[key]||(done===undefined?{n:0,ok:0,no:0}:{n:1,ok:done,no:size-done});
}
function count(what){
  if(!topic)return;  // повторение ошибок к набору не относится
  const s=stats[topic]=statOf(topic,total);
  s[what]++;store('stats',stats);
}
// Счётчики слова: wordStats[язык][id]=[верных ответов, ошибок], общие для всех разделов и размеров набора
function wordStat(id){const [ok,no]=wordStats[target]?.[id]||[0,0];return{n:ok+no,ok,no}}
function countWord(id,good){
  const list=wordStats[target]=wordStats[target]||{},s=list[id]=list[id]||[0,0];
  s[good?0:1]++;store('wordStats',wordStats);
}
function showStats(row,s,short){  // short: на карточке только значки и числа, без слов
  row.textContent='';row.classList.add('stats');
  [['n','rotate-ccw'],['ok','check'],['no','x']].forEach(([k,name],i)=>{
    const x=document.createElement('span');x.className=k;x.textContent=short?s[k]:`${statText[native][i]} ${s[k]}`;
    if(short)x.ariaLabel=x.title=`${statText[native][i]} ${s[k]}`;
    row.append(withIcon(x,name));
  });
}
// «Он врач» и «Она врач» по-узбекски и по-турецки звучат одинаково: предупреждаем под примером
const noGender={
  ru:{uz:'В узбекском нет рода: «он» и «она» это одно слово u.',tr:'В турецком нет рода: «он» и «она» это одно слово o.'},
  en:{uz:'Uzbek has no gender: “he” and “she” are the same word, u.',tr:'Turkish has no gender: “he” and “she” are the same word, o.'}
};
const heShe=/^\*?(Он|Она|He|She)\*? (?!\/)/;
// кнопки порядка над наборами
function sortButtons(name){
  const row=el('div','','sorts');
  for(const by of SORTS){
    const b=document.createElement('button');b.textContent=sortText[by][native];withIcon(b,sortIcons[by]);
    b.setAttribute('aria-pressed',by===settings.sort);
    b.onclick=()=>{if(by===settings.sort)return;settings.sort=by;store('settings',settings);levelsScreen(name)};
    row.append(b);
  }
}
// экран раздела; id: открыть одну группу
function levelsScreen(name,id){
  app.textContent='';scrollTo(0,0);
  const all=settings.sort==='freq'?[]:groupsOf(name),one=all.find(g=>g.id===id&&g.parts.length>1),again=()=>levelsScreen(name,id);
  if(one){
    el('p',`${amountText[native]}: ${one.count}`,'about');
    partButtons(one.parts,again);
    backTo(()=>levelsScreen(name),one.label,again);return;
  }
  bookLine(name);sortButtons(name);
  if(settings.sort==='freq')partButtons(partsOf(name),again);
  for(const g of all){
    if(g.parts.length===1){partButtons(g.parts,again);continue}
    const b=el('button',g.label),row=document.createElement('small');
    row.className='stats';
    row.textContent=`${amountText[native]}: ${g.count} · ${doneText[native]}: ${g.parts.filter(p=>progress[p.key]!==undefined).length}/${g.parts.length}`;
    b.append(row);b.onclick=()=>levelsScreen(name,g.id);
  }
  backTo(projectScreen,titleOf(name),again);
}
function partButtons(parts,from){
  for(const part of parts){
    const best=progress[part.key],done=best===undefined?best:Math.min(best,part.words.length);
    const b=el('button',part.label+(done===undefined?` · ${part.words.length}`:` · ${done}/${part.words.length}`));
    const row=document.createElement('small');
    showStats(row,statOf(part.key,part.words.length));
    if(pausedOf(part.key)&&!pausedOf(part.key).fresh){const x=document.createElement('span');x.className='left';x.textContent=leftOf(part.key);row.append(withIcon(x,'play'))}
    b.append(row);b.onclick=()=>start(part,from);
  }
}
const nextCardsText={ru:'Следующие карточки',en:'Next cards',uz:'Keyingi kartochkalar',tr:'Sonraki kartlar'};
const repeatText={ru:'Повторить',en:'Repeat',uz:'Takrorlash',tr:'Tekrarla'};
// Карточки закончились: итог, следующие карточки и эти же ещё раз. После «Повторить ошибки»: сколько ошибок осталось и «Продолжить»
function cardsResult(score,mistakes){
  withIcon(el('h1','','win'),'award').setAttribute('aria-label','OK');
  withIcon(el('p',`${statText[native][1]}: ${score}/${total}`),'check');
  withIcon(el('p',`${statText[native][2]}: ${mistakes}`),'x');
  if(current){
    const list=partsWith(sortOf(topic),sizeOf(topic),current),i=list.findIndex(p=>p.key===topic);
    const button=(text,name,part)=>{
      if(!part)return;
      const b=el('button','','named'),words=document.createElement('span'),small=document.createElement('small');
      small.textContent=nameOf(part);words.append(text,small);b.append(icon(name),words);b.onclick=()=>start(part);
    };
    button(nextCardsText[native],'arrow-right',list[i+1]||nextPart());  // в разделе это последние: то же, что предлагает «Продолжить»
    button(repeatText[native],'rotate-ccw',list[i]);
  }else{
    reviewButton(likeGame);if(!likeGame)continueButton();
  }
  backTo(cardsFrom,cardsTitle());
}
const cardsTitle=()=>current?cardsName||titleOf(current):reviewText[native];
// Самое длинное слово должно поместиться в строку целиком: если не помещается, пишем мельче. taken: сколько места занято по бокам, size: обычный размер букв
const ruler=document.createElement('canvas').getContext('2d');
function wholeWord(e,text,taken,weight=400,size='1em'){
  // ширина слова при буквах в 1px. У шрифта айфона мелкие буквы шире крупных, поэтому меряем и те, и другие
  const width=Math.max(...[12,100].map(px=>{
    ruler.font=`${weight} ${px}px system-ui,sans-serif`;
    return Math.max(...text.split(/[\s-]+/).map(x=>ruler.measureText(x).width))/px;
  }));
  e.style.fontSize=`min(${size},calc((min(var(--W),420px) - ${taken}px)/${width.toFixed(2)}))`;
}
function play(all,queue,score,mistakes){
  app.textContent='';scrollTo(0,0);onSound=null;
  if(!queue.length){cardsResult(score,mistakes);return}
  const [word,right,id,repeat]=queue[0],zh=target==='zh',heard=voiced(queue[0]);
  backTo(cardsFrom,cardsTitle());
  withIcon(el('p',String(queue.length)),'layers');
  if(!current&&errors[target]?.[id]?.s){  // слово из «Собери слово»: повторяем набором букв
    const board=el('div','','spell');
    if(TEST)app.append(reportButton(queue[0]));
    spellTask(board,queue[0],learnedWords(),n=>{if(n===1)remember(id,false,'s')},wrong=>{
      const good=!wrong,rest=queue.slice(1);
      if(good&&!repeat)remember(id,true);
      countWord(id,good);
      if(!good)rest.push([word,right,id,true]);
      later(()=>play(all,rest,score+(good&&!repeat?1:0),mistakes+(good?0:1)),700);
    });
    return;
  }
  if(!current&&errors[target]?.[id]?.f){  // слово из «Вставь слово»: повторяем вставкой в предложение
    fillTask(el('div','','spell fill'),queue[0],all,good=>{
      const rest=queue.slice(1);
      if(!good)remember(id,false,'f');else if(!repeat)remember(id,true);
      countWord(id,good);
      if(!good)rest.push([word,right,id,true]);
      return ()=>play(all,rest,score+(good&&!repeat?1:0),mistakes+(good?0:1));
    });
    return;
  }
  if(TEST)app.append(reportButton(queue[0],zh?`${pinyinOf(id)} [${reading(pinyinOf(id))}]`:''));
  // режим «на слух»: слово, транскрипция и синоним видны только после ответа
  const listen=settings.auto&&settings.listen&&canSay(target),hints=[];
  const wordRow=el('div','','word'),wordBox=document.createElement('span');
  if(listen)wordBox.append(icon('headphones'));else wordBox.textContent=word;wordRow.append(wordBox);
  if(zh){wordRow.classList.add('zh');wordBox.lang=langTag(target)}
  wholeWord(wordBox,word,34,zh?500:700);
  let go_on=null,held=false;  // go_on: переход дальше, появляется после ответа
  if(target==='en'&&settings.ipa){const i=en.indexOf(word);hints.push(el('p','['+ipa[i]+']','ipa'))}
  if(zh&&settings.ipa){  // пиньинь и примерное звучание буквами родного языка
    const p=el('p',pinyinOf(id),'pinyin');p.lang='zh-Latn';
    hints.push(p,el('p','['+reading(pinyinOf(id))+']','ipa read'));
  }
  if(syn[target+word]){const s=el('p','≈ '+syn[target+word]);s.style.textAlign='center';hints.push(s)}
  if(listen)for(const h of hints)h.style.visibility='hidden';
  const counter=el('div','','center');showStats(counter,wordStat(id),true);
  // объяснение и пример открывают значком внизу, он появляется только после ответа; *слово* в тексте выделяется
  const box=el('div','','def');box.hidden=true;
  let info=null;const ready=explain(id).then(x=>{info=x});
  if(queue[1])explain(queue[1][2]);  // объяснение следующей карточки загружаем заранее
  const showInfo=()=>{
    box.hidden=false;box.textContent='';
    const line=(text,lang,cls)=>{
      const p=document.createElement('p');p.lang=langTag(lang);p.className=cls;
      text.split('*').forEach((t,i)=>{const e=document.createElement(i%2?'mark':'span');e.textContent=t;p.append(e)});
      box.append(p);
    };
    line(`*${word}*: `+(info[native]||right),native,'');
    line(info.ex[target],target,'ex');withIcon(box.lastChild,'quote');
    if(zh&&settings.ipa){line(info.ex.py,'zh-Latn','py');line(reading(info.ex.py),native,'py read')}
    line(info.ex[native],native,'tr');
    const note=noGender[native]?.[target];
    if(note&&heShe.test(info.ex[native]))line(note,native,'note');
    for(const p of box.querySelectorAll('p:not(.py,.note)'))if(p.lang!==langTag('zh'))wholeWord(p,p.textContent,70,700);
  };
  // После ответа: значок подробностей у правого края в ряду со счётчиками, «Продолжить» круглая кнопка справа под большим пальцем
  const details=document.createElement('button'),more=document.createElement('button');
  details.className='info';details.append(icon('info'));details.ariaLabel=details.title=explainText[native];
  more.className='onward';more.append(icon('arrow-right'));more.ariaLabel=more.title=go[native];
  const showMore=()=>{
    if(more.isConnected)return;
    const shown=performance.now();held=true;app.append(more);
    more.onclick=()=>{if(performance.now()-shown<350)return;held=false;stopAll();go_on()};  // случайное двойное нажатие на ответ не листает дальше
  };
  const toggle=()=>{
    if(!held)stopAll();  // карточка собиралась уйти сама, а её решили прочитать
    showMore();
    const open=box.hidden;
    if(open)showInfo();else box.hidden=true;
    details.setAttribute('aria-pressed',open);
    for(const x of buttons)if(!x.className)x.hidden=open;
    if(open)scrollTo(0,0);
  };
  details.setAttribute('aria-pressed',false);details.onclick=toggle;
  const sayIt=withIcon(el('button','','say'),'volume-2');sayIt.ariaLabel=sayText[native];sayIt.onclick=()=>sayNow(heard);
  const open=()=>{wordBox.textContent=word;for(const h of hints)h.style.visibility=''};  // показать слово, которое было на слух
  if(settings.auto)say(heard);
  onSound=()=>{if(settings.auto)say(heard);else if(listen)open()};
  // другие верные переводы этого же слова в варианты не попадают, а на слух и переводы слов, которые звучат так же (two, too)
  const sounds=new Map(!listen?[]:zh?Object.values(chinese).map(x=>[x.zh,x.py]):target==='en'?en.map((w,i)=>[w,ipa[i]]):[]);
  const sound=w=>sounds.get(w)||w.replace(/ \(.*\)/,'').toLowerCase();
  const alike=new Set(listen?all.filter(w=>sound(w[0])===sound(word)).map(w=>w[1]):[]);
  const others=mix([...new Set(all.map(w=>w[1]))].filter(t=>!isRight(word,t)&&!alike.has(t))).slice(0,3);
  const buttons=mix([right,...others]).map(t=>{const b=el('button',t);wholeWord(b,t,70);b.onclick=()=>answer(b,t);return b});
  here.redraw=()=>play(all,queue,score,mistakes);  // пока не ответили, новые настройки видны сразу
  function answer(b,t){
    here.redraw=null;
    const good=t===right;
    // при повторении верный ответ с первого раза отодвигает слово дальше
    if(!good)remember(id,false);else if(!current&&!repeat)remember(id,true);
    countWord(id,good);showStats(counter,wordStat(id),true);
    buttons.forEach(x=>{x.disabled=true;if(x.textContent===right)x.className='ok'});
    if(!good)b.className='no';
    if(!good)count('no');else if(!repeat)count('ok');
    if(listen)open();
    const rest=queue.slice(1);
    if(!good)rest.push([word,right,id,true]);
    const newScore=score+(good&&!repeat?1:0),newMistakes=mistakes+(good?0:1);
    // сохраняем сразу, а не при переходе к следующей карточке: выйти могут и во время паузы
    if(topic){
      delete paused[native+'>'+topic]?.fresh;keep(rest,newScore,newMistakes);
      if(!rest.length){count('n');progress[topic]=Math.max(newScore,progress[topic]||0);store('progress',progress)}
    }
    const next=go_on=()=>{if(!held)play(all,rest,newScore,newMistakes)};
    ready.then(()=>{if(info&&counter.isConnected)counter.append(details)});  // подробности могут ещё загружаться
    const seen=()=>buttons.find(x=>x.className==='ok').scrollIntoView({block:'nearest'});  // на маленьком экране верный ответ бывает ниже края
    seen();
    if(settings.explain){
      showMore();
      // длинный ответ не прячется под круглой кнопкой
      const c=more.getBoundingClientRect(),text=document.createRange();
      for(const _ of buttons){  // ответ стал выше и сдвинул соседние: смотрим их снова
        for(const x of buttons){
          text.selectNodeContents(x);
          if([...text.getClientRects()].some(q=>q.right>c.left&&q.bottom>c.top&&q.top<c.bottom)){x.style.paddingRight='84px';wholeWord(x,x.textContent,138)}
        }
        seen();
      }
    }
    const pause=good?(listen?1200:600):(listen?2000:1500);
    if(!settings.auto||!settings.sayRight){if(!held)later(next,pause);return}
    if(held){say(right,native);return}
    // ждём, пока ответ дозвучит; если звук завис, идём дальше через 6 секунд
    const began=Date.now();
    later(()=>{stopAll();next()},6000);
    say(right,native,()=>{
      if(held)return;
      clearTimeout(timer);
      later(next,Math.max(300,pause-(Date.now()-began)));
    });
  }
}
const tg=window.Telegram?.WebApp;
tg?.ready();
tg?.expand();
// полный экран на телефоне; в старых версиях Telegram остаётся обычное окно
if(tg?.isVersionAtLeast('8.0')){
  if(/^(android|ios)/.test(tg.platform))tg.requestFullscreen();
  else{  // на компьютере нужно обычное окно, даже если в BotFather включён запуск на полный экран
    const leave=()=>{if(tg.isFullscreen)tg.exitFullscreen()};
    leave();
    tg.onEvent('fullscreenChanged',leave);
  }
}
applyTheme();
// до первой записи в память: пользовался ли человек приложением раньше (для окна «Что нового»)
const returning=(()=>{try{return !!(localStorage[DISK+'settings']||localStorage[DISK+'progress'])}catch(e){return false}})();
// Spoken, NAWL и FEL в версии 9.6 пересортированы по частоте: в наборах другие слова, старая статистика наборов не подходит
if(!settings.resorted){
  for(const list of [progress,stats])for(const k in list)if(/^..(🗣|🔬|🏋)/u.test(k))delete list[k];
  store('progress',progress);store('stats',stats);settings.resorted=1;store('settings',settings);
}
// новый раздел: добавьте файл сюда, а значок в order, sections, fullNames, localNames и topicIcons
const FILES={'📘':'ngsl.json','🗣':'ngsl-spoken.json','🎓':'tsl.json','🔬':'nawl.json','📅':'ngsl-supplemental.json','💼':'bsl.json','🏋':'fel.json','🧸':'ndl.json'};
const get=f=>fetch('data/'+f,{cache:'no-cache'}).then(r=>r.json());
const offlineText={ru:'Не удалось загрузить слова. Проверьте интернет.',en:'Could not load the words. Check your connection.',uz:'So‘zlarni yuklab bo‘lmadi. Internetni tekshiring.',tr:'Kelimeler yüklenemedi. İnternet bağlantınızı kontrol edin.'};
const retryText={ru:'Попробовать ещё раз',en:'Try again',uz:'Qayta urinish',tr:'Tekrar dene'};
Promise.all([...Object.values(FILES).map(get),target==='zh'&&loadChinese(),TEST&&loadNewSounds()]).then(lists=>{
  const seen=new Set();
  Object.keys(FILES).forEach((icon,n)=>{
    const ws=lists[n];
    topics[icon]=ws.map(w=>[...Object.keys(langs).map(k=>w[k]),w.id].join('\t')).join('\n');  // в переводах бывают запятые, поэтому табуляция
    groups[icon]=ws.map(w=>({pos:w.pos,cat:w.cat}));
    levels[icon]=ws.map(w=>icon==='🗣'||icon==='🧸'?'A1':icon==='🔬'?'B2':w.level);
    for(const w of ws){
      if(seen.has(w.id))continue;
      seen.add(w.id);en.push(w.en);ipa.push(w.ipa);
      for(const k in w.syn||{})syn[k+w[k]]=w.syn[k];
    }
  });
  whenShown(()=>{menu();showNews(returning)});
}).catch(e=>{
  console.error(e);app.textContent='';
  withIcon(el('p',offlineText[native]),'triangle-alert');
  withIcon(el('button',retryText[native],'start'),'rotate-ccw').onclick=()=>location.reload();
});
