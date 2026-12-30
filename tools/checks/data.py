"""Проверка данных: уроки data/grammar/*.json, разговорник (число тем и фраз в js/phrases.js), китайские слова data/zh.json и data/explain/zh/."""
import glob,json,re
bad=[]
js=open('js/grammar.js',encoding='utf-8').read();block=js[js.index('const LOCAL={'):js.index('const localize')]
LOCALS={g:{n:dict(re.findall(r"(\w+):'([^']+)'",v)) for n,v in re.findall(r'^  (\w\w):\{(.*?)\}',b,re.M)} for g,b in re.findall(r'(\w\w):\{\n(.*?)\n\}',block,re.S)}
LOCAL={}  # имена и места изучаемого языка, файл которого проверяется
MONTHS='Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık'.split()   # в дате по-турецки с большой буквы
def local(s,no):
    '''В общем тексте на изучаемом языке имена и места только подстановками'''
    for k in re.findall(r'\{(\w+)\}',s):
        for n,v in LOCAL.items():
            if k not in v:no(f'нет подстановки {k} для {n}')
    if re.search(r'\b(London|Paris|Tashkent|Moscow|Istanbul|Turkey|Russia|Uzbekistan|Moskova|Taşkent|İstanbul|Türkiye|Rusya|Özbekistan|Tom|Anna|Ali|dollars?|Москв\w*|Росси\w*|Ташкент\w*|Самарканд\w*|Лондон\w*|Стамбул\w*|Анна|Антон|Toshkent|Samarqand|Moskva|Rossiya|Angliya|Turkiya|Emma|Ayshe)\b',s):no(f'место или имя без подстановки: {s}')
    for m in re.finditer(r"(?<=[\w,] )[*]*([A-ZÇĞİÖŞÜА-ЯЁ][\w’]*)",re.sub(r'\{\w+\}','x',s)):
        if m[1].split('’')[0] not in MONTHS and m[1].removesuffix('days')+('day' if m[1].endswith('days') else '') not in('I','I’m','I’ll','I’ve','I’d','English','Türkçe','İngilizce','TV','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday','January','February','March','April','May','June','July','August','September','October','November','December'):no(f'«{m[1]}»: имя или место без подстановки: {s}')
def foreign(x,n):
    '''В тексте на родном языке и в правиле не должно быть городов, стран и имён из чужих наборов'''
    other={w for m,v in LOCAL.items() if m!=n for w in v.values()}-set(LOCAL[n].values())
    extra={'ru':'Ташкент Самарканд Стамбул Анкар Турци Узбекистан Лондон Париж Том Томом','uz':'Moskva Istanbul Turkiya Rossiya London Parij Tom Anna','en':'Moscow Tashkent Samarkand Istanbul Ankara Russia Uzbekistan Maria','tr':'Moskova Taşkent Semerkant Özbekistan Rusya Londra Paris Tom Anna'}[n]
    t=json.dumps(x,ensure_ascii=False).replace('_','')
    return [w for w in other|set(extra.split())|({'Paris','Laura','dollar'} if n=='en' else {'London','Paris','Tom','Laura','Rex','dollar'}) if re.search(r'(?<!\w)'+re.escape(w)+(r'(?!\w)' if w in('Том','Tom','Anna') else '(?!n)' if w=='Russia' else '(?![a-zçğıöşü])' if w=='Kazan' else ''),t)]
ENGLISH=set("the a an am is are not isn’t aren’t i you he she it we they my your his its our their this that these those there have has do don’t and any of to in at under behind between near next what where whose who when why how much many can can’t does doesn’t because always usually often sometimes never every now let’s please yes no s was were wasn’t weren’t did didn’t went saw had ago yesterday".split())
TURKISH=set("ben benim onlar bunlar şunlar ve ne var yok mi mu evet hayır kitap ev evde evler anne anneler araba değilim geliyorum".split())
UZBEK=set("men sen u biz ular kitob uy choy bor yo‘q emas kim nima qayerda qayerga qayerdan qachon nega qanday nechta qancha bu shu bular menda menga mendan meni mening maktab ona onam keling kel".split())
def unmarked(s,n,lang):
    '''Изучаемый язык внутри объяснения стоит в _…_ или *…*, чтобы ученик отличал его с первого взгляда'''
    out='';key=own=False
    for p in re.split(r'(\*\*|\*|_)',s):
        if p=='*':key=not key
        elif p=='_':own=not own
        elif p!='**' and not key and not own:out+=p+' '
    for w in re.findall(r"(?<![\w’‘-])[^\W\d_]+(?:[’‘][^\W\d_]+)*",out):
        if lang=='ru':
            if re.search('[а-яё]',w.lower()):return w
        elif lang=='tr':
            if re.fullmatch(r'[a-zçğıöşü’]+',w.lower().replace('i̇','i')) and (n=='ru' or w.lower() in TURKISH or n=='en' and w.lower() in('bu','kim','sen','biz','siz','o') or re.search('[çğışöü]',w.lower())):return w
        elif lang=='uz':
            if n=='ru' and re.search('[a-z]',w.lower()) or n!='ru' and '‘' in w or n=='en' and w.lower() in UZBEK or n=='tr' and w.lower() in UZBEK-{'ona','sen','biz','kim','bu','men','kel'}:return w
        elif w not in('i','s') and not(n=='uz' and w in('his','it') or n=='tr' and w=='at' and s.endswith(' at.')) and re.fullmatch(r'[a-z]+(?:[’‘][a-z]+)*',w.lower()) and (n=='ru' or w.lower() in ENGLISH):return w
def plain_parts(l,n):
    yield l['title'][n]
    for p in l['rule'][n]:
        if isinstance(p,str):yield p
        elif 'head' in p:yield p['head']
        else:
            for r in p.get('table') or p['mistakes']:yield r[-1]
    for t in l['tasks']:yield t['why'][n]
for f in sorted(glob.glob('data/grammar/*.json')):
    lang=f.split('/')[-1][:-5];LOCAL=LOCALS[lang];own=set(LOCAL);ids=set()
    for l in json.load(open(f,encoding='utf-8')):
        i=l['id']
        def no(x):bad.append(f'{i}: {x}')
        if i in ids:no('id повторяется')
        ids.add(i)
        for k in set(re.findall(r'\{(\w+)\}',json.dumps(l,ensure_ascii=False))):
            if any(k not in v for v in LOCAL.values()):no(f'нет такой подстановки в LOCAL: {{{k}}}')
        for k in('title','rule'):
            if set(l[k])!=own:no(f'{k}: не те языки {set(l[k])}')
        if len({tuple(isinstance(p,str) for p in r) for r in l['rule'].values()})>1:print(i,'разное число абзацев или таблиц у родных языков (это не всегда ошибка)')
        for n,parts in l['rule'].items():
            for p in parts:
                texts=[p] if isinstance(p,str) else [p['head']] if set(p)=={'head'} else [c for r in p['table'] for c in r] if set(p)=={'table'} else [y for _,y,_ in p['mistakes']] if set(p)=={'mistakes'} else no(f'непонятная часть правила: {p}') or []
                for x in texts:
                    if any(len(re.findall(k,x))%2 for k in(r'\*\*',r'(?<!\*)\*(?!\*)','_')):no(f'непарные знаки ({n}): {x}')
                for a,_ in p.get('table',[]) if isinstance(p,dict) else []:
                    if re.search(r'[a-zçğıöşü‘]' if lang=='ru' else r'[а-яё‘]' if lang=='tr' else r'[а-яёğıçşöü]' if lang=='uz' else r'[а-яё‘ğıçöü]',re.sub(r'\{\w+\}','',a).lower()) and not any(v in a for v in LOCAL[n].values()):no(f'в левом столбце не изучаемый язык ({n}): {a}')
                if isinstance(p,dict) and 'mistakes' in p:
                    for a,y,_ in p['mistakes']:
                        if a==y.replace('*',''):no(f'ошибка не отличается от верного ({n}): {a}')
        for e in l['examples']:
            if set(e)!=own|{lang}:no(f'пример без перевода: {e}')
            if e.get(lang,'').count('*')%2 or '*' not in e.get(lang,''):no(f'выделение в примере: {e}')
        for n in own:
            for x in plain_parts(l,n):
                w=unmarked(x,n,lang)
                if re.search(r'(?<!\d):|:(?!\d)',x):no(f'двоеточие, маленький ученик его не поймёт ({n}): {x}')
                if w:no(f'слово изучаемого языка без разметки ({n}): «{w}» в «{x}»')
            for w in foreign([l['title'][n],l['rule'][n],[e[n] for e in l['examples']],[[t['tr'][n],t['why'][n]] for t in l['tasks']]],n):no(f'не из местности ученика ({n}): {w}')
        for s in[l['sample']]+[e[lang] for e in l['examples']]+[t.get('q') or ' '.join(t['build']) for t in l['tasks']]+[o for t in l['tasks'] for o in t.get('o',[])]:local(s,no)
        seen=set()
        for t in l['tasks']:
            n=t.get('q') or ' '.join(t['build'])
            if n in seen:no(f'задание повторяется: {n}')
            seen.add(n)
            if set(t['tr'])!=own or set(t['why'])!=own:no(f'нет перевода или объяснения: {n}')
            if 'q' in t:
                if t['q'].count('___')!=1:no(f'пропуск: {n}')
                if len(set(t['o']))!=len(t['o']) or len(t['o'])<2:no(f'варианты: {n}')
            elif t['end'] not in list('.?!') or len(t['build'])<3:no(f'сборка: {n}')
            for a in t.get('alt',[]):   # другой верный порядок тех же слов
                if sorted(a.split())!=sorted(n.split()) or a in(n,' '.join(n.split()[::-1])) or t['alt'].count(a)>1:no(f'другой порядок слов: {a}')
        print(i,'заданий',len(l['tasks']),'примеров',len(l['examples']))
th=[t for g in json.load(open('data/phrases.json',encoding='utf-8')) for t in g['themes']]
have=re.search(r'themes:(\d+),phrases:(\d+)',open('js/phrases.js',encoding='utf-8').read()).groups()
if have!=(str(len(th)),str(sum(len(t['items']) for t in th))):bad.append(f'PHRASE_COUNT в js/phrases.js: {have}')
# разговорник: у ученика не должно быть мест и имён чужой местности ни на одном из языков
PLACE={'uz':'Uzbek|O‘zbek|Özbek|узбек|Tashkent|Toshkent|Taşkent|Ташкент|Samar[kq]and|Semerkant|Самарканд|Bukhara|Buxoro|Buhara|Бухар|Laylo|Лайло',
'ru':'Russia|Rossiya|Rusya|Росси|Rus(?:cha|ça| tili)|русск|Mos[ck]o[wv]|Moskva|Москв|Kazan|Qozon|Казан|Vladimir|Владимир',
'tr':'Turk|Türk|турец|Турци|[Iİ]stanbul|Стамбул|An[kq]ara|Анкар|Bursa|Бурс|Ayşe|Ayshe|Айше','en':'England|Angliya|İngiltere|Англи|London|Londra|Лондон|Manchester|Манчестер|Oxford|Oksford|Оксфорд'}
seen=set()
for x in[x for t in th for x in t['items']]:
    by=x.get('by',{})
    if x['id'] in seen:bad.append(f'разговорник: id {x["id"]} повторяется')
    seen.add(x['id'])
    for n,v in[('общая',x),*by.items()]:
        if set(v)-{'id','by'}!={'en','ru','uz','tr'} or n!='общая' and n not in PLACE:bad.append(f'разговорник {x["id"]} ({n}): не все языки')
    for n in PLACE:
        t=json.dumps({k:v for k,v in by.get(n,x).items() if k!='by'},ensure_ascii=False)
        own=n in('ru','en') and 'Anna' in t
        for m,w in PLACE.items():
            if m!=n and (x['id'],n)!=('lang-04','en') and re.search(r'(?<!\w)(?:'+w+')',t):bad.append(f'разговорник {x["id"]}: не из местности ученика ({n}): {t}')
        if 'Anna' in t and not own:bad.append(f'разговорник {x["id"]}: чужое имя ({n}): {t}')
# китайские слова: data/zh.json и примеры data/explain/zh/, поля описаны в js/chinese.js. Верны ли тоны, отсюда не видно: новые слова сверять со словарём (tools/chinese.py check)
import sys,unicodedata;sys.path.insert(0,'tools')
from chinese import load,syllables,characters as han
words={str(w['id']):w for f in re.findall(r"'([\w-]+\.json)'",re.search(r'const FILES=\{(.*?)\}',open('js/app.js',encoding='utf-8').read())[1]) for w in json.load(open('data/'+f,encoding='utf-8'))}
zh=load();ALL={'ru','uz','tr','en'}
NAMES=set('Zhōngwén Zhōngguó Hànzì Yīngyǔ Fǎyǔ Lādīngyǔ Yìdàlì Àodàlìyà'.split())
for i,x in zh.items():
    def no(t):bad.append(f'китайский {i} {x.get("zh")}: {t}')
    if i not in words:no('нет такого id в списках слов');continue
    if words[i]['en'] in('the','a'):no('the и a в китайском не нужны')
    common=json.load(open(f'data/explain/{int(i)//100}.json',encoding='utf-8')).get(i)
    if not common:no('нет общего объяснения');continue
    e=x['ex'];own=set(e)-{'zh','py'}
    if set(x)-ALL-{'zh','py','ex','to'} or set(x.get('to',{}))-ALL:no(f'лишние поля {set(x)}')
    if own and own!=ALL:no(f'свой перевод примера не на всех языках {own}')
    if set(x)&ALL and not ALL<=set(x):no('своё объяснение не на всех языках')
    if len(han(x['zh']))!=len(x['zh']) or x['py']!=x['py'].strip().lower():no('слово или пиньинь')
    for z,y in((x['zh'],x['py']),(e['zh'],e['py'])):
        if unicodedata.normalize('NFC',y)!=y:no(f'знаки тонов отдельно от букв, нужен NFC: {y}')
        n=syllables(y)
        if n is None or len(n)!=len(han(z)):no(f'иероглифов {len(han(z))}, а слогов {n}: {y}')
    mark=re.findall(r'\*(.+?)\*',e['zh']);say=re.findall(r'\*(.+?)\*',e['py'])
    if mark!=[x['zh']] or len(say)!=1 or say[0].lower()!=x['py'] and x['zh'][0] not in '一不':no(f'выделено не то слово: {e["zh"]} {e["py"]}')
    big=[p for t in re.split('[.?!]',e['py'].replace('*','')) for p in t.split()[1:] if p!=p.lower() and p.strip(',') not in NAMES]
    if big:no(f'заглавная буква внутри предложения: {big}')
    if e['zh'][-1]+e['py'][-1] not in('。.','？?','！!') or re.search('[.,!?]',e['zh']) or re.search('[，。、！？]',e['py']):no(f'знаки препинания: {e["zh"]} {e["py"]}')
    for n in ALL:
        if not e.get(n,common['ex'].get(n)):no(f'нет перевода примера {n}')
        if ':' in x.get(n,'') or not x.get(n,'есть').strip():no(f'объяснение {n}: {x.get(n)}')
        for w in PLACE.values():
            if re.search(r'(?<!\w)(?:'+w+')',re.sub('Kazan(?=[aıdm])','',e.get(n,common['ex'].get(n,'')))):no(f'пример общий для всех родных языков, а в нём место или имя: {e.get(n,common["ex"].get(n))}')
# одно и то же слово везде записано одинаково: tàiyang на карточке и во всех примерах
# кроме разных слов с одними иероглифами: fēnzǐ это молекула, а fènzǐ человек из какой-то группы
TWO={'分子'};spelled={}
for i,x in zh.items():
    text,at,parts=han(x['ex']['zh']),0,[(x['zh'],x['py'])]
    for p in re.split(r'[\s*.,!?]+',x['ex']['py'].lower()):
        n=len(syllables(p) or []);parts.append((''.join(text[at:at+n]),p));at+=n
    for z,p in parts:
        if len(z)>1 and z not in TWO and spelled.setdefault(z,p)!=p:bad.append(f'китайский {i}: {z} записано {p}, а в другом месте {spelled[z]}')
print('китайских слов',len(zh))
print('\n'.join('ОШИБКА '+x for x in bad) or 'данные уроков и китайские слова в порядке');raise SystemExit(bool(bad))
