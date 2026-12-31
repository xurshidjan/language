// Игра «Собери слово»: показан перевод, изучаемое слово нужно собрать из перемешанных букв.
// Китайское слово собираем из букв пиньиня вместе со знаками тонов, само слово видно сверху
const spelling=([word,,id])=>target==='zh'?pinyinOf(id).replace(/[\s'’]/g,''):word;
function spellWords(){
  return learnedWords().filter(w=>{const n=letters(spelling(w)).length;return n>2&&n<13});
}
// Слово по буквам; узбекские o‘ и g‘ это одна буква. Фразы и слова с дефисом в игру не идут: [].
// Пояснение в скобках отбрасываем: «you (one person)» это you
function letters(text){
  const word=text.replace(/\s*\(.*\)/,'').trim();
  return /^(\p{L}[‘’'ʻʼ]?)+$/u.test(word)?word.match(/\p{L}[‘’'ʻʼ]?/gu):[];
}
const SPELL_ERRORS=2;  // столько ошибок в слове, и оно идёт в «Повторить ошибки»
// Одно задание: перевод, клетки и буквы. onWrong(n) при n-й ошибке в слове, onDone(n) когда слово собрано с n ошибками.
// Используется в игре и в «Повторить ошибки»
function spellTask(board,pair,known,onWrong,onDone){
  const [word,right]=pair,answer=letters(spelling(pair)),add=(parent,tag,cls,text='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;parent.append(e);return e};
  let at=0,wrong=0;
  board.textContent='';
  const head=add(board,'div','ask'),box=add(head,'div','');
  add(box,'b','',right).lang=native;
  if(target==='zh')add(box,'span','hanzi',word).lang=langTag(target);
  // у перевода есть другое изученное слово: подсказываем, что нужно не оно
  const other=[...new Set(known.filter(w=>w[1]===right&&w[0]!==word).map(w=>w[0]))];
  if(other.length)add(box,'small','','≠ '+other.join(', ')).lang=langTag(target);
  const hear=withIcon(add(head,'button','say'),'volume-2');hear.ariaLabel=sayText[native];hear.onclick=()=>{if(at<answer.length)sayNow(voiced(pair))};
  const cells=add(board,'div','cells'),tiles=add(board,'div','tiles');
  cells.lang=tiles.lang=target==='zh'?'zh-Latn':target;
  const places=answer.map(()=>add(cells,'span',''));places[0].className='now';
  // перемешанные буквы не должны случайно сложиться в готовое слово
  let order=mix([...answer]);
  for(let i=0;i<9&&order.join('')===answer.join('');i++)order=mix(order);
  for(const letter of order){
    const b=add(tiles,'button','',letter);
    b.onclick=()=>{
      if(b.classList.contains('used')||at===answer.length)return;
      if(letter!==answer[at]){
        b.classList.remove('no');b.offsetWidth;b.classList.add('no');  // повторная ошибка мигает заново
        onWrong(++wrong);return;
      }
      b.className='used';places[at].textContent=letter;places[at].className='';
      if(++at<answer.length){places[at].className='now';return}
      cells.classList.add('ready');if(settings.auto)say(voiced(pair));onDone(wrong);
    };
  }
}
function spellGame(){
  stopAll();app.textContent='';scrollTo(0,0);
  const g=GAMES.spell,known=learnedWords(),size=gameSize(g),queue=mix(g.words()).slice(0,size);
  let mistakes=0,done=0;
  const status=el('div','','stats center'),board=el('div','','spell');
  function next(){
    const pair=queue[done];
    spellTask(board,pair,known,n=>{
      mistakes++;clockRow.show();
      if(n===SPELL_ERRORS)remember(pair[2],false,'s');
    },()=>{
      done++;clockRow.show();
      const total=clockRow.time();
      later(()=>{if(done===size)timeResult(g,size,mistakes,total);else next()},700);
    });
    if(TEST)board.append(reportButton(pair));
  }
  const clockRow=gameStatus(status,board,ms=>raceStatus(ms,size-done,mistakes));
  next();
  backTo(()=>{stopAll();gameSetup(g)},g.name[native]);
}
