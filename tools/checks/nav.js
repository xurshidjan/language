// Настройки поверх экрана: занятие под ними ждёт и продолжается с того же места. «Назад» ведёт на экран выше
const {chromium}=require('playwright');const o=process.argv[2];(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:360,height:740},deviceScaleFactor:2});p.setDefaultTimeout(8000);p.on('pageerror',e=>console.log('ERR',e.message));await p.route('**telegram.org/**',r=>r.abort());await p.route('**firebasedatabase**',r=>r.abort());await p.route('**/audio/**',r=>r.abort());
await p.goto('http://127.0.0.1:8124/language/test/');await p.waitForSelector('footer');
const is=(ok,what)=>{if(!ok)console.log('ERR',what)},shot=n=>p.screenshot({path:`${o}/N${n}.png`}),title=()=>p.locator('#back span').innerText(),ev=f=>p.evaluate(f),pause=ms=>p.waitForTimeout(ms);
await ev(()=>{settings.news=VERSION;settings.auto=false;settings.explain=false;const l=wordStats.en={};[...allPairs().keys()].slice(0,60).forEach(i=>l[i]=[1,0]);menu()});
is(!await p.locator('#back').isVisible(),'«Назад» на главном');await shot(0);
await p.click('button:has-text("Слова")');is(await title()==='Слова','название '+await title());await shot(1);
await p.click('button:has-text("Самые нужные")');await shot(2);await p.click('#app button:has-text("Основные слова")');await shot(3);
await ev(()=>scrollTo(0,400));await pause(80);await shot(4);const y=await ev(()=>scrollY);
await p.click('#gear');is(await title()==='Настройки','название настроек');is(await ev(()=>scrollY)===0,'настройки не сначала');await shot(5);await p.click('#back');is(await ev(()=>scrollY)===y,'место в списке потеряно');is(await title()==='Основные слова','название после настроек');
// карточка: ответили и сразу открыли настройки
await ev(()=>start(partsOf('📘')[0]));await shot(6);const q=()=>ev(()=>app.firstChild.textContent.trim()+app.querySelector('.word').textContent),old=await q();
await p.click('#gear');await pause(300);await p.click('#gear');is(await q()===old,'карточка сменилась сама');
await ev(()=>[...app.querySelectorAll('button')].find(b=>allPairs&&!b.className&&b.textContent===[...allPairs().values()].find(w=>w[0]===app.querySelector('.word').textContent)[1])?.click());
await p.click('#gear');await pause(1700);is(await q()===old,'карточка ушла дальше под настройками');await p.click('#back');is(await q()!==old,'карточка не пошла дальше после настроек');
// настройка меняет карточку, на которую ещё не ответили
is(await p.locator('.ipa').count()===1,'нет транскрипции');await p.click('#gear');await p.click('.option:has-text("Транскрипция")');await p.click('#back');is(await p.locator('.ipa').count()===0,'транскрипция не спряталась');
is(/^A1/.test(await title()),'название набора '+await title());await p.click('#back');is(await title()==='Основные слова','из карточек не в раздел');
// игры: часы стоят
for(const [name,start] of [['Найди пару','game()'],['Верно или нет','quizGame()'],['Собери слово','spellGame()']]){await p.evaluate(start);is(await title()===name,'название игры '+await title());await shot('g'+name.length);const t=()=>p.locator('.time').first().innerText(),s=await t(),html=await ev(()=>app.querySelector('.stats+*').innerHTML);await p.click('#gear');await pause(2300);await p.click('#back');const n=await t(),d=n.split(':').at(-1)-s.split(':').at(-1);is(Math.abs(d)<=1||Math.abs(d)===59,`часы шли ${name} ${s} ${n}`);is(html===await ev(()=>app.querySelector('.stats+*').innerHTML),'игра изменилась '+name);await pause(1300);is(await t()!==n||name!=='Найди пару','часы не пошли снова')}
await p.click('#back');await p.click('#back');is(await title()==='Мини-игры','из игры '+await title());await p.click('#back');await p.click('#back');is(!await p.locator('#back').isVisible(),'не дошли до главного');
await p.click('button:has-text("Уроки")');await p.click('button:has-text("Грамматика")');await p.click('.lesson >> nth=4');is(await title()==='Урок 5','название урока '+await title());await shot(7);await p.click('.start');await shot(8);await p.click('#back');is(await title()==='Урок 5','из упражнений');
// сброс прогресса ведёт на главный, старых чисел не остаётся
await p.click('#gear');const r=p.locator('#panel button').last();await r.click();await r.click();await p.click('#back');is(await p.locator('footer').isVisible()&&!await p.locator('#back').isVisible(),'после сброса не главный');
console.log('настройки и «Назад» проверены');await b.close()})().catch(e=>{console.log('ERR',e.message);process.exit(1)})
