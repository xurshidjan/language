# Удаляет аудиофайлы, которых нет в файлах разделов. Запуск:  python clean_audio.py
import json, os, re

FILES = ["ngsl.json", "ngsl-spoken.json", "tsl.json", "nawl.json", "ngsl-supplemental.json", "bsl.json", "fel.json"]
unique = {w["id"]: w for f in FILES for w in json.load(open(f, encoding="utf-8"))}
words = list(unique.values())
extra = []
for lang in ("en", "ru", "uz", "tr"):
    need = {(re.sub(r'[<>:"/\\|?*]', "", re.sub(r" \(.*\)", "", w[lang])) + ".mp3").lower() for w in words}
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
