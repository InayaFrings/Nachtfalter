"""Figuren und Shop-Ebenen in der leichten Pixelung (Fassung A, 29.12.2026). Ersetzt ebenen.py.
Figur-Punkte 768 × 1664, Mittellinie x = 381, ein Kästchen = 3 Punkte, Schminke/Wimpern/Piercings halb so groß.
python fein.py figuren <pwa/av2> <pwa/px>          Figuren in allen Hauttönen, dazu -h (ohne Shorts an den Hüften, wird unter Hosen, Röcken, Kleidern gezeigt), Augenfarben, Tattoo-Masken
python fein.py ebenen <auftrag.json>               [{von, nach, art: haar|gesicht|piercing|stoff, g, cr, seite: ''|sym|links, fest}]"""
import cv2,numpy as np,sys,os,json
from concurrent.futures import ProcessPoolExecutor
import leicht as L
MITTE=381;DX=-3                               # die Figuren aus leicht.py haben ihre Mitte bei 384
# Hüftlinie unter den Shorts: Zeile, Abstand der Kante (Mitte 384)
HU={'frau':[[690,314.2],[697,309.6],[706,303.6],[715,297.6],[724,291.8],[733,286.4],[742,281.6],[751,277.3],[760,273.5],[769,270.2],[778,267.4],[787,265.1],[796,263.2],[806,261.4],[818,260],[832,259],[846,258.4],[870,258.4]],
 'mann':[[676,299.5],[684,298.5],[692,297],[700,295],[709,292],[718,289.5],[727,286.4],[736,283.2],[745,279.6],[754,276],[764,272.6],[774,269.6],[785,267.4],[798,266],[812,265.4],[830,265.6],[846,266.4],[870,267]]}
RAST=(np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]],np.float32)/16-.47)
def sch(p,a):os.makedirs(os.path.dirname(p) or '.',exist_ok=True);cv2.imwrite(p,a,[cv2.IMWRITE_WEBP_QUALITY,101])
def ohne_shorts(f,m,g):
    """f = Figur in einem Hautton, m = blasse Figur (zeigt, wo die Shorts liegen). Neben der Hüfte, über dem tiefen Bund und an den Beinen wird Haut daraus, in der Mitte bleibt ein Rest wie eine kurze Unterhose"""
    H=np.array(HU[g],np.float32);U=0 if g=='frau' else -9;k=f[1:1600:3,1::3].astype(np.float32).copy();o=k.copy();m=m[1:1600:3,1::3].astype(np.float32);h,w=k.shape[:2];hell=lambda c:c.mean(-1);Y0,Y1=(231,290) if g=='frau' else (228,287)
    bq=(k[224:231,117:139] if g=='mann' else k[226:234,112:142])[...,:3].reshape(-1,3);bl=hell(bq);basis=bq[(bl>=np.percentile(bl,50))&(bl<=np.percentile(bl,92))].mean(0);li=k[222:230,:128];z=hell(li[...,:3]);lin=np.array([li[r,np.argmin(np.where((np.arange(128)>98)&(li[r,:,3]>200),z[r],999)),:3] for r in range(8)]);linie=np.median(lin,0);s0=np.zeros(w,int)
    for x in range(80,128):
        y=226
        while y<Y1 and not(m[y,x,3]>127 and hell(m[y,x,:3])<85):y+=1
        s0[x]=y-4
    s0[80:128]=np.round(cv2.medianBlur(s0[80:128].astype(np.float32).reshape(1,-1),5)).ravel().astype(int);DL=np.zeros((w,3),np.float32)
    for x in range(80,128):DL[x]=np.clip(k[max(s0[x]-3,0):s0[x]+1,x,:3].mean(0)-basis,-22,16)
    DL[80:128]=cv2.GaussianBlur(DL[80:128],(1,17),4,borderType=cv2.BORDER_REPLICATE);stoff=(m[...,3]>127)&(m[...,:3].mean(2)<110);stoff[:216]=0;stoff[300:]=0;stoff=cv2.morphologyEx(stoff.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))>0
    # Seiten der Hüfte (sc): beim Mann so tief schattiert wie die Seiten am Bauch
    s=8;yy=(np.arange((Y1-Y0)*s)+.5)/s*3+Y0*3;xx=(np.arange(128*s)+.5)/s*3;yf=np.arange(676,871,1.);E=np.convolve(np.pad(np.interp(yf,H[:,0],H[:,1]),4,mode='edge'),np.ones(9)/9,'valid');e=np.interp(yy,yf,E);st=np.gradient(e,yy);D=(xx[None]-e[:,None])/np.sqrt(1+st**2)[:,None]
    sc=np.interp(D,*(([0,4.2,5,7.5,10.5,13.5,17,23,31],[1,1,.56,.45,.34,.24,.16,.08,0]) if g=='mann' else ([0,3.6,4.2,7,11,17],[1,1,.36,.22,.09,0])))[...,None];C=basis+(linie-basis)*sc;A=(D>0).astype(np.float32)[...,None];r=lambda q:q.reshape(Y1-Y0,s,128,s,-1).mean((1,3));al=r(A);co=r(C*A)/np.maximum(al,1e-3)
    for y in range(Y0,Y1):
        a=k[y,:,3]>20;l=128
        while l>60 and a[l-1]:l-=1
        ex=np.interp(y*3+1.5,yf,E)/3
        for x in range(min(l,int(ex)-1),128):
            if a[x]==0 and x<l-1 and x<int(ex)-1:continue
            if y>=276 and m[y,x,3]>0 and hell(m[y,x,:3])>=85:continue
            rest=(y*3-U>=792)&(y*3-U<858)&(x>=84)&stoff[y,x]          # hier bleibt der Stoff
            if rest:continue
            if y*3>=846+U and x*3+1.5>np.interp(y*3-U,[846,860,866,872],[372,372,371,371]):k[y,x]=0;continue
            q=al[y-Y0,x,0]
            if q<.06:k[y,x]=0;continue
            d=x-ex
            if d>1.6 and y<=s0[x]-6:continue
            c=co[y-Y0,x].copy()
            if d>1.6:
                u=np.clip((x-np.interp(s0[x]*3+1.5,yf,E)/3-3)/6,0,1);t=np.exp(-max(0,y-s0[x])/8.)*u;c=c*(1-t)+(c+DL[x])*t
                if y<=s0[x]:v=(y-(s0[x]-6))/6.;c=c*v+o[y,x,:3]*(1-v)
                c=c+RAST[y%4,x%4]*4
            k[y,x]=[*c,255*np.round(min(1,q*1.06)*6)/6]
        v=min(l,int(ex)-1);k[y,128:256-v]=k[y,v:128][::-1]
    if g=='mann':          # 29.12.2026 (Wunsch: „Übergang bei tief sitzenden Hosen beim Mann sauberer“): die Leistenlinien sind schattiert wie die Bauchmuskeln (gleiche Tiefe und Breite) und werden nach unten schwächer
        P=np.array([[100,228],[106,232.5],[112,239],[117,247],[121,256],[124,266]],np.float32);t=np.linspace(0,1,120);q=np.stack([np.interp(t,np.linspace(0,1,len(P)),P[:,i]) for i in(0,1)],1);bm=o[200:226,108:127,:3].reshape(-1,3);bh=hell(bm);tief_=np.clip(basis-bm[bh<=np.percentile(bh,16)].mean(0),3,40)          # so tief sind die Falten der Bauchmuskeln in diesem Hautton
        for y in range(230,Y1):
            for x in range(84,128):
                if k[y,x,3]<200 or np.abs(k[y,x]-o[y,x]).max()<=0 or hell(k[y,x,:3])<hell(basis)*.55:continue
                d=np.hypot(q[:,0]-x,q[:,1]-y);i=int(d.argmin());e=d[i];st_=(1-.92*t[i]**1.15)*np.clip((y-229)/5,0,1);aus=(x<q[i,0])
                fk=.62*np.exp(-(e/1.35)**2)+(.10*np.exp(-(e/3.5)**2) if aus else .42*np.exp(-(e/5.5)**2));fk+=.16*np.exp(-((x-127.5)/1.6)**2)*np.clip((262-y)/26,0,1)          # dazu ein Hauch Mittellinie
                k[y,x,:3]-=tief_*fk*st_
                k[y,255-x,:3]=k[y,x,:3]
    n=np.repeat(np.repeat(k,3,0),3,1);an=np.repeat(np.repeat(np.abs(k-o).max(-1)>0,3,0),3,1);O=f.copy();Z=min(len(n),1600);O[:Z][an[:Z]]=n[:Z][an[:Z]].clip(0,255);return O
def rueck(g,X,Y,seite):
    """Stelle in der alten, glatten Zeichnung zu einer Stelle der neuen Figur. '' = nur Mittellinie gerade gelegt, sym = beide Seiten gleich wie bei der Figur (Kopf aus der rechten, Körper aus der linken Hälfte)"""
    k=np.array(L.ACHSE[g],np.float32);yy=np.arange(1700,dtype=np.float32);ax=np.interp(yy,k[:,0],k[:,1]);ax=cv2.GaussianBlur(ax.reshape(-1,1).astype(np.float32),(1,81),18,borderType=cv2.BORDER_REPLICATE).ravel();a=np.interp(Y,yy,ax);u=X-MITTE
    if not seite:return a+u
    v=np.zeros_like(X);q=np.abs(u)
    for y0,y1,c in L.MITTE[g]:v+=np.clip(np.minimum(Y-y0+8,y1+8-Y)/8,0,1)*np.clip((70-q)/40,0,1)*(c-a)
    r=np.where(Y>L.KOPF[g]+18,-1,1);return a+r*q+v
def netz(a,cr,g,n,seite,sub=6,rand=0):
    """Ebene ins Kästchen-Netz (n Punkte je Kästchen). Gibt Farbe, Deckung und erste Spalte/Zeile zurück"""
    h,w=a.shape[:2]
    if cr:x,y,bw,bh=cr;x-=rand;y-=rand;bw+=2*rand;bh+=2*rand
    else:x,y,bw,bh=0,0,768,min(1664,h*768/w)
    if seite and cr:d=max(abs(x-MITTE),abs(x+bw-MITTE));x,bw=MITTE-d,2*d
    i0,j0=int(np.floor(x/n)),int(np.floor(y/n));W,H=int(np.ceil((x+bw)/n))-i0,int(np.ceil((y+bh)/n))-j0;X,Y=np.meshgrid((np.arange(W*sub)+.5)/sub*n+i0*n,(np.arange(H*sub)+.5)/sub*n+j0*n);X=X.astype(np.float32);Y=Y.astype(np.float32);S=rueck(g,X,Y,seite)
    ox,oy,fx,fy=(cr[0],cr[1],w/cr[2],h/cr[3]) if cr else (0,0,w/768,w/768)
    p=a.astype(np.float32);p[...,:3]*=p[...,3:]/255;q=cv2.remap(p,((S-ox)*fx-.5).astype(np.float32),((Y-oy)*fy-.5).astype(np.float32),cv2.INTER_LINEAR if fx<2 else cv2.INTER_AREA if 0 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)
    q=q.reshape(H,sub,W,sub,4).mean((1,3));A=q[...,3]/255;c=q[...,:3]/np.maximum(A,1e-3)[...,None];return c,A,i0,j0
def ebene(o):
    try:
        if o.get('lagen'):          # Piercings: von Hand gesetzte Pixelbilder (piercing.py)
            import piercing;sch(o['nach'],piercing.ebene(o));return os.path.getsize(o['nach'])
        a=cv2.imread(o['von'],-1)
        if a.shape[2]==3:a=np.dstack([a,np.full(a.shape[:2],255,np.uint8)])
        g='mann' if o.get('g')=='mann' else 'frau';art=o.get('art','');cr=o.get('cr');n=o.get('n') or (1.5 if art in('gesicht','piercing') else 3);se=o.get('seite','');c,A,i0,j0=netz(a,cr,g,n,se,rand=12 if cr else 0)
        if art=='piercing':A=np.clip((A-.16)/.42,0,1)
        elif art=='haar':
            A=np.round(np.clip(A*1.06,0,1)*4)/4;A[A<.2]=0
        elif art=='stoff':A=np.where(A>.62,1,np.where(A>.3,.5,0))
        else:A=np.round(A*20)/20
        if o.get('links'):               # linkes Stück = das rechte gespiegelt, weil die linke Gesichtshälfte die gespiegelte rechte ist
            c,A=c[:,::-1],A[:,::-1];i0=int(round((2*MITTE-(i0+A.shape[1])*n)/n))
        z=np.dstack([c,A*255]).clip(0,255).astype(np.uint8);z[A<=0]=0
        if cr:
            x,y,w,h=o['ziel'];s=4 if max(w,h)<420 else 2;W,H=max(4,round(w*s)),max(4,round(h*s));ix=np.floor((x+(np.arange(W)+.5)*w/W)/n).astype(int)-i0;iy=np.floor((y+(np.arange(H)+.5)*h/H)/n).astype(int)-j0;ok=((iy>=0)&(iy<len(z)))[:,None]&((ix>=0)&(ix<z.shape[1]))[None];t=z[np.clip(iy,0,len(z)-1)][:,np.clip(ix,0,z.shape[1]-1)];t[~ok]=0
        else:
            t=np.zeros((1664,768,4),np.uint8);v=np.repeat(np.repeat(z,3,0),3,1);H,W=min(1664,len(v)),min(768,v.shape[1]);t[:H,:W]=v[:H,:W]
        sch(o['nach'],t);return os.path.getsize(o['nach'])
    except Exception as e:return f"{o['von']}: {type(e).__name__} {e}"
def gross(p,n=3):
    p=np.repeat(np.repeat(p,n,0),n,1);r=(p.shape[1]-768)//2;p=p[:1600,r:r+768];return np.pad(p,((0,1600-len(p)),(0,0),(0,0)))
WEISS={'frau':(98,107,111),'mann':(91,108,112)}          # Zeile, Spalten (Kästchen, linkes Auge): halbgraue Reste der Iris im Augenweiß, sahen aus wie ein grauer Bogen unter jeder Augenfarbe (29.12.2026)
def augenweiss(b,g,leer=False):
    y,u,o=WEISS[g]
    for s in(1,-1):
        for c in range(u,o+1):
            q=c if s>0 else 253-c;n=106 if s>0 else 147;b[y*3:y*3+3,q*3:q*3+3]=0 if leer else b[y*3+1,n*3+1]
    for s in(1,-1):          # die Iris bleibt unten rund: ihr Rand rückt in der Mitte ein Kästchen tiefer, in jeder Augenfarbe (Wunsch)
        k=(y-1)*3;Z=lambda c:(c if s>0 else 253-c)*3;zelle=lambda r,c:b[r+1,Z(c)+1].copy()
        def setze(r,c,v):b[r:r+3,Z(c):Z(c)+3]=v
        rand=zelle(k,u if g=='frau' else u).astype(float);rand[:3]*=.8          # dunkler Irisrand
        for c in range(u+1,o):
            setze(k,c,(zelle(k,c).astype(float)*.45+zelle(k-3,c).astype(float)*.55).round());setze(k+3,c,rand.round())
        weich=rand*.5+np.array([214,214,214,255.])*.5;weich[3]=255
        for c in(u,o):setze(k+3,c,weich.round())
    if leer and g=='frau':b[279:282,345:348]=0;b[279:282,414:417]=0          # einzelner farbiger Punkt an der Lidkante
    return b
def figuren(q,z):
    for g in L.KD:
        lies=lambda t:L.gleich(cv2.imread(f'{q}/{g}{t}.webp',-1).astype(np.float32),g);st=L.stoffmaske(lies(''));rr=lambda b,leer=False:augenweiss(np.dstack([np.roll(b,DX,1)]),g,leer);blass=None
        for t in L.TON:
            v=L.heller(lies(t),g,t,st);v=L.achsel(v,t,st) if g=='frau' else v;b=gross(L.pixel(v,3))          # Fassung A („Leichter“, 29.12.2026): überall 3 Punkte je Kästchen, genau wie die Kleidung
            if blass is None:blass=b.copy()
            sch(f'{z}/{g}{t}.webp',rr(b));sch(f'{z}/{g}{t}-h.webp',rr(ohne_shorts(b,blass,g)))
        roh=cv2.imread(f'{q}/{g}.webp',-1).astype(np.float32);fig=gross(L.pixel(L.heller(L.gleich(roh.copy(),g),g,'',st),3)).astype(int)
        for f in('blau','braun','gruen'):          # Augenfarbe erst auf die Figur legen, dann rastern: so sitzt die Iris genau auf der Iris der Figur (29.12.2026)
            e=cv2.imread(f'{q}/auge-{g}-{f}.webp',-1).astype(np.float32);k=e[...,3:]/255;n=roh.copy();H=min(len(n),len(e));n[:H,:,:3]=n[:H,:,:3]*(1-k[:H])+e[:H,:,:3]*k[:H]
            p=gross(L.pixel(L.heller(L.gleich(n,g),g,'',st),3));an=np.abs(p.astype(int)-fig)[...,:3].max(-1)>5;hk=((fig[...,:3].mean(-1)>58)&(fig[...,2]-fig[...,0]>3)).astype(np.uint8);_,hk=cv2.connectedComponents(hk,connectivity=8);hk=(hk==hk[150,384]).astype(np.uint8);hk[(274 if g=='frau' else 254):]=0;an&=~(cv2.dilate(hk,np.ones((9,9),np.uint8))>0)&(fig[...,:3].mean(-1)<85)          # nur in der Iris: die schwarze Lidlinie und das Augenweiß bleiben, wie sie sind (Wunsch)
            p[...,3]=np.where(an,255,0);p[~an]=0;sch(f'{z}/auge-{g}-{f}.webp',rr(p,True))
        for f in []:          # Tattoo-Masken rechnet tatmaske.py
            a=cv2.imread(f'{q}/{f}',-1);a=a if a.ndim==3 else a[...,None];h,w=a.shape[:2];X,Y=np.meshgrid(np.arange(w,dtype=np.float32)*768/w,np.arange(h,dtype=np.float32)*768/w);S=rueck(g,X,Y,'')*w/768;s=np.dstack([cv2.remap(a[...,i].copy(),S.astype(np.float32),(Y*w/768).astype(np.float32),cv2.INTER_NEAREST,borderMode=cv2.BORDER_CONSTANT) for i in range(a.shape[2])]);cv2.imwrite(f'{z}/{f}',s.squeeze())
if __name__=='__main__':
    if sys.argv[1]=='figuren':figuren(*sys.argv[2:4])
    else:
        A=json.load(open(sys.argv[2]))
        with ProcessPoolExecutor(int(os.environ.get('N','4'))) as ex:R=list(ex.map(ebene,A,chunksize=4))
        F=[r for r in R if isinstance(r,str)];print(len(R)-len(F),'Ebenen,',round(sum(r for r in R if not isinstance(r,str))/1e6,2),'MB',F[:5])
