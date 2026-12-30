// Окно «Что нового»: один раз после обновления показывает, что изменилось.
// При каждом обновлении добавляйте сюда то, что заметят ученики: NEWS[версия]=[[значок, название, пояснение]].
// Ученик увидит всё, что новее его прошлой версии. То, что есть только в тестовой версии, сюда не пишем
const NEWS={
  '15.6':[
    ['volume-2',
      {ru:'Звук на каждом экране',en:'Sound switch on every screen',uz:'Ovoz har bir ekranda',tr:'Ses her ekranda'},
      {ru:'Звук включается и выключается значком вверху справа. Он один для карточек и всех игр.',
       en:'Turn the sound on or off with the icon at the top right. It works for the cards and all the games.',
       uz:'Ovoz yuqori o‘ngdagi belgi bilan yoqiladi va o‘chiriladi. U kartochkalar va barcha o‘yinlar uchun bitta.',
       tr:'Ses sağ üstteki simgeyle açılıp kapanır. Kartlar ve bütün oyunlar için aynı simge geçerlidir.'}],
    ['layers',
      {ru:'Сразу к следующим карточкам',en:'Straight to the next cards',uz:'Darhol keyingi kartochkalarga',tr:'Doğrudan sonraki kartlara'},
      {ru:'Когда карточки закончились, можно открыть следующие или повторить эти же.',
       en:'When you finish the cards, open the next ones or repeat the same ones.',
       uz:'Kartochkalar tugagach, keyingilarini ochish yoki shularni takrorlash mumkin.',
       tr:'Kartlar bitince sonrakileri açabilir ya da aynı kartları tekrarlayabilirsiniz.'}]
  ],
  '12.9':[
    ['sun-moon',
      {ru:'Тема на каждом экране',en:'Theme switch on every screen',uz:'Mavzu har bir ekranda',tr:'Tema her ekranda'},
      {ru:'Светлая и тёмная тема меняются значком вверху справа.',
       en:'Switch between light and dark with the icon at the top right.',
       uz:'Yorug‘ va qorong‘i mavzu yuqori o‘ngdagi belgi bilan almashadi.',
       tr:'Açık ve koyu tema sağ üstteki simgeyle değişir.'}]
  ],
  '12.1':[
    ['brain',
      {ru:'Новая игра «Память»',en:'New game: Memory',uz:'Yangi o‘yin: «Xotira»',tr:'Yeni oyun: Hafıza'},
      {ru:'Открывайте карточки по две и находите слово и его перевод. Игра в разделе «Слова» → «Мини-игры».',
       en:'Turn over two cards at a time and match each word with its translation. Find it in Words → Mini-games.',
       uz:'Kartochkalarni ikkitadan oching, so‘z va uning tarjimasini toping. O‘yin «So‘zlar» → «Mini o‘yinlar» bo‘limida.',
       tr:'Kartları ikişer ikişer açın, kelimeyi çevirisiyle eşleştirin. Oyun: Kelimeler → Mini oyunlar.'}]
  ],
  '11.8':[
    ['rotate-ccw',
      {ru:'Ошибки из игр отдельно',en:'Game mistakes on their own',uz:'O‘yindagi xatolar alohida',tr:'Oyun hataları ayrı'},
      {ru:'Ошибки из «Собери слово» и «Вставь слово» исправляются в «Мини-играх», остальные в разделе «Слова».',
       en:'Fix mistakes from Build the word and Fill the gap in Mini-games, all others in Words.',
       uz:'«So‘z tuzing» va «So‘zni qo‘ying» xatolari «Mini o‘yinlar»da, qolganlari «So‘zlar»da tuzatiladi.',
       tr:'Kelimeyi kur ve Boşluğu doldur hataları Mini oyunlar’da, diğerleri Kelimeler’de düzeltilir.'}]
  ],
  '11.7':[
    ['text-cursor-input',
      {ru:'Новая игра «Вставь слово»',en:'New game: Fill the gap',uz:'Yangi o‘yin: «So‘zni qo‘ying»',tr:'Yeni oyun: Boşluğu doldur'},
      {ru:'Выберите слово, которого не хватает в предложении. Игра в разделе «Слова» → «Мини-игры».',
       en:'Choose the word missing from the sentence. Find it in Words → Mini-games.',
       uz:'Gapda yetishmayotgan so‘zni tanlang. O‘yin «So‘zlar» → «Mini o‘yinlar» bo‘limida.',
       tr:'Cümlede eksik olan kelimeyi seçin. Oyun: Kelimeler → Mini oyunlar.'}],
    ['rotate-ccw',
      {ru:'Повторение ошибок',en:'Reviewing mistakes',uz:'Xatolarni takrorlash',tr:'Hataları tekrarlama'},
      {ru:'Слова с ошибкой из «Вставь слово» повторяются так же: вставкой в предложение.',
       en:'Words you miss in Fill the gap are reviewed the same way, inside a sentence.',
       uz:'«So‘zni qo‘ying» o‘yinida xato qilingan so‘zlar xuddi shunday, gap ichida takrorlanadi.',
       tr:'Boşluğu doldur oyununda yanlış yaptığınız kelimeler aynı şekilde, cümle içinde tekrarlanır.'}]
  ]
};
const newsText={ru:'Что нового',en:'What’s new',uz:'Yangiliklar',tr:'Yenilikler'};
const gotItText={ru:'Понятно',en:'Got it',uz:'Tushunarli',tr:'Anladım'};
const NEWS_MAX=8;  // после долгого перерыва показываем только самое свежее
const newer=(a,b)=>{const [x,y]=[a,b].map(v=>v.split('.').map(Number));return x[0]-y[0]||x[1]-y[1]};
// returning: человек уже пользовался приложением. Новичку окно не показываем: для него всё новое
function showNews(returning){
  const seen=settings.news||(returning?'11.5':VERSION);  // до 11.7 прочитанная версия не записывалась
  const items=Object.keys(NEWS).filter(v=>newer(v,seen)>0&&newer(v,VERSION)<=0)
    .sort((a,b)=>newer(b,a)).flatMap(v=>NEWS[v]).slice(0,NEWS_MAX);
  const done=()=>{if(settings.news!==VERSION){settings.news=VERSION;store('settings',settings)}};
  if(!items.length){done();return}
  const add=(parent,tag,text='')=>{const e=document.createElement(tag);e.textContent=text;parent.append(e);return e};
  const d=document.createElement('dialog'),box=add(d,'div');
  d.className='news';d.tabIndex=-1;d.ariaLabel=newsText[native];d.lang=native;
  withIcon(add(box,'h2',newsText[native]),'megaphone');
  for(const [name,title,text] of items){
    const row=add(box,'div'),words=document.createElement('div');row.className='new';
    row.append(icon(name),words);add(words,'b',title[native]);add(words,'span',text[native]);
  }
  const ok=add(box,'button',gotItText[native]);ok.className='start';ok.onclick=()=>d.close();
  d.onclick=e=>{if(e.target===d)d.close()};
  d.onclose=()=>{d.remove();done()};  // прочитано, только когда окно закрыли
  document.body.append(d);d.showModal();d.focus();d.scrollTop=0;  // длинный список открывается с начала, а не с кнопки
}
