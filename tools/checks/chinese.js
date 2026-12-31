// Китайский: выбор языка, карточки, игры, звук, вид экранов. Разговорник проверяет phrases.js.
// Слова есть и в обычной версии, и в тесте, поэтому части поделены между ними: первое слово в скобках '' или 'test/'.
// Слов много, поэтому каждый родной язык проходит карточки своей двенадцатой части наборов, а вид проверяется на самых длинных словах.
// Все слова подряд: WORDS=all. Долго, поэтому по частям, при запущенном сайте: WORDS=all PARTS="cards('','ru',0),view('',320,568,100,'ru')" node tools/checks/chinese.js
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let bad=0;
const say=(name,r)=>{console.log(name,r.length?r.slice(0,12).join('\n   ')+` (всего ${r.length})`:'всё верно');if(r.length)bad=1};
const open=async(u,w=360,h=740,saved={},load=true)=>{const p=await b.newPage({viewport:{width:w,height:h}});p.asked=[];p.on('pageerror',e=>{bad=1;console.log('ERR',e.message)});p.on('request',r=>p.asked.push(decodeURIComponent(r.url())));
await p.route('**telegram.org/**',r=>r.abort());await p.route('**firebasedatabase**',r=>r.abort());
await p.addInitScript(([d,s])=>{if(!sessionStorage.once){sessionStorage.once=1;for(const k in s)localStorage[d+k]=s[k]}
 // голоса телефона: список меняем в проверке; spoken помнит, что прозвучало
 window.voices=[];window.spoken=[];window.SpeechSynthesisUtterance=class{constructor(t){this.text=t}};
 Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>voices,cancel(){},speak(u){spoken.push(u.lang+' '+u.text);u.onend&&setTimeout(()=>u.onend(),5)}}})},[u?'test.':'',saved]);
await p.goto('http://127.0.0.1:8124/language/'+u);await p.waitForSelector('footer');
await p.evaluate(()=>{const real=setTimeout;window.wait=ms=>new Promise(r=>real(r,ms));window.fails=[];window.is=(ok,text)=>{if(!ok)fails.push(text)};
 window.till=async(f,text)=>{for(let t=performance.now();performance.now()-t<4000;){if(f())return true;await wait(5)}fails.push('не дождались: '+text);return false};
 // примеры всех китайских слов: {id: {zh, py, ru…}}
 {const now=performance.now.bind(performance);window.skip=0;performance.now=()=>now()+skip}  // «Продолжить» не принимает нажатие сразу после ответа
 window.examples=async()=>{const r={};await Promise.all(Object.keys(chinese).map(async id=>r[id]=(await explain(id)).ex));return r};
 // изучена часть слов: каждое 75-е, начиная с k, и три для повтора ошибок; одинаковых китайских слов среди них нет
 window.know=(k=0)=>{const l=wordStats[target]={},met=new Set();[...allPairs().values()].sort((a,b)=>['10','57','76'].includes(b[2])-['10','57','76'].includes(a[2])).forEach((w,i)=>{if((i<3||i%75===k)&&!met.has(w[0])){met.add(w[0]);l[w[2]]=[1,0]}})};
 window.fast=()=>{window.setTimeout=(f,ms,...a)=>real(f,ms>100?1:ms,...a)}});  // паузы приложения короче, wait настоящий
if(load)await p.evaluate(()=>loadChinese());return p};
const list=async(p,n)=>{await p.click(`.languages>div:nth-child(${n}) button`);const r=await p.$$eval('dialog button',a=>a.map(x=>x.textContent.trim()));return r};
const pick=(p,t)=>p.evaluate(t=>[...document.querySelectorAll('dialog button')].find(x=>x.textContent.includes(t)).click(),t);

// 1. кто китайский не учит, у того он не загружается; в памяти телефона может быть и язык, которого нет
const plain=async u=>{const r=[];for(const [target,want] of[['en','en'],['tr','tr'],['xx','en']]){const p=await open(u,360,740,{native:'ru',target},false);
 if(p.asked.some(x=>/zh\.json|pinyin|zh\.svg/.test(x)))r.push('загружен китайский');
 const s=await p.evaluate(()=>[native,target,countWords()]);if(s[0]!=='ru'||s[1]!==want||s[2]<5000)r.push('языки '+s)}
 say(`${u||'обычная версия'}, другие языки:`,r)};

// 2. выбор языка на главном экране
const choice=async u=>{const p=await open(u,360,740,{},false),r=[],asked=()=>p.asked.filter(x=>x.includes('zh.json')).length,ready=()=>p.waitForFunction(()=>target==='zh',{timeout:4000}).catch(()=>r.push('китайский не загрузился'));
 const s=()=>p.evaluate(()=>[native,target,app.innerText.replace(/\s+/g,' ')]);let x,go;if(asked())r.push('слова загружены до выбора');
 // нет интернета: остаётся прежний язык и видно сообщение
 await p.route('**/zh.json',r=>r.abort());const a=await list(p,2);if(a.length!==5||a[4]!=='中文 (китайский)')r.push('список «Учу» '+a);await pick(p,'中文');await p.waitForSelector('.notice');
 x=await s();if(x[1]!=='en'||!(await p.textContent('.notice')).includes('Проверьте интернет'))r.push('без интернета '+x);await p.unroute('**/zh.json');
 // медленный интернет: пока слова загружались, ученик ушёл с экрана или передумал
 for(const leave of['wordsScreen()',"document.querySelectorAll('.languages button')[1].click();[...document.querySelectorAll('dialog button')].find(b=>b.textContent.includes('Türkçe')).click()"]){
  await p.route('**/zh.json',r=>new Promise(d=>go=()=>{d();r.continue()}));await list(p,2);await pick(p,'中文');await p.waitForTimeout(50);await p.evaluate(leave);const was=(await s())[1];go();await p.waitForFunction(()=>Object.keys(chinese).length);await p.waitForTimeout(50);
  x=await s();if(x[1]!==was)r.push('ушли во время загрузки, а язык сменился '+x[1]);await p.unroute('**/zh.json');await p.evaluate(()=>{chinese={};menu()})}
 await p.evaluate(()=>{target='en';menu()});await list(p,2);await pick(p,'中文');await ready();x=await s();const [n0,file]=await p.evaluate(()=>[countWords(),Object.keys(chinese).length]);
 if(!x[2].includes('Слов: '+n0)||n0>file||n0<file*.98||/Тем: \d+ · Фраз: \d+/.test(x[2])!==!!u)r.push(`после выбора ${x}, слов ${n0} из ${file}`);
 const n=await list(p,1);if(n.length!==4||n.some(t=>/中文/.test(t)))r.push('китайский в «Мой язык» '+n);await pick(p,'English');x=await s();if(x[0]!=='en'||x[1]!=='zh')r.push('сменили родной '+x);
 await list(p,2);await pick(p,'English');x=await s();if(x[0]!=='ru'||x[1]!=='en')r.push('учим родной '+x);
 await list(p,2);await pick(p,'中文');await ready();await p.reload();await p.waitForSelector('footer');x=await s();if(x[0]!=='ru'||x[1]!=='zh')r.push('после перезапуска '+x);
 say(`${u||'обычная версия'}, выбор языка:`,r)};

// 3. чтение: все слоги, слова и примеры на четырёх родных языках
const read=async()=>{const p=await open('test/'),r=await p.evaluate(async()=>{target='zh';const E=await examples();
 const soft='i ia ian iang iao ie in ing iong iu u uan ue un',ends={j:soft,q:soft,x:soft,y:'a an ang ao e i in ing o ong ou u uan ue un',w:'a ai an ang ei en eng o u',n:'ü üe i ian iang iao ie in ing iu',l:'ü üe i ia ian iang iao ie in ing iu',all:'a ai an ang ao e ei en eng i o ong ou u ua uai uan uang ui un uo'};
 const S='b p m f d t n l g k h zh ch sh r z c s j q x y w'.split(' '),count=t=>t.replace(/[*.,!?]/g,'').split(/[\s-]+/).filter(Boolean).length,marks=t=>(t.normalize('NFD').match(/[\u0304\u0301\u030C\u0300]/g)||[]).join('');
 for(const n in langs){for(const id in chinese)for(const [z,t] of[[chinese[id].zh,chinese[id].py],[E[id].zh,E[id].py]]){const o=reading(t,n),han=z.match(/[\u4e00-\u9fff]/g).length;
   is(!/undefined|null/.test(o)&&count(o)===han,`${n} ${t}: ${o}, слогов ${count(o)}, иероглифов ${han}`);is(marks(o)===marks(t),`${n} ${t}: знаки тонов ${o}`);is((o.match(/\*/g)||[]).length===(t.match(/\*/g)||[]).length,`${n} выделение ${o}`)}
  for(const s of S)for(const e of (ends[s]||ends.all).split(' '))is(!/undefined/.test(reading(s+e,n)),`${n} слог ${s+e}`)}
 // образцы: их видно и глазами
 const want={ru:'ни̌ ха̌о|сѐ-се|цӣ|чӣ|пэ́н-ю|ню̌й-жэ́нь|да́-а̀нь',uz:'nǐ xǎo|shyè-shye|chīy|chī|péng-you|nyǔ-rén|dá-àn',tr:'ni̇̌ hǎo|şiè-şie|çi̇̄|çı̄|péng-you|nǚ-jén|dá-àn',en:'něe hǎo|shyèh-shyeh|chēe|chīr|púhng-yoh|nyǒo-rún|dáh-àhn'};
 for(const n in want){const got="nǐ hǎo|xièxie|qī|chī|péngyou|nǚrén|dá'àn".split('|').map(t=>reading(t,n)).join('|');is(got===want[n].normalize('NFC'),`образцы ${n}: ${got}`)}
 return fails});say('чтение:',r)};

// знаки тонов стоят над своими буквами: если у буквы в шрифте нет точки для знака, он съезжает вправо, на соседнюю
const marks=async()=>{const p=await open('test/'),r=await p.evaluate(async()=>{target='zh';const E=await examples(),used=new Set(),P=Object.values(await get('phrases-zh.json'));
 for(const n in langs)for(const t of[...Object.values(chinese).map(x=>x.py),...Object.values(E).map(x=>x.py),...P.map(x=>x.py)])for(const m of (t+' '+reading(t,n)).normalize('NFD').matchAll(/\p{L}\u0308?\u0307?[\u0304\u0301\u030C\u0300]/gu))used.add(m[0].normalize('NFC'));
 const c=document.createElement('canvas').getContext('2d');await document.fonts.load('100px Pinyin','яǎ');c.font='100px Pinyin';const box=t=>{const m=c.measureText(t);return[-m.actualBoundingBoxLeft,m.actualBoundingBoxRight]};
 is(used.size>60,'букв со знаком '+used.size);for(const t of used){const [l,r]=box(t.normalize('NFD').replace(/[\u0304\u0301\u030C\u0300]/,'').normalize('NFC')),[a,b]=box(t),shift=Math.max(0,b-r)-Math.max(0,l-a);is(Math.abs(shift)<12,`знак не над буквой ${t}: сдвиг ${shift.toFixed(0)}`)}return fails});say('знаки тонов:',r)};

// 4. карточки: часть наборов на каждом родном языке; тексты есть у каждого слова на каждом языке (на английском вместо объяснения перевод)
const cards=async(u,n,k)=>{const p=await open(u),r=await p.evaluate(async([n,k,every])=>{fast();native=n;target='zh';settings.auto=false;const E=await examples(),all=allPairs(),vis=e=>e&&e.offsetParent,file=Object.keys(chinese).length;
 is(all.size>file*.98&&all.size<=file,`слов ${all.size} из ${file}`);
 // обрывков уровней нет: у каждого показанного уровня есть почти все слова (нет только the, a и тех, что скрыты для этого языка)
 for(const s of order){const shown={},rows={};for(const w of wordsOf(s))shown[w.level]=(shown[w.level]||0)+1;for(const l of levels[s])rows[l]=(rows[l]||0)+1;for(const l in shown)is(shown[l]>=rows[l]*.97-2,`${sections[s]} ${l}: ${shown[l]} слов из ${rows[l]}`)}for(const [id] of all){const x=await explain(id);is([n==='en'||x?.[n],x?.ex[n],x?.ex.zh,x?.ex.py].every(t=>t===true||t?.length>1),`${id} ${chinese[id].zh}: нет текста`)}is(![...all.values()].some(w=>/^(the|a)$/.test(w[1])),'есть the или a');
 const seen=new Set(),met=new Set(),sets=order.flatMap(partsOf).filter(x=>{const fresh=x.words.filter(w=>!met.has(w[2]));fresh.forEach(w=>met.add(w[2]));return fresh.length});
 for(const part of sets.filter((x,i)=>every||i%12===k)){start(part);let k=0;
  while(document.querySelector('.word')){const word=document.querySelector('.word>span'),q=paused[native+'>'+topic]?.q?.[0]?.[0]??part.words.find(w=>w[0]===word.textContent)[2],[w,right]=all.get(q),x=chinese[q],read='['+reading(x.py)+']';
   is(word.textContent===w&&w===x.zh,`слово ${word.textContent}`);is(document.querySelector('.pinyin')?.textContent===x.py&&document.querySelector('.ipa.read')?.textContent===read,`пиньинь ${w}`);
   is(!(n==='en'?/undefined/:/undefined|null/).test(app.innerText),`undefined ${w}`);is(!!document.querySelector('.report')===TEST,'флажок');
   const keys=[...document.querySelectorAll('.word~button:not(.say,.onward)')];is(keys.length===4&&new Set(keys.map(k=>k.textContent)).size===4,`${w}: вариантов ${keys.length}`);
   const wrong=k++%7===3,key=keys.find(e=>(e.textContent===right)!==wrong);if(!key){fails.push(`нет ответа ${w} ${right}`);return fails}
   await explain(q);await wait(0);key.click();is(!vis(document.querySelector('.def')),'подробности открылись сами');if(!await till(()=>document.querySelector('.stats .info'),'значок подробностей '+w))return fails;document.querySelector('.stats .info').click();is(vis(document.querySelector('.def')),'подробности не открылись');
   const d=document.querySelector('.def'),line=[...d.querySelectorAll('p')].map(e=>e.textContent),ex=E[q],clean=t=>t.replace(/\*/g,'');
   is(line[0].startsWith(w+': ')&&line[0].length>w.length+2,`объяснение ${w}: ${line[0]}`);is(line[1].trim()===clean(ex.zh)&&line[2]===clean(ex.py)&&line[3]===clean(reading(ex.py))&&line[4]?.length>2&&line.length===5,`пример ${w}: ${line.join(' | ')}`);
   is(!line[4].includes('*'),'звёздочки '+line[4]);seen.add(q);skip+=400;document.querySelector('.onward').click();if(!await till(()=>!word.isConnected,'дальше после '+w))return fails}}
 is(met.size===all.size&&seen.size>all.size/(every?1.01:20),`показано слов ${seen.size}`);
 // без транскрипции остаются одни иероглифы
 settings.ipa=false;wordsScreen();is(!app.querySelector('.tones'),'таблица тонов без транскрипции');start(partsOf('📘')[0]);is(!app.querySelector('.pinyin,.read,.py'),'пиньинь не спрятался');settings.ipa=true;wordsScreen();is(app.querySelectorAll('.tones tr').length===5,'нет таблицы тонов');
 return fails},[n,k,process.env.WORDS]);say(`${u}карточки ${n}:`,r)};

// 5. игры: каждая до конца, повтор ошибок
const games=async(u,n,k)=>{const p=await open(u),r=await p.evaluate(async([n,k])=>{fast();native=n;target='zh';settings.auto=false;know(k);const all=[...allPairs().values()],mine=learnedWords(),py=id=>chinese[id].py,won=()=>document.querySelector('.win'),of=zh=>mine.find(w=>w[0]===zh)||all.find(w=>w[0]===zh);is(mine.length>70&&mine.length<90,'изучено '+mine.length);
 // пиньинь у кнопки, где иероглифы
 const own=(e,w,where)=>is(e.querySelector('.py')?.textContent===py(w[2]),`${where}: пиньинь ${w[0]}`),zhOf=e=>e.firstChild.textContent;
 settings.gameSize='all';game();for(let i=0;i<900&&!won();i++){const L=[...document.querySelectorAll('.pairs button:not(.gone):not(.ok)')],right=L.filter(e=>e.lang==='zh-Hans'),left=L.filter(e=>e.lang!=='zh-Hans');let hit=0;
  for(const e of right){const w=of(zhOf(e)),m=left.find(x=>x.textContent===w[1]);own(e,w,'пары');if(m){m.click();e.click();hit=1;break}}if(!hit&&!document.querySelector('.pairs .ok')){fails.push('пары: нет пары');break}await wait(3)}is(won(),'пары не закончились');
 memoryGame();for(let i=0;i<60&&!won();i++){const c=[...document.querySelectorAll('.memory .back.side1')][0];if(!c){await wait(20);continue}c.click();const w=of(zhOf(c));own(c,w,'память');for(const o of document.querySelectorAll('.memory .back.side0')){o.click();if(o.classList.contains('found'))break;await wait(3);if(c.classList.contains('back'))c.click()}}
 await till(won,'память');is(app.querySelectorAll('.learned .py').length===6,'память: список слов');
 quizGame();for(let i=0;i<25;i++){const c=document.querySelector('.claim');own(c.querySelector('b'),of(zhOf(c.querySelector('b'))),'верно или нет');document.querySelector('.keys .yes').click();await wait(4)}is(!/undefined/.test(app.innerText),'верно или нет: undefined');
 const info={},bare=t=>t.replace(/\*/g,'');for(const w of mine)info[w[2]]=(await explain(w[2])).ex;
 errors.zh={};settings.fillSize='all';fillGame();for(let i=0;i<mine.length;i++){if(!await till(()=>document.querySelectorAll('.choices button').length===4&&!document.querySelector('.gap.ok,.gap.right'),'вставь слово '+i))break;
  const text=document.querySelector('.sentence').textContent,mean=document.querySelector('.meaning').textContent,w=mine.find(w=>info[w[2]].zh.replace(/\*.*\*/,'')===text&&bare(info[w[2]][n])===mean),K=[...document.querySelectorAll('.choices button')];if(!w){fails.push('вставь: не найдено '+text);break}for(const k of K)own(k,of(zhOf(k)),'вставь');
  is(document.querySelector('.claim .pinyin').textContent===info[w[2]].py.replace(/\*.*\*/,''),'вставь: пиньинь с пропуском '+w[0]);const miss=i%9===4,k=K.find(k=>(zhOf(k)===w[0])!==miss);k.click();
  is(document.querySelector('.sentence').textContent===info[w[2]].zh.replace(/\*/g,'')&&document.querySelector('.claim .pinyin').textContent===info[w[2]].py.replace(/\*/g,''),'вставь: после ответа '+w[0]);
  if(miss){is(app.querySelectorAll('.pick .py').length===2,'вставь: разбор ошибки');await wait(360);document.querySelector('.choices .start').click()}}await till(won,'вставь');
 errors.zh={};settings.spellSize='all';is(spellWords().length>40,'собери: слов '+spellWords().length);spellGame();const n2=spellWords().length;for(let i=0;i<n2;i++){if(!await till(()=>document.querySelector('.hanzi')&&!document.querySelector('.cells.ready'),'собери '+i))break;const w=of(document.querySelector('.hanzi').textContent);
  for(const l of letters(spelling(w)))[...document.querySelectorAll('.tiles button:not(.used)')].find(t=>t.textContent===l)?.click();is(document.querySelector('.cells.ready')?.textContent===py(w[2]).replace(/[\s'’]/g,''),`собери ${w[0]}: ${document.querySelector('.cells')?.textContent}`)}await till(won,'собери');
 // транскрипция выключена: в играх одни иероглифы
 settings.ipa=false;const clean=k=>is(!app.querySelector('.py,.pinyin,.read'),k+': пиньинь при выключенной транскрипции');
 game();await till(()=>document.querySelectorAll('.pairs [lang=zh-Hans]:not(.gone)').length>2,'пары без пиньиня');clean('пары');memoryGame();document.querySelector('.memory .back.side1').click();clean('память');quizGame();clean('верно или нет');
 fillGame();await till(()=>document.querySelectorAll('.choices button').length===4,'вставь без пиньиня');clean('вставь');[...document.querySelectorAll('.choices button')].find(k=>info[of(zhOf(k))[2]].zh.replace(/\*.*\*/,'')!==document.querySelector('.sentence').textContent).click();clean('вставь, ошибка');stopAll();settings.ipa=true;
 // ошибки из игр и карточек повторяются тем же способом
 errors.zh={};remember('10',false);remember('57',false,'s');remember('76',false,'f');for(const inGame of[false,true]){const due=dueWords(inGame);is(due.length===(inGame?2:1),`ошибок ${due.length}`);review(due,inGame);for(let i=0;i<9&&!won();i++){
  if(document.querySelector('.hanzi')){const w=of(document.querySelector('.hanzi').textContent);for(const l of letters(spelling(w)))[...document.querySelectorAll('.tiles button:not(.used)')].find(t=>t.textContent===l)?.click()}
  else if(document.querySelector('.word')){const w=of(document.querySelector('.word').innerText.trim());[...document.querySelectorAll('.word~button:not(.onward)')].find(k=>k.textContent===w[1]).click();await till(()=>document.querySelector('.onward'),'повтор');skip+=400;document.querySelector('.onward').click()}
  else{await till(()=>document.querySelectorAll('.choices button').length===4,'повтор вставкой');[...document.querySelectorAll('.choices button')].find(k=>zhOf(k)==='今天')?.click()}await wait(20)}await till(won,'повтор ошибок')}
 return fails},[n,k]);say(`${u}игры ${n}:`,r)};

// 6. звук: записи нет, читает голос телефона, а если его нет, приложение говорит об этом
const sound=async u=>{const p=await open(u);await p.route('**/audio/**',r=>r.abort());const r=await p.evaluate(async()=>{native='ru';target='zh';know();settings.explain=false;settings.auto=true;settings.listen=true;muteButton();const card=()=>start(partsOf('📘')[0]),word=()=>document.querySelector('.word').innerText.trim(),press=()=>document.querySelector('.say').click(),note=()=>document.querySelector('.notice')?.textContent;
 for(const v of[[],[{lang:'ru-RU'}],[{lang:'zh-HK'}],[{lang:'zh_HK'}]]){voices=v;card();await wait(150);is(!spoken.length&&word(),`без китайского голоса ${JSON.stringify(v)}: ${spoken} ${word()}`);press();await wait(150);is(!spoken.length&&note()==='Озвучка появится позже','нет сообщения '+note());document.querySelector('.notice')?.remove()}
 for(const v of[{lang:'zh-CN'},{lang:'cmn-Hans-CN'},{lang:'zh_TW'}]){voices=[v];spoken=[];card();await wait(150);is(spoken.length===1&&spoken[0].startsWith('zh-CN ')&&!word()&&getComputedStyle(document.querySelector('.pinyin')).visibility==='hidden',`голос ${v.lang}: ${spoken} «${word()}»`);press();await wait(150);is(spoken.length===2&&!note(),'«Прослушать» '+spoken);stopAll()}
 // звук выключен: молчит, «Прослушать» работает
 settings.auto=false;spoken=[];card();await wait(150);is(!spoken.length&&word(),'звук выключен, а слово звучит');press();await wait(150);is(spoken.length===1,'«Прослушать» без звука');spellGame();spoken=[];press();await wait(150);is(spoken.length===1,'«Прослушать» в игре');voices=[];press();await wait(150);is(note(),'в игре нет сообщения');
 // правильный ответ вслух: карточки не застревают и без голоса
 settings.auto=settings.sayRight=true;settings.listen=false;card();const old=document.querySelector('.word');document.querySelector('.word~button:not(.say,.onward)').click();await till(()=>!old.isConnected,'карточка без голоса');return fails});
 say(u+'звук:',r)};

// 7. вид: ничего не шире экрана, не под значками, пиньинь своим шрифтом
const view=async(u,w,h,z,n)=>{const p=await open(u,w,h),r=await p.evaluate(async([z,n,every])=>{native=n;target='zh';settings.scale=z;settings.auto=false;applyTheme();know();menu();await document.fonts.load('1em Pinyin');is(document.fonts.check('1em Pinyin','ни̌ǎ'),'шрифт не загрузился');
 const over=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1,T=['sound','theme'].map(i=>document.getElementById(i));
 const look=k=>{const R=T.map(e=>e.getBoundingClientRect());for(const e of app.querySelectorAll('*')){const q=e.getBoundingClientRect();if(q.width&&(q.right>innerWidth+1||q.left<-1))is(0,`${k}: шире экрана ${e.tagName}.${e.className} ${e.textContent.slice(0,20)}`)}
  const t=document.createTreeWalker(app,NodeFilter.SHOW_TEXT);let x;while(x=t.nextNode()){if(!x.data.trim())continue;const g=document.createRange();g.selectNodeContents(x);for(const a of g.getClientRects())if(R.some(r=>over(a,r)))is(0,`${k}: под значком «${x.data.trim().slice(0,20)}»`)}
  for(const q of app.querySelectorAll('button'))if(q.offsetParent&&(q.scrollWidth>q.clientWidth+1||q.scrollHeight>q.clientHeight+1))is(0,`${k}: не помещается «${q.innerText.trim()}»`);is(!/undefined/.test(app.innerText),k+': undefined')};
 const S={меню:menu,слова:wordsScreen,проект:projectScreen,раздел:()=>levelsScreen('📘'),игры:gamesScreen,настройки:settingsScreen,...TEST&&{уроки:lessonsScreen},пары:()=>game(),память:()=>memoryGame(),верно:()=>quizGame(),собери:()=>spellGame()};
 for(const k in S){scrollTo(0,0);S[k]();look(k);if(k==='память')for(const c of document.querySelectorAll('.memory button')){c.click();if(c.classList.contains('face'))look(k+' '+c.textContent)}}
 // самые длинные: каждая карточка с объяснением и каждый пример с пропуском
 const pool=[...allPairs().values()],long=new Set();for(const w of pool)w.info=await explain(w[2]);
 for(const size of [w=>w[0],w=>pinyinOf(w[2]),w=>w[1],w=>w.info.ex.zh,w=>w.info.ex.py,w=>w.info.ex[n],w=>w.info[n]||''])[...pool].sort((a,b)=>size(b).length-size(a).length).slice(0,14).forEach(w=>long.add(w));
 for(const x of every?pool:long){current='📘';group=undefined;topic='';play(pool,[x],0,0);look('карточка '+x[0]);await explain(x[2]);await wait(0);const right=x[1];[...app.querySelectorAll('.word~button:not(.onward)')].find(k=>k.textContent===right).click();await wait(0);scrollTo(0,0);look('ответ '+x[0]);document.querySelector('.stats .info').click();look('объяснение '+x[0]);stopAll();
  app.textContent='';withIcon(el('p','1'),'layers');const board=el('div','','spell fill');await fillTask(board,x,pool,()=>()=>{});look('вставь '+x[0]);[...app.querySelectorAll('.choices button')].find(k=>k.firstChild.textContent!==x[0]).click();look('вставь, ошибка '+x[0])}
 return fails},[z,n,process.env.WORDS]);say(`${u}вид ${w}×${h} ${z}% ${n}:`,r)};
const parts=process.env.PARTS;if(parts){await Promise.all(eval(`[${parts}]`));await b.close();process.exit(bad)}
const T='test/';await Promise.all([plain(''),plain(T),choice(''),choice(T)]);await Promise.all([read(),marks()]);await Promise.all([cards('','ru',0),cards(T,'uz',1)]);await Promise.all([cards('','tr',2),cards(T,'en',3)]);await Promise.all([games('','ru',5),games(T,'tr',11)]);await Promise.all([sound(''),view('',320,568,100,'ru'),view(T,390,844,140,'uz'),view('',360,740,80,'tr')]);
await b.close();process.exit(bad)})().catch(e=>{console.log('ERR',e.message);process.exit(1)})
