# Заново озвучивает слишком тихие слова. Запуск:  python tools/redo_audio.py
# Новые файлы попадают в папку tools/audio_new, старые в audio не меняются.
# Отключён 31.12.2026: озвучка записана заново другими голосами и проверена, а он записывает прежними голосами. Порядок теперь в docs/audio.md
raise SystemExit("Этот скрипт отключён: проверенную озвучку менять нельзя. Вместо него python tools/voices.py, порядок в docs/audio.md")
import array, math, os, sys, time, urllib.request, urllib.error
from getpass import getpass
from xml.sax.saxutils import escape

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))  # работаем из папки проекта

WORDS = {
    "en": "ma'am",
    "ru": "к|с|в",
    "uz": "kuch",
    "tr": "ün|il|dik|tur|ip|kıt|ön|un|uç|ilk|kan|bot|din|üç|kar|bir|kıç|lif|üst|iz|öz|pil|zıt|eş|lig|af|bin|ok|tuz|ruh"
          "|taç|buz|fil|ast|kâr|ay|kız|diz|et|tel|taş|iç|o|suç|toz|hız|düz|ne|doz|hiç|iş|kaş|kuş|tat|at|hal|ret|felç"
          "|raf|bu|kil|ray|hap|ağaç|gaz|iki|duş|caz|dip|not|gen|kum|iplik|kış|geç|koz|tutuk|alt|ile|tür|ikiz|dış|dün"
          "|fiş|işçi|kör|biz|inç|risk|tüp|ve|nem|tez|tip|dil|disk|göl|av|kıta|çıkış|her|ön-|akış|-e|sık|titiz|dev|güç"
          "|rol|ucuz|ışık|atkı|ek|-sız|antik|ekran|afiş|göz|iki kez|işsiz|on|tek|ağ|skor|cep|ders|muz",
}
# те же мужские голоса, что и в make_audio.py
VOICES = {"en": "en-GB-RyanNeural", "ru": "ru-RU-DmitryNeural",
          "uz": "uz-UZ-SardorNeural", "tr": "tr-TR-AhmetNeural"}
USUAL = {"en": -17.4, "ru": -17.6, "uz": -19.6, "tr": -14.9}  # обычная громкость языка, дБ
MP3, PCM = "audio-24khz-48kbitrate-mono-mp3", "raw-24khz-16bit-mono-pcm"


def loudness(pcm):
    """Средняя громкость речи без пауз, дБ."""
    x = array.array("h", pcm[:len(pcm) // 2 * 2])
    frames = [math.sqrt(sum(v * v for v in x[i:i + 240]) / 240) / 32768 for i in range(0, len(x) - 239, 240)]
    top = max(frames, default=0)
    speech = [f for f in frames if f > top * 0.1]
    return 20 * math.log10(math.sqrt(sum(f * f for f in speech) / len(speech))) if speech else -99.0


def ask(voice, text, fmt):
    ssml = (f"<speak version='1.0' xml:lang='{voice[:5]}'><voice name='{voice}'>"
            f"<prosody rate='-15%'>{escape(text)}</prosody></voice></speak>")
    req = urllib.request.Request(url, data=ssml.encode("utf-8"), headers={
        "Ocp-Apim-Subscription-Key": key, "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": fmt, "User-Agent": "words-game"})
    for attempt in range(5):
        time.sleep(PAUSE)
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 4:
                raise SystemExit(f"Ошибка Azure {e.code}. Проверьте ключ и регион.")
            time.sleep(60)
        except OSError:
            if attempt == 4:
                raise SystemExit("Нет связи с Azure. Запустите скрипт ещё раз: готовые слова он пропустит.")
            time.sleep(5)


PAUSE = 3.1  # бесплатный тариф: 20 запросов в минуту


def main():
    global url, key
    sys.stdout.reconfigure(encoding="utf-8")
    region = input("Регион ресурса (например, westeurope): ").strip()
    key = getpass("Ключ Azure Speech (при вводе не виден): ").strip()
    url = f"https://{region}.tts.speech.microsoft.com/cognitiveservices/v1"
    jobs = [(lang, w) for lang, words in WORDS.items() for w in words.split("|")]
    for n, (lang, word) in enumerate(jobs, 1):
        path = f"tools/audio_new/{lang}/{word}.mp3"
        if os.path.exists(path):
            continue
        voice = VOICES[lang]
        best = None
        # точка в конце помогает Azure с одиночными словами
        for text in (word + ".", word + "!"):
            level = loudness(ask(voice, text, PCM))
            if best is None or level > best[0]:
                best = (level, text)
            if level > USUAL[lang] - 4:
                break
        sound = ask(voice, best[1], MP3)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path + ".part", "wb") as f:
            f.write(sound)
        os.replace(path + ".part", path)
        note = "" if best[0] > USUAL[lang] - 4 else "  (всё ещё тихо)"
        print(f"{n}/{len(jobs)} {lang} {best[1]}  {best[0]:.1f} дБ{note}", flush=True)
    print("Готово")


if __name__ == "__main__":
    main()
