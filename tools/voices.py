"""Озвучка через Azure Speech. Порядок работы, голоса, цены и правила: docs/audio.md, сначала прочитать его.

  python tools/voices.py price            бесплатно: что надо записать, сколько это стоит и где голос может ошибиться
  python tools/voices.py new              ПЛАТНО: записывает это в audio_unchecked/
  python tools/voices.py check            бесплатно: целы ли проверенные записи и хорош ли звук у новых
  python tools/voices.py accept           после слов пользователя: переносит новые записи в audio/ и закрывает их
  python tools/voices.py ipa мукА жарА    подсказка голосу, где ударение

После price, new и accept можно назвать язык (ru), папку (phrases/ru) или файл (ru/мука, phrases/ru/phone-23).
Названный файл записывается заново, даже если запись уже есть. check en проверяет ещё и звук готовых записей этого языка.
new --max=1     больше стольких долларов не потратит
new --sure      записать, хотя price советует проверить чтение: без этого слова сначала нужны подсказки

Проверенные записи лежат в audio/ и закрыты: их меняет только accept. Отпечаток папки, текстов и голосов хранится
в voices_checked.json, с ним сверяются check, tools/checks/run.sh data и tools/publish_test.sh.
Ключ берётся из переменной AZURE_SPEECH_KEY. В облачной сессии её нет: ключ к запросу добавляет сама среда.
"""
import collections, concurrent.futures as cf, functools, hashlib, json, os, re, shutil, subprocess, sys, tempfile, threading, time
import urllib.error, urllib.request
from xml.sax.saxutils import escape
try:
    import numpy as np
except ImportError:  # нужен только для звука: price, accept и проверка замка работают без него
    np = None

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
sys.path.insert(0, 'tools')
from chinese import syllables

# Голоса выбрал пользователь 31.12.2026. Скорость, стиль и температура стандартные, в запросе их нет: не добавлять.
VOICES = {
    'zh': 'zh-CN-YunxiNeural',
    'ru': 'ru-RU-DmitryNeural',
    'tr': 'tr-TR-Ahmet:DragonLatestNeural',
    'en': 'en-GB-Ryan:DragonHDLatestNeural',
    'en-US': 'en-US-Andrew:DragonHDLatestNeural',
    'uz': 'uz-UZ-SardorNeural',
}
LIVE = {lang for lang, voice in VOICES.items() if 'Dragon' in voice}  # каждый раз читают по-разному, остальные всегда одинаково
PRICE = {lang: 22 if lang in LIVE else 16 for lang in VOICES}         # долларов за миллион символов
# во сколько раз голос говорит дольше, чем считает pace(): слова, фразы. Измерено по 44 478 проверенным записям
PACE = {'zh': (.93, .81), 'ru': (1.01, 1.21), 'tr': (1, .99), 'en': (.94, .99), 'en-US': (.84, .87), 'uz': (.91, 1.01)}

AUDIO, UNCHECKED = 'audio', 'audio_unchecked'   # проверенные записи и новые
LOCK, LIST = 'tools/voices_checked.json', f'{UNCHECKED}/list.json'
LISTS = ['ngsl', 'ngsl-spoken', 'ndl', 'nawl', 'tsl', 'bsl', 'fel', 'ngsl-supplemental']
RATE = 24000      # отсчётов в секунду
LOUD = -18        # общая громкость речи, как её слышит ухо (LUFS)
TRIES = 6         # сколько раз живой голос читает, если запись не удалась
PER_SECOND = 16   # чаще Azure отвечает 429
SHORT = re.compile(r'ru/[бвгджзклмнпрстфхцчшщ]$')   # «к», «с», «в»: гласной нет, поэтому они короче и тише других слов
URL = f"https://{os.environ.get('AZURE_SPEECH_REGION', 'westeurope')}.tts.speech.microsoft.com/cognitiveservices/v1"
HAN = re.compile('[\u4e00-\u9fff]')
SETUP = {'voices': VOICES, 'rate': RATE, 'loud': LOUD}   # этим записано всё, что в audio/: новое должно звучать так же


def read(path):
    return json.load(open(path, encoding='utf-8'))


HINTS, READINGS = read('tools/voices_hints.json'), read('tools/voices_readings.json')


# --- что должно звучать ---
def file_name(word):  # то же правило, что fileName и say в js/app.js
    word = re.sub(r'^(March|May|Земля|Yer|Dünya)$', lambda m: m[0].lower(), word)
    word = re.sub(r'[<>:"/\\|?*]', '', word)
    return re.sub(r'(?i)^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?=\.|$)', r'\1_', word)


def words(lang):
    """{имя файла: (текст, пиньинь)} для слов на карточках."""
    rows, out = [w for name in LISTS for w in read(f'data/{name}.json')], {}
    if lang == 'zh':
        chinese, sounds = read('data/zh.json'), collections.defaultdict(set)
        for x in chinese.values():
            sounds[x['zh']].add(x['py'])
        for w in rows:
            x = chinese.get(str(w['id']))
            if x:  # у 打, 系 и 啊 по два чтения, поэтому в имени ещё и пиньинь
                out.setdefault(x['zh'] if len(sounds[x['zh']]) == 1 else f"{x['zh']} {x['py']}", (x['zh'], x['py']))
        return out
    values = [w[lang[:2]] for w in rows]  # у китайских слов бывает свой перевод: 哥哥 это «старший брат»
    values += [x['to'][lang[:2]] for x in read('data/zh.json').values() if lang[:2] in x.get('to', {})]
    for value in values:
        for part in value.split(' / '):
            text = re.sub(r' \(.*\)', '', part)
            # «-den» и «… orqali»: чёрточку и многоточие вслух не читаем
            # знак ударения («временно́й») разрывает слово, его голосу не даём
            out.setdefault(file_name(text), (re.sub(r'\s+', ' ', re.sub(r'^-|-$|…|\u0301', '', text)).strip(), ''))
    return out


def phrases(lang):
    """{имя файла: (текст, пиньинь)} для разговорника; у фразы с местными именами и городами есть варианты <id>-<родной>."""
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
    return out


@functools.cache
def texts(lang):
    """Всё, что звучит на этом языке: {'ru/мука': (текст, пиньинь, фраза ли)}. Новое место (диалоги, чтение) добавлять сюда."""
    return {f'{folder}{lang}/{name}': (text, pinyin, phrase)
            for folder, find, phrase in (('', words, False), ('phrases/', phrases, True)) for name, (text, pinyin) in find(lang).items()}


def language(key):  # 'phrases/en-US/bye-01' это en-US
    return key.split('/')[-2]


def chosen(key, what):
    return not what or language(key) in what or any(key == w or key.startswith(w + '/') for w in what)


# --- замок: что уже проверено ---
def git(*args, **more):
    r = subprocess.run(['git', '-c', 'core.quotePath=false', *args], capture_output=True, text=True, encoding='utf-8', **more)
    if r.returncode:
        raise SystemExit(f"git {args[0]}: {r.stderr.strip()}")
    return r.stdout.strip()


def tree():
    """Отпечаток папки audio/ такой, какая она сейчас на диске. Считает git, сразу по всем файлам; сам репозиторий не меняется."""
    with tempfile.TemporaryDirectory() as tmp:
        shutil.copy2(git('rev-parse', '--git-path', 'index'), f'{tmp}/index')
        env = {**os.environ, 'GIT_INDEX_FILE': f'{tmp}/index'}
        git('add', '-A', '--', AUDIO, env=env)
        return git('write-tree', f'--prefix={AUDIO}/', env=env)


def broken():
    """Что случилось с проверенными записями. Пусто, если папка audio/ такая, какой её закрыли, и голоса те же."""
    if read(LOCK)['setup'] != SETUP:
        return 'голоса или громкость в tools/voices.py не те, которыми записано всё остальное. Менять их можно, только если записывать всё заново'
    lock, now = read(LOCK)['audio'], tree()
    if now == lock:
        return ''
    try:
        changed = git('diff', '--name-status', '--no-renames', lock, now).replace('\t', ' ').split('\n')
        changed = f"Файлов {len(changed)}: {', '.join(changed[:8])}"
    except SystemExit:  # закрытой папки в этой копии git нет, поимённо сравнить не с чем
        changed = 'Список получить не удалось'
    return f'папка {AUDIO}/ изменилась, а она закрыта. {changed}. Вернуть как было: git checkout HEAD -- {AUDIO}'


def mark(key, text, pinyin, phrase):
    """Отпечаток текста, с которого сделана запись. У простого слова он не нужен: текст это и есть имя файла."""
    folder, name = key.rsplit('/', 1)
    hint = HINTS.get(folder, {}).get(name)
    return hashlib.sha1(json.dumps([text, pinyin, hint], ensure_ascii=False).encode()).hexdigest()[:8] if phrase or pinyin or hint else ''


def unchecked():  # что уже записано и ждёт слов пользователя
    return read(LIST) if os.path.exists(LIST) else {}


def needed(what=()):
    """Чего не хватает: {'ru/мука': (текст, пиньинь, фраза ли, почему)}."""
    lock, fresh, out = read(LOCK)['texts'], unchecked(), {}
    for lang in VOICES:
        for key, x in texts(lang).items():
            if not chosen(key, what):
                continue
            folder, name = key.rsplit('/', 1)
            if key in what:
                why = 'названа вами'
            elif fresh.get(key, {}).get('mark') == mark(key, *x) and os.path.exists(f'{UNCHECKED}/{key}.mp3'):
                continue
            elif not os.path.exists(f'{AUDIO}/{key}.mp3'):
                why = 'записи нет'
            elif lock.get(folder, {}).get(name, '') != mark(key, *x):
                why = 'текст или подсказка изменились'
            else:
                continue
            out[key] = *x, why
    lost = [w for w in what if w not in VOICES and not any(chosen(k, [w]) for lang in VOICES for k in texts(lang))]
    if lost:
        raise SystemExit(f"Такого нет: {', '.join(lost)}. Пример: ru, phrases/ru, ru/мука, phrases/ru/phone-23")
    return out


# --- текст для голоса ---
def hints(key, text):
    """[(начало, конец, как читать)] из voices_hints.json. Там запись всего текста, [слово, запись] или несколько таких пар."""
    folder, name = key.rsplit('/', 1)
    hint, out = HINTS.get(folder, {}).get(name), []
    pairs = [] if not hint else [[text, hint]] if isinstance(hint, str) else hint if isinstance(hint[0], list) else [hint]
    for word, sound in pairs:
        m = re.search(re.escape(word) if HAN.search(word) else rf'(?<!\w){re.escape(word)}(?!\w)', text, re.I)
        if not m:
            raise SystemExit(f'{key}: подсказка про «{word}», а в тексте «{text}» такого слова нет. Исправить tools/voices_hints.json')
        out.append((*m.span(), sound))
    return sorted(out)


def tag(text, sounds):  # китайский: слоги с цифрой тона
    ph = ' - '.join(f"{s[:-1].replace('üe', 'ue').replace('ü', 'v')} {s[-1]}" for s in sounds)
    return f"<phoneme alphabet='sapi' ph='{ph}'>{text}</phoneme>"


def pinyin_words(text, pinyin):
    """[(начало, конец, слоги)]: какие иероглифы читаются каждым словом пиньиня."""
    at, out, n = [m.start() for m in HAN.finditer(text)], [], 0
    for word in re.split(r'[\s.,!?:;…«»“”()]+', pinyin):
        s = syllables(word) if word else None
        if s:
            out.append((at[n], at[n + len(s) - 1] + 1, s))
            n += len(s)
    if n != len(at):
        raise SystemExit(f'{text}: иероглифов {len(at)}, а слогов {n}')
    return out


def body(key, text, pinyin, phrase):
    """Текст для голоса вместе с подсказками."""
    if pinyin and not phrase:  # одно слово без пиньиня голос может прочитать другим тоном
        parts, after = pinyin_words(text, pinyin), {}
        flat = [s for _, _, x in parts for s in x] + ['']
        # два третьих тона подряд это 2 и 3: nǐ hǎo звучит как ní hǎo, а с пометкой голос читает буквально
        flat = [s[:-1] + '2' if s[-1] == '3' and b[-1:] == '3' else s for s, b in zip(flat, flat[1:])]
        marks = [(a, b, tag(text[a:b], [flat.pop(0) for _ in s])) for a, b, s in parts]
    else:
        marks = [(a, b, tag(text[a:b], sound.split()) if HAN.search(text) else f"<phoneme alphabet='ipa' ph='{sound}'>{text[a:b]}</phoneme>")
                 for a, b, sound in hints(key, text)]
    out, end = '', 0
    for a, b, inside in marks:
        out += escape(text[end:a]) + inside
        end = b
    return out + escape(text[end:])


def cost(lang, body):  # Azure считает и текст, и пометки, иероглиф за два символа
    return (len(body) + len(HAN.findall(body))) * PRICE[lang] / 1e6


# --- где голос может ошибиться. Это бесплатно, поэтому смотреть до записи ---
def usual_readings():
    """Как чаще всего читается каждый иероглиф у нас на карточках и во фразах."""
    count, known = collections.defaultdict(collections.Counter), set()
    for x in list(read('data/zh.json').values()) + list(read('data/phrases-zh.json').values()):
        for a, b, s in pinyin_words(x['zh'], x['py']):
            known.add((x['zh'][a:b], tuple(s)))
            for c, sound in zip(HAN.findall(x['zh'][a:b]), s):
                count[c][sound] += 1
    return {c: n.most_common(1)[0][0] for c, n in count.items()}, {w for w in known if len(w[0]) > 1}


def risks(key, text, pinyin, phrase):
    """[совет]: слова, которые этот голос уже читал неверно или у которых два чтения. Слова с подсказкой пропускает."""
    lang, out, ready = language(key), [], [text[a:b].lower() for a, b, _ in hints(key, text)]
    wrong = {n: h for n, h in HINTS.get(lang, {}).items() if isinstance(h, str)}
    odd = re.findall(r"\d+|[^\w\s.,!?:;…«»“”‘’'—–，。！？、；：-]" + ('|[a-zA-Z]+' if lang in ('ru', 'zh') else ''), text)
    if odd:
        out.append(f"«{' '.join(odd)}» голос может прочитать странно, лучше написать словами")
    if lang == 'zh':
        if not phrase:
            return out  # у слов пиньинь передаётся всегда
        usual, known = CHINESE()
        for a, b, s in pinyin_words(text, pinyin):
            word = text[a:b]
            for c, sound in zip(HAN.findall(word), s):
                voice = syllables(READINGS['zh'][c][0])[0] if len(word) == 1 and c in READINGS['zh'] else usual[c]
                if c in '一不' or word in ready or c in ready or (word, tuple(s)) in known or voice[:-1] == sound[:-1] and '5' in (voice[-1], sound[-1]):
                    continue  # 一 и 不 голос меняет сам, готовые слова читает верно
                if sound != voice:
                    out.append(f'{word} читается {" ".join(s)}, а голос может сказать {voice}. Подсказка ["{word}", "{" ".join(s)}"]')
        return out
    for word in dict.fromkeys(re.findall(r"[^\W\d_]+(?:[’'‘-][^\W\d_]+)*", text.lower())):
        if word in ready:
            continue
        if word in wrong:
            out.append(f'«{word}» этот голос читает неверно, подсказка "{wrong[word]}"')
        elif word in READINGS.get(lang, {}):
            choice = READINGS[lang][word]
            if lang == 'ru':
                choice = [f'{w} "{ipa(w)}"' for w in choice]
            elif not phrase and (ours := next((w.get('ipa') for name in LISTS for w in read(f'data/{name}.json') if w['en'] == text), None)) in READINGS['en'].get(word, []):
                choice = [choice[READINGS['en'][word].index(ours)]]  # чтение с нашей карточки
            out.append(f'«{word}» ' + (f'на карточке "{choice[0]}"' if len(choice) == 1 else 'читается по-разному: ' + ' или '.join(f'{x}' for x in choice)))
        elif lang == 'ru' and len(re.findall('[аеёиоуыэюя]', word)) > 2 and re.search(r'ите$|[ое]вой$|ной$|[ауюя]щ[аеиу][яейюмгох]*(ся)?$', word):
            end = f', если ударение на -ите, подсказка "{ipa(word[:-3] + "Ите")}"' if word.endswith('ите') else ''
            out.append(f'«{word}» проверить ударение, в таких словах голос ошибался{end}')
    return out


def ipa(word):
    from ru_ipa import ipa as sounds
    return sounds(word)


CHINESE = functools.cache(usual_readings)


# --- запрос к Azure ---
class Enough(Exception):
    pass


gate, turn, spent, most, halt = threading.Lock(), [0.0], [0.0], [1.0], ['']


def ask(lang, body):
    """Готовый звук: числа от -1 до 1."""
    voice, price = VOICES[lang], cost(lang, body)
    ssml = ("<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xmlns:mstts='https://www.w3.org/2001/mstts' "
            f"xml:lang='{voice[:5]}'><voice name='{voice}'>{body}</voice></speak>")
    headers = {'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'raw-24khz-16bit-mono-pcm', 'User-Agent': 'words-game'}
    if os.environ.get('AZURE_SPEECH_KEY'):
        headers['Ocp-Apim-Subscription-Key'] = os.environ['AZURE_SPEECH_KEY']
    with gate:  # деньги считаем до запроса, чтобы не выйти за предел
        if spent[0] + price > most[0]:
            halt[0] = halt[0] or f'дошли до предела ${most[0]:g}'
        if halt[0]:
            raise Enough(halt[0])
        spent[0] += price
    for attempt in range(7):
        with gate:
            wait = max(0, turn[0] - time.time())
            turn[0] = max(turn[0], time.time()) + 1 / PER_SECOND
        time.sleep(wait)
        try:
            with urllib.request.urlopen(urllib.request.Request(URL, ssml.encode(), headers), timeout=60) as r:
                return np.frombuffer(r.read(), '<i2').astype(float) / 32768
        except urllib.error.HTTPError as e:
            if e.code == 400:
                raise ValueError(f'Azure не принял запрос: {body}')
            if e.code in (401, 403):  # дальше спрашивать бесполезно
                halt[0] = f'Azure не принял ключ ({e.code}). Проверьте ключ и регион, см. docs/audio.md'
                raise Enough(halt[0])
            if e.code not in (429, 500, 502, 503) or attempt == 6:
                raise ValueError(f'Azure ответил {e.code} {e.reason}. Проверьте название голоса {voice}')
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            if attempt == 6:
                raise
        time.sleep(3 * (attempt + 1))


# --- бесплатная проверка звука ---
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


def pace(p, key, text, phrase):
    """(во сколько раз речь длиннее обычной для этого голоса, секунды). Цифра длится как пять букв, иероглиф почти как три."""
    length = p[-1][1] - p[0][0] - sum(b[0] - a[1] for a, b in zip(p, p[1:]))
    letters = len(re.findall(r'\w', re.sub(r'\d', 'xxxxx', text))) * (2.7 if HAN.search(text) else 1)
    return length / ((.3 if phrase else .27) + .047 * letters) / PACE[language(key)][phrase], length


def trouble(a, key, text, phrase):
    """Что не так с записью, или пустая строка."""
    p = pieces(a)
    if not p:
        return 'пустая'
    if SHORT.match(key):
        return ''
    if p[-1][1] > len(a) / RATE - .04:  # после последнего слова всегда есть тишина
        return 'оборвана'
    db = levels(a)
    if 20 * np.log10(np.sqrt(np.mean(a[:RATE // 200] ** 2)) + 1e-6) > db.max() - 20:
        return 'обрублено начало'
    far = np.ones(len(db), bool)
    for s, e in p:
        far[max(0, round(s * 100) - 10):round(e * 100) + 10] = False
    if (far & (db > -45)).any():
        return 'щелчок'
    pauses = [b[0] - a[1] for a, b in zip(p, p[1:])]
    if len(p) > 1 + len(re.findall(r'[.,!?;:…—–，。！？、；：](?=.)', text)) or max(pauses, default=0) > 1:
        return 'лишний звук'
    ratio, length = pace(p, key, text, phrase)
    live = language(key) in LIVE  # живой голос можно перечитать, поэтому к нему строже
    return 'слишком длинная' if ratio > (1.5 if live else 1.6) and length > .9 else 'слишком короткая' if ratio < (.72 if live else .6) else ''


# --- обработка звука ---
def polish(a, cut=None):  # лишняя тишина по краям; конец слова не обрезаем вплотную
    p = pieces(a)
    if not p:
        return a
    start, end = max(0, int((p[0][0] - .15) * RATE)), min(len(a), int(((cut or p[-1][1]) + .08) * RATE))
    a = a[start:end].copy()
    fade = np.linspace(1, 0, min(len(a), int(.06 * RATE)))
    a[-len(fade):] *= fade
    return np.concatenate([a, np.zeros(int(.22 * RATE))])


def loudness(a):
    """Громкость речи по-слышимому: фильтр K из ITU-R BS.1770, без тихих мест, окно 50 мс."""
    z = np.exp(-2j * np.pi * np.fft.rfftfreq(len(a) + RATE, 1 / RATE) / 48000)
    part = lambda b, a: (b[0] + b[1] * z + b[2] * z * z) / (a[0] + a[1] * z + a[2] * z * z)
    k = np.abs(part((1.53512486, -2.69169619, 1.19839281), (1, -1.69065929, .73248077)) * part((1, -2, 1), (1, -1.99004745, .99007225)))
    x = np.fft.irfft(np.fft.rfft(a, len(a) + RATE) * k, len(a) + RATE)[:len(a)] ** 2
    total, window = np.concatenate([[0], np.cumsum(x)]), RATE // 20
    at = np.arange(0, max(1, len(a) - window), RATE // 100)
    power = (total[np.minimum(at + window, len(a))] - total[at]) / window
    for _ in range(2):
        power = power[power > max(power.mean() * .1, 1e-7)] if (power > 1e-7).any() else power
    return 10 * np.log10(power.mean() + 1e-12) - .69


def even(a, loud=LOUD):
    """Одна громкость у всех записей. Короткие хлопки «п», «т», «к» прижимаем, чтобы не хрипело."""
    top, n = .86, RATE // 200
    smooth = np.hanning(2 * n + 3)[1:-1]
    for _ in range(3):
        a = a * 10 ** ((loud - loudness(a)) / 20)
        need = np.pad(np.minimum(1, top / np.maximum(np.abs(a), 1e-9)), (n, n), constant_values=1)
        need = np.pad(np.lib.stride_tricks.sliding_window_view(need, 2 * n + 1).min(1), (n, n), constant_values=1)
        a = a * np.convolve(need, smooth / smooth.sum(), 'valid')
    return a


def save(key, a):
    """Новые записи ложатся только в UNCHECKED: в audio/ их переносит accept."""
    p, path = pieces(a), f'{UNCHECKED}/{key}.mp3'
    if p and p[0][0] < .12:  # перед словом не меньше 0,12 с тишины: телефон глотает самое начало записи
        a = np.concatenate([np.zeros(int((.12 - p[0][0]) * RATE)), a])
    a = even(a, LOUD - 4 if SHORT.match(key) else LOUD)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '48k',
                    '-id3v2_version', '0', '-f', 'mp3', path + '.part'], input=(a * 32767).astype('<i2').tobytes(), check=True)
    os.replace(path + '.part', path)


def sound(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 's16le', '-ac', '1', '-ar', str(RATE), '-'], capture_output=True).stdout
    return np.frombuffer(raw, '<i2') / 32768


# --- команды ---
def money(x):
    return f'${x:.2f}' if x >= .1 else f'${x:.3f}'


def record(key, text, pinyin, phrase):
    """Записывает один файл и возвращает (сколько раз читали, замечание)."""
    lang, takes = language(key), []
    say, order = body(key, text, pinyin, phrase), ['слишком короткая', 'слишком длинная', 'лишний звук', 'щелчок', 'обрублено начало', 'оборвана', 'пустая']
    for _ in range(TRIES if lang in LIVE else 1):  # обычный голос всегда читает одинаково, второй раз просить незачем
        try:
            raw = ask(lang, say)
        except Enough:
            if not takes:
                raise
            break
        a = polish(raw)
        problem = trouble(raw, key, text, phrase)
        if problem == 'щелчок':  # щелчок в стороне от слова уже отрезан вместе с тишиной
            problem = trouble(a, key, text, phrase)
        if not problem:
            save(key, a)
            return len(takes) + 1, ''
        takes.append((order.index(problem), abs(np.log(pace(pieces(a), key, text, phrase)[0])) if pieces(a) else 9, a, raw))
    problem, _, a, raw = min(takes, key=lambda x: x[:2])  # хороших нет: берём ближе всего к обычной длине
    if order[problem] == 'пустая':
        return len(takes), 'не записано: пустая'
    if order[problem] == 'лишний звук' and not phrase and ' ' not in text:
        a = polish(raw, pieces(raw)[0][1])
    save(key, a)
    return len(takes), f'{order[problem]}, послушать'


def show(plan):
    """Печатает цену и советы. Возвращает (самую большую цену, есть ли советы)."""
    if not plan:
        print('Записывать нечего')
        return 0, False
    total = 0
    for lang in VOICES:
        mine = {k: x for k, x in plan.items() if language(k) == lang}
        if mine:
            price = sum(cost(lang, body(k, *x[:3])) for k, x in mine.items())
            total += price
            why = collections.Counter(x[3] for x in mine.values())
            print(f"{lang}: файлов {len(mine)} ({', '.join(f'{w} {n}' for w, n in why.items())}), примерно {money(price)}")
    advice = [f'  {k} «{x[0]}»: {r}' for k, x in plan.items() for r in risks(k, *x[:3])]
    if len(plan) <= 60:
        print(*(f'  {k} «{x[0]}»' for k, x in plan.items()), sep='\n')
    if advice:
        print('Проверить чтение и дописать подсказки в tools/voices_hints.json (верная подсказка не мешает):', *advice, sep='\n')
    print(f'Всего файлов {len(plan)}, примерно {money(total)}, с повторными чтениями до {money(total * 1.5)}')
    return total * 1.5, bool(advice)


def new(what):
    if note := broken():
        raise SystemExit(f'Сначала вернуть проверенные записи: {note}')
    start, plan = time.time(), needed(what)
    price, advice = show(plan)
    if not plan:
        return
    if price > most[0]:
        raise SystemExit(f'Это дороже предела ${most[0]:g}. Ничего не записано. Если пользователь согласен на эту цену: --max=…')
    if advice and '--sure' not in sys.argv:
        raise SystemExit('Ничего не записано: сначала подсказки. Если всё прочитано глазами и подсказки не нужны: --sure')
    ready, notes, left, tries, stop = unchecked(), [], [], collections.defaultdict(list), threading.Lock()

    def one(item):
        key, (text, pinyin, phrase, _) = item
        try:
            n, note = record(key, text, pinyin, phrase)
        except Enough:
            left.append(key)
            return
        except Exception as e:  # одно неудачное слово не останавливает остальные
            n, note = 0, f'не записано: {e}'
        with stop:
            if note:
                notes.append(f'  {key} «{text}»: {note}')
            if not note.startswith('не записано'):
                tries[language(key)].append(n)
                ready[key] = {'text': text, 'mark': mark(key, text, pinyin, phrase), **({'note': note} if note else {})}
                if len(ready) % 20 == 0:
                    keep(ready)

    try:
        with cf.ThreadPoolExecutor(24) as pool:
            list(pool.map(one, plan.items()))
    finally:  # за записанное уже заплачено, список сохраняем в любом случае
        keep(ready)
    for note in sorted(notes):
        print(note)
    for lang, n in tries.items():
        print(f'{lang}: записано {len(n)}, чтений {sum(n)}')
    if left:
        print(f'НЕ ЗАПИСАНО {len(left)}: {halt[0]}')
    print(f'Готово за {time.time() - start:.0f} с, потрачено примерно {money(spent[0])}. Записи в {UNCHECKED}/, список в {LIST}')


def keep(ready):
    if ready:
        os.makedirs(UNCHECKED, exist_ok=True)
        with open(LIST, 'w', encoding='utf-8') as f:
            f.write('{\n' + ',\n'.join(f' {json.dumps(k, ensure_ascii=False)}: {json.dumps(x, ensure_ascii=False)}' for k, x in sorted(ready.items())) + '\n}\n')
    elif os.path.isdir(UNCHECKED):
        if os.path.exists(LIST):
            os.remove(LIST)
        for folder, _, _ in os.walk(UNCHECKED, topdown=False):
            if not os.listdir(folder):
                os.rmdir(folder)


def files(folder):  # {'ru/мука', 'phrases/ru/phone-23'}
    return {os.path.relpath(os.path.join(d, f), folder)[:-4].replace(os.sep, '/') for d, _, fs in os.walk(folder) for f in fs if f.endswith('.mp3')}


def state():
    """([ошибки], [сведения]) о проверенных и новых записях, без проверки звука."""
    plan, ready, note = needed(), unchecked(), broken()
    bad = [note] if note else []
    changed = [k for k, x in plan.items() if x[3].startswith('текст')]
    if changed:
        bad.append(f"запись сделана с другого текста, файлов {len(changed)}: {', '.join(changed[:8])}. Вернуть текст или записать заново")
    if files(UNCHECKED) != set(ready):
        bad.append(f"{UNCHECKED}/ не сходится со списком {LIST}: {', '.join(sorted(files(UNCHECKED) ^ set(ready))[:8])}")
    info = [f"проверенных записей {read(LOCK)['files']}, новых {len(ready)}, нет записи у {len(plan) - len(changed)}"]
    spare = sorted(files(AUDIO) - {k for lang in VOICES for k in texts(lang)})
    if spare:
        info.append(f"записей, текста которых уже нет, {len(spare)}: {', '.join(spare[:8])}. Удалять только по слову пользователя")
    return bad, info


def check(langs):
    bad, info = state()
    ready, jobs = unchecked(), []
    jobs += [(f'{UNCHECKED}/{k}.mp3', k, *x) for lang in VOICES for k, x in texts(lang).items() if k in ready]
    jobs += [(f'{AUDIO}/{k}.mp3', k, *x) for lang in langs for k, x in texts(lang).items() if os.path.exists(f'{AUDIO}/{k}.mp3')]

    def one(job):
        path, key, text, _, phrase = job
        a = sound(path)
        note = trouble(a, key, text, phrase) if len(a) else 'не читается'
        if not note and not SHORT.match(key) and abs(loudness(a) - LOUD) > 2:
            note = f'громкость {loudness(a):.0f}'
        return f'  {path} «{text}»: {note}' if note else ''

    if jobs:
        with cf.ThreadPoolExecutor(os.cpu_count()) as pool:
            notes = [x for x in pool.map(one, jobs) if x]
        print(*notes, sep='\n')
        info.append(f'звук проверен у {len(jobs)}, замечаний {len(notes)}')
    print(*(f'ОШИБКА {x}' for x in bad), *info, sep='\n')
    return bool(bad)


def accept(what):
    if note := broken():
        raise SystemExit(f'Сначала вернуть проверенные записи: {note}')
    ready, lock = unchecked(), read(LOCK)
    take = {k: x for k, x in ready.items() if chosen(k, what)}
    now = {k: mark(k, *x) for lang in VOICES for k, x in texts(lang).items()}
    old = [k for k, x in take.items() if now.get(k) != x['mark'] or not os.path.exists(f'{UNCHECKED}/{k}.mp3')]
    if old:
        raise SystemExit(f"Текст изменился после записи или файла нет: {', '.join(old[:8])}. Сначала new")
    replaced = [k for k in take if os.path.exists(f'{AUDIO}/{k}.mp3')]
    for key, x in take.items():
        folder, name = key.rsplit('/', 1)
        os.makedirs(f'{AUDIO}/{folder}', exist_ok=True)
        os.replace(f'{UNCHECKED}/{key}.mp3', f'{AUDIO}/{key}.mp3')
        lock['texts'].setdefault(folder, {}).pop(name, None)
        if x['mark']:
            lock['texts'][folder][name] = x['mark']
        del ready[key]
    keep(ready)
    lock['audio'], lock['files'] = tree(), len(files(AUDIO))
    with open(LOCK, 'w', encoding='utf-8') as f:
        json.dump(lock, f, ensure_ascii=False, indent=1)
    print(f"Приняты и закрыты {len(take)}, из них заменили прежние {len(replaced)}{': ' + ', '.join(replaced[:8]) if replaced else ''}. Ждут ещё {len(ready)}")


if __name__ == '__main__':
    args = [x for x in sys.argv[1:] if x != '--sure' and not x.startswith('--max=')]
    most[0] = float(next((x[6:] for x in sys.argv if x.startswith('--max=')), 1))
    mode, what = (args or [''])[0], args[1:]
    if mode in ('new', 'check') and np is None:
        raise SystemExit('Нужен numpy: pip install numpy')
    if mode == 'price':
        show(needed(what))
    elif mode == 'new':
        new(what)
    elif mode == 'check' and set(what) <= set(VOICES):
        raise SystemExit(check(what))
    elif mode == 'accept':
        accept(what)
    elif mode == 'ipa' and what:
        print(*(f'{w}  "{ipa(w)}"' for w in what), sep='\n')
    else:
        raise SystemExit(__doc__)
