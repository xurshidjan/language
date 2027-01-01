// «Назад» и полоса вверху на всех экранах: куда ведёт, на то же ли место, ждёт ли экран под настройками, что при медленной сети и повороте.
// node back.js папка [часть названия]: только эти проверки
const {chromium}=require('playwright');const only=process.argv[3]||'';
const slow=ms=>async r=>{await new Promise(x=>setTimeout(x,ms));await r.continue().catch(()=>{})},btn=t=>`#app button:has-text("${t}")`;
const W='h1 button:has-text("Слова")',U='h1 button:has-text("Уроки")',NGSL=[W,btn('Самые нужные'),btn('Основные слова')],sets='#app button:has(.stats)';
async function open(b,{u='test/',w=360,h=740,z=100,routes=[],start=true}={}){
  const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true}),p=await c.newPage();
  p.setDefaultTimeout(6000);p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  for(const [m,f] of [['**telegram.org/**',r=>r.abort()],['**firebasedatabase**',r=>r.abort()],['**/audio/**',r=>r.abort()],...routes])await p.route(m,f);
  await p.goto('http://127.0.0.1:8124/language/'+u);
  p.title_=()=>p.evaluate(()=>backButton.hidden?'':backButton.querySelector('span').textContent);p.y=()=>p.evaluate(()=>Math.round(scrollY));
  let last=0;p.back=async()=>{await p.waitForTimeout(Math.max(0,320-(Date.now()-last)));await p.tap('#back');last=Date.now()};  // чаще человек не нажимает
  p.home=async()=>{for(let i=0;i<9&&await p.title_();i++)await p.back()};
  p.go=async(...path)=>{await p.home();for(const s of path)await p.tap(s)};
  p.html=()=>p.evaluate(()=>{const c=app.cloneNode(true);c.querySelectorAll('.time,.online').forEach(e=>e.remove());return c.innerHTML});
  p.set=o=>p.evaluate(o=>{Object.assign(settings,o);store('settings',settings);applyTheme()},o);
  // 60 изученных слов, без окна новостей и без звука
  if(start){await p.waitForSelector('footer');await p.evaluate(z=>{Object.assign(settings,{news:VERSION,auto:false,scale:z});store('settings',settings);applyTheme();const l=wordStats.en={};[...allPairs().keys()].slice(0,60).forEach(i=>l[i]=[1,0]);store('wordStats',wordStats);document.querySelectorAll('dialog').forEach(d=>d.remove());menu()},z)}
  return p;
}
const answer=async(p,ok)=>{await p.evaluate(()=>{const w=app.querySelector('.word').textContent,x=[...allPairs().values()].filter(q=>q[0]===w).map(q=>q[1]),all=[...app.querySelectorAll('.word~button:not(.say,.onward)')],yes=all.find(b=>x.includes(b.textContent));yes.dataset.t='yes';all.filter(k=>k!==yes).at(-1).dataset.t='no'});await p.tap(ok?'[data-t=yes]':'[data-t=no]')};
const mistakes=(p,kind)=>p.evaluate(kind=>{const l=errors[target]={};[...allPairs().values()].filter(w=>/^[a-z]{3,8}$/.test(w[0])).slice(5,8).forEach(w=>l[w[2]]={n:0,t:Date.now()-1e3,...kind&&{[kind]:1}})},kind);
const T={},O={};
// Дерево экранов. name: какой должна быть надпись, tap: что нажать, wait: чего ждать, kids: что открывается отсюда, first: что сделать на экране, прежде чем идти глубже
const nth=(s,n)=>p=>p.locator(s).nth(n).tap(),game=name=>({name,tap:btn(name),wait:'.start',kids:[{name,tap:'.start',wait:'.stats',play:true}]});
const tree=test=>[
  {name:'Слова',tap:W,kids:[{name:/./,tap:btn('Продолжить'),wait:'.word'},
    {name:'Самые нужные слова',tap:btn('Самые нужные'),kids:['Основные слова','Слова о фитнесе'].map(name=>({name,tap:btn(name),kids:[{name:/./,tap:nth(sets,9),wait:'.word'}]}))},
    {name:'Мини-игры',tap:btn('Мини-игры'),kids:['Найди пару','Собери слово','Верно или нет','Вставь слово','Память'].map(game)},
    ...test?[{name:'Слова с ошибками',tap:btn('Слова с ошибками')}]:[]]},
  ...test?[{name:'Уроки',tap:U,kids:[
    {name:'Грамматика',tap:btn('Грамматика'),kids:[
      {name:'Грамматика Debira',tap:btn('Debira'),wait:'.lesson',kids:[{name:'Урок 40',tap:nth('.lesson',39),wait:'.start',kids:[{name:'Урок 40',tap:'.start',wait:'.task'}]}]},
      ...[['Alhamami',5,'Урок 6.1'],['Goold Brown',1,'Урок 12']].map(([book,part,name])=>({name:'Грамматика '+book,tap:btn(book),wait:'.fold',first:async p=>{await nth('.fold',part)(p);await p.waitForTimeout(500)},kids:[{name,tap:nth('.lesson:visible',0),wait:'.start',kids:[{name,tap:'.start',wait:'.task'}]}]}))]},
    {name:'Разговорник',tap:btn('Разговорник'),wait:'.fold',first:async p=>{for(const i of [6,2]){await nth('.fold',i)(p);await p.waitForTimeout(500)}},kids:[{name:'Аптека',tap:btn('Аптека'),wait:'.rows'},{name:'Избранное',tap:btn('Избранное'),wait:'.hint'}]}]},
  {name:'Проверка озвучки',tap:btn('Проверка озвучки'),wait:'.pick',kids:[{name:'Китайский',tap:btn('Китайский'),wait:'.rows'}]}]:[]];
for(const [u,w,h,z] of [['test/',360,740,100],['test/',320,568,140],['',360,740,100]]){
  const title=`все экраны, ${u?'тест':'обычная версия'} ${w} ${z}%`;O[title]={u,w,h,z};
  T[title]=async(p,err)=>{
    const icons=()=>p.evaluate(()=>['gear','sound','theme'].map(i=>{const r=document.getElementById(i).getBoundingClientRect();return Math.round(r.left)+','+Math.round(r.top)}).join()),place=await icons();let n=0;
    // открыть экран, всё на нём проверить, зайти глубже и вернуться; ответ: на каком месте оставили прошлый экран
    const walk=async(x,from)=>{
      await p.evaluate(()=>app.addEventListener('click',()=>{window.left=Math.round(scrollY)},{capture:true,once:true}));
      if(typeof x.tap==='string')await p.locator(x.tap).first().tap();else await x.tap(p);
      if(x.wait)await p.locator(x.wait).first().waitFor();
      const left=await p.evaluate(()=>window.left),at=`${from} / ${x.name}`,t=await p.title_();n++;
      if(x.name instanceof RegExp?!t:t!==x.name)err(`${at}: надпись «${t}»`);if(await p.y())err(at+': открылся не с начала');
      await p.evaluate(()=>scrollTo(0,120));const y=await p.y(),html=await p.html();if(await icons()!==place)err(at+': значки сдвинулись');
      await p.tap('#gear');if(await p.title_()!=='Настройки')err(at+': настройки');await p.back();
      if(await p.title_()!==t||await p.y()!==y||!x.play&&await p.html()!==html)err(at+': после настроек другой экран или место');
      await x.first?.(p);
      for(const k of x.kids||[]){
        const was=await walk(k,at),now=await p.title_(),y=await p.y();
        if(now!==t)throw Error(`«Назад» из «${k.name}» ведёт в «${now}», а пришли из «${t}»`);if(Math.abs(was-y)>2)err(`«Назад» из «${k.name}» в «${t}»: место ${was} → ${y}`);
      }
      await p.back();return left;
    };
    for(const x of tree(u)){await walk(x,'Главный');if(await p.title_())err('не вернулись на главный из '+x.name)}
    return 'экранов '+n;
  };
}
T['итог карточек, следующие и повтор']=async(p,err)=>{for(const name of ['','Следующие карточки','Повторить']){
  await p.go(...NGSL);await p.evaluate(()=>app.addEventListener('click',()=>{window.left=scrollY},{capture:true,once:true}));await p.locator(sets).nth(9).tap();const y=await p.evaluate(()=>window.left);
  await p.evaluate(()=>{const part=partsWith(sortOf(topic),sizeOf(topic),current).find(x=>x.key===topic);play(part.pool,[part.words[0]],0,0)});await answer(p,true);await p.waitForTimeout(400);await p.tap('.onward');await p.locator('.win').waitFor();
  if(!/^A1 · 10$/.test(await p.title_()))err('название итога '+await p.title_());if(name){await p.tap(btn(name));await p.locator('.word').waitFor()}
  await p.back();if(await p.title_()!=='Основные слова'||Math.abs(await p.y()-y)>2)err(`${name||'итог'}: ведёт в «${await p.title_()}», место ${y} → ${await p.y()}`)}};
T['повтор ошибок из «Слов», из игр и с итога игры']=async(p,err)=>{
  for(const [kind,from,path] of [['','Слова',[W]],['s','Мини-игры',[W,btn('Мини-игры')]],['f','Мини-игры',[W,btn('Мини-игры')]]]){await p.home();await mistakes(p,kind);await p.go(...path,btn('Повторить ошибки'));if(await p.title_()!=='Повторить ошибки')err('название '+await p.title_());await p.back();if(await p.title_()!==from)err(`${kind}: ведёт в «${await p.title_()}», а пришли из «${from}»`)}
  for(const [k,name,kind] of [['pairs','Найди пару',''],['memory','Память',''],['spell','Собери слово','s'],['fill','Вставь слово','f']]){
    await p.home();await mistakes(p,kind);await p.go(W,btn('Мини-игры'),btn(name),'.start');await p.evaluate(k=>{const g=GAMES[k];gameResult(g,20,k==='memory'?12.0003:65000,[['check','итог']])},k);
    const html=await p.html(),top=await p.evaluate(()=>JSON.stringify(best));await p.tap(btn('Повторить ошибки'));await p.back();if(await p.title_()!==name||await p.html()!==html)err(name+': из повтора ошибок не на итог игры');if(await p.evaluate(()=>JSON.stringify(best))!==top)err(name+': результат записан дважды');
    await p.back();if(await p.title_()!==name||!await p.locator('.start').isVisible())err(name+': с итога не к настройке игры')}};
O['маленький экран: пауза после ответа и длинные ответы']={w:320,h:568,z:120};
T['маленький экран: пауза после ответа и длинные ответы']=async(p,err)=>{await p.set({explain:false});await p.go(...NGSL);await p.locator(sets).nth(2).tap();
  for(let i=0;i<2;i++){await p.evaluate(()=>scrollTo(0,1e5));const old=await p.locator('.word').innerText();await answer(p,false);await p.tap('#gear');await p.waitForTimeout(1700);if(!await p.locator('#panel').isVisible())err('настройки закрылись сами');await p.back();if(await p.locator('.word').innerText()===old||await p.y())err('новая карточка не с начала: '+await p.y())}
  await p.addStyleTag({content:'main *{overflow-wrap:normal!important;hyphens:manual!important}'});  // чтобы порванное слово было видно
  const r=await p.evaluate(async()=>{await loadChinese();const bad=[],frame=()=>new Promise(r=>requestAnimationFrame(r)),wide=()=>document.documentElement.scrollWidth>innerWidth||innerWidth>321||[...app.querySelectorAll('.word,.word~button:not(.say,.onward),.def p')].some(e=>e.scrollWidth>e.clientWidth+1);
    for(const [n,t] of [['ru','en'],['uz','ru'],['en','tr'],['ru','zh']]){native=n;target=t;Object.assign(settings,{explain:true,scale:140});applyTheme();await frame();
      const a=[...allPairs().values()],c=document.createElement('canvas').getContext('2d');c.font='100px system-ui';const most=s=>Math.max(...s.split(/[\s-]+/).map(x=>c.measureText(x).width)),top=(f,n)=>[...a].sort((x,y)=>f(y)-f(x)).slice(0,n),long=[...new Set([...top(x=>x[1].length,14),...top(x=>most(x[1]),8),...top(x=>most(x[0]),8)])];
      for(const x of long){await explain(x[2]);current='📘';topic='';play(long,[x,a[3]],0,0);if(wide())bad.push('шире экрана '+x[1]);
        const all=[...app.querySelectorAll('.word~button:not(.say,.onward)')],yes=all.find(q=>q.textContent===x[1]);scrollTo(0,1e5);all.filter(q=>q!==yes).at(-1).click();const g=yes.getBoundingClientRect(),top=bar.getBoundingClientRect().bottom,c=app.querySelector('.onward').getBoundingClientRect(),text=document.createRange();
        if(g.height<innerHeight-top&&(g.top<top-1||g.bottom>innerHeight+1))bad.push('верный ответ закрыт '+x[1]);for(const q of all){text.selectNodeContents(q);if([...text.getClientRects()].some(q=>q.right>c.left+1&&q.bottom>c.top+1&&q.top<c.bottom-1))bad.push('ответ под круглой кнопкой '+q.textContent)}
        await 0;await 0;await new Promise(r=>setTimeout(r,0));app.querySelector('.info').click();if(wide())bad.push('подробности шире экрана '+x[0]);stopAll()}}
    return bad});if(r.length)err(r.length+': '+r.slice(0,3).join('; '))};
O['медленная сеть']={routes:[['**/data/{grammar/*,syntax,brown,phrases*,audio-fixed,zh}.json',slow(1200)]]};
T['медленная сеть']=async(p,err)=>{for(const [path,name] of [[[U,btn('Грамматика'),btn('Debira')],'Грамматика Debira'],[[U,btn('Грамматика'),btn('Alhamami')],'Грамматика Alhamami'],[[U,btn('Разговорник')],'Разговорник'],[[btn('Проверка озвучки')],'Проверка озвучки']]){
  await p.go(...path);if(await p.title_()!==name)err(name+': при загрузке нет названия');await p.go(W);const html=await p.html();await p.waitForTimeout(1400);if(await p.html()!==html)err(name+': загрузилась поверх «Слов»')}
  await p.evaluate(()=>{for(const k in grammarRaw)delete grammarRaw[k]});await p.go(U,btn('Грамматика'),btn('Debira'),'#gear');await p.waitForTimeout(1400);if(!await p.locator('#panel').isVisible())err('настройки закрылись, когда загрузилась грамматика');await p.back();if(!await p.locator('.lesson').first().isVisible())err('после настроек нет уроков');
  const pick=async()=>{await p.home();await p.locator('.languages .pick').nth(1).tap();await p.tap('dialog .pick:has-text("中文")')};
  await p.evaluate(()=>{chinese={}});await pick();await p.go(W);await p.waitForTimeout(1400);if(await p.title_()!=='Слова'||await p.evaluate(()=>target)!=='en')err('китайский загрузился и увёл со «Слов»');
  await p.evaluate(()=>{chinese={}});await pick();await p.tap('#gear');await p.waitForTimeout(1400);if(await p.title_()!=='Настройки')err('настройки закрылись, когда загрузился китайский');await p.back();if(await p.evaluate(()=>target)!=='zh'||await p.title_())err('китайский не выбран')};
O['настройки до загрузки слов']={start:false,routes:[['**/data/ngsl.json',slow(1500)]]};
T['настройки до загрузки слов']=async(p,err)=>{await p.tap('#gear');await p.locator('#panel button').first().waitFor();await p.waitForTimeout(1900);if(!await p.locator('#panel').isVisible())err('закрылись сами');await p.back();if(!await p.locator('footer').isVisible()||await p.title_())err('нет главного экрана')};
O['нет сети при запуске']={start:false,routes:[['**/data/ngsl.json',r=>r.abort()]]};
T['нет сети при запуске']=async(p,err)=>{await p.locator('.start').waitFor();for(const i of ['gear','sound','theme'])if(!await p.locator('#'+i).isVisible())err('нет значка '+i);await p.tap('#gear');await p.back();if(!await p.locator('.start').isVisible())err('после настроек нет «Попробовать ещё раз»')};
T['двойное нажатие']=async(p,err)=>{const twice=async()=>{const r=await p.evaluate(()=>{const b=backButton.getBoundingClientRect();return [b.left+14,b.top+22]});await p.waitForTimeout(320);await p.touchscreen.tap(...r);await p.waitForTimeout(90);await p.touchscreen.tap(...r)};
  await p.go(...NGSL);await twice();if(await p.title_()!=='Самые нужные слова')err('из раздела в '+await p.title_());await p.tap('#gear');await twice();if(await p.title_()!=='Самые нужные слова')err('из настроек в '+await p.title_())};
T['группы, поворот экрана и длинные названия']=async(p,err)=>{
  await p.go(...NGSL);await p.locator('.sorts button').nth(2).tap();const group=p.locator('#app>button:not(:has(.stats .n))').last(),name=(await group.innerText()).split('\n')[0].trim();await group.scrollIntoViewIfNeeded();const y=await p.y();await group.tap();const last=p.locator(sets).last();await last.scrollIntoViewIfNeeded();const y1=await p.y();await last.tap();if(!(await p.title_()).startsWith(name))err('карточка '+await p.title_());
  await p.back();if(await p.title_()!==name||Math.abs(await p.y()-y1)>2)err(`в группу: «${await p.title_()}» ${y1} → ${await p.y()}`);await p.back();if(await p.title_()!=='Основные слова'||Math.abs(await p.y()-y)>2)err(`в раздел: «${await p.title_()}» ${y} → ${await p.y()}`);
  const cut=()=>p.evaluate(()=>{const s=backButton.querySelector('span');return s.scrollWidth>s.clientWidth+1||s.scrollHeight>s.clientHeight+2||backButton.getBoundingClientRect().right>gearButton.getBoundingClientRect().left+1});
  for(const z of [100,140])for(const n of ['ru','uz','tr','en']){await p.setViewportSize({width:740,height:360});await p.evaluate(([n,z])=>{native=n;target=n==='en'?'ru':'en';settings.scale=z;applyTheme();levelsScreen('🎓')},[n,z]);await p.setViewportSize({width:320,height:568});await p.waitForTimeout(80);if(await cut())err(`повернули: ${n} ${z}% ${await p.title_()}`);
    const r=await p.evaluate(()=>{settings.sort='cat';const bad=[];for(const name of order)if(wordsOf(name).length)for(const l of [titleOf(name),...groupsOf(name).map(g=>g.parts.at(-1).label)]){showBack(()=>{},l);const s=backButton.querySelector('span');if(s.scrollWidth>s.clientWidth+1||s.scrollHeight>s.clientHeight+2)bad.push(l)}settings.sort='freq';return bad});if(r.length)err(`не поместилось ${n} ${z}%: ${r.slice(0,3)}`)}};
(async()=>{const b=await chromium.launch(),names=Object.keys(T).filter(n=>n.includes(only));let i=0;
  const work=async()=>{while(i<names.length){const n=names[i++],bad=new Set(),from=Date.now(),p=await open(b,O[n]);let note='';try{note=await T[n](p,x=>bad.add(x))||''}catch(e){bad.add(e.message.split('\n')[0])}for(const e of p.errs)bad.add('ошибка страницы: '+e);console.log(`${bad.size?'✗':'✓'} ${n} ${note} (${Math.round((Date.now()-from)/1000)} с)`);for(const x of bad)console.log('ERR',x);await p.context().close()}};
  await Promise.all([1,2,3,4].map(work));await b.close()})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
