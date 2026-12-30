"""Делает css/pinyin.woff2, шрифт для пиньиня и примерного звучания.

В обычных шрифтах телефона у русских букв нет места для знаков тона, а «и» с галочкой не отличить от «й».
Здесь взят Inter Medium: оставлены только нужные буквы, галочка третьего тона нарисована выше и острее.

Запуск: pip install fonttools brotli, скачать Inter 4.0 (https://github.com/rsms/inter), затем
python tools/pinyin_font.py путь/к/Inter-Medium.otf
"""
import os
import sys

from fontTools import subset
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables import otTables

OUT = os.path.join(os.path.dirname(__file__), '..', 'css', 'pinyin.woff2')
LETTERS = (
    ''.join(map(chr, range(0x20, 0x7F))) + '’‘“”«»·…–≠='
    + 'āáǎàēéěèīíǐìōóǒòūúǔùüǖǘǚǜĀÁǍÀĒÉĚÈŌÓǑÒ' + 'çğışÇĞİŞöÖÜâ'
    + ''.join(map(chr, range(0x410, 0x450))) + 'ёЁѐѝӣӯ'
)
MARKS = {0x300, 0x301, 0x304, 0x307, 0x308, 0x30C}  # четыре тона, точка и две точки отдельными знаками
CENTER = 439  # середина знака uni030C в Inter


def tick(half, bottom, top, foot=90, thick=205):
    """Галочка: полуширина вверху, низ, верх, полуширина внизу, толщина."""
    slope = (top - bottom) / (half - foot)
    inner = round(top - (half - thick) * slope)
    return [(CENTER - half, top), (CENTER - foot, bottom), (CENTER + foot, bottom), (CENTER + half, top),
            (CENTER + half - thick, top), (CENTER, inner), (CENTER - half + thick, top)]


READY = tick(370, 1270, 1710)   # в готовых буквах: ǎ, ě, ǐ
SINGLE = tick(385, 1275, 1790)  # отдельным знаком: так он ставится над русскими буквами

font = TTFont(sys.argv[1])
codes = {ord(c) for c in LETTERS} | MARKS
missing = [hex(c) for c in codes if c not in font.getBestCmap()]
if missing:
    sys.exit(f'В шрифте нет букв: {missing}')

options = subset.Options()
options.flavor = 'woff2'
options.layout_features = ['kern', 'mark', 'mkmk', 'ccmp', 'locl']
options.hinting = False
options.notdef_outline = True
options.name_IDs = [0, 1, 2, 3, 4, 5, 7, 13, 14]
options.desubroutinize = True
options.name_legacy = False
subsetter = subset.Subsetter(options)
subsetter.populate(unicodes=codes)
subsetter.subset(font)
font.flavor = 'woff2'

glyphs = font.getGlyphSet()
top_dict = font['CFF '].cff.topDictIndex[0]
strings = top_dict.CharStrings


def contours(name):
    pen, result = RecordingPen(), []
    glyphs[name].draw(pen)
    for operator, points in pen.value:
        if operator == 'moveTo':
            result.append([])
        result[-1].append((operator, points))
    return result


def outline(points):
    return [('moveTo', (points[0],))] + [('lineTo', (p,)) for p in points[1:]] + [('closePath', ())]


def flat(contour):
    return [p for _, points in contour for p in points]


# во всех буквах найти прежнюю галочку и поставить на её место свою
old, changed = flat(contours('uni030C')[0]), {}
for name in font.getGlyphOrder():
    parts, found = contours(name), False
    for i, part in enumerate(parts):
        points = flat(part)
        if len(points) != len(old):
            continue
        dx, dy = points[0][0] - old[0][0], points[0][1] - old[0][1]
        if all(abs(a[0] - b[0] - dx) <= 2 and abs(a[1] - b[1] - dy) <= 2 for a, b in zip(points, old)):
            parts[i] = outline([(x + dx, y + dy) for x, y in (SINGLE if name == 'uni030C' else READY)])
            found = True
    if found:
        changed[name] = parts
# ǚ: в Inter над двумя точками стоит другая, маленькая галочка
shift = (148 + 1085) // 2 - CENTER
changed['uni01DA'] = contours('udieresis') + [
    outline([(round(CENTER + (x - CENTER) * .85) + shift, round(1640 + (y - 1270) * .85)) for x, y in READY])]

for name, parts in changed.items():
    pen = T2CharStringPen(font['hmtx'][name][0], glyphs)
    for part in parts:
        for operator, points in part:
            getattr(pen, operator)(*points)
    strings[name] = pen.getCharString(private=strings[name].private, globalSubrs=strings[name].globalSubrs)

# у «я» и «Ю» в Inter нет точки, над которой ставится знак, и тон съезжал вправо, на следующую букву
POINTS = {'uni044F': (575, 1118), 'uni042E': (1312, 1490)}
for lookup in font['GPOS'].table.LookupList.Lookup:
    for table in lookup.SubTable:
        table = getattr(table, 'ExtSubTable', table)
        if table.LookupType != 4:
            continue
        bases = dict(zip(table.BaseCoverage.glyphs, table.BaseArray.BaseRecord))
        for name, (x, y) in POINTS.items():
            anchor, record = otTables.Anchor(), otTables.BaseRecord()
            anchor.Format, anchor.XCoordinate, anchor.YCoordinate = 1, x, y
            record.BaseAnchor = [anchor] * table.ClassCount
            bases[name] = record
        table.BaseCoverage.glyphs = sorted(bases, key=font.getGlyphID)
        table.BaseArray.BaseRecord = [bases[name] for name in table.BaseCoverage.glyphs]
        table.BaseArray.BaseCount = len(bases)

# лицензия просит дать изменённому шрифту своё имя
for record in font['name'].names:
    if record.nameID in (1, 4):
        record.string = 'Debira Pinyin'
    elif record.nameID == 6:
        record.string = 'DebiraPinyin'
    elif record.nameID == 3:
        record.string = 'Debira Pinyin 1'
top_dict.FullName = top_dict.FamilyName = 'Debira Pinyin'
font['CFF '].cff.fontNames = ['DebiraPinyin']
font.save(OUT)
print(f'{OUT}: {os.path.getsize(OUT)} байт, букв с новой галочкой {len(changed)}')
