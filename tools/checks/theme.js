// Кнопка темы: есть на каждом экране, ничего не закрывает, меняет тему и строку в настройках
const {chromium}=require('playwright');const o=process.argv[2];(async()=>{const b=await chromium.launch();let bad=0;
await Promise.all([[360,740,100,'test/'],[320,568,100,'test/'],[390,844,140,'test/'],[360,740,100,'']].map(async([w,h,z,u])=>{const p=await b.newPage({viewport:{width:w,height:h},colorScheme:'light'});p.on('pageerror',e=>{bad=1;console.log('ERR',e.message)});await p.route('**telegram.org/**',r=>r.abort());await p.route('**firebasedatabase**',r=>r.abort());await p.goto('http://127.0.0.1:8124/language/'+u);await p.waitForSelector('footer');
const r=await p.evaluate(async z=>{settings.scale=z;settings.auto=false;settings.sayRight=false;applyTheme();const bad=new Set(),t=document.getElementById('theme'),D=document.documentElement;
const over=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
for(const n in langs){native=n;target=n==='en'?'ru':'en';const l=wordStats[target]={};[...allPairs().keys()].slice(0,60).forEach(i=>l[i]=[1,0]);
if(TEST){const was=target;for(const g of['ru','tr','uz'])if(g!==n){target=g;await grammarScreen()}target=was}
const G=Object.values(GAMES),S={главный:()=>menu(),настройки:()=>settingsScreen(),слова:()=>wordsScreen(),проект:()=>projectScreen(),карточка:()=>start(partsOf('📘')[0]),игры:()=>gamesScreen(),пары:()=>game(),собери:()=>spellGame(),верно:()=>quizGame(),вставь:()=>fillGame(),память:()=>memoryGame(),итог:()=>gameResult(G[0],30,12,['1','2'])};
G.forEach((g,i)=>S['настройка '+i]=()=>gameSetup(g));for(const k of order)if(topics[k])S['раздел '+k]=()=>levelsScreen(k);
if(TEST){Object.assign(S,{уроки:()=>lessonsScreen(),разговорник:()=>phrasesScreen(),ошибки:()=>reportsScreen()});await phrasesScreen();for(const th of phraseBook.flatMap(g=>g.themes))S['тема '+th.id]=()=>phraseList(th.name[native],th.icon,()=>th.items.slice(0,3));
if(n!=='en'){await grammarScreen();S.грамматика=()=>grammarScreen();for(const x of grammarBook.en){S[x.id]=()=>lessonScreen(x);S[x.id+' упражнение']=()=>practice(x);S[x.id+' итог']=()=>lessonResult(x,9,11)}
 if(n!=='tr'&&n!=='en'){target='tr';await grammarScreen();target='en';for(const x of grammarBook.tr)S[x.id]=()=>{target='tr';lessonScreen(x);target='en'}}}}
if(TEST&&n==='en')for(const x of grammarBook.tr)S[x.id]=()=>{target='tr';lessonScreen(x);target='ru'};
if(TEST)for(const g of['ru','uz'])if(g!==n)for(const x of grammarBook[g])S[x.id]=()=>{const was=target;target=g;lessonScreen(x);target=was};
for(const k in S){await S[k]();scrollTo(0,0);const r=t.getBoundingClientRect();if(!t.isConnected||r.width<30||r.right>innerWidth||r.top<0||r.top>30)bad.add('нет кнопки '+k);
const w=document.createTreeWalker(app,NodeFilter.SHOW_TEXT);let x;while(x=w.nextNode()){if(!x.data.trim())continue;const g=document.createRange();g.selectNodeContents(x);for(const a of g.getClientRects())if(over(a,r))bad.add(`закрывает ${n} ${k}: ${x.data.trim().slice(0,25)}`)}
for(const e of app.querySelectorAll('button,progress,.icon,.stats'))if(e.className!=='stats center'&&over(e.getBoundingClientRect(),r))bad.add(`закрывает ${n} ${k}: ${e.tagName} ${e.className.baseVal??e.className}`);
const f=app.querySelector(':scope>.report,.spell .report');if(f){const q=f.getBoundingClientRect(),w2=document.createTreeWalker(app,NodeFilter.SHOW_TEXT);while(x=w2.nextNode()){if(!x.data.trim())continue;const g=document.createRange();g.selectNodeContents(x);for(const a of g.getClientRects())if(over(a,q))bad.add(`флажок закрывает ${n} ${k}: ${x.data.trim().slice(0,25)}`)}}
if(['пары','собери','верно','вставь','память'].includes(k)&&D.scrollHeight>D.clientHeight+1)bad.add(`прокрутка ${n} ${k} +${D.scrollHeight-D.clientHeight}`)}}
stopAll();native='ru';target='en';settings.theme='auto';applyTheme();settingsScreen();const bg=()=>getComputedStyle(document.body).backgroundColor,row=v=>document.querySelector('.option.theme').lastChild.innerHTML===show(v).innerHTML,a=bg();
t.click();if(bg()===a||!row('dark')||JSON.parse(localStorage[DISK+'settings']).theme!=='dark')bad.add('тёмная не включилась');
t.click();if(bg()!==a||!row('light')||settings.theme!=='light')bad.add('светлая не вернулась');
return [...bad]},z);console.log(u||'обычная',w,h,z,r.length?r.slice(0,12).join('\n   ')+` (всего ${r.length})`:'всё ровно');if(r.length)bad=1}))
await b.close();process.exit(bad)})()
