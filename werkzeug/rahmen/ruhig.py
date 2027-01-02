# v1736 (Inaya: "viele kleine Fledermaeuse sehen komisch aus", "keine dicken farbigen Rahmen bei Symbolen, die Symbole laufen um den Beitrag wie die Schleifen"): Girlande ohne Band, Symbole doppelt so gross wie frueher, an den Seiten mitgedreht. python3 werkzeug/rahmen/ruhig.py
import os,math
from PIL import Image,ImageDraw
H=os.path.dirname(os.path.abspath(__file__));Z=H+'/../../pwa/rahmen/';R,E=20,24;C=R+E;N=0;D=(12,10,16,255)
h=lambda s:tuple(int(s[i:i+2],16) for i in(1,3,5))+(255,)
def alt(k,b,weg=()):
    c=Image.open(f'{H}/teile/klein/b-{k}.gif').convert('RGBA').crop(b)
    for w in weg:c.paste((0,0,0,0),w)
    return c.crop(c.getbbox())
def karte(Z_,F):
    w=max(map(len,Z_));i=Image.new('RGBA',(w,len(Z_)))
    for y,z in enumerate(Z_):
        for x,c in enumerate(z):
            if c in F:i.putpixel((x,y),h(F[c]))
    return i
def rand(i):
    o=Image.new('RGBA',(i.width+2,i.height+2));p=i.load()
    for y in range(i.height):
        for x in range(i.width):
            if p[x,y][3]:
                for a,b in((0,1),(2,1),(1,0),(1,2)):o.putpixel((x+a,y+b),D)
    o.alpha_composite(i,(1,1));return o
gross=lambda i,f:i.resize((round(i.width*f),round(i.height*f)),0)
def fleder(F,heb=0,br=1,win=0,gr=1):
    # Fledermaus als Form (rechte Haelfte, gespiegelt), 8-fach gezeichnet und sauber auf Pixel gebracht
    Q=[(0,3.2),(1.2,3.4),(2.5,.6),(3.4,4.2),(3.6,6.2),(5.6,5.4),(7.6,3),(9.6,.8),(10.8,2.8),(14,3.6),(17,7.6),(14.4,7.4),(13,11),(10.6,8.8),(8.4,12.6),(5.8,9.8),(3.6,12.4),(1.8,12),(0,15.6)]
    W=HH=48;m=W/2;co,si=math.cos(math.radians(win)),math.sin(math.radians(win))
    def g(x,y):
        x,y=x*br*gr,(y-8-heb*(abs(x)/17)**1.4*5)*gr
        return m+x*co-y*si,m+x*si+y*co
    def bild(z):
        i=Image.new('L',(W*8,HH*8),0);d=ImageDraw.Draw(i);z(d);return i.resize((W,HH),Image.BOX)
    def form(d):
        for v in(1,-1):d.polygon([(a*8,b*8) for a,b in(g(v*q[0],q[1]) for q in Q)],fill=255)
    def adern(d):
        for v in(1,-1):
            for e in((13,10.6),(8.4,12.2)):d.line([(a*8,b*8) for a,b in(g(v*9.6,2),g(v*e[0],e[1]))],fill=255,width=8)
    a,b=bild(form).load(),bild(adern).load();o=Image.new('RGBA',(W,HH))
    for y in range(HH):
        for x in range(W):
            if a[x,y]>110:
                c='d' if b[x,y]>120 else 'l' if y and a[x,y-1]<=110 else 'm'
                o.putpixel((x,y),h(F[c]))
    for v in(-1.5,1.5):
        a_,b_=g(v,5.4);o.putpixel((int(a_),int(b_)),h(F['e']))
    return rand(o.crop(o.getbbox()))
KR=['.....wwg.....','.....wwg.....','....wwwwg....','.....wwg.....','ww...wwg...wg','wwwwwwwwwwwwg','wwwwwwwwwwwwg','gg...wwg...gg','.....wwg.....','.....wwg.....','.....wwg.....','.....wwg.....','.....wwg.....','.....wwg.....','....wwwwg....','.....wgg.....']
HZ=['..www...mmm..','.wwwmm.mmmmm.','wwmmmmmmmmmmd','wmmmmmmmmmmmd','wmmmmmmmmmmdd','.mmmmmmmmmmd.','..mmmmmmmdd..','...mmmmmdd...','....mmmdd....','.....mdd.....','......d......']
def setz(b,i,x,y):b.alpha_composite(i,(round(x-i.width/2),round(y-i.height/2)))
def punkt(a,b):return rand(karte(['.aa.','aaab','aabb','.bb.'],dict(a=a,b=b)))
def kranz(L,ecken,pu=None,p=30):
    # L = Symbole eines Seitenstuecks, je ein Tupel (oben, rechts, unten, links); ecken = (ol, or, ur, ul); pu = kleine Perle dazwischen
    global N,C
    C=R+p//2 # Eckstueck = halber Abstand, so ist die Luecke neben der Ecke gleich gross (--pe in PFR_E, index.html)
    T=p*len(L);N=2*C+T;b=Image.new('RGBA',(N,N));O=N-R
    if pu:
        for i in range(len(L)+1):
            q=C+i*p
            for x,y in((q,R),(q,O),(R,q),(O,q)):setz(b,pu,x,y)
    for i,l in enumerate(L):
        q=C+i*p+p//2
        for m,(x,y) in zip(l,((q,R),(O,q),(q,O),(R,q))):setz(b,m,x,y)
    for m,(x,y) in zip(ecken,((R,R),(O,R),(O,O),(R,O))):setz(b,m,x,y)
    return b
vier=lambda m:(m,)*4
dreh=lambda m,unten=0:(m,m.transpose(Image.ROTATE_270),m.transpose(Image.ROTATE_180) if unten else m,m.transpose(Image.ROTATE_90))
def lzw(px,n):
    # GIF-Kompression
    clr,o,acc,nb=1<<n,bytearray(),0,0;T={(i,):i for i in range(clr)};sz=n+1;nx=clr+2;w=()
    def aus(c):
        nonlocal acc,nb
        acc|=c<<nb;nb+=sz
        while nb>7:o.append(acc&255);acc>>=8;nb-=8
    aus(clr)
    for v in px:
        if w+(v,) in T:w+=(v,);continue
        aus(T[w])
        if nx<4096:
            T[w+(v,)]=nx
            if nx==1<<sz and sz<12:sz+=1
            nx+=1
        else:aus(clr);T={(i,):i for i in range(clr)};sz=n+1;nx=clr+2
        w=(v,)
    aus(T[w]);aus(clr+1)
    if nb:o.append(acc&255)
    return bytes([n])+b''.join(bytes([len(o[a:a+255])])+bytes(o[a:a+255]) for a in range(0,len(o),255))+b'\0'
def schreibe(pfad,pal,P,ms):
    # eine gemeinsame Farbtabelle fuer alle Bilder: pixFarbe in index.html faerbt nur diese um
    n=2
    while (1<<n)*3<len(pal):n+=1
    w16=lambda v:v.to_bytes(2,'little');b=b'GIF89a'+w16(N)+w16(N)+bytes([0xf0|n-1,0,0])+bytes(pal+[0]*(3*(1<<n)-len(pal)))
    if len(P)>1:b+=b'\x21\xff\x0bNETSCAPE2.0\x03\x01\0\0\0'
    for q in P:b+=b'\x21\xf9\x04'+bytes([0x09])+w16(ms//10)+b'\0\0,'+w16(0)*2+w16(N)*2+b'\0'+lzw(list(q.tobytes()),n)
    open(pfad,'wb').write(b+b';')
def sichern(k,F,ms=0):
    def eins(n,B):
        fa=[];P=[]
        for b in B:
            q=Image.new('P',b.size,0);o=q.load();s=b.load()
            for y in range(N):
                for x in range(N):
                    c=s[x,y]
                    if c[3]>127:
                        if c[:3] not in fa:fa.append(c[:3])
                        o[x,y]=fa.index(c[:3])+1
            P.append(q)
        pal=[1,2,3]+[v for c in fa for v in c]
        for q in P:q.putpalette(pal+[0]*(768-len(pal)))
        schreibe(Z+n,pal,P,ms)
    eins(f'b-{k}.gif',F)
    if len(F)>1:eins(f'b-{k}-s.gif',F[:1])
LI=dict(h='#b892ff',l='#c9a8ff',m='#8d5be0',d='#5c33a8',e='#ff6fb0')
DU=dict(h='#5d3a9c',l='#6d48b4',m='#35205f',d='#22143f',e='#ff5c9c')
HE=dict(h='#efe4ff',l='#f4ecff',m='#c7a6ff',d='#8a63d1',e='#d6246e')
if __name__=='__main__':
    w=lambda F,a,**k:fleder(F,win=a,**k)
    l=(w(LI,0),w(LI,90),w(LI,0),w(LI,-90));e=(w(LI,-45),w(LI,45),w(LI,-45),w(LI,45));sichern('fleder',[kranz([l],e,punkt('#e4d2ff','#a47bf0'),46)])
    F=[]
    for j in(0,1):
        k=(lambda a:dict(heb=.9 if a^j else -.7,br=.92 if a^j else 1));g=lambda x,a,gr:w(HE,x,gr=gr,**k(a))
        F.append(kranz([(g(-10,0,.95),g(82,1,.95),g(8,1,.95),g(-98,0,.95)),(g(12,1,.62),g(100,0,.62),g(-12,0,.62),g(-80,1,.62))],(g(-40,0,1),g(40,1,1),g(-45,0,1),g(45,1,1)),p=36))
    sichern('schwarm',F,360)
    k=alt('kirschen',(0,27,24,46),[(8,17,12,19)]);sichern('kirschen',[kranz([vier(k)],vier(k),punkt('#56c26a','#2c7a3c'),28)])
    g=alt('engel',(0,29,29,45),[(11,0,17,5),(12,15,17,16)]);q=rand(karte(HZ,dict(w='#ffd3ec',m='#ff4fa0',d='#b81f68')));sichern('engel',[kranz([dreh(g)],vier(q),punkt('#ffffff','#c9c4dc'),34)])
    s=alt('schleife',(26,3,48,23),[(21,7,22,13)]);a=Image.open(f'{H}/teile/klein/b-schleife.gif').convert('RGBA').crop((0,0,24,24))
    sichern('schleife',[kranz([dreh(s,1)],(a,a.transpose(Image.ROTATE_270),a.transpose(Image.ROTATE_180),a.transpose(Image.ROTATE_90)),punkt('#ffffff','#ffc4e2'),36)])
    t=alt('schaedel',(26,0,44,21),[(0,9,1,11),(16,0,18,21)]);sichern('schaedel',[kranz([vier(t)],vier(t),punkt('#f2ead2','#b9ad8c'),28)])
    c=rand(karte(KR,dict(w='#ffffff',g='#a9a5b8')));c2=rand(karte(KR,dict(w='#dcd8e8',g='#8b879c')));sichern('kreuze',[kranz([vier(x)],vier(y),punkt('#dcd8e8','#8b879c'),26) for x,y in((c,c2),(c2,c))],550)
    q=rand(karte(HZ,dict(w='#ffd3ec',m='#ff4fb4',d='#b81f78')));q2=rand(karte(HZ,dict(w='#ffffff',m='#ffa6da',d='#e058a8')));sichern('herzen',[kranz([vier(x),vier(y)],vier(y),p=24) for x,y in((q,q2),(q2,q))],450)
