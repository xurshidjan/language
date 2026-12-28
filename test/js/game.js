// Игра «Найди пару»: слева слова на родном языке, справа на изучаемом.
// Найденная пара исчезает, на освободившиеся места приходят новые слова.
const gameText={ru:'Найди пару',en:'Match pairs',uz:'Juftini top',tr:'Eşini bul'};
const learnedText={ru:'Изучено слов',en:'Words learned',uz:'O‘rganilgan so‘zlar',tr:'Öğrenilen kelime'};
const needText={ru:'нужно',en:'need',uz:'kerak',tr:'gerekli'};
const foundText={ru:'Найдено пар',en:'Pairs found',uz:'Topilgan juftlar',tr:'Bulunan çift'};
const againText={ru:'Играть ещё',en:'Play again',uz:'Yana o‘ynash',tr:'Tekrar oyna'};
const ROWS=6;  // пар на экране
// Изученное слово: на него хоть раз ответили верно, и последний ответ не был ошибкой
function learnedWords(){
  const list=wordStats[target]||{},bad=errors[target]||{};
  return [...allPairs().values()].filter(([,,id])=>list[id]?.[0]>0&&bad[id]?.n!==0);
}
function gameButton(){
  const n=learnedWords().length,b=el('button','','named'),text=document.createElement('span'),row=document.createElement('small');
  text.textContent=gameText[native];row.className='amount';
  row.textContent=`${learnedText[native]}: ${n}`+(n<ROWS?` · ${needText[native]}: ${ROWS}`:'');
  text.append(row);b.append(icon('puzzle'),text);
  b.disabled=n<ROWS;b.onclick=game;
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
    if(good)found++;else mistakes++;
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
    withIcon(el('button',againText[native]),'rotate-ccw').onclick=game;
  }
  showStatus();fill();
  backTo(wordsScreen);
}
