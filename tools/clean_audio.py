# Удаляет аудиофайлы, которых нет в файлах разделов. Запуск:  python tools/clean_audio.py
# Отключён 31.12.2026: озвучка записана заново другими голосами и проверена, а он удалил бы из audio/ нужные файлы: имена у них теперь другие. Порядок теперь в docs/audio.md
raise SystemExit("Этот скрипт отключён: проверенную озвучку менять нельзя. Вместо него python tools/voices.py, порядок в docs/audio.md")
import json, os, re

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))  # работаем из папки проекта

def filename(word):
    name = re.sub(r" \(.*\)", "", word)
    name = re.sub(r'[<>:"/\\|?*]', "", name)  # эти знаки Windows не разрешает
    if re.match(r"(?i)^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)", name):
        name += "_"  # зарезервированные имена Windows
    return name + ".mp3"

# moel.json: раздел убран с сайта, но его озвучка сохраняется
FILES = ["ngsl.json", "ngsl-spoken.json", "tsl.json", "nawl.json", "ngsl-supplemental.json", "bsl.json", "fel.json", "ndl.json", "moel.json"]
unique = {w["id"]: w for f in FILES for w in json.load(open("data/" + f, encoding="utf-8"))}
words = list(unique.values())
extra = []
for lang in ("en", "ru", "uz", "tr"):
    need = {filename(w[lang]).lower() for w in words}
    folder = f"audio/{lang}"
    found = [f"{folder}/{f}" for f in os.listdir(folder) if f.lower() not in need]
    print(f"{lang}: лишних {len(found)}")
    extra += found

if extra and input(f"\nУдалить {len(extra)} файлов? Напишите да: ").strip().lower() == "да":
    for path in extra:
        os.remove(path)
    print("Удалено")
else:
    print("Ничего не удалено")
input("\nНажмите Enter, чтобы закрыть")
