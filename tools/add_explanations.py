# Объяснения слов для кнопки ℹ️ (data/explain). Запуск из папки проекта:
# Изучаемое слово в примерах выделяется звёздочками: *слово*. Скрипт ставит их сам, а где не смог, пишет MARK:
# такие примеры нужно разметить командой mark.
#   python tools/add_explanations.py next 200   показать следующие слова без объяснения
#   python tools/add_explanations.py mark "ru 47=пишу;48=вижу"   выделить слово вручную
#   python tools/add_explanations.py файл.txt   проверить и добавить порцию
# Строка файла: id|объяснение ru|объяснение uz|объяснение tr|пример en|пример ru|пример uz|пример tr
import json,os,re,sys,glob
from mark_word import mark
D="data/"
order=["ngsl","ngsl-supplemental","ndl","ngsl-spoken","tsl","nawl","bsl","fel"]
W={}
for f in order:
    L=json.load(open(D+f+".json",encoding="utf-8"))
    for w in sorted(L,key=lambda w:w["level"]): W.setdefault(str(w["id"]),w)
have={}
for f in glob.glob(D+"explain/*.json"): have.update(json.load(open(f,encoding="utf-8")))
if sys.argv[1]=="next":
    todo=[w for i,w in W.items() if i not in have]
    print("done",len(have),"left",len(todo))
    for w in todo[:int(sys.argv[2])]: print(w["id"],w["en"],"|",w["ru"],"|",w["uz"],"|",w["tr"])
    sys.exit()
if sys.argv[1]=="mark":  # mark "ru 47=пишу;48=вижу" ...: выделить слово вручную
    for a in sys.argv[2:]:
        l,r=a.split(" ",1)
        for q in r.split(";"):
            i,w=q.split("=");f=f"{D}explain/{int(i)//100}.json";d=json.load(open(f,encoding="utf-8"))
            t=d[i]["ex"][l].replace("*","");u=re.sub(r"(?<!\w)"+re.escape(w)+r"(?!\w)",lambda m:"*"+m[0]+"*",t,count=1)
            if u==t: print("NO",i,l,w,"|",t);continue
            d[i]["ex"][l]=u
            open(f,"w",encoding="utf-8").write("{\n"+",\n".join(f'"{k}": {json.dumps(d[k],ensure_ascii=False)}' for k in d)+"\n}\n")
    sys.exit()
new={};bad=0
for n,l in enumerate(open(sys.argv[1],encoding="utf-8"),1):
    p=[x.strip() for x in l.rstrip("\n").split("|")]
    if len(p)!=8 or not all(p) or p[0] not in W or p[0] in new or p[0] in have: print("BAD",n,l[:120]);bad=1;continue
    if re.search("[a-zA-Z]{3}",p[1]) or re.search("[а-яА-Я]",p[2]+p[3]+p[4]+p[6]+p[7]) or re.search("[og][`']",p[2]+p[6]): print("LANG",n,l[:160])
    for k,l in enumerate(("en","ru","uz","tr"),4):
        p[k],ok=mark(p[k],W[p[0]][l],l)
        if not ok: print("MARK",p[0],l,W[p[0]][l],"|",p[k])
    new[p[0]]={"ru":p[1],"uz":p[2],"tr":p[3],"ex":dict(zip(("en","ru","uz","tr"),p[4:]))}
if bad: sys.exit("ничего не записано")
have.update(new)
for n in {int(i)//100 for i in new}:
    d={i:x for i,x in have.items() if int(i)//100==n}
    open(f"{D}explain/{n}.json","w",encoding="utf-8").write("{\n"+",\n".join(f'"{i}": {json.dumps(d[i],ensure_ascii=False)}' for i in sorted(d,key=int))+"\n}\n")
print("added",len(new),"total",len(have),"of",len(W))
