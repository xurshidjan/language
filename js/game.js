// Общее для мини-игр: список игр, настройка, секундомер, лучшие результаты.
// Ниже игра «Найди пару»: слева слова на родном языке, справа на изучаемом.
// Найденная пара исчезает, на освободившиеся места приходят новые слова.
const gameText={ru:'Найди пару',en:'Match pairs',uz:'Juftini top',tr:'Eşini bul'};
const learnedText={ru:'Изучено слов',en:'Words learned',uz:'O‘rganilgan so‘zlar',tr:'Öğrenilen kelime'};
const gamesText={ru:'Мини-игры',en:'Mini-games',uz:'Mini o‘yinlar',tr:'Mini oyunlar'};
const ruWords=n=>n===1?'слово':n<5?'слова':'слов';
const lockedText={
  ru:n=>`Закрыто: выучите ещё ${n} ${ruWords(n)}`,
  en:n=>`Locked: learn ${n} more word${n===1?'':'s'}`,
  uz:n=>`Yopiq: yana ${n} ta so‘z o‘rganing`,
  tr:n=>`Kilitli: ${n} kelime daha öğrenin`
};
// «Собери слово»: подходят не все изученные слова
const fitText={ru:'Подходит слов',en:'Suitable words',uz:'Mos so‘zlar',tr:'Uygun kelime'};
const lettersText={ru:'из 3–12 букв',en:'(3–12 letters)',uz:'(3–12 harfli)',tr:'(3–12 harfli)'};
const howText={
  ru:n=>`В играх только изученные слова. Игра откроется, когда вы верно ответите хотя бы на ${n} разных слов в карточках.`,
  en:n=>`Games use only words you have learned. The game opens once you answer at least ${n} different words correctly in the cards.`,
  uz:n=>`O‘yinlarda faqat o‘rganilgan so‘zlar bo‘ladi. Kartochkalarda kamida ${n} ta turli so‘zga to‘g‘ri javob bersangiz, o‘yin ochiladi.`,
  tr:n=>`Oyunlarda yalnızca öğrenilen kelimeler vardır. Kartlarda en az ${n} farklı kelimeyi doğru yanıtladığınızda oyun açılır.`
};
const foundText={ru:'Найдено пар',en:'Pairs found',uz:'Topilgan juftlar',tr:'Bulunan çift'};
const spellText={ru:'Собери слово',en:'Build the word',uz:'So‘z tuzing',tr:'Kelimeyi kur'};
const spelledText={ru:'Собрано слов',en:'Words built',uz:'Tuzilgan so‘zlar',tr:'Kurulan kelime'};
const againText={ru:'Повторить',en:'Play again',uz:'Takrorlash',tr:'Tekrar oyna'};
const startText={ru:'Начать',en:'Start',uz:'Boshlash',tr:'Başla'};
const sizeText={ru:'Слов в игре',en:'Words per game',uz:'O‘yindagi so‘zlar',tr:'Oyundaki kelime'};
const rowsText={ru:'Слов в столбце',en:'Words per column',uz:'Ustundagi so‘zlar',tr:'Sütundaki kelime'};
const allText={ru:'Все слова',en:'All words',uz:'Barcha so‘zlar',tr:'Tüm kelimeler'};
const timeText={ru:'Время',en:'Time',uz:'Vaqt',tr:'Süre'};
const bestText={ru:'Лучшее время',en:'Best times',uz:'Eng yaxshi vaqtlar',tr:'En iyi süreler'};
const recordText={ru:'Новый рекорд!',en:'New record!',uz:'Yangi rekord!',tr:'Yeni rekor!'};
const ROWS=6;  // столько изученных слов нужно, чтобы игра открылась
const GAME_SIZES=Array.from({length:19},(_,i)=>20+i*10);  // 20, 30 ... 200, ещё есть «Все слова»
const GAME_ROWS=[6,7,8,9,10];
// Изученное слово: на него хоть раз ответили верно, и последний ответ не был ошибкой
function learnedWords(){
  const list=wordStats[target]||{},bad=errors[target]||{};
  return [...allPairs().values()].filter(([,,id])=>list[id]?.[0]>0&&bad[id]?.n!==0);
}
// Игры: новую добавляйте сюда. words: какие изученные слова подходят, play: запуск,
// size: где в настройках хранится число слов, best: приставка к ключу лучших результатов
const GAMES={
  pairs:{icon:'puzzle',name:gameText,found:foundText,words:learnedWords,play:()=>game(),size:'gameSize',best:'',rows:true},
  spell:{icon:'whole-word',name:spellText,found:spelledText,words:()=>spellWords(),play:()=>spellGame(),size:'spellSize',best:'spell@',fit:true}
};
// кнопка с подписью; закрытая показывает замок и сколько слов осталось выучить
function gameEntry(name,text,open,screen,n=learnedWords().length,fit){
  const b=el('button','','named'),box=document.createElement('span'),row=document.createElement('small');
  box.textContent=text;row.className='amount';
  row.textContent=n<ROWS?lockedText[native](ROWS-n)+(fit?' '+lettersText[native]:''):`${(fit?fitText:learnedText)[native]}: ${n}`;
  box.append(row);b.append(icon(name),box);
  if(n<ROWS){const l=icon('lock');l.classList.add('lock');b.append(l);b.classList.add('locked')}
  if(open||n>=ROWS)b.onclick=screen;else b.disabled=true;
  return n>=ROWS;
}
const gamesButton=()=>gameEntry('gamepad-2',gamesText[native],true,gamesScreen);
// Экран «Мини-игры»: список игр берётся из GAMES
function gamesScreen(){
  stopAll();app.textContent='';scrollTo(0,0);
  withIcon(el('h1',gamesText[native]),'gamepad-2');
  const ready=Object.values(GAMES).map(g=>gameEntry(g.icon,g.name[native],false,()=>gameSetup(g),g.words().length,g.fit));
  if(ready.includes(false)){
    el('p',howText[native](ROWS),'hint');
    continueButton();
  }
  backTo(wordsScreen);
}
// Лучшие результаты: best['игра@родной>изучаемый'][сколько слов было в игре]=[миллисекунды], от лучшего к худшему
const TOP=5;
const bestKey=g=>g.best+native+'>'+target;
const bestTimes=(g,n)=>[best[bestKey(g)]?.[n]??[]].flat();  // до версии 10.7 хранилось одно число
const bestOf=(g,n)=>bestTimes(g,n)[0];
// список лучших результатов; mark: номер строки, которую выделить
function showBest(g,n,mark){
  const list=bestTimes(g,n);
  withIcon(el('p',bestText[native]+(list.length?'':': –'),'best'),'trophy');
  if(!list.length)return;
  const ol=el('ol','','top');
  list.forEach((ms,i)=>{
    const li=document.createElement('li');li.textContent=clock(ms,true);
    if(i===mark)li.className='mine';
    ol.append(li);
  });
}
function clock(ms,exact){
  const s=Math.floor(ms/1000),t=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
  return exact?t+(native==='en'?'.':',')+Math.floor(ms%1000/100):t;
}
// сколько слов будет в игре: выбранное число, а если столько ещё не изучено, то все
function gameSize(g,n=g.words().length){
  const v=settings[g.size];
  return GAME_SIZES.includes(v)&&v<=n?v:n;
}
// Окно настройки перед игрой
function gameSetup(g=GAMES.pairs){
  stopAll();app.textContent='';scrollTo(0,0);
  const n=g.words().length;
  if(n<ROWS){gamesScreen();return}
  withIcon(el('h1',g.name[native]),g.icon);
  const size=gameSize(g,n),all=`${allText[native]} (${n})`;
  const rows=GAME_ROWS.includes(settings.gameRows)?settings.gameRows:GAME_ROWS[0];
  const withBest=(text,k)=>bestOf(g,k)?`${text} · ${clock(bestOf(g,k),true)}`:text;
  const option=(label,text,items,value,key)=>{
    const b=el('button',label,'option'),v=document.createElement('span');v.textContent=text;b.append(v);
    b.onclick=()=>choose(label,items,value,x=>{settings[key]=x;store('settings',settings);gameSetup(g)});
  };
  const fixed=size===settings[g.size];
  option(sizeText[native],fixed?size:all,
    [...GAME_SIZES.filter(k=>k<=n).map(k=>({value:k,text:withBest(String(k),k)})),{value:'all',text:withBest(all,n)}],fixed?size:'all',g.size);
  if(g.rows)option(rowsText[native],rows,GAME_ROWS.map(k=>({value:k,text:String(k)})),rows,'gameRows');
  const b=withIcon(el('button',startText[native],'start'),'play');b.onclick=g.play;
  showBest(g,size);
  backTo(gamesScreen);
}
// Верхняя строка игры: секундомер, сколько осталось, ошибки. board: пока он на экране, часы идут
function gameStatus(status,board,values){
  // секундомер стоит, пока приложение свёрнуто
  let spent=0,since=performance.now(),shown='';
  const time=()=>spent+(since===null?0:performance.now()-since);
  const onHide=()=>{
    if(document.hidden){spent=time();since=null}else if(since===null)since=performance.now();
  };
  document.addEventListener('visibilitychange',onHide);
  const show=()=>{
    const {left,mistakes}=values();
    status.textContent='';shown=clock(time());
    [['timer','time',shown],['layers','',left],['x','no',`${statText[native][2]} ${mistakes}`]].forEach(([name,cls,t])=>{
      const x=document.createElement('span');x.className=cls;x.textContent=t;status.append(withIcon(x,name));
    });
  };
  const tick=setInterval(()=>{
    if(!board.isConnected){clearInterval(tick);document.removeEventListener('visibilitychange',onHide);return}
    if(clock(time())!==shown)show();
  },200);
  show();
  return {time,show};
}
// Итог игры
function gameResult(g,size,mistakes,ms){
  const old=bestTimes(g,size),place=old.filter(x=>x<=ms).length,key=bestKey(g);
  old.splice(place,0,Math.round(ms));
  (best[key]=best[key]||{})[size]=old.slice(0,TOP);store('best',best);
  app.textContent='';scrollTo(0,0);
  withIcon(el('h1','','win'),'award').setAttribute('aria-label','OK');
  withIcon(el('p',`${g.found[native]}: ${size}`),'check');
  withIcon(el('p',`${statText[native][2]}: ${mistakes}`),'x');
  withIcon(el('p',`${timeText[native]}: ${clock(ms,true)}`),'timer');
  if(!place&&old.length>1)withIcon(el('p',recordText[native],'record'),'award');
  // «Повторить» сразу начинает игру с теми же настройками, «Назад» ведёт к настройкам
  if(g.words().length>=ROWS)withIcon(el('button',againText[native]),'rotate-ccw').onclick=g.play;
  reviewButton();
  showBest(g,size,place);
}
function game(){
  stopAll();app.textContent='';scrollTo(0,0);
  const size=gameSize(GAMES.pairs),queue=mix(learnedWords()).slice(0,size);
  const rows=Math.min(size,GAME_ROWS.includes(settings.gameRows)?settings.gameRows:GAME_ROWS[0]);
  let mistakes=0,found=0,chosen=[null,null];
  const status=el('div','','stats center'),board=el('div','',rows>8?'pairs many':'pairs');
  board.style.setProperty('--rows',rows);
  // cells[строка][сторона]: кнопка и слово на ней; сторона 0 родной язык, 1 изучаемый
  const cells=Array.from({length:rows},()=>[0,1].map(side=>{
    const b=document.createElement('button'),cell={b,side,word:null};
    b.lang=side?target:native;b.className='gone';b.onclick=()=>tap(cell);board.append(b);return cell;
  })).flat();
  const free=side=>cells.filter(c=>c.side===side&&!c.word);
  function fill(){
    const places=[mix(free(0)),mix(free(1))];
    while(places[0].length){
      // одинаковых слов и переводов на экране быть не должно, иначе верных пар станет две
      const seen=new Set(cells.filter(c=>c.word).flatMap(c=>[c.word[0],c.word[1]]));
      const i=queue.findIndex(w=>!seen.has(w[0])&&!seen.has(w[1]));
      if(i<0)break;
      const [word]=queue.splice(i,1);
      for(const side of [0,1]){
        const c=places[side].pop();c.word=word;c.b.textContent=word[side?0:1];c.b.className='new';
        c.b.style.fontSize=c.b.textContent.length>16?'16px':'';  // длинные переводы чуть мельче, чтобы строка не росла
      }
    }
  }
  function tap(c){
    if(!c.word||c.busy)return;
    const old=chosen[c.side];
    if(old)old.b.className='';
    chosen[c.side]=old===c?null:c;
    if(old===c)return;
    c.b.className='on';
    if(c.side&&settings.auto)say(c.word[0]);
    const pair=chosen;
    if(!pair[0]||!pair[1])return;
    chosen=[null,null];
    const good=pair[0].word===pair[1].word;
    for(const x of pair){x.busy=true;x.b.className=good?'ok':'no'}
    // ошибка: слово, к которому искали пару (его нажали первым), идёт в «Повторить ошибки»
    if(good)found++;else{mistakes++;remember(pair[1-c.side].word[2],false)}
    clockRow.show();
    const total=clockRow.time();
    setTimeout(()=>{
      if(!board.isConnected)return;  // из игры уже вышли
      for(const x of pair){x.busy=false;if(good){x.word=null;x.b.className='gone'}else if(!chosen.includes(x))x.b.className=''}
      if(!good)return;
      if(found===size)gameResult(GAMES.pairs,size,mistakes,total);else fill();  // на место найденной пары сразу приходит новая
    },good?150:600);
  }
  fill();
  const clockRow=gameStatus(status,board,()=>({left:size-found,mistakes}));
  backTo(()=>gameSetup());
}
