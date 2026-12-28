# Инструменты

Сайту эта папка не нужна: её можно удалить целиком, сайт продолжит работать.

| Файл | Что делает |
|---|---|
| `make_audio.py` | озвучивает слова, для которых ещё нет файла (нужен ключ Azure) |
| `check_audio.py` | показывает, какой озвучки не хватает |
| `clean_audio.py` | находит лишние аудиофайлы и удаляет их после подтверждения |
| `redo_audio.py` | заново озвучивает тихие слова в `audio_new` |
| `audio_new/` | новые записи тихих слов, на сайт не поставлены |
| `audio_new/listen.html` | страница для сравнения старых и новых записей |

Запуск из папки проекта, например: `python tools/check_audio.py`

## Исправить в будущем: тихая озвучка

Проверка 28.12.2026: из 23 533 файлов 132 заметно тише остальных. Решили пока оставить как есть.

- **en:** ma'am (запись всего 0,2 секунды, возможно, обрывается)
- **ru:** к, с, в (отдельные согласные, на слух трудно узнать)
- **uz:** kuch
- **tr:** ün, il, dik, tur, ip, kıt, ön, un, uç, ilk, kan, bot, din, üç, kar, bir, kıç, lif, üst, iz, öz, pil, zıt, eş, lig, af, bin, ok, tuz, ruh, taç, buz, fil, ast, kâr, ay, kız, diz, et, tel, taş, iç, o, suç, toz, hız, düz, ne, doz, hiç, iş, kaş, kuş, tat, at, hal, ret, felç, raf, bu, kil, ray, hap, ağaç, gaz, iki, duş, caz, dip, not, gen, kum, iplik, kış, geç, koz, tutuk, alt, ile, tür, ikiz, dış, dün, fiş, işçi, kör, biz, inç, risk, tüp, ve, nem, tez, tip, dil, disk, göl, av, kıta, çıkış, her, ön-, akış, -e, sık, titiz, dev, güç, rol, ucuz, ışık, atkı, ek, -sız, antik, ekran, afiş, göz, iki kez, işsiz, on, tek, ağ, skor, cep, ders, muz

Готовые замены с обычной громкостью лежат в `audio_new`. Чтобы поставить их, послушайте записи на странице `listen.html`
и скопируйте папки `en`, `ru`, `uz`, `tr` из `audio_new` в `audio` с заменой.

- Точка в конце слова помогает Azure лишь частично, поэтому громкость дополнительно поднята прямо в MP3.
- Женский голос не использовать.
