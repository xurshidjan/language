"""Русское слово звуками для голоса Dmitry: ipa('мукА') это 'mʊ.ˈka'. Ударная гласная большая.

Нужно для подсказок в voices_hints.json. Удобнее так: python tools/voices.py ipa мукА жарА
Слоги открытые, между ними точка, перед ударным ˈ. Именно в таком виде запись понимает Azure (ru-RU).
"""
SOUNDS = {'б': 'b', 'в': 'v', 'г': 'ɡ', 'д': 'd', 'ж': 'ʐ', 'з': 'z', 'й': 'j', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'п': 'p',
          'р': 'r', 'с': 's', 'т': 't', 'ф': 'f', 'х': 'x', 'ц': 'ʦ', 'ч': 'ʨ', 'ш': 'ʂ', 'щ': 'ɕː'}
DEAF = {'б': 'п', 'в': 'ф', 'г': 'к', 'д': 'т', 'ж': 'ш', 'з': 'с'}
VOICED = {deaf: voiced for voiced, deaf in DEAF.items()}
VOWELS, HARD, SOFT = 'аеёиоуыэюя', 'жшц', 'чщй'
SPECIAL = {'конЕчно': 'конЕшно', 'скУчный': 'скУшный', 'сегОдня': 'севОдня', 'ничегО': 'ничевО', 'горЯчий': 'горЯчий'}
# сочетания, где пишется одно, а слышится другое
JOINED = [('ться', 'ца'), ('тся', 'ца'), ('стн', 'сн'), ('здн', 'зн'), ('рдц', 'рц'), ('лнц', 'нц'), ('вств', 'ств'), ('счи', 'щи'), ('сча', 'ща'),
          ('счё', 'щё'), ('зчи', 'щи'), ('жчи', 'щи'), ('стч', 'щ'), ('сш', 'ш'), ('зш', 'ш'), ('зж', 'ж'), ('тц', 'ц'), ('дц', 'ц'), ('дч', 'ч'),
          ('тч', 'ч'), ('тс', 'ц'), ('дс', 'ц')]


def joined(letters, old, new):
    """Заменяет сочетание букв и не теряет ударение. letters: [[буква, ударная ли]]."""
    while old in (text := ''.join(c for c, _ in letters)):
        at = text.index(old)
        part, out, start = letters[at:at + len(old)], [], 0
        for c in new:
            same = next((k for k in range(start, len(part)) if part[k][0] == c), None)
            out.append([c, same is not None and part[same][1]])
            start = start if same is None else same + 1
        if any(x[1] for x in part) and not any(x[1] for x in out):
            next(x for x in out if x[0] in VOWELS)[1] = True
        letters = letters[:at] + out + letters[at + len(old):]
    return letters


def ipa(word):
    word = SPECIAL.get(word, word)
    if 'ё' in word and not any(c.isupper() for c in word):
        word = word.replace('ё', 'Ё', 1)
    if sum(c.isupper() for c in word) != 1 or not word[next(i for i, c in enumerate(word) if c.isupper())].lower() in VOWELS:
        raise ValueError(f'{word}: большой должна быть одна буква, ударная гласная')
    letters = [[c.lower(), c.isupper()] for c in word]
    for old, new in JOINED:
        letters = joined(letters, old, new)
    s, n = [c for c, _ in letters], len(letters)
    stressed = next(i for i, x in enumerate(letters) if x[1])
    # звонкие и глухие: «вход» это «фхот»
    for i in range(n - 1, -1, -1):
        if s[i] not in SOUNDS:
            continue
        j = i + 1
        while j < n and s[j] in 'ьъ':
            j += 1
        if j >= n or s[j] in 'пфктшсхцчщ':
            s[i] = DEAF.get(s[i], s[i])
        elif s[j] in DEAF and s[j] != 'в':
            s[i] = VOICED.get(s[i], s[i])
    vowels = [i for i in range(n) if s[i] in VOWELS]
    out = ['']  # слоги
    for i, c in enumerate(s):
        before = s[i - 1] if i else ''
        if c in 'ьъ':
            continue
        if c in SOUNDS:
            soft = c not in HARD + SOFT and i + 1 < n and s[i + 1] in 'еёиюяь'
            soft = soft or c in 'сз' and i + 2 < n and s[i + 1] in 'тдн' and s[i + 2] in 'еёиюяь'
            out[-1] += ('g' if c == 'г' and soft else SOUNDS[c]) + ('ʲ' if soft else '')
            continue
        glide = c in 'еёюя' and (not before or before in VOWELS + 'ьъ') or c in 'ио' and before == 'ь'
        near = s[i - 2] if before in ('ь', 'ъ') and i > 1 else before if before not in ('ь', 'ъ') else ''
        hard = near != '' and near in HARD
        place, last = vowels.index(i) - vowels.index(stressed), i == n - 1  # место от ударного слога
        if place == 0:
            v = {'а': 'a', 'я': 'a', 'о': 'o', 'ё': 'o', 'у': 'u', 'ю': 'u', 'ы': 'ɨ', 'э': 'ɛ', 'е': 'ɛ' if hard and not glide else 'e', 'и': 'ɨ' if hard else 'i'}[c]
        elif c in 'ую':
            v = 'ʊ'
        elif c in 'ыэ':
            v = 'ɨ'
        elif c == 'и':
            v = 'ɨ' if hard else 'ɪ'
        elif c in 'ао':
            two = before != '' and before in 'ао' or i + 1 < n and s[i + 1] in 'ао'  # «вообще»
            v = 'ɪ' if c == 'а' and near and near in 'чщ' and place < 0 else 'ʌ' if place == -1 or not before or two and place < 0 else 'ə'
        elif hard and not glide:
            v = 'ɨ'
        else:
            v = 'ə' if c == 'я' and last and place > 0 else 'ɪ'
        out[-1] = ('ˈ' if place == 0 else '') + out[-1] + ('j' if glide else '') + v
        out.append('')
    tail = out.pop()
    return '.'.join(out) + tail
