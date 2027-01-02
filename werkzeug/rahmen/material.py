# Die 21 Beitrags- und Kastenrahmen (v1737, Inaya: nur echtes Material, Stoff, Leder, Metall, dicht und durchgehend, saubere Ecken; keine losen Symbole).
# Sie hat jeden einzeln abgehakt. Technik (Relief, Licht, Farbstufen) siehe guss.py.
# python3 werkzeug/rahmen/material.py [name ...]  schreibt pwa/rahmen/b-m_<name>.gif (bewegte dazu -s.gif) und meldet die Eckstuecke fuer PFR_E in index.html; danach RPIX_V hochzaehlen
# Neuer Rahmen: Funktion r_<name> mit @m, gibt (Bilder, C, ms) zurueck; C = Eckstueck + R. Namen in PFR, Auswahl in PFR_P/PFR_A, Einfaerbbares in FARB eintragen.
import sys,os,json,random
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H)
from guss import *
Z=H+'/../../pwa/rahmen/';M={}
ANI={'nieten','schloss','oesen','choker','leo','kugel','kandi','zaun','feuer'}
def m(f):M[f.__name__[2:]]=f;return f
LE=['#0e0c13','#16131c','#201c28','#2c2736','#3d374a','#575066']
@m
def r_nieten():
    T,C=16,32;N=2*C+T;s,q=ring(N,8,8);b=relief(q,LE,3.5)
    def niete(w,hh,t):
        # Pyramide: vier Flaechen, Licht oben links, kleine flache Spitze
        o=leer(w);p=(w-1)/2
        for y in range(w):
            for x in range(w):
                a,c=x-p,y-p
                if abs(a)+abs(c)>2*p-.5:continue
                r=max(abs(a),abs(c));f=(5 if c<0 else 1) if abs(c)>=abs(a) else (4 if a<0 else 2)
                if abs(abs(a)-abs(c))<.6:f=min(6,f+1) if a+c<0 else max(0,f-1)
                if r<1.2:f=6
                if r>p-.6:f=max(0,f-2) if f<4 else f-1
                o.putpixel((x,y),h(SI[f]))
        return rand(o)
    n=niete(12,12,0);k=niete(15,15,0);F=[]
    for j in range(8):
        c=b.copy();reihe(c,N,C,T,[(0,vier(n))],12);ecken(c,N,vier(k))
        if j in(1,2,3):
            for x,y in((R,R),(N-R,N-R)) if j!=2 else ((R,R),(N-R,N-R)):setz(c,funkel((0,2,4,2)[j]),x-2,y-3)
        F.append(c)
    return F,C,120
CK=['#22242f','#3f4354','#6a7086','#9aa0b6','#cdd2e2','#f4f6ff','#ffffff']
@m
def r_schloss():
    # Kette mit Herzschloss: ganz aus Metall, Buegel deutlich zu sehen, das Schloss sitzt auf der Ecke
    T,C=22,46;N=2*C+T;b=leer(N);X,Y=netz(24,24)
    def glied(w):
        c,s=(1,0) if w==0 else (0,1);a,q=X*c+Y*s,Y*c-X*s;r=np.hypot(np.maximum(np.abs(a)-3.4,0),q);return relief((r<6.2)&(r>2.9),CK,1.7,.6)
    def steg(w):
        c,s=(1,0) if w==0 else (0,1);a,q=X*c+Y*s,Y*c-X*s;return relief(np.hypot(np.maximum(np.abs(a)-4.6,0),q)<2.1,CK,2.1,.6)
    g=(glied(0),glied(1))*2;t=(steg(0),steg(1))*2;reihe(b,N,C,T,[(11,g)],4);reihe(b,N,C,T,[(0,t)],4);r=spr(lambda X,Y:(np.hypot(X,Y)<8)&(np.hypot(X,Y)>3.6),19,19,CK,2.2,.6)
    def schloss(j):
        o=leer(25,33);a=netz(23,31);y=a[1]+6.6;q=np.hypot(a[0],np.minimum(y,0));setz(o,relief((np.abs(q-5.3)<1.6)&(y<9),CK,1.6,.4),12.5,16.5)
        setz(o,relief(poly(23,31,[(x*1.08,y_*.96+6.2) for x,y_ in herzform(9.8)]),CK,4.4,1.1),12.5,16.5);z=ImageDraw.Draw(o);z.rectangle((11,20,13,22),fill=D);z.line((12,23,12,25),fill=D)
        if j:setz(o,funkel(j),7,19)
        return o
    F=[]
    for j in(0,0,0,0,0,1,3,1):
        c=b.copy();ecken(c,N,(r,r,None,r));l=schloss(j);setz(c,l,N-R-1,N-R-4);F.append(c)
    return F,C,130
mal=lambda o,N:o.crop((1,1,N+1,N+1))
def rohr(N,hb,rad,F,v=0,chrom=0):return mal(relief(ring(N,hb,rad,v)[1],F,hb,.5,chrom),N)
SI=['#2e3040','#4b4f63','#767c92','#a8aec2','#d8dcea','#f6f8ff','#ffffff']
LK=['#09080d','#121019','#1c1924','#2a2533','#433c50','#7d7590','#d5d0e2']
@m
def r_oesen():
    # Lackguertel mit zwei Reihen Oesen
    T,C=12,31;N=2*C+T;b=rohr(N,8,6,LK[:6]);l,q,w=lage(N,C);a=netz(9,9);r=np.hypot(*a);oe=relief((r<3.5)&(r>1.55),SI,1.1,.4);oe.putpixel((oe.width//2,oe.height//2),D)
    for v in(-3.7,3.7):reihe(b,N,C,T,[(0,vier(oe))],12,v)
    a=netz(19,19);r=np.hypot(*a);g=relief((r<8)&(r>3.6),SI,2.2,.6);z=ImageDraw.Draw(g);c=g.width//2;z.ellipse((c-2,c-2,c+2,c+2),fill=D);ecken(b,N,vier(g));return [b],C,0
def naehte(b,N,C,c1,v=6.3,t=5,an=3):
    l,q,w=lage(N,C)
    for s in(-1,1):
        a=np.array(relief(ring(N,.55,6,v*s)[1],[c1],1,kontur=0,gr=.45));a[(l%t)>=an]=0;b.alpha_composite(Image.fromarray(a,'RGBA'))
PI=['#6e1346','#a32468','#d63d92','#f76ab4','#ff9fd0','#ffcfe8','#ffffff']
@m
def r_choker():
    # Choker: Samtband mit O-Ringen, in den Ecken Ringe mit Herzanhaenger
    T,C=34,35;N=2*C+T;b=rohr(N,6.4,5,['#0b080f','#150f1c','#20172a','#2e2240','#423058']);naehte(b,N,C,'#8a6fb0',4.6,4,2);a=netz(23,23);r=np.hypot(*a);ri=relief((r<8.4)&(r>5),SI,1.7,.6);ba=relief(poly(23,23,[(-2.6,-3),(2.6,-3),(2.6,3),(-2.6,3)]),SI[1:],1.5,.5)
    def teil(w):
        o=leer(27);loch=Image.new('RGBA',(27,27));setz(o,ri,13.5,13.5);q=relief(poly(23,23,dreh([(-9.4,-2.6),(-5,-2.6),(-5,2.6),(-9.4,2.6)],w),dreh([(9.4,-2.6),(5,-2.6),(5,2.6),(9.4,2.6)],w)),['#2e3040','#767c92','#d8dcea','#ffffff'],1.6,.5);setz(o,q,13.5,13.5);return o
    lo=spr(lambda X,Y:np.hypot(X,Y)<5,13,13,['#0c0a10'],1,kontur=0)
    O=N-R
    for k in range(-2,4):
        p=C+17+k*T
        if R+17<=p<=O-17:
            for x,y in((p,R),(O,p),(p,O),(R,p)):
                d=ImageDraw.Draw(b);d.ellipse((x-6,y-6,x+5,y+5),fill=(0,0,0,0))
    reihe(b,N,C,T,[(17,[teil(w*math.pi/2) for w in range(4)])],17)
    hz=relief(poly(27,27,herzform(10.4)),SI,5,1);hi=relief(poly(27,27,herzform(6)),PI,3.4,.9);hz.alpha_composite(hi,(0,0));ecken(b,N,vier(hz),1);return [b],C,0
def schleife_(F,g=1,w=0):
    q=lambda P:dreh([(x*g,y*g) for x,y in P],w)
    def bogen(s):return [(0,-1.6),(s*4,-5.4),(s*9,-7.4),(s*11.6,-5.4),(s*11.2,0),(s*11.6,4.6),(s*9,6.2),(s*4,3.6),(0,1.6)]
    o=leer(31);p=lambda P,r=3:relief(poly(29,29,q(P)),F,r,1.)
    for s in(-1,1):o.alpha_composite(p([(0,0),(s*2.5,1),(s*8.2,10.6),(s*5.2,10),(s*3.6,12.2)],2))
    for s in(-1,1):o.alpha_composite(p(bogen(s)))
    for s in(-1,1):
        f=relief(poly(29,29,q([(s*2,-.8),(s*7.6,-3),(s*7.8,-1.6),(s*2.2,.4)])),F[:2],1,kontur=0);o.alpha_composite(f,(1,1))
    o.alpha_composite(p([(-2.7,-3.2),(2.7,-3.2),(3,0),(2.7,3.2),(-2.7,3.2),(-3,0)],2.6));return o
def schleife(F,g=1):
    return schleife_(F,g)
SW=['#0e0c13','#1b1722','#2c2636','#453d54','#6e6480','#b0a6c0']
@m
def r_leo():
    # Leofell: weicher Pluesch mit Flecken, der Rand ist flauschig
    T,C=40,33;N=2*C+T;l,q,w=lage(N,C);random.seed(3);P=np.array([[random.random() for _ in range(T)] for _ in range(2)]);li=l.astype(int)%T
    au=-8.4-1.8*np.where(li%3==0,1,np.where(li%3==1,.3,0))-P[0][li]*.8;inn=7.4+1.5*np.where((li+1)%3==0,1,.2);M_=(q>au)&(q<inn);t=(q+9)/17
    v=.92-.55*t+.07*np.sin(l*math.pi/2+q*1.3);F=[['#7a1f58','#a8387c','#d25a9e','#ee82bc','#ffaad4','#ffd0e8'],['#120c14','#1c131f','#2a1c2e','#3a2840','#4e3854','#6a4f70'],['#5e1242','#842460','#a83a7c','#c85698','#df74b0','#f09cc8']]
    fl=np.zeros((N,N),int);K=[(5,-2.6,4.5),(18,2.2,4.7),(29,-3,4.4),(7.5,5.6,2.3),(17.5,-6,2.1),(29.5,5.4,2.4),(38,3.6,3)]
    for a,c,g in K:
        for k in(-1,0,1,2,-2):
            dx,dy=l-(a+k*T),q-c;r=np.hypot(dx*.86,dy);an=np.arctan2(dy,dx);g2=g*(1+.14*np.sin(3*an+a));fl=np.where((r<g2)&(r>g2*.52)&(np.sin(an*2+a*2)>-.8),1,np.where(r<=g2*.52,2,fl))
    A=np.array([[h(x) for x in Q] for Q in F],np.uint8);o=A[fl,np.clip((v*6).astype(int),0,5)];o[~M_]=0;b=mal(rand(Image.fromarray(o,'RGBA')),N);ecken(b,N,vier(schleife(SW,1.02)));return [b],C,0
@m
def r_kugel():
    # Kugelkette mit Hundemarke
    T,C=12,46;N=2*C+T;b=rohr(N,.9,9,CK[1:5]);k=kugel(4.1,CK);reihe(b,N,C,T,[(0,vier(k))],6);E=kugel(5,CK);ecken(b,N,(E,E,E,None));a=netz(19,33);ma=(np.hypot(a[0],np.maximum(np.abs(a[1])-6.5,0))<6.9)&~(np.hypot(a[0],a[1]+10)<1.7);o=relief(ma,CK[1:],2,.6);o.alpha_composite(relief((np.hypot(a[0],np.maximum(np.abs(a[1])-6.5,0))<5.1)&(np.hypot(a[0],np.maximum(np.abs(a[1])-6.5,0))>4.3)&(a[1]>-7),['#6a7086'],1,kontur=0),(1,1));hz=relief(poly(19,33,[(x,y+2) for x,y in herzform(3.4)]),['#22242f','#3f4354'],1,kontur=0);o.alpha_composite(hz,(1,1));setz(b,o,R+0,N-R-6);F=[]
    for j in(0,0,0,0,1,3,1,0):
        c=b.copy()
        if j:setz(c,funkel(j),R-3,N-R-12)
        F.append(c)
    return F,C,130
LI=['#2a1550','#452480','#6a3cb8','#8f5fe0','#b892f7','#dcc6ff','#ffffff']
@m
def r_kandi():
    # Kandi: bunte Kunststoffperlen auf Gummiband
    T,C=40,33;N=2*C+T;b=rohr(N,.9,6,['#2c2736','#575066']);Q=[PI,['#0a5566','#138aa0','#22b8cc','#54e0ec','#a2f6fa','#e0ffff','#ffffff'],['#4b6a00','#74a000','#a3d810','#c8f54a','#e4ff9a','#f7ffd6','#ffffff'],LI,['#8a4a00','#c87400','#ffa31a','#ffc457','#ffe0a0','#fff3d6','#ffffff']]
    def perle(F,w):
        X,Y=netz(17,17);c,s=(1,0) if w%2==0 else (0,1);a,q=X*c+Y*s,Y*c-X*s;o=relief((np.hypot(np.maximum(np.abs(a)-1.3,0)*1.15,np.maximum(np.abs(q)-3,0))<3.3),F,3,.8);return o
    reihe(b,N,C,T,[(i*8,[perle(f,w) for w in range(4)]) for i,f in enumerate(Q)],11);ecken(b,N,vier(relief(poly(25,25,[(g*math.cos(math.radians(-90+i*36)),g*math.sin(math.radians(-90+i*36))) for i in range(10) for g in [10.6 if i%2==0 else 5.6]]),['#8a4a00','#d19a00','#ffd21f','#ffe86a','#fff3ae','#ffffff'],3.4,1.1)));F=[b];return F,C,0
EI=['#101018','#1d1d2a','#2e2f42','#474a62','#6c708c','#a4a9c4','#e0e4f4']
def spirale(X,Y,x0,y0,r,w0,dr,um=1.35,n=40,d=1.2):
    M_=np.zeros(X.shape,bool);p=None
    for i in range(n+1):
        t=i/n;a=w0+dr*t*um*2*math.pi;q=r*(1-.78*t);c=(x0+math.cos(a)*q,y0+math.sin(a)*q)
        if p:M_|=stab(X,Y,p,c,d*(1-.25*t))
        p=c
    return M_|((X-p[0])**2+(Y-p[1])**2<(d*1.35)**2)
@m
def r_zaun():
    # Friedhofstor: schwarzes Schmiedeeisen mit Voluten, Lanzenspitzen und Pfosten mit Kugel
    T,C=36,37;N=2*C+T;X,Y=netz(N,N);O=N/2-R;M_=ring(N,1.35,3,7)[1]|ring(N,1,3,-5.5)[1]
    for k in range(4):
        c,s=math.cos(k*math.pi/2),math.sin(k*math.pi/2);U,V=X*c+Y*s,Y*c-X*s
        for i in(-1,0,1):
            for sp in(1,-1):M_|=(spirale(U,V,i*T+sp*9,-O+1,5,math.pi/2 if sp>0 else math.pi/2,-sp,d=1.1))&(np.abs(U)<O-7)
            if abs(i*T+T/2)<O-8:M_|=stab(U,V,(i*T+T/2,-O+7),(i*T+T/2,-O-6),1.1)
            if abs(i*T)<O-8:M_|=stab(U,V,(i*T,-O+7),(i*T,-O-6),1.1)
    e=mal(relief(M_,EI,1.4,.4),N);L=relief(poly(11,15,[(0,-7),(2.9,-1.6),(1.1,1),(1.6,5),(-1.6,5),(-1.1,1),(-2.9,-1.6)]),EI[1:],2,.5);reihe(e,N,C,T,[(0,[L.rotate(-90*k) for k in range(4)]),(18,[L.rotate(-90*k) for k in range(4)])],12,-6);F=[]
    pf=relief(poly(25,25,[(-8,-6),(-6,-8),(6,-8),(8,-6),(8,6),(6,8),(-6,8),(-8,6)]),EI[1:],2.4,.7);setz(pf,kugel(5.6,EI[1:]),pf.width/2,pf.height/2);ecken(e,N,vier(pf),0);F.append(e)
    return F,C,130
PE=['#6f5a72','#a58aa6','#cfb8cf','#eadbe8','#fbf3f9','#ffffff','#ffffff']
@m
def r_spitze():
    # Schwarze Schleifen auf weisser Spitze: Boegen mit Loechern, innen ein Samtband mit Perlen
    T,C=18,33;N=2*C+T;X,Y=netz(N,N);O=N/2-R;q=np.zeros(X.shape,bool);lo=q.copy()
    for w in range(4):
        for k in range(-3,4):
            x,y=dreh([(k*T,-O-.5)],w*math.pi/2)[0]
            if abs(k*T)>O:continue
            d=np.hypot(X-x,Y-y);q|=d<8.9
            for a in(-62,-31,0,31,62):
                u,v=dreh([(k*T+6.2*math.sin(math.radians(a)),-O-.5-6.2*math.cos(math.radians(a)))],w*math.pi/2)[0];lo|=np.hypot(X-u,Y-v)<1.05
            u,v=dreh([(k*T,-O-1.6)],w*math.pi/2)[0];lo|=np.hypot(X-u,Y-v)<2.1
    s,rg=ring(N,4,4,4);b=relief((q&~lo)|rg,['#7d7690','#b3adc4','#dcd8e6','#f4f2f8','#ffffff'],1.3,.5).crop((1,1,N+1,N+1))
    s2,sb=ring(N,2.9,4,5.6);b.alpha_composite(relief(sb,['#0e0c13','#1b1722','#2c2636','#4b4359','#7a708c'],2.9).crop((1,1,N+1,N+1)));p=spr(lambda X,Y:X*X+Y*Y<2**2,6,6,PE,2);reihe(b,N,C,T,[(0,vier(p)),(9,vier(p))],14,5.6)
    ecken(b,N,vier(schleife_(['#0e0c13','#1b1722','#2c2636','#453d54','#6e6480','#b0a6c0'])),1);return [b],C,0
ST=['#2e3040','#4b4f63','#767c92','#a8aec2','#d8dcea','#f6f8ff','#ffffff']
def kegel(X,Y,a,sp,b0):
    # Kegel von a zur Spitze sp: gibt Maske und Querlage -1..1
    dx,dy=sp[0]-a[0],sp[1]-a[1];L=math.hypot(dx,dy);t=((X-a[0])*dx+(Y-a[1])*dy)/L/L;q=((X-a[0])*-dy+(Y-a[1])*dx)/L;w=b0*(1-t)
    return (t>=0)&(t<=1)&(np.abs(q)<w),q/np.maximum(w,1e-6),(-dy/L,dx/L)
def dorn(w,a,sp,b0,F=CH,chrom=1):
    X,Y=netz(w,w);m_,q,n=kegel(X,Y,a,sp,b0);nx,ny=q*n[0],q*n[1];v=(.62*ny+.5*nx+1)/2 if chrom else (-.6*nx-.7*ny+np.sqrt(np.maximum(0,1-q*q))*.45+.3)/1.3
    B=lambda a_:a_.reshape(w,SS,w,SS).sum((1,3));c=B(m_*1.);v=np.where(c>0,B(v*m_)/np.maximum(c,1),0);P=np.array([h(f) for f in F],np.uint8);o=P[np.clip((np.clip(v,0,.999)*len(F)).astype(int),0,len(F)-1)];o[c/(SS*SS)<=.42]=0;return rand(Image.fromarray(o,'RGBA'))
@m
def r_draht():
    T,C=28,34;N=2*C+T;X,Y=netz(N,N);P=[];O=N/2-R
    b=leer(N)
    def litze(ph,F):
        # zwei verdrillte Litzen, an der Ecke rund gefuehrt
        s,_=ring(N,1,9);ax,ay=np.abs(X),np.abs(Y);l=np.where(ay>ax,X,Y)+T/2;q=s-2*np.sin(2*math.pi*l/(T/2)+ph);return relief(np.abs(q)<1.75,F,1.75,.6)
    a,c=litze(0,ST),litze(math.pi,ST[:-1]);b.alpha_composite(c,(-1+1,0)) if c.size==b.size else b.alpha_composite(c.crop((1,1,N+1,N+1)));b.alpha_composite(a.crop((1,1,N+1,N+1)))
    def knoten(w):
        o=leer(33)
        for (p,q) in(((-2,-1),(-6,-11)),((2,-1),(7,-10)),((-2,1),(-7,10)),((2,1),(6,11))):
            p,q=dreh([p,q],w);o.alpha_composite(dorn(31,p,q,2.3,ST,0))
        for x in(-2.6,0,2.6):
            p,q=dreh([(x-.5,-3.6),(x+.5,3.6)],w);setz(o,spr(lambda X,Y:stab(X,Y,p,q,1.5),11,11,ST,1.5),16.5,16.5)
        return o
    k=(knoten(0),knoten(math.pi/2))*2;reihe(b,N,C,T,[(14,k)],14);e=[knoten(w) for w in(-math.pi/4,math.pi/4)];ecken(b,N,(e[0],e[1],e[0],e[1]),2);return [b],C,0
ROT=['#4a0714','#7a0f22','#b01a34','#dc3350','#f76a80','#ffb3bd','#ffffff']
@m
def r_zipper():
    # Reissverschluss mit richtigem Schieber: Koerper, Steg und Griff, alles Metall
    T,C=8,46;N=2*C+T;b=tuch(N,C,8,4,0,[LE,ROT[:6]],lambda l,q,w:(np.abs(np.abs(q)-6)<.6)&(l%4<2.6),2.6)
    def zahn(w,s):
        P=[(-1.5,-4.4),(1.5,-4.4),(1.5,.2),(2.5,1.2),(1.2,2.8),(-1.2,2.8),(-2.5,1.2),(-1.5,.2)];return relief(poly(13,13,dreh([(x,y*s) for x,y in P],w)),SI,1.5,.45)
    for o,s in((0,1),(4,-1)):reihe(b,N,C,T,[(o,[zahn(w*math.pi/2,s) for w in range(4)])],11)
    a=netz(21,21);k=relief((np.maximum(np.abs(a[0]),np.abs(a[1]))<7.6)&(np.abs(a[0])+np.abs(a[1])<12.6),CK,2.2,.7);ecken(b,N,(k,None,k,k))
    a=netz(21,45);o=leer(23,47)
    ko=relief(poly(21,45,[(-5,-20),(5,-20),(8.4,-16),(8.4,-11),(5.4,-3),(-5.4,-3),(-8.4,-11),(-8.4,-16)]),['#1b1d27','#2e3140','#474c60','#6a7086','#9aa0b6','#cdd2e2'],3,.8);o.alpha_composite(ko)
    gr=(np.hypot(np.maximum(np.abs(a[0])-1.4,0),np.maximum(np.abs(a[1]-4)-9,0))<3.4)&~(np.hypot(a[0],a[1]-11.6)<1.9)&~((np.abs(a[0])<1.5)&(a[1]>-5.4)&(a[1]<-2.6));o.alpha_composite(relief(gr,CK,1.9,.5))
    st=relief((np.abs(a[0])<1.7)&(a[1]>-16)&(a[1]<-3.4),CK,1.7,.4);o.alpha_composite(st);setz(b,o,N-R,R+12);return [b],C,0
def fell(N,C,T,farben,mu):
    l,q,w=lage(N,C);random.seed(3);P=np.array([random.random() for _ in range(T)]);li=l.astype(int)%T;au=-8.4-1.8*np.where(li%3==0,1,np.where(li%3==1,.3,0))-P[li]*.8;inn=7.4+1.5*np.where((li+1)%3==0,1,.2);M_=(q>au)&(q<inn);v=.92-.55*(q+9)/17+.07*np.sin(l*math.pi/2+q*1.3);A=np.array([[h(x) for x in Q] for Q in farben],np.uint8);o=A[mu(l,q,w).astype(int),np.clip((v*6).astype(int),0,5)];o[~M_]=0;return mal(rand(Image.fromarray(o,'RGBA')),N)
HE_=['#8f88a4','#b6b0c6','#d6d2e0','#eceaf2','#ffffff','#ffffff']
DU_=['#0e0c13','#16131c','#211d29','#2f2939','#43394f','#5c506c']
@m
def r_zebra():
    T,C=32,33;N=2*C+T
    def mu(l,q,w):
        k=np.floor((l+q*.5)/10.67)%3;a=(l+q*.5+1.2*np.sin(q*.55+k*2))%10.667;br=1.7+(.24*(q+8) if 0 else 0)+np.where(k==1,.19*(8-q),.19*(q+8))*.8;return (np.abs(a-5.3)<br)*1
    b=fell(N,C,T,[HE_,DU_],mu);ecken(b,N,vier(schleife(SW,1.02)));return [b],C,0
@m
def r_schnalle():
    # Schnallenguertel: Leder mit Loechern, in jeder Ecke eine Schnalle
    T,C=14,42;N=2*C+T;b=rohr(N,7.6,5,LE);naehte(b,N,C,'#77708a',6,5,3);a=netz(9,9);r=np.hypot(*a);oe=relief((r<3.2)&(r>1.5),CK,1,.4);oe.putpixel((oe.width//2,oe.height//2),D);reihe(b,N,C,T,[(0,vier(oe))],26)
    def schnalle(w):
        X,Y=netz(35,35);c,s=math.cos(w),math.sin(w);X,Y=X*c+Y*s,Y*c-X*s;q=np.maximum(np.abs(X),np.abs(Y));o=relief((q<9.4)&(np.abs(X)+np.abs(Y)<16.4)&(q>5.2),CK,2.1,.6);o.alpha_composite(relief(stab(X,Y,(-7,0),(8.6,0),1.5,1.2),CK,1.5,.4));return o
    for k,(x,y) in enumerate(((R,R),(N-R,R),(N-R,N-R),(R,N-R))):
        setz(b,relief(poly(19,19,[(-8,-8),(8,-8),(8,8),(-8,8)]),LE,2,.6),x,y);setz(b,schnalle(k*math.pi/2),x,y)
    return [b],C,0
@m
def r_schach():
    # Schachbrett-Guertel mit Nieten in den Ecken
    T,C=16,32;N=2*C+T;y,x=np.mgrid[0:N,0:N];b=tuch(N,C,8,2,0,[['#0e0c13','#141119','#1c1823','#26202f','#3a3247','#5d536f'],['#a9a3b8','#cfcbda','#ebe8f1','#ffffff','#ffffff','#ffffff']],lambda l,q,w:((x//8+y//8)%2),3)
    def py(w):
        o=leer(w);p=(w-1)/2
        for y_ in range(w):
            for x_ in range(w):
                a,c=x_-p,y_-p;f=(5 if c<0 else 1) if abs(c)>=abs(a) else (4 if a<0 else 2)
                if max(abs(a),abs(c))<1.2:f=6
                o.putpixel((x_,y_),h(SI[f]))
        return rand(o)
    ecken(b,N,vier(py(15)));return [b],C,0
@m
def r_jeans():
    # Jeans mit doppelter Steppnaht und Kupfernieten
    T,C=24,32;N=2*C+T;l,q,w=lage(N,C);y,x=np.mgrid[0:N,0:N];b=tuch(N,C,8,3,0,[['#131d3a','#1c2b54','#274074','#345593','#4a71b4','#7397d0'],['#1c2b54','#274074','#345593','#4568a8','#6a8fc9','#93b4e2']],lambda l,q,w:((x+y)%4<2)*1,2.8)
    for v in(-5.4,-2.6,5.6):
        a=np.array(relief(ring(N,.62,6,v)[1],['#e8943a'],1,kontur=0,gr=.45));a[(l%5)>=3.2]=0;sch=np.zeros_like(a);sch[1:][a[:-1][...,3]>0]=h('#131d3a');sch[a[...,3]>0]=0;b.alpha_composite(Image.fromarray(sch,'RGBA'));b.alpha_composite(Image.fromarray(a,'RGBA'))
    KU=['#4a2412','#7a3f1e','#a9602f','#d28a4e','#f0b981','#ffe2bf','#ffffff'];n=kugel(2.9,KU);reihe(b,N,C,T,[(12,vier(n))],15,1.6);k=kugel(6.4,KU);i=relief(np.hypot(*netz(15,15))<3.2,KU[:5],2,.5,licht=(.5,.68,.54));setz(k,i,k.width/2,k.height/2);ecken(b,N,vier(k));return [b],C,0
def stern2(g,A,B,n=5,inn=.42,w0=-90):
    # zweifarbiger Stern: jede Zacke hat eine helle und eine dunkle Haelfte
    w=int(2*g+3)|1;o=leer(w);p=[(g*(1 if i%2==0 else inn)*math.cos(math.radians(w0+i*180/n)),g*(1 if i%2==0 else inn)*math.sin(math.radians(w0+i*180/n))) for i in range(2*n)];cov=np.zeros((w,w));idx=np.zeros((w,w),int)-1
    for i in range(2*n):
        q=poly(w,w,[(0,0),p[i],p[(i+1)%(2*n)]]).reshape(w,SS,w,SS).sum((1,3));g_=q>cov;idx[g_]=i;cov=np.maximum(cov,q)
    al=poly(w,w,p).reshape(w,SS,w,SS).mean((1,3))>.45
    for y in range(w):
        for x in range(w):
            if al[y,x]:o.putpixel((x,y),h((A if idx[y,x]%2 else B)[0 if y<w*.45 else 1]))
    return rand(o)
@m
def r_stern():
    # Ledergurt mit grossen Sternnieten
    T,C=20,33;N=2*C+T;b=rohr(N,8,5,LE);naehte(b,N,C,'#77708a',6.5,5,3);s=stern2(7.2,('#ffffff','#e2e5f0'),('#8c92a8','#565c72'));reihe(b,N,C,T,[(0,vier(s))],16);ecken(b,N,vier(stern2(10.6,('#ffffff','#e2e5f0'),('#8c92a8','#565c72'))));return [b],C,0
@m
def r_nadel():
    # Sicherheitsnadeln, ineinander gehakt
    T,C=34,30;N=2*C+T;b=leer(N)
    def nadel(w):
        X,Y=netz(43,43);c,s=math.cos(w),math.sin(w);X,Y=X*c+Y*s,Y*c-X*s;r=np.hypot(X-12.6,Y)
        o=relief(stab(X,Y,(-11,3.6),(12.6,3.6),1.3)|stab(X,Y,(-11,-3.6),(12.6,-3.6),1.3)|((np.abs(r-3.6)<1.3)&(X>12.6)),CK,1.3,.4);o.alpha_composite(relief((np.abs(np.hypot(X-12.6,Y-1.6)-1.9)<.9),CK,.9,.3));o.alpha_composite(relief(np.hypot(np.maximum(np.abs(X+12)-1.6,0),np.maximum(np.abs(Y)-2.4,0))<3.4,CK,2.8,.7));return o
    reihe(b,N,C,T,[(17,[nadel(w*math.pi/2) for w in range(4)])],16);r=spr(lambda X,Y:(np.hypot(X,Y)<8.4)&(np.hypot(X,Y)>4.6),21,21,CK,1.9,.6);ri=spr(lambda X,Y:(np.hypot(X,Y)<4.4)&(np.hypot(X,Y)>2),13,13,CK,1.2,.4);reihe(b,N,C,T,[(0,vier(ri))],13);ecken(b,N,vier(r));return [b],C,0
CR=['#1b1f2c','#3a4055','#6a728c','#a1a9c0','#d6dbea','#f8faff','#ffffff']
def schaedel(g,F=CR,auge='#0c0a10',glut=None):
    w=int(g*2.4+3)|1;hh=w+2;o=spr(lambda X,Y:((X/(g*.98))**2+((Y+g*.26)/(g*.9))**2<1)|((np.abs(X)<g*.57)&(Y>0)&(Y<g*1.04)),w,hh,F,g*.75,1.1);A=lambda f,Q:o.alpha_composite(spr(f,w,hh,Q,2,kontur=0),(1,1))
    for s in(-1,1):A(lambda X,Y:((X-s*g*.42)/(g*.32))**2+((Y+g*.05)/(g*.34))**2<1,[auge])
    A(lambda X,Y:(np.abs(X)<(Y-g*.2)*.62)&(Y>g*.2)&(Y<g*.5),[auge]);m_=o.width//2;z=ImageDraw.Draw(o);yy=int(o.height/2+g*.78)
    for d in range(-int(g*.4),int(g*.4)+1,2):z.line((m_+d,yy,m_+d,yy+max(1,int(g*.2))),fill=h(F[0]))
    return o
@m
def r_schaedel():
    # Chrom-Totenkoepfe an einer Panzerkette
    T,C=30,34;N=2*C+T;b=leer(N);X,Y=netz(17,17);g=[relief(((np.hypot(np.maximum(np.abs(X*c+Y*s)-1.6,0),Y*c-X*s)<4.6)&(np.hypot(np.maximum(np.abs(X*c+Y*s)-1.6,0),Y*c-X*s)>1.7)),CR,1.5,.5) for c,s in((1,0),(0,1))]*2;reihe(b,N,C,T,[(0,g),(6.5,g),(23.5,g)],8);reihe(b,N,C,T,[(15,vier(schaedel(7.6)))],14);ecken(b,N,vier(schaedel(10)),1);return [b],C,0
@m
def r_karo():
    # Schottenkaro-Band mit Sicherheitsnadeln
    T,C=40,36;N=2*C+T;y,x=np.mgrid[0:N,0:N]
    def fn(l,q,w):
        p=l%20;a=((p<6)|((p>12)&(p<14)))*1;c=(np.abs(q)<2.6)*1;return np.where((p>=9)&(p<10)|(np.abs(q-5)<.5),3,a+c)
    b=tuch(N,C,8,4,0,[['#3d0712','#5e0c1c','#86122a','#ab1c38','#cc3a52'],['#25060e','#3a0a16','#520e20','#6e142c','#8d2a42'],['#0e0c13','#16131c','#201c28','#2c2736','#443d52'],['#8f8a78','#b3ad96','#d3cdb4','#ece7d2','#ffffff']],fn,2.6)
    def nadel(w):
        X,Y=netz(37,37);c,s=math.cos(w),math.sin(w);X,Y=X*c+Y*s,Y*c-X*s
        o=relief(stab(X,Y,(-9,2.6),(12,2.6),1.15)|stab(X,Y,(-9,-2.6),(11,-2.6),1.15)|((np.hypot(X-12,Y)<3.8)&(np.hypot(X-12,Y)>1.5)&(X>11.4)),SI,1.2,.4);kp=relief(stab(X,Y,(-11.5,-2.2),(-11.5,2.2),3.6),SI,3,.7);o.alpha_composite(kp);return o
    reihe(b,N,C,T,[(20,[nadel(w*math.pi/2) for w in range(4)])],16);ecken(b,N,vier(relief(poly(25,25,herzform(9.4)),SI,5,1)),1);return [b],C,0
@m
def r_stacheln():
    # Stachelnieten: Lederguertel mit grossen Metallstacheln, jeder mit Sockel; in den Ecken laengere schraeg nach aussen
    T,C=15,34;N=2*C+T;b=rohr(N,5.6,5,LE,3.6)
    def stachel(x,y,l,g,w):
        # Kegel mit breitem Sockelring
        o=leer(w+2);a=netz(w,w);q=-a[0]*y+a[1]*x;v=a[0]*x+a[1]*y;o.alpha_composite(dorn(w,(0,0),(x*l,y*l),g,ST,0));setz(o,relief((np.abs(q)<g+.5)&(np.abs(v+.6)<1.5),ST,1.5,.4),o.width/2,o.height/2);return o
    reihe(b,N,C,T,[(0,[stachel(x,y,18.4,5.2,43) for x,y in((0,-1),(1,0),(0,1),(-1,0))])],17,5.4);w=.7071
    ecken(b,N,[stachel(x,y,24,6.2,55) for x,y in((-w,-w),(w,-w),(w,w),(-w,w))],5);return [b],C,0

@m
def r_feuer():
    # Dasselbe gerechnete Pixelfeuer wie um das Profilbild (rfeuer.mjs): gluehende Linie, oben und seitlich lodert es aussen, unten nach innen. Mitte in beide Richtungen nahtlos
    T,C,B=80,38,8;N=2*C+T;L,O_,U_=R+5.5,N-R-6.5,N-R+2.5;y,x=np.mgrid[0:N,0:N].astype(float)
    Zf=lambda p,q,k:(np.sin((p*127.1+q*311.7+k*74.7))*43758.5453)%1
    def rausch(nx,ny,t,k):
        # nx Zellen quer, ny Zellen hoch auf T; steigt in B Bildern um ganze Zellen
        X=(x-C)/T*nx;Y=(y-C)/T*ny+t/B*max(1,ny//3);i,j=np.floor(X),np.floor(Y);s_=lambda v:v*v*(3-2*v);a,b=s_(X-i),s_(Y-j);z=lambda p,q:Zf((i+p)%nx,(j+q)%ny,k);return (z(0,0)*(1-a)+z(1,0)*a)*(1-b)+(z(0,1)*(1-a)+z(1,1)*a)*b
    dx=np.maximum(np.maximum(L-x,x-O_),0);dy=np.maximum(np.maximum(L-y,y-U_),0);inn=(x>L)&(x<O_)&(y>L)&(y<U_);da=np.where(inn,np.minimum(np.minimum(x-L,O_-x),np.minimum(y-L,U_-y)),np.hypot(dx,dy))
    ue=(y<L);seite=np.clip((C-4-np.minimum(x,N-1-x))/14,0,1);ri=np.where(x<N/2,1,-1);q=da<1.7;h_=np.zeros((N,N));B_=[]
    for t in range(B*16):
        w=rausch(11,9,t,1)-.5;sx=x+np.where(~inn&ue,ri*.45*seite,0)+np.where(~inn&~ue,ri*.42,0)+w*1.5;i0=np.floor(sx).astype(int);f=sx-i0;u=np.vstack([h_[1:],np.zeros((1,N))]);yi=y.astype(int);v=u[yi,np.clip(i0,0,N-1)]*(1-f)+u[yi,np.clip(i0+1,0,N-1)]*f
        zu=np.where(ue|inn,rausch(12,6,t,2)*.72+rausch(23,12,t,3)*.28,rausch(12,7,t,4)*.72+rausch(23,13,t,5)*.28);ab=np.where(~inn,np.where(ue,.012,.012)+np.where(ue,.15,.2)*zu**1.9+.012*Zf(x%T,y%T,t%B)+np.where(y<5,.09,0),.03+.24*zu**1.5+np.where((np.minimum(x-L,O_-x)<9)&(U_-y>10)|(U_-y>15),.5,0))
        h_=np.maximum(0,v-ab);h_[q]=1;h_[(y>U_+1.6)]=0
        if t>=B*15:B_.append(h_.copy())
    P=FEU;F=[]
    for b in B_:
        o=np.zeros((N,N,4),np.uint8);an=(b>.1)&~q;o[an]=np.array([h(c) for c in P],np.uint8)[np.clip(((b-.1)/.9*8).astype(int),0,7)][an];i=rand(Image.fromarray(o,'RGBA'),h('#22060c')).crop((1,1,N+1,N+1));o=np.array(i);o[q]=h('#78280f');o[da<1]=h('#ffb04a');o[q&inn&(da>=1)]=h('#461610');F.append(Image.fromarray(o,'RGBA'))
    return F,C,100

# Was sich beim Einfaerben mitfaerbt (das andere bleibt, wie es ist); steckt als Zeichen in der Farbe selbst: r ^ g ^ b ungerade = einfaerbbar, siehe pixAnt in index.html
FEU=['#5c0a16','#98121a','#ce2a14','#f05c12','#ff921e','#ffc43e','#ffec8a','#fffce0']
SP=['#7d7690','#b3adc4','#dcd8e6','#f4f2f8','#ffffff']
FARB=dict(nieten=LE,schloss=CK,oesen=LK,choker=['#150f1c','#20172a','#2e2240','#423058','#8a6fb0']+PI,leo=['#7a1f58','#a8387c','#d25a9e','#ee82bc','#ffaad4','#ffd0e8','#5e1242','#842460','#a83a7c','#c85698','#df74b0','#f09cc8'],kugel=CK,kandi=None,zaun=EI,
  spitze=SP,draht=ST,zipper=ROT,zebra=HE_,schnalle=LE+['#77708a'],schach=['#a9a3b8','#cfcbda','#ebe8f1','#ffffff'],jeans=['#131d3a','#1c2b54','#274074','#345593','#4a71b4','#7397d0','#4568a8','#6a8fc9','#93b4e2'],stern=LE+['#77708a'],nadel=CK,schaedel=CR,karo=['#3d0712','#5e0c1c','#86122a','#ab1c38','#cc3a52','#25060e','#3a0a16','#520e20','#6e142c','#8d2a42'],stacheln=LE,feuer=None)
def sichern(k,F,C,ms):
    N=F[0].width;an=FARB[k];an=an and {h(x)[:3] for x in an}
    def eins(n,B):
        fa=[];P=[]
        for b in B:
            a=np.array(b);o=bytearray(N*N)
            for c in np.unique(a[a[...,3]>127],axis=0):
                c=tuple(int(v) for v in c[:3])
                if c not in fa:fa.append(c)
            for i,c in enumerate(fa):
                for j in np.flatnonzero(((a[...,:3]==c).all(-1)&(a[...,3]>127)).ravel()):o[j]=i+1
            P.append(o)
        pal=[1,2,3]
        for r,g,b in fa:
            if (r^g^b)&1!=(an is None or (r,g,b) in an):b^=1
            pal+=[r,g,b]
        schreibe(Z+n,N,pal,P,ms)
    eins(f'b-m_{k}.gif',F)
    if k in ANI:eins(f'b-m_{k}-s.gif',F[:1])
def glanz(F,C,ms,P):
    # bewegte Fassung (Premium): Lichtpunkte, die nacheinander aufblitzen; P = [(x, y, Versatz)], negativ = von rechts bzw. unten
    if len(F)>1:return F,C,ms
    N=F[0].width;G=[]
    for j in range(12):
        b=F[0].copy()
        for x,y,v in P:
            r=(0,0,0,0,0,0,0,0,1,3,2,1)[(j+v)%12]
            if r:setz(b,funkel(r),x%N,y%N)
        G.append(b)
    return G,C,120
FUNKEL=dict(oesen=[(R-4,R-4,0),(-R-4,-R-4,5)],choker=[(R-3,R-4,0),(-R-4,R-4,3),(-R-4,-R-4,6),(R-3,-R-4,9)],leo=[(R+6,R-6,0),(-R-8,-R-6,6)],kandi=[(R-3,R-3,0),(-R-3,R-3,3),(-R-3,-R-3,6),(R-3,-R-3,9)],zaun=[(R-3,R-3,0),(-R-3,-R-3,6)])
if __name__=='__main__':
    E={}
    for k,f in M.items():
        if sys.argv[1:] and k not in sys.argv[1:]:continue
        F,C,ms=f()
        if k in FUNKEL:F,C,ms=glanz(F,C,ms,FUNKEL[k])
        sichern(k,F,C,ms);E[k]=C-R
    print(json.dumps(E))
