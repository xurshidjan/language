// Разговорник: темы, звук, избранное, поиск, отдельно китайский с пиньинем, вид на всех парах языков. В обычной версии «Уроков» нет.
const {chromium}=require('playwright');const o=process.argv[2];(async()=>{const b=await chromium.launch();let bad=0;
const say=(name,r)=>{console.log(name,r.length?r.slice(0,12).join('\n   ')+` (всего ${r.length})`:'всё верно');if(r.length)bad=1};
const open=async(w,h,u='test/',lang={})=>{const p=await b.newPage({viewport:{width:w,height:h}});p.setDefaultTimeout(8000);p.asked=[];p.on('pageerror',e=>{bad=1;console.log('ERR',e.message)});p.on('request',r=>p.asked.push(r.url()));
await p.route('**telegram.org/**',r=>r.abort());await p.route('**firebasedatabase**',r=>r.abort());
await p.addInitScript(([d,s])=>{for(const k in s)localStorage[d+k]=s[k];
 // голоса телефона: список меняем в проверке; spoken помнит, что прозвучало
 window.voices=[];window.spoken=[];window.SpeechSynthesisUtterance=class{constructor(t){this.text=t}};
 Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>voices,cancel(){},speak(u){spoken.push(u.lang+' '+u.text)}}})},[u?'test.':'',lang]);
await p.goto('http://127.0.0.1:8124/language/'+u);await p.waitForSelector('footer');
await p.evaluate(()=>{window.fails=[];window.is=(ok,text)=>{if(!ok)fails.push(text)};window.wait=ms=>new Promise(r=>setTimeout(r,ms));
 window.till=async(f,text)=>{for(let t=performance.now();performance.now()-t<4000;){if(f())return true;await wait(5)}fails.push('не дождались: '+text);return false}});return p};

// 1. путь ученика: русский учит английский
const flow=async()=>{const p=await open(360,740),r=[],is=(ok,t)=>{if(!ok)r.push(t)};
 is(!p.asked.some(x=>/phrases.*json/.test(x)),'фразы загружены до «Уроков»');
 const words=async t=>(await p.textContent(`main button:has-text("${t}")`)).replace(/\s+/g,' ').trim();
 is(await words('Уроки')==='УрокиРазделов: 2','на главном «'+await words('Уроки')+'»');await p.click('button:has-text("Уроки")');is(await p.locator('main button').count()===2,'в «Уроках» не две кнопки');
 const button=await words('Разговорник'),lessons=await words('Грамматика');
 await p.click('button:has-text("Разговорник")');await p.waitForSelector('.find');await p.screenshot({path:o+'/P0.png'});
 const have=await p.evaluate(()=>[document.querySelectorAll('.phrases section .named:not(.fold)').length,allPhrases().length,document.querySelectorAll('.phrases .fold').length,[...document.querySelectorAll('.icon')].filter(i=>!i.children.length).length]);
 is(button===`РазговорникТем: ${have[0]} · Фраз: ${have[1]}`,`на кнопке «${button}», а в разговорнике ${have}`);is(lessons==='ГрамматикаРазделов: 3 · Тем: '+await p.evaluate(async()=>(await Promise.all(['grammar/en.json','syntax.json','brown.json'].map(get))).flat().length),'на кнопке «'+lessons+'»');is(have[2]===9&&!have[3],'групп и пустых значков '+have);is(!p.asked.some(x=>/phrases-zh/.test(x)),'китайский загружен, хотя учат английский');
 // группы свёрнуты; нажатие разворачивает и сворачивает, после «Назад» из темы группа открыта, а после выхода в «Уроки» снова свёрнута
 const seen=()=>p.locator('.phrases section .named:not(.fold):visible').count(),group=p.locator('.fold:has-text("Здоровье")'),inside=async()=>{await p.waitForTimeout(700);return p.evaluate(()=>{const g=[...document.querySelectorAll('.phrases section')].find(s=>!s.lastChild.hidden),a=g.getBoundingClientRect(),top=bar.getBoundingClientRect().bottom;return a.top>=top-1&&(a.bottom<=innerHeight||a.top<top+20)})};
 is(!await seen()&&await p.locator('.phrases .named:visible').count()===10,'темы не свёрнуты');await group.click();is(await seen()===11&&await group.getAttribute('aria-expanded')==='true','группа не развернулась');is(await inside(),'темы открылись за краем экрана');
 await group.click();is(!await seen()&&await group.getAttribute('aria-expanded')==='false','группа не свернулась');await group.click();await p.click('.fold:has-text("Дом") >> nth=0');is(await seen()===17,'вторая группа не развернулась');await p.waitForTimeout(700);
 await p.click('button:has-text("Аптека")');await p.screenshot({path:o+'/P1.png'});await p.click('.rows div >> nth=0');is(!await p.locator('dialog').count(),'окно по нажатию на фразу');
 await p.click('.rows .star >> nth=1');await p.click('.rows .report >> nth=1');is((await p.evaluate(()=>reportsText())).includes('pharmacy-02'),'флажок не записался');
 // запись есть: играет она; записи нет: сообщение
 const file=p.waitForResponse(/audio\/phrases\/en\/pharmacy-01\.mp3/);await p.click('.rows button[title="Послушать"] >> nth=0');is((await file).ok(),'записи нет');await p.waitForTimeout(400);is(!await p.locator('.notice').count(),'сообщение при готовой записи');
 await p.route('**/audio/**',r=>r.abort());await p.click('.rows button[title="Послушать"] >> nth=1');await p.waitForSelector('.notice');is((await p.textContent('.notice')).includes('позже'),'нет сообщения про озвучку');
 await p.click('#back');is(await p.evaluate(()=>scrollY)>100,'прокрутка не вернулась');is(await seen()===17,'после «Назад» группы свернулись');await p.click('button:has-text("Избранное")');is(await p.locator('.rows li').count()===1,'избранное');await p.waitForTimeout(320);await p.click('#back');
 for(const [q,least] of[['стоит',20],['how much',30],['билет',10],['ъъъ',0]]){await p.fill('.find',q);const n=await p.locator('.rows li').count();is(least?n>=least:!n,`поиск «${q}»: ${n}`)}
 // поиск находит и темы: на родном и на изучаемом языке, сверху; из темы «Назад» ведёт к тому же поиску
 const names=async q=>{await p.fill('.find',q);return p.evaluate(()=>[...document.querySelectorAll('.phrases .named')].filter(b=>b.offsetParent).map(b=>(b.matches('.fold')?'группа ':'')+b.children[1].firstChild.data))};
 for(const [q,want] of[['апт','Аптека'],['АПТЕКА','Аптека'],['pharm','Аптека'],['еда','группа Еда'],['время и','Время и даты'],['ъъъ','']]){const got=(await names(q)).join('|');is(got===want,`темы по «${q}»: ${got}`)}
 is((await names('и')).length<9&&(await names('and')).length===0,'темы по союзу «и»: '+await names('и'));is((await names('')).length===27,'без поиска '+(await names('')).length);
 await names('апт');await p.click('.phrases .named');is(await p.locator('#back').innerText()==='Аптека','тема из поиска');await p.waitForTimeout(320);await p.click('#back');is(await p.inputValue('.find')==='апт'&&await p.locator('.phrases .named').count()===1,'после «Назад» поиск пропал');
 await p.fill('.find','');is(await seen()===17,'после поиска группы свернулись');await p.waitForTimeout(320);await p.click('#back');await p.click('main button:has-text("Разговорник")');is(!await seen(),'разговорник открылся с развёрнутыми группами');
 // голос телефона читает фразу без окончания в скобках
 r.push(...await p.evaluate(async()=>{voices=[{lang:'ru-RU'},{lang:'en-US'}];native='en';target='ru';await phrasesScreen();const x=allPhrases().filter(x=>/\(/.test(x.ru));is(x.length>30,'фраз со скобками '+x.length);
  for(const y of x)is(!/[()]|  | [.,?!]/.test(readable(y.ru))&&readable(y.ru).length>5,'вслух: '+readable(y.ru));sayPhrase(x.find(x=>x.id==='feel-03'));await till(()=>spoken.length,'голос');is(spoken[0]==='ru-RU Я устал.','прозвучало '+spoken);return fails}));
 say('русский учит английский:',r)};

// 2. китайский: счёт, экраны, строки, поиск, избранное, звук
const chinese=async n=>{const p=await open(360,740,'test/',{native:n,target:'zh'});await p.route('**/audio/**',r=>r.abort());const r=await p.evaluate(async n=>{const $=(s,e=app)=>[...e.querySelectorAll(s)];await till(()=>native===n&&target==='zh'&&!here.back,'главный экран');
 const text=e=>e.textContent.replace(/\s+/g,' ').trim(),first=text($('button').find(x=>x.textContent.startsWith(lessonsText[n])));is(first===`${lessonsText[n]}${sectionsAmount[n]}: 1`,`на главном «${first}»`);lessonsScreen();const button=text($('button')[0]);is($('button').length===1&&$('.tones tr').length===5&&app.innerText.includes(grammarLater[n]),'экран «Уроки»: '+app.innerText);
 $('button')[0].click();await till(()=>app.querySelector('.find'),'разговорник');const all=allPhrases(),themes=phraseBook.flatMap(g=>g.themes);
 is(button.includes(`${themesAmount[n]}: ${themes.length} · ${phraseAmount[n]}: ${all.length}`),`на кнопке «${button}», а в разговорнике ${themes.length} и ${all.length}`);
 is($('.phrases section .named:not(.fold)').length===themes.length&&$('.fold').length===10&&$('.phrases section>div').every(e=>e.hidden)&&phraseBook[1].id==='china','темы и группы');is(all.length>1600&&new Set(all.map(x=>x.id)).size===all.length,'фраз '+all.length);
 // каждая строка: иероглифы, пиньинь, звучание, перевод
 const list=phraseRows(all),rows=$('li',list);is(rows.length===all.length,'строк '+rows.length);
 rows.forEach((li,i)=>{const x=all[i],d=li.firstChild,k=[...d.childNodes].map(e=>e.textContent),lang=[...d.children].map(e=>e.lang).join();
  is(k.length===4&&k[0]===x.zh&&/^[\u4e00-\u9fff]/.test(k[0])&&k[1]===x.py&&k[2]===reading(x.py,n)&&k[3]===x[n]&&d.lang==='zh-Hans'&&lang===`zh-Latn,${n},${n}`,`строка ${x.id}: ${k.join(' | ')} ${lang}`);
  is(!/undefined|null/.test(li.textContent)&&li.lastChild.children.length===3,`строка ${x.id}: ${li.textContent}`)});
 // местность ученика
 const own={ru:['莫斯科','安东'],uz:['塔什干','阿齐兹'],tr:['伊斯坦布尔','埃姆雷'],en:['伦敦','汤姆']};['meet-07','meet-02'].forEach((id,i)=>{const x=all.find(x=>x.id===id);is(x.zh.includes(own[n][i]),`${id}: ${x.zh}`)});
 // поиск: иероглифы, пиньинь слитно, отдельно, со знаками, перевод
 const input=app.querySelector('.find'),find=q=>{input.value=q;input.oninput();return $('.rows li').map(li=>li.firstChild.firstChild.data)},hello=all.find(x=>x.id==='greet-02');
 for(const q of['你好','nihao','ni hao','nǐ hǎo','NIHAO',hello[n].replace('!','')])is(find(q).includes('你好！'),`поиск «${q}»`);is(find('xièxie').length>5&&find('duoshao qian').length>5,'поиск «xièxie», «duoshao qian»');is(!find('ihao').includes('你好！')&&!find('ъъъ').length&&app.innerText.includes(nothingText[n]),'поиск лишнего');find('');
 // избранное общее для всех языков; фраза только для китайского в другом языке не показывается
 phraseList('x',()=>all);const star=id=>$('.rows li')[all.findIndex(x=>x.id===id)].querySelector('.star').click();star('greet-02');star('hanzi-01');await phrasesScreen();is(favourites().length===2,'избранное');
 target=n==='en'?'ru':'en';await phrasesScreen();is(favourites().length===1&&!phraseBook.some(g=>g.id==='china'),'группа «Китай» видна при другом языке');target='zh';await phrasesScreen();is(favourites().length===2,'избранное после смены языка');
 // флажок: в отчёте есть пиньинь
 phraseList('x',()=>[hello]);app.querySelector('.report').click();is(reportsText().includes('Nǐ hǎo!')&&reportsText().includes('greet-02'),'отчёт '+reportsText());
 // звук: голос телефона, только китайский и не кантонский; иначе сообщение
 const press=async()=>{document.querySelector('.notice')?.remove();spoken=[];app.querySelector('.tool').click();await till(()=>spoken.length||document.querySelector('.notice'),'звук');return spoken[0]||'нет'};
 for(const v of[[],[{lang:'ru-RU'}],[{lang:'zh-HK'}]]){voices=v;is(await press()==='нет','голос '+JSON.stringify(v)+' '+spoken)}voices=[{lang:'zh-CN'}];is(await press()==='zh-CN 你好！','прозвучало '+spoken);
 phraseList('x',()=>[all.find(x=>x.id==='meet-07')]);await press();
 // без транскрипции остаются иероглифы и перевод
 settings.ipa=false;lessonsScreen();is(!$('.tones').length,'таблица тонов без транскрипции');phraseList('x',()=>all.slice(0,30));is(!$('.py').length&&$('.rows li').every(li=>li.firstChild.childNodes.length===2),'пиньинь не спрятался');return fails},n);
 const file=n==='uz'?'meet-07.mp3':`meet-07-${n}.mp3`;if(!p.asked.some(x=>x.endsWith('audio/phrases/zh/'+file)))r.push('не запрошена запись '+file);if(p.asked.filter(x=>/phrases(-zh)?\.json/.test(x)).length!==2)r.push('файлы фраз загружены не по одному разу');
 say('китайский, родной '+n+':',r)};
// нет интернета: сообщение и повтор
const offline=async()=>{const p=await open(360,740,'test/',{native:'ru',target:'zh'}),r=[];await p.route('**/phrases-zh.json',r=>r.abort());await p.waitForFunction(()=>target==='zh');await p.evaluate(()=>phrasesScreen());if(!(await p.textContent('main')).includes('Проверьте интернет'))r.push('нет сообщения');
 await p.unroute('**/phrases-zh.json');await p.click('main .start');await p.waitForSelector('.find').catch(()=>r.push('повтор не сработал'));say('без интернета:',r)};

// 3. вид: все фразы на всех парах языков, слова не рвутся посередине, значки у фразы рядом, заголовки тем не под значками звука и темы
const fit=async([w,h,z])=>{const p=await open(w,h),r=await p.evaluate(async z=>{settings.scale=z;applyTheme();await loadChinese();await document.fonts.load('1em Pinyin');const D=document.documentElement,T=['sound','theme'].map(i=>document.getElementById(i)),wide=k=>is(D.scrollWidth<=D.clientWidth,'шире экрана '+k);
 const css=document.createElement('style');css.textContent='.whole div,.whole small{overflow-wrap:normal!important}';document.head.append(css);
 for(const n in langs)for(const t in studied)if(n!==t){native=n;target=t;phraseOpen.clear();await phrasesScreen();wide('группы '+n+t);for(const g of phraseBook)phraseOpen.add(g.id);await phrasesScreen();wide('темы '+n+t);for(const b of app.querySelectorAll('.phrases .named>span'))if(b.scrollWidth>b.clientWidth+1)is(0,'не помещается '+b.textContent);lessonsScreen();wide('уроки '+n+t);phraseList('x',allPhrases);wide(n+t);
  const list=app.querySelector('.rows'),L=[...list.children];list.classList.add('whole');for(const li of L){const [d,s]=li.children;if(d.scrollWidth>d.clientWidth+1&&s.offsetTop<d.offsetTop+d.offsetHeight-1)is(0,`слово разорвано, хотя значки можно перенести ${n}${t}: ${d.textContent.slice(0,60)}`)}list.classList.remove('whole');
  for(const li of L){const [d,s]=li.children,a=d.getBoundingClientRect(),q=s.getBoundingClientRect(),c=li.getBoundingClientRect();if(q.right>c.right+1||s.scrollHeight>50*z/100||q.left<a.right-1&&q.top<a.bottom-1)is(0,`значки у фразы ${n}${t}: ${d.textContent.slice(0,40)}`)}
  if(t==='en'||t==='zh'||n==='en'&&t==='ru')for(const th of phraseBook.flatMap(g=>g.themes)){phraseList(th.name[n],()=>[]);wide('заголовок '+th.name[n]);const g=document.createRange();g.selectNodeContents(document.querySelector('#back span'));
   for(const a of g.getClientRects())for(const e of T){const q=e.getBoundingClientRect();if(Math.min(a.right,q.right)-Math.max(a.left,q.left)>1&&Math.min(a.bottom,q.bottom)-Math.max(a.top,q.top)>1)is(0,'под значком '+th.name[n])}}}
 return fails},z);say(`вид ${w}×${h} ${z}%:`,r)};
const plain=async()=>{const p=await open(360,740,'',{native:'ru',target:'zh'}),r=[];if(await p.locator('button:has-text("Уроки")').count())r.push('в обычной версии есть «Уроки»');if(p.asked.some(x=>/phrases.*json/.test(x)))r.push('загружены фразы');say('обычная версия:',r)};
await Promise.all([flow(),plain(),offline()]);await Promise.all(['ru','uz','tr','en'].map(chinese));await Promise.all([[360,740,100],[320,568,140]].map(fit));
await b.close();process.exit(bad)})().catch(e=>{console.log('ERR',e.message);process.exit(1)})
