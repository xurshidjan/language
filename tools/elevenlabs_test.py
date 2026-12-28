# Проба голосов ElevenLabs на 100 словах. Запуск:  python tools/elevenlabs_test.py
# Результат в tools/elevenlabs_test, папка audio не меняется. Для сравнения откройте там listen.html
import json, os, sys, time, urllib.request, urllib.error
from getpass import getpass

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))  # работаем из папки проекта

WORDS = {
    "en": "ma'am|the|I|a|on|not|it|bear|two|bird|water|through|think|world|vegetable|comfortable|knowledge|schedule"
          "|beautiful|island|clothes|enough|determine|environment|blood pressure",
    "ru": "к|с|в|я|он|мяч|дом|хлеб|ещё|язык|солнце|привет|учитель|чувствовать|путешествовать|медведь|яблоко|вода"
          "|жить|объяснять|щётка|рыба|способный|праздновать|кровяное давление",
    "uz": "kuch|o‘n|bir|qiz|suv|oy|non|yaxshi|chumoli|qo‘l|o‘qituvchi|qurbaqa|do‘st|g‘alaba|shahar|tushunmoq|ko‘rmoq"
          "|kichik|bog‘|ayiq|qo‘g‘irchoq|sovg‘a|havo|ma’no|qon bosimi",
    "tr": "ün|il|dik|tur|ip|ön|ilk|bir|üç|kar|kız|iş|ok|kuş|ne|su|ev|çocuk|öğretmen|güzel|karınca|ağaç|düşünmek|hediye"
          "|kan dolaşımı",
}
OUT = "tools/elevenlabs_test"
API = "https://api.elevenlabs.io"
MODEL = "eleven_v4"
# стандартные мужские голоса: пробуем их, даже если в списке аккаунта их нет
STANDARD = {"JBFqnCBsd6RMkjVDRZzb": "George", "onwK4e9ZLuTAKqWW03F9": "Daniel",
            "nPczCjzI2devNBz1zQrb": "Brian", "pNInz6obpgDQGcFmaJgB": "Adam"}


class NotAvailable(Exception):
    """Голос закрыт на этом тарифе или удалён."""


def words(lang):
    return [w for w in WORDS[lang].split("|") if os.path.exists(f"audio/{lang}/{w}.mp3")]


def call(path, body=None):
    req = urllib.request.Request(API + path, data=json.dumps(body).encode("utf-8") if body else None,
                                 headers={"xi-api-key": key, "Content-Type": "application/json", "User-Agent": "words-game"})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503) and attempt < 3:
                time.sleep(10 * (attempt + 1))
                continue
            try:
                detail = json.loads(e.read())["detail"]
                detail = detail.get("message", detail) if isinstance(detail, dict) else detail
            except Exception:
                detail = ""
            if "/text-to-speech/" in path and e.code in (402, 404):
                raise NotAvailable(detail)
            hint = {401: "Проверьте ключ, его права и остаток кредитов."}.get(e.code, "")
            raise SystemExit(f"Ошибка ElevenLabs {e.code}. {hint}\n{detail}")
        except OSError:
            if attempt == 3:
                raise SystemExit("Нет связи с ElevenLabs. Запустите скрипт ещё раз: готовые слова он пропустит.")
            time.sleep(5)


def speak(voice, lang, word):
    sound = call(f"/v1/text-to-speech/{voice['voice_id']}?output_format=mp3_24000_48", {
        "text": word + ".", "model_id": MODEL, "language_code": lang, "seed": 1,
        "voice_settings": {"stability": 0.8, "similarity_boost": 0.75}})
    path = f"{OUT}/{voice['voice_id']}/{lang}/{word}.mp3"
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path + ".part", "wb") as f:
        f.write(sound)
    os.replace(path + ".part", path)


def missing(voice):
    return [(voice, lang, w) for lang in WORDS for w in words(lang)
            if not os.path.exists(f"{OUT}/{voice['voice_id']}/{lang}/{w}.mp3")]


def pick_voices():
    found = json.loads(call("/v2/voices?page_size=100"))["voices"]
    names = {v["voice_id"]: v for v in found}
    found = [v for v in found if (v.get("labels") or {}).get("gender") == "male"]
    found += [{"voice_id": i, "name": n, "category": "premade"} for i, n in STANDARD.items() if i not in names]
    # голоса из библиотеки (professional) на бесплатном тарифе закрыты, поэтому они последние
    found.sort(key=lambda v: {"premade": 0, "generated": 1, "cloned": 2}.get(v.get("category"), 3))
    print("\nПроверяю, какие мужские голоса доступны на вашем тарифе:")
    chosen = []
    for v in found:
        todo = missing(v)
        try:
            if todo:
                speak(*todo[0])
        except NotAvailable:
            print(f"  {v['name']}: недоступен")
            continue
        print(f"  {v['name']}: работает")
        chosen.append(v)
        if len(chosen) == 2:
            break
    if not chosen:
        raise SystemExit("Ни один мужской голос не доступен. Создайте свой мужской голос на сайте ElevenLabs "
                         "(Voices, Voice Design) и запустите скрипт снова.")
    return chosen


def write_page():
    voices = json.load(open(f"{OUT}/voices.json", encoding="utf-8"))
    rows = [[lang, w, [v for v in voices if os.path.exists(f"{OUT}/{v}/{lang}/{w}.mp3")]] for lang in WORDS for w in words(lang)]
    page = PAGE.replace("%ROWS%", json.dumps([r for r in rows if r[2]], ensure_ascii=False).replace("<", "\\u003c"))
    page = page.replace("%VOICES%", json.dumps(voices, ensure_ascii=False).replace("<", "\\u003c"))
    with open(f"{OUT}/listen.html", "w", encoding="utf-8") as f:
        f.write(page)


def main():
    global key
    sys.stdout.reconfigure(encoding="utf-8")
    key = getpass("Ключ ElevenLabs (при вводе не виден): ").strip()
    chosen = pick_voices()
    jobs = [job for v in chosen for job in missing(v)]
    print(f"\nНужно {len(jobs)} файлов, около {sum(len(j[2]) + 1 for j in jobs)} символов")
    os.makedirs(OUT, exist_ok=True)
    known = json.load(open(f"{OUT}/voices.json", encoding="utf-8")) if os.path.exists(f"{OUT}/voices.json") else {}
    known.update({v["voice_id"]: v["name"] for v in chosen})
    with open(f"{OUT}/voices.json", "w", encoding="utf-8") as f:
        json.dump(known, f, ensure_ascii=False)
    try:
        for n, (v, lang, w) in enumerate(jobs, 1):
            speak(v, lang, w)
            print(f"{n}/{len(jobs)} {v['name']}: {lang} {w}", flush=True)
    finally:
        write_page()  # страница будет, даже если проба прервалась
    print("Готово")


PAGE = """<!DOCTYPE html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Azure или ElevenLabs</title>
<style>body{font:18px system-ui;max-width:760px;margin:auto;padding:16px 16px 170px;background:#eaf2ff;color:#14264d}
.r{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#fff;border-radius:12px;padding:8px 12px;margin:6px 0}
b{flex:1;min-width:150px;font-size:20px}button{font:inherit;padding:8px 12px;border:0;border-radius:8px;background:#dfe8fb;color:inherit;cursor:pointer}
label{white-space:nowrap}footer{position:fixed;left:0;right:0;bottom:0;background:#fff;padding:12px 16px;box-shadow:0 -2px 12px #0003}
textarea{width:100%;box-sizing:border-box;font:16px system-ui}</style>
<h1>Azure или ElevenLabs</h1><p>Послушайте варианты и отметьте кружком лучший. Кнопка ▶️ включает звук.</p><main></main>
<footer>Итог (скопируйте в чат):<textarea id="t" rows="5" readonly></textarea></footer>
<script>const D=%ROWS%,V=%VOICES%,L={en:'Английский',ru:'Русский',uz:'Узбекский',tr:'Турецкий'},best={};
let a=new Audio(),last='';const m=document.querySelector('main'),t=document.getElementById('t');
const add=(p,tag,text)=>{const e=document.createElement(tag);e.textContent=text;p.append(e);return e};
function total(){t.value=Object.keys(L).map(l=>{const c={};let n=0;D.forEach(([x],i)=>{if(x===l&&best[i]){c[best[i]]=(c[best[i]]||0)+1;n++}});
return n?L[l]+': '+Object.entries(c).map(([k,v])=>k+' '+v).join(', '):''}).filter(Boolean).join('\\n')}
D.forEach(([l,w,vs],i)=>{if(l!==last){add(m,'h2',L[l]);last=l}const r=add(m,'div','');r.className='r';add(r,'b',w);
[['Azure','../../audio/'],...vs.map(v=>[V[v],v+'/'])].forEach(([name,dir])=>{const x=add(r,'label','');const o=document.createElement('input');o.type='radio';o.name='r'+i;o.onchange=()=>{best[i]=name;total()};
const b=document.createElement('button');b.textContent='▶️ '+name;b.onclick=()=>{a.pause();a=new Audio(dir+l+'/'+encodeURIComponent(w)+'.mp3');a.play()};x.append(b,o)})});</script></html>
"""

if __name__ == "__main__":
    main()
