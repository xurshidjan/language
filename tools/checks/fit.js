// Общее для проверок grammar и books: новая страница теста и «всё ли помещается» (уроки, упражнения и подсказки на экране w×h при размере текста z %).
// g: изучаемый язык или ключ учебника из BOOKS, only: один родной язык, без него проверяются все
module.exports=b=>{
const mk=async(w,h,u='test/')=>{const p=await b.newPage({viewport:{width:w,height:h}});p.setDefaultTimeout(12000);p.on('pageerror',e=>console.log('ERR',e.message));await p.route('**telegram.org/**',r=>r.abort());await p.route('**firebasedatabase**',r=>r.abort());await p.goto('http://127.0.0.1:8124/language/'+u);await p.waitForSelector('footer');return p};
const fit=async([w,h,z,g,only])=>{const p=await mk(w,h);console.log(w,z,g,only||'',await p.evaluate(async([z,g,only])=>{settings.scale=z;applyTheme();const bad=new Set(),d=document.documentElement;
const range=document.createRange(),rows=(y,m)=>{range.setStart(y,m.index);range.setEnd(y,m.index+m[0].length);return new Set([...range.getClientRects()].map(r=>r.top)).size}; // один Range на всё: тысячи новых замедляют страницу
const torn=(e,where)=>{const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let y;while(y=w.nextNode())for(const m of y.data.matchAll(/[\p{L}’‘]+/gu))if(rows(y,m)>1)bad.add('слово разорвано '+m[0]+' '+where)};
const syn=g in BOOKS;target=syn?bookTarget(g):g;for(const n of only?[only]:syn?BOOKS[g].langs.split(' '):Object.keys(LOCAL[g])){native=n;await(syn?sourceScreen:grammarScreen)(g);for(const a of document.querySelectorAll('.source a'))if(!/doi.org|creativecommons|archive.org/.test(a.href))bad.add('ссылка '+a.href);if(syn&&document.querySelectorAll('.source a').length!==(g==='syntax'?2:1))bad.add('нет подписи автора');for(const b of document.querySelectorAll('.fold[aria-expanded=false]'))b.click();torn(app,'список '+g+n);if(d.scrollWidth>d.clientWidth)bad.add('список '+g+n);for(const x of grammarBook[g]){lessonScreen(x);for(const t of document.querySelectorAll('.tree'))if(t.scrollWidth>t.clientWidth)bad.add('дерево шире '+x.id);if(d.scrollWidth>d.clientWidth)bad.add(x.id+n);
torn(app,x.id+n); // слова в правиле и примерах целые

for(const t of x.tasks){practice({...x,tasks:[t]});if(d.scrollWidth>d.clientWidth)bad.add('шире '+(t.q||t.build)+n);const btn=[...document.querySelectorAll('.bricks button,.choices button')].map(b=>b.getBoundingClientRect().bottom),nv=innerHeight;if(Math.max(...btn)>nv)bad.add('ниже экрана '+n+(t.q||t.build.join(' ')));
for(const q of document.querySelectorAll('.bricks button,.choices button'))for(const m of q.firstChild.data.matchAll(/\S+/g))if(rows(q.firstChild,m)>1)bad.add('слово разорвано '+m[0]+' '+n);
if(t.q)[...document.querySelectorAll('.choices button')].find(b=>b.textContent!==t.o[0]).click();else for(const w of [...t.build].reverse())[...document.querySelectorAll('.bricks button:not(.used)')].find(b=>b.textContent===w).click();
torn(document.querySelector('.claim'),x.id+n);if(d.scrollHeight>d.clientHeight+1)bad.add('прокрутка после ошибки '+x.id+n+' '+(t.q||t.build.join(' ')))}}}
return bad.size?'\nERR '+[...bad].slice(0,8).join('; '):'всё помещается'},[z,g,only]));await p.close()};
return {mk,fit}};
