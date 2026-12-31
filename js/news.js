// Окно «Что нового»: один раз после обновления показывает, что изменилось.
// При каждом обновлении добавляйте сюда то, что заметят ученики: NEWS[версия]=[[значок, название, пояснение]].
// Ученик увидит всё, что новее его прошлой версии. То, что есть только в тестовой версии, сюда не пишем
const NEWS={
  '16.13':[
    ['chevron-left',
      {ru:'«Назад» возвращает на то же место',en:'Back returns to the same place',uz:'«Orqaga» o‘sha joyga qaytaradi',tr:'Geri düğmesi aynı yere döndürür'},
      {ru:'Кнопка вверху слева ведёт туда, откуда вы пришли. Длинный список откроется там, где вы его оставили.',
       en:'The button at the top left takes you back to where you came from. A long list opens where you left it.',
       uz:'Yuqori chapdagi tugma siz kelgan joyga qaytaradi. Uzun ro‘yxat to‘xtagan joyingizdan ochiladi.',
       tr:'Sol üstteki düğme sizi geldiğiniz yere götürür. Uzun liste bıraktığınız yerden açılır.'}],
    ['whole-word',
      {ru:'Длинные слова видны целиком',en:'Long words fit on the screen',uz:'Uzun so‘zlar to‘liq ko‘rinadi',tr:'Uzun kelimeler tam görünür'},
      {ru:'На маленьком экране и с крупным текстом длинное слово пишется мельче и не вылезает за край.',
       en:'On a small screen or with large text, a long word is written smaller, so it no longer runs off the edge.',
       uz:'Kichik ekranda yoki yirik matnda uzun so‘z maydaroq yoziladi va chetdan chiqib ketmaydi.',
       tr:'Küçük ekranda ya da büyük yazıda uzun kelime daha küçük yazılır ve kenardan taşmaz.'}]
  ],
  '16.9':[
    ['info',
      {ru:'Подробности по нажатию',en:'Details when you need them',uz:'Batafsil bosganda ochiladi',tr:'Ayrıntılar dokununca açılır'},
      {ru:'После ответа справа появятся значок подробностей и круглая кнопка «Продолжить». Объяснение само больше не открывается.',
       en:'After you answer, a details icon and a round Continue button appear on the right. The explanation no longer opens by itself.',
       uz:'Javobdan keyin o‘ngda batafsil belgisi va dumaloq «Davom etish» tugmasi chiqadi. Izoh endi o‘zi ochilmaydi.',
       tr:'Cevaptan sonra sağda ayrıntı simgesi ve yuvarlak “Devam et” düğmesi çıkar. Açıklama artık kendiliğinden açılmaz.'}]
  ],
  '16.7':[
    ['chevron-left',
      {ru:'«Назад» теперь вверху',en:'Back is now at the top',uz:'«Orqaga» endi yuqorida',tr:'Geri düğmesi artık yukarıda'},
      {ru:'Нажмите стрелку с названием экрана вверху слева. Кнопок внизу больше нет.',
       en:'Tap the arrow with the screen name at the top left. The buttons at the bottom are gone.',
       uz:'Yuqori chapdagi ekran nomi yozilgan strelkani bosing. Pastdagi tugmalar endi yo‘q.',
       tr:'Sol üstteki, ekran adının yazılı olduğu oka dokunun. Alttaki düğmeler artık yok.'}],
    ['settings',
      {ru:'Настройки на каждом экране',en:'Settings on every screen',uz:'Sozlamalar har bir ekranda',tr:'Ayarlar her ekranda'},
      {ru:'Настройки, звук и тема всегда вверху справа. Из настроек вы вернётесь туда же, где были.',
       en:'Settings, sound and theme are always at the top right. After Settings you return to where you were.',
       uz:'Sozlamalar, ovoz va mavzu doim yuqori o‘ngda. Sozlamalardan keyin o‘sha joyga qaytasiz.',
       tr:'Ayarlar, ses ve tema her zaman sağ üstte. Ayarlardan sonra kaldığınız yere dönersiniz.'}]
  ],
  '16.6':[
    ['volume-2',
      {ru:'Новая озвучка',en:'New audio',uz:'Yangi ovozlar',tr:'Yeni seslendirme'},
      {ru:'Все слова записаны заново. Короткие слова слышно лучше, громкость везде одинаковая.',
       en:'All the words have been recorded again. Short words are easier to hear, and the volume is the same everywhere.',
       uz:'Barcha so‘zlar qaytadan yozildi. Qisqa so‘zlar yaxshiroq eshitiladi, ovoz balandligi hamma joyda bir xil.',
       tr:'Bütün kelimeler yeniden kaydedildi. Kısa kelimeler daha iyi duyuluyor, ses düzeyi her yerde aynı.'}],
    ['languages',
      {ru:'Можно учить китайский',en:'You can now learn Chinese',uz:'Endi xitoy tilini o‘rganish mumkin',tr:'Artık Çince öğrenebilirsiniz'},
      {ru:'На главном экране под словом «Учу» выберите 中文. У каждого слова написано, как оно читается, и его можно послушать.',
       en:'On the home screen, choose 中文 under Learning. Every word shows how to read it, and you can listen to it.',
       uz:'Bosh sahifadagi «O‘rganaman» ostidan 中文 ni tanlang. Har bir so‘zning o‘qilishi yozilgan, uni tinglash ham mumkin.',
       tr:'Ana ekranda Öğreniyorum yazısının altından 中文 seçin. Her kelimenin okunuşu yazılıdır, kelimeyi dinleyebilirsiniz.'}],
    ['headphones',
      {ru:'Два произношения английского',en:'Two English accents',uz:'Ingliz tili uchun ikki xil talaffuz',tr:'İngilizce için iki telaffuz'},
      {ru:'В «Настройках» можно выбрать британское или американское произношение. Транскрипция пока британская.',
       en:'Choose British or American pronunciation in Settings. The transcription is still British.',
       uz:'«Sozlamalar»da britancha yoki amerikancha talaffuzni tanlash mumkin. Transkripsiya hozircha britancha.',
       tr:'Ayarlar’da İngiliz ya da Amerikan telaffuzunu seçebilirsiniz. Transkripsiyon şimdilik İngiliz telaffuzuna göredir.'}]
  ],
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
