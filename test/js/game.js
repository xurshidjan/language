// Игра «Найди пару»: слева слова на родном языке, справа на изучаемом.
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
const howText={
  ru:n=>`В играх только изученные слова. Игра откроется, когда вы верно ответите хотя бы на ${n} разных слов в карточках.`,
  en:n=>`Games use only words you have learned. The game opens once you answer at least ${n} different words correctly in the cards.`,
  uz:n=>`O‘yinlarda faqat o‘rganilgan so‘zlar bo‘ladi. Kartochkalarda kamida ${n} ta turli so‘zga to‘g‘ri javob bersangiz, o‘yin ochiladi.`,
  tr:n=>`Oyunlarda yalnızca öğrenilen kelimeler vardır. Kartlarda en az ${n} farklı kelimeyi doğru yanıtladığınızda oyun açılır.`
};
const foundText={ru:'Найдено пар',en:'Pairs found',uz:'Topilgan juftlar',tr:'Bulunan çift'};
const againText={ru:'Играть ещё',en:'Play again',uz:'Yana o‘ynash',tr:'Tekrar oyna'};
const ROWS=6;  // пар на экране
// Изученное слово: на него хоть раз ответили верно, и последний ответ не был ошибкой
function learnedWords(){
  const list=wordStats[target]||{},bad=errors[target]||{};
  return [...allPairs().values()].filter(([,,id])=>list[id]?.[0]>0&&bad[id]?.n!==0);
}
// кнопка с подписью; закрытая показывает замок и сколько слов осталось выучить
function gameEntry(name,text,open,screen){
  const n=learnedWords().length,b=el('button','','named'),box=document.createElement('span'),row=document.createElement('small');
  box.textContent=text;row.className='amount';
  row.textContent=n<ROWS?lockedText[native](ROWS-n):`${learnedText[native]}: ${n}`;
  box.append(row);b.append(icon(name),box);
  if(n<ROWS){const l=icon('lock');l.classList.add('lock');b.append(l);b.classList.add('locked')}
  if(open||n>=ROWS)b.onclick=screen;else b.disabled=true;
  return n>=ROWS;
}
const gamesButton=()=>gameEntry('gamepad-2',gamesText[native],true,gamesScreen);
// Экран «Мини-игры»: новую игру добавляйте сюда ещё одной строкой gameEntry
function gamesScreen(){
  stopAll();app.textContent='';scrollTo(0,0);
  withIcon(el('h1',gamesText[native]),'gamepad-2');
  const ready=gameEntry('puzzle',gameText[native],false,game);
  if(!ready){
    el('p',howText[native](ROWS),'hint');
    continueButton();
  }
  backTo(wordsScreen);
}
function game(){
  stopAll();app.textContent='';scrollTo(0,0);
  // за одну игру столько слов, сколько карточек в наборе
  const queue=mix(learnedWords()).slice(0,settings.size),size=queue.length;
  let mistakes=0,found=0,chosen=[null,null];
  withIcon(el('h1',gameText[native]),'puzzle');
  const status=el('div','','stats center'),board=el('div','','pairs');
  const showStatus=()=>{
    status.textContent='';
    [['layers','',size-found],['x','no',`${statText[native][2]} ${mistakes}`]].forEach(([name,cls,t])=>{
      const x=document.createElement('span');x.className=cls;x.textContent=t;status.append(withIcon(x,name));
    });
  };
  // cells[строка][сторона]: кнопка и слово на ней; сторона 0 родной язык, 1 изучаемый
  const cells=Array.from({length:ROWS},()=>[0,1].map(side=>{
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
        const c=places[side].pop();c.word=word;c.b.textContent=word[side?0:1];c.b.className='';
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
    showStatus();
    setTimeout(()=>{
      if(!board.isConnected)return;  // из игры уже вышли
      for(const x of pair){x.busy=false;if(good){x.word=null;x.b.className='gone'}else if(!chosen.includes(x))x.b.className=''}
      if(!good)return;
      if(found===size){finish();return}
      // новые слова приходят по две пары сразу: одна новая пара была бы подсказкой
      setTimeout(()=>{if(board.isConnected&&free(0).length>1)fill()},250);
    },good?350:600);
  }
  function finish(){
    app.textContent='';
    withIcon(el('h1','','win'),'award').setAttribute('aria-label','OK');
    withIcon(el('p',`${foundText[native]}: ${size}`),'check');
    withIcon(el('p',`${statText[native][2]}: ${mistakes}`),'x');
    if(learnedWords().length>=ROWS)withIcon(el('button',againText[native]),'puzzle').onclick=game;
    reviewButton();
  }
  showStatus();fill();
  backTo(gamesScreen);
}
