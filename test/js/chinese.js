// Китайский: пиньинь и примерное звучание буквами родного языка ученика.
// Слова лежат в data/zh.json: {id: {zh, py, ex:{zh, py}}}, id как у остальных слов. Перевод, объяснение и перевод примера общие
// для всех языков (data/*.json, data/explain); где они не подходят, у слова свои: to:{ru…} перевод, ru… объяснение, ex:{ru…} пример
// Звучание нигде не записано, его по слогам строит reading(): одна правка в таблице исправляет сразу все слова
let chinese={};
// уровни, где есть все слова. Остальные скрыты: когда слова добавятся, наборы бы сдвинулись
const CHINESE_READY=['A1'];
// файл большой, поэтому загружаем его, только когда китайский выбрали
const loadChinese=async()=>{if(!Object.keys(chinese).length)chinese=await get('zh.json')};
const pinyinOf=id=>target==='zh'?chinese[id]?.py:undefined;
// мелкий пиньинь под словом на кнопках игр; прячется вместе с транскрипцией
function addPinyin(e,[,,id]){
  const text=settings.ipa&&pinyinOf(id);
  if(text){const s=document.createElement('small');s.className='py';s.lang='zh-Latn';s.textContent=text;e.append(s)}
  return e;
}
const chineseText={ru:'китайский',en:'Chinese',uz:'xitoycha',tr:'Çince'};  // подпись в списке языков, само название иероглифами
const soonText={ru:'Скоро',en:'Coming soon',uz:'Tez orada',tr:'Yakında'};
const soonLessons={
  ru:'Уроков китайского пока нет. Первым появится разговорник.',
  en:'There are no Chinese lessons yet. The phrasebook will come first.',
  uz:'Hozircha xitoy tili darslari yo‘q. Birinchi bo‘lib so‘zlashgich chiqadi.',
  tr:'Henüz Çince dersi yok. İlk olarak konuşma kılavuzu gelecek.'
};
// Что значат знаки тонов: заголовок и пять строк к буквам ā á ǎ à a
const tonesText={
  ru:['Знаки над буквами показывают, как менять голос','ровно','вверх','вниз и вверх','резко вниз','коротко и легко'],
  en:['The marks above the letters show how the voice moves','level','up','down and up','sharply down','short and light'],
  uz:['Harflar ustidagi belgilar ovozni qanday o‘zgartirishni ko‘rsatadi','bir tekis','yuqoriga','pastga va yuqoriga','keskin pastga','qisqa va yengil'],
  tr:['Harflerin üstündeki işaretler sesin nasıl değiştiğini gösterir','düz','yukarı','aşağı ve yukarı','hızla aşağı','kısa ve hafif']
};
function tonesTable(){
  const [title,...how]=tonesText[native];
  el('p',title,'hint');
  const t=el('table','','forms tones');
  [...'āáǎàa'].forEach((a,i)=>{
    const r=t.insertRow(),mark=r.insertCell();
    mark.textContent=a;mark.lang='zh-Latn';r.insertCell().textContent=how[i];
  });
}
// Таблицы слогов. start: согласный, end: остальная часть слога, zero: слог без согласного (пишется через y и w), whole: слоги-исключения.
// Знак * стоит после гласной, над которой будет тон. ir: гласная в zhi chi shi ri, iz: в zi ci si.
// Русские буквы по системе Палладия. Для остальных языков общей системы нет, буквы подобраны по звуку
const READ={
  ru:{
    start:{b:'б',p:'п',m:'м',f:'ф',d:'д',t:'т',n:'н',l:'л',g:'г',k:'к',h:'х',j:'цз',q:'ц',x:'с',zh:'чж',ch:'ч',sh:'ш',r:'ж',z:'цз',c:'ц',s:'с'},
    end:{a:'а*',ai:'а*й',an:'а*нь',ang:'а*н',ao:'а*о',e:'э*',ei:'э*й',en:'э*нь',eng:'э*н',er:'э*р',o:'о*',ong:'у*н',ou:'о*у',
      i:'и*',ia:'я*',ian:'я*нь',iang:'я*н',iao:'я*о',ie:'е*',in:'и*нь',ing:'и*н',iong:'ю*н',iou:'ю*',io:'ё*',ir:'и*',iz:'ы*',
      u:'у*',ua:'уа*',uai:'уа*й',uan:'уа*нь',uang:'уа*н',uei:'у*й',uen:'у*нь',uo:'о*',ü:'ю*й',üan:'юа*нь',üe:'юэ*',ün:'ю*нь'},
    zero:{ua:'ва*',uai:'ва*й',uan:'ва*нь',uang:'ва*н',uei:'вэ*й',uen:'вэ*нь',ueng:'вэ*н',uo:'во*'},
    whole:{hui:'хуэ*й'},r:'р'
  },
  uz:{
    start:{b:'b',p:'p',m:'m',f:'f',d:'d',t:'t',n:'n',l:'l',g:'g',k:'k',h:'x',j:'j',q:'ch',x:'sh',zh:'j',ch:'ch',sh:'sh',r:'r',z:'dz',c:'ts',s:'s'},
    end:{a:'a*',ai:'a*y',an:'a*n',ang:'a*ng',ao:'a*o',e:'e*',ei:'e*y',en:'e*n',eng:'e*ng',er:'e*r',o:'o*',ong:'u*ng',ou:'o*u',
      i:'i*',ia:'ya*',ian:'ye*n',iang:'ya*ng',iao:'ya*o',ie:'ye*',in:'i*n',ing:'i*ng',iong:'yu*ng',iou:'yo*u',io:'yo*',ir:'i*',iz:'i*',
      u:'u*',ua:'ua*',uai:'ua*y',uan:'ua*n',uang:'ua*ng',uei:'ue*y',uen:'u*n',uo:'uo*',ü:'yu*',üan:'yua*n',üe:'yue*',ün:'yu*n'},
    zero:{i:'yi*',in:'yi*n',ing:'yi*ng',ua:'va*',uai:'va*y',uan:'va*n',uang:'va*ng',uei:'ve*y',uen:'ve*n',ueng:'ve*ng',uo:'vo*'},
    whole:{ji:'ji*y',qi:'chi*y',xi:'shi*y'},r:'r'
  },
  tr:{
    start:{b:'b',p:'p',m:'m',f:'f',d:'d',t:'t',n:'n',l:'l',g:'g',k:'k',h:'h',j:'c',q:'ç',x:'ş',zh:'c',ch:'ç',sh:'ş',r:'j',z:'dz',c:'ts',s:'s'},
    end:{a:'a*',ai:'a*y',an:'a*n',ang:'a*ng',ao:'a*o',e:'e*',ei:'e*y',en:'e*n',eng:'e*ng',er:'e*r',o:'o*',ong:'u*ng',ou:'o*u',
      i:'i*',ia:'ia*',ian:'ie*n',iang:'ia*ng',iao:'ia*o',ie:'ie*',in:'i*n',ing:'i*ng',iong:'iu*ng',iou:'io*u',io:'yo*',ir:'ı*',iz:'ı*',
      u:'u*',ua:'ua*',uai:'ua*y',uan:'ua*n',uang:'ua*ng',uei:'ue*y',uen:'u*n',uo:'uo*',ü:'ü*',üan:'üe*n',üe:'üe*',ün:'ü*n'},
    zero:{i:'yi*',ia:'ya*',ian:'ye*n',iang:'ya*ng',iao:'ya*o',ie:'ye*',in:'yi*n',ing:'yi*ng',iong:'yu*ng',iou:'yo*u',
      ua:'va*',uai:'va*y',uan:'va*n',uang:'va*ng',uei:'ve*y',uen:'ve*n',ueng:'ve*ng',uo:'vo*',ü:'yü*',üan:'yüe*n',üe:'yüe*',ün:'yü*n'},
    whole:{},r:'r',dot:true
  },
  en:{
    start:{b:'b',p:'p',m:'m',f:'f',d:'d',t:'t',n:'n',l:'l',g:'g',k:'k',h:'h',j:'j',q:'ch',x:'sh',zh:'j',ch:'ch',sh:'sh',r:'r',z:'dz',c:'ts',s:'s'},
    end:{a:'a*h',ai:'a*i',an:'a*hn',ang:'a*hng',ao:'a*o',e:'u*h',ei:'e*y',en:'u*n',eng:'u*hng',er:'e*r',o:'a*w',ong:'o*ong',ou:'o*h',
      i:'e*e',ia:'ya*h',ian:'ye*n',iang:'ya*hng',iao:'ya*o',ie:'ye*h',in:'i*n',ing:'i*ng',iong:'yo*ong',iou:'yo*h',io:'yo*h',ir:'i*r',iz:'i*h',
      u:'o*o',ua:'wa*h',uai:'wa*i',uan:'wa*hn',uang:'wa*hng',uei:'we*y',uen:'wu*n',uo:'wa*w',ü:'yo*o',üan:'ywe*n',üe:'ywe*h',ün:'yo*on'},
    zero:{i:'ye*e',in:'yi*n',ing:'yi*ng',u:'wo*o',ueng:'wu*hng'},
    whole:{},r:'r'
  }
};
const TONE=/[\u0304\u0301\u030C\u0300]/;  // знаки четырёх тонов отдельно от буквы
// слог пиньиня: согласный, гласная часть, r на конце. n, ng и r перед гласной относятся уже к следующему слогу: nǎi-nai, а не nǎin-ai
const SYLLABLE=new RegExp('(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw]?)('+
  'iong iang ian ing in uang uan un üan ün ang an eng en er ong'.split(' ').map(x=>x+'(?![aeiouü])').join('|')+
  '|iao|ia|ie|iu|uai|ua|uo|ui|ue|üe|ai|ao|ei|ou|a|e|o|i|u|ü)(r(?![aeiouü]))?','gi');
// слог в полном виде: согласный и гласная часть без сокращений письма (you это iou, jü пишется ju, shui это shuei)
function soundOf(start,end){
  if(start==='y'){start='';end=end[0]==='u'?'ü'+end.slice(1):end[0]==='i'?end:'i'+end}
  else if(start==='w'){start='';end=end==='u'?end:'u'+end}
  else if('jqx'.includes(start)&&start&&end[0]==='u')end='ü'+end.slice(1);
  else if(end==='ue')end='üe';
  else if(end==='i'&&/^([zcs]h|r)$/.test(start))end='ir';
  else if(end==='i'&&/^[zcs]$/.test(start))end='iz';
  return [start,{iu:'iou',ui:'uei',un:'uen'}[end]||end];
}
// xuésheng: сюэ́-шэн. Пробелы, знаки препинания и *выделение* остаются как были
function reading(text,lang=native){
  const t=READ[lang],tones=[];
  let plain='',out='',at=0;
  for(const c of text.normalize('NFD').replace(/u\u0308/g,'ü'))if(TONE.test(c))tones[plain.length-1]=c;else plain+=c;
  for(const m of plain.matchAll(SYLLABLE)){
    const between=plain.slice(at,m.index).replace(/['’]/g,''),low=m[0].toLowerCase();
    at=m.index+m[0].length;
    const [start,end]=soundOf(m[1].toLowerCase(),m[2].toLowerCase()),tone=tones.slice(m.index,at).find(Boolean)||'';
    let s=t.whole[low]||(start?t.start[start]+t.end[end]:t.zero[end]||t.end[end]);
    if(tone&&t.dot)s=s.replace('i*','i\u0307*');  // i и ı в турецком разные буквы, поэтому точка остаётся и под знаком тона
    s=(s+(m[3]?t.r:'')).replace('*',tone);
    if(m[0][0]!==low[0])s=s[0].toUpperCase()+s.slice(1);
    out+=(out&&/^\**$/.test(between)?'-':'')+between+s;
  }
  return (out+plain.slice(at)).normalize('NFC');
}
