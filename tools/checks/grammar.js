const {chromium}=require('playwright');const o=process.argv[2];(async()=>{const b=await chromium.launch();
const {mk,fit}=require('./fit.js')(b);
const flow=async()=>{const p=await mk(360,740);await p.click('button:has-text("Уроки")');await p.click('button:has-text("Грамматика")');await p.click('button:has-text("Debira")');await p.click('.lesson >> nth=1');await p.screenshot({path:o+'/G1.png',fullPage:true});const name=await p.locator('.title').innerText();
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
console.log('уроков для пар:',await p.evaluate(async()=>{const r=[];for(const g in langs)for(const n in langs)if(g!==n){target=g;native=n;lessonsScreen();[...document.querySelectorAll('button')].find(b=>b.textContent.trim().startsWith(grammarText[n])).click();if(!document.querySelector('.lesson')&&here.redraw===grammarsScreen)[...document.querySelectorAll('main button')][0].click();for(let i=0;i<50&&!document.querySelector('.lesson');i++)await new Promise(r=>setTimeout(r,100));const k=document.querySelectorAll('.lesson').length;r.push(g+n+k);if(!k)r.push('ERR нет уроков')}return r.join(' ')}))};
const plain=async()=>{const p=await mk(360,740,'');console.log('обычная, есть «Уроки»:',await p.locator('button:has-text("Уроки")').count())};
const jobs=[[360,740,100],[320,568,100],[390,844,140]].flatMap(s=>['en','ru','uz','tr'].map(g=>[...s,g])),worker=async()=>{while(jobs.length)await fit(jobs.shift())};
await Promise.all([flow(),plain(),worker(),worker(),worker()]);await b.close()})()
