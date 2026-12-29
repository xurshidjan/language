const {chromium}=require('playwright');const o=process.argv[2];(async()=>{const b=await chromium.launch();
await Promise.all(['ru','uz','tr'].map(async(n,k)=>{const p=await b.newPage({viewport:{width:360,height:740}});p.setDefaultTimeout(9000);p.on('pageerror',e=>console.log('ERR',n,e.message));await p.route('**telegram.org/**',r=>r.abort());await p.route('**firebasedatabase**',r=>r.abort());await p.goto('http://127.0.0.1:8124/language/test/');await p.waitForSelector('footer');
await p.evaluate(async n=>{native=n;target='en';await grammarScreen()},n);
await p.locator('.lesson').nth(2).click();await p.screenshot({path:o+`/L${k}.png`,fullPage:true});
const cur=()=>p.evaluate(()=>{const tr=document.querySelector('.line+p').textContent;return grammarBook.en[2].tasks.find(t=>t.tr[native]===tr)});
const ans=async ok=>{const t=await cur();if(t.q)await p.evaluate(w=>[...document.querySelectorAll('.choices button')].find(b=>b.textContent===w).click(),ok?t.o[0]:t.o[1]);else for(const w of ok?t.build:[...t.build].reverse())await p.evaluate(w=>[...document.querySelectorAll('.bricks button:not(.used)')].find(b=>b.textContent===w).click(),w)};
await p.click('.start');await p.click('.report');await ans(true);await p.waitForTimeout(1250);
const second=await p.getAttribute('.report','aria-pressed');
await ans(false);await p.click('.task .start');await ans(true);await p.click('#back'); // ушли сразу после ответа
const label=await p.locator('.start').innerText();await p.reload();await p.waitForSelector('footer');
await p.evaluate(async n=>{native=n;target='en';await grammarScreen()},n);await p.locator('.lesson').nth(2).click();await p.click('.start');
const at=await p.evaluate(()=>document.querySelector('progress').value);let i=0;
while(await p.locator('.task').count()&&i++<20){await ans(true);await p.waitForTimeout(1200)}
console.log(n,'| флажок на 2-м:',second,'|',label,'| продолжено с',at,'| ещё',i,'|',(await p.locator('.result').allTextContents()).join(' '),'| метки',await p.evaluate(()=>Object.keys(reports)+' '+JSON.stringify(grammarPaused)));
await p.evaluate(()=>{settingsScreen();const b=[...document.querySelectorAll('button')].find(b=>b.textContent.includes(resetText[native]));b.click();b.click()});
console.log(n,'после сброса',await p.evaluate(()=>localStorage[DISK+'grammar']+localStorage[DISK+'grammarPaused']))}));await b.close()})()
