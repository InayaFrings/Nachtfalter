"""Schlauere Tattoo-Flächen (01.01.2027, Inaya: „hautfarbener Kranz ums Auge“, „Hals vom Kopf abtrennen“, „an der Schulter dürfen die Ränder zum Dekolleté nicht weggeschnitten werden“).
   NACH tatmaske.py bzw. nach jeder Änderung an den Figuren laufen lassen:  python tatzonen.py <repo>
   Auge: frei bleibt nur, was wirklich Auge oder Wimper ist (am Bild erkannt), nicht mehr ein Vieleck darum. Kieferlinie trennt Gesicht und Hals.
   Zonen (welche gilt, sagt die Mitte des Tattoos): kopf = Gesicht, Ohren, Kopfhaut | ohnekopf = Hals, Schultern, Brust, Dekolleté samt Oberarmen | rumpf = Bauch und Brust | arml/armr = Arm samt Schulter bis ins Dekolleté | beinl/beinr = Bein samt Hüfte
   -> pwa/px/tatmask-<g>[-h].png, tatreg-<g>-<zone>[-h].png, Karte tatreg-<g>.png (192 x 400, Wert = Nr. x 40)"""
import sys,cv2,numpy as np
R=sys.argv[1]+'/pwa/px/'
AUGE=np.array([[311,249],[320,246],[331,244],[350,244],[357,250],[364,262],[364,268],[341,270],[326,269],[316,261]])
KIEFER=dict(frau=[(290,290),(301,302),(311,306),(317,318),(322,326),(330,335),(340,344),(350,351),(360,358),(366,361),(370,364),(381,364)],mann=[(290,291),(302,304),(312,306),(317,318),(322,325),(330,337),(340,345),(348,350),(356,356),(366,362),(372,364),(381,364)])
lies=lambda n:cv2.imread(R+n,-1)
def schreib(n,m):
    q=np.zeros(m.shape+(4,),np.uint8);q[m]=(255,255,255,255);cv2.imwrite(R+n,q)
yy,xx=np.mgrid[:1600,:768]
for g in('frau','mann'):
    F=lies(g+'.webp').astype(float);al=F[...,3]>150;H=lies(f'tatmask-{g}.png')[...,3]>128;Hh=lies(f'tatmask-{g}-h.png')[...,3]>128
    B={}
    # Auge am Bild: dunkel (Wimpern, Iris) oder entsättigt (Augapfel)
    poly=np.zeros(al.shape,np.uint8)
    for s in(1,-1):q=AUGE.copy();q[:,0]=q[:,0] if s>0 else 761-q[:,0];cv2.fillPoly(poly,[q.reshape(-1,1,2)],1)
    lum=F[...,:3]@np.array([.11,.59,.3]);sat=F[...,2]-F[...,0];hl=np.median(lum[280:300,330:360]);hs=np.median(sat[280:300,330:360])
    e=(poly>0)&((lum<hl*.56)|(sat<hs*.42));e=cv2.morphologyEx(e.astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
    n,l,st,_=cv2.connectedComponentsWithStats(e,connectivity=8);e=np.isin(l,[i for i in range(1,n) if st[i,4]>120])
    for c in cv2.findContours(e.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0]:
        t=np.zeros(al.shape,np.uint8);cv2.drawContours(t,[c],-1,1,-1);e|=t>0
    zu=(yy>225)&(yy<290)&al;H|=zu;Hh|=zu;H&=~e;Hh&=~e
    schritt0=next(y for y in range(760,950) if not al[y,381]);k=KIEFER[g];x=np.minimum(np.arange(768),761-np.arange(768));kl=np.interp(x,[p[0] for p in k],[p[1]/1.04+1.5 for p in k]);kopf=(yy<=kl[None])&(yy<355)
    ac=next(y for y in range(470,640) if (np.diff(np.r_[0,al[y].astype(int),0])!=0).sum()>=6);L=np.zeros(al.shape,np.uint8);L[al]=2
    # Arme neu: ab der Achsel die äußersten Stücke je Reihe (die alten Flächen hatten am Unterarm eine Lücke), darüber schräg zur Schulter
    A=np.zeros(al.shape,bool)
    for y in range(ac,1120):
        r=[(p,q) for p,q in np.where(np.diff(np.r_[0,al[y].astype(int),0]))[0].reshape(-1,2) if q-p>3];li=[t for t in r if t[1]<381 and not t[0]<=381<t[1]]
        n=1 if y<schritt0 else 2
        if len(li)>=n and li[0][1]<300:A[y,li[0][0]:li[0][1]]=1
    xi=int(np.where(A[ac])[0].max()) if A[ac].any() else 290;A|=al&(yy<ac)&(yy>395)&(xx<xi-(ac-yy)*.06)
    B['arml']=A;B['armr']=A[:,np.clip(761-np.arange(768),0,767)]&al
    hand=al&(yy>=schritt0)&(yy<1100);B['arml']|=hand&(xx<238);B['armr']|=hand&(xx>523)
    arm=B['arml']|B['armr'];bein=al&~arm&(yy>=schritt0);B['beinl']=bein&(xx<381);B['beinr']=bein&(xx>=381)
    schritt=schritt0;oben=yy<ac+6;rumpf=~kopf&~arm&~bein&(yy<schritt+40)
    Z=dict(kopf=kopf,ohnekopf=~kopf&(~arm|(yy<ac+260))&(yy<schritt),rumpf=rumpf)
    for s,t in((-1,'arml'),(1,'armr')):Z[t]=B[t]|~kopf&oben&((xx-381)*s>-20)
    for s,t in((-1,'beinl'),(1,'beinr')):Z[t]=B[t]|rumpf&(yy>schritt-170)&((xx-381)*s>=-2)
    for t,m in Z.items():
        schreib(f'tatreg-{g}-{t}.png',m&H)
        schreib(f'tatreg-{g}-{t}-h.png',m&Hh)
    schreib(f'tatmask-{g}.png',H);schreib(f'tatmask-{g}-h.png',Hh)
    for i,m in((1,kopf&al),(3,B['arml']&(yy>=ac-8)),(4,B['armr']&(yy>=ac-8)),(5,B['beinl']),(6,B['beinr']),(7,al&~kopf&(yy<628)&~(arm&(yy>=ac-8)))):L[m]=i
    # eigene Zahl nur 1..6 in der Karte (älterer Code kennt 7 nicht): 7 wird zu 2, die App nimmt dort über die Höhe „ohnekopf“
    L[L==7]=2;K=cv2.resize(L,(192,400),interpolation=cv2.INTER_NEAREST);d,ix=cv2.distanceTransformWithLabels((K==0).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);v=np.zeros(ix.max()+1,np.uint8);v[ix[K>0]]=K[K>0];K=np.where(d<8,v[ix],0);cv2.imwrite(R+f'tatreg-{g}.png',np.dstack([K*40]*3))
    print(g,'Achsel',ac,'Schritt',schritt,'Auge',int(e.sum()),'Kopf',int((kopf&al).sum()))
