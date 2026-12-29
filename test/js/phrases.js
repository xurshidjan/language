// Раздел «Уроки», пока только для тестовой версии: внутри «Разговорник».
// data/phrases.json: темы [{id,icon,name:{ru,en,uz,tr},items:[{id,en,ru,uz,tr}]}]. id фразы не менять:
// по нему хранится избранное и называется файл озвучки audio/phrases/<язык>/<id>.mp3
const lessonsText={ru:'Уроки',en:'Lessons',uz:'Darslar',tr:'Dersler'};
const phrasesText={ru:'Разговорник',en:'Phrasebook',uz:'So‘zlashgich',tr:'Konuşma Kılavuzu'};
const phraseAmount={ru:'Фраз',en:'Phrases',uz:'Iboralar',tr:'İfade'};
const favText={ru:'Избранное',en:'Favourites',uz:'Sevimlilar',tr:'Favoriler'};
const favHint={ru:'Нажмите звёздочку у фразы, и она появится здесь.',en:'Tap the star next to a phrase to keep it here.',uz:'Ibora yonidagi yulduzchani bosing, u shu yerda paydo bo‘ladi.',tr:'Bir ifadenin yanındaki yıldıza dokunun, burada görünür.'};
const findText={ru:'Найти фразу',en:'Find a phrase',uz:'Iborani topish',tr:'İfade ara'};
const nothingText={ru:'Ничего не найдено.',en:'Nothing found.',uz:'Hech narsa topilmadi.',tr:'Sonuç bulunamadı.'};
const tapHint={ru:'Нажмите на фразу, чтобы показать её крупно.',en:'Tap a phrase to show it large.',uz:'Iborani katta ko‘rsatish uchun ustiga bosing.',tr:'Büyük göstermek için ifadeye dokunun.'};
const listenText={ru:'Послушать',en:'Listen',uz:'Tinglash',tr:'Dinle'};
const closeText={ru:'Закрыть',en:'Close',uz:'Yopish',tr:'Kapat'};
const noSoundText={ru:'Озвучка появится позже',en:'Audio is coming later',uz:'Ovoz keyinroq qo‘shiladi',tr:'Ses daha sonra eklenecek'};
const phraseOffline={ru:'Не удалось загрузить фразы. Проверьте интернет.',en:'Could not load the phrases. Check your connection.',uz:'Iboralarni yuklab bo‘lmadi. Internetni tekshiring.',tr:'İfadeler yüklenemedi. İnternetinizi kontrol edin.'};
let phraseBook=null,phraseFind='',phraseY=0,phraseScreen=0;
let phraseFav=load('phrases');  // {id фразы:1}, для всех языков одно
function lessonsButton(){withIcon(el('button',lessonsText[native]),'graduation-cap').onclick=lessonsScreen}
// новый вид уроков добавляйте кнопкой сюда
function lessonsScreen(){
  stopAll();phraseScreen++;app.textContent='';scrollTo(0,0);phraseFind='';phraseY=0;
  withIcon(el('h1',lessonsText[native],'title'),'graduation-cap');
  withIcon(el('button',phrasesText[native]),'languages').onclick=phrasesScreen;
  backTo(menu);
}
// буквы без знаков и регистра, чтобы поиск находил и «ozbek», и «gunaydin»
const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[‘’'`ʻʼ.,!?]/g,'').replace(/\s+/g,' ').trim();
const starts=(text,q)=>(' '+plain(text).replace(/-/g,' ')).includes(' '+q.replace(/-/g,' '));  // ищем с начала слова
async function phrasesScreen(){
  stopAll();const mine=++phraseScreen;
  backTo(lessonsScreen);
  if(!phraseBook){
    app.textContent='';
    let book;try{book=await get('phrases.json')}catch(e){}
    if(mine!==phraseScreen||nav.hidden)return;  // пока грузилось, ушли на другой экран
    if(!book){
      withIcon(el('p',phraseOffline[native]),'triangle-alert');
      withIcon(el('button',retryText[native],'start'),'rotate-ccw').onclick=phrasesScreen;
      return;
    }
    phraseBook=book;
  }
  app.textContent='';
  withIcon(el('h1',phrasesText[native],'title'),'languages');
  const input=el('input','','find');input.type='search';input.placeholder=input.ariaLabel=findText[native];input.value=phraseFind;
  const list=el('div','','phrases');
  const show=()=>{
    list.textContent='';phraseFind=input.value;const q=plain(phraseFind);
    if(q){
      const found=phraseBook.flatMap(t=>t.items).filter(x=>starts(x[native],q)||starts(x[target],q));
      for(const x of found)list.append(phraseRow(x));
      if(!found.length){const p=document.createElement('p');p.textContent=nothingText[native];p.className='hint';list.append(p)}
      return;
    }
    const open=(name,iconName,items,onclick)=>{
      const b=document.createElement('button'),text=document.createElement('span'),n=document.createElement('small');
      b.className='named';text.textContent=name;n.textContent=`${phraseAmount[native]}: ${items.length}`;
      text.append(n);b.append(icon(iconName),text);b.onclick=()=>{phraseY=scrollY;onclick()};list.append(b);
    };
    open(favText[native],'star',favourites(),()=>phraseList(favText[native],'star',favourites,favHint[native]));
    for(const t of phraseBook)open(t.name[native],t.icon,t.items,()=>phraseList(t.name[native],t.icon,()=>t.items));
  };
  input.oninput=show;show();scrollTo(0,phraseY);
}
const favourites=()=>phraseBook.flatMap(t=>t.items).filter(x=>phraseFav[x.id]);
function phraseList(title,iconName,items,empty){
  stopAll();phraseScreen++;app.textContent='';scrollTo(0,0);
  withIcon(el('h1',title,'title'),iconName);
  const all=items();
  el('p',all.length?tapHint[native]:empty,'hint');
  for(const x of all)app.append(phraseRow(x));
  backTo(phrasesScreen);
}
function phraseRow(x){
  const row=document.createElement('div'),b=document.createElement('button'),own=document.createElement('small');
  row.className='phrase';b.textContent=x[target];b.lang=target;own.textContent=x[native];own.lang=native;b.append(own);
  b.onclick=()=>phraseLarge(x,star);
  const star=starButton(x);
  row.append(b,soundButton(x),star);return row;
}
function soundButton(x){
  const b=document.createElement('button');b.className='tool';b.append(icon('volume-2'));b.ariaLabel=b.title=listenText[native];
  b.onclick=()=>sayPhrase(x,b);return b;
}
function starButton(x,changed){
  const b=document.createElement('button');b.className='tool star';b.append(icon('star'));b.ariaLabel=b.title=favText[native];
  b.show=()=>b.setAttribute('aria-pressed',!!phraseFav[x.id]);
  b.onclick=()=>{if(phraseFav[x.id])delete phraseFav[x.id];else phraseFav[x.id]=1;store('phrases',phraseFav);b.show();if(changed)changed()};
  b.show();return b;
}
// Запись фразы. Пока её нет, читает голос телефона, а если нет и его, пишем, что озвучка будет позже
function sayPhrase(x,button){
  stopAll();const lang=target;
  const a=player=new Audio(`${TEST?'../':''}audio/phrases/${lang}/${x.id}.mp3`);
  a.playbackRate=settings.speed;
  a.play().catch(()=>{
    if(player!==a)return;
    if(window.speechSynthesis&&speechSynthesis.getVoices().some(v=>v.lang.toLowerCase().startsWith(lang))){speak(x[lang],lang);return}
    document.querySelector('.nosound')?.remove();
    const p=document.createElement('p');p.className='nosound';p.textContent=noSoundText[native];p.setAttribute('role','status');
    (button.closest('dialog')||document.body).append(p);setTimeout(()=>p.remove(),2000);
  });
}
if(window.speechSynthesis)speechSynthesis.getVoices();  // список голосов приходит не сразу, просим заранее
// фраза на весь экран: показать продавцу, врачу, водителю
function phraseLarge(x,star){
  const d=document.createElement('dialog'),box=document.createElement('div');d.className='large';d.append(box);d.ariaLabel=x[target];
  const big=document.createElement('p'),own=document.createElement('p'),tools=document.createElement('div'),close=document.createElement('button');
  big.className='big';big.textContent=x[target];big.lang=target;own.textContent=x[native];own.lang=native;
  close.className='tool';close.append(icon('x'));close.ariaLabel=close.title=closeText[native];close.onclick=()=>d.close();
  tools.className='tools';tools.append(soundButton(x),starButton(x,()=>star.show()),close);
  box.append(big,own,tools);
  if(TEST)box.append(reportButton([x[target],x[native],x.id],'фраза'));
  d.onclose=()=>{d.remove();stopAll()};
  document.body.append(d);d.showModal();
}
