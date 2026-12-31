# Запуск: python tools/make_audio.py
# Отключён 31.12.2026: озвучка записана заново другими голосами и проверена, а он пишет в audio/ прежними голосами. Порядок теперь в docs/audio.md
raise SystemExit("Этот скрипт отключён: проверенную озвучку менять нельзя. Вместо него python tools/voices.py, порядок в docs/audio.md")
import json, os, re, time, urllib.request, urllib.error
from getpass import getpass
from xml.sax.saxutils import escape

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))  # работаем из папки проекта

def filename(word):
    name = re.sub(r" \(.*\)", "", word)
    name = re.sub(r'[<>:"/\\|?*]', "", name)  # эти знаки Windows не разрешает
    if re.match(r"(?i)^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)", name):
        name += "_"  # зарезервированные имена Windows
    return name + ".mp3"

VOICES = {"en": "en-GB-RyanNeural", "ru": "ru-RU-DmitryNeural",
          "uz": "uz-UZ-SardorNeural", "tr": "tr-TR-AhmetNeural"}

region = input("Регион ресурса (например, westeurope): ").strip()
key = getpass("Ключ Azure Speech (при вводе не виден): ").strip()
url = f"https://{region}.tts.speech.microsoft.com/cognitiveservices/v1"

FILES = ["ngsl.json", "ngsl-spoken.json", "tsl.json", "nawl.json", "ngsl-supplemental.json", "bsl.json", "fel.json", "ndl.json"]
unique = {w["id"]: w for f in FILES for w in json.load(open("data/" + f, encoding="utf-8"))}
words = [[w[lang] for lang in VOICES] for w in unique.values()]

for col, (lang, voice) in enumerate(VOICES.items()):
    os.makedirs(f"audio/{lang}", exist_ok=True)
    for i, row in enumerate(words):
        text = re.sub(r" \(.*\)", "", row[col])
        path = f"audio/{lang}/{filename(row[col])}"
        old = f"audio/{lang}/{i}.mp3"  # файл со старым именем-номером
        if os.path.exists(old):
            os.replace(old, path)
        if os.path.exists(path):
            continue
        ssml = (f"<speak version='1.0' xml:lang='{voice[:5]}'><voice name='{voice}'>"
                f"<prosody rate='-15%'>{escape(text)}</prosody></voice></speak>")
        req = urllib.request.Request(url, data=ssml.encode("utf-8"), headers={
            "Ocp-Apim-Subscription-Key": key,
            "Content-Type": "application/ssml+xml",
            "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
            "User-Agent": "words-game"})
        for attempt in range(5):
            try:
                with urllib.request.urlopen(req, timeout=30) as r:
                    sound = r.read()
                break
            except urllib.error.HTTPError as e:
                if e.code != 429 or attempt == 4:
                    raise SystemExit(f"Ошибка Azure {e.code}. Проверьте ключ и регион.")
                time.sleep(60)
        with open(path, "wb") as f:
            f.write(sound)
        print(path, text)
        time.sleep(3.1)  # бесплатный тариф: 20 запросов в минуту
print("Готово")
