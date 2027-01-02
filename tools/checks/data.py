"""Проверка данных: уроки data/grammar/*.json, разговорник data/phrases.json и data/phrases-zh.json, китайские слова data/zh.json и data/explain/zh/."""
import glob,itertools,json,re
bad=[]
js=open('js/grammar.js',encoding='utf-8').read();block=js[js.index('const LOCAL={'):js.index('const localize')]
BOOKS={k:(i,n,l.split()) for k,i,l,n in re.findall(r"^  (\w+):\{id:'([\w-]+)',langs:'([\w ]+)',.*?count:(\d+)",js,re.M)}  # учебники других авторов и родные языки, на которых они готовы
LOCALS={g:{n:dict(re.findall(r"(\w+):'([^']+)'",v)) for n,v in re.findall(r'^  (\w\w):\{(.*?)\}',b,re.M)} for g,b in re.findall(r'(\w\w):\{\n(.*?)\n\}',block,re.S)}
LOCAL={}  # имена и места изучаемого языка, файл которого проверяется
MONTHS='Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık'.split()   # в дате по-турецки с большой буквы
opts=lambda t:[y for x in t['o'].values() for y in x] if isinstance(t.get('o'),dict) else t.get('o',[])   # варианты ответа: общие или свои у каждого родного языка
def local(s,no,book=False):
    '''В общем тексте на изучаемом языке имена и места только подстановками'''
    for k in re.findall(r'\{(\w+)\}',s):
        for n,v in LOCAL.items():
            if k not in v:no(f'нет подстановки {k} для {n}')
    if re.search(r'\b(London|Paris|Tashkent|Moscow|Istanbul|Turkey|Russia|Uzbekistan|Moskova|Taşkent|İstanbul|Türkiye|Rusya|Özbekistan|Tom|Anna|Ali|dollars?|Москв\w*|Росси\w*|Ташкент\w*|Самарканд\w*|Лондон\w*|Стамбул\w*|Анна|Антон|Toshkent|Samarqand|Moskva|Rossiya|Angliya|Turkiya|Emma|Ayshe)\b',s):no(f'место или имя без подстановки: {s}')
    if LOCAL is LOCALS['en'] and re.search(r'\b(?:%s)\b'%'|'.join(w for v in LOCAL.values() for w in v.values()),s,re.I):no(f'имя или место большими или маленькими буквами, подстановка не сработает: {s}')
    if book:return   # в книгах о языке много обозначений (NP, VP) и названий (Greek), там смотрим только города и имена
    for m in re.finditer(r"(?<=[\w,] )[*]*([A-ZÇĞİÖŞÜА-ЯЁ][\w’]*)",re.sub(r'\{\w+\}','x',s)):
        if m[1].split('’')[0] not in MONTHS and m[1].removesuffix('days')+('day' if m[1].endswith('days') else '') not in('I','I’m','I’ll','I’ve','I’d','English','Türkçe','İngilizce','TV','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday','January','February','March','April','May','June','July','August','September','October','November','December'):no(f'«{m[1]}»: имя или место без подстановки: {s}')
def foreign(x,n):
    '''В тексте на родном языке и в правиле не должно быть городов, стран и имён из чужих наборов'''
    other={w for m,v in LOCAL.items() if m!=n for w in v.values()}-set(LOCAL[n].values())
    extra={'ru':'Ташкент Самарканд Стамбул Анкар Турци Узбекистан Лондон Париж Том Томом','uz':'Moskva Istanbul Turkiya Rossiya London Parij Tom Anna','en':'Moscow Tashkent Samarkand Istanbul Ankara Russia Uzbekistan Maria','tr':'Moskova Taşkent Semerkant Özbekistan Rusya Londra Paris Tom Anna'}[n]
    t=json.dumps(x,ensure_ascii=False).replace('_','')
    return [w for w in other|set(extra.split())|({'Paris','Laura','dollar'} if n=='en' else {'London','Paris','Tom','Laura','Rex','dollar'}) if re.search(r'(?<!\w)'+re.escape(w)+(r'(?!\w)' if w in('Том','Tom','Anna') else '(?!n)' if w=='Russia' else '(?![a-zçğıöşü])' if w=='Kazan' else ''),t) or re.search(r'(?<!\w)%s(?!\w)'%re.escape(w.upper()),t)]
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
        elif w not in('i','s') and not(n=='uz' and w in('his','it','His','It') or n=='tr' and w=='at' and s.endswith(' at.')) and re.fullmatch(r'[a-z]+(?:[’‘][a-z]+)*',w.lower()) and (n=='ru' or w.lower() in ENGLISH):return w
def plain_parts(l,n):
    yield l['title'][n]
    for p in l['rule'][n]:
        if isinstance(p,str):yield p
        elif 'tree' in p:continue
        elif 'head' in p:yield p['head']
        else:
            for r in p.get('table') or p['mistakes']:yield r[-1]
    for t in l['tasks']:
        yield t['why'][n]
        if 'ask' in t:yield t['ask'][n]
for f in sorted(glob.glob('data/grammar/*.json'))+[f'data/{k}.json' for k in BOOKS]:
    key=f.split('/')[-1][:-5];syntax=key in BOOKS   # учебник другого автора: родных языков может быть больше, чем уже открыто
    lang='ru' if key in('forbes','magnus') else 'en' if syntax else key;LOCAL=LOCALS[lang];ids=set()
    for l in json.load(open(f,encoding='utf-8')):
        i=l['id'];own=set(l['title']) if syntax and set(l['title'])>=set(BOOKS[key][2]) else set(BOOKS[key][2]) if syntax else set(LOCAL)
        def no(x):bad.append(f'{i}: {x}')
        if i in ids or [k for k,(start,*_) in BOOKS.items() if i.startswith(start)]!=[key]*syntax:no('id повторяется или не от той книги')
        ids.add(i)
        for k in set(re.findall(r'\{(\w+)\}',json.dumps(l,ensure_ascii=False))):
            if any(k not in v for v in LOCAL.values()):no(f'нет такой подстановки в LOCAL: {{{k}}}')
        if key in('brown','forbes','magnus') and not(isinstance(l['part'],int) and 0<=l['part']<(6 if key=='brown' else 10) and (set(l['level'])>=own if isinstance(l['level'],dict) else own=={'uz'})):no('нет части или главы')
        if key=='syntax' and(l['no']!=f"{(len(ids)-1)//5+1}.{(len(ids)-1)%5+1}" or l['part']!=(len(ids)-1)//5):no('номер урока не как в учебнике')
        for k in('title','rule'):
            if set(l[k])!=own:no(f'{k}: не те языки {set(l[k])}')
        if len({tuple(isinstance(p,str) for p in r) for r in l['rule'].values()})>1:print(i,'разное число абзацев или таблиц у родных языков (это не всегда ошибка)')
        for n,parts in l['rule'].items():
            for p in parts:
                texts=[p] if isinstance(p,str) else [p['head']] if set(p)=={'head'} else [] if set(p)=={'tree'} and p['tree'].count('[')==p['tree'].count(']')>1 else [c for r in p['table'] for c in r] if set(p)=={'table'} else [y for _,y,_ in p['mistakes']] if set(p)=={'mistakes'} else no(f'непонятная часть правила: {p}') or []
                for x in texts:
                    if any(len(re.findall(k,x))%2 for k in(r'\*\*',r'(?<!\*)\*(?!\*)','_')):no(f'непарные знаки ({n}): {x}')
                for a,_ in p.get('table',[]) if isinstance(p,dict) else []:
                    if re.search(r'[a-zçğıöşü‘]' if lang=='ru' else r'[а-яё‘]' if lang=='tr' else r'[а-яёğıçşöü]' if lang=='uz' else r'[а-яё‘ğıçöü]',re.sub(r'\{\w+\}','',a).lower()) and not any(v in a for v in LOCAL[n].values()):no(f'в левом столбце не изучаемый язык ({n}): {a}')
                if isinstance(p,dict) and 'mistakes' in p:
                    for a,y,_ in p['mistakes']:
                        if a==y.replace('*',''):no(f'ошибка не отличается от верного ({n}): {a}')
        for e in l['examples']:
            if set(e)!=own|{lang}:no(f'пример без перевода: {e}')
            if any(re.search('[*_]',e[n]) for n in own):no(f'разметка в переводе примера: {e}')
            if e.get(lang,'').count('*')%2 or '*' not in e.get(lang,''):no(f'выделение в примере: {e}')
        for n in own:
            for x in plain_parts(l,n):
                w=unmarked(x,n,lang)
                if re.search(r'(?<!\d):|:(?!\d)',x):no(f'двоеточие, маленький ученик его не поймёт ({n}): {x}')
                if w:no(f'слово изучаемого языка без разметки ({n}): «{w}» в «{x}»')
            for w in foreign([l['title'][n],l['rule'][n],[e[n] for e in l['examples']],[[t['tr'][n],t['why'][n]] for t in l['tasks']]],n):no(f'не из местности ученика ({n}): {w}')
        if not syntax or own!={'uz'}:
         for s in[l['sample']]+[e[lang] for e in l['examples']]+[t.get('q') or ' '.join(t['build']) for t in l['tasks']]+[o for t in l['tasks'] if not isinstance(t.get('o'),dict) for o in t.get('o',[])]:local(s,no,syntax)
        seen=set()
        for t in l['tasks']:
            n=t.get('q') or ' '.join(t['build'])
            if n in seen:no(f'задание повторяется: {n}')
            seen.add(n)
            if set(t['tr'])!=own or set(t['why'])!=own:no(f'нет перевода или объяснения: {n}')
            if re.search('[*_]',''.join(t['tr'].values())+''.join(opts(t))+t.get('q','').replace('___','')):no(f'разметка в задании: {n}')
            if 'q' in t:
                if t['q'].count('___')!=1 and not('ask' in t and '___' not in t['q']):no(f'пропуск: {n}')
                for o in(t['o'].values() if isinstance(t['o'],dict) else [t['o']]):
                    if len(set(o))!=len(o) or len(o)<2:no(f'варианты: {n}')
                if isinstance(t['o'],dict) and not set(t['o'])>=own:no(f'варианты не на всех языках: {n}')
            elif t['end'] not in list('.?!') or len(t['build'])<3:no(f'сборка: {n}')
            if 'build' in t and len(t['build'])<5 and 1+len(t.get('alt',[]))>=len(set(itertools.permutations(t['build']))):no(f'верен любой порядок слов, ошибиться нельзя: {n}')
            if 'build' in t and lang=='ru' and syntax and f"_{n[0].upper()+n[1:]}{t['end'].strip('.')}_" not in t['why']['en']:no(f'предложение в пояснении не такое, как в сборке (запятая, тире?): {n}')
            for a in t.get('alt',[]):   # другой верный порядок тех же слов
                if sorted(a.split())!=sorted(n.split()) or a==n or t['alt'].count(a)>1:no(f'другой порядок слов: {a}')
        print(i,'заданий',len(l['tasks']),'примеров',len(l['examples']))
lessons=','.join(f'{g}:{len(json.load(open(f"data/grammar/{g}.json",encoding="utf-8")))}' for g in('en','ru','tr','uz'))
for k,(_,n,_) in BOOKS.items():
    if len(json.load(open(f'data/{k}.json',encoding='utf-8')))!=int(n):bad.append(f'count книги {k} в js/grammar.js')
if f'const LESSON_COUNT={{{lessons}}};' not in js:bad.append(f'LESSON_COUNT в js/grammar.js, должно быть {lessons}')
groups=json.load(open('data/phrases.json',encoding='utf-8'));th=[t for g in groups for t in g['themes']];phrases_zh=json.load(open('data/phrases-zh.json',encoding='utf-8'))
code,icons=[open(f'js/{x}.js',encoding='utf-8').read() for x in('phrases','icons')]
# сколько тем и фраз видно ученику: у группы с only свой язык, фраз без китайского в китайском разговорнике нет
def amount(l):
    t=[[x for x in t['items'] if l!='zh' or x['id'] in phrases_zh] for g in groups if g.get('only',l)==l for t in g['themes']]
    return f'{l}:[{len(t)},{sum(map(len,t))}]'
if f"const PHRASE_COUNT={{{amount('all')},{amount('zh')}}};" not in code:bad.append(f"PHRASE_COUNT в js/phrases.js, должно быть {amount('all')},{amount('zh')}")
for t in groups+th:
    if f"'{t['icon']}':" not in icons:bad.append(f'разговорник, {t["id"]}: нет значка {t["icon"]}')
# разговорник: у ученика не должно быть мест и имён чужой местности ни на одном из языков
PLACE={'uz':'Uzbek|O‘zbek|Özbek|узбек|Tashkent|Toshkent|Taşkent|Ташкент|Samar[kq]and|Semerkant|Самарканд|Bukhara|Buxoro|Buhara|Бухар|Laylo|Лайло|Aziz|Азиз',
'ru':'Russia|Rossiya|Rusya|Росси|Rus(?:cha|ça| tili)|русск|Mos[ck]o[wv]|Moskva|Москв|Kazan|Qozon|Казан|Vladimir|Владимир|Anton|Антон',
'tr':'Turk|Türk|турец|Турци|[Iİ]stanbul|Стамбул|An[kq]ara|Анкар|Bursa|Бурс|Ayşe|Ayshe|Айше|Emre|Эмре','en':'England|Angliya|İngiltere|Англи|London|Londra|Лондон|Manchester|Манчестер|Oxford|Oksford|Оксфорд|(?:Tom(?:man)?|Том)(?![a-zа-я])'}
PLACE_ZH={'uz':'乌兹别克|塔什干|撒马尔罕|布哈拉|莱洛|阿齐兹','ru':'俄|莫斯科|喀山|弗拉基米尔|安东|安娜','tr':'土耳其|伊斯坦布尔|安卡拉|布尔萨|艾谢|埃姆雷','en':'英国|伦敦|曼彻斯特|牛津|汤姆'}
NO_ZH={'party-11','hospital-11','social-01'}  # по-китайски так не говорят или нужны латинские буквы: «Будьте здоровы!» после чихания, группа крови A, Telegram
seen=set();keys=set()
for t,x in[(t,x) for t in th for x in t['items']]:
    by=x.get('by',{});sign=t['id']=='signs'
    if x['id'] in seen:bad.append(f'разговорник: id {x["id"]} повторяется')
    seen.add(x['id'])
    for n,v in[('общая',x),*by.items()]:
        if set(v)-{'id','by'}!={'en','ru','uz','tr'} or n!='общая' and n not in PLACE:bad.append(f'разговорник {x["id"]} ({n}): не все языки')
        for l,s in v.items():   # запись во всех фразах одна: голос читает их как написано
            if l in('id','by'):continue
            plain=re.sub(r' ?\([^)]*\)','',s)
            if not re.fullmatch(r"[\w ,.?!…()‘’-]+",s) or re.search(r'\d|_|  |^ | $| [,.?!)]|\( ',s):bad.append(f'разговорник {x["id"]} {l}, лишние знаки: {s}')
            if not s[0].isupper() or sign==(plain[-1] in '.?!'):bad.append(f'разговорник {x["id"]} {l}, большая буква или знак в конце: {s}')
            if re.search(r"[а-яё][a-z]|[a-z][а-яё]",s,re.I) or l!='ru' and (re.search('[а-яё]',s,re.I) or '(' in s):bad.append(f'разговорник {x["id"]} {l}, чужие буквы или скобки: {s}')
            if l=='uz' and re.search('(?i)[og]’|[^og]‘',s) or l in('en','tr') and '‘' in s:bad.append(f'разговорник {x["id"]} {l}, не тот апостроф: {s}')
        key=x['id']+('' if n=='общая' else '-'+n);keys.add(key)
        if (key in phrases_zh)==(x['id'] in NO_ZH):bad.append(f'разговорник {key}: в data/phrases-zh.json '+('есть фраза из NO_ZH' if key in phrases_zh else 'нет китайского'))
    for n in PLACE:
        zh_text=phrases_zh.get(f'{x["id"]}-{n}' if n in by else x['id'],{'zh':''})['zh']
        for m,w in PLACE_ZH.items():
            if m!=n and (x['id'],n)!=('lang-04','en') and re.search(w,zh_text.replace('英语','').replace('安娜','' if n=='en' else '安娜')):bad.append(f'разговорник {x["id"]}: в китайском не из местности ученика ({n}): {zh_text}')
        t=json.dumps({k:v for k,v in by.get(n,x).items() if k!='by'},ensure_ascii=False)
        own=n in('ru','en') and 'Anna' in t
        for m,w in PLACE.items():
            if m!=n and (x['id'],n)!=('lang-04','en') and re.search(r'(?<!\w)(?:'+w+')',t):bad.append(f'разговорник {x["id"]}: не из местности ученика ({n}): {t}')
        if 'Anna' in t and not own:bad.append(f'разговорник {x["id"]}: чужое имя ({n}): {t}')
for k in set(phrases_zh)-keys:bad.append(f'data/phrases-zh.json: лишняя фраза {k}')
# китайские слова: data/zh.json и примеры data/explain/zh/, поля описаны в js/chinese.js. Верны ли тоны, отсюда не видно: новые слова сверять со словарём (tools/chinese.py check)
import sys,unicodedata;sys.path.insert(0,'tools')
from chinese import load,syllables,characters as han
words={str(w['id']):w for f in re.findall(r"'([\w-]+\.json)'",re.search(r'const FILES=\{(.*?)\}',open('js/app.js',encoding='utf-8').read())[1]) for w in json.load(open('data/'+f,encoding='utf-8'))}
zh=load();ALL={'ru','uz','tr','en'}
# собственные имена, их пишем с большой буквы
NAMES=set("""Zhōngwén Zhōngguó Hànzì Běijīng Chángchéng Wēixìn Zhīfùbǎo Yīngyǔ Yīngwén Yīngguó Fǎyǔ Lādīngyǔ Yìdàlì Àodàlìyà Éyǔ Éluósī Mùsīlín Jīdūtú
Wūzībiékèyǔ Wūzībiékèsītǎn Tǔ'ěrqí Tǔ'ěrqíyǔ Āndōng Ānnà Āqízī Láiluò Āimǔléi Àixiè Tāngmǔ Mòsīkē Kāshān Fúlājīmǐ'ěr
Tǎshígān Sāmǎ'ěrhǎn Bùhālā Yīsītǎnbù'ěr Ānkǎlā Bù'ěrsà Lúndūn Mànchèsītè Niújīn""".split())
def chinese_text(z,y,no,sign=False):   # общее для примеров и фраз: слоги, знаки тонов, большие буквы, знаки препинания
    if unicodedata.normalize('NFC',y)!=y:no(f'знаки тонов отдельно от букв, нужен NFC: {y}')
    n=syllables(y)
    if n is None or len(n)!=len(han(z)):no(f'иероглифов {len(han(z))}, а слогов {n}: {y}')
    plain=y.replace('*','');big=[p for t in re.split('[.?!]',plain) for p in t.split()[1:] if p!=p.lower() and p.strip(',') not in NAMES]
    if big or not plain[0].isupper():no(f'большие буквы: {y}')
    marks=[m.translate(str.maketrans('。？！，、','.?!,,')) for m in re.findall('[^*\u4e00-\u9fff]',z)]
    if set(marks)-set('.?!,') or marks!=re.findall('[.?!,]',plain) or re.search(r"[^\w ,.?!'*]|\d|  | [,.?!]|[,.?!]\w",y) or (z[-1] in '。？！')==sign:no(f'знаки препинания: {z} {y}')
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
    n=syllables(x['py'])
    if unicodedata.normalize('NFC',x['py'])!=x['py'] or n is None or len(n)!=len(x['zh']):no(f'пиньинь слова: {x["py"]}')
    chinese_text(e['zh'],e['py'],no)
    mark=re.findall(r'\*(.+?)\*',e['zh']);say=re.findall(r'\*(.+?)\*',e['py'])
    if mark!=[x['zh']] or len(say)!=1 or say[0].lower()!=x['py'] and x['zh'][0] not in '一不':no(f'выделено не то слово: {e["zh"]} {e["py"]}')
    for n in ALL:
        if not e.get(n,common['ex'].get(n)):no(f'нет перевода примера {n}')
        if ':' in x.get(n,'') or not x.get(n,'есть').strip():no(f'объяснение {n}: {x.get(n)}')
        for w in PLACE.values():
            if re.search(r'(?<!\w)(?:'+w+')',re.sub('Kazan(?=[aıdm])','',e.get(n,common['ex'].get(n,'')))):no(f'пример общий для всех родных языков, а в нём место или имя: {e.get(n,common["ex"].get(n))}')
for k,x in phrases_zh.items():
    if set(x)!={'zh','py'}:bad.append(f'китайская фраза {k}: лишние поля')
    chinese_text(x['zh'],x['py'],lambda t:bad.append(f'китайская фраза {k}: {t}'),k.startswith('signs-'))
# одно и то же слово везде записано одинаково: tàiyang на карточке, во всех примерах и фразах
# TWO: разные слова с одними иероглифами: fēnzǐ это молекула, а fènzǐ человек из какой-то группы
# APART: и слово, и просто соседи: gèrén это личный, а sān ge rén три человека
TWO={'分子'};APART=set('个人 最近 一起 十分 一夜 才能 有钱 多次 地下 还是 一点 马上 不用 班车 无人 一样'.split());spelled={};runs=[]
for i,word,text,py in[(i,[(x['zh'],x['py'])],x['ex']['zh'],x['ex']['py']) for i,x in zh.items()]+[('фраза '+k,[],x['zh'],x['py']) for k,x in phrases_zh.items()]:
    text,at,parts=han(text),0,word
    for piece in re.split(r'[*.,!?]+',py.lower()):
        run=[]
        for p in piece.split():
            n=len(syllables(p) or []);run.append((''.join(text[at:at+n]),p));at+=n
        runs.append((i,run));parts=parts+run
    for z,p in parts:
        if len(z)>1 and z not in TWO and spelled.setdefault(z,p)!=p:bad.append(f'китайский {i}: {z} записано {p}, а в другом месте {spelled[z]}')
for i,run in runs:
    for a in range(len(run)):
        if a and run[a-1][0]=='第':continue  # dì yī cì, хотя само по себе yí cì
        for b in range(a+2,min(a+4,len(run))+1):
            z,p=''.join(w[0] for w in run[a:b]),' '.join(w[1] for w in run[a:b])
            if z not in APART and spelled.get(z,p)!=p:bad.append(f'китайский {i}: {z} записано {p}, а в другом месте {spelled[z]}; если это не то же слово, добавить его в APART')
print('китайских слов',len(zh),'фраз',len(phrases_zh))
# озвучка: проверенные записи не тронуты и сделаны с этих же текстов
sys.path.insert(0,'tools');import voices
closed,info=voices.state();bad+=closed;print(*info,sep='\n')
print('\n'.join('ОШИБКА '+x for x in bad) or 'данные уроков, китайские слова и озвучка в порядке');raise SystemExit(bool(bad))
