const {chromium}=require('playwright');const o=process.argv[2];(async()=>{const b=await chromium.launch();
await Promise.all([['ru','en','dark',100],['tr','uz','light',100],['uz','ru','dark',140],['en','tr','light',80]].map(async([n,t,th,z],k)=>{const p=await b.newPage({viewport:{width:360,height:740}});p.on('pageerror',e=>console.log('ERR',e.message));await p.route('**telegram.org/**',r=>r.abort());await p.route('**firebasedatabase**',r=>r.abort());await p.goto('http://127.0.0.1:8124/language/test/');await p.waitForSelector('footer',{timeout:15000});
console.log(n,t,z,await p.evaluate(async([n,t,th,z])=>{native=n;target=t;settings.scale=z;settings.theme=th;settings.auto=false;applyTheme();const l=wordStats[t]={};[...allPairs().keys()].slice(0,60).forEach(i=>l[i]=[1,0]);
const wait=ms=>new Promise(r=>setTimeout(r,ms)),bad=new Set();let seen=0;
const check=name=>{for(const q of document.querySelectorAll('button')){const c=getComputedStyle(q),r=q.getBoundingClientRect();if(!r.width||c.visibility==='hidden'||c.opacity==='0')continue;seen++;
 for(const i of q.querySelectorAll('.icon'))if(getComputedStyle(i).color===c.backgroundColor)bad.add(name+': значок не виден «'+q.innerText.trim()+'»');
 if(q.scrollWidth>q.clientWidth+1)bad.add(name+': не помещается «'+q.innerText.trim()+'»');
 const text=q.innerText.trim();if(!text){const i=q.querySelector('.icon');if(i){const a=i.getBoundingClientRect(),dx=(a.left+a.right-r.left-r.right)/2,dy=(a.top+a.bottom-r.top-r.bottom)/2;if(Math.abs(dx)>1.5||Math.abs(dy)>1.5)bad.add(name+': значок не в центре '+(q.ariaLabel||'')+' '+dx.toFixed(1)+','+dy.toFixed(1))}continue}
 const w=document.createTreeWalker(q,NodeFilter.SHOW_TEXT);let L=1e9,R=0,T=1e9,B=0,x;while(x=w.nextNode()){if(!x.data.trim())continue;const g=document.createRange();const s=x.data.search(/\S/);g.setStart(x,s);g.setEnd(x,x.data.trimEnd().length);for(const a of g.getClientRects()){L=Math.min(L,a.left);R=Math.max(R,a.right);T=Math.min(T,a.top);B=Math.max(B,a.bottom)}}
 const dy=(T+B-r.top-r.bottom)/2;const stacked=[...q.querySelectorAll('.icon')].some(i=>i.getBoundingClientRect().bottom<=T+2);if(Math.abs(dy)>3&&!stacked)bad.add(name+': по высоте «'+text+'» '+dy.toFixed(1));
 if(c.textAlign==='center'){const dx=(L+R-r.left-r.right)/2;if(Math.abs(dx)>2)bad.add(name+': по ширине «'+text+'» '+dx.toFixed(1))}}};
const S={главный:()=>menu(),слова:()=>wordsScreen(),проект:()=>projectScreen(),настройки:()=>settingsScreen(),игры:()=>gamesScreen(),раздел:()=>levelsScreen('📘'),уроки:()=>lessonsScreen(),ошибки:()=>{reports={'ru>en:1':{w:'a',r:'b',note:''}};reportsScreen()}};
for(const k in S){S[k]();await wait(60);check(k)}
await phrasesScreen();check('разговорник');
for(const g of Object.values(GAMES)){gameSetup(g);check('настройка '+g.name.ru);const n=g.score?30:g.size===undefined?0:20;try{gameResult(g,g.score?30:20,g.score?12:65000,['1','2']);check('итог '+g.name.ru)}catch(e){bad.add('итог '+g.name.ru+' '+e.message)}}
for(const [k,f] of Object.entries({пары:()=>game(),собери:()=>spellGame(),верно:()=>quizGame(),вставь:()=>fillGame(),память:()=>memoryGame()})){f();await wait(500);check('игра '+k);if(k==='вставь'||k==='верно'){for(let i=0;i<4;i++){const q=[...document.querySelectorAll('.choices button,.keys button')];q[i%q.length]?.click();await wait(150);check('игра '+k+' ответ');await wait(100)}}}
app.textContent='';current='📘';topic=partsOf('📘')[0].key;total=20;cardsResult(18,2);check('конец карточек');start(partsOf('📘')[0]);await wait(200);check('карточка');[...document.querySelectorAll('.word~button')][0]?.click();await wait(900);check('карточка ответ');
stopAll();app.textContent='';choose('x',Object.keys(langs).map(k=>({value:k,text:langs[k],lang:k})),'ru',()=>{});await wait(50);check('выбор');document.querySelector('dialog').close();
settings.news='11.5';showNews(true);await wait(50);check('новости');document.querySelector('dialog')?.close();
return 'кнопок '+seen+'\n  '+([...bad].join('\n  ')||'всё ровно')},[n,t,th,z]));
if(k<2){await p.evaluate(()=>{document.querySelectorAll('dialog').forEach(d=>d.remove());menu()});await p.screenshot({path:o+`/B${k*2}.png`});await p.evaluate(()=>gameSetup(GAMES.spell||Object.values(GAMES)[1]));await p.screenshot({path:o+`/B${k*2+1}.png`})}
}));await b.close()})()
