// Только для тестовой версии: «Проверка озвучки». Можно прослушать каждую запись, отметить галочкой или крестиком и скопировать ответы для разработчика.
// data/audio-fixed.json: {'ru/мука': что исправлено}, эти записи стоят первой вкладкой.
// audioMarks['ru/мука']={ok:1} или {ok:0, note:что не так}
const AUDIO=[['ru','ru','Русский'],['uz','uz','Узбекский'],['tr','tr','Турецкий'],['en','en','Английский британский'],['en-US','en','Английский американский'],['zh','zh','Китайский']];
let audioMarks=load('audioMarks'),audioFixed=null,audioBook=null,audioRows={};
const saveMarks=()=>store('audioMarks',audioMarks);
const marksOf=lang=>Object.keys(audioMarks).filter(k=>!lang||k.split('/').at(-2)===lang);
function audioButton(){
  withIcon(el('button','Проверка озвучки'),'headphones').onclick=audioScreen;
}
// все записи голоса: [{key:'ru/мука', text, own:перевод, py}]. Имена файлов такие же, как в say и sayPhrase
function audioList(voice,lang){
  if(audioRows[voice])return audioRows[voice];
  const own=lang==='ru'?'en':'ru',out=new Map(),codes=Object.keys(langs);
  const add=(text,mean,py)=>{
    for(const part of text.split(' / ')){
      const name=fileName(part.replace(/ \(.*\)/,'').replace(/^(March|May|Земля|Yer|Dünya)$/,m=>m.toLowerCase())),key=`${voice}/${name}`;
      if(!out.has(key))out.set(key,{key,text:part,own:mean,py});
    }
  };
  for(const book of order)for(const line of topics[book].split('\n')){
    const w=line.split('\t'),id=w.at(-1),x=chinese[id],word=k=>w[codes.indexOf(k)];
    if(lang==='zh'){if(x)add(/^[打系啊]$/.test(x.zh)?`${x.zh} ${x.py}`:x.zh,x.to?.ru||word('ru'),x.py)}
    else{add(word(lang),word(own));if(x?.to?.[lang])add(x.to[lang],x.to[own]||word(own))}
  }
  for(const group of audioBook.all)if(!group.only||group.only===lang)for(const theme of group.themes)for(const x of theme.items){
    const forms=[[x.id,x],...Object.entries(x.by||{}).filter(([n])=>n!==lang).map(([n,v])=>[`${x.id}-${n}`,v])];
    for(const [id,v] of forms){
      const zh=lang==='zh'?audioBook.zh[id]:null;
      if(lang!=='zh'||zh)out.set(`phrases/${voice}/${id}`,{key:`phrases/${voice}/${id}`,text:zh?.zh||v[lang],own:v[own],py:zh?.py});
    }
  }
  return audioRows[voice]=[...out.values()];
}
async function audioScreen(){
  stopAll();const mine=++phraseScreen;app.textContent='';scrollTo(0,0);
  backTo(menu,'Проверка озвучки');
  if(!audioFixed){
    let got;try{got=await Promise.all([get('audio-fixed.json'),get('phrases.json'),get('phrases-zh.json'),loadChinese()])}catch(e){}
    if(mine!==phraseScreen||!here.back)return;  // пока грузилось, ушли на другой экран
    if(!got){
      withIcon(el('p',offlineText.ru),'triangle-alert');
      withIcon(el('button',retryText.ru,'start'),'rotate-ccw').onclick=audioScreen;
      return;
    }
    audioFixed=got[0];audioBook={all:got[1],zh:got[2]};
  }
  el('p','Послушайте запись и нажмите галочку, если всё хорошо, или крестик, если есть ошибка. Потом скопируйте ответы и отправьте их в чат.','hint');
  for(const [voice,lang,name] of AUDIO){
    const n=Object.keys(audioFixed).filter(k=>k.split('/').at(-2)===voice),done=n.filter(k=>audioMarks[k]).length;
    const b=el('button','','pick'),flag=document.createElement('img'),text=document.createElement('span'),small=document.createElement('small');
    flag.src=`img/flags/${lang}.svg`;flag.alt='';flag.className='flag';text.className='group';text.textContent=name;
    small.textContent=`${voice==='uz'?'Короткие слова':'Исправленные'}: ${n.length} · Проверено: ${done}`;
    text.append(small);b.append(flag,text);b.onclick=()=>audioVoice(voice,lang,name);
  }
  const all=marksOf();
  if(!all.length)return;
  copyMarks(all.length);
  const clear=withIcon(el('button','Очистить ответы'),'trash-2');let armed=false;
  clear.onclick=()=>{
    if(!armed){armed=true;clear.textContent=sure.ru;withIcon(clear,'triangle-alert');return}
    audioMarks={};saveMarks();audioScreen();
  };
}
function marksText(){
  const bad=[],good={};
  for(const k of marksOf()){
    const voice=k.slice(0,k.lastIndexOf('/')),name=k.slice(k.lastIndexOf('/')+1),{ok,note,text}=audioMarks[k];
    if(ok)(good[voice]=good[voice]||[]).push(name);
    else bad.push(`${k}${text&&text!==name?` | ${text}`:''}${note?` | ${note}`:''}`);
  }
  return `Debira ${VERSION}, проверка озвучки\n\nЕсть ошибка: ${bad.length}\n${bad.join('\n')}\n\nХорошо: ${marksOf().length-bad.length}\n`+
    Object.entries(good).map(([v,n])=>`${v}: ${n.join(', ')}`).join('\n');
}
function copyMarks(n){
  const b=withIcon(el('button',`Копировать ответы · ${n}`,'start'),'copy');
  b.onclick=async()=>{
    const ok=await copyText(marksText());
    b.textContent=ok?'Скопировано':'Не получилось, выделите текст ниже';withIcon(b,ok?'check':'triangle-alert');
    if(!ok&&!app.querySelector('pre')){const p=document.createElement('pre');p.textContent=marksText();p.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;user-select:text;font-size:14px';b.after(p)}
  };
}
function audioVoice(voice,lang,name,all=false,find=''){
  stopAll();phraseScreen++;app.textContent='';scrollTo(0,0);
  backTo(audioScreen,name);
  const rows=audioList(voice,lang),tabs=el('div','','sorts');
  for(const [text,on,i] of [[voice==='uz'?'Короткие слова':'Исправленные',false,'check'],['Все записи',true,'library']]){
    const b=withIcon(document.createElement('button'),i);b.append(text);b.setAttribute('aria-pressed',on===all);
    b.onclick=()=>audioVoice(voice,lang,name,on);tabs.append(b);
  }
  const input=el('input','','find');input.type='search';input.placeholder=input.ariaLabel='Найти слово';input.value=find;
  if(voice==='uz'&&!all)el('p','В узбекском исправлять было нечего. Эти слова очень короткие, их стоит послушать первыми.','hint');
  const count=el('p','','hint'),list=el('ul','','rows'),more=el('button','Показать ещё','start');
  let found=[],shown=0;
  const next=()=>{
    for(const x of found.slice(shown,shown+50))list.append(audioRow(x,lang));
    shown+=50;more.hidden=shown>=found.length;
  };
  more.onclick=next;
  const show=()=>{
    const q=plain(input.value);
    found=rows.filter(x=>(all||audioFixed[x.key])&&(!q||starts(x.text,q)||starts(x.own,q)||lang==='zh'&&(x.text.includes(q)||inPinyin(x.py,q))));
    count.textContent=`Записей: ${found.length}`;list.textContent='';list.hidden=!found.length;shown=0;next();
  };
  input.oninput=show;show();
}
function audioRow(x,lang){
  const row=document.createElement('li'),text=document.createElement('div'),tools=document.createElement('span'),note=document.createElement('input');
  const line=(s,cls='')=>{const e=document.createElement('small');e.textContent=s;e.className=cls;text.append(e);return e};
  text.textContent=x.text;text.lang=langTag(lang);
  if(x.py)line(x.py,'py').lang='zh-Latn';
  line(x.own).lang=lang==='ru'?'en':'ru';
  if(audioFixed[x.key])line(audioFixed[x.key],'fixed').lang='ru';
  const tool=(i,label,click)=>{const b=document.createElement('button');b.className='tool '+i;b.append(icon(i));b.ariaLabel=b.title=label;b.onclick=click;tools.append(b);return b};
  const play=tool('volume-2','Послушать',()=>{
    stopAll();const cut=x.key.lastIndexOf('/');play.classList.add('heard');
    playFile([soundFile(x.key.slice(0,cut),x.key.slice(cut+1))],null,end=>{end();notice('Запись не загрузилась')});
  });
  note.className='note';note.placeholder='Что не так? (можно не писать)';note.oninput=()=>{audioMarks[x.key].note=note.value;saveMarks()};
  const set=ok=>{
    if(audioMarks[x.key]?.ok===ok)delete audioMarks[x.key];else audioMarks[x.key]={ok,...!ok&&{text:x.text,note:''}};
    saveMarks();show();
  };
  const good=tool('check','Хорошо',()=>set(1)),bad=tool('x','Есть ошибка',()=>set(0));
  const show=()=>{
    const m=audioMarks[x.key];good.setAttribute('aria-pressed',m?.ok===1);bad.setAttribute('aria-pressed',m?.ok===0);
    note.hidden=m?.ok!==0;note.value=m?.note||'';
  };
  show();row.append(text,tools,note);return row;
}
