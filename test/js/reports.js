// Только для тестовой версии: список слов с ошибками, который можно скопировать и отправить разработчику.
// reports['родной>изучаемый:id']={w:слово, r:перевод, note:что не так}
let reports=load('reports');
const reportKey=id=>`${native}>${target}:${id}`;
// флажок на карточке: отметить слово или снять отметку
// note: что было на экране, если это не просто слово и перевод
function reportButton([word,right,id],shown=''){
  const b=document.createElement('button'),key=reportKey(id);
  b.className='report';b.append(icon('flag'));b.ariaLabel=b.title='В слове ошибка';
  const show=()=>b.setAttribute('aria-pressed',!!reports[key]);
  b.onclick=()=>{
    if(reports[key])delete reports[key];else reports[key]={w:word,r:right,note:shown};
    store('reports',reports);show();
  };
  show();return b;
}
function reportsButton(){
  withIcon(el('button',`Слова с ошибками · ${Object.keys(reports).length}`),'flag').onclick=reportsScreen;
}
function reportsText(){
  return `Debira ${VERSION}, слова с ошибками:\n`+Object.entries(reports).map(([key,{w,r,note}])=>{
    const [pair,id]=key.split(':');
    return `${id} | ${pair} | ${w} = ${r}${note?' | '+note:''}`;
  }).join('\n');
}
async function copyText(text){
  try{await navigator.clipboard.writeText(text);return true}catch(e){}
  // запасной способ: в Telegram доступ к буферу бывает закрыт
  const t=document.createElement('textarea');t.value=text;t.style.cssText='position:fixed;opacity:0';
  document.body.append(t);t.select();
  let ok=false;try{ok=document.execCommand('copy')}catch(e){}
  t.remove();return ok;
}
function reportsScreen(){
  stopAll();app.textContent='';
  withIcon(el('h1','Слова с ошибками'),'flag');
  const keys=Object.keys(reports);
  if(!keys.length)el('p','Пока пусто. Нажмите флажок в правом верхнем углу карточки, если в слове ошибка.','hint');
  else{
    const copy=withIcon(el('button','Копировать список','start'),'copy');
    copy.onclick=async()=>{
      const ok=await copyText(reportsText());
      copy.textContent=ok?'Скопировано':'Не получилось, выделите текст ниже';withIcon(copy,ok?'check':'triangle-alert');
      if(!ok&&!app.querySelector('pre')){const p=document.createElement('pre');p.textContent=reportsText();p.style.cssText='white-space:pre-wrap;user-select:text;font-size:14px';copy.after(p)}
    };
  }
  for(const key of keys){
    const x=reports[key],box=el('div','','item'),row=document.createElement('div'),text=document.createElement('span'),pair=document.createElement('small');
    text.textContent=`${x.w} = ${x.r}`;pair.textContent=key.split(':')[0].replace('>',' → ');text.append(pair);
    const del=document.createElement('button');del.append(icon('x'));del.ariaLabel='Убрать из списка';
    del.onclick=()=>{delete reports[key];store('reports',reports);const y=scrollY;reportsScreen();scrollTo(0,y)};
    const note=document.createElement('input');note.placeholder='Что не так? (можно не писать)';note.value=x.note;
    note.oninput=()=>{x.note=note.value;store('reports',reports)};
    row.append(text,del);box.append(row,note);
  }
  if(keys.length){
    const clear=withIcon(el('button','Очистить список'),'trash-2');let armed=false;
    clear.onclick=()=>{
      if(!armed){armed=true;clear.textContent=sure[native];withIcon(clear,'triangle-alert');return}
      reports={};store('reports',reports);reportsScreen();
    };
  }
  backTo(wordsScreen);
}
