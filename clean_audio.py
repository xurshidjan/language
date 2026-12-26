# Удаляет аудиофайлы, которых нет в words.json. Запуск:  python clean_audio.py
import json, os, re

words = [w for t in json.load(open("words.json", encoding="utf-8")) for w in t["words"]]
extra = []
for lang in ("en", "ru", "uz", "tr"):
    need = {(re.sub(r" \(.*\)", "", w[lang]) + ".mp3").lower() for w in words}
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
