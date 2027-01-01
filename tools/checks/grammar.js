const {chromium}=require('playwright');const o=process.argv[2];(async()=>{const b=await chromium.launch();
const mk=async(w,h,u='test/')=>{const p=await b.newPage({viewport:{width:w,height:h}});p.setDefaultTimeout(12000);p.on('pageerror',e=>console.log('ERR',e.message));await p.route('**telegram.org/**',r=>r.abort());await p.route('**firebasedatabase**',r=>r.abort());await p.goto('http://127.0.0.1:8124/language/'+u);await p.waitForSelector('footer');return p};
const flow=async()=>{const p=await mk(360,740);await p.click('button:has-text("Уроки")');await p.click('button:has-text("Грамматика")');await p.click('.lesson >> nth=1');await p.screenshot({path:o+'/G1.png',fullPage:true});const name=await p.locator('.title').innerText();
await p.click('.after');console.log('предупреждение:',(await p.locator('dialog.must').innerText()).replace(/\n+/g,' | '));await p.screenshot({path:o+'/G6.png'});
await p.click('dialog button:not(.start)');await p.waitForTimeout(150);if(await p.locator('dialog').count()||await p.locator('.title').innerText()!==name)console.log('ERR «Остаться» не оставляет в уроке');
await p.click('.after');await p.click('dialog .start');
let n=0,wrong=0,shots=0;while(await p.locator('.task').count()){n++;const t=await p.evaluate(()=>{const q=document.querySelector('.line').textContent+'|'+document.querySelector('.line+p').textContent;const L=grammarBook.en[1].tasks;return L.find(t=>document.querySelector('.line+p').textContent===t.tr.ru)});
const bad=wrong<2&&(t.q?n===2:shots<3);
if(t.q){if(n===1)await p.screenshot({path:o+'/G2.png'});await p.locator('.choices button',{hasText:new RegExp('^'+(bad?t.o[1]:t.o[0])+'$')}).click()}
else{const seq=bad?[...t.build].reverse():t.build;for(const[i,w]of seq.entries()){if(i===2&&shots<3){await p.screenshot({path:o+'/G3.png'})}await p.locator('.bricks button:not(.used)',{hasText:new RegExp('^'+w+'$')}).first().click()}}
if(bad){wrong++;await p.waitForTimeout(700);if(!t.q){shots=3;await p.screenshot({path:o+'/G4.png'})}await p.click('.task .start')}else await p.waitForTimeout(1250);if(n>30)break}
console.log('заданий пройдено',n,'ошибок',wrong,'|',await p.locator('.result').allTextContents());await p.screenshot({path:o+'/G5.png'});
await p.click('.after');console.log('следующий урок:',await p.locator('.title').innerText(),'| окон',await p.locator('dialog').count());
await p.evaluate(()=>lessonScreen(grammarBook.en.at(-1)));if(await p.locator('.after').count())console.log('ERR лишняя кнопка в последнем уроке');
await p.click('#back');console.log(await p.locator('.lesson').allTextContents());await p.screenshot({path:o+'/G0.png'});await p.reload();await p.waitForSelector('footer');console.log('сохранилось',await p.evaluate(()=>JSON.stringify(grammarDone)));
console.log('уроков для пар:',await p.evaluate(async()=>{const r=[];for(const g in langs)for(const n in langs)if(g!==n){target=g;native=n;lessonsScreen();[...document.querySelectorAll('button')].find(b=>b.textContent.trim().startsWith(grammarText[n])).click();for(let i=0;i<50&&!document.querySelector('.lesson');i++)await new Promise(r=>setTimeout(r,100));const k=document.querySelectorAll('.lesson').length;r.push(g+n+k);if(!k)r.push('ERR нет уроков')}return r.join(' ')}))};
const fit=async([w,h,z,g])=>{const p=await mk(w,h);console.log(w,z,g,await p.evaluate(async([z,g])=>{settings.scale=z;applyTheme();const bad=new Set(),d=document.documentElement;
const range=document.createRange(),rows=(y,m)=>{range.setStart(y,m.index);range.setEnd(y,m.index+m[0].length);return new Set([...range.getClientRects()].map(r=>r.top)).size}; // один Range на всё: тысячи новых замедляют страницу
const torn=(e,where)=>{const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let y;while(y=w.nextNode())for(const m of y.data.matchAll(/[\p{L}’‘]+/gu))if(rows(y,m)>1)bad.add('слово разорвано '+m[0]+' '+where)};
const syn=g==='syntax';target=syn?'en':g;for(const n in syn?{uz:1}:LOCAL[g]){native=n;await(syn?syntaxScreen:grammarScreen)();for(const a of document.querySelectorAll('.source a'))if(!/doi.org|creativecommons/.test(a.href))bad.add('ссылка '+a.href);if(syn&&document.querySelectorAll('.source a').length!==2)bad.add('нет подписи автора');if(d.scrollWidth>d.clientWidth)bad.add('список '+g+n);for(const x of grammarBook[g]){lessonScreen(x);for(const t of document.querySelectorAll('.tree'))if(t.scrollWidth>t.clientWidth)bad.add('дерево шире '+x.id);if(d.scrollWidth>d.clientWidth)bad.add(x.id+n);
torn(app,x.id+n); // слова в правиле и примерах целые

for(const t of x.tasks){practice({...x,tasks:[t]});if(d.scrollWidth>d.clientWidth)bad.add('шире '+(t.q||t.build)+n);const btn=[...document.querySelectorAll('.bricks button,.choices button')].map(b=>b.getBoundingClientRect().bottom),nv=innerHeight;if(Math.max(...btn)>nv)bad.add('ниже экрана '+n+(t.q||t.build.join(' ')));
for(const q of document.querySelectorAll('.bricks button,.choices button'))for(const m of q.firstChild.data.matchAll(/\S+/g))if(rows(q.firstChild,m)>1)bad.add('слово разорвано '+m[0]+' '+n);
if(t.q)[...document.querySelectorAll('.choices button')].find(b=>b.textContent!==t.o[0]).click();else for(const w of [...t.build].reverse())[...document.querySelectorAll('.bricks button:not(.used)')].find(b=>b.textContent===w).click();
torn(document.querySelector('.claim'),x.id+n);if(d.scrollHeight>d.clientHeight+1)bad.add('прокрутка после ошибки '+n)}}}
return bad.size?'\nERR '+[...bad].slice(0,8).join('; '):'всё помещается'},[z,g]));await p.close()};
const plain=async()=>{const p=await mk(360,740,'');console.log('обычная, есть «Уроки»:',await p.locator('button:has-text("Уроки")').count())};
// учебник Alhamami виден только узбеку, который учит английский; у него свои номера уроков, свой список по «Назад» и свой следующий урок
const syntax=async()=>{const p=await mk(360,740),is=(ok,t)=>{if(!ok)console.log('ERR Alhamami:',t)};
const seen=await p.evaluate(()=>{const r=[];for(const g in langs)for(const n in langs)if(g!==n&&n!=='zh'){target=g;native=n;if(hasSyntax())r.push(n+g)}native='uz';target='en';menu();return r.join()});is(seen==='uzen','виден для '+seen);
await p.click('button:has-text("Darslar")');is(await p.locator('main button').count()===3,'не три кнопки');await p.screenshot({path:o+'/S0.png'});
await p.click('button:has-text("Alhamami")');await p.waitForSelector('.source');await p.screenshot({path:o+'/S1.png',fullPage:true});
await p.locator('.lesson').nth(10).click();is((await p.textContent('#back')).includes('11-dars'),'номер урока');await p.screenshot({path:o+'/S2.png',fullPage:true});
await p.evaluate(()=>{grammarDone['syn-tree']=[8,8]});await p.click('.after');is((await p.textContent('#back')).includes('12-dars'),'следующий урок');await p.screenshot({path:o+'/S3.png',fullPage:true});
await p.evaluate(()=>{const x=grammarBook.syntax[11];practice({...x,tasks:[x.tasks[3]]})});await p.screenshot({path:o+'/S4.png'});await p.locator('.choices button',{hasText:/^menda$/}).click();await p.waitForSelector('.why');await p.screenshot({path:o+'/S5.png'});
await p.waitForTimeout(500);await p.click('#back');await p.waitForTimeout(500);await p.click('#back');is(await p.locator('.source').count()===1,'«Назад» ведёт не в список');await p.evaluate(()=>{native='ru';lessonsScreen()});is(await p.locator('button:has-text("Alhamami")').count()===0,'виден русскому');console.log('Alhamami пройден')};
const jobs=[[360,740,100],[320,568,100],[390,844,140]].flatMap(s=>['en','ru','uz','tr','syntax'].map(g=>[...s,g])),worker=async()=>{while(jobs.length)await fit(jobs.shift())};
await Promise.all([flow(),plain(),syntax(),worker(),worker(),worker()]);await b.close()})()
