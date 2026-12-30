// Игра «Вставь слово»: предложение с пропуском, его перевод и четыре слова на выбор.
const fillText={ru:'Вставь слово',en:'Fill the gap',uz:'So‘zni qo‘ying',tr:'Boşluğu doldur'};
const filledText={ru:'Вставлено слов',en:'Gaps filled',uz:'Qo‘yilgan so‘zlar',tr:'Yerleştirilen kelime'};
const fillNote={
  ru:'Выберите слово для пропуска. Слова даны в словарной форме, в предложении форма может быть другой. Ошибка: +5 секунд.',
  en:'Choose the word for the gap. Words are in dictionary form, the sentence may use another form. A mistake adds 5 seconds.',
  uz:'Bo‘sh joyga mos so‘zni tanlang. So‘zlar lug‘atdagi shaklda, gapda shakli boshqacha bo‘lishi mumkin. Xato: +5 soniya.',
  tr:'Boşluğa uygun kelimeyi seçin. Kelimeler sözlük biçimindedir, cümlede biçimi değişebilir. Hata: +5 saniye.'
};
const nextText={ru:'Дальше',en:'Next',uz:'Keyingisi',tr:'Devam'};
const FILL_PENALTY=5000,FILL_PAUSE=1200;  // мс: штраф за ошибку; сколько видно верное предложение
// три неверных слова: сначала похожие изученные, потом похожие из самых частых, чтобы редкое слово не выдавало ответ
function fillWrong(pair,all,known){
  const words=new Map();
  for(const list of [similar(pair,known,3),similar(pair,known,1),similar(pair,all,1)?.slice(0,40),all.filter(w=>w[0]!==pair[0]&&w[1]!==pair[1])]){
    for(const w of mix([...list||[]]))if(words.size<3&&!words.has(w[0]))words.set(w[0],w);
    if(words.size===3)break;
  }
  return [...words.values()];
}
// Одно задание. onReady: предложение на экране; onAnswer(верно) сохраняет ответ и возвращает переход к следующему.
// Используется в игре и в «Повторить ошибки»
async function fillTask(board,pair,all,onAnswer,onReady){
  const [word,right,id]=pair;
  board.textContent='';
  const info=await explain(id);
  if(!board.isConnected)return;  // пока пример загружался, вышли с экрана
  // если пример не загрузился, остаётся пропуск и перевод слова
  const text=info?.ex?.[target]||'*'+word+'*',meaning=info?.ex?.[native]||right;
  const add=(parent,tag,cls,t='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=t;parent.append(e);return e};
  const card=add(board,'div','claim'),keys=add(board,'div','choices');
  const gaps=[];
  for(const [t,lang,cls] of [[text,target,'sentence'],...info?.ex?.py&&settings.ipa&&target==='zh'?[[info.ex.py,'zh-Latn','pinyin']]:[]]){
    const sentence=add(card,'p',cls);sentence.lang=langTag(lang);
    t.split('*').forEach((t,i)=>{
      const e=add(sentence,i%2?'mark':'span','',i%2?'':t);
      if(i%2){e.className='gap';gaps.push([e,t])}
    });
  }
  // какое слово перевода соответствует пропуску, видно только после ответа
  const below=add(card,'p','meaning');below.lang=native;
  const parts=meaning.split('*').map((t,i)=>[add(below,'span','',t),i%2]);
  if(TEST)board.append(reportButton(pair,'пример: '+text));
  let answered=false;
  for(const w of mix([pair,...fillWrong(pair,all,learnedWords())])){
    const b=addPinyin(add(keys,'button','',w[0]),w);b.lang=langTag(target);
    b.onclick=()=>{
      if(answered)return;
      answered=true;
      const good=w===pair,next=onAnswer(good);
      for(const [e,t] of gaps){e.textContent=t;e.className='gap '+(good?'ok':'right')}
      for(const [e,on] of parts)if(on)e.className='mean';
      if(settings.auto)say(word);
      if(good){b.className='ok';timer=setTimeout(next,FILL_PAUSE);return}
      // ошибка: разбираем оба слова, дальше только по кнопке
      const row=(cls,w)=>{
        const p=add(card,'p',cls);addPinyin(add(p,'b','',w[0]),w).lang=langTag(target);p.append(' = ');add(p,'span','',w[1]).lang=native;
      };
      row('pick right',pair);row('pick wrong',w);
      keys.textContent='';keys.classList.add('one');
      const shown=performance.now(),go_on=withIcon(add(keys,'button','start',nextText[native]),'play');
      go_on.onclick=()=>{if(performance.now()-shown>350){stopAll();next()}};  // случайное двойное нажатие не пропускает разбор
    };
  }
  onReady?.();
}
function fillGame(){
  stopAll();app.textContent='';scrollTo(0,0);
  const g=GAMES.fill,all=[...allPairs().values()],size=gameSize(g),queue=mix(g.words()).slice(0,size);
  let mistakes=0,done=0;
  const status=el('div','','stats center'),board=el('div','','spell fill');
  function next(){
    clockRow.hold(true);clockRow.show();  // часы идут, только пока ученик выбирает
    if(done===size){timeResult(g,size,mistakes,clockRow.time());return}
    const pair=queue[done];
    fillTask(board,pair,all,good=>{
      done++;clockRow.hold(true);
      if(!good){mistakes++;clockRow.add(FILL_PENALTY);remember(pair[2],false,'f')}
      clockRow.show();
      return next;
    },()=>clockRow.hold(false));
    if(queue[done+1])explain(queue[done+1][2]);  // следующий пример загружаем заранее
  }
  const clockRow=gameStatus(status,board,ms=>raceStatus(ms,size-done,mistakes));
  next();
  backTo(()=>{stopAll();gameSetup(g)});
}
