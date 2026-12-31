# Запуск:  python tools/check_audio.py
# Отключён 31.12.2026: озвучка записана заново другими голосами и проверена, а он считает файлы по старым именам. Порядок теперь в docs/audio.md
raise SystemExit("Этот скрипт отключён: проверенную озвучку менять нельзя. Вместо него python tools/voices.py, порядок в docs/audio.md")
import json, os, re

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))  # работаем из папки проекта

def filename(word):
    name = re.sub(r" \(.*\)", "", word)
    name = re.sub(r'[<>:"/\\|?*]', "", name)  # эти знаки Windows не разрешает
    if re.match(r"(?i)^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)", name):
        name += "_"  # зарезервированные имена Windows
    return name + ".mp3"

FILES = ["ngsl.json", "ngsl-spoken.json", "tsl.json", "nawl.json", "ngsl-supplemental.json", "bsl.json", "fel.json", "ndl.json"]
unique = {w["id"]: w for f in FILES for w in json.load(open("data/" + f, encoding="utf-8"))}
words = list(unique.values())
print("Слов всего:", len(words))
for lang in ("en", "ru", "uz", "tr"):
    need = {filename(w[lang]).lower() for w in words}
    folder = f"audio/{lang}"
    names = {f.lower(): f for f in os.listdir(folder)} if os.path.isdir(folder) else {}
    have = set(names)
    missing = sorted(need - have)
    empty = sorted(f for f in have if os.path.getsize(f"{folder}/{names[f]}") < 500)
    print(f"\n{lang}: нужно {len(need)}, есть {len(have)}, не хватает {len(missing)}, "
          f"лишних {len(have - need)}, пустых {len(empty)}")
    if missing:
        print("  не хватает:", ", ".join(missing[:15]))
    if empty:
        print("  пустые:", ", ".join(empty[:15]))
input("\nНажмите Enter, чтобы закрыть")
