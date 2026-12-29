"""(29.12.2026, Inaya: „ganz normale Avatare, leichte Pixelung, Umrandung etwas heller, Form original, an den Enden nicht kantig“)
Originalfigur aus pwa/av2 -> gleiche Form in feinen Kästchen, Linien in dunklem Hautton, weiche Kanten.
python leicht.py <ordner pwa/av2> <zielordner> <kästchen in Figur-Punkten: 3 = A, 4 = B, 43 = C (Fläche 4, Außenkontur 3)>"""
import cv2,numpy as np,sys,os
import form
TON={'':'8a6a65','-normal':'9a6448','-gebraeunt':'82492a','-dunkel':'452214'}   # Linie: dunkle Version der Hautfarbe
KD={'frau':0,'mann':-20}
RAST=(np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]],np.float32)/16-.47)
ACHSE={'frau':[(0,377),(285,377.5),(335,380.3),(360,381),(415,381.3),(480,383.5),(560,385.5),(700,386.5),(1000,387),(1700,387.5)],'mann':[(0,376),(350,376.5),(390,378),(470,379),(600,380.5),(1000,381),(1700,381)]}   # Mittellinie der Originalfigur, Zeile -> x
MITTE={'frau':[(300,332,380.5),(336,366,380.5)],'mann':[(280,312,376.8),(316,346,377.4)]}   # Nase und Mund: Zeilen und eigene Mitte
KOPF={'frau':372,'mann':352}
def gleich(v,g):
    """Beide Seiten genau gleich: an der Mittellinie gespiegelt und die Mittellinie gerade auf x=384 gelegt; Kopf aus der rechten, Körper aus der linken Hälfte, mit weichem Übergang am Hals"""
    H,W=v.shape[:2];y=np.arange(H,dtype=np.float32);k=np.array(ACHSE[g],np.float32);ax=np.interp(y,k[:,0],k[:,1]);ax=cv2.GaussianBlur(ax.reshape(-1,1),(1,0) if 0 else (1,81),18,borderType=cv2.BORDER_REPLICATE).ravel()
    X=np.arange(768,dtype=np.float32)-383.5;q=np.abs(X)[None,:].repeat(H,0);Y=y[:,None].repeat(768,1);p=v.copy();p[...,:3]*=p[...,3:]/255
    def halb(r):
        ver=np.zeros((H,768),np.float32)
        for a,b,c in MITTE[g]:
            f=np.clip(np.minimum(y-a+8,b+8-y)/8,0,1)[:,None]*np.clip((70-q)/40,0,1);ver+=f*(c-ax[:,None])
        return cv2.remap(p,(ax[:,None]+r*q+ver).astype(np.float32),Y,cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT)
    t=np.clip((Y-KOPF[g]-6)/24,0,1)[...,None];o=halb(1)*(1-t)+halb(-1)*t;o=o.clip(0,255);o[...,:3]=(o[...,:3]*255/np.maximum(o[...,3:],1)).clip(0,255);return o
def stoffmaske(p):
    """Unterwäsche an der blassen Fassung: große dunkle Flächen, keine Linien"""
    v=p;d=((v[...,:3].mean(2)<120)&(v[...,3]>120)).astype(np.uint8);d[:470]=0;d[900:]=0
    d=cv2.morphologyEx(d,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8));k=cv2.erode(d,np.ones((15,15),np.uint8));n,l,s,_=cv2.connectedComponentsWithStats(k);k=np.isin(l,[i for i in range(1,n) if s[i,4]>1500]).astype(np.uint8)
    k=cv2.morphologyEx(cv2.dilate(k,np.ones((21,21),np.uint8)),cv2.MORPH_CLOSE,np.ones((25,25),np.uint8));return (k>0)&(cv2.dilate(d,np.ones((9,9),np.uint8))>0)&(v[...,:3].mean(2)<170)
def heller(v,g,t,st):
    """dunkle Linien in der Haut werden zum dunklen Hautton, Augen, Brauen, Nase und Mund bleiben"""
    c=v[...,:3];F=v[...,3]>8;L=c.mean(2);H,W=L.shape;Y,X=np.mgrid[0:H,0:W];d=KD[g];K=np.array([int(TON[t][i:i+2],16) for i in(4,2,0)],np.float32);haut=np.median(c[190+d:230+d,340:420].reshape(-1,3),0)
    ges=np.zeros((H,W),np.uint8);
    for x in((328.5,438.5) if g=='frau' else (328,439)):cv2.ellipse(ges,(int(round(x)),278+d),(37 if g=='frau' else 32,36),0,0,360,1,-1)
    cv2.rectangle(ges,(255,222+d),(505,262+d),1,-1);cv2.rectangle(ges,(345,300+d),(412,362+d),1,-1)
    rand=cv2.erode((v[...,3]>120).astype(np.uint8),np.ones((13,13),np.uint8),borderValue=0)==0
    w=np.clip((L-14)/(haut.mean()*.80-14),0,1)[...,None];neu=K*(1-w)+(K*.25+haut*.75)*w;m=F&~st&~((ges>0)&~rand)&(L<haut.mean()*.80);c[m]=neu[m]
    s=F&st;c[s]=c[s]*.86+np.array([33,29,31]);return v
ARM={495:287,503:290,510:292,517:292.8,530:292.4,545:291.8,560:291,575:290,590:288.3,605:286,620:283.2,632:280.8,644:279,656:277.6,668:277,680:276.8,692:276,704:273.6}   # innere Armlinie der Frau (linke Hälfte), Zeile -> x
def achsel(v,t,st):
    """Eine einzige saubere Linie von der Achselfalte am Top entlang bis in den Arm (Inaya: „Innenarme am Dekolleté säubern“)"""
    c=v[...,:3];K=np.array([int(TON[t][i:i+2],16) for i in(4,2,0)],np.float32);haut=np.median(c[190:230,340:420].reshape(-1,3),0);Y,X=np.mgrid[0:v.shape[0],0:768];lx=form.bogen(ARM,np.clip(np.arange(v.shape[0]),495,704))[:,None]
    # alte Falte und Stoffreste links der Linie werden Haut
    m=((Y>482)&(Y<528)&(X>272)&(X<304)&~st&(c.mean(2)<haut.mean()*.95))|((Y>=516)&(Y<=690)&(X>np.where(Y<630,270,lx-8))&(X<lx+.5)&(c.mean(2)<haut.mean()*.90))
    w=cv2.GaussianBlur((~m&~st&(v[...,3]>200)).astype(np.float32),(0,0),5);g=cv2.GaussianBlur(c*(~m&~st&(v[...,3]>200))[...,None].astype(np.float32),(0,0),5)/np.maximum(w,1e-3)[...,None];ok=m&(w>.02);c[ok]=g[ok];v[...,3][m&(X<lx)]=255
    weg=(Y>=556)&(Y<=634)&(X>lx+1)&(X<lx+16)&~st;bk=form.bogen({556:287,562:291.5,568:295.5,574:300,580:304,588:307},np.clip(np.arange(v.shape[0]),556,588))[:,None];weg|=(Y>=558)&(Y<=588)&(X>lx+1)&(X<bk);v[...,3][weg]=0 # Beule unter dem Top weg: rechts der Linie ist Luft
    # weicher Schatten, dann die Linie, die spitz beginnt
    d=np.abs(X-lx);b=np.interp(Y,[495,512,520,704],[.5,1.9,2.1,2.1]);n=(Y>=495)&(Y<=702);sch=np.clip(1-(lx-X)/11,0,1)*(X<=lx)*n*np.interp(Y,[495,520,590,630],[.3,1,1,.1])*.13;c*=(1-sch*(~st))[...,None]
    a=(np.clip(b-d+.5,0,1)*n*np.interp(Y,[495,506,686,702],[.55,1,1,0]))[...,None];c[:]=c*(1-a)+K*a;v[...,3]=np.maximum(v[...,3],a[...,0]*255);return v
def pixel(v,n):
    """in Kästchen: Farbe gemittelt (Linien zählen etwas mehr), Rand mit weichen Zwischenstufen"""
    r=-(-384//n);H,W=v.shape[0]//n*n,2*r*n;v=np.pad(v[:H],((0,0),((W-768)//2,)*2,(0,0)));a=v[...,3:]/255;h,w=H//n,W//n
    b=lambda q:q.reshape(h,n,w,n,-1).mean((1,3));A=b(a);m=b(v[...,:3]*a)/np.maximum(A,1e-3);G=np.repeat(np.repeat(cv2.GaussianBlur(m,(3,3),.7),n,0),n,1);g=a*(np.sqrt(((v[...,:3]-G)**2).sum(2,keepdims=True))/300+.35)
    c=b(v[...,:3]*g)/np.maximum(b(g),1e-4);y,x=np.mgrid[0:h,0:w];x=np.minimum(x,w-1-x);c=c+(RAST[y%4,x%4]*5)[...,None]*(c.mean(2,keepdims=True)>90);l=c.mean(2,keepdims=True);c=np.where((l<135)&(np.ptp(c,2)[...,None]<16),l+(c-l)*.25,c);c=np.round(c/6)*6
    A=np.round(A*4)/4;A[A<.2]=0;o=np.dstack([c,A*255]).clip(0,255).astype(np.uint8);o[:,w//2:]=o[:,:w//2][:,::-1];return o
def kontur(o,t,st,n,haut):
    """Außenlinie etwas gleichmäßiger, ohne die weichen Randstufen zu verlieren (ganz gleichmäßig wirkte sie kantig). Stoff bleibt"""
    K=np.array([int(TON[t][i:i+2],16) for i in(4,2,0)],np.float32);o=o.astype(np.float32);A=o[...,3]/255;S=A>=.5;K4=np.array([[0,1,0],[1,1,1],[0,1,0]],np.uint8);er=lambda q:cv2.erode(q.astype(np.uint8),K4,borderValue=0)>0
    e1=er(S);e2=er(e1);r=(o.shape[1]*n-768)//2;q=np.pad(st.astype(np.float32),((0,0),(r,r)))[:o.shape[0]*n];q=q.reshape(o.shape[0],n,o.shape[1],n).mean((1,3))>.4
    a=S&~e1&~q;o[a,:3]=o[a,:3]*.6+K*.4;b=e1&~e2&~q;L=o[...,:3].mean(2);b&=L<haut.mean()*.88;o[b,:3]+=(haut-o[b,:3])*.15;return o.clip(0,255).astype(np.uint8)
def misch(v,t,st,innen=4,aussen=3):
    """Fläche in größeren Kästchen (B), Außenkontur in feineren (A). Ausgabe in Figur-Punkten, 768 breit"""
    gr=lambda q,n:np.repeat(np.repeat(q,n,0),n,1)
    def mitte(q):
        r=(q.shape[1]-768)//2;q=q[:1600,r:r+768] if r>=0 else q;return np.pad(q,((0,1600-q.shape[0]),(0,0),(0,0)))
    B=mitte(gr(pixel(v,innen),innen)).astype(np.float32);haut=np.median(v[180:220,340:420,:3].reshape(-1,3),0);A=mitte(gr(kontur(pixel(v,aussen),t,st,aussen,haut),aussen)).astype(np.float32)
    a=(v[:1600,:,3]>127).astype(np.uint8);d=cv2.distanceTransform(np.pad(a,1),cv2.DIST_L2,5)[1:-1,1:-1]
    k=((d<7).astype(np.float32));H,W=k.shape;h=H//aussen*aussen;kk=np.zeros_like(k);r=(-(-384//aussen)*aussen-384);z=np.pad(k[:h],((0,0),(r,r)));z=z.reshape(h//aussen,aussen,-1,aussen).mean((1,3))>.34;z=np.repeat(np.repeat(z,aussen,0),aussen,1)[:,r:r+768];kk[:h]=z;kk[h:]=1
    o=np.where(kk[...,None]>0,A,B);o=o.clip(0,255).astype(np.uint8);o[:,384:]=o[:,:384][:,::-1];return o
if __name__=='__main__':
    q,z,n=sys.argv[1],sys.argv[2],int(sys.argv[3]);os.makedirs(z,exist_ok=True)
    for g in KD:
        L=lambda t:gleich(cv2.imread(f'{q}/{g}{t}.webp',-1).astype(np.float32),g);st=stoffmaske(L(''))
        for t in TON:
            v=heller(L(t),g,t,st);v=achsel(v,t,st) if g=='frau' else v
            cv2.imwrite(f'{z}/{g}{t}.png',pixel(v,n) if n<10 else misch(v,t,st,n//10,n%10))
