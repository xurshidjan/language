"""Китайские слова и фразы: добавить новые и сверить тоны со словарём.
Сами слова в data/zh.json, их примеры и свои объяснения в data/explain/zh/, по 100 id в файле, как у общих объяснений.
Фразы разговорника в data/phrases-zh.json: {id: {zh, py}}, id как в data/phrases.json, у местного варианта <id>-<родной>.

python tools/chinese.py add слова.txt cedict.json      добавить слова (слово с тем же id заменится)
python tools/chinese.py phrases фразы.txt cedict.json  добавить фразы (фраза с тем же id заменится)
python tools/chinese.py check cedict.json              сверить пиньинь слов и фраз со словарём CC-CEDICT

Строка файла со словами: id, такой же, как у этого слова в остальных языках, и пример, в котором выделено само слово.
Слова примера разделены пробелами, пиньинь ставится по словарю:
    121 *我* 是 学生。
Если у слова несколько чтений, инструмент спросит, какое нужно, его пишут в скобках: 孩子 *长大[zhǎngdà]* 了。
То, что он выбрал или составил сам, он печатает: эти слова посмотреть глазами.
Можно написать пиньинь и самому: 121 | 我 | wǒ | *我*是学生。 | *Wǒ* shì xuésheng.
Ниже, только если общий перевод или общее объяснение не подходят, свои строки на всех четырёх языках:
    x ru *Я* студент.          перевод примера
    t ru спасибо               перевод слова
    e ru Говорят при встрече.  объяснение
Строка файла с фразами: id и фраза, слова тоже разделены пробелами. Имя с большой буквы пишется в скобках:
    greet-08 我 很 好，谢谢。
    meet-02-uz 我 叫 阿齐兹[Āqízī]。
Словарь для проверки: npm pack cedict, внутри cedict.json. Ещё нужна библиотека: pip install pypinyin
ОШИБКА значит исправить, знак вопроса значит посмотреть глазами: слово читается не так, как обычно, или его нет в словаре.
"""
import glob
import json
import os
import re
import sys
import unicodedata
from collections import defaultdict

FILE = 'data/zh.json'
PHRASES = 'data/phrases-zh.json'
EXAMPLES = 'data/explain/zh'  # отдельно: примеры нужны только после ответа, а без них китайский открывается втрое быстрее
LISTS = ['ngsl', 'ngsl-spoken', 'ngsl-supplemental', 'ndl', 'tsl', 'nawl', 'bsl', 'fel']
TONES = {'\u0304': '1', '\u0301': '2', '\u030C': '3', '\u0300': '4'}
# n, ng и r перед гласной относятся уже к следующему слогу
SYLLABLE = re.compile('(?:[zcs]h|[bpmfdtnlgkhjqxrzcsyw]?)(?:(?:iong|iang|ian|ing|in|uang|uan|un|üan|ün|ang|an|eng|en|er|ong)(?![aeiouü])'
                      '|iao|ia|ie|iu|uai|ua|uo|ui|ue|üe|ai|ao|ei|ou|a|e|o|i|u|ü)')


# пишем и говорим так, хотя в словаре иначе
OWN = {'个': 'ge5', '谁': 'shei2', '那里': 'na4 li3', '回来': 'hui2 lai2', '起来': 'qi3 lai2', '照顾': 'zhao4 gu4', '后面': 'hou4 mian4', '可用': 'ke3 yong4',
       '英镑': 'ying1 bang4', '下载': 'xia4 zai4', '美分': 'mei3 fen1', '美元': 'mei3 yuan2', '欧元': 'ou1 yuan2', '互联网': 'hu4 lian2 wang3', '一百': 'yi4 bai3', '一千': 'yi4 qian1', '小山': 'xiao3 shan1', '吱吱': 'zi1 zi1'}


def syllables(text):
    """Nǐ hǎo ma? это ['ni3', 'hao3', 'ma5'], 5 значит лёгкий тон. None: не похоже на пиньинь или у слога два знака тона."""
    result = []
    for word in re.split(r"[\s*.,!?']+", unicodedata.normalize('NFD', text.lower()).replace('u\u0308', 'ü')):
        plain, marks = '', {}
        for c in word:
            if c in TONES:
                marks[len(plain) - 1] = TONES[c]
            else:
                plain += c
        if SYLLABLE.sub('', plain):
            return None
        for m in SYLLABLE.finditer(plain):
            tone = [t for at, t in marks.items() if m.start() <= at < m.end()]
            if len(tone) > 1:
                return None
            result.append(m[0] + (tone[0] if tone else '5'))
    return result


def characters(text):
    return re.findall('[\u4e00-\u9fff]', text)


# обычное чтение иероглифа, когда он стоит в примере отдельным словом
ALONE = dict(x.split(':') for x in '''
    的:de5 了:le5 得:de5 地:de5 着:zhe5 过:guo4 吧:ba5 吗:ma5 呢:ne5 啊:a5 上:shang4 下:xia4 里:li3 那:na4 哪:na3 没:mei2 和:he2 把:ba3 给:gei3 会:hui4 要:yao4
    还:hai2 都:dou1 为:wei4 只:zhi3 好:hao3 几:ji3 大:da4 说:shuo1 教:jiao1 长:chang2 多:duo1 少:shao3 对:dui4 很:hen3 也:ye3 比:bi3 将:jiang1 由:you2 所:suo3
    被:bei4 从:cong2 向:xiang4 与:yu3 或:huo4 又:you4 再:zai4 更:geng4 最:zui4 太:tai4 真:zhen1 才:cai2 就:jiu4 已:yi3 于:yu2 以:yi3 而:er2 但:dan4 家:jia1
    两:liang3 每:mei3 各:ge4 这:zhe4 有:you3 是:shi4 在:zai4 到:dao4 来:lai2 去:qu4 走:zou3 看:kan4 听:ting1 想:xiang3 用:yong4 做:zuo4 打:da3 叫:jiao4 让:rang4
    我:wo3 你:ni3 他:ta1 她:ta1 它:ta1 您:nin2 人:ren2 水:shui3 车:che1 书:shu1 字:zi4 门:men2 手:shou3 头:tou2 天:tian1 年:nian2 岁:sui4 钱:qian2 块:kuai4
    位:wei4 本:ben3 张:zhang1 条:tiao2 件:jian4 座:zuo4 家:jia1 次:ci4 杯:bei1 名:ming2 点:dian3 口:kou3 台:tai2 辆:liang4 棵:ke1 朵:duo3 双:shuang1 封:feng1
    红:hong2 绿:lü4 黑:hei1 白:bai2 老:lao3 小:xiao3 新:xin1 高:gao1 低:di1 冷:leng3 热:re4 快:kuai4 慢:man4 早:zao3 晚:wan3 远:yuan3 近:jin4 忙:mang2 累:lei4
    待:dai1 切:qie1 量:liang2 数:shu3 哇:wa1 削:xiao1 脏:zang1 嗯:en4 差:cha4 假:jia3 传:chuan2 弹:tan2 调:tiao2 藏:cang2 称:cheng1 盛:cheng2 挑:tiao1 场:chang3 扇:shan4 剥:bo1
    薄:bao2 血:xue4 吐:tu3 磨:mo2 缝:feng2 晕:yun1 圈:quan1 塞:sai1 曲:qu3 恶:e4 供:gong1 露:lu4 降:jiang4 冲:chong1 钉:ding4 转:zhuan3 倒:dao4 干:gan4 背:bei1 种:zhong3 行:xing2 重:zhong4 空:kong1 炸:zha4 卷:juan3 系:ji4 压:ya1 涨:zhang3 划:hua4 发:fa1 载:zai4 吓:xia4 喝:he1 应:ying1 当:dang1 分:fen1 尽:jin4 便:bian4 禁:jin4 似:si4 朝:chao2 强:qiang2 散:san4 丧:sang4 撒:sa3 拧:ning3 扒:ba1 咽:yan4 饮:yin3 粘:zhan1 淋:lin2 铺:pu1 漂:piao1 占:zhan4 折:zhe2 挣:zheng4 钻:zuan1 嚼:jiao2 结:jie2 夹:jia1 监:jian1 角:jiao3 卡:ka3 笼:long2 论:lun4 蒙:meng2 拧:ning3 石:shi2 省:sheng3 胜:sheng4 贴:tie1 通:tong1 鲜:xian1 择:ze2 扎:zha1 挨:ai1 刺:ci4 逮:dai3 哄:hong3 晃:huang4 捋:lü3 搂:lou3 抹:mo3 熬:ao2 杆:gan1 刨:pao2 喷:pen1 泡:pao4 稍:shao1 踏:ta4 凉:liang2 正:zheng4 中:zhong1 作:zuo4 佛:fo2 冠:guan4 号:hao4 华:hua2 混:hun4 解:jie3 看:kan4 间:jian1 令:ling4 率:lü4 模:mo2 屏:ping2 片:pian4 栅:zha4 咱:zan2
'''.split())
# у этих иероглифов чтений несколько и ошибиться легко: они печатаются, чтобы посмотреть глазами
ASK = set('长地得教为只种数干背倒转当行重空调分应称钉弹冲降切藏盛差挑扇吐落露薄血假强供圈恶载曲塞缝磨晕担量发传系卷炸压涨划兴朝率似观处便尽禁难散丧撒模'
          '宿咽轧占折挣中钻嚼剥泊结冠号夹角卡累蒙铺漂省石胜贴鲜扎种场挨晃抹喷片')


def mark(sound):
    """hao3 это hǎo, lü4 это lǜ, ma5 это ma."""
    letters, tone = sound[:-1], sound[-1]
    if tone == '5':
        return letters
    at = next((letters.index(v) for v in 'ae' if v in letters), None)
    if at is None:
        at = letters.index('o') if 'ou' in letters else max(letters.rfind(v) for v in 'aeiouü')
    sign = next(k for k, v in TONES.items() if v == tone)
    return unicodedata.normalize('NFC', letters[:at + 1] + sign + letters[at + 1:])


class Reader:
    """Ставит пиньинь к предложению, где слова разделены пробелами."""

    def __init__(self, path, words):
        self.readings, self.known, self.notes = defaultdict(list), {}, []
        for entry in json.load(open(path, encoding='utf-8')):
            if entry['simplified'] in self.readings and all(re.match(r'(old |erhua |archaic )?variant of|surname |used in|see (also )?[^a-z]', x) for x in entry['english']):
                continue
            sound = entry['pinyin'].replace('u:', 'ü').split()
            if sound not in self.readings[entry['simplified']] and all(re.fullmatch('[a-zü]+[1-5]', x.lower()) for x in sound):
                self.readings[entry['simplified']].append(sound)
        for word in words.values():  # как слово уже записано в других примерах
            text, at = characters(word['ex']['zh']), 0
            for piece in [None] + re.split(r'[\s*.,!?]+', word['ex']['py'].lower()):
                here, sound = (word['zh'], syllables(word['py'])) if piece is None else (None, syllables(piece))
                if piece is not None and sound:
                    here = ''.join(text[at:at + len(sound)])
                    at += len(sound)
                if here and len(here) > 1 and not set(here) & set('一不') and len(here) == len(sound):
                    self.known.setdefault(here, sound)

    def word(self, text):
        """Слоги одного слова. Чего нет в словаре, составляем из самых длинных известных частей."""
        if text in OWN:
            return OWN[text].split()
        if text in ALONE:
            return [ALONE[text]]
        found = self.readings.get(text, [])
        if text in self.known:  # названия языков и стран с большой буквы, дни недели и месяцы с маленькой
            sound = self.known[text]
            return [sound[0].capitalize(), *sound[1:]] if found and all(x[0][0].isupper() for x in found) and text[-1] not in '月日' and '星期' not in text else sound
        common = [x for x in found if x[0][0].islower()] or ([[y.lower() for y in x] for x in found] if text[-1] in '月日' or '星期' in text else found)
        if len(common) == 1:
            return common[0]
        if common and len(text) > 1:
            raise ValueError(f"у слова {text} несколько чтений: {', '.join(' '.join(x) for x in common)}")
        if len(text) == 1:
            from pypinyin import Style, pinyin
            sound = pinyin(text, style=Style.TONE3, neutral_tone_with_five=True, v_to_u=True)[0][0]
            if common and sound not in [x[0] for x in common]:
                raise ValueError(f"у иероглифа {text} несколько чтений: {', '.join(x[0] for x in common)}")
            return [sound]
        if len(text) == 2 and text[0] == text[1]:  # 谈谈 tántan
            return self.word(text[0]) + [self.word(text[0])[0][:-1] + '5']
        if len(text) > 2 and text[1] in '不得':  # 买不到 mǎibudào, 听得懂 tīngdedǒng
            end = {'着': ['zhao2'], '了': ['liao3']}.get(text[2:]) or self.word(text[2:])
            self.notes.append(f"{text} {' '.join(self.word(text[0]) + [end[0]])}")
            return self.word(text[0]) + ['bu5' if text[1] == '不' else 'de5'] + end
        result, at, parts = [], 0, []
        while at < len(text):
            size = next(n for n in range(len(text) - at, 0, -1) if n < len(text) and (n == 1 or text[at:at + n] in self.readings or text[at:at + n] in self.known))
            piece = text[at:at + size]
            soft = {'们': 'men5', '着': 'zhe5', '过': 'guo5', '了': 'le5', '得': 'de5', '不': 'bu5', '个': 'ge5'}
            result += [soft[piece]] if at and piece in soft else self.word(piece)
            parts.append(piece)
            at += size
        self.notes.append(f"{'+'.join(parts)} {' '.join(result)}")
        return result

    def read(self, line):
        """Предложение и его пиньинь: 一 и 不 так, как они звучат, первая буква большая."""
        parts, flat = [], []
        for text, own, other in re.findall(r'([\u4e00-\u9fff]+)(?:\[([^\]]+)\])?|(.)', line):
            if not text:
                if other not in '*，。、！？ ':
                    raise ValueError(f'лишний знак {other}')
                parts.append(other)
                if other in '，。、！？':
                    flat.append(None)
                continue
            sound = syllables(own) if own else self.word(text)
            before, after = flat[-1] if flat else None, line[line.index(text) + 1:].lstrip('* ')[:1]
            if text == '只' and not own and before and (before['c'] in '一两三四五六七八九十每几半' or before['c'] in '这那' and after != '是'):
                sound = ['zhi1']
            elif text == '地' and not own and (not before or before['c'] in '块片这' or before['c'] in '在从到往掉' and after in list('上下里')):
                sound = ['di4']
            elif text == '得' and not own and after == '了':  # 得了奖 получил приз
                sound = ['de2']
            elif text == '啊' and not own and not before:
                sound = ['a1']
            if own and own[0].isupper():
                sound[0] = sound[0].capitalize()
            if not sound or len(sound) != len(text):
                raise ValueError(f'{text}: иероглифов {len(text)}, а слогов {sound}')
            if len(text) == 1 and text in ASK and text not in '着没说看' and not own:
                self.notes.append(f'{text} {sound[0]} в «{line}»')
            word = [{'c': c, 's': x, 'last': n == len(text) - 1 > 0, 'own': own} for n, (c, x) in enumerate(zip(text, sound))]
            parts.append(word)
            flat += word
        for n, x in enumerate(flat):
            if not x or x['own'] or x['c'] not in '一不':
                continue
            after = flat[n + 1] if n + 1 < len(flat) else None
            before = flat[n - 1] if n else None  # None значит начало или знак препинания
            falls = after and (after['s'][-1] == '4' or after['c'] == '个')
            if before and after and before['c'] == after['c'] and x['s'][-1] != '5':  # 看一看, 是不是
                x['s'] = x['s'][:-1] + '5'
            elif x['c'] == '一' and x['s'] == 'yi1' and after and not x['last'] and after['c'] not in '月号日楼' and not (before and before['c'] in '第十'):
                x['s'] = 'yi2' if falls else 'yi4'
            elif x['c'] == '不' and x['s'] == 'bu4' and falls:
                x['s'] = 'bu2'
        result = ''
        for part in parts:
            if isinstance(part, str):
                result += {'，': ', ', '、': ', ', '。': '. ', '？': '? ', '！': '! '}.get(part, part)
                continue
            word = ''.join(("'" if n and x['s'][0].lower() in 'aoe' else '') + (mark(x['s'].lower()).capitalize() if x['s'][0].isupper() else mark(x['s'])) for n, x in enumerate(part))
            result += word[0].upper() + word[1:] if re.fullmatch(r'\s*\*?|.*[.?!]\s*\*?', result) else word
        return re.sub(r'\[[^\]]+\]|\s', '', line), re.sub(r'\s+([.,!?*])(?=\s|$)', r'\1', re.sub(r'\s+', ' ', result)).strip()



def load():
    """Все слова вместе с примерами: {id: {zh, py, to, ru…, ex: {zh, py, ru…}}}, поля описаны в js/chinese.js."""
    words = json.load(open(FILE, encoding='utf-8'))
    for path in glob.glob(EXAMPLES + '/*.json'):
        for i, more in json.load(open(path, encoding='utf-8')).items():
            words[i].update(more)
    return words


def save(words):
    def write(path, rows):
        rows = ',\n'.join(f'{json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in rows.items())
        open(path, 'w', encoding='utf-8').write('{\n' + rows + '\n}\n')
    main, parts = ('zh', 'py', 'to'), defaultdict(dict)
    for i in sorted(words, key=int):
        parts[int(i) // 100][i] = {k: words[i][k] for k in ('ru', 'uz', 'tr', 'en', 'ex') if k in words[i]}
    os.makedirs(EXAMPLES, exist_ok=True)
    write(FILE, {i: {k: words[i][k] for k in main if k in words[i]} for i in sorted(words, key=int)})
    for n, rows in parts.items():
        write(f'{EXAMPLES}/{n}.json', rows)


def add(path, dictionary=None):
    words = load()
    before, word, bad = len(words), None, 0
    reader = Reader(dictionary, words) if dictionary else None
    for number, line in enumerate(open(path, encoding='utf-8'), 1):
        line = unicodedata.normalize('NFC', line.strip())
        own = re.match(r'([xte]) (ru|uz|tr|en) (.+)$', line)
        if not line or line[0] == '#':
            continue
        if own and word:
            kind, lang, text = own.groups()
            (word['ex'] if kind == 'x' else word if kind == 'e' else word.setdefault('to', {}))[lang] = text
            continue
        parts = line.split(' | ')
        if len(parts) == 1 and reader:
            word = None
            try:
                i, line = line.split(' ', 1)
                text, sound = reader.read(line)
                title = re.findall(r'\*(.+?)\*', line)
                if len(title) != 1:
                    raise ValueError('слово должно быть выделено один раз')
                parts = [i, *(x.replace('.', '') for x in reader.read(title[0])), text, sound]
                parts[2] = parts[2].lower()
            except ValueError as e:
                bad += 1
                print(f'НЕ ДОБАВЛЕНО {i} {line}: {e}')
                continue
        if len(parts) != 5:
            sys.exit(f'Строка {number}: нужно пять частей через « | »: {line}')
        word = words[parts[0]] = {'zh': parts[1], 'py': parts[2], 'ex': {'zh': parts[3], 'py': parts[4]}}
    save(words)
    for note in dict.fromkeys(reader.notes if reader else []):
        print('посмотреть:', note)
    print(f'Слов было {before}, стало {len(words)}. Теперь проверка: python tools/chinese.py check cedict.json')
    return bad


def load_phrases():
    return json.load(open(PHRASES, encoding='utf-8')) if os.path.exists(PHRASES) else {}


def add_phrases(path, dictionary):
    """Фразы разговорника. Порядок в файле такой же, как в data/phrases.json."""
    order = [i for g in json.load(open('data/phrases.json', encoding='utf-8')) for t in g['themes'] for x in t['items'] for i in [x['id'], *(f"{x['id']}-{n}" for n in x.get('by', {}))]]
    phrases, reader, bad = load_phrases(), Reader(dictionary, load()), 0
    before = len(phrases)
    for line in open(path, encoding='utf-8'):
        line = unicodedata.normalize('NFC', line.strip())
        if not line or line[0] == '#':
            continue
        i, line = line.split(' ', 1)
        try:
            if i not in order:
                raise ValueError('нет такого id в data/phrases.json')
            text, sound = reader.read(line)
            phrases[i] = {'zh': text, 'py': sound}
        except ValueError as e:
            bad += 1
            print(f'НЕ ДОБАВЛЕНО {i} {line}: {e}')
    rows = ',\n'.join(f'{json.dumps(i)}: {json.dumps(phrases[i], ensure_ascii=False)}' for i in order if i in phrases)
    open(PHRASES, 'w', encoding='utf-8').write('{\n' + rows + '\n}\n')
    for note in dict.fromkeys(reader.notes):
        print('посмотреть:', note)
    print(f'Фраз было {before}, стало {len(phrases)}. Теперь проверка: python tools/chinese.py check cedict.json')
    return bad


def spoken(text, sound):
    """Словарная запись так, как слово звучит: 一样 yi1 yang4 это yi2 yang4, 不错 bu4 cuo4 это bu2 cuo4."""
    sound = list(sound)
    for i, c in enumerate(text[:len(sound) - 1]):
        falls = sound[i + 1][-1] == '4' or text[i + 1] == '个'
        if c == '一' and sound[i] == 'yi1' and text[i + 1] not in '月号日':
            sound[i] = 'yi2' if falls else 'yi4'
        elif c == '不' and sound[i] == 'bu4' and falls:
            sound[i] = 'bu2'
    return sound


def confirmed(text, sound, dictionary):
    """Есть ли такое чтение в словаре. Слово с 着, 了, 过 на конце проверяем без них: 拿着 это 拿."""
    if ' '.join(sound) == OWN.get(text) or any(spoken(text, x) == sound for x, _ in dictionary[text]):
        return True
    return len(text) > 1 and (text[-1], sound[-1]) in (('着', 'zhe5'), ('了', 'le5'), ('过', 'guo5')) and confirmed(text[:-1], sound[:-1], dictionary)


def composed(text, sound, dictionary):
    """Слово из известных частей: 拿开 это 拿 и 开."""
    if len(text) != len(sound):
        return False
    if text[:1] in ('不', '得') and sound[0] in ('bu5', 'bu2', 'de5'):  # 买不到, 不确定性, 听得懂
        return composed(text[1:], sound[1:], dictionary)
    return not text or any(confirmed(text[:n], sound[:n], dictionary) and composed(text[n:], sound[n:], dictionary) for n in range(len(text), 0, -1))


def questions(example, usual, dictionary):
    """Слова примера, чтение которых словарь не подтвердил. usual: обычное чтение каждого иероглифа."""
    text, sounds, at = characters(example['zh']), syllables(example['py']), 0
    for piece in re.split(r'[\s*.,!?]+', example['py']):
        part = syllables(piece)
        if not part:
            continue
        here, expected = ''.join(text[at:at + len(part)]), ' '.join(usual[at:at + len(part)])
        at += len(part)
        if here in ('一', '不'):
            # перед четвёртым тоном (и перед 个) оба читаются вторым, в остальных случаях четвёртым.
            # В счёте и в конце фразы 一 остаётся yī: такие строки просто посмотреть
            falls = at < len(text) and (sounds[at][-1] == '4' or text[at] == '个')
            expected = {'一': 'yi', '不': 'bu'}[here] + ('2' if falls else '4')
        elif len(part) == 1:
            expected = OWN.get(here, expected)
            after = text[at] if at < len(text) else ''
            trap = {'得de5': after == '了' and 'dé, если это «получил»', '地di4': 'de, если это часть слова «быстро, тихо»', '只zhi1': after == '是' and 'zhǐ, если это «только»',
                    '过guo4': 'слитно с глаголом, guo, если это «уже бывал, уже делал»', '场chang3': 'cháng, если это беда, бой или буря, а не матч или концерт'}.get(here + part[0])
            if trap:
                yield f'{here} {piece}: {trap}'
                continue
            if here + part[0] in ('得de5', '地de5', '了le5'):
                continue
        # у одного иероглифа бывает несколько чтений, поэтому здесь словарь помогает, только если чтение одно
        single = len(part) == 1 and (here in ('一', '不') or len({tuple(s) for s, _ in dictionary[here]}) > 1)
        if ' '.join(part) != expected and (single or not confirmed(here, part, dictionary)):
            yield f'{here} {piece}, обычно {expected}'


def check(path):
    from pypinyin import Style, pinyin
    dictionary, english, bad = defaultdict(list), {}, 0
    for entry in json.load(open(path, encoding='utf-8')):
        dictionary[entry['simplified']].append((entry['pinyin'].lower().replace('u:', 'ü').split(), ' / '.join(entry['english'])))
    for name in LISTS:
        for word in json.load(open(f'data/{name}.json', encoding='utf-8')):
            english.setdefault(str(word['id']), word['en'].split(' (')[0].lower())
    words = load()
    for i, word in words.items():
        title, text = f"{i} {word['zh']} {word['py']}", word['ex']['zh'].replace('*', '')
        found = [meaning for sound, meaning in dictionary[word['zh']] if spoken(word['zh'], sound) == syllables(word['py'])]
        if not found:  # составное слово, 往上 wǎng shàng: в словаре должна быть каждая часть
            at, good = 0, []
            for piece in word['py'].split():
                part = syllables(piece) or ['?']
                here = word['zh'][at:at + len(part)]
                at += len(part)
                good.append(here in ('一', '不') or composed(here, part, dictionary))
            found = [english[i]] if all(good) else []
        if not found:
            bad += 1
            print(f"ОШИБКА {title}: в словаре {[' '.join(sound) for sound, _ in dictionary[word['zh']]] or 'нет'}")
        elif not any(re.search(rf'\b{re.escape(english[i])}\b', meaning.lower()) for meaning in found):
            print(f"значение? {title} = {english[i]}, в словаре {found[0][:90]}")
        if len(syllables(word['ex']['py']) or []) != len(characters(text)):
            bad += 1
            print(f"ОШИБКА {title}: в примере не сходится число слогов: {word['ex']['py']}")
            continue
        usual = pinyin(text, style=Style.TONE3, neutral_tone_with_five=True, v_to_u=True)
        usual = [x[0] for x in usual if re.search('[a-zü]', x[0])]
        for question in questions(word['ex'], usual, dictionary):
            print(f"пример? {title}: {word['ex']['py']} · {question}")
    phrases = load_phrases()
    for i, phrase in phrases.items():
        if len(syllables(phrase['py']) or []) != len(characters(phrase['zh'])):
            bad += 1
            print(f"ОШИБКА {i}: не сходится число слогов: {phrase['zh']} {phrase['py']}")
            continue
        usual = [x[0] for x in pinyin(phrase['zh'], style=Style.TONE3, neutral_tone_with_five=True, v_to_u=True) if re.search('[a-zü]', x[0])]
        for question in questions(phrase, usual, dictionary):
            print(f"фраза? {i}: {phrase['zh']} {phrase['py']} · {question}")
    print(f'Слов {len(words)}, фраз {len(phrases)}, ошибок {bad}')
    return bad


if __name__ == '__main__':
    if len(sys.argv) not in (3, 4) or sys.argv[1] not in ('add', 'phrases', 'check'):
        sys.exit(__doc__)
    sys.exit(bool({'add': add, 'phrases': add_phrases, 'check': check}[sys.argv[1]](*sys.argv[2:])))
