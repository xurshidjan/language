// Чего не должно быть в обычной версии: списка слов с ошибками, флажков, раздела «Уроки». Находка: код выхода 1
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let bad=0;
for(const u of['test/','']){const p=await b.newPage({viewport:{width:360,height:740}});p.on('pageerror',e=>{bad=1;console.log('ERR',e.message)});await p.route('**telegram.org/**',r=>r.abort());await p.route('**firebasedatabase**',r=>r.abort());await p.goto('http://127.0.0.1:8124/language/'+u);await p.waitForSelector('footer');
const r=await p.evaluate(async()=>{const l=wordStats.en={};[...allPairs().keys()].slice(0,60).forEach(i=>l[i]=[1,0]);settings.auto=false;const r={};
const S={menu,wordsScreen,projectScreen,settingsScreen,gamesScreen,раздел:()=>levelsScreen('📘'),карточка:()=>start(partsOf('📘')[0]),повтор:()=>review([...allPairs().values()].slice(0,5)),настройка:()=>gameSetup(),пары:()=>game(),собери:()=>spellGame(),верно:()=>quizGame(),вставь:()=>fillGame(),память:()=>memoryGame()};
for(const k in S){S[k]();await new Promise(r=>setTimeout(r,400));r[k]=document.querySelectorAll('.report').length+/ошибками/.test(app.innerText)+app.innerText.includes(lessonsText[native])}return r});
console.log(u||'обычная',JSON.stringify(r));if(!u&&Object.values(r).some(Boolean))bad=1;if(u&&!Object.values(r).some(Boolean)){bad=1;console.log('в тесте ничего не найдено: проверка сломана')}}
await b.close();console.log(bad?'ПЛОХО: не переносить в main':'обычная версия чистая');process.exit(bad)})()
