// Полоса вверху: настройки, звук и тема есть на каждом экране, «Назад» с названием везде, кроме главного. Они ничего не закрывают, тема меняется вместе со строкой в настройках. Как работает звук, смотрит cards.js.
// Флажок тестовой версии тоже ничего не закрывает
const {chromium}=require('playwright');const o=process.argv[2];(async()=>{const b=await chromium.launch();let bad=0;
await Promise.all([[360,740,100,'test/'],[320,568,100,'test/'],[390,844,140,'test/'],[360,740,100,'']].map(async([w,h,z,u])=>{const p=await b.newPage({viewport:{width:w,height:h},colorScheme:'light'});p.on('pageerror',e=>{bad=1;console.log('ERR',e.message)});await p.route('**telegram.org/**',r=>r.abort());await p.route('**firebasedatabase**',r=>r.abort());await p.goto('http://127.0.0.1:8124/language/'+u);await p.waitForSelector('footer');
const r=await p.evaluate(async z=>{settings.scale=z;settings.auto=false;settings.sayRight=false;applyTheme();const bad=new Set(),t=document.getElementById('theme'),T=['theme','sound','gear'].map(i=>document.getElementById(i)),D=document.documentElement,NAV=[document.getElementById('back')];
const over=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
for(const n in langs){native=n;target=n==='en'?'ru':'en';const l=wordStats[target]={};[...allPairs().keys()].slice(0,60).forEach(i=>l[i]=[1,0]);
if(TEST){const was=target;for(const g of['ru','tr','uz'])if(g!==n){target=g;await grammarScreen()}target=was}
const G=Object.values(GAMES),S={главный:()=>menu(),настройки:()=>settingsScreen(),слова:()=>wordsScreen(),проект:()=>projectScreen(),карточка:()=>start(partsOf('📘')[0]),игры:()=>gamesScreen(),пары:()=>game(),собери:()=>spellGame(),верно:()=>quizGame(),вставь:()=>fillGame(),память:()=>memoryGame(),итог:()=>gameResult(G[0],30,12,['1','2']),'конец карточек':()=>{start(partsOf('📘')[0]);app.textContent='';cardsResult(18,2)},'конец повтора':()=>{review([...allPairs().values()].slice(0,5));app.textContent='';cardsResult(4,1)}};
G.forEach((g,i)=>S['настройка '+i]=()=>gameSetup(g));for(const k of order)if(topics[k])S['раздел '+k]=()=>levelsScreen(k);
if(TEST){Object.assign(S,{уроки:()=>lessonsScreen(),разговорник:()=>phrasesScreen(),ошибки:()=>reportsScreen(),озвучка:()=>audioScreen()});await phrasesScreen();for(const th of phraseBook.flatMap(g=>g.themes))S['тема '+th.id]=()=>phraseList(th.name[native],()=>th.items.slice(0,3));
if(n!=='en'){await grammarScreen();S.грамматика=()=>grammarScreen();for(const x of grammarBook.en){S[x.id]=()=>lessonScreen(x);S[x.id+' упражнение']=()=>practice(x);S[x.id+' итог']=()=>lessonResult(x,9,11)}
 if(n!=='tr'&&n!=='en'){target='tr';await grammarScreen();target='en';for(const x of grammarBook.tr)S[x.id]=()=>{target='tr';lessonScreen(x);target='en'}}}}
if(TEST&&n==='en')for(const x of grammarBook.tr)S[x.id]=()=>{target='tr';lessonScreen(x);target='ru'};
if(TEST)for(const g of['ru','uz'])if(g!==n)for(const x of grammarBook[g])S[x.id]=()=>{const was=target;target=g;lessonScreen(x);target=was};
for(const k in S){await S[k]();scrollTo(0,0);const R=T.map(e=>e.getBoundingClientRect()),f=app.querySelector(':scope>.report,.spell .report'),q=f?.getBoundingClientRect(),play=['пары','собери','верно','вставь','память'].includes(k);
R.forEach((r,i)=>{if(!T[i].isConnected||r.width<30||r.right>innerWidth||r.top<0||r.top>30)bad.add(`нет кнопки ${T[i].id} ${k}`)});if(over(R[0],R[1])||over(R[1],R[2]))bad.add('кнопки друг на друге '+k);
const K=NAV[0],B=K.getBoundingClientRect(),sp=K.querySelector('span'),BAR=document.getElementById('bar').getBoundingClientRect(),box=panel.hidden?app:panel;
if((k==='главный')!==K.hidden)bad.add('«Назад» '+k);
if(!K.hidden){if(!sp.textContent||sp.textContent==='undefined')bad.add('нет названия '+k);if(over(B,R[2])||B.left<0||B.width<44)bad.add(`«Назад» не на месте ${n} ${k}`);if(sp.scrollWidth>sp.clientWidth+1||sp.scrollHeight>sp.clientHeight+2)bad.add(`название не вошло ${n} ${k}: ${sp.textContent}`)}
scrollTo(0,1e5);if(BAR.top!==document.getElementById('bar').getBoundingClientRect().top||T.some((e,i)=>e.getBoundingClientRect().top!==R[i].top))bad.add('полоса прокрутилась '+k);scrollTo(0,0);
{const w=document.createTreeWalker(box,NodeFilter.SHOW_TEXT);let x;while(x=w.nextNode()){if(!x.data.trim())continue;const g=document.createRange();g.selectNodeContents(x);if([...g.getClientRects()].some(a=>over(a,BAR)))bad.add(`под полосой ${n} ${k}: ${x.data.trim().slice(0,25)}`)}}
for(const e of [...T,f])if(e){const r=e.getBoundingClientRect(),top=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);if(!e.contains(top))bad.add(`не нажать ${e.id||'флажок'} ${n} ${k}`)}
const w=document.createTreeWalker(app,NodeFilter.SHOW_TEXT);let x;while(x=w.nextNode()){if(!x.data.trim())continue;const g=document.createRange();g.selectNodeContents(x);for(const a of g.getClientRects()){if(R.some(r=>over(a,r)))bad.add(`закрывает ${n} ${k}: ${x.data.trim().slice(0,25)}`);if(q&&over(a,q))bad.add(`флажок закрывает ${n} ${k}: ${x.data.trim().slice(0,25)}`)}}
for(const e of app.querySelectorAll('button,progress,.icon,.stats'))if(!e.matches('.stats.center')&&R.some(r=>over(e.getBoundingClientRect(),r)))bad.add(`закрывает ${n} ${k}: ${e.tagName} ${e.className.baseVal??e.className}`);
if(q&&(q.width<30||q.left<0||q.bottom>innerHeight||R.some(r=>over(r,q))||[...NAV,...app.querySelectorAll('progress,.stats .icon')].some(e=>over(e.getBoundingClientRect(),q))))bad.add(`флажок не на месте ${n} ${k}`);
if(play){if(D.scrollHeight>D.clientHeight+1)bad.add(`прокрутка ${n} ${k} +${D.scrollHeight-D.clientHeight}`);const c=[...app.querySelector('.stats').children].map(e=>e.offsetTop);if(Math.max(...c)-Math.min(...c)>4)bad.add(`счёт в две строки ${n} ${k}`)}}}
stopAll();native='ru';target='en';settings.theme='auto';applyTheme();settingsScreen();const bg=()=>getComputedStyle(document.body).backgroundColor,row=v=>document.querySelector('.option.theme').lastChild.innerHTML===show(v).innerHTML,a=bg();
t.click();if(bg()===a||!row('dark')||JSON.parse(localStorage[DISK+'settings']).theme!=='dark')bad.add('тёмная не включилась');
t.click();if(bg()!==a||!row('light')||settings.theme!=='light')bad.add('светлая не вернулась');
return [...bad]},z);console.log(u||'обычная',w,h,z,r.length?r.slice(0,12).join('\n   ')+` (всего ${r.length})`:'всё ровно');if(r.length)bad=1}))
await b.close();process.exit(bad)})()
