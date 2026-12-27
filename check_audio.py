# Запуск в папке репозитория:  python check_audio.py
import json, os, re

FILES = ["ngsl.json", "ngsl-spoken.json", "tsl.json", "nawl.json", "ngsl-supplemental.json", "bsl.json", "fel.json"]
unique = {w["id"]: w for f in FILES for w in json.load(open(f, encoding="utf-8"))}
words = list(unique.values())
print("Слов всего:", len(words))
for lang in ("en", "ru", "uz", "tr"):
    need = {(re.sub(r'[<>:"/\\|?*]', "", re.sub(r" \(.*\)", "", w[lang])) + ".mp3").lower() for w in words}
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
