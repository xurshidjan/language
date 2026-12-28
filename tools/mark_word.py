# Находит изучаемое слово (в любой форме) в примере и выделяет его звёздочками. Нужен для add_explanations.py
import re
IR="""be:am,is,are,was,were,been;have:has,had;go:went,gone,goes;do:did,does,done;say:said;get:got;make:made;know:knew,known;think:thought;take:took,taken;see:saw,seen;come:came;give:gave,given;find:found;tell:told;leave:left;feel:felt;become:became;keep:kept;hold:held;bring:brought;begin:began,begun;write:wrote,written;stand:stood;hear:heard;mean:meant;meet:met;run:ran;pay:paid;sit:sat;speak:spoke,spoken;lead:led;grow:grew,grown;lose:lost;fall:fell,fallen;send:sent;build:built;understand:understood;draw:drew,drawn;break:broke,broken;spend:spent;win:won;catch:caught;buy:bought;teach:taught;sell:sold;fight:fought;throw:threw;fly:flew;eat:ate;drink:drank;sing:sang;lie:lay;lay:laid;hang:hung;forget:forgot;shoot:shot;choose:chose;rise:rose;wear:wore;child:children;man:men;woman:women;foot:feet;person:people;die:dying,died;lie:lying;will:'ll;not:n't;feed:fed;ride:rode;steal:stole;drive:drove;strike:struck;seek:sought;sleep:slept;stick:stuck;swim:swam;wake:woke;freeze:froze;tooth:teeth;mouse:mice;sweep:swept;shake:shook;blow:blew;hide:hid;tear:tore;dig:dug;bite:bit;bend:bent;bind:bound;burn:burnt;swear:swore;sink:sank;wind:wound;lend:lent;knife:knives;wife:wives;life:lives;leaf:leaves;half:halves;good:better,best;bad:worse,worst;swing:swung;undertake:undertook;overcome:overcame;withdraw:withdrew,withdrawn;spin:spun;arise:arose,arisen;forgive:forgave,forgiven;weave:wove,woven;leap:leapt;stink:stank;spit:spat;cling:clung;creep:crept;flee:fled;grind:ground;kneel:knelt;shrink:shrank,shrunk;sting:stung;foresee:foresaw;mistake:mistook,mistaken;rewrite:rewrote;undergo:underwent,undergone;uphold:upheld;behold:beheld;analysis:analyses;hypothesis:hypotheses;goose:geese;thief:thieves;loaf:loaves;wolf:wolves"""
IR={k:v.split(",") for k,v in (x.split(":") for x in IR.split(";"))}
TOK=r"[^\W\d_]+(?:[’‘'\-][^\W\d_]+)*"
def stem(w,l):
    w=w.lower()
    suf={"en":["ing","ed","ies","es","s","y","e"],
     "ru":["иваться","ываться","аться","яться","иться","еться","оваться","иться","овать","евать","ывать","ивать","ать","ять","ить","еть","уть","ться","ти","ть","чь","ться","ый","ий","ой","ая","ое","ые","ие","ия","ость","о","а","я","е","и","ы","ь","й"],
     "uz":["lashmoq","lanmoq","lamoq","ilmoq","inmoq","moq"],"tr":["lanmak","lenmek","lamak","lemek","mak","mek"]}[l]
    for s in suf:
        if w.endswith(s) and len(w)-len(s)>=2:return w[:-len(s)]
    return w
def mark(text,word,l):
    if "*" in text:return text,True
    w=re.sub(r"\s*\(.*?\)","",word).strip().strip("-").replace("… ","")
    if l=="en" and w.startswith("to "):w=w[3:]
    m=re.search(r"(?<!\w)"+re.escape(w)+r"(?!\w)",text,re.I)
    if m:return text[:m.start()]+"*"+m[0]+"*"+text[m.end():],True
    if l=="en" and w.lower() in IR:
        for f in IR[w.lower()]:
            m=re.search(r"(?<!\w)"+re.escape(f)+r"(?!\w)",text,re.I)
            if m:return text[:m.start()]+"*"+m[0]+"*"+text[m.end():],True
    if word.startswith("-"):  # суффикс
        for m in re.finditer(TOK,text):
            if m[0].lower().endswith(w.lower()):return text[:m.start()]+"*"+m[0]+"*"+text[m.end():],True
        return text,False
    parts=w.split();out=[]
    heads=[p for p in parts if len(p)>1]
    toks=list(re.finditer(TOK,text))
    for p in heads:
        st=stem(p,l);best=None
        for t in toks:
            x=t[0].lower();k=0
            while k<min(len(x),len(st)) and x[k]==st[k]:k+=1
            need=len(st) if len(st)<=3 else max(3,len(st)-1)
            if l=="tr" and len(st)<=6: need=max(2,len(st)-1) if len(st)>2 else len(st)
            if k>=need and len(x)-k<=(9 if l in("uz","tr") else 5):
                sc=k*3-abs(len(x)-len(p))
                if best is None or sc>best[0]:best=(sc,t)
        if best:out.append(best[1])
    if len(out)<len(heads) and not(len(heads)>1 and out):return text,False
    a=min(t.start() for t in out);b=max(t.end() for t in out)
    if len(heads)>1 and b-a>len(w)+14:
        t=out[-1];a,b=t.start(),t.end()
    return text[:a]+"*"+text[a:b]+"*"+text[b:],True
