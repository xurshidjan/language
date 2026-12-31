// «Проверка озвучки» (только тест): список совпадает с папкой audio/, играет та запись, ответы сохраняются и копируются
const {chromium}=require('playwright'),fs=require('fs');const o=process.argv[2];(async()=>{const b=await chromium.launch();const is=(ok,t)=>{if(!ok)console.log('ERR',t)};
const open=async(u,w=360,h=740)=>{const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:2});p.setDefaultTimeout(9000);p.on('pageerror',e=>console.log('ERR',e.message));await p.route('**telegram.org/**',r=>r.abort());await p.route('**firebasedatabase**',r=>r.abort());await p.goto('http://127.0.0.1:8124/language/'+u);await p.waitForSelector('footer');return p};
const plainPage=await open('');is(!await p0(plainPage),'раздел виден в обычной версии');async function p0(p){return p.locator('button:has-text("Проверка озвучки")').count()}
const p=await open('test/');const asked=[];p.on('response',r=>{const x=decodeURIComponent(r.url());if(/\.mp3/.test(x))asked.push(r.status()+' '+x.replace(/.*language\//,''))});
await p.screenshot({path:o+'/A0.png'});await p.click('button:has-text("Проверка озвучки")');await p.waitForSelector('.pick .flag');await p.screenshot({path:o+'/A1.png'});
const keys=await p.evaluate(()=>AUDIO.map(([v,l])=>audioList(v,l).map(x=>[x.key,!!x.text&&!!x.own])).flat());
const files=[];for(const v of ['ru','uz','tr','en','en-US','zh'])for(const d of [v,'phrases/'+v])for(const f of fs.readdirSync('audio/'+d))files.push(d+'/'+f.slice(0,-4));
const K=new Set(keys.map(k=>k[0])),F=new Set(files);console.log('записей в разделе',K.size,'в папке',F.size);is(![...K].some(k=>!F.has(k)),'нет файла '+[...K].filter(k=>!F.has(k)).slice(0,5));is(![...F].some(k=>!K.has(k)),'нет в разделе '+[...F].filter(k=>!K.has(k)).slice(0,5));is(keys.every(k=>k[1]),'пустой текст');
const fixed=JSON.parse(fs.readFileSync('data/audio-fixed.json'));is(Object.keys(fixed).every(k=>K.has(k)),'исправленной нет в списке');
await p.click('.pick:has-text("Русский")');is(await p.locator('.rows li').count()===50,'первые 50');await p.locator('.volume-2').first().click();await p.locator('.volume-2').nth(1).click();
await p.locator('.tool.check').first().click();await p.locator('.tool.x').nth(1).click();await p.locator('.note:visible').fill('тихо');await p.screenshot({path:o+'/A2.png'});
await p.click('button:has-text("Показать ещё")');is(await p.locator('.rows li').count()===91,'русских '+await p.locator('.rows li').count());
await p.click('button:has-text("Все записи")');await p.fill('.find','жара');is(await p.locator('.rows li').count()>=1,'поиск');
await p.click('#back');is(/Проверено: 2/.test(await p.locator('.pick:has-text("Русский")').innerText()),'счёт');await p.screenshot({path:o+'/A3.png'});
await p.evaluate(()=>{window.copied='';copyText=async t=>{copied=t;return true}});await p.click('button:has-text("Копировать")');const t=await p.evaluate(()=>copied);is(/Есть ошибка: 1\nru\/\S+ \| тихо/.test(t)&&/Хорошо: 1\nru: \S+/.test(t),'ответ '+t);
await p.reload();await p.waitForSelector('footer');is(await p.evaluate(()=>Object.keys(audioMarks).length===2),'не сохранилось');await p.waitForTimeout(300);is(asked.length===2&&asked.every(x=>/^20[06] audio\/ru\//.test(x)),'звук '+asked);
for(const [w,h,z] of [[320,568,100],[390,844,140]]){const q=await open('test/',w,h);const r=await q.evaluate(async z=>{settings.scale=z;applyTheme();await audioScreen();const D=document.documentElement,bad=[];const look=k=>{if(D.scrollWidth>D.clientWidth)bad.push('шире '+k)};look('языки');for(const [v,l,n] of AUDIO)for(const all of [false,true]){audioVoice(v,l,n,all);look(v+all)}app.querySelector('.tool.x').click();look('поле');return bad},z);is(!r.length,r.join('; '))}
const c=await open('test/');await c.evaluate(async()=>{await audioScreen();audioVoice('zh','zh','Китайский')});await c.screenshot({path:o+'/A4.png'});
console.log('проверка озвучки работает');await b.close()})().catch(e=>{console.log('ERR',e.message);process.exit(1)})
