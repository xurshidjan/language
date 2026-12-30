// Раздел «Уроки», пока только для тестовой версии: внутри «Грамматика» (js/grammar.js) и «Разговорник».
// data/phrases.json: группы [{id,name:{ru,en,uz,tr},themes:[{id,icon,name,items:[{id,en,ru,uz,tr}]}]}]. id фразы не менять:
// по нему хранится избранное и называется файл озвучки audio/phrases/<язык>/<id>.mp3
// Китайский в отдельном файле data/phrases-zh.json: {id: {zh, py}}, он загружается, только когда его учат. Нескольких фраз там нет,
// потому что по-китайски так не говорят, и в списке их тоже нет. У группы с only:'zh' фразы только для тех, кто учит китайский
// by:{родной:{en,ru,uz,tr}}: та же фраза с городами и именами из местности ученика, озвучка <id>-<родной>.mp3
const lessonsText={ru:'Уроки',en:'Lessons',uz:'Darslar',tr:'Dersler'};
const phrasesText={ru:'Разговорник',en:'Phrasebook',uz:'So‘zlashgich',tr:'Konuşma Kılavuzu'};
const phraseAmount={ru:'Фраз',en:'Phrases',uz:'Iboralar',tr:'İfade'};
const favText={ru:'Избранное',en:'Favourites',uz:'Sevimlilar',tr:'Favoriler'};
const favHint={ru:'Нажмите звёздочку у фразы, и она появится здесь.',en:'Tap the star next to a phrase to keep it here.',uz:'Ibora yonidagi yulduzchani bosing, u shu yerda paydo bo‘ladi.',tr:'Bir ifadenin yanındaki yıldıza dokunun, burada görünür.'};
const findText={ru:'Найти фразу',en:'Find a phrase',uz:'Iborani topish',tr:'İfade ara'};
const nothingText={ru:'Ничего не найдено.',en:'Nothing found.',uz:'Hech narsa topilmadi.',tr:'Sonuç bulunamadı.'};
const listenText={ru:'Послушать',en:'Listen',uz:'Tinglash',tr:'Dinle'};
const phraseOffline={ru:'Не удалось загрузить фразы. Проверьте интернет.',en:'Could not load the phrases. Check your connection.',uz:'Iboralarni yuklab bo‘lmadi. Internetni tekshiring.',tr:'İfadeler yüklenemedi. İnternetinizi kontrol edin.'};
let phraseRaw=null,phraseZh=null,phraseBook=null,phraseFor='',phraseFind='',phraseY=0,phraseScreen=0;
let phraseFav=load('phrases');  // {id фразы:1}, для всех языков одно
const themesAmount={ru:'Тем',en:'Topics',uz:'Mavzular',tr:'Konu'};
// сколько тем и фраз в разговорнике: чтобы главный экран не загружал сам файл. Менять вместе с ним
const PHRASE_COUNT={all:[93,1615],zh:[98,1689]};
function lessonsButton(){  // такая же, как «Слова»
  const head=el('h1',''),b=document.createElement('button'),text=document.createElement('span'),n=document.createElement('small');
  b.className='named';text.textContent=lessonsText[native];
  const [themes,phrases]=PHRASE_COUNT[target]||PHRASE_COUNT.all;
  n.textContent=`${themesAmount[native]}: ${themes} · ${phraseAmount[native]}: ${phrases}`;
  text.append(n);b.append(icon('graduation-cap'),text);b.onclick=lessonsScreen;head.append(b);
}
// новый вид уроков добавляйте кнопкой сюда
function lessonsScreen(){
  stopAll();phraseScreen++;app.textContent='';scrollTo(0,0);phraseFind='';phraseY=0;
  withIcon(el('h1',lessonsText[native],'title'),'graduation-cap');
  if(target!=='zh')grammarButton();
  withIcon(el('button',phrasesText[native]),'languages').onclick=phrasesScreen;
  if(target==='zh'){el('p',grammarLater[native],'hint');if(settings.ipa)tonesTable()}
  backTo(menu);
}
// буквы без знаков и регистра, чтобы поиск находил и «ozbek», и «gunaydin»
const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[‘’'`ʻʼ.,!?]/g,'').replace(/\s+/g,' ').trim();
const starts=(text,q)=>(' '+plain(text).replace(/-/g,' ')).includes(' '+q.replace(/-/g,' '));  // ищем с начала слова
// пиньинь находим и слитно, и без знаков тона: «nihao», «ni hao»
const inPinyin=(text,q)=>{const words=plain(text).split(' ');q=q.replace(/ /g,'');return words.some((_,i)=>words.slice(i).join('').startsWith(q))};
const findPhrase=(x,q)=>starts(x[native],q)||(target==='zh'?x.zh.includes(q)||inPinyin(x.py,q):starts(x[target],q));
async function phrasesScreen(){
  stopAll();const mine=++phraseScreen;
  backTo(lessonsScreen);
  if(!phraseRaw||target==='zh'&&!phraseZh){
    app.textContent='';
    let book,zh;try{[book,zh]=await Promise.all([phraseRaw||get('phrases.json'),phraseZh||target==='zh'&&get('phrases-zh.json')])}catch(e){}
    if(mine!==phraseScreen||nav.hidden)return;  // пока грузилось, ушли на другой экран
    if(!book){
      withIcon(el('p',phraseOffline[native]),'triangle-alert');
      withIcon(el('button',retryText[native],'start'),'rotate-ccw').onclick=phrasesScreen;
      return;
    }
    phraseRaw=book;phraseZh=zh||null;
  }
  if(phraseFor!==native+target){phraseBook=localPhrases(phraseRaw);phraseFor=native+target}
  app.textContent='';
  withIcon(el('h1',phrasesText[native],'title'),'languages');
  const input=el('input','','find');input.type='search';input.placeholder=input.ariaLabel=findText[native];input.value=phraseFind;
  const list=el('div','','phrases');
  const show=()=>{
    list.textContent='';phraseFind=input.value;const q=plain(phraseFind);
    if(q){
      const found=allPhrases().filter(x=>findPhrase(x,q));
      if(found.length)list.append(phraseRows(found));
      else{const p=document.createElement('p');p.textContent=nothingText[native];p.className='hint';list.append(p)}
      return;
    }
    const open=(name,iconName,items,onclick)=>{
      const b=document.createElement('button'),text=document.createElement('span'),n=document.createElement('small');
      b.className='named';text.textContent=name;n.textContent=`${phraseAmount[native]}: ${items.length}`;
      text.append(n);b.append(icon(iconName),text);b.onclick=()=>{phraseY=scrollY;onclick()};list.append(b);
    };
    open(favText[native],'star',favourites(),()=>phraseList(favText[native],'star',favourites,favHint[native]));
    for(const g of phraseBook){
      const h=document.createElement('h2');h.textContent=g.name[native];list.append(h);
      for(const t of g.themes)open(t.name[native],t.icon,t.items,()=>phraseList(t.name[native],t.icon,()=>t.items));
    }
  };
  input.oninput=show;show();scrollTo(0,phraseY);
}
// разговорник для выбранной пары языков: города и имена из местности ученика, для китайского ещё иероглифы и пиньинь
function localPhrases(book){
  const local=x=>x.by?.[native]?{id:x.id,sound:`${x.id}-${native}`,...x.by[native]}:x;
  const items=t=>target==='zh'?t.items.map(local).map(x=>({...x,...phraseZh[x.sound||x.id]})).filter(x=>x.zh):t.items.map(local);
  return book.filter(g=>!g.only||g.only===target).map(g=>({...g,themes:g.themes.map(t=>({...t,items:items(t)}))}));
}
const allPhrases=()=>phraseBook.flatMap(g=>g.themes).flatMap(t=>t.items);
const favourites=()=>allPhrases().filter(x=>phraseFav[x.id]);
function phraseList(title,iconName,items,empty){
  stopAll();phraseScreen++;app.textContent='';scrollTo(0,0);
  withIcon(el('h1',title,'title'),iconName);
  const all=items();
  if(all.length)app.append(phraseRows(all));else el('p',empty,'hint');
  backTo(phrasesScreen);
}
// фразы одним списком: изучаемый язык, под ним родной, справа озвучка и звёздочка. У китайского между ними пиньинь и звучание
function phraseRows(items){
  const list=document.createElement('ul');list.className='rows';
  for(const x of items){
    const row=document.createElement('li'),text=document.createElement('div'),own=document.createElement('small'),tools=document.createElement('span');
    text.textContent=x[target];text.lang=langTag(target);own.textContent=x[native];own.lang=native;
    if(x.py&&settings.ipa){
      const line=(s,lang,cls)=>{const e=document.createElement('small');e.textContent=s;e.lang=lang;e.className=cls;text.append(e)};
      line(x.py,'zh-Latn','py');line(reading(x.py),native,'py read');
    }
    text.append(own);
    tools.append(soundButton(x),starButton(x));
    if(TEST)tools.append(reportButton([x[target],x[native],x.id],x.py?`фраза, ${x.py}`:'фраза'));
    row.append(text,tools);list.append(row);
  }
  return list;
}
function soundButton(x){
  const b=document.createElement('button');b.className='tool';b.append(icon('volume-2'));b.ariaLabel=b.title=listenText[native];
  b.onclick=()=>sayPhrase(x);return b;
}
function starButton(x){
  const b=document.createElement('button');b.className='tool star';b.append(icon('star'));b.ariaLabel=b.title=favText[native];
  const show=()=>b.setAttribute('aria-pressed',!!phraseFav[x.id]);
  b.onclick=()=>{if(phraseFav[x.id])delete phraseFav[x.id];else phraseFav[x.id]=1;store('phrases',phraseFav);show()};
  show();return b;
}
// окончание для женщин в скобках, «Я устал(а)», вслух не читаем: голоса у приложения мужские
const readable=text=>text.replace(/ ?\([^)]*\)/g,'');
// Запись фразы. Пока её нет, читает голос телефона, а если нет и его, пишем, что озвучка будет позже
function sayPhrase(x){
  stopAll();const lang=target;
  const a=player=new Audio(`${TEST?'../':''}audio/phrases/${lang}/${x.sound||x.id}.mp3`);
  a.playbackRate=settings.speed;
  a.play().catch(()=>{
    if(player!==a)return;
    const voice=lang==='zh'?canSay(lang):window.speechSynthesis&&speechSynthesis.getVoices().some(v=>v.lang.toLowerCase().startsWith(lang));
    if(voice){speak(readable(x[lang]),lang);return}
    soundLater();
  });
}
if(window.speechSynthesis)speechSynthesis.getVoices();  // список голосов приходит не сразу, просим заранее
