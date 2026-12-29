"""Проверка файлов уроков: data/grammar/*.json и число тем и фраз в js/phrases.js."""
import glob,json,re
bad=[]
for f in sorted(glob.glob('data/grammar/*.json')):
    lang=f.split('/')[-1][:-5];own={'ru','en','uz','tr'}-{lang};own-={'en'};ids=set()
    for l in json.load(open(f,encoding='utf-8')):
        i=l['id']
        def no(x):bad.append(f'{i}: {x}')
        if i in ids:no('id повторяется')
        ids.add(i)
        for k in('title','rule'):
            if set(l[k])!=own:no(f'{k}: не те языки {set(l[k])}')
        if len({tuple(isinstance(p,str) for p in r) for r in l['rule'].values()})>1:print(i,'разное число абзацев или таблиц у родных языков (это не всегда ошибка)')
        for n,parts in l['rule'].items():
            for p in parts:
                texts=[p] if isinstance(p,str) else [p['head']] if set(p)=={'head'} else [c for r in p['table'] for c in r] if set(p)=={'table'} else [y for _,y,_ in p['mistakes']] if set(p)=={'mistakes'} else no(f'непонятная часть правила: {p}') or []
                for x in texts:
                    marked=isinstance(p,str) or 'mistakes' in p
                    if x.count('*')%2 or '*' in re.sub(r'\*\*[^*]+\*\*|\*[^*]+\*','',x) or not marked and '*' in x:no(f'звёздочки ({n}): {x}')
                if isinstance(p,dict) and 'mistakes' in p:
                    for a,y,_ in p['mistakes']:
                        if a==y.replace('*',''):no(f'ошибка не отличается от верного ({n}): {a}')
        for e in l['examples']:
            if set(e)!=own|{lang}:no(f'пример без перевода: {e}')
            if e.get(lang,'').count('*')%2 or '*' not in e.get(lang,''):no(f'выделение в примере: {e}')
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
        print(i,'заданий',len(l['tasks']),'примеров',len(l['examples']))
th=[t for g in json.load(open('data/phrases.json',encoding='utf-8')) for t in g['themes']]
have=re.search(r'themes:(\d+),phrases:(\d+)',open('js/phrases.js',encoding='utf-8').read()).groups()
if have!=(str(len(th)),str(sum(len(t['items']) for t in th))):bad.append(f'PHRASE_COUNT в js/phrases.js: {have}')
print('\n'.join('ОШИБКА '+x for x in bad) or 'данные уроков в порядке');raise SystemExit(bool(bad))
