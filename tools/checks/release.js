// Обычная версия перед переносом. Находка: код выхода 1
// 1. Чего в ней не должно быть, ни с английским, ни с китайским: списка слов с ошибками, флажков, раздела «Уроки»
// 2. Запись есть у каждого слова на каждой паре языков, британская и американская, и берётся из нужной папки. В тесте так же, и ещё фразы
const {chromium}=require('playwright'),fs=require('fs');(async()=>{const b=await chromium.launch();let bad=0;
const open=async(u,list='[]')=>{const p=await b.newPage({viewport:{width:360,height:740}});p.asked=[];p.on('request',r=>p.asked.push(r.url()));p.on('pageerror',e=>{bad=1;console.log('ERR',e.message)});await p.route('**telegram.org/**',r=>r.abort());await p.route('**firebasedatabase**',r=>r.abort());await p.route('**/audio/list.json',r=>r.fulfill({body:list}));await p.goto('http://127.0.0.1:8124/language/'+u);await p.waitForSelector('footer');return p};
const screens=async(u,lang)=>{const p=await open(u);
const r=await p.evaluate(async lang=>{await loadChinese();native='ru';target=lang;const l=wordStats[lang]={};[...allPairs().keys()].slice(0,60).forEach(i=>l[i]=[1,0]);settings.auto=false;const r={};
const S={menu,wordsScreen,projectScreen,settingsScreen,gamesScreen,раздел:()=>levelsScreen('📘'),карточка:()=>start(partsOf('📘')[0]),повтор:()=>review([...allPairs().values()].slice(0,5)),настройка:()=>gameSetup(),пары:()=>game(),собери:()=>spellGame(),верно:()=>quizGame(),вставь:()=>fillGame(),память:()=>memoryGame()};
for(const k in S){S[k]();await new Promise(r=>setTimeout(r,400));r[k]=document.querySelectorAll('.report').length+/ошибками|озвучки/.test(app.innerText)+app.innerText.includes(lessonsText[native])}return r},lang);
console.log(u||'обычная',lang,JSON.stringify(r));if(!u&&Object.values(r).some(Boolean))bad=1;if(u&&!Object.values(r).some(Boolean)){bad=1;console.log('в тесте ничего не найдено: проверка сломана')}await p.close()};
const sounds=async u=>{const mine=['en/dog','zh/你好','phrases/ru/greet-01'],p=await open(u,JSON.stringify(mine));  // эти три будто бы новые, их слышно только в тесте
const got=await p.evaluate(async()=>{await loadChinese();const got=new Set();playFile=(files,done)=>{got.add(files[0]);done?.()};
for(const a of['british','american'])for(const n in langs)for(const t in studied)if(n!==t){settings.accent=a;native=n;target=t;for(const w of allPairs().values()){say(voiced(w));say(w[1],native)}if(TEST){await phrasesScreen();for(const x of allPhrases())sayPhrase(x)}}
return[...got].map(decodeURIComponent)});
const wrong=got.filter(x=>{const [,up,name]=x.match(/^(\.\.\/)?audio\/(.+)\.mp3$/)||[];return !name||!fs.existsSync(`audio/${name}.mp3`)||!!up!==(!!u&&!mine.includes(name))}),least=u?44000:34000;
if(!u&&p.asked.some(x=>x.includes('list.json')))wrong.push('обычная версия спрашивает список новых записей');
console.log(u||'обычная','записей',got.length,wrong.length?`ОШИБОК ${wrong.length}: ${wrong.slice(0,9).join(', ')}`:'все на месте');if(wrong.length||got.length<least)bad=1;await p.close()};
await Promise.all([screens('test/','en'),screens('test/','zh'),screens('','en'),screens('','zh')]);await Promise.all([sounds('test/'),sounds('')]);
await b.close();console.log(bad?'ПЛОХО: не переносить в main':'обычная версия чистая');process.exit(bad)})().catch(e=>{console.log('ERR',e.message);process.exit(1)})
