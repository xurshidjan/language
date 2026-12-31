"""Озвучка новыми голосами через Azure Speech: слова audio/<язык>/<слово>.mp3, фразы audio/phrases/<язык>/<id>.mp3.

Запуск из папки проекта (нужны numpy и ffmpeg):
  python tools/voices.py try            первый набор слов (20) и первая тема разговорника (20 фраз) для каждого голоса
  python tools/voices.py all ru tr      всё, чего ещё нет, для этих языков; без языков для всех
  python tools/voices.py try --check    то же с проверкой каждой записи

Готовые файлы остаются как есть. Записать заново: удалить файл и запустить ещё раз.
Ключ берётся из переменной AZURE_SPEECH_KEY. В облачной сессии её нет: ключ к запросу добавляет сама среда.

Без --check голос читает один раз, запись сохраняется как есть. С --check каждая запись проверяется: не пустая ли она, нет ли после слова лишнего звука, не слишком ли она длинная или короткая.
Неудачную голос читает заново, до TRIES раз. Что не вышло и что стоит послушать, скрипт печатает.
Тишина по краям обрезается, громкость у всех голосов одна.
"""
import collections, concurrent.futures as cf, json, os, re, subprocess, sys, threading, time, urllib.error, urllib.request
from xml.sax.saxutils import escape
import numpy as np

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
sys.path.insert(0, 'tools')
from chinese import syllables

# Голоса выбрал пользователь 31.12.2026. Всё стандартное: скорость, стиль и температуру не менять
#          голос                            скорость  стиль
VOICES = {
    'zh': ('zh-CN-YunxiNeural', '', ''),
    'ru': ('ru-RU-DmitryNeural', '', ''),
    'tr': ('tr-TR-Ahmet:DragonLatestNeural', '', ''),
    'en': ('en-GB-Ryan:DragonHDLatestNeural', '', ''),
    'en-US': ('en-US-Andrew:DragonHDLatestNeural', '', ''),
    'uz': ('uz-UZ-SardorNeural', '', ''),
}
OUT = 'audio'
LISTS = ['ngsl', 'ngsl-spoken', 'ndl', 'nawl', 'tsl', 'bsl', 'fel', 'ngsl-supplemental']
RATE = 24000      # отсчётов в секунду
LOUD = -19        # общая громкость, дБ
CHECK = '--check' in sys.argv
TRIES = 8         # сколько раз читать заново, если запись не удалась
PER_SECOND = 16   # чаще Azure отвечает 429
URL = f"https://{os.environ.get('AZURE_SPEECH_REGION', 'westeurope')}.tts.speech.microsoft.com/cognitiveservices/v1"


# --- что записывать ---
def read(path):
    return json.load(open(path, encoding='utf-8'))


def file_name(word):  # то же правило, что fileName и say в js/app.js
    word = re.sub(r'^(March|May|Земля|Yer|Dünya)$', lambda m: m[0].lower(), word)
    word = re.sub(r'[<>:"/\\|?*]', '', word)
    return re.sub(r'(?i)^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?=\.|$)', r'\1_', word)


def words(lang, first=None):
    """{имя файла: (текст, пиньинь)}; first: только столько первых слов уровня A1, это первый набор карточек."""
    rows = [w for name in LISTS for w in read(f'data/{name}.json')]
    if first:
        rows = [w for w in read('data/ngsl.json') if w['level'] == 'A1']
    out = {}
    if lang == 'zh':
        chinese, sounds = read('data/zh.json'), collections.defaultdict(set)
        for x in chinese.values():
            sounds[x['zh']].add(x['py'])
        for w in rows:
            x = chinese.get(str(w['id']))
            if x:  # у 打, 系 и 啊 по два чтения, поэтому в имени ещё и пиньинь
                out.setdefault(x['zh'] if len(sounds[x['zh']]) == 1 else f"{x['zh']} {x['py']}", (x['zh'], x['py']))
    else:
        texts = [w[lang[:2]] for w in rows]
        if not first:  # у китайских слов бывает свой перевод: 哥哥 это «старший брат»
            texts += [x['to'][lang[:2]] for x in read('data/zh.json').values() if lang[:2] in x.get('to', {})]
        for value in texts:
            for part in value.split(' / '):
                text = re.sub(r' \(.*\)', '', part)
                # «-den» и «… orqali»: чёрточку и многоточие вслух не читаем
                out.setdefault(file_name(text), (re.sub(r'\s+', ' ', re.sub(r'^-|-$|…', '', text)).strip(), ''))
    out = dict(list(out.items())[:first])
    return out


def phrases(lang, first=None):
    """{имя файла: (текст, пиньинь)}; у фразы с местными именами и городами есть варианты <id>-<родной>."""
    out, chinese = {}, read('data/phrases-zh.json')
    for group in read('data/phrases.json'):
        if group.get('only', lang) != lang:
            continue
        for x in (x for theme in group['themes'] for x in theme['items']):
            for name, v in [(x['id'], x)] + [(f"{x['id']}-{n}", v) for n, v in x.get('by', {}).items() if n != lang[:2]]:
                if lang == 'zh':
                    if name in chinese:
                        out[name] = chinese[name]['zh'], chinese[name]['py']
                else:  # окончание для женщин в скобках, «Я устал(а)», не читаем: голоса мужские
                    out[name] = re.sub(r' ?\([^)]*\)', '', v[lang[:2]]), ''
    return dict(list(out.items())[:first])


# --- запрос к Azure ---
lock, turn = threading.Lock(), [0.0]
billed = [0]


def ask(lang, body):
    """Готовый звук: числа от -1 до 1."""
    voice, rate, style = VOICES[lang]
    if style:
        body = f"<mstts:express-as style='{style}'>{body}</mstts:express-as>"
    if rate:
        body = f"<prosody rate='{rate}'>{body}</prosody>"
    ssml = ("<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xmlns:mstts='https://www.w3.org/2001/mstts' "
            f"xml:lang='{voice[:5]}'><voice name='{voice}'>{body}</voice></speak>")
    headers = {'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'raw-24khz-16bit-mono-pcm', 'User-Agent': 'words-game'}
    if os.environ.get('AZURE_SPEECH_KEY'):
        headers['Ocp-Apim-Subscription-Key'] = os.environ['AZURE_SPEECH_KEY']
    for attempt in range(7):
        with lock:
            wait = max(0, turn[0] - time.time())
            turn[0] = max(turn[0], time.time()) + 1 / PER_SECOND
        time.sleep(wait)
        try:
            with urllib.request.urlopen(urllib.request.Request(URL, ssml.encode(), headers), timeout=60) as r:
                sound = r.read()
            billed[0] += len(body) + len(re.findall('[\u4e00-\u9fff]', body))
            return np.frombuffer(sound, '<i2').astype(float) / 32768
        except urllib.error.HTTPError as e:
            if e.code == 400:
                raise ValueError(f'Azure не принял запрос: {body}')
            if e.code not in (429, 500, 502, 503) or attempt == 6:
                raise SystemExit(f'Azure ответил {e.code} {e.reason}. Проверьте ключ, регион и название голоса {voice}.')
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            if attempt == 6:
                raise
        time.sleep(3 * (attempt + 1))


# --- китайский: читать надо так, как написано в пиньине ---
def tag(text, sounds):
    ph = ' - '.join(f"{s[:-1].replace('üe', 'ue').replace('ü', 'v')} {s[-1]}" for s in sounds)
    return f"<phoneme alphabet='sapi' ph='{ph}'>{text}</phoneme>"


def spoken(sounds, after=''):
    """Как эти слоги звучат на самом деле. Два третьих тона подряд это 2 и 3: nǐ hǎo звучит как ní hǎo.
    Если их больше, верно и wó hén hǎo, и wǒ hén hǎo. after: следующий слог, если перед ним нет паузы."""
    out = [[]]
    for i, s in enumerate(sounds):
        more = (sounds[i + 1:] + [after])[0][-1:] == '3'
        out = [o + [v] for o in out for v in ([s[:-1] + '2', s] if s[-1] == '3' and more else [s])]
    fine = [o for o in out if all(a[-1] != '3' or b[-1:] != '3' for a, b in zip(o, o[1:] + [after]))]
    return fine[:6]


def pinyin_words(text, pinyin):
    """[(начало, конец, слоги)]: какие иероглифы читаются каждым словом пиньиня."""
    at, out, n = [m.start() for m in re.finditer('[\u4e00-\u9fff]', text)], [], 0
    for word in re.split(r'[\s.,!?:;…«»“”()]+', pinyin):
        s = syllables(word) if word else None
        if s:
            out.append((at[n], at[n + len(s) - 1] + 1, s))
            n += len(s)
    if n != len(at):
        raise SystemExit(f'{text}: иероглифов {len(at)}, а слогов {n}')
    return out


def chunks(text, parts):
    """Соседние слова одним куском, если между ними нет знаков препинания."""
    out = []
    for p in parts:
        if out and out[-1][1] == p[0]:
            out[-1] = out[-1][0], p[1], out[-1][2] + p[2]
        else:
            out.append(p)
    return out


def doubtful(text, parts, plain):
    """Слова, которые голос сам читает не так, как в пиньине. Остальным пометка не нужна: лишняя меняет паузы и деление на слова."""
    after = {a: s[0] for a, b, s in parts}
    fits = lambda p: any(same(plain, ask('zh', marked(text, [(p[0], p[1], s)]))) for s in spoken(p[2], after.get(p[1], '')))
    left = [p for p in parts if not fits(p)]
    # 您好 для голоса одно слово, а в пиньине два: проверяем соседей вместе, потом вместе со словом рядом
    left = [p for p in chunks(text, left) if not fits(p)]
    for p in list(left):
        near = [q for q in parts if q[1] == p[0]] + [p] + [q for q in parts if q[0] == p[1]]
        if any(fits(chunks(text, n)[0]) for n in (near[:-1], near[1:], near) if p in n and len(n) > 1):
            left.remove(p)
    return left


def tagged(text, parts, left):
    """Варианты текста с пометками: каждое слово отдельно и соседние вместе."""
    after = {a: s[0] for a, b, s in parts}
    for group in ([w for w in parts if any(a <= w[0] < b for a, b, s in left)], left):
        yield marked(text, [(a, b, spoken(s, after.get(b, ''))[0]) for a, b, s in group])


def marked(text, parts):
    out, end = '', 0
    for a, b, s in parts:
        out += escape(text[end:a]) + tag(text[a:b], s)
        end = b
    return out + escape(text[end:])


def same(a, b):
    """Одинаково ли прочитано: этот голос одно и то же всегда читает одинаково."""
    a, b = trim(a), trim(b)
    n = 1 << (2 * max(len(a), len(b))).bit_length()
    c = np.fft.irfft(np.fft.rfft(a, n) * np.conj(np.fft.rfft(b, n)))
    return c.max() / np.sqrt((a ** 2).sum() * (b ** 2).sum()) > .95


# --- проверка и обработка записи ---
def levels(a):  # громкость каждых 10 мс, дБ
    n = RATE // 100
    return 20 * np.log10(np.sqrt(np.mean(a[:len(a) // n * n].reshape(-1, n) ** 2, axis=1)) + 1e-6)


def pieces(a):
    """Куски звука [(начало, конец)] в секундах. Пауза от четверти секунды делит запись на куски."""
    if len(a) < RATE // 10:
        return []
    db = levels(a)
    loud = np.where(db > max(db.max() - 35, -58))[0] if db.max() > -50 else []
    out = []
    for i in loud:
        if out and i - out[-1][1] <= 25:
            out[-1][1] = i
        else:
            out.append([i, i])
    return [(s / 100, (e + 1) / 100) for s, e in out if e - s >= 4]


def trim(a, end=None):
    p = pieces(a)
    return a[int(p[0][0] * RATE):int((end or p[-1][1]) * RATE)] if p else a


def trouble(a, text, phrase):
    """Что не так с записью, или пустая строка."""
    p = pieces(a)
    if not p:
        return 'пустая'
    if p[-1][1] > len(a) / RATE - .05:  # после последнего слова всегда есть тишина
        return 'оборвана'
    pauses = [b[0] - a[1] for a, b in zip(p, p[1:])]
    if len(p) > (1 + len(re.findall(r'[.,!?;:…—–，。！？、；：](?=.)', text)) if phrase else 1) or max(pauses, default=0) > 1:
        return 'лишний звук'
    # сколько примерно длится такой текст: иероглиф как три с половиной буквы
    usual = (.3 if phrase else .27) + .047 * len(re.findall(r'\w', text)) * (3.5 if re.search('[\u4e00-\u9fff]', text) else 1)
    length = (p[-1][1] - p[0][0] - sum(pauses)) / usual
    return 'слишком длинная' if length > (1.6 if phrase else 1.45) and length * usual > .9 else 'слишком короткая' if length < .6 else ''


def save(path, a, cut=None):
    if CHECK:
        a = polish(a, cut)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '48k',
                    '-id3v2_version', '0', '-f', 'mp3', path + '.part'], input=(a * 32767).astype('<i2').tobytes(), check=True)
    os.replace(path + '.part', path)


def polish(a, cut):  # тишина по краям и одна громкость
    a = trim(a, cut)
    db = levels(a)
    gain = 10 ** ((LOUD - 10 * np.log10(np.mean(10 ** (db[db > db.max() - 35] / 10)))) / 20)
    a = a * gain
    peak = .7  # выше этого пики мягко прижимаем, чтобы не хрипело
    over = np.abs(a) > peak
    a[over] = np.sign(a[over]) * (peak + (.95 - peak) * np.tanh((np.abs(a[over]) - peak) / (.95 - peak)))
    fade = np.linspace(0, 1, RATE // 200)
    a[:len(fade)] *= fade
    a[-len(fade):] *= fade[::-1]
    return np.concatenate([np.zeros(int(.05 * RATE)), a, np.zeros(int(.15 * RATE))])


def record(lang, path, text, pinyin, phrase):
    """Записывает файл и возвращает (сколько раз читали, замечание)."""
    if not CHECK:
        body = escape(text)
        if lang == 'zh' and not phrase:  # одно слово без пиньиня голос может прочитать другим тоном
            parts = pinyin_words(text, pinyin)
            body = next(tagged(text, parts, parts))
        save(path, ask(lang, body))
        return 1, ''
    if lang == 'zh' and ':' not in VOICES[lang][0]:  # только обычный голос: Dragon каждый раз читает по-разному, сравнивать нельзя
        parts, a = pinyin_words(text, pinyin), ask(lang, escape(text))
        left = doubtful(text, parts, a)
        if left:
            sounds = [ask(lang, x) for x in dict.fromkeys(tagged(text, parts, left))]
            a = next((x for x in sounds if not trouble(x, text, phrase)), sounds[0])
        save(path, a)
        return 1, trouble(a, text, phrase) or (left and 'пиньинь подсказан: ' + ', '.join(f"{text[a:b]} {' '.join(s)}" for a, b, s in left) or '')
    if VOICES[lang][0].endswith('Neural') and ':' not in VOICES[lang][0]:  # обычный голос каждый раз читает одинаково
        a = ask(lang, escape(text))
        save(path, a)
        return 1, trouble(a, text, phrase)
    bad = []
    for attempt in range(1, TRIES + 1):
        a = ask(lang, escape(text))
        problem = trouble(a, text, phrase)
        if not problem:
            save(path, a)
            return attempt, ''
        bad.append((problem, a))
    whole = sorted((x for x in bad if x[0] != 'пустая'), key=lambda x: len(trim(x[1])))
    if not whole:
        return TRIES, 'не записано: все пустые'
    # лишнее делает запись длиннее, поэтому берём самую короткую, а если все слишком короткие, самую длинную
    problem, a = whole[-1 if all(x[0] == 'слишком короткая' for x in whole) else 0]
    save(path, a, pieces(a)[0][1] if problem == 'лишний звук' and not phrase else None)
    return TRIES, f'{problem}, послушать'


def attempt(job):  # одно неудачное слово не останавливает остальные
    try:
        return record(*job)
    except Exception as e:
        return 1, f'НЕ ЗАПИСАНО: {e}'


def run(langs, first=None):
    start, jobs = time.time(), []
    for lang in langs:
        for folder, texts, phrase in ((lang, words(lang, first), False), (f'phrases/{lang}', phrases(lang, first), True)):
            for name, (text, pinyin) in texts.items():
                path = f'{OUT}/{folder}/{name}.mp3'
                if not os.path.exists(path):
                    jobs.append((lang, path, text, pinyin, phrase))
    done = collections.defaultdict(list)
    with cf.ThreadPoolExecutor(24) as pool:
        for job, (tries, note) in zip(jobs, pool.map(attempt, jobs)):
            done[job[0]].append(tries)
            if note:
                print(f'  {job[1]} «{job[2]}»: {note}')
    for lang, tries in done.items():
        print(f'{lang}: записано {len(tries)}, со второго раза и позже {sum(t > 1 for t in tries)}, всего чтений {sum(tries)}')
    print(f'Готово за {time.time() - start:.0f} с, символов к оплате {billed[0]}')


if __name__ == '__main__':
    args = [x for x in sys.argv[1:] if x != '--check']
    mode, langs = (args[:1] or [''])[0], args[1:] or list(VOICES)
    if mode not in ('try', 'all') or set(langs) - set(VOICES):
        raise SystemExit(__doc__)
    run(langs, 20 if mode == 'try' else None)
