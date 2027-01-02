# Zeichentechnik der Beitragsrahmen ab v1737: Formen werden sechsfach fein berechnet, bekommen ein echtes Relief mit Licht von oben links und werden erst dann auf wenige Farben und ganze Punkte gebracht.
# 1 Bildpunkt = 1 css-Pixel (am Handy genau 3, am iPad genau 2 Geraetepunkte). Bildpunkt R liegt in der Mitte des 16 px breiten Randes; nichts ragt mehr als 5 px aus dem Beitrag.
import numpy as np,math
from PIL import Image,ImageDraw
from scipy.ndimage import distance_transform_edt as edt,gaussian_filter as weich
SS=6;R=16;D=(12,10,16,255)
h=lambda s:tuple(int(s[i:i+2],16) for i in(1,3,5))+(255,)
leer=lambda w,hh=None:Image.new('RGBA',(w,hh or w))
def netz(w,hh):
    y,x=np.mgrid[0:hh*SS,0:w*SS];return (x+.5)/SS-w/2,(y+.5)/SS-hh/2
CH=['#6d7488','#9aa2b8','#d4d9e8','#ffffff','#f3f6ff','#c3cadb','#8e96ad','#4d5369','#2b2e3d','#70778c','#b4bbcd','#8a91a6'][::-1]
SI=['#3a3d4e','#5b6074','#858b9f','#aeb4c6','#d5d9e6','#f2f4fb','#ffffff']
def relief(M,F,r=3,glatt=1.,chrom=0,kontur=1,gr=.5,licht=(-.5,-.68,.54),roh=0):
    hh,w=M.shape[0]//SS,M.shape[1]//SS;d=edt(np.pad(M,SS))[SS:-SS,SS:-SS]/SS;t=np.clip(d/r,0,1);z=weich(r*np.sqrt(1-(1-t)**2),glatt*SS*.5)
    gy,gx=np.gradient(z,1/SS);n=np.sqrt(gx*gx+gy*gy+1);nx,ny,nz=-gx/n,-gy/n,1/n
    v=(.62*ny+.34*nx+1)/2+.06 if chrom else (nx*licht[0]+ny*licht[1]+nz*licht[2]+.32)/1.32
    B=lambda a:a.reshape(hh,SS,w,SS).sum((1,3));c=B(M*1.);v=np.where(c>0,B(v*M)/np.maximum(c,1),0);a=c/(SS*SS)>gr
    if roh:return v,a
    P=np.array([h(f) for f in F],np.uint8);i=np.clip((np.clip(v,0,.999)*len(F)).astype(int),0,len(F)-1);o=P[i];o[~a]=0
    o=Image.fromarray(o,'RGBA');return rand(o) if kontur else o
def rand(i,f=D):
    a=np.pad(np.array(i),((1,1),(1,1),(0,0)));m=a[...,3]>0;g=m.copy();g[1:]|=m[:-1];g[:-1]|=m[1:];g[:,1:]|=m[:,:-1];g[:,:-1]|=m[:,1:];a[g&~m]=f;return Image.fromarray(a,'RGBA')
def poly(w,hh,*P):
    i=Image.new('L',(w*SS,hh*SS));z=ImageDraw.Draw(i)
    for p in P:z.polygon([((x+w/2)*SS,(y+hh/2)*SS) for x,y in p],fill=255)
    return np.array(i)>127
def stab(X,Y,a,b,r0,r1=None):
    r1=r0 if r1 is None else r1;dx,dy=b[0]-a[0],b[1]-a[1];L=dx*dx+dy*dy or 1;t=np.clip(((X-a[0])*dx+(Y-a[1])*dy)/L,0,1);return (X-a[0]-t*dx)**2+(Y-a[1]-t*dy)**2<(r0+(r1-r0)*t)**2
def klinge(X,Y,P,b,n=40,spitz=(0,0)):
    # geschwungene Klinge entlang einer Bezierkurve, dick in der Mitte, spitz an den Enden
    M=np.zeros(X.shape,bool);q=[]
    for i in range(n+1):
        t=i/n;u=1-t;p=P if len(P)==4 else [P[0],P[1],P[1],P[2]];q.append([u**3*p[0][k]+3*u*u*t*p[1][k]+3*u*t*t*p[2][k]+t**3*p[3][k] for k in(0,1)]+[max(.12,b*(math.sin(math.pi*(t*(1-spitz[1]-spitz[0])+spitz[0]))**.8))])
    for a,c in zip(q,q[1:]):M|=stab(X,Y,a,c,a[2],c[2])
    return M
dreh=lambda P,w:[(x*math.cos(w)-y*math.sin(w),x*math.sin(w)+y*math.cos(w)) for x,y in P]
def ring(N,hb,rad=6,v=0):
    # Rohr um den ganzen Rahmen: Mittellinie bei R+v, halbe Breite hb, Eckradius rad
    X,Y=netz(N,N);H=N/2-R-v;qx,qy=np.abs(X)-H+rad,np.abs(Y)-H+rad;s=np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-rad;return s,np.abs(s)<hb
def setz(b,i,x,y):b.alpha_composite(i,(round(x-i.width/2),round(y-i.height/2)))
def reihe(b,N,C,T,teile,frei,v=0):
    # teile = [(Stelle im Stueck, (oben, rechts, unten, links))]; frei = so nah darf ein Teil an die Eckmitte
    O=N-R
    for o,s in teile:
        for k in range(-3,4):
            q=C+o+k*T
            if R+frei<=q<=O-frei:
                for m,(x,y) in zip(s,((q,R+v),(O-v,q),(q,O-v),(R+v,q))):setz(b,m,x,y)
def ecken(b,N,E,v=0):
    O=N-R
    for m,(x,y) in zip(E,((R+v,R+v),(O-v,R+v),(O-v,O-v),(R+v,O-v))):
        if m:setz(b,m,x,y)
vier=lambda m:(m,)*4
spr=lambda f,w,hh,*a,**k:relief(f(*netz(w,hh)),*a,**k)
def funkel(r,f='#ffffff'):
    o=leer(2*r+1)
    for i in range(-r,r+1):o.putpixel((r+i,r),h(f));o.putpixel((r,r+i),h(f))
    return o
def herzform(g):return [(g*16*math.sin(u)**3/17,-g*(13*math.cos(u)-5*math.cos(2*u)-2*math.cos(3*u)-math.cos(4*u))/17-g*.06) for u in(i/60*2*math.pi for i in range(60))]

def lage(N,C):
    # je Bildpunkt: l = Stelle entlang der Seite (ab Stueckanfang), q = quer (aussen negativ), w = Seite 0 oben 1 rechts 2 unten 3 links
    y,x=np.mgrid[0:N,0:N]+.5;d=np.stack([y,N-x,N-y,x]);w=np.argmin(d,0);return np.where(w%2==0,x,y)-C,d.min(0)-R,w
def tuch(N,C,hb,rad,v,RR,fn,r=3.,glatt=1.,kontur=1,plus=None):
    # Band mit Muster und Woelbung: fn(l, q, w) waehlt je Punkt eine der Farbreihen RR, das Licht waehlt den Ton darin
    _,q=ring(N,hb,rad,v);S,a=relief(q,[D],r,glatt,roh=1);l,t,w=lage(N,C);t=t-v
    if plus is not None:S=S+plus(l,t,w)
    i=np.clip(fn(l,t,w).astype(int),0,len(RR)-1);P=np.array([[h(f) for f in Q] for Q in RR],np.uint8);o=P[i,np.clip((np.clip(S,0,.999)*P.shape[1]).astype(int),0,P.shape[1]-1)];o[~a]=0;o=Image.fromarray(o,'RGBA');return rand(o).crop((1,1,N+1,N+1)) if kontur else o
kugel=lambda g,F,chrom=0,kontur=1:spr(lambda X,Y:X*X+Y*Y<g*g,int(2*g+2),int(2*g+2),F,g,chrom=chrom,kontur=kontur)
def lzw(px,n):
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
def schreibe(pfad,N,pal,P,ms):
    # EINE Farbtabelle fuer alle Bilder: pixFarbe in index.html faerbt nur diese um
    n=2
    while (1<<n)*3<len(pal):n+=1
    w16=lambda v:v.to_bytes(2,'little');b=b'GIF89a'+w16(N)+w16(N)+bytes([0xf0|n-1,0,0])+bytes(pal+[0]*(3*(1<<n)-len(pal)))
    if len(P)>1:b+=b'\x21\xff\x0bNETSCAPE2.0\x03\x01\0\0\0'
    for q in P:b+=b'\x21\xf9\x04'+bytes([0x09])+w16(ms//10)+b'\0\0,'+w16(0)*2+w16(N)*2+b'\0'+lzw(list(q),n)
    open(pfad,'wb').write(b+b';')
