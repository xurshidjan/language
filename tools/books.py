"""Уроки по учебникам других авторов: data/syntax.json (Alhamami) и data/brown.json (Goold Brown), сразу на узбекском, русском и турецком; data/forbes.json (Forbes) и data/magnus.json (Магнус), книги о русском языке, на узбекском, английском и турецком.

python3 tools/books.py show syn-order gb-cases …   показать уроки в том же виде, в каком их пишут
python3 tools/books.py put уроки.txt …             записать уроки в файл книги: урок с тем же id заменяется целиком, номер и место остаются
python3 tools/books.py add дополнения.txt …        вставить в урок раздел «В разговоре» перед «Запомним» (повторный запуск заменяет его):
                                                   строка @id урока, потом «- объяснение на трёх языках» и строки таблицы «| …»
python3 tools/books.py more разделы.txt …          вставить ещё один раздел перед «В разговоре», прежний текст не трогая: @id урока,
                                                   «# заголовок», «- абзац», «| строка таблицы»
python3 tools/books.py fix правки.txt …            точечные правки: @id урока, пары строк «< старый кусок» и «> новый кусок» (во всех языках, где он есть),
                                                   «- русский» убрать строку таблицы, «+ после этой | русский | uz | en | tr» добавить,
                                                   «b слова / сборки | ещё верный порядок | -лишний порядок»,
                                                   «c слова / сборки | новые / слова | верный порядок = uz | en | tr» заменить сборку (перевод, только если предложение другое),
                                                   «o вопрос | неверный вариант | новый неверный вариант»,
                                                   «x старая ошибка | новая ошибка | как верно | uz | en | tr»
                                                   если хоть одна строка файла не подошла, не записывается ничего
python3 tools/books.py left                        каким урокам не хватает языка и у каких короткое объяснение

Как писать урок (поля через « | », порядок языков всегда uz | ru | tr):
=== id | предложение под названием
P номер части                          только у нового урока: он встанет в конец этой части
L глава на трёх языках (только у книги Goold Brown, можно не писать, тогда останется прежняя)
T название
- абзац объяснения
# подзаголовок
| по-английски | uz | ru | tr          строка таблицы, строки подряд это одна таблица
t [S [NP Ali] [VP sleeps]]             дерево
x с ошибкой | верно | почему uz | ru | tr
ru:- абзац только для русского, так же uz: и tr:, перед любой строкой объяснения
EX
по-английски | uz | ru | tr
TASKS
q Предложение с ___ | верный; второй; третий | перевод uz | ru | tr | почему uz | ru | tr
  (если в вариантах имя города, их тоже можно написать трижды, для каждого языка свои; точка с запятой в самом варианте пишется \\;)
u вопрос uz | ru | tr | фраза | варианты uz | варианты ru | варианты tr | перевод uz | ru | tr | почему uz | ru | tr
  (если варианты одинаковы для всех языков, например NP; VP; PP, они пишутся один раз)
b слова / по / порядку | . | перевод uz | ru | tr | почему uz | ru | tr | другой верный порядок | ещё один

У Forbes порядок языков uz | en | tr, в первом столбце русский, имена в русском тексте узбекские (Али, Азиз, Лайло, Нодира, Ташкент, Самарканд) в формах из RU_NAMES.

«=» вместо текста оставляет прежний на этом языке: пример, задание и ошибка находятся по английской фразе.
Имена и города в английском тексте пишутся узбекские (Ali, Aziz, Laylo, Nodira, Tashkent, Samarkand, Uzbekistan, Uzbek, Olapar):
они станут подстановками {man}, {boy}… и ученик увидит имена своей страны. В тексте на родном языке имена сразу местные.
"""
import json,re,sys
LANGS=('uz','ru','tr')
BOOK_LANGS={f'data/{k}.json':('uz','en','tr') for k in('forbes','magnus')};STUDIED=dict.fromkeys(BOOK_LANGS,'ru')   # остальные книги об английском
FILES={'syn-':'data/syntax.json','gb-':'data/brown.json','fb-':'data/forbes.json','mg-':'data/magnus.json'}
NAMES={'Ali':'man','Aziz':'boy','Laylo':'girl','Nodira':'girl2','Tashkent':'city','Samarkand':'city2','Uzbekistan':'country','Olapar':'dog','Uzbek':'nation'}
RU_NAMES={'Али':'man','Азиз':'boy','Азиза':'boyof','Азизу':'boyto','Азизом':'boywith','Лайло':'girl','Нодира':'girl2','Ташкент':'city','Ташкенте':'cityin','Ташкента':'cityof','Самарканд':'city2','Самарканде':'city2in','Узбекистан':'country','Узбекистане':'countryin','Олапар':'dog'}
NAMES|=RU_NAMES
BACK={'{%s}'%v:k for k,v in NAMES.items() if k not in RU_NAMES};RU_BACK={'{%s}'%v:k for k,v in RU_NAMES.items()}
def use(path):   # языки и подстановки книги
    global LANGS,S,back
    LANGS=BOOK_LANGS.get(path,('uz','ru','tr'));S=STUDIED.get(path,'en');b=RU_BACK if S=='ru' else BACK
    back=lambda s:re.sub(r'\{\w+\}',lambda m:b.get(m[0],m[0]),s)
S='en'
# подписи частей предложения в объяснении выделяются сами; турецкое O это ещё и «он», его размечать вручную
LABEL=r'OBJ|S|NP|VP|PP|AdjP|AdvP|Adj|Adv|Det|Aux|Conj|Neg|Pro|TP|CP|N′|V′|T′|S[VO][VOAC]*|V[SO][SO]|V|N|P|T|C|O|A'
def names(s):return re.sub(r'\b(%s)\b'%'|'.join(NAMES),lambda m:'{%s}'%NAMES[m[1]],s)
def back(s):return re.sub(r'\{\w+\}',lambda m:BACK.get(m[0],m[0]),s)
def label(s,n):
    lab=LABEL.replace('|O|','|') if n=='tr' else LABEL
    after=r'(?![\w‘′])' if n=='tr' else r'(?![\w’‘′])'
    parts=re.split(r'(_[^_]*_|\*(?!\*)[^*]+\*(?!\*))',s)
    return ''.join(x if i%2 else re.sub(r'(?<![\w’‘])(%s)%s'%(lab,after),r'_\1_',x) for i,x in enumerate(parts))
def plain(s):return re.sub(r'[_*]([^_*]+)[_*]',r'«\1»',s)   # в переводах разметки нет, английское слово берём в кавычки
def cut(s):return [x.replace('\\;',';') for x in re.split(r'(?<!\\);',s)]   # варианты ответа; сама точка с запятой в варианте пишется \;
def load(path):return json.load(open(path,encoding='utf-8'))
def save(path,x):open(path,'w',encoding='utf-8').write(json.dumps(x,ensure_ascii=False,separators=(',',':')))
def key(t):return t.get('q') or ' '.join(t['build'])
def parse(text,books):
    out=[]
    for block in re.split(r'^=== ',text,flags=re.M)[1:]:
        head,*lines=block.split('\n');i,*sample=[x.strip() for x in head.split(' | ')]
        path=next(p for s,p in FILES.items() if i.startswith(s));use(path);mark=label if path.endswith('syntax.json') else lambda s,n:s
        old=next((x for x in books[path] if x['id']==i),None)
        def no(x):sys.exit(f'{i}: {x}')
        new=re.search(r'^P (\d+)$',block,re.M)
        if not old and new:old={'id':i,'part':int(new[1]),'sample':'','title':{},'rule':{},'examples':[],'tasks':[]}
        if not old:no('нет такого урока в книге, сначала добавьте его место')
        l={k:v for k,v in old.items() if k in('id','part','no','level')}
        l|={'sample':names(sample[0]) if sample else old['sample'],'title':{},'rule':{n:[] for n in LANGS},'examples':[],'tasks':[]}
        was_ex={names(e[S]):e for e in old['examples']};was_task={names(key(t)):t for t in old['tasks']}
        was_bad={(n,names(a)):w for n in old['rule'] for p in old['rule'][n] if isinstance(p,dict) and 'mistakes' in p for a,_,w in p['mistakes']}
        bad={n:[] for n in LANGS};mode='rule'
        def put(n,kind,*c):
            R=l['rule'][n]
            if kind=='-':R.append(mark(c[0],n))
            elif kind=='#':R.append({'head':mark(c[0],n)})
            elif kind=='t':R.append({'tree':names(c[0])})
            elif kind=='|':
                row=[names(c[0]),mark(c[1],n)]
                if R and isinstance(R[-1],dict) and 'table' in R[-1]:R[-1]['table'].append(row)
                else:R.append({'table':[row]})
        def keep(s,value,what):
            if s!='=':return s
            if value is None:no(f'нет прежнего текста: {what}')
            return value
        for raw in lines:
            s=raw.strip()
            if not s or re.fullmatch(r'P \d+',s):continue
            if s in('EX','TASKS'):mode=s;continue
            f=[x.strip() for x in re.split(r'\s\|\s',s)]
            if mode=='EX':
                if len(f)!=4:no(f'{len(f)} полей в примере: {s}')
                e=names(f[0]);o=was_ex.get(e)
                l['examples'].append({S:e}|{n:plain(keep(v,o and o.get(n),s)) for n,v in zip(LANGS,f[1:])});continue
            if mode=='TASKS':
                k=s[0];f[0]=f[0][1:].strip()
                if s[1]!=' ' or k not in 'qub':no(f'непонятное задание: {s}')
                t={}
                if k=='u':
                    if len(f) not in(11,13):no(f'{len(f)} полей в вопросе: {s}')
                    q=names(f[3]);o=was_task.get(q);oa=(o or {}).get('ask')
                    t['ask']={n:mark(keep(v,oa and oa.get(n),s),n) for n,v in zip(LANGS,f)};t['q']=q;n_opts=len(f)-10
                    opts=[[plain(names(y.strip()) if n_opts==1 else y.strip()) for y in cut(x)] for x in f[4:4+n_opts]]
                    if n_opts==1:t['o']=opts[0]
                    else:
                        if len({len(x) for x in opts})>1:no(f'разное число вариантов: {s}')
                        t['o']=opts[0] if opts[0]==opts[1]==opts[2] else dict(zip(LANGS,opts))
                    rest=f[4+n_opts:]
                elif k=='q':
                    if len(f) not in(8,10):no(f'{len(f)} полей в задании: {s}')
                    t['q']=names(f[0]);n_opts=len(f)-7
                    t['o']=[names(y.strip()) for y in cut(f[1])] if n_opts==1 else {n:[y.strip() for y in cut(x)] for n,x in zip(LANGS,f[1:4])}
                    rest=f[1+n_opts:]
                else:
                    if len(f)<8:no(f'{len(f)} полей в сборке: {s}')
                    t['build']=names(f[0]).split(' / ');t['end']=f[1];rest=f[2:8]
                o=was_task.get(key(t))
                t['tr']={n:plain(keep(v,o and o['tr'].get(n),s)) for n,v in zip(LANGS,rest)}
                t['why']={n:mark(keep(v,o and o['why'].get(n),s),n) for n,v in zip(LANGS,rest[3:])}
                if k=='b' and len(f)>8:t['alt']=[names(x) for x in f[8:]]
                l['tasks'].append(t);continue
            only=re.match(r'(uz|ru|en|tr):(.*)',s)
            langs=(only[1],) if only else LANGS
            if only:s=only[2].strip();f=[x.strip() for x in re.split(r'\s\|\s',s)]
            k=s[0]
            if k in 'LT-#' and s[1]==' ':
                f[0]=f[0][1:].strip()
                if len(f)!=len(langs):no(f'{len(f)} полей вместо {len(langs)}: {s}')
                for n,v in zip(langs,f):
                    if k=='T':l['title'][n]=keep(v,old['title'].get(n),s)
                    elif k=='L':l['level']=(l['level'] if isinstance(l.get('level'),dict) else {})|{n:v}
                    else:put(n,k,v)
            elif k=='t' and s[1]==' ':
                for n in langs:put(n,'t',s[2:].strip())
            elif k=='|':
                f=[x.strip() for x in re.split(r'\s\|\s',s[1:].strip()+' ')];f[-1]=f[-1].strip()
                if len(f)!=len(langs)+1:no(f'{len(f)} полей в строке таблицы: {s}')
                for n,v in zip(langs,f[1:]):put(n,'|',f[0],v)
            elif k=='x' and s[1]==' ':
                f[0]=f[0][1:].strip()
                if len(f)!=len(langs)+2:no(f'{len(f)} полей в ошибке: {s}')
                for n,v in zip(langs,f[2:]):bad[n].append([names(f[0]),names(f[1]),mark(keep(v,was_bad.get((n,names(f[0]))),s),n)])
            else:no(f'непонятная строка: {s}')
        for n in LANGS:
            if bad[n]:l['rule'][n].append({'mistakes':bad[n]})
            if not l['rule'][n] or n not in l['title']:no(f'нет объяснения или названия, язык {n}')
        out.append((path,l))
    return out
TALK={'uz':'Suhbatda','en':'In a conversation','tr':'Konuşmada','ru':'В разговоре'}
KEEP={'uz':'Eslab qolamiz','en':'Let us remember','tr':'Aklımızda kalsın','ru':'Запомним'}
def add(text,books):
    for block in re.split(r'^@',text,flags=re.M)[1:]:
        i,*lines=[x.strip() for x in block.strip().split('\n')];path=next(p for s,p in FILES.items() if i.startswith(s));use(path)
        l=next((x for x in books[path] if x['id']==i),None) or sys.exit(f'{i}: нет такого урока')
        new={n:[{'head':TALK[n]}] for n in LANGS}
        for s in filter(None,lines):
            f=[x.strip() for x in re.split(r'\s\|\s',s[1:].strip())]
            if s[0] not in '-|' or len(f)!=3+(s[0]=='|'):sys.exit(f'{i}: {len(f)} полей: {s}')
            for n,v in zip(LANGS,f[-3:]):
                if s[0]=='-':new[n].append(v)
                elif isinstance(new[n][-1],dict) and 'table' in new[n][-1]:new[n][-1]['table'].append([names(f[0]),v])
                else:new[n].append({'table':[[names(f[0]),v]]})
        for n in LANGS:
            R=l['rule'][n];head=lambda t:next((k for k,p in enumerate(R) if isinstance(p,dict) and p.get('head')==t),None)
            a,b=head(TALK[n]),head(KEEP[n])
            if b is None:sys.exit(f'{i}: нет раздела «{KEEP[n]}»')
            R[b if a is None else a:b]=new[n]
        print(i,*(f"{n} {size(l['rule'][n])}" for n in LANGS))
def more(text,books):   # ещё один раздел перед «В разговоре»: @id, «# заголовок», абзацы и строки таблицы
    for block in re.split(r'^@',text,flags=re.M)[1:]:
        i,*lines=[x.strip() for x in block.strip().split('\n')];path=next(p for s,p in FILES.items() if i.startswith(s));use(path)
        l=next((x for x in books[path] if x['id']==i),None) or sys.exit(f'{i}: нет такого урока')
        new={n:[] for n in LANGS}
        for s in filter(None,lines):
            f=[x.strip() for x in re.split(r'\s\|\s',s[1:].strip())]
            if s[0] not in '#-|' or len(f)!=3+(s[0]=='|'):sys.exit(f'{i}: {len(f)} полей: {s}')
            for n,v in zip(LANGS,f[-3:]):
                if s[0]=='#':new[n].append({'head':v})
                elif s[0]=='-':new[n].append(v)
                elif isinstance(new[n][-1],dict) and 'table' in new[n][-1]:new[n][-1]['table'].append([names(f[0]),v])
                else:new[n].append({'table':[[names(f[0]),v]]})
        for n in LANGS:
            R=l['rule'][n];heads=[p.get('head') if isinstance(p,dict) else None for p in R]
            if not new[n] or 'head' not in new[n][0]:sys.exit(f'{i}: раздел начинается с заголовка')
            if new[n][0]['head'] in heads:sys.exit(f"{i}: такой раздел уже есть, «{new[n][0]['head']}»")
            at=next((heads.index(t) for t in (TALK[n],KEEP[n]) if t in heads),None)
            if at is None:sys.exit(f'{i}: нет раздела «{KEEP[n]}»')
            R[at:at]=new[n]
        print(i,*(f"{n} {size(l['rule'][n])}" for n in LANGS))
def fix(text,books):   # точечные правки: @id, затем пары «< старый кусок» и «> новый кусок», строки таблиц, сборки и варианты
    for block in re.split(r'^@',text,flags=re.M)[1:]:
        i,*lines=block.strip('\n').split('\n');i=i.strip();path=next(p for s,p in FILES.items() if i.startswith(s));use(path)
        l=next((x for x in books[path] if x['id']==i),None) or sys.exit(f'{i}: нет такого урока')
        def walk(x,f):
            if isinstance(x,str):return f(x)
            if isinstance(x,list):return [walk(v,f) for v in x]
            if isinstance(x,dict):return {k:v if k in('id','part') else walk(v,f) for k,v in x.items()}
            return x
        old=None
        for s in lines:
            if not s.strip():continue
            k,v=s[0],s[2:]
            if s[1:2]!=' ':sys.exit(f'{i}: непонятная строка: {s}')
            if k=='<':old=v
            elif k=='>':
                n=[0]
                def f(x):
                    n[0]+=x.count(old);return x.replace(old,v)
                new=walk(l,f)
                if old is None or not n[0]:sys.exit(f'{i}: не нашёл «{old}»')
                l.clear();l.update(new);print(i,n[0],'×',old[:60],'→',v[:60]);old=None
            elif k=='-':   # убрать строку таблицы с этим русским текстом
                n=0
                for g in LANGS:
                    for p in l['rule'][g]:
                        if isinstance(p,dict) and 'table' in p:
                            m=[r for r in p['table'] if r[0]!=names(v.strip())];n+=len(p['table'])-len(m);p['table']=m
                    l['rule'][g]=[p for p in l['rule'][g] if p!={'table':[]}]
                if not n:sys.exit(f'{i}: нет строки «{v}»')
                print(i,'убрана строка',v)
            elif k=='+':   # + после этой строки | русский | uz | en | tr
                at,ru,*tr=[x.strip() for x in re.split(r'\s\|\s',v)];n=0
                if len(tr)!=3:sys.exit(f'{i}: {len(tr)} переводов: {s}')
                for g,t in zip(LANGS,tr):
                    for p in l['rule'][g]:
                        if isinstance(p,dict) and 'table' in p:
                            j=next((j for j,r in enumerate(p['table']) if r[0]==names(at)),None)
                            if j is not None:p['table'].insert(j+1,[names(ru),t]);n+=1;break
                if n!=3:sys.exit(f'{i}: строка «{at}» нашлась {n} раз')
                print(i,'добавлена строка',ru)
            elif k=='x':   # x старая ошибка | новая ошибка | как верно | uz | en | tr
                b,bad,ok,*tr=[names(x.strip()) for x in re.split(r'\s\|\s',v)];n=0
                if len(tr)!=3:sys.exit(f'{i}: {len(tr)} пояснений: {s}')
                for g,t in zip(LANGS,tr):
                    for p in l['rule'][g]:
                        for m in p.get('mistakes',[]) if isinstance(p,dict) else []:
                            if m[0]==b:m[:]=[bad,ok,t];n+=1
                if n!=3:sys.exit(f'{i}: ошибка «{b}» нашлась {n} раз')
                print(i,'ошибка',b,'→',bad)
            elif k=='b':   # b слова / по / порядку | ещё верный порядок | -лишний порядок
                b,*alts=[x.strip() for x in re.split(r'\s\|\s',v)];t=next((t for t in l['tasks'] if t.get('build')==names(b).split(' / ')),None) or sys.exit(f'{i}: нет сборки «{b}»')
                for a in alts:
                    if a.startswith('-'):
                        if names(a[1:]) not in t.get('alt',[]):sys.exit(f'{i}: нет порядка «{a[1:]}»')
                        t['alt'].remove(names(a[1:]))
                    elif names(a) not in t.get('alt',[]):t.setdefault('alt',[]).append(names(a))
                if t.get('alt')==[]:del t['alt']
                print(i,'порядки слов',b,len(t.get('alt',[])))
            elif k=='c':   # c слова / сборки | новые / слова | верный порядок | ещё порядок = uz | en | tr   (перевод и пояснение, если предложение другое)
                v,_,tr=v.partition(' = ');b,n,*alts=[names(x.strip()) for x in re.split(r'\s\|\s',v)]
                t=next((t for t in l['tasks'] if t.get('build')==b.split(' / ')),None) or sys.exit(f'{i}: нет сборки «{b}»')
                t['build']=n.split(' / ');t.pop('alt',None)
                if alts:t['alt']=alts
                if tr:
                    tr=[names(x.strip()) for x in re.split(r'\s\|\s',tr)]
                    if len(tr)!=3:sys.exit(f'{i}: {len(tr)} переводов: {s}')
                    t['tr']=dict(zip(LANGS,tr))
                if tr or t['why']['en'].startswith('The sentence is _'):
                    r=n.replace(' / ',' ');r=r[0].upper()+r[1:]+('' if t['end']=='.' else t['end'])
                    r=f'_{r}_'+('.' if t['end']=='.' else '');t['why']=dict(zip(LANGS,(f'To‘g‘ri gap {r}',f'The sentence is {r}',f'Doğru cümle {r}')))
                print(i,'сборка',n,len(alts))
            elif k=='o':   # o вопрос | неверный вариант | новый неверный вариант
                q,a,n=[names(x.strip()) for x in re.split(r'\s\|\s',v)];t=next((t for t in l['tasks'] if t.get('q')==q and a in t['o'][1:]),None) or sys.exit(f'{i}: нет варианта «{a}» у «{q}»')
                if n in t['o']:sys.exit(f'{i}: вариант «{n}» уже есть')
                t['o'][t['o'].index(a)]=n;print(i,'вариант',a,'→',n)
            else:sys.exit(f'{i}: непонятная строка: {s}')
def show(l):
    langs=[n for n in LANGS if n in l['title']];r=[f"=== {l['id']} | {back(l['sample'])}"]
    lev=l.get('level')
    if lev:r.append('L '+(' | '.join(lev[n] for n in langs if n in lev) if isinstance(lev,dict) else lev))
    r.append('T '+' | '.join(l['title'][n] for n in langs))
    for n in langs:
        pre='' if len(langs)==1 else n+':'
        for p in l['rule'][n]:
            if isinstance(p,str):r.append(f'{pre}- {p}')
            elif 'head' in p:r.append(f"{pre}# {p['head']}")
            elif 'tree' in p:r.append(f"{pre}t {back(p['tree'])}")
            elif 'table' in p:r+=[f'{pre}| {back(a)} | {b}' for a,b in p['table']]
            else:r+=[f'{pre}x {back(a)} | {back(b)} | {c}' for a,b,c in p['mistakes']]
    r.append('EX');r+=[' | '.join([back(e[S])]+[e[n] for n in langs]) for e in l['examples']];r.append('TASKS')
    for t in l['tasks']:
        end=[t['tr'][n] for n in langs]+[t['why'][n] for n in langs]
        if 'build' in t:r.append('b '+' | '.join([back(' / '.join(t['build'])),t['end']]+end+[back(a) for a in t.get('alt',[])]))
        else:
            o=t['o'];join=lambda o:'; '.join(x.replace(';','\\;') for x in o);opts=[back(join(o))] if isinstance(o,list) else [join(o[n]) for n in langs]
            r.append(('u ' if 'ask' in t else 'q ')+' | '.join([t['ask'][n] for n in langs if 'ask' in t]+[back(t['q'])]+opts+end))
    return '\n'.join(r)
def size(parts):return sum(len(p) if isinstance(p,str) else len(p.get('head','')) or sum(len(c) for r in p.get('table',p.get('mistakes',[])) for c in r) for p in parts)
if __name__=='__main__':
    what,*args=sys.argv[1:] or ['']
    books={p:load(p) for p in FILES.values()}
    if what=='show':
        for i in args:
            use(next(p for s,p in FILES.items() if i.startswith(s)));print(show(next(l for b in books.values() for l in b if l['id']==i)),end='\n\n')
    elif what=='put':
        for f in args:
            for path,l in parse(open(f,encoding='utf-8').read(),books):
                b=books[path];use(path);at=next((k for k,x in enumerate(b) if x['id']==l['id']),None)
                if at is None:b.append(l);b.sort(key=lambda x:x['part'])
                else:b[at]=l
                print(l['id'],'| объяснение',*(f"{n} {size(l['rule'][n])}" for n in LANGS),'| примеров',len(l['examples']),'заданий',len(l['tasks']))
        for p,b in books.items():save(p,b)
    elif what=='add':
        for f in args:add(open(f,encoding='utf-8').read(),books)
        for p,b in books.items():save(p,b)
    elif what=='more':
        for f in args:more(open(f,encoding='utf-8').read(),books)
        for p,b in books.items():save(p,b)
    elif what=='fix':
        for f in args:fix(open(f,encoding='utf-8').read(),books)
        for p,b in books.items():save(p,b)
    elif what=='left':
        for p,b in books.items():
            use(p);miss=[l['id'] for l in b if set(l['title'])!=set(LANGS)];print(p,'всего',len(b),'не на трёх языках',len(miss),' '.join(miss))
            print('   короткое объяснение:',' '.join(f"{l['id']}({min(size(l['rule'][n]) for n in l['rule'])})" for l in b if set(l['title'])==set(LANGS) and min(size(l['rule'][n]) for n in LANGS)<1200))
    else:print(__doc__)
