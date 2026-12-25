# Запуск в папке репозитория:  python check_audio.py
import json, os, re

words = [w for t in json.load(open("words.json", encoding="utf-8")) for w in t["words"]]
print("Слов в words.json:", len(words))
for lang in ("en", "ru", "uz", "tr"):
    need = {(re.sub(r" \(.*\)", "", w[lang]) + ".mp3").lower() for w in words}
    folder = f"audio/{lang}"
    have = {f.lower() for f in os.listdir(folder)} if os.path.isdir(folder) else set()
    missing = sorted(need - have)
    empty = sorted(f for f in have if os.path.getsize(f"{folder}/{f}") < 500)
    print(f"\n{lang}: нужно {len(need)}, есть {len(have)}, не хватает {len(missing)}, "
          f"лишних {len(have - need)}, пустых {len(empty)}")
    if missing:
        print("  не хватает:", ", ".join(missing[:15]))
    if empty:
        print("  пустые:", ", ".join(empty[:15]))
input("\nНажмите Enter, чтобы закрыть")
