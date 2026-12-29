// Каждый урок на каждом родном языке: сначала все ответы неверные, потом все верные. Итог 0 из всех, потом повтор без ошибок
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
await Promise.all(['ru','uz','tr'].map(async n=>{const p=await b.newPage({viewport:{width:360,height:740}});p.on('pageerror',e=>console.log('ERR',n,e.message));
await p.addInitScript(()=>{const s=setTimeout;window.setTimeout=(f,t,...a)=>s(f,t===1100?0:t,...a)}); // не ждать секунду после верного ответа
await p.route('**telegram.org/**',r=>r.abort());await p.route('**firebasedatabase**',r=>r.abort());await p.goto('http://127.0.0.1:8124/language/test/');await p.waitForSelector('footer');
const r=await p.evaluate(async n=>{target='en';const bad=[];for(const m of ['ru','uz','tr',n]){native=m;await grammarScreen();if(!app.innerText.includes(`My name is ${LOCAL[m].girl}.`)||/\{\w+\}/.test(JSON.stringify(grammarBook.en)))bad.push('примеры не из местности ученика: '+m)} // родной язык меняют без перезапуска
const tick=()=>new Promise(r=>setTimeout(r,5)),btn=(s,w)=>[...document.querySelectorAll(s)].find(b=>b.textContent===w);let count=0;
for(const x of grammarBook.en){const N=x.tasks.length;
const answer=async ok=>{const tr=document.querySelector('.line+p').textContent,m=x.tasks.filter(t=>t.tr[n]===tr);if(m.length!==1){bad.push(`${x.id}: одинаковый перевод «${tr}»`);return false}
 const t=m[0];if(t.q)btn('.choices button',ok?t.o[0]:t.o[1+count%(t.o.length-1)]).click();else for(const w of ok?t.build:[...t.build].reverse())btn('.bricks button:not(.used)',w).click();
 const good=!!document.querySelector('.claim.good');if(good!==ok)bad.push(`${x.id}: ответ принят неправильно «${tr}»`);
 const s=document.querySelector('.line').innerText.replace(/\s+/g,' ').trim(),full=t.q?t.q.replace('___',t.o[0]):sentence(t);if(!s.endsWith(full))bad.push(`${x.id}: показано «${s}» вместо «${full}»`);
 if(!ok&&document.querySelector('.why').textContent.replaceAll('\u2060','')!==t.why[n].replace(/[*_]/g,''))bad.push(`${x.id}: нет объяснения`);count++;await tick();return true};
practice(x);for(let i=0;i<N;i++){if(!await answer(false))break;document.querySelector('.task .start').click()}
for(let i=0;i<N&&document.querySelector('.task');i++)await answer(true);
if(JSON.stringify(grammarDone[x.id])!==`[0,${N}]`)bad.push(`${x.id}: счёт ${JSON.stringify(grammarDone[x.id])}`);
practice(x);for(let i=0;i<N&&document.querySelector('.task');i++)await answer(true);
if(JSON.stringify(grammarDone[x.id])!==`[${N},${N}]`)bad.push(`${x.id}: счёт без ошибок ${JSON.stringify(grammarDone[x.id])}`)}
return {уроков:grammarBook.en.length,ответов:count,bad}},n);
console.log(n,'уроков',r.уроков,'ответов',r.ответов,r.bad.length?'':'всё верно');for(const x of r.bad)console.log('ERR',n,x)}));await b.close()})()
