"""Haut-Masken für Tattoos (30.12.2026: für die neuen Avatare direkt aus der Figur gerechnet, nicht mehr aus den alten Masken).
   python tatmaske.py <repo> <ordner mit frau.webp, mann.webp, frau-h.webp, mann-h.webp im Ausgangston>
   -> pwa/px/tatmask-<g>.png, tatmask-<g>-h.png (unter Hose, Rock, Kleid: samt Hüfte), Körperteile tatreg-<g>-<teil>.png, tatreg-<g>-rumpf-h.png und die Karte tatreg-<g>.png (192 x 400, Wert = Nr. x 40)
   Der Ausgangston ist nötig, weil dort die Unterwäsche an der kühleren Farbe zu erkennen ist."""
import sys,cv2,numpy as np
R,A=sys.argv[1:3];TE=('kopf','rumpf','arml','armr','beinl','beinr')
AUGE=np.array([[317,250],[331,247],[350,247],[356,253],[363,264],[358,268],[341,269],[330,268],[321,263]])      # Augen bleiben immer frei
def waesche(a,g):
    d=a[...,:3].astype(float);s=((d[...,2]-d[...,0])<34)&(a[...,3]>40);s[:440 if g=='frau' else 650]=0;s[900:]=0
    s=cv2.morphologyEx(s.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((13,13),np.uint8));s=cv2.morphologyEx(s,cv2.MORPH_OPEN,np.ones((7,7),np.uint8))
    n,l,st,_=cv2.connectedComponentsWithStats(s,connectivity=8);return cv2.dilate(np.isin(l,[i for i in range(1,n) if st[i,4]>1500]).astype(np.uint8),np.ones((3,3),np.uint8))>0
def schreib(n,m):
    q=np.zeros(m.shape+(4,),np.uint8);q[m]=(255,255,255,255);cv2.imwrite(f'{R}/pwa/px/{n}.png',q)
for g in('frau','mann'):
    F,Fh=[cv2.imread(f'{A}/{g}{h}.webp',-1)[:1600] for h in('','-h')];al=F[...,3]>150;au=np.zeros(al.shape,np.uint8)
    for s in(1,-1):q=AUGE.copy();q[:,0]=q[:,0] if s>0 else 761-q[:,0];cv2.fillPoly(au,[q.reshape(-1,1,2)],1)
    w=waesche(F,g);H=al&~w&(au==0);oben=w.copy();oben[650:]=0;Hh=(Fh[...,3]>150)&~oben&(au==0)&~waesche(Fh,g)
    yy,xx=np.mgrid[:1600,:768];L=np.zeros(al.shape,np.uint8);lauf=lambda y:[(p,q) for p,q in np.where(np.diff(np.r_[0,al[y].astype(int),0]))[0].reshape(-1,2) if q-p>4]
    ac=next(y for y in range(480,640) if len(lauf(y))>=3);xi=lauf(ac)[0][1];hals=min(range(330,430),key=lambda y:al[y].sum());schritt=next(y for y in range(780,900) if len([1 for p,q in lauf(y) if p>230 and q<531])>=2)
    L[al]=2;L[al&(yy<hals)]=1;L[al&(yy>=schritt)&(xx<381)]=5;L[al&(yy>=schritt)&(xx>=381)]=6
    arm=np.zeros(al.shape,bool)
    for y in range(ac,1100):
        r=lauf(y);n=[(p,q) for p,q in r if q<(xi+12 if y<700 else 262 if y<985 else 0) and p<250]
        for p,q in n:arm[y,p:q]=1
    n,l,st,_=cv2.connectedComponentsWithStats(arm.astype(np.uint8),connectivity=8);arm=l==(1+np.argmax(st[1:,4]))
    arm|=al&(yy<ac)&(yy>hals+30)&(xx<xi-(ac-yy)*.06);L[arm]=3;L[arm[:,::-1][:,np.minimum(np.arange(768)+6,767)]&al]=4      # Mitte 381: gespiegelt um 761
    print(g,'Achsel',ac,xi,'Hals',hals,'Schritt',schritt,[int((L==i).sum()) for i in range(7)])
    schreib(f'tatmask-{g}',H);schreib(f'tatmask-{g}-h',Hh)
    for i,t in enumerate(TE,1):
        m=L==i
        if t=='rumpf':m=m&(yy>=630);schreib(f'tatreg-{g}-{t}-h',m&Hh)
        schreib(f'tatreg-{g}-{t}',m&H)
    K=cv2.resize(L,(192,400),interpolation=cv2.INTER_NEAREST)
    d,ix=cv2.distanceTransformWithLabels((K==0).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);v=np.zeros(ix.max()+1,np.uint8);v[ix[K>0]]=K[K>0];K=np.where(d<8,v[ix],0)      # knapp daneben zählt noch
    cv2.imwrite(f'{R}/pwa/px/tatreg-{g}.png',np.dstack([K*40]*3))
