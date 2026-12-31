// Общее для мини-игр: список игр, настройка, секундомер, лучшие результаты.
// Ниже игра «Найди пару»: слева слова на родном языке, справа на изучаемом.
// Найденная пара исчезает, на освободившиеся места приходят новые слова.
// Верных пар на экране не больше двух, см. fill().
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
const pairsNote={
  ru:'На экране одновременно не больше двух верных пар. У остальных слов пара появится позже.',
  en:'There are never more than two correct pairs on the screen. The other words get their match later.',
  uz:'Ekranda bir vaqtda ko‘pi bilan ikkita to‘g‘ri juft bo‘ladi. Qolgan so‘zlarning jufti keyinroq chiqadi.',
  tr:'Ekranda aynı anda en fazla iki doğru çift bulunur. Diğer kelimelerin eşi daha sonra gelir.'
};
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
const PAIRS=2;  // «Найди пару»: сколько верных пар может быть на экране одновременно
// Изученное слово: на него хоть раз ответили верно, и последний ответ не был ошибкой
function learnedWords(){
  const list=wordStats[target]||{},bad=errors[target]||{};
  return [...allPairs().values()].filter(([,,id])=>list[id]?.[0]>0&&bad[id]?.n!==0);
}
// best у «Найди пару» был пустым до версии 11.2: тогда игра была легче, и те результаты сравнивать нельзя
// Игры: новую добавляйте сюда. words: какие изученные слова подходят, play: запуск,
// size: где в настройках хранится число слов, best: приставка к ключу лучших результатов
const GAMES={
  pairs:{icon:'puzzle',name:gameText,found:foundText,words:learnedWords,play:()=>game(),size:'gameSize',best:'pairs2@',rows:true,note:pairsNote},
  spell:{icon:'whole-word',name:spellText,found:spelledText,words:()=>spellWords(),play:()=>spellGame(),size:'spellSize',best:'spell@',fit:true,replay:true},
  // replay: ошибки исправляются так же, как в игре, поэтому повтор в «Мини-играх»
  // score: результат это очки, а не время; min: сколько изученных слов нужно, если не ROWS
  quiz:{icon:'list-checks',name:quizText,words:learnedWords,play:()=>quizGame(),best:'quiz@',score:true,min:QUIZ_MIN,note:quizNote},
  fill:{icon:'text-cursor-input',name:fillText,found:filledText,words:learnedWords,play:()=>fillGame(),size:'fillSize',best:'fill@',min:QUIZ_MIN,note:fillNote,replay:true},
  // options: свои строки настройки (возвращает ключ лучших результатов), show: как показать результат, title: заголовок списка
  memory:{icon:'brain',name:memoryText,words:()=>memoryWords(),play:()=>memoryGame(),get best(){return settings.memoryBacks==='same'?'memory1@':'memory2@'},
    fit:'short',note:memoryNote,options:memoryOptions,show:memoryResult,title:bestScoreText}
};
// кнопка с подписью; закрытая показывает замок и сколько слов осталось выучить
const needOf=g=>g.min||ROWS;
function gameEntry(name,text,open,screen,n=learnedWords().length,fit,need=ROWS){
  const b=el('button','','named'),box=document.createElement('span'),row=document.createElement('small');
  box.textContent=text;row.className='amount';
  row.textContent=n<need?lockedText[native](need-n)+(fit===true?' '+lettersText[native]:''):`${(fit?fitText:learnedText)[native]}: ${n}`;
  box.append(row);b.append(icon(name),box);
  if(n<need){const l=icon('lock');l.classList.add('lock');b.append(l);b.classList.add('locked')}
  if(open||n>=need)b.onclick=screen;else b.disabled=true;
  return n>=need;
}
const gamesButton=()=>gameEntry('gamepad-2',gamesText[native],true,gamesScreen);
// Экран «Мини-игры»: список игр берётся из GAMES
function gamesScreen(){
  stopAll();app.textContent='';scrollTo(0,0);
  const ready=Object.values(GAMES).map(g=>gameEntry(g.icon,g.name[native],false,()=>gameSetup(g),g.words().length,g.fit,needOf(g)));
  if(ready.includes(false)){
    el('p',howText[native](Math.min(...Object.values(GAMES).filter((g,i)=>!ready[i]).map(needOf))),'hint');
  }
  reviewButton(true,gamesScreen);
  backTo(wordsScreen,gamesText[native],gamesScreen);
}
// Лучшие результаты: best['игра@родной>изучаемый'][сколько слов было в игре]=[миллисекунды], от лучшего к худшему;
// у игр на очки best[...][секунд в игре]=[очки]
const TOP=5;
const bestKey=g=>g.best+native+'>'+target;
const bestTimes=(g,n)=>[best[bestKey(g)]?.[n]??[]].flat();  // до версии 10.7 хранилось одно число
const bestOf=(g,n)=>bestTimes(g,n)[0];
const showResult=(g,v)=>g.show?g.show(v):g.score?String(v):clock(v,true);
// список лучших результатов; mark: номер строки, которую выделить
function showBest(g,n,mark){
  const list=bestTimes(g,n);
  withIcon(el('p',(g.title||(g.score?bestScoreText:bestText))[native]+(list.length?'':': –'),'best'),'trophy');
  if(!list.length)return;
  const ol=el('ol','','top');
  list.forEach((ms,i)=>{
    const li=document.createElement('li');li.textContent=showResult(g,ms);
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
  if(n<needOf(g)){gamesScreen();return}
  let size;  // от чего зависит список лучших: число слов или секунд
  const rows=GAME_ROWS.includes(settings.gameRows)?settings.gameRows:GAME_ROWS[0];
  const withBest=(text,k)=>bestOf(g,k)?`${text} · ${showResult(g,bestOf(g,k))}`:text;
  const option=(label,text,items,value,key)=>{
    const b=el('button',label,'option'),v=document.createElement('span');v.textContent=text;b.append(v);
    b.onclick=()=>choose(label,items,value,x=>{settings[key]=x;store('settings',settings);gameSetup(g)});
  };
  if(g.options)size=g.options(option,withBest,n);
  else if(g.score){
    size=quizTime();
    option(quizTimeText[native],secondsText[native](size),QUIZ_TIMES.map(k=>({value:k,text:withBest(secondsText[native](k),k)})),size,'quizTime');
  }else{
    size=gameSize(g,n);
    const all=`${allText[native]} (${n})`,fixed=size===settings[g.size];
    option(sizeText[native],fixed?size:all,
      [...GAME_SIZES.filter(k=>k<=n).map(k=>({value:k,text:withBest(String(k),k)})),{value:'all',text:withBest(all,n)}],fixed?size:'all',g.size);
  }
  if(g.rows)option(rowsText[native],rows,GAME_ROWS.map(k=>({value:k,text:String(k)})),rows,'gameRows');
  if(g.note)el('p',g.note[native],'hint');
  const b=withIcon(el('button',startText[native],'start'),'play');b.onclick=g.play;
  showBest(g,size);
  backTo(gamesScreen,g.name[native],()=>gameSetup(g));
}
// Верхняя строка игры. values(мс от начала)=[[значок, класс, число, что это]]. board: пока он на экране, часы идут
function gameStatus(status,board,values,onTick){
  // часы стоят, пока приложение свёрнуто, открыты настройки или игра сама их остановила: hold(true)
  let held=false,spent=0,since=performance.now(),shown='';
  const time=()=>spent+(since===null?0:performance.now()-since);
  const onHide=()=>{
    if(away()){spent=time();since=null}else if(since===null&&!held)since=performance.now();
  };
  const hold=on=>{
    held=on;spent=time();since=on||away()?null:performance.now();
  };
  const events=['visibilitychange','away'];  // приложение свернули или открыли настройки
  for(const e of events)document.addEventListener(e,onHide);
  const show=()=>{
    const items=values(time()),text=items.join();
    if(text===shown)return;
    shown=text;status.textContent='';
    for(const [name,cls,value,label] of items){
      const x=document.createElement('span'),l=document.createElement('i');x.className=cls;
      if(label){l.textContent=label+' ';x.title=label;x.append(l)}
      x.append(value);status.append(withIcon(x,name));
    }
    if(status.lastChild.offsetTop>status.firstChild.offsetTop+4)status.classList.add('short');  // узкий экран: только значки и числа
  };
  const tick=setInterval(()=>{
    if(!board.isConnected){clearInterval(tick);for(const e of events)document.removeEventListener(e,onHide);return}
    show();onTick?.(time());
  },100);
  show();
  const add=ms=>{spent+=ms};  // штрафное время
  return {time,show,hold,add};
}
// строка для игр на время: секундомер, сколько осталось, ошибки
const raceStatus=(ms,left,mistakes)=>[['timer','time',clock(ms)],['layers','',left],['x','no',mistakes,statText[native][2]]];
const timeResult=(g,size,mistakes,ms)=>gameResult(g,size,Math.round(ms),[
  ['check',`${g.found[native]}: ${size}`],['x',`${statText[native][2]}: ${mistakes}`],['timer',`${timeText[native]}: ${clock(ms,true)}`]]);
// Итог игры. key: число слов или секунд, value: время в мс или очки, lines: строки итога [[значок, текст]], more: что ещё показать внизу
function gameResult(g,key,value,lines,more){
  const old=bestTimes(g,key),pair=bestKey(g);
  let place=-1;
  if(!g.score||value>0){  // ноль очков в лучшие не записываем
    place=old.filter(x=>g.score?x>=value:x<=value).length;
    old.splice(place,0,value);
    (best[pair]=best[pair]||{})[key]=old.slice(0,TOP);store('best',best);
  }
  const show=()=>{
    app.textContent='';scrollTo(0,0);
    withIcon(el('h1','','win'),'award').setAttribute('aria-label','OK');
    for(const [name,text] of lines)withIcon(el('p',text),name);
    if(!place&&old.length>1)withIcon(el('p',recordText[native],'record'),'award');
    // «Повторить» сразу начинает игру с теми же настройками, «Назад» ведёт к настройкам
    if(g.words().length>=needOf(g))withIcon(el('button',againText[native]),'rotate-ccw').onclick=g.play;
    reviewButton(!!g.replay,show);  // исправить ошибки этой игры, «Назад» оттуда ведёт сюда же
    showBest(g,key,place);
    more?.();
    backTo(()=>gameSetup(g),g.name[native]);
  };
  show();
}
function game(){
  stopAll();app.textContent='';scrollTo(0,0);
  const size=gameSize(GAMES.pairs),queue=mix(learnedWords()).slice(0,size);
  // если слов мало, строк меньше: иначе не хватит слов без пары
  const rows=Math.min(Math.floor(size/2)+1,GAME_ROWS.includes(settings.gameRows)?settings.gameRows:GAME_ROWS[0]);
  let mistakes=0,found=0,chosen=[null,null];
  const status=el('div','','stats center'),board=el('div','',rows>8?'pairs many':'pairs');
  board.style.setProperty('--rows',rows);
  // cells[строка][сторона]: кнопка и слово на ней; сторона 0 родной язык, 1 изучаемый
  const cells=Array.from({length:rows},()=>[0,1].map(side=>{
    const b=document.createElement('button'),cell={b,side,word:null};
    b.lang=side?langTag(target):native;b.className='gone';b.onclick=()=>tap(cell);board.append(b);return cell;
  })).flat();
  const free=side=>cells.filter(c=>c.side===side&&!c.word);
  const on=side=>cells.filter(c=>c.side===side&&c.word).map(c=>c.word);
  const single=side=>{const other=on(1-side);return on(side).filter(w=>!other.includes(w))};  // слова, чья пара ещё не пришла
  const put=(word,side)=>{
    const c=mix(free(side))[0];
    c.word=word;c.b.textContent=word[side?0:1];c.b.className='new';
    c.b.style.fontSize=c.b.textContent.length>16?'16px':'';  // длинные переводы чуть мельче, чтобы строка не росла
    if(side)addPinyin(c.b,word);
  };
  // новое слово; одинаковых слов и переводов на экране быть не должно, иначе верных пар станет больше
  const fresh=()=>{
    const shown=[...on(0),...on(1)],seen=new Set(shown.flatMap(w=>[w[0],w[1]]));
    const i=queue.findIndex(w=>!seen.has(w[0])&&!seen.has(w[1])&&!shown.some(x=>clash(x,w)));
    return i<0?undefined:queue.splice(i,1)[0];
  };
  // На экране одна или две верные пары (PAIRS), у остальных слов пара придёт позже.
  // Новое слово подходит к одному из старых, поэтому два новых рядом друг друга не выдают
  function fill(){
    let pairs=on(0).length-single(0).length;
    const want=queue.length&&on(0).length?1+Math.floor(Math.random()*PAIRS):PAIRS;  // в начале и в конце игры две
    while(pairs<want){
      const side=mix([0,1]).find(s=>free(s).length&&single(1-s).length);
      if(side!==undefined)put(mix(single(1-side))[0],side);
      else{
        const word=free(0).length&&free(1).length&&fresh();
        if(!word)break;
        put(word,0);put(word,1);
      }
      pairs++;
    }
    for(const side of mix([0,1]))while(free(side).length){
      const word=fresh();
      if(!word)break;
      put(word,side);
    }
  }
  function tap(c){
    if(!c.word||c.busy)return;
    const old=chosen[c.side];
    if(old)old.b.className='';
    chosen[c.side]=old===c?null:c;
    if(old===c)return;
    c.b.className='on';
    if(c.side&&settings.auto)say(voiced(c.word));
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
      if(found===size)timeResult(GAMES.pairs,size,mistakes,total);else fill();  // освободившиеся места заполняются сразу
    },good?150:600);
  }
  fill();
  const clockRow=gameStatus(status,board,ms=>raceStatus(ms,size-found,mistakes));
  backTo(()=>gameSetup(),gameText[native]);
}
