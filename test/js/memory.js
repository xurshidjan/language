// Игра «Память»: карточки лежат рубашкой вверх, нужно найти слово и его перевод, открывая по две.
const memoryText={ru:'Память',en:'Memory',uz:'Xotira',tr:'Hafıza'};
const memoryNote={
  ru:'Открывайте по две карточки: слово и его перевод. Чем меньше ходов, тем лучше результат.',
  en:'Turn over two cards: a word and its translation. Fewer moves make a better result.',
  uz:'Ikkitadan kartochka oching: so‘z va uning tarjimasi. Yurish qancha kam bo‘lsa, natija shuncha yaxshi.',
  tr:'İki kart açın: bir kelime ve çevirisi. Ne kadar az hamle, o kadar iyi sonuç.'
};
const memoryPairsText={ru:'Пар',en:'Pairs',uz:'Juftlar',tr:'Çift'};
const backsText={ru:'Рубашки',en:'Card backs',uz:'Kartochka orqasi',tr:'Kart arkası'};
const BACKS={
  two:{ru:'Двух цветов: легче',en:'Two colours: easier',uz:'Ikki xil rang: osonroq',tr:'İki renk: daha kolay'},
  same:{ru:'Одинаковые: труднее',en:'All the same: harder',uz:'Bir xil: qiyinroq',tr:'Aynı: daha zor'}
};
const soundText={ru:'Звук',en:'Sound',uz:'Ovoz',tr:'Ses'};
const movesText={ru:'Ходов',en:'Moves',uz:'Yurishlar',tr:'Hamle'};
const cardText={ru:'Закрытая карточка',en:'Closed card',uz:'Yopiq kartochka',tr:'Kapalı kart'};
const MEMORY_SIZES=[6,9,12],MEMORY_SHOW=1200;  // пар в игре; сколько мс видна неверная пара
const memoryBacks=()=>settings.memoryBacks==='same'?'same':'two';
// Результат одним числом, чтобы сортировался сам: ходы, а время в дробной части решает при равных ходах
const memoryScore=(moves,ms)=>moves+Math.min(Math.round(ms),9999999)/1e7;
const memoryResult=v=>`${Math.floor(v)} · ${clock(Math.round(v%1*1e7),true)}`;
// Изученные слова, которые помещаются на карточку; без одинаковых слов и одинаковых переводов
function memoryWords(){
  const seen=[new Set(),new Set()];
  const fits=t=>t.length<=20&&t.split(/[\s-]+/).every(x=>x.length<=13);
  return learnedWords().filter(w=>{
    if(!fits(w[0])||!fits(w[1])||seen[0].has(w[0])||seen[1].has(w[1]))return false;
    seen[0].add(w[0]);seen[1].add(w[1]);return true;
  });
}
const memorySize=n=>MEMORY_SIZES.includes(settings.memorySize)&&settings.memorySize<=n?settings.memorySize:MEMORY_SIZES[0];
function memoryOptions(option,withBest,n,again){
  const size=memorySize(n),back=memoryBacks();
  option(memoryPairsText[native],size,MEMORY_SIZES.filter(k=>k<=n).map(k=>({value:k,text:withBest(String(k),k)})),size,'memorySize');
  option(backsText[native],BACKS[back][native],Object.keys(BACKS).map(k=>({value:k,text:BACKS[k][native]})),back,'memoryBacks');
  // звук здесь свой и не зависит от «Автовоспроизведения»
  const b=el('button',soundText[native],'option');
  b.append(show(settings.memorySound===true));b.setAttribute('aria-pressed',settings.memorySound===true);
  b.onclick=()=>{settings.memorySound=settings.memorySound!==true;store('settings',settings);again()};
  return size;
}
// слова для игры: возможные синонимы вместе не берём, чтобы у каждой карточки была одна очевидная пара
function memoryPick(words,size){
  const data=quizWords(),used=new Set(),out=[],rest=[];
  for(const w of mix([...words])){
    const parts=[...data.get(w[2]).parts];
    if(parts.some(p=>used.has(p))){rest.push(w);continue}
    parts.forEach(p=>used.add(p));out.push(w);
    if(out.length===size)return out;
  }
  return out.concat(rest).slice(0,size);
}
function memoryGame(){
  stopAll();app.textContent='';scrollTo(0,0);
  const g=GAMES.memory,all=g.words(),size=memorySize(all.length),words=memoryPick(all,size);
  let moves=0,found=0,open=[];
  const status=el('div','','stats center'),board=el('div','','memory '+memoryBacks());
  board.style.setProperty('--rows',size*2/3);
  const close=()=>{
    clearTimeout(timer);
    for(const c of open){c.b.className='back side'+c.side;c.b.textContent='';c.b.ariaLabel=cardText[native]}
    open=[];
  };
  for(const c of mix(words.flatMap(word=>[{word,side:0},{word,side:1}]))){
    const b=c.b=document.createElement('button'),text=c.word[c.side?0:1];
    c.b.className='back side'+c.side;b.ariaLabel=cardText[native];
    b.onclick=()=>{
      if(c.done)return;
      if(open.length===2)close();  // неверную пару можно закрыть сразу, не дожидаясь
      else if(open.includes(c))return;
      if(!moves&&!open.length)clockRow.hold(false);  // часы пошли с первой карточки
      open.push(c);
      b.className='face side'+c.side;b.textContent=text;b.lang=c.side?target:native;b.ariaLabel=null;
      // уменьшаем шрифт, пока слова не поместятся целиком, без переноса посреди слова
      for(let size=18;b.style.fontSize=size+'px',size>1000/settings.scale&&(b.scrollHeight>b.clientHeight||b.scrollWidth>b.clientWidth);)size--;
      if(c.side&&settings.memorySound===true)say(c.word[0]);
      if(open.length<2)return;
      moves++;
      if(open[0].word!==open[1].word){clockRow.show();timer=setTimeout(close,MEMORY_SHOW);return}
      for(const x of open){x.done=true;x.b.className='face found side'+x.side}
      open=[];found++;clockRow.show();
      if(found<size)return;
      const ms=clockRow.time();clockRow.hold(true);
      timer=setTimeout(()=>{
        gameResult(g,size,memoryScore(moves,ms),[['mouse-pointer-click',`${movesText[native]}: ${moves}`],['timer',`${timeText[native]}: ${clock(ms,true)}`]]);
        const list=el('ul','','learned');  // все слова игры ещё раз
        for(const [w,t] of words){
          const li=document.createElement('li'),a=document.createElement('b'),r=document.createElement('span');
          a.textContent=w;a.lang=target;r.textContent=t;r.lang=native;li.append(a,r);list.append(li);
        }
      },900);
    };
    board.append(b);
  }
  const clockRow=gameStatus(status,board,ms=>[['timer','time',clock(ms)],['mouse-pointer-click','',`${movesText[native]} ${moves}`],['layers','',size-found]]);
  clockRow.hold(true);
  backTo(()=>gameSetup(g));
}
