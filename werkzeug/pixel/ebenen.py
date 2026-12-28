"""Alle Avatar-Ebenen (Figur, Hauttöne, Augen, Shop-Teile) als Pixel-Zeichnung nach pwa/px/<kennung>.webp.
Ein Kästchen = 5 Punkte der Figur (768 × 1664), am Rand halb so groß und weich, Haare mit groben Kästchen und dunkler Kante.
Bild = 616 × 1332 (154 × 333 Kästchen zu je 4 Punkten). Kleine Teile mit eigenem Ausschnitt (cr, Piercings) in Kästchen von 1 Punkt.
Die Originale im Shop bleiben unberührt. Aufruf über werkzeug/kacheln/bau.mjs bzw.  python ebenen.py auftrag.json"""
import sys,json,os,cv2,numpy as np
from concurrent.futures import ProcessPoolExecutor
CW,CH=154,333;LU=np.array([.114,.587,.299],np.float32);K4=np.array([[0,1,0],[1,1,1],[0,1,0]],np.uint8)
RAST=(np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]],np.float32)/16-.47)
def lies(p,cr=None):
    a=cv2.imread(p,-1)
    if a.ndim==2:a=cv2.cvtColor(a,cv2.COLOR_GRAY2BGRA)
    if a.shape[2]==3:a=np.dstack([a,np.full(a.shape[:2],255,np.uint8)])
    return a
def klein(a,s,lam=1.):
    """verkleinern, was heraussticht (Linien, Nieten) zählt mehr"""
    H,W=a.shape[0]//s,a.shape[1]//s;a=a.astype(np.float32);A=a[...,3:]/255;P=a[...,:3]*A;m=lambda x:x.reshape(H,s,W,s,-1).mean((1,3));mA=m(A);mP=m(P)/np.maximum(mA,1e-3)
    g=cv2.GaussianBlur(mP*mA,(3,3),.8)/np.maximum(cv2.GaussianBlur(mA,(3,3),.8)[...,None],1e-3);G=np.repeat(np.repeat(g,s,0),s,1);d=np.sqrt(((a[...,:3]-G)**2).sum(2,keepdims=True))/441;w=(d+1e-3)**lam*A
    return (a[...,:3]*w).reshape(H,s,W,s,3).sum((1,3))/np.maximum(w.reshape(H,s,W,s,1).sum((1,3)),1e-6),mA[...,0]
def farben(c,m,n):
    if m.sum()<60:return c
    q=cv2.cvtColor(c.clip(0,255).astype(np.uint8),cv2.COLOR_BGR2LAB).astype(np.float32);v=q[m];cv2.setRNGSeed(3);r=np.random.RandomState(1).choice(len(v),min(len(v),9000),replace=False);_,_,ce=cv2.kmeans(v[r],min(n,len(r)//8),None,(3,25,.5),2,cv2.KMEANS_PP_CENTERS)
    q[m]=np.concatenate([ce[((t[:,None]-ce[None])**2).sum(2).argmin(1)] for t in np.array_split(v,8)]);return cv2.cvtColor(q.clip(0,255).astype(np.uint8),cv2.COLOR_LAB2BGR).astype(np.float32)
def ganz(a,art):
    h,w=a.shape[:2];f=min(768/w,1664/h)
    if abs(f-1)>.004:a=cv2.resize(a,(round(w*f),round(h*f)),interpolation=cv2.INTER_AREA)
    b=np.zeros((CH*5,CW*5,4),np.uint8);h,w=a.shape[:2];b[:min(h,CH*5),:min(w,CW*5)]=a[:CH*5,:CW*5];return b
def mach(o):
    try:
        a=lies(o['von']);art=o.get('art','')
        if o.get('cr'):
            x,y,w,h=o['cr'];nw,nh=max(4,round(w)),max(4,round(h));s=4;a=cv2.resize(a,(nw*s,nh*s),interpolation=cv2.INTER_AREA if a.shape[1]>nw*s else cv2.INTER_CUBIC);c,A=klein(a,s,.7);A=np.where(A>.86,1,np.where(A<.14,0,np.round(A*4)/4));c=farben(c,A>0,20);z=3
            out=np.dstack([c,A*255]).clip(0,255).astype(np.uint8);out=np.repeat(np.repeat(out,z,0),z,1)
        else:
            kurz=abs(a.shape[0]/a.shape[1]*768-1600)<8;a=ganz(a,art);c,A=klein(a,5);al=a[...,3].astype(np.float32)/255;innen=(cv2.erode((al>.02).astype(np.uint8),np.ones((9,9),np.uint8))>0);halb=((al>.08)&(al<.9)&innen).sum()/max(innen.sum(),1) # durchscheinender Stoff, Schminke
            if art=='gesicht':halb=1
            if art in('figur',''):c=255*np.clip((c/255-.05)*1.12,0,1)**1.02 # etwas mehr Kontrast wie in der Vorschau
            m=A>.02;yy,xx=np.mgrid[0:CH,0:CW];c=c+(RAST[yy%4,xx%4]*(4 if art in('haar','gesicht') else 7))[...,None];c=farben(c,A>.35,30 if art!='figur' else 34)
            if art=='haar':
                k=A>.5;r=(cv2.dilate(k.astype(np.uint8),K4)>0)&~k;c[r]=c[r]*0+np.array([6,5,6]);H=np.where(k|r,1.,0.);a2=np.repeat(np.repeat(H,2,0),2,1);c2=np.repeat(np.repeat(c,2,0),2,1)
            else:
                # Farbe je Kästchen; Randkästchen nehmen, was dort wirklich liegt. Deckkraft halb so groß gerastert
                g=cv2.resize(al,(CW*2,CH*2),interpolation=cv2.INTER_AREA);n=8 if halb>.10 else 2;a2=np.round(g*n)/n;a2=np.where(g>.9,1,a2);c2=np.repeat(np.repeat(c,2,0),2,1)
                # Randkästchen: Farbe halb so groß gerastert, damit die dunkle Außenlinie klar bleibt
                f_,_=klein(cv2.resize(a,(CW*10,CH*10),interpolation=cv2.INTER_LINEAR),5,1.3);nah=cv2.dilate((g<.5).astype(np.uint8),np.ones((5,5),np.uint8))>0
                if halb<=.10:c2=np.where(nah[...,None],f_*(.80 if art!='gesicht' else 1),c2)
                if art=='figur':
                    # Lücke zwischen den Beinen bleibt offen und hat links und rechts eine Linie
                    for y in range(160,318):
                        z=al[y*5:y*5+5,66*5:88*5].min(0);q=np.nonzero(z<.35)[0]
                        if len(q)==0:continue
                        x=66*2+int(round(q.mean()/2.5));a2[y*2:y*2+2,x-1:x+1]=0
            if kurz:c2=c2[:640];a2=a2[:640] # Figuren sind 768 × 1600
            out=np.dstack([c2,a2*255]).clip(0,255).astype(np.uint8);out[out[...,3]==0]=0;out=np.repeat(np.repeat(out,2,0),2,1)
        os.makedirs(os.path.dirname(o['nach']),exist_ok=True);cv2.imwrite(o['nach'],out,[cv2.IMWRITE_WEBP_QUALITY,101]);return os.path.getsize(o['nach'])
    except Exception as e:return f"{o['von']}: {e}"
if __name__=='__main__':
    L=json.load(open(sys.argv[1]))
    with ProcessPoolExecutor(int(os.environ.get('N','4'))) as ex:R=list(ex.map(mach,L,chunksize=4))
    F=[r for r in R if isinstance(r,str)];print(len(R)-len(F),'Ebenen,',round(sum(r for r in R if not isinstance(r,str))/1e6,2),'MB',F[:5])
