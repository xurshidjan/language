// Каждый урок каждого изучаемого языка на каждом родном: сначала все ответы неверные, потом все верные. Итог 0 из всех, потом повтор без ошибок.
// В конце каждый другой верный порядок слов (alt). Третьим словом можно назвать пары через запятую, так её зовёт bookanswers для учебников
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
await Promise.all((process.argv[3]||'en ru,en uz,en tr,tr ru,tr uz,tr en,ru uz,ru en,ru tr,uz ru,uz en,uz tr').split(',').map(async pair=>{const [g,n]=pair.split(' ');const p=await b.newPage({viewport:{width:360,height:740}});p.on('pageerror',e=>console.log('ERR',n,e.message));
await p.addInitScript(()=>{const s=setTimeout;window.setTimeout=(f,t,...a)=>s(f,t===1100?0:t,...a)}); // не ждать секунду после верного ответа
await p.route('**telegram.org/**',r=>r.abort());await p.route('**firebasedatabase**',r=>r.abort());await p.goto('http://127.0.0.1:8124/language/test/');await p.waitForSelector('footer');
const r=await p.evaluate(async([g,n])=>{const syn=g in BOOKS;target=syn?bookTarget(g):g;const bad=[];if(syn){native=n;await sourceScreen(g)}else for(const m of [...Object.keys(LOCAL[g]),n]){native=m;await grammarScreen();if(!JSON.stringify(grammarBook[g].map(x=>x.examples)).includes(LOCAL[g][m].girl)||/\{\w+\}/.test(JSON.stringify(grammarBook[g])))bad.push('примеры не из местности ученика: '+m)} // родной язык меняют без перезапуска
const tick=()=>new Promise(r=>setTimeout(r,5)),btn=(s,w)=>[...document.querySelectorAll(s)].find(b=>b.textContent===w);let count=0,other=0;
// неверный порядок слов: обратный, а если он тоже верен (есть в alt), то любой другой неверный
const perms=a=>a.length<2?[a]:a.flatMap((x,i)=>perms(a.toSpliced(i,1)).map(r=>[x,...r])),wrong=t=>{const good=o=>[t.build.join(' '),...t.alt||[]].includes(o.join(' ')),back=[...t.build].reverse();return good(back)?perms(t.build).find(o=>!good(o)):back};

for(const x of grammarBook[g]){const N=x.tasks.length;
const answer=async ok=>{const tr=document.querySelector('.line+p').textContent,m=x.tasks.filter(t=>t.tr[n]===tr);if(m.length!==1){bad.push(`${x.id}: одинаковый перевод «${tr}»`);return false}
 const t=m[0];if(t.q)btn('.choices button',ok?t.o[0]:t.o[1+count%(t.o.length-1)]).click();else for(const w of ok?t.build:wrong(t))btn('.bricks button:not(.used)',w).click();
 const good=!!document.querySelector('.claim.good');if(good!==ok)bad.push(`${x.id}: ответ принят неправильно «${tr}»`);
 const s=document.querySelector('.line').innerText.replace(/\s+/g,' ').trim(),full=t.q?t.q.replace('___',t.o[0]):sentence(t);if(!s.endsWith(full))bad.push(`${x.id}: показано «${s}» вместо «${full}»`);
 if(!ok&&document.querySelector('.why').textContent.replaceAll('\u2060','')!==t.why[n].replace(/[*_]/g,''))bad.push(`${x.id}: нет объяснения`);count++;await tick();return true};
practice(x);for(let i=0;i<N;i++){if(!await answer(false))break;document.querySelector('.task .start').click()}
for(let i=0;i<N&&document.querySelector('.task');i++)await answer(true);
if(JSON.stringify(grammarDone[x.id])!==`[0,${N}]`)bad.push(`${x.id}: счёт ${JSON.stringify(grammarDone[x.id])}`);
practice(x);for(let i=0;i<N&&document.querySelector('.task');i++)await answer(true);
if(JSON.stringify(grammarDone[x.id])!==`[${N},${N}]`)bad.push(`${x.id}: счёт без ошибок ${JSON.stringify(grammarDone[x.id])}`)
for(const t of x.tasks)for(const said of t.alt||[]){ // другой верный порядок слов засчитывается и показывается как есть
 const seq=(s,left)=>{if(!left.length)return s?null:[];for(const [i,w] of left.entries())if((s+' ').startsWith(w+' ')){const r=seq(s.slice(w.length+1),left.toSpliced(i,1));if(r)return [w,...r]}return null},order=seq(said,t.build);
 if(!order){bad.push(`${x.id}: в alt другие слова «${said}»`);continue}
 delete grammarPaused[x.id];practice({...x,tasks:[t]});for(const w of order)btn('.bricks button:not(.used)',w).click();
 if(!document.querySelector('.claim.good')||document.querySelector('.line').textContent!==sentence(t,said))bad.push(`${x.id}: не засчитан порядок «${said}»`);stopAll();delete grammarPaused[x.id];other++}}
return {уроков:grammarBook[g].length,ответов:count,порядков:other,bad}},[g,n]);
console.log(pair,'уроков',r.уроков,'ответов',r.ответов,'других порядков слов',r.порядков,r.bad.length?'':'всё верно');for(const x of r.bad)console.log('ERR',pair,x)}));await b.close()})()
