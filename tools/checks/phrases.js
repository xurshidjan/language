const {chromium}=require('playwright');const o=process.argv[2];(async()=>{const b=await chromium.launch();
const mk=async(w,h,u='test/')=>{const p=await b.newPage({viewport:{width:w,height:h}});p.setDefaultTimeout(12000);p.on('pageerror',e=>console.log('ERR',e.message));await p.route('**telegram.org/**',r=>r.abort());await p.route('**firebasedatabase**',r=>r.abort());await p.goto('http://127.0.0.1:8124/language/'+u);await p.waitForSelector('footer');return p};
const flow=async()=>{const p=await mk(360,740);await p.click('button:has-text("Уроки")');await p.click('button:has-text("Разговорник")');await p.waitForSelector('.find');await p.screenshot({path:o+'/P0.png'});
console.log('тем',await p.locator('.phrases .named').count()-1,'групп',await p.locator('.phrases h2').count(),'значков пустых',await p.evaluate(()=>[...document.querySelectorAll('.icon')].filter(i=>!i.children.length).length));
await p.click('button:has-text("Аптека")');await p.screenshot({path:o+'/P1.png'});
await p.click('.rows div >> nth=0');console.log('окно по нажатию',await p.locator('dialog').count());
await p.click('.rows .star >> nth=1');await p.click('.rows .report >> nth=1');await p.click('.rows button[title="Послушать"] >> nth=0');await p.waitForTimeout(400);console.log('звук:',await p.evaluate(()=>document.querySelector('.nosound')?.textContent),'|',await p.evaluate(()=>reportsText().split('\n')[1]));
await p.click('#back');console.log('прокрутка вернулась',await p.evaluate(()=>scrollY)>100);await p.click('button:has-text("Избранное")');console.log('избранное',await p.locator('.rows li').count());await p.click('#back');
for(const q of['стоит','how much','ъъъ']){await p.fill('.find',q);console.log(q,await p.locator('.rows li').count())}await p.fill('.find','билет');await p.waitForTimeout(2000);await p.screenshot({path:o+'/P2.png'});
await p.evaluate(async()=>{native='uz';target='tr';settings.theme='dark';applyTheme();phraseFind='';phraseY=0;await phrasesScreen()});await p.click('.phrases .named >> nth=20');await p.screenshot({path:o+'/P3.png'});};
const fit=async([w,h,z])=>{const p=await mk(w,h);console.log(w,z,await p.evaluate(async z=>{settings.scale=z;applyTheme();await phrasesScreen();const bad=new Set(),d=document.documentElement;
for(const n in langs)for(const t in langs)if(n!==t){native=n;target=t;await phrasesScreen();if(d.scrollWidth>d.clientWidth)bad.add('темы '+n);app.textContent='';app.append(phraseRows(allPhrases()));if(d.scrollWidth>d.clientWidth)bad.add(n+t);if(t==='en'||n==='en')for(const th of phraseBook.flatMap(g=>g.themes)){phraseList(th.name[n],th.icon,()=>[]);if(d.scrollWidth>d.clientWidth)bad.add(th.name[n])}}
return [...bad].slice(0,8).join('; ')||'всё помещается'},z))};
const plain=async()=>{const p=await mk(360,740,'');console.log('обычная, есть «Уроки»:',await p.locator('button:has-text("Уроки")').count())};
await Promise.all([flow(),plain(),fit([360,740,100]),fit([320,568,140])]);await b.close()})()
