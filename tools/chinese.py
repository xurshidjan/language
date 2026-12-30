"""Китайские слова data/zh.json: добавить новые и сверить тоны со словарём.

python tools/chinese.py add слова.txt          добавить слова в data/zh.json (слово с тем же id заменится)
python tools/chinese.py check cedict.json      сверить пиньинь со словарём CC-CEDICT

Строка файла со словами, id такой же, как у этого слова в остальных языках:
    121 | 我 | wǒ | *我*是学生。 | *Wǒ* shì xuésheng.
Ниже, только если общий перевод или общее объяснение не подходят, свои строки на всех четырёх языках:
    x ru *Я* студент.          перевод примера
    t ru спасибо               перевод слова
    e ru Говорят при встрече.  объяснение
Словарь для проверки: npm pack cedict, внутри cedict.json. Ещё нужна библиотека: pip install pypinyin
ОШИБКА значит исправить, знак вопроса значит посмотреть глазами: слово читается не так, как обычно, или его нет в словаре.
"""
import json
import re
import sys
import unicodedata
from collections import defaultdict

FILE = 'data/zh.json'
LISTS = ['ngsl', 'ngsl-spoken', 'ngsl-supplemental', 'ndl', 'tsl', 'nawl', 'bsl', 'fel']
TONES = {'\u0304': '1', '\u0301': '2', '\u030C': '3', '\u0300': '4'}
# n, ng и r перед гласной относятся уже к следующему слогу
SYLLABLE = re.compile('(?:[zcs]h|[bpmfdtnlgkhjqxrzcsyw]?)(?:(?:iong|iang|ian|ing|in|uang|uan|un|üan|ün|ang|an|eng|en|er|ong)(?![aeiouü])'
                      '|iao|ia|ie|iu|uai|ua|uo|ui|ue|üe|ai|ao|ei|ou|a|e|o|i|u|ü)')


# пишем и говорим так, хотя в словаре иначе
OWN = {'个': 'ge5', '谁': 'shei2', '那里': 'na4 li3', '回来': 'hui2 lai2', '起来': 'qi3 lai2', '照顾': 'zhao4 gu4', '后面': 'hou4 mian4', '可用': 'ke3 yong4',
       '一百': 'yi4 bai3', '一千': 'yi4 qian1', '小山': 'xiao3 shan1', '吱吱': 'zi1 zi1'}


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


def add(path):
    words = json.load(open(FILE, encoding='utf-8'))
    before, word = len(words), None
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
        if len(parts) != 5:
            sys.exit(f'Строка {number}: нужно пять частей через « | »: {line}')
        word = words[parts[0]] = {'zh': parts[1], 'py': parts[2], 'ex': {'zh': parts[3], 'py': parts[4]}}
    for word in words.values():
        word['ex'] = word.pop('ex')  # пример последним, так файл легче читать
    rows = ',\n'.join(f'{json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in words.items())
    open(FILE, 'w', encoding='utf-8').write('{\n' + rows + '\n}\n')
    print(f'Слов было {before}, стало {len(words)}. Теперь проверка: python tools/chinese.py check cedict.json')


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
        # у одного иероглифа может быть несколько чтений, поэтому здесь словарь помогает, только если чтение одно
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
    words = json.load(open(FILE, encoding='utf-8'))
    for i, word in words.items():
        title, text = f"{i} {word['zh']} {word['py']}", word['ex']['zh'].replace('*', '')
        found = [meaning for sound, meaning in dictionary[word['zh']] if spoken(word['zh'], sound) == syllables(word['py'])]
        if not found:  # составное слово, 往上 wǎng shàng: в словаре должна быть каждая часть
            at, good = 0, []
            for piece in word['py'].split():
                part = syllables(piece) or ['?']
                here = word['zh'][at:at + len(part)]
                at += len(part)
                good.append(here in ('一', '不') or confirmed(here, part, dictionary))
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
    print(f'Слов {len(words)}, ошибок {bad}')
    return bad


if __name__ == '__main__':
    if len(sys.argv) != 3 or sys.argv[1] not in ('add', 'check'):
        sys.exit(__doc__)
    sys.exit(bool({'add': add, 'check': check}[sys.argv[1]](sys.argv[2])))
