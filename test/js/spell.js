// Игра «Собери слово»: показан перевод, изучаемое слово нужно собрать из перемешанных букв.
function spellWords(){
  return learnedWords().filter(w=>{const n=letters(w[0]).length;return n>2&&n<13});
}
// Слово по буквам; узбекские o‘ и g‘ это одна буква. Фразы и слова с дефисом в игру не идут: [].
// Пояснение в скобках отбрасываем: «you (one person)» это you
function letters(text){
  const word=text.replace(/\s*\(.*\)/,'').trim();
  return /^(\p{L}[‘’'ʻʼ]?)+$/u.test(word)?word.match(/\p{L}[‘’'ʻʼ]?/gu):[];
}
const SPELL_ERRORS=2;  // столько ошибок в слове, и оно идёт в «Повторить ошибки»
function spellGame(){
  stopAll();app.textContent='';scrollTo(0,0);
  const g=GAMES.spell,known=learnedWords(),size=gameSize(g),queue=mix(g.words()).slice(0,size);
  let mistakes=0,done=0;
  const status=el('div','','stats center'),board=el('div','','spell');
  const add=(parent,tag,cls,text='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;parent.append(e);return e};
  function next(){
    const [word,right,id]=queue[done],answer=letters(word);
    let at=0,wrong=0;
    board.textContent='';
    const head=add(board,'div','ask'),box=add(head,'div','');
    add(box,'b','',right).lang=native;
    // у перевода есть другое изученное слово: подсказываем, что нужно не оно
    const other=[...new Set(known.filter(w=>w[1]===right&&w[0]!==word).map(w=>w[0]))];
    if(other.length)add(box,'small','','≠ '+other.join(', ')).lang=target;
    const hear=withIcon(add(head,'button','say'),'volume-2');hear.ariaLabel=sayText[native];hear.onclick=()=>{if(at<answer.length)say(word)};
    if(TEST)board.append(reportButton(queue[done]));
    const cells=add(board,'div','cells'),tiles=add(board,'div','tiles');
    cells.lang=tiles.lang=target;
    const places=answer.map(()=>add(cells,'span',''));places[0].className='now';
    // перемешанные буквы не должны случайно сложиться в готовое слово
    let order=mix([...answer]);
    for(let i=0;i<9&&order.join('')===answer.join('');i++)order=mix(order);
    for(const letter of order){
      const b=add(tiles,'button','',letter);
      b.onclick=()=>{
        if(b.classList.contains('used')||at===answer.length)return;
        if(letter!==answer[at]){
          mistakes++;clockRow.show();
          if(++wrong===SPELL_ERRORS)remember(id,false);
          b.classList.remove('no');b.offsetWidth;b.classList.add('no');  // повторная ошибка мигает заново
          return;
        }
        b.className='used';places[at].textContent=letter;places[at].className='';
        if(++at<answer.length){places[at].className='now';return}
        done++;cells.classList.add('ready');clockRow.show();say(word);
        const total=clockRow.time();
        timer=setTimeout(()=>{if(done===size)gameResult(g,size,mistakes,total);else next()},700);
      };
    }
  }
  const clockRow=gameStatus(status,board,()=>({left:size-done,mistakes}));
  next();
  backTo(()=>{stopAll();gameSetup(g)});
}
