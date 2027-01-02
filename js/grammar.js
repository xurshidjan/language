// «Уроки» → «Грамматика», пока только для тестовой версии. План тем лежит в docs/plan.md.
// data/grammar/<изучаемый>.json: [{id,level,sample,title,rule,examples,tasks}], объяснения на каждом родном языке свои.
// rule[родной]: строки, {head:подзаголовок}, {table:[[изучаемый,родной]]} и {mistakes:[[неверно,верно,почему]]}. Разметка текста описана у rich().
// tasks: {q:'… ___ …',o:[верный,неверный,…],tr,why} выбрать слово, {build:[слова по порядку],end,tr,why,alt?:['другой верный порядок']} собрать предложение.
// {tree:'[S [NP Ali] [VP sleeps]]'} рисует дерево предложения. У задания с ask:{родной} вместо «Выберите нужное слово» свой вопрос о фразе q, пропуска в ней может не быть.
// Уроки по учебникам других авторов: BOOKS ниже
// id урока не менять: по нему хранится результат
// Общие тексты на изучаемом языке (sample, examples, tasks) содержат подстановки: {city}, {boy}. Ученик видит города и имена своей страны,
// переводы и объяснения на его языке пишутся сразу с ними. LOCAL[изучаемый][родной], имена пишутся так, как в изучаемом языке.
const LOCAL={en:{
  ru:{city:'Moscow',city2:'Kazan',country:'Russia',boy:'Anton',girl:'Anna',girl2:'Maria',man:'Ivan',dog:'Sharik',nation:'Russian'},
  uz:{city:'Tashkent',city2:'Samarkand',country:'Uzbekistan',boy:'Aziz',girl:'Laylo',girl2:'Nodira',man:'Ali',dog:'Olapar',nation:'Uzbek'},
  tr:{city:'Istanbul',city2:'Ankara',country:'Turkey',boy:'Emre',girl:'Ayşe',girl2:'Zeynep',man:'Ali',dog:'Karabaş',nation:'Turkish'}
},tr:{
  ru:{city:'Moskova',cityda:'Moskova’da',cityya:'Moskova’ya',citydan:'Moskova’dan',girlin:'Anna’nın',boyin:'Anton’un',city2:'Kazan',country:'Rusya',boy:'Anton',girl:'Anna',girl2:'Mariya',man:'İvan',dog:'Şarik'},
  uz:{city:'Taşkent',cityda:'Taşkent’te',cityya:'Taşkent’e',citydan:'Taşkent’ten',girlin:'Laylo’nun',boyin:'Aziz’in',city2:'Semerkant',country:'Özbekistan',boy:'Aziz',girl:'Laylo',girl2:'Nodira',man:'Ali',dog:'Olapar'},
  en:{city:'Londra',cityda:'Londra’da',cityya:'Londra’ya',citydan:'Londra’dan',girlin:'Emma’nın',boyin:'Tom’un',city2:'Oxford',country:'İngiltere',boy:'Tom',girl:'Emma',girl2:'Kate',man:'Jack',dog:'Rex'}
},ru:{
  uz:{city:'Ташкент',cityin:'Ташкенте',city2:'Самарканд',city2in:'Самарканде',country:'Узбекистан',countryin:'Узбекистане',boy:'Азиз',boyof:'Азиза',girl:'Лайло',girlof:'Лайло',cityof:'Ташкента',city2to:'Самарканд',boyto:'Азизу',girlto:'Лайло',boywith:'Азизом',girlwith:'Лайло',girlacc:'Лайло',girl2:'Нодира',man:'Али',dog:'Олапар'},
  en:{city:'Лондон',cityin:'Лондоне',city2:'Оксфорд',city2in:'Оксфорде',country:'Англия',countryin:'Англии',boy:'Том',boyof:'Тома',girl:'Эмма',girlof:'Эммы',cityof:'Лондона',city2to:'Оксфорд',boyto:'Тому',girlto:'Эмме',boywith:'Томом',girlwith:'Эммой',girlacc:'Эмму',girl2:'Кейт',man:'Джек',dog:'Рекс'},
  tr:{city:'Стамбул',cityin:'Стамбуле',city2:'Анкара',city2in:'Анкаре',country:'Турция',countryin:'Турции',boy:'Эмре',boyof:'Эмре',girl:'Айше',girlof:'Айше',cityof:'Стамбула',city2to:'Анкару',boyto:'Эмре',girlto:'Айше',boywith:'Эмре',girlwith:'Айше',girlacc:'Айше',girl2:'Зейнеп',man:'Али',dog:'Карабаш'}
},uz:{
  ru:{city:'Moskva',city2:'Qozon',country:'Rossiya',boy:'Anton',girl:'Anna',girl2:'Mariya',man:'Ivan',dog:'Sharik'},
  en:{city:'London',city2:'Oksford',country:'Angliya',boy:'Tom',girl:'Emma',girl2:'Keyt',man:'Jek',dog:'Reks'},
  tr:{city:'Istanbul',city2:'Anqara',country:'Turkiya',boy:'Emre',girl:'Ayshe',girl2:'Zeynep',man:'Ali',dog:'Karabash'}
}};
const localize=list=>JSON.parse(JSON.stringify(list).replace(/\{(\w+)\}/g,(m,k)=>LOCAL[target][native]?.[k]||m));
const grammarText={ru:'Грамматика',en:'Grammar',uz:'Grammatika',tr:'Dil Bilgisi'};
const ownGrammar={ru:'Грамматика Debira',en:'Debira Grammar',uz:'Debira grammatikasi',tr:'Debira Dil Bilgisi'};
const grammarOffline={ru:'Не удалось загрузить уроки. Проверьте интернет.',en:'Could not load the lessons. Check your connection.',uz:'Darslarni yuklab bo‘lmadi. Internetni tekshiring.',tr:'Dersler yüklenemedi. İnternetinizi kontrol edin.'};
const examplesText={ru:'Примеры',en:'Examples',uz:'Misollar',tr:'Örnekler'};
const practiceText={ru:'К упражнениям',en:'Practise',uz:'Mashqlarga o‘tish',tr:'Alıştırmalara geç'};
const goOnText={ru:'Продолжить упражнения',en:'Continue practising',uz:'Mashqlarni davom ettirish',tr:'Alıştırmalara devam et'};
const pickText={ru:'Выберите нужное слово',en:'Choose the right word',uz:'Kerakli so‘zni tanlang',tr:'Doğru kelimeyi seçin'};
const buildText={ru:'Соберите предложение',en:'Build the sentence',uz:'Gapni tuzing',tr:'Cümleyi kurun'};
const firstTryText={ru:'Верно с первого раза',en:'Right first time',uz:'Birinchi urinishda to‘g‘ri',tr:'İlk denemede doğru'};
const nextLessonText={ru:'Следующий урок',en:'Next lesson',uz:'Keyingi dars',tr:'Sonraki ders'};
const mistakesText={ru:'Частые ошибки',en:'Common mistakes',uz:'Ko‘p uchraydigan xatolar',tr:'Sık yapılan hatalar'};
const mustText={ru:'Сначала упражнения',en:'Exercises first',uz:'Avval mashqlar',tr:'Önce alıştırmalar'};
const mustWhy={ru:'Упражнения обязательны. Сделайте их, и следующий урок откроется.',en:'The exercises are required. Finish them to open the next lesson.',uz:'Mashqlarni bajarish shart. Ularni tugatsangiz, keyingi dars ochiladi.',tr:'Alıştırmaları yapmak zorunludur. Bitirince sonraki ders açılır.'};
const stayText={ru:'Остаться в уроке',en:'Stay in this lesson',uz:'Shu darsda qolish',tr:'Bu derste kal'};
const ruleText={ru:'Прочитать правило',en:'Read the rule',uz:'Qoidani o‘qish',tr:'Kuralı oku'};
const moreText={ru:'Дальше',en:'Next',uz:'Keyingisi',tr:'Devam'};
const practiceAgain={ru:'Повторить упражнения',en:'Practise again',uz:'Mashqlarni takrorlash',tr:'Alıştırmaları tekrarla'};
const grammarRaw={},grammarBook={};  // {изучаемый:[уроки]}: как в файле и с подстановками для grammarOf[изучаемый]
const grammarOf={};
const bookOpen=new Set();  // развёрнутые части книги
let grammarDone=load('grammar');  // {id урока:[верно с первого раза, всего]}, лучший результат
let grammarPaused=load('grammarPaused');  // {id урока:{q:[номера оставшихся заданий],m:[номера, где была ошибка]}}, прерванные упражнения
// сколько тем в грамматике каждого языка: чтобы экран «Уроки» не загружал сам файл. Менять вместе с ним
const LESSON_COUNT={en:95,ru:80,tr:75,uz:74};
// Раздел «Грамматика»: если есть учебники других авторов, за кнопкой список (наша грамматика первая), иначе сразу уроки
function grammarButton(){
  const keys=bookKeys(),all=keys.reduce((n,k)=>n+BOOKS[k].count,LESSON_COUNT[target]),themes=amount(themesAmount,all);
  const b=lineButton(grammarText[native],'book-open',keys.length?`${amount(sectionsAmount,keys.length+1)} · ${themes}`:themes);
  b.onclick=keys.length?grammarsScreen:grammarScreen;return b;
}
function grammarsScreen(){
  stopAll();app.textContent='';scrollTo(0,0);bookOpen.clear();
  const own=lineButton(ownGrammar[native],'book-open',amount(themesAmount,LESSON_COUNT[target]));
  own.onclick=grammarScreen;app.append(own,...bookKeys().map(bookButton));
  backTo(lessonsScreen,grammarText[native],grammarsScreen);
}
const grammarsBack=()=>bookKeys().length?grammarsScreen:lessonsScreen;
// текст с выделением: _изучаемый язык_, *ключевое слово на изучаемом*, **важное**. Знаки можно вкладывать: _I *live* here_
const bare=s=>s.replace(/[*_]/g,'');
function rich(parent,text){
  text=text.replace(/(^|[\s*_(«“])-(?=\p{L})/gu,'$1-\u2060')  // окончание -lar не рвём после дефиса
    .replace(/(^|[^\p{L}-])([Пп]о-(?=\p{L})|\p{L}{1,4}-(?=\p{L}{1,4}(?![\p{L}-])))/gu,'$1$2\u2060');  // и слова: по-русски, из-за, кто-то
  const on={};
  for(const part of text.split(/(\*\*|\*|_)/)){
    if(part==='**'||part==='*'||part==='_'){on[part]=!on[part];continue}
    if(!part)continue;
    let e=part;
    if(on['*']||on._){e=document.createElement(on['*']?'mark':'em');e.lang=target;e.textContent=part}
    if(on['**']){const b=document.createElement('b');b.append(e);e=b}
    parent.append(e);
  }
  return parent;
}
// Грамматика по учебникам. target: изучаемый язык, без него английский. Ключ книги это имя файла data/<ключ>.json, id её уроков начинаются с id. langs: родные языки, на которых готовы все уроки.
// parts: части книги, на экране они сворачиваются; у урока part это номер части, level это глава внутри части ({родной:название}), no это номер урока в книге, если он не по порядку.
// count: сколько уроков, менять вместе с файлом. Уроки пишет и меняет tools/books.py. Подпись об источнике не убирать: у Alhamami лицензия CC BY 4.0 требует автора, ссылки и слова об изменениях,
// книги Goold Brown 1851 года и Forbes (умер в 1929) и Magnus (умер в 1924) 1916 года в общественном достоянии
const BOOKS={
  syntax:{id:'syn-',langs:'uz ru tr',icon:'graduation-cap',count:75,
    name:{uz:'Alhamami grammatikasi',ru:'Грамматика Alhamami',tr:'Alhamami Dil Bilgisi'},
    chapter:{uz:n=>`${n}-bob. `,ru:n=>`Глава ${n}. `,tr:n=>`${n}. Bölüm. `},
    icons:['puzzle','shapes','key-round','package','scissors','sprout','briefcase','users','book','circle-question-mark','handshake','timer','megaphone','brain','globe'],
    parts:{
      uz:['Sintaksis nima','So‘z turkumlari','Yordamchi so‘zlar','Birikmalar','Bir butun bo‘laklar','Gap daraxti','Shakl va vazifa','Fe’l va ishtirokchilar','Otli birikma','Gap turlari','Gap ichida gap','Zamonsiz va aniqlovchi gaplar','Xabarni joylash','Chuqurroq daraxt','Dunyo tillari va dalil'],
      ru:['Что такое синтаксис','Части речи','Слова-помощники','Группы слов','Цельные куски','Дерево предложения','Форма и работа','Глагол и участники','Группа с существительным','Виды предложений','Предложение в предложении','Без времени и с «который»','Как подать новость','Дерево глубже','Языки мира и доказательства'],
      tr:['Sözdizimi nedir','Sözcük türleri','Yardımcı kelimeler','Kelime öbekleri','Bütün parçalar','Cümle ağacı','Biçim ve görev','Fiil ve katılımcılar','İsim öbeği','Cümle türleri','Cümle içinde cümle','Zamansız ve tanımlayan cümleler','Haberi sunmak','Daha derin ağaç','Dünya dilleri ve kanıt']},
    source:{
      uz:link=>['Manba. Munassir Alhamami, ',link('Foundations of Syntax','https://doi.org/10.5281/zenodo.22863856'),', 2026. Litsenziya ',link('CC BY 4.0','https://creativecommons.org/licenses/by/4.0/'),'. Matn o‘zbekcha qayta hikoya qilindi, qisqartirildi va soddalashtirildi. Misol va mashqlar Debira’niki. Muallif bu darslarni tekshirmagan.'],
      ru:link=>['Источник. Munassir Alhamami, ',link('Foundations of Syntax','https://doi.org/10.5281/zenodo.22863856'),', 2026. Лицензия ',link('CC BY 4.0','https://creativecommons.org/licenses/by/4.0/'),'. Текст пересказан по-русски, сокращён и упрощён. Примеры и упражнения составила Debira. Автор эти уроки не проверял.'],
      tr:link=>['Kaynak. Munassir Alhamami, ',link('Foundations of Syntax','https://doi.org/10.5281/zenodo.22863856'),', 2026. Lisans ',link('CC BY 4.0','https://creativecommons.org/licenses/by/4.0/'),'. Metin Türkçe olarak yeniden anlatıldı, kısaltıldı ve sadeleştirildi. Örnekler ve alıştırmalar Debira’nındır. Yazar bu dersleri incelememiştir.']}},
  brown:{id:'gb-',langs:'uz ru tr',icon:'library',count:114,
    name:{uz:'Goold Brown grammatikasi',ru:'Грамматика Goold Brown',tr:'Goold Brown Dil Bilgisi'},
    icons:['info','spell-check','shapes','puzzle','quote','layers'],
    parts:{
      uz:['Kirish','1-qism. Harf va imlo','2-qism. So‘z turkumlari','3-qism. Gap tuzish','4-qism. Belgi, ohang, she’r','Ilovalar'],
      ru:['Введение','Часть 1. Буквы и правописание','Часть 2. Части речи','Часть 3. Как строят предложение','Часть 4. Знаки, интонация, стихи','Приложения'],
      tr:['Giriş','1. Kısım. Harfler ve yazım','2. Kısım. Sözcük türleri','3. Kısım. Cümle kurmak','4. Kısım. Noktalama, ton, şiir','Ekler']},
    source:{
      uz:link=>['Manba. Goold Brown, ',link('The Grammar of English Grammars','https://archive.org/details/grammarofenglish00browrich'),', 1851. Kitobning mualliflik huquqi muddati tugagan, undan hamma foydalanishi mumkin. Matn o‘zbekcha qayta hikoya qilindi, qisqartirildi, soddalashtirildi va bugungi ingliz tiliga moslandi. Misol va mashqlar Debira’niki.'],
      ru:link=>['Источник. Goold Brown, ',link('The Grammar of English Grammars','https://archive.org/details/grammarofenglish00browrich'),', 1851. Срок авторских прав на книгу истёк, ею может пользоваться каждый. Текст пересказан по-русски, сокращён, упрощён и приведён к современному английскому. Примеры и упражнения составила Debira.'],
      tr:link=>['Kaynak. Goold Brown, ',link('The Grammar of English Grammars','https://archive.org/details/grammarofenglish00browrich'),', 1851. Kitabın telif süresi dolmuştur, onu herkes kullanabilir. Metin Türkçe olarak yeniden anlatıldı, kısaltıldı, sadeleştirildi ve bugünkü İngilizceye uyarlandı. Örnekler ve alıştırmalar Debira’nındır.']}},
  forbes:{id:'fb-',langs:'uz en tr',target:'ru',icon:'library',count:113,
    name:{uz:'Forbes grammatikasi',en:'Forbes Grammar',tr:'Forbes Dil Bilgisi'},
    icons:['spell-check','package','users','shapes','timer','puzzle','key-round','sprout','brain','layers'],
    parts:{
      uz:['1-qism. Harf va tovushlar','2-qism. Ot','3-qism. Olmosh','4-qism. Sifat','5-qism. Son, vaqt, pul','6-qism. Ravish va bog‘lovchi','7-qism. Kelishik va predlog','8-qism. Fe’l shakllari','9-qism. Fe’l va uning egizagi','10-qism. Old qo‘shimcha va boshqalar'],
      en:['Part 1. Letters and sounds','Part 2. Nouns','Part 3. Pronouns','Part 4. Adjectives','Part 5. Numbers, time, money','Part 6. Adverbs and joining words','Part 7. Cases and prepositions','Part 8. Verb forms','Part 9. The verb and its twin','Part 10. Prefixes and extras'],
      tr:['1. Kısım. Harfler ve sesler','2. Kısım. İsim','3. Kısım. Zamir','4. Kısım. Sıfat','5. Kısım. Sayı, zaman, para','6. Kısım. Zarf ve bağlaç','7. Kısım. Hal ve edat','8. Kısım. Fiil biçimleri','9. Kısım. Fiil ve ikizi','10. Kısım. Ön ekler ve diğerleri']},
    source:{
      uz:link=>['Manba. Nevill Forbes, ',link('Russian Grammar','https://archive.org/details/russiangrammar00forbgoog'),', 1916. Kitobning mualliflik huquqi muddati tugagan, undan hamma foydalanishi mumkin. Mavzular tartibi kitobdagidek. Matn o‘zbekcha yangidan yozildi va bugungi rus tiliga moslandi. Misol va mashqlar Debira’niki.'],
      en:link=>['Source. Nevill Forbes, ',link('Russian Grammar','https://archive.org/details/russiangrammar00forbgoog'),', 1916. The copyright has expired and anyone may use the book. The order of topics follows the book. The text is newly written in simple English and matches modern Russian. The examples and exercises are by Debira.'],
      tr:link=>['Kaynak. Nevill Forbes, ',link('Russian Grammar','https://archive.org/details/russiangrammar00forbgoog'),', 1916. Kitabın telif süresi dolmuştur, onu herkes kullanabilir. Konuların sırası kitaptaki gibidir. Metin Türkçe olarak yeniden yazıldı ve bugünkü Rusçaya uyarlandı. Örnekler ve alıştırmalar Debira’nındır.']}},
  magnus:{id:'mg-',langs:'uz en tr',target:'ru',icon:'landmark',count:238,
    name:{uz:'Magnus grammatikasi',en:'Magnus Grammar',tr:'Magnus Dil Bilgisi'},
    icons:['spell-check','package','puzzle','sprout'],
    parts:{uz:['1-qism. Harf va tovushlar','2-qism. So‘z va uning shakllari','3-qism. Gap tuzamiz','4-qism. So‘z yasaymiz'],en:['Part 1. Letters and sounds','Part 2. Words and their forms','Part 3. Building sentences','Part 4. Making words'],tr:['1. Kısım. Harfler ve sesler','2. Kısım. Kelimeler ve biçimleri','3. Kısım. Cümle kuruyoruz','4. Kısım. Kelime yapıyoruz']},
    source:{
      uz:link=>['Manba. Leonard A. Magnus, ',link('A Concise Grammar of the Russian Language','https://archive.org/details/concisegrammarof00magnrich'),', 1916. Kitobning mualliflik huquqi muddati tugagan, undan hamma foydalanishi mumkin. Mavzular tartibi kitobdagidek. Matn o‘zbekcha yangidan yozildi va bugungi rus tiliga moslandi. Misol va mashqlar Debira’niki.'],
      en:link=>['Source. Leonard A. Magnus, ',link('A Concise Grammar of the Russian Language','https://archive.org/details/concisegrammarof00magnrich'),', 1916. The copyright has expired and anyone may use the book. The order of topics follows the book. The text is newly written in simple English and matches modern Russian. The examples and exercises are by Debira.'],
      tr:link=>['Kaynak. Leonard A. Magnus, ',link('A Concise Grammar of the Russian Language','https://archive.org/details/concisegrammarof00magnrich'),', 1916. Kitabın telif süresi dolmuştur, onu herkes kullanabilir. Konuların sırası kitaptaki gibidir. Metin Türkçe olarak yeniden yazıldı ve bugünkü Rusçaya uyarlandı. Örnekler ve alıştırmalar Debira’nındır.']}}
};
const chaptersAmount={ru:'Глав',en:'Chapters',uz:'Boblar',tr:'Bölüm'},lessonsAmount={ru:'Уроков',en:'Lessons',uz:'Darslar',tr:'Ders'};
const partLine=(chapters,lessons)=>(chapters?amount(chaptersAmount,chapters)+' · ':'')+amount(lessonsAmount,lessons);
const bookTarget=k=>BOOKS[k].target||'en';
const bookKeys=()=>Object.keys(BOOKS).filter(k=>bookTarget(k)===target&&BOOKS[k].langs.split(' ').includes(native));
function bookButton(key){
  const {name,icon,count}=BOOKS[key],b=lineButton(name[native],icon,amount(themesAmount,count));
  b.onclick=()=>sourceScreen(key);return b;
}
// у уроков из книг название главы и варианты ответов бывают свои для каждого родного языка: оставляем нужный
const ownWords=list=>list.map(x=>({...x,level:x.level?.[native]||x.level,tasks:x.tasks.map(t=>t.o?.[native]?{...t,o:t.o[native]}:t)}));
const bookOf=x=>Object.keys(BOOKS).find(k=>x.id.startsWith(BOOKS[k].id));
const listOf=x=>grammarBook[bookOf(x)||target];
const listScreen=x=>{const key=bookOf(x);return key?()=>sourceScreen(key):grammarScreen};
const grammarScreen=()=>bookScreen(target,`grammar/${target}.json`,(bookKeys().length?ownGrammar:grammarText)[native],grammarScreen);
async function sourceScreen(key){
  const {name,source}=BOOKS[key];
  if(!await bookScreen(key,key+'.json',name[native],()=>sourceScreen(key)))return;
  el('p','','source').append(...source[native]((text,url)=>{const a=document.createElement('a');a.textContent=text;a.href=url;a.target='_blank';a.rel='noopener';return a}));
}
// список уроков книги; true, если он показан
async function bookScreen(book,file,name,self){
  stopAll();app.textContent='';scrollTo(0,0);
  backTo(grammarsBack(),name,self);const mine=here;
  if(!grammarRaw[book]){
    let list;try{list=await get(file)}catch(e){}
    if(mine!==here)return;  // пока грузилось, ушли на другой экран
    if(!list){
      withIcon(el('p',grammarOffline[native]),'triangle-alert');
      withIcon(el('button',retryText[native],'start'),'rotate-ccw').onclick=self;
      return;
    }
    grammarRaw[book]=list;
  }
  if(grammarOf[book]!==native){grammarBook[book]=ownWords(localize(grammarRaw[book]));grammarOf[book]=native}
  const {parts:names,icons,chapter}=BOOKS[book]||{},parts=names?.[native],groups=parts?.map(()=>[]);let level;
  grammarBook[book].forEach((x,i)=>{
    if(x.level!==level){  // глава внутри части; если часть и есть глава, level у урока нет
      const h=document.createElement(parts?'h3':'h2');h.textContent=level=x.level;h.className='level';if(parts)groups[x.part].push(h);else app.append(h)}
    const b=document.createElement('button'),text=document.createElement('span'),sample=document.createElement('small'),n=document.createElement('b'),done=grammarDone[x.id];
    n.textContent=x.no||i+1;rich(text,x.title[native]);wholeWord(text,bare(x.title[native]),done?207:128);sample.textContent=x.sample;sample.lang=target;text.append(sample);b.append(n,text);
    if(done){const m=document.createElement('i');m.textContent=`${done[0]}/${done[1]}`;b.append(m,icon('check'))}
    b.className='named lesson';b.onclick=()=>lessonScreen(x);
    if(parts)groups[x.part].push(b);else app.append(b);
  });
  const box=parts&&el('div','','phrases');  // вид как у групп тем в разговорнике
  parts?.forEach((name,i)=>box.append(foldGroup(bookOpen,i,(chapter?.[native](i+1)||'')+name,icons[i],partLine(groups[i].filter(e=>e.matches('.level')).length,groups[i].filter(e=>e.matches('.lesson')).length),groups[i])));
  return true;
}
// дерево предложения из скобок: [S [NP Ali] [VP sleeps]]
function treeOf(text){
  const parts=text.match(/[[\]]|[^[\]]+/g);let i=0;
  const node=()=>{
    i++;const [name,...words]=parts[i++].trim().split(' '),box=document.createElement('div'),label=document.createElement('b'),kids=document.createElement('div');
    label.textContent=name;box.append(label);kids.className='kids';
    if(words.length){const leaf=document.createElement('span');leaf.lang=target;leaf.textContent=words.join(' ');box.append(leaf)}
    while(parts[i]!==']')if(parts[i]==='[')kids.append(node());else i++;
    i++;if(kids.firstChild)box.append(kids);return box;
  };
  return node();
}
const lessonText={ru:n=>`Урок ${n}`,en:n=>`Lesson ${n}`,uz:n=>`${n}-dars`,tr:n=>`Ders ${n}`};
const lessonName=x=>lessonText[native](x.no||listOf(x).findIndex(y=>y.id===x.id)+1);
function lessonScreen(x){
  if(x.part!==undefined)bookOpen.add(x.part);  // «Назад» ведёт к открытой части, в которой этот урок
  stopAll();app.textContent='';scrollTo(0,0);
  wholeWord(rich(el('h1','','title'),x.title[native]),bare(x.title[native]),TEST?81:35,700,'min(30px,calc(var(--W)*.082))');
  if(TEST){const b=reportButton([x.sample,bare(x.title[native]),x.id],'урок');app.append(b)}
  for(const part of x.rule[native]){
    if(typeof part==='string'){rich(el('p','','rule'),part);continue}
    if(part.head){rich(el('h2','','level'),part.head);continue}
    if(part.mistakes){
      el('h2',mistakesText[native],'level');const list=el('ul','','rows mistakes');
      for(const [no,yes,why] of part.mistakes){
        const li=document.createElement('li'),d=document.createElement('div'),s=document.createElement('s'),good=document.createElement('p'),own=document.createElement('small');
        s.textContent=no;s.lang=good.lang=target;rich(good,yes);rich(own,why);d.append(s,good,own);li.append(d);list.append(li);
      }
      continue;
    }
    if(part.tree){
      const box=el('div','','tree');box.append(treeOf(part.tree));
      for(let s=.95;box.scrollWidth>box.clientWidth&&s>.5;s-=.05)box.style.fontSize=s+'em';
      continue;
    }
    const t=el('table','','forms');
    for(const row of part.table){
      const tr=t.insertRow();
      for(const cell of row)rich(tr.insertCell(),cell);
      tr.cells[0].lang=target;
    }
    for(let s=.95;t.scrollWidth>t.parentNode.clientWidth-32&&s>.6;s-=.05)t.style.fontSize=s+'em';  // длинные слова не рвём, а пишем мельче
  }
  el('h2',examplesText[native],'level');
  const list=el('ul','','rows');
  for(const e of x.examples){
    const li=document.createElement('li'),d=document.createElement('div'),own=document.createElement('small');
    d.lang=target;rich(d,e[target]);own.lang=native;own.textContent=e[native];d.append(own);li.append(d);list.append(li);
  }
  withIcon(el('button',(grammarPaused[x.id]?goOnText:practiceText)[native],'start'),'play').onclick=()=>practice(x);
  nextLesson(x);
  backTo(listScreen(x),lessonName(x),()=>lessonScreen(x));
}
// Кнопка с названием следующего урока. Упражнения обязательны: пока их не сделали, вместо перехода предупреждение
function nextLesson(x){
  const list=listOf(x),after=list[list.indexOf(x)+1];
  if(!after)return;
  const b=el('button','','named after'),text=document.createElement('span'),small=document.createElement('small');
  small.textContent=nextLessonText[native];text.append(small);rich(text,after.title[native]);b.append(text,icon('arrow-right'));
  b.onclick=()=>grammarDone[x.id]?lessonScreen(after):needPractice(x);
}
function needPractice(x){
  const d=document.createElement('dialog'),box=document.createElement('div'),h=document.createElement('h2'),p=document.createElement('p');
  const button=(text,cls,iconName,click)=>{const b=document.createElement('button');b.className=cls;b.textContent=text;if(iconName)withIcon(b,iconName);b.onclick=()=>{d.close();click?.()};box.append(b);return b};
  d.className='must';h.textContent=mustText[native];withIcon(h,'triangle-alert');p.textContent=mustWhy[native];box.append(h,p);d.append(box);d.ariaLabel=mustText[native];
  button((grammarPaused[x.id]?goOnText:practiceText)[native],'start','play',()=>practice(x)).autofocus=true;
  button(stayText[native],'','');
  d.onclick=e=>{if(e.target===d)d.close()};
  d.onclose=()=>d.remove();
  document.body.append(d);d.showModal();
}
const sentence=(t,words=t.build.join(' '))=>{const s=words+t.end;return s[0].toLocaleUpperCase(target)+s.slice(1)};
// Упражнения: ошибочные задания возвращаются в конце, пока ответ не будет верным
function practice(x){
  const total=x.tasks.length,old=grammarPaused[x.id],fits=old&&[...old.q,...old.m].every(i=>x.tasks[i]);
  const queue=fits?old.q.map(i=>x.tasks[i]):mix(x.tasks.filter(t=>t.q)).concat(mix(x.tasks.filter(t=>t.build)));
  const missed=new Set(fits?old.m.map(i=>x.tasks[i]):[]),number=t=>x.tasks.indexOf(t);
  let left=queue.length;
  backTo(()=>lessonScreen(x),lessonName(x));
  function next(){
    stopAll();app.textContent='';scrollTo(0,0);
    if(!queue.length){lessonResult(x,total-missed.size,total);return}
    const t=queue[0],bar=el('progress','');bar.max=total;bar.value=total-left;bar.ariaLabel=`${total-left}/${total}`;
    const board=el('div','','spell task'),head=document.createElement('p'),card=document.createElement('div'),own=document.createElement('p'),line=document.createElement('p'),keys=document.createElement('div');
    head.className='hint';rich(head,(t.ask||(t.q?pickText:buildText))[native]);
    card.className='claim';own.textContent=t.tr[native];own.lang=native;line.className='line';line.lang=target;card.append(line,own);
    board.append(head,card,keys);
    if(TEST)board.append(reportButton([t.q||sentence(t),t.tr[native],`${x.id}-${number(t)+1}`],'упражнение'));
    const finish=ok=>{
      card.classList.add(ok?'good':'bad');
      queue.shift();
      if(ok)left--;else{missed.add(t);queue.push(t)}
      grammarPaused[x.id]={q:queue.map(number),m:[...missed].map(number)};store('grammarPaused',grammarPaused);
      if(ok){later(next,1100);return}
      const why=document.createElement('p');why.className='why';rich(why,t.why[native]);card.append(why);
      keys.textContent='';keys.className='choices one';
      const go=document.createElement('button');go.className='start';go.textContent=moreText[native];go.onclick=next;keys.append(withIcon(go,'play'));go.focus({preventScroll:true});
    };
    if(t.q)pickTask(t,line,keys,finish);else buildTask(t,line,keys,finish);
  }
  next();
}
function pickTask(t,line,keys,finish){
  const [a,b='']=t.q.split('___'),gap=document.createElement('span');gap.className='gap';
  const tail=b.match(/^\S*/)[0],hold=document.createElement('span');hold.style.whiteSpace='nowrap';hold.append(gap,tail);line.append(a);if(t.q.includes('___'))line.append(hold,b.slice(tail.length));  // точка не уходит на новую строку
  keys.className='choices task-choices';
  for(const w of mix([...t.o])){
    const k=document.createElement('button');k.textContent=w;if(!t.ask)k.lang=target;keys.append(k);
    k.onclick=()=>{
      for(const e of keys.children)e.disabled=true;
      const ok=w===t.o[0];k.className=ok?'ok':'no';
      gap.textContent=t.o[0];gap.classList.add('ok');finish(ok);
    };
  }
  const torn=k=>[...k.textContent.matchAll(/\S+/g)].some(m=>{const r=document.createRange();r.setStart(k.firstChild,m.index);r.setEnd(k.firstChild,m.index+m[0].length);return r.getClientRects().length>1});
  if([...keys.children].some(k=>k.scrollWidth>k.clientWidth||torn(k)))keys.classList.add('stacked');  // длинное слово не рвём, варианты столбиком
}
// слова переставляются нажатием: снизу в строку и обратно; когда стоят все, ответ проверяется
function buildTask(t,line,keys,finish){
  let put=[];keys.className='bricks';line.classList.add('built');
  const words=t.build.map((w,i)=>({w,i}));
  do mix(words);while(words.length>2&&words.every((x,i)=>x.i===i));  // не показываем сразу готовый ответ
  const brick=(x,click)=>{const b=document.createElement('button');b.textContent=x.w;b.lang=target;b.onclick=click;return b};
  const draw=()=>{
    line.textContent='';keys.textContent='';
    for(const x of put)line.append(brick(x,()=>{put=put.filter(y=>y!==x);draw()}));
    for(const x of words){const b=brick(x,()=>{put.push(x);draw()});if(put.includes(x))b.className='used';keys.append(b)}
    if(put.length<words.length)return;
    const said=put.map(x=>x.w).join(' '),other=t.alt?.includes(said),ok=other||said===t.build.join(' ');  // другой верный порядок слов тоже засчитываем
    line.textContent='';line.classList.remove('built');
    if(!ok){const s=document.createElement('s');s.textContent=said+t.end;line.append(s,document.createElement('br'))}
    const r=document.createElement('span');r.className='right';r.textContent=sentence(t,other?said:undefined);line.append(r);
    for(const b of keys.children)b.disabled=true;
    finish(ok);
  };
  draw();
}
function lessonResult(x,good,total){
  delete grammarPaused[x.id];store('grammarPaused',grammarPaused);
  const old=grammarDone[x.id];
  if(!old||good/total>=old[0]/old[1]){grammarDone[x.id]=[good,total];store('grammar',grammarDone)}
  withIcon(el('div','','win'),good===total?'trophy':'check');
  rich(el('p','','result'),x.title[native]);
  el('p',`${firstTryText[native]} ${good} / ${total}`,'result');
  nextLesson(x);
  withIcon(el('button',practiceAgain[native]),'rotate-ccw').onclick=()=>practice(x);
  withIcon(el('button',ruleText[native]),'book-open').onclick=()=>lessonScreen(x);
  backTo(listScreen(x),lessonName(x));
}
