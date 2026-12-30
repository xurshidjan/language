// Игра «Верно или нет»: слово и перевод, за отведённое время нужно решить, подходят ли они друг другу.
const quizText={ru:'Верно или нет',en:'True or false',uz:'To‘g‘ri yoki noto‘g‘ri',tr:'Doğru mu yanlış mı'};
const quizNote={
  ru:'Подходит ли перевод к слову? Верный ответ +1 очко, ошибка −1.',
  en:'Does the translation match the word? A correct answer is +1 point, a mistake is −1.',
  uz:'Tarjima so‘zga mosmi? To‘g‘ri javob +1 ochko, xato −1.',
  tr:'Çeviri kelimeye uyuyor mu? Doğru cevap +1 puan, hata −1.'
};
const yesText={ru:'Верно',en:'True',uz:'To‘g‘ri',tr:'Doğru'};
const noText={ru:'Неверно',en:'False',uz:'Noto‘g‘ri',tr:'Yanlış'};
const quizTimeText={ru:'Время игры',en:'Game time',uz:'O‘yin vaqti',tr:'Oyun süresi'};
const secondsText={ru:n=>n+' секунд',en:n=>n+' seconds',uz:n=>n+' soniya',tr:n=>n+' saniye'};
const pointsText={ru:'Очки',en:'Points',uz:'Ochkolar',tr:'Puan'};
const rightText={ru:'Верных ответов',en:'Correct answers',uz:'To‘g‘ri javoblar',tr:'Doğru cevap'};
const bestScoreText={ru:'Лучшие результаты',en:'Best scores',uz:'Eng yaxshi natijalar',tr:'En iyi sonuçlar'};
const QUIZ_TIMES=[30,60,90],QUIZ_MIN=20;  // секунды; сколько изученных слов нужно
const QUIZ_PAUSE=1400;  // сколько мс показываем правильный перевод после ошибки
const quizTime=()=>QUIZ_TIMES.includes(settings.quizTime)?settings.quizTime:60;
// Похожие, но неверные переводы. Для каждого слова: часть речи, категория и отдельные слова его текстов на всех языках.
// Если у двух слов есть общее слово хоть на одном языке, они могут быть синонимами, и такой вариант не показываем
let quizData;
function quizWords(){
  if(quizData)return quizData;
  quizData=new Map();
  for(const name of order)(topics[name]||'').split('\n').forEach((row,k)=>{
    const texts=row.split('\t'),id=texts.pop();
    if(!id||quizData.has(id))return;
    const parts=new Set(texts.flatMap((t,i)=>{
      if(!t)return [];  // на этом языке слова ещё нет
      const all=[t,t.replace(/\s*\(.*\)/,''),...t.split(/[\s(),/]+/).filter(x=>x.length>3)];
      return all.map(x=>i+':'+x.trim().toLowerCase());
    }));
    quizData.set(id,{...groups[name][k],parts});
  });
  return quizData;
}
// слова из all, которые точно не подходят к этому, но похожи: сначала та же тема, потом та же часть речи
function similar([word,right,id],all,need){
  const data=quizWords(),me=data.get(id),synonym=syn[target+word];
  const fits=([w,t,other])=>{
    const x=data.get(other);
    return x.pos===me.pos&&t!==right&&w!==word&&w!==synonym&&![...x.parts].some(p=>me.parts.has(p));
  };
  const same=all.filter(fits),near=same.filter(w=>data.get(w[2]).cat===me.cat);
  return near.length>=need?near:same.length>=need?same:null;
}
function wrongTranslation(pair,all){
  const list=similar(pair,all,4)||similar(pair,all,1)||all.filter(w=>w[0]!==pair[0]&&w[1]!==pair[1]);
  return list[Math.floor(Math.random()*list.length)][1];
}
function quizGame(){
  stopAll();app.textContent='';scrollTo(0,0);
  const g=GAMES.quiz,words=learnedWords(),all=[...allPairs().values()],seconds=quizTime();
  let queue=[],points=0,good=0,mistakes=0,answer=null;
  const status=el('div','','stats center'),board=el('div','','spell quiz');
  const card=document.createElement('div'),keys=document.createElement('div');
  card.className='claim';keys.className='keys';board.append(card,keys);
  for(const [text,name,yes] of [[noText,'x',false],[yesText,'check',true]]){
    const b=document.createElement('button');b.textContent=text[native];b.className=yes?'yes':'not';
    b.onclick=()=>answer?.(yes);keys.append(withIcon(b,name));
  }
  const line=(tag,text,lang,cls='')=>{const e=document.createElement(tag);e.textContent=text;e.lang=langTag(lang);e.className=cls;card.append(e);return e};
  function next(){
    if(!queue.length)queue=mix([...words]);
    const pair=queue.pop(),[word,right,id]=pair;
    const truth=Math.random()<.5,shown=truth?right:wrongTranslation(pair,all);
    card.textContent='';
    addPinyin(line('b',word,target),pair);const text=line('span',shown,native);
    board.querySelector('.report')?.remove();
    if(TEST)board.append(reportButton(pair,`игра: показано «${shown}»`));
    if(settings.auto)say(word);
    onSound=()=>{if(settings.auto)say(word)};
    answer=yes=>{
      answer=null;
      const ok=yes===truth;
      board.classList.remove('good','bad');board.offsetWidth;board.classList.add(ok?'good':'bad');
      if(ok){points++;good++;clockRow.show();next();return}
      // ошибка: показываем правильный перевод, часы в это время стоят
      mistakes++;points=Math.max(0,points-1);remember(id,false);
      clockRow.hold(true);clockRow.show();
      keys.classList.add('wait');
      if(!truth)text.className='crossed';
      line('span',right,native,'right');
      timer=setTimeout(()=>{keys.classList.remove('wait');clockRow.hold(false);next()},QUIZ_PAUSE);
    };
  }
  const clockRow=gameStatus(status,board,
    ms=>[['timer','time',clock(Math.max(0,Math.ceil(seconds-ms/1000))*1000)],['award','',points,pointsText[native]],['x','no',mistakes,statText[native][2]]],
    ms=>{
      if(ms<seconds*1000||!answer)return;  // во время показа ошибки часы стоят, игра закончится после неё
      answer=null;stopAll();
      gameResult(g,seconds,points,[['award',`${pointsText[native]}: ${points}`],['check',`${rightText[native]}: ${good}`],['x',`${statText[native][2]}: ${mistakes}`]]);
    });
  next();
  backTo(()=>{stopAll();gameSetup(g)});
}
