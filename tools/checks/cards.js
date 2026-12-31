// Конец карточек («Следующие карточки», «Повторить»), звук (один значок на всё приложение) и второй верный перевод слова
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let bad=0;
const open=async(u,saved)=>{const p=await b.newPage({viewport:{width:360,height:740}});p.on('pageerror',e=>{bad=1;console.log('ERR',e.message)});
await p.route('**telegram.org/**',r=>r.abort());await p.route('**firebasedatabase**',r=>r.abort());
await p.addInitScript(([d,s])=>{if(s)localStorage[d+'settings']=JSON.stringify(s);
 // вместо звука: heard помнит, что прозвучало; запись кончается сама через endAfter мс
 window.heard=[];window.endAfter=0;window.Audio=class{constructor(src){this.src=decodeURIComponent(src)}play(){heard.push(this.src.replace(/.*audio\//,''));if(endAfter)this.t=setTimeout(()=>this.onended?.(),endAfter);return Promise.resolve()}pause(){clearTimeout(this.t);this.stopped=true}}},[u?'test.':'',saved]);
await p.goto('http://127.0.0.1:8124/language/'+u);await p.waitForSelector('footer');
await p.evaluate(()=>{window.wait=ms=>new Promise(r=>setTimeout(r,ms));window.fails=[];window.is=(ok,text)=>{if(!ok)fails.push(text)};
 window.till=async(f,text)=>{for(let t=performance.now();performance.now()-t<4000;){if(f())return true;await wait(5)}fails.push('не дождались: '+text);return false};
 window.byText=t=>[...document.querySelectorAll('#app button')].find(b=>b.innerText.includes(t));window.tap=t=>{const b=byText(t);if(b)b.click();else fails.push('нет кнопки '+t)};
 window.know=()=>{const l=wordStats[target]={};[...allPairs().keys()].slice(0,60).forEach(i=>l[i]=[1,0])};
 // пройти открытый набор до конца; wrong: на скольких первых карточках ошибиться
 window.pass=async(wrong=0)=>{let n=0;while(document.querySelector('.word')){const q=paused[native+'>'+topic]?.q,id=q?.[0][0]??queueId();const right=allPairs().get(id)[1],keys=[...document.querySelectorAll('.word~button:not(.say,.onward)')];
  const key=n++<wrong?keys.find(k=>k.textContent!==right):keys.find(k=>k.textContent===right);if(!key){fails.push('нет ответа '+right);return}const old=document.querySelector('.word');key.click();if(!await till(()=>!old.isConnected,'следующая карточка'))return}}});
return p};
// 1. конец набора
const say=(name,r)=>{console.log(name,r);if(r!=='всё верно')bad=1};
const finish=async u=>say((u||'обычная')+' конец карточек:',await (await open(u)).evaluate(async()=>{
 settings.explain=false;settings.auto=false;native='ru';target='en';const real=setTimeout;window.setTimeout=(f,ms,...a)=>real(f,ms>300?1:ms,...a);
 const title=()=>document.querySelector('.win')&&app.innerText;
 for(const [sort,size] of[['freq',20],['freq',30],['cat',20]]){settings.sort=sort;settings.size=size;const parts=partsOf('📅');start(parts[0]);const n=parts[0].words.length;await pass(2);
  is(title()?.includes(`Верно: ${n-2}/${n}`)&&title().includes('Ошибок: 2'),`итог ${sort} ${size}: ${app.innerText}`);is(progress[parts[0].key]===n-2,'результат не записан');
  // порядок и размер могли поменять, пока набор открыт: следующий всё равно из того же порядка
  settings.sort=sort==='freq'?'pos':'freq';settings.size=40;app.textContent='';cardsResult(n-2,2);
  if(parts[1]){is(byText('Следующие карточки')?.innerText.includes(parts[1].label),`следующий ${sort}: `+byText('Следующие карточки')?.innerText);tap('Следующие карточки');is(topic===parts[1].key&&document.querySelector('.word'),'открылся не следующий '+topic);
   await pass();is(title(),'второй набор не закончился')}
  settings.sort=sort;settings.size=size;start(parts[0],()=>levelsScreen('📅'));await pass();tap('Повторить');is(topic===parts[0].key&&document.querySelector('.word')&&app.querySelector('p').textContent.trim()===String(n),`повтор ${sort}: ${topic} ${app.querySelector('p').textContent}`);
  document.getElementById('back').click();is(here.title===titleOf('📅')&&!document.querySelector('.word'),'назад с карточки ведёт не к наборам: '+here.title)}
 // последний набор раздела: дальше то, что предлагает «Продолжить»
 settings.sort='freq';settings.size=20;paused={};const list=partsOf('📅'),last=list.at(-1);start(last);await pass();const next=nextPart();
 is(next&&next.key!==last.key&&byText('Следующие карточки')?.innerText.includes(next.label),'после последнего '+byText('Следующие карточки')?.innerText);
 // прерванный следующий набор продолжается с того же места
 start(list[0]);const two=list[1]||partsOf('📘')[1];start(partsOf('📘')[1]);const q=paused[native+'>'+topic];document.querySelector('.word~button:not(.say,.onward)').click();await wait(60);const left=paused[native+'>'+topic].q.length;stopAll();
 levelsScreen('📘');scrollTo(0,600);app.querySelector('button:has(.stats)').click();await pass();is(byText('Следующие карточки').innerText.includes(`осталось: ${left}`),'не видно, что набор прерван: '+byText('Следующие карточки').innerText);tap('Следующие карточки');is(app.querySelector('p').textContent.trim()===String(left),'прерванный набор начат заново');document.getElementById('back').click();is(scrollY===600,'список наборов не на том же месте '+scrollY);
 for(const n in langs){native=n;target=n==='en'?'ru':'en';current='📘';topic=partsOf('📘')[0].key;app.textContent='';total=20;cardsResult(20,0);is(app.querySelectorAll('button').length===2&&!app.innerText.includes('undefined'),'кнопки '+n+' '+app.innerText)}
 // после повторения ошибок: сколько осталось и «Продолжить»
 native='ru';target='en';current='';errors.en={};const ws=[...allPairs().values()].slice(0,3);for(const w of ws)remember(w[2],false);wordsScreen();tap('Повторить ошибки');
 window.queueId=()=>[...allPairs().values()].find(w=>w[0]===document.querySelector('.word').innerText.trim())[2];await pass();
 is(title()&&byText('Продолжить')&&!byText('Следующие карточки'),'итог повторения ошибок: '+app.innerText);
 return fails.join('\n   ')||'всё верно'}));
// 2. звук: выключен, значит сам не звучит нигде; включён, звучит везде
const sound=async()=>say('звук:',await (await open('test/')).evaluate(async()=>{native='ru';target='en';know();settings.explain=false;const S=document.getElementById('sound'),row=()=>[...document.querySelectorAll('.option')].find(o=>o.innerText.includes('Звук'));
 const saved=()=>JSON.parse(localStorage[DISK+'settings']).auto;menu();is(settings.auto===false&&S.ariaPressed==='false','сначала звук должен быть выключен');
 const heardIn=async f=>{stopAll();heard=[];await f();return heard.length};
 const card=async()=>{start(partsOf('📘')[0]);await wait(20)},games={
  карточка:card,
  'правильный ответ':async()=>{settings.sayRight=true;settings.auto&&=true;await card();heard=[];document.querySelector('.word~button:not(.say,.onward)').click();await wait(20);settings.sayRight=false},
  пары:async()=>{game();for(const c of document.querySelectorAll('.pairs button')){c.click();await wait(5)}},
  верно:async()=>{quizGame();await wait(20)},
  память:async()=>{memoryGame();for(const c of[...document.querySelectorAll('.memory button')].slice(0,2))c.click();stopAll();if(!heard.length){memoryGame();const all=[...document.querySelectorAll('.memory button')];for(let i=0;i<all.length&&!heard.length;i+=2){memoryGame();const c=document.querySelectorAll('.memory button');c[i].click();c[i+1].click()}}},
  собери:async()=>{spellGame();for(let i=0;i<40&&!document.querySelector('.cells.ready');i++){for(const t of document.querySelectorAll('.tiles button:not(.used)')){const n=document.querySelectorAll('.tiles .used').length;t.click();if(document.querySelectorAll('.tiles .used').length>n)break}}is(document.querySelector('.cells.ready'),'слово не собралось')},
  вставь:async()=>{fillGame();await till(()=>document.querySelector('.choices button'),'вставь слово');document.querySelector('.choices button').click();await wait(20)}};
 for(const on of[false,true]){if(settings.auto!==on)S.click();is(settings.auto===on&&saved()===on&&S.ariaPressed===String(on),'значок не переключил звук');
  for(const k in games){const n=await heardIn(games[k]);is(on?n>0:n===0,`${k}: звук ${on?'включён':'выключен'}, прозвучало ${n}`)}}
 // кнопка «Прослушать» работает и без звука
 S.click();is(!settings.auto,'не выключился');await card();heard=[];document.querySelector('.say').click();is(heard.length===1,'«Прослушать» молчит');spellGame();heard=[];document.querySelector('.say').click();is(heard.length===1,'«Прослушать» в игре молчит');
 // на открытой карточке: включили, слово прозвучало
 await card();heard=[];S.click();is(heard.length===1,'включили звук, слово не прозвучало');quizGame();S.click();heard=[];S.click();is(heard.length===1,'игра «Верно или нет»: включили звук, слово не прозвучало');
 // на слух: слово скрыто, а если звук выключили, его видно
 settings.listen=true;await card();const word=()=>document.querySelector('.word').innerText.trim();is(word()===''&&heard.length,'на слух: слово не скрыто');S.click();is(word()!==''&&getComputedStyle(document.querySelector('.ipa')).visibility==='visible','звук выключили, а слово скрыто');
 await card();is(word()!=='','звук выключен, а слово скрыто');S.click();await card();is(word()==='','звук вернули, а режим «на слух» пропал');settings.listen=false;
 // звук выключили, пока звучит правильный ответ: карточки идут дальше
 settings.sayRight=true;await card();const old=document.querySelector('.word');document.querySelector('.word~button:not(.say,.onward)').click();await wait(30);S.click();const t0=performance.now();await till(()=>!old.isConnected,'после выключения звука карточка');is(performance.now()-t0<2500,'карточка ждала '+Math.round(performance.now()-t0));settings.sayRight=false;
 // настройки и значок показывают одно и то же
 settingsScreen();is(row().ariaPressed==='false','в настройках звук включён');S.click();is(row().ariaPressed==='true','значок не меняет настройки');row().click();is(S.ariaPressed==='false'&&!settings.auto,'настройки не меняют значок');
 const listen=()=>[...document.querySelectorAll('.option')].find(o=>o.innerText.includes('На слух'));listen().click();is(settings.auto&&settings.listen&&S.ariaPressed==='true'&&listen().ariaPressed==='true','«На слух» не включил звук');S.click();is(listen().ariaPressed==='false','звук выключен, а «На слух» включён');settings.listen=false;
 // отдельных включений в играх нет
 for(const g of Object.values(GAMES)){gameSetup(g);is(!row()&&!app.querySelector('[aria-pressed]'),'своё включение звука: '+g.name.ru)}
 // разговорник: звук выключили, запись остановилась
 settings.auto=true;muteButton();await phrasesScreen();phraseList('x',()=>phraseBook[0].themes[0].items);heard=[];document.querySelector('.rows .tool').click();const a=player;is(heard.length===1,'фраза не звучит');S.click();is(a.stopped&&!player,'фраза не остановилась');heard=[];document.querySelector('.rows .tool').click();is(heard.length===1,'без звука фразу не послушать');
 return fails.join('\n   ')||'всё верно'}));
// 3. у кого звук был включён хоть где-то, у того он остался
const old=async()=>{await Promise.all([[{auto:false,memorySound:true},true],[{auto:false,listen:true},true],[{auto:false,sayRight:true},true],[{auto:true},true],[{auto:false,memorySound:false},false],[{auto:false,listen:true,oneSound:1},false]].map(async([s,want])=>{
 const got=await (await open('test/',{...s,news:'99'})).evaluate(()=>[settings.auto,'memorySound'in settings]);if(got[0]!==want||(!s.oneSound&&got[1])){bad=1;console.log('старые настройки',JSON.stringify(s),'звук',got)}}));console.log('старые настройки проверены')};
// 4. у слова бывает несколько переводов: 参加 это и «посещать», и «участвовать». Второй верный не должен стоять среди неверных
const twins=async(n,t)=>say(`второй верный перевод ${n}→${t}:`,await (await open('test/')).evaluate(async([n,t])=>{
 if(t==='zh')await loadChinese();native=n;target=t;settings.auto=false;settings.explain=false;const all=[...allPairs().values()],ok=new Set(all.map(w=>w[0]+'='+w[1])),words=new Map(),texts=new Map();
 for(const w of all)for(const[m,k]of[[words,w[0]],[texts,w[1]]])m.has(k)?m.get(k).push(w):m.set(k,[w]);
 // [слово, другое слово с его вторым переводом]
 const found=[],used=new Set();for(const a of all)for(const x of words.get(a[0]))for(const b of x[1]===a[1]?[]:texts.get(x[1]))if(b[0]!==a[0]&&![...a,...b].some(k=>used.has(k))&&found.length<8){found.push([a,b]);[...a,...b].forEach(k=>used.add(k))}
 is(found.length===8,'мало примеров '+found.length);const free=w=>!found.flat().some(f=>ok.has(f[0]+'='+w[1])||ok.has(w[0]+'='+f[1])),more=all.filter(free).slice(0,40);
 for(const[a,b]of found){const name=`${a[0]}=${a[1]}, а показано ${b[0]}=${b[1]}`,five=[a,b,...more.slice(0,3)];
  for(let i=0;i<9;i++){play(five,[a],0,0);is(![...document.querySelectorAll('.word~button')].some(k=>k.textContent===b[1]),'карточка '+name);stopAll();
   is(wrongTranslation(a,five)!==b[1],'верно или нет '+name);is(!fillWrong(a,five,five).includes(b),'вставь '+name);const m=memoryPick([a,b,...more],6);is(!(m.includes(a)&&m.includes(b)),'память '+name)}}
 // пары: всё, что верно, игра должна принять
 const l=wordStats[t]={};for(const w of[...found.flat(),...more.slice(0,4)])l[w[2]]=[1,0];settings.gameSize='all';
 for(let i=0;i<15;i++){game();const L=[...document.querySelectorAll('.pairs button')],side=x=>L.filter(k=>(k.lang===native)===x&&k.textContent);for(const x of side(true))for(const y of side(false))if(ok.has((y.firstChild.textContent)+'='+x.textContent)&&x.className!=='ok'&&y.className!=='ok'){x.click();y.click();is(y.className==='ok',`пары: не принято ${y.firstChild.textContent}=${x.textContent}`)}stopAll()}
 return [...new Set(fails)].slice(0,8).join('\n   ')||'всё верно'},[n,t]));
await Promise.all([finish('test/'),finish(''),sound(),old()]);await Promise.all([twins('uz','tr'),twins('ru','zh'),twins('tr','zh'),twins('tr','ru')]);await b.close();process.exit(bad)})().catch(e=>{console.log('ERR',e.message);process.exit(1)})
