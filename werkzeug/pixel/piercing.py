"""Piercings in Pixeln (29.12.2026, Wunsch: „alle wieder in den Shop, aber pixelig, Position gleich“). 1 Kästchen = 1,5 Figur-Punkte.
Die Stelle jedes Piercings wird aus dem alten, glatten Bild gemessen (stellen), darauf kommt ein von Hand gesetztes Pixelbild. Ringe, Stäbe und Tunnel ohne eigenes Bild rechnet rein() sauber um.
Zeichen: # dunkle Kante, d Schatten, m Mitte, l hell, w Glanz, s weicher Rand | Stein: W L D K | . leer. Steine (Großbuchstaben) kommen in die Ebene ml und färben sich nicht mit."""
import cv2,numpy as np,re
F={'#':(38,36,42,255),'d':(92,90,100,255),'m':(138,137,148,255),'l':(196,196,206,255),'w':(250,250,253,255),'s':(60,40,40,120),'W':(255,255,255,255),'L':(214,220,232,255),'D':(150,158,178,255),'K':(84,90,112,255),'b':(16,14,18,255)}
Z=lambda s:s.split()
B={
'k3':Z('.d. dw# .#.'),'k4':Z('.dd. dwld dlm# .##.'),'k5':Z('.ddd. dwwld dwlm# dlmm# .d##.'),'k6':Z('.dddd. dwwlld dwwlm# dwllm# dllmm# .d###.'),
'g3':Z('.d. dW# .#.'),'g4':Z('.dd. dWLd dKW# .##.'),'g5':Z('.ddd. dWLWd dLWK# dWKL# .d##.'),'g6':Z('.dddd. dWLWDd dLWWK# dWWLK# dDKLL# .d###.'),
'h7':Z('.dd.dd. dwldwld dwwllm# dwlllm# .dllm#. ..dm#.. ...#...'),'h6':Z('.d..d. dwddld dwllm# dlllm# .dlm#. ..##..'),'h5':Z('dd.dd dwdl# dwlm# .dl#. ..#..'),'h8':Z('.dd..dd. dwwddwld dwwwllm# dwwlllm# .dwllm#. ..dlm#.. ...##...'),
'H7':Z('.dd.dd. dWLdWLd dWWLDK# dLWWLD# .dLWK#. ..dD#.. ...#...'),'H6':Z('.d..d. dWddLd dWWLK# dLWLD# .dLK#. ..##..'),'H5':Z('dd.dd dWdL# dWWK# .dL#. ..#..'),'H8':Z('.dd..dd. dWLddWLd dWWLLWK# dLWWWLD# .dLWWK#. ..dLD#.. ...##...'),
's7':Z('...d... ..dwd.. dddwd## dwwwll# .dwlm#. .dl#m#. .##.##.'),'s5':Z('..d.. .dwd. dwwl# .dlm. d#.##'),
'kr':Z('..ddd.. ..dw#.. dddw### dwwwll# d##w### ..dw#.. ..dl#.. ..dl#.. ..###..'),'kr6':Z('...dd... ..dwl#.. dddwl### dwwwlll# d##wl### ..dwl#.. ..dwl#.. ..dlm#.. ..dlm#.. ...##...'),
't5':Z('..d.. .dWd. .dLd. dWLLd dLWK# dLKD# .d##.'),'t6':Z('..dd.. ..WL.. .dWLd. .dWLd. dWLLDd dLWLK# dLLKD# .d###.'),
'v5':Z('.ddd. dwwl# dwlm# dllm# .dm#. ..#..'),'v4':Z('.dd. dwl# dlm# dmm# .##.'),
'a5':Z('.ddd. dwwl# dwlm# .dlm# ...##'),'a4':Z('.dd. dwl# dlm# .dm# ..##'),'a6':Z('.ddd.. dwwl#. dwllm# dllmm# .dmm## ....##'),
'r7':Z('dd..... dwwdd.. dwwllld dlm##.. ##.....'),'ho':Z('...d. ..dl# ..dl# .dwl# .dww# dwwm# ddd##'),'hm':Z('ddddd.. dwwwlld dwll##. dl##... ##.....'),'hu':Z('dd..... dwdd... dwwwdd. dwlllld #####..'),'r5':Z('d.... dwdd. dlll# ##...'),
'o5':Z('..d.. .dw#. .dw#. dwwl# dwlm# d####'),'u5':Z('ddddd dwwl# dwlm# .dl#. .dm#. ..#..'),'o4':Z('.dd. .wl. .wl. dwl# dlm# d###'),'u4':Z('dddd dwl# dwl# .wm. .lm. .##.'),
'f12':Z('#...d..d...# d#..dwwd..#d dw##wwll##ld dwwwwllllmm# #lldllllmdm# .#d.#lm#.d#. .....##.....'),'f9':Z('#..d.d..# dd#dwd#dd dwwwwlll# #d#wll#d# ...#m#...'),'f7':Z('#.d.d.# d#dwd#d dwwwll# #.#l#.#'),
'mo':Z('.ddd dwd. dw.. dwld .###'),'mo9':Z('..dddd... .dwwd.... dwwd..... dwl...d.. dwl..dwd. dwld..d.. dwlld...d .dlllddd. ..####...'),
'nr':Z('.ddd.. dwwld. ...dld ....wd ....wd ....ld d..dmd dwllm# .####.'),'nrg':Z('.ddd.. dWKWd. ...dKd ....Wd ....Kd ....Wd d..dKd dWKWK# .####.'),
'lr':Z('.##. swms swls swls swls swms slms .ss.'),'sr':Z('##.. .dwd ..wd ..ld ..ld .sld .dmd s##.'),
'br':Z('ddd... .dwld. ...wld ....wd ....wd ....wd ....ld ....ld ....ld ...wld .dlmd. ddd...'),
'ri':Z('#d......d# dw......ld dw......l# dw......l# dwl....lm# .dwwllmm#. ..d####...'.replace('d####...','d####...')),
'ro':Z('#d..d# dw..l# dw..l# dwddl# .dmm#.'),'da':Z('..ddd.. .dwwld. dwd..## dw..... dwd..d# .dwllm# ..####.'),
'q12':Z('..d#....#d.. ..dw....l#.. ..dw....l#.. ddddd..ddddd dwwl#..dwwl# .dw#....dw#. ..#......#..'),'qk':Z('..d#....#d.. ..dw....l#.. ..dw....l#.. .ddd....ddd. dwwl#..dwwl# dwll#..dwll# dlmm#..dlmm# .d##....d##.'),
'qd':Z('d#.d#..#d.#d dw.dw..l#.l# dw.dw..l#.l# dw.dwwll#.l# dw..d###..l# dwl......lm# .dwwwlllmm#. ..d######...'.replace('######...','#######.')),
'qs':Z('..#d......d#.. ..dw......ld.. dddw......l### ..dwl....lm#.. ...dwwllmm#... ..dw##wl##l#.. .d#...wl...##. ......##......'),
'qg':Z('#d......d# dw......ld dW......W# dK......K# dWK....KW# .dWKWWKW#. ..d#####..'),
'T5':Z('.www. wwwww wbwbw wwwww .wbw.'),'T9':Z('.wwwww. wwwwwwl wbbwbbl wbbwbbl wwwbwll .wwwll. .wbwbl.'),
'G5':Z('.www. wbwbw wwwww wwwww w.w.w'),'G9':Z('..www.. .wwwww. wwbwbwl wwbwbwl wwwwwll wwwwwll w.wlw.l'),
'E5':Z('ww.ww wwwwl wwwll .wll. ..l..'),'E9':Z('.ww.ww. wwwwwww wwwwwwl wwwwwll .wwwll. ..wll.. ...l...'),
'X5':Z('w...w wwdwl w...l'),'X9':Z('ww...ww wwwdwwl www#wll wwwdwll ww...ll'),
'S5':Z('..d.. .dwd. dwwld .dld. d.d.d'),'S9':Z('...d... ..dwd.. dddwddd dwwwlld .dwlld. .dldld. .dd.dd.'),
'SCH':Z('d...d dd#dd d...d'),
'T13':Z('...wwwwwww... ..wwwwwwwww.. .wwwwwwwwwww. wwwwwwwwwwwwl wwwwwwwwwwwwl wwbbbwwwbbbwl wwbbbbwbbbbwl wwbbbwwwbbbll .wwwwwbwwwll. ..wwwbbbwll.. ...wwwwwll... ...wbwbwbl... ...wbwbwbl...'),
'G13':Z('....wwwww.... ..wwwwwwwww.. .wwwwwwwwwww. .wwwwwwwwwwl. .wwbbwwwbbwl. .wwbbwwwbbwl. .wwbbwwwbbwl. .wwwwwwwwwwl. .wwwwwbwwwll. .wwwwwwwwwll. .wwwwwwwwwll. .wwwwwwwwlll. .ww..www..ll.'),
'E13':Z('..www...www.. .wwwww.wwwww. wwwwwwwwwwwww wwwwwwwwwwwwl wwwwwwwwwwwll .wwwwwwwwwll. ..wwwwwwwll.. ...wwwwwll... ....wwwll.... .....wll..... ......l......'),
'X13':Z('ww.........ww wwww.....wwww wwwww...wwwwl wwwwwdddwwwwl wwwwwdwdwwwll wwwwwdddwwlll wwww.w.l.llll ww..ww.ll..ll ...ww...ll...'),
'S13':Z('......ddd...... ......dwd...... .....dwwwd..... .....dwwwd..... ddddddwwwdddddd dwwwwwwwwwwwwld .ddwwwwwwwwwdd. ...dwwwwwwwd... ...dwwwwwwld... ..dwwwwwwwlld.. ..dwwwdddwwld.. ..dwdd...ddld.. ..dd.......dd..'),
'P17':Z('......d.d...... dd....dwd....dd dwd..dwwwd..dld dwwddwbwbwddlld dwwwwwwwwllllmd dwwwwwwwlllllmd dwdwwdwwldlldmd dd.dd.dwld.dd.d .......dd......'),
}
def netz(a,cr,g,seite,sub=6,rand=12):
    """wie fein.netz, aber der weiche Schatten der glatten Zeichnung fällt vorher weg"""
    import fein
    a=a.copy();a[...,3]=np.where(a[...,3]>150,255,0);return fein.netz(a,cr,g,1.5,seite,sub,rand)
class Blatt:
    def __init__(s,x0,y0,w,h):s.x0,s.y0=x0,y0;s.e={k:np.zeros((h,w,4),np.float32) for k in('','ml','hb')}
    def set(s,x,y,f,l=''):
        x-=s.x0;y-=s.y0;e=s.e[l]
        if 0<=x<e.shape[1] and 0<=y<e.shape[0]:e[y,x]=f
    def bild(s,n,cx,cy,sp=0,l='',ml=True):
        """Pixelbild n mit der Mitte auf (cx,cy), sp=1 gespiegelt"""
        q=B[n] if isinstance(n,str) else n;h,w=len(q),max(map(len,q));x=int(np.floor(cx-w/2+.5));y=int(np.floor(cy-h/2+.5))
        if sp:x=int(np.ceil(cx-w/2-.5))
        for j,r in enumerate(q):
            for i,c in enumerate(r):
                if c in F:s.set(x+(w-1-i if sp else i),y+j,(*F[c][:3][::-1],F[c][3]),'ml' if c.isupper() and ml and l=='' else l)
def stellen(A,i0,j0,n=0,ab=.4):
    N,L,st,ce=cv2.connectedComponentsWithStats((A>ab).astype(np.uint8),connectivity=8);R=[]
    for i in range(1,N):
        m=L==i;w=A[m];yy,xx=np.nonzero(m);R.append((float((xx*w).sum()/w.sum()+i0+.5),float((yy*w).sum()/w.sum()+j0+.5),float(w.sum())))
    R.sort(key=lambda r:-r[2]);R=R[:n] if n else [r for r in R if r[2]>1.5];return sorted(R,key=lambda r:(r[1],r[0]))
def rein(b,c,A,i0,j0,l='',ab=.42,kante=True):
    """glatte Zeichnung in klare Stufen: Helligkeit gestreckt auf fünf Töne, dunkle Kante unten rechts"""
    m=A>ab;h=c.mean(-1)
    if not m.any():return
    lo,hi=np.percentile(h[m],[6,94]);t=np.clip((h-lo)/max(hi-lo,1),0,1);T='#dmlw'
    for y,x in zip(*np.nonzero(m)):
        k=T[int(np.clip(t[y,x]*5,0,4))]
        if kante and k=='#':k='d'
        b.set(x+i0,y+j0,(*F[k][:3][::-1],255),l)
    if kante:
        M=np.pad(m,1);K=~M&(np.roll(M,1,0)|np.roll(M,1,1)|np.roll(np.roll(M,1,0),1,1))
        for y,x in zip(*np.nonzero(K)):b.set(x-1+i0,y-1+j0,(*F['#'][:3][::-1],255),l)
def kette(b,P,stark=1):
    """Glieder entlang der Punkte P: hell, hell, dunkel im Wechsel, darunter eine dunkle Kante"""
    P=np.array(P,float);d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];n=int(d[-1]/.5);alt=None;i=0
    for t in np.linspace(0,d[-1],n+1):
        x,y=int(np.floor(np.interp(t,d,P[:,0]))),int(np.floor(np.interp(t,d,P[:,1])))
        if (x,y)==alt:continue
        alt=(x,y);k='wl#'[i%3];i+=1;b.set(x,y,(*F[k][:3][::-1],255));
        if k!='#' and stark:b.set(x,y+1,(*F['d' if k=='w' else '#'][:3][::-1],255))
def versatz(hp,g):
    """so weit rückt die App die Haut-Grenze (sv2Weit/hpRueck in index.html)"""
    l=float(re.match(r'M(-?[\d.]+)',hp)[1])<381;return (5.1 if l else 7.4) if g=='mann' else (2.2 if l else 3.8)
def gebiet(p,d,ab=.5,s=8):
    """Pfad (nur M/L/H/V/Z) als Maske im 3-Punkte-Netz der Figur"""
    T=[];x=y=0
    for c,a,b_ in re.findall(r'([MLHV])(-?[\d.]+)(?:[ ,](-?[\d.]+))?',p):
        if c=='M':T.append([])
        if c in'ML':x,y=float(a),float(b_)
        elif c=='H':x=float(a)
        else:y=float(a)
        T[-1].append((x+d,y))
    m=np.zeros((210*s,256*s),np.uint8);cv2.fillPoly(m,[np.round(np.array(P)*s/3*16).astype(np.int32) for P in T],1,shift=4);return m.reshape(210,s,256,s).mean((1,3))>ab
def pfad(G,n,d):
    """Umriss einer Kästchen-Maske als Pfad, um d nach rechts gerückt"""
    G=np.pad(G,1);E={}
    for y,x in zip(*np.nonzero(G)):
        for ok,a,b_ in((G[y-1,x],(x,y),(x+1,y)),(G[y,x+1],(x+1,y),(x+1,y+1)),(G[y+1,x],(x+1,y+1),(x,y+1)),(G[y,x-1],(x,y+1),(x,y))):
            if not ok:E.setdefault(a,[]).append(b_)
    o=''
    while E:
        a=next(iter(E));K=[a]
        while a in E:
            b_=E[a].pop()
            if not E[a]:del E[a]
            a=b_;K.append(a)
        K=[k for i,k in enumerate(K[:-1]) if not(K[i-1 if i else -2][0]==k[0]==K[i+1][0] or K[i-1 if i else -2][1]==k[1]==K[i+1][1])]
        if len(K)>3:o+='M'+'L'.join(f'{(x-1)*n+d:.1f} {(y-1)*n:.4g}' for x,y in K)+'Z'
    return o
def spiegel(hp,g):
    """Haut-Grenze des linken Tunnels für das rechte Ohr (Figur ist um x = 381 gespiegelt)"""
    dl,dr=(5.1,7.4) if g=='mann' else (2.2,3.8);t=hp.split('|');p=lambda q:re.sub(r'([ML])(-?[\d.]+) ',lambda m:f'{m[1]}{762-(float(m[2])+dl)-dr:.1f} ',q);m=[float(v) for v in t[1].split()];x=m[4]+dl-m[0]*dl;m[4]=round(762*(1-m[0])-x-(dr-m[0]*dr),3);return '|'.join([p(t[0]),' '.join(f'{v:g}' if i!=4 else f'{v:.2f}' for i,v in enumerate(m)),p(t[2]),p(t[3])])
def zeichne(name,g,lagen,seite,hp=None):
    """alle Ebenen eines Piercings. lagen = {'':(bild,cr),'ml':…,'hb':…}"""
    R={};X=[]
    for l,(p,cr) in lagen.items():
        a=cv2.imread(p,-1);R[l]=netz(a,cr,g,seite);c,A,i,j=R[l];X.append((i,j,i+A.shape[1],j+A.shape[0]))
    x0,y0,x1,y1=min(q[0] for q in X)-8,min(q[1] for q in X)-8,max(q[2] for q in X)+8,max(q[3] for q in X)+8;b=Blatt(x0,y0,x1-x0,y1-y0);U=np.zeros((y1-y0,x1-x0),np.float32)
    for l,(c,A,i,j) in R.items():
        if l!='hb':U[j-y0:j-y0+A.shape[0],i-x0:i-x0+A.shape[1]]=np.maximum(U[j-y0:j-y0+A.shape[0],i-x0:i-x0+A.shape[1]],A)
    n=re.sub(r' (links|rechts)$','',name);S=lambda k=0,ab=.4:stellen(U,x0,y0,k,ab);M=254.;h='ml' in lagen;st=lambda q,x,y,sp=0,l='':b.bild(q,x,y,sp,l,h)
    def paar(q,P=None,tausch=False):           # rechts zeichnen, links genau gespiegelt
        for x,y,_ in (P or S()):
            if x>M+1:st(q,x,y);st(q,2*M-x,y,1)
            elif abs(x-M)<=1:st(q,M,y)
    def rst(*L):
        for l in L or R:rein(b,*R[l],l=l)
    e=lambda s:n.endswith(s)
    if n in('Angelbites','Snakebites'):paar('k4')
    elif n in('Angelbites Glitzer','Snakebites Glitzer'):paar('g4')
    elif n=='Angelbites Stachel':paar(B['a4'][::-1])
    elif n=='Snakebites Stachel':paar('a4')
    elif n in('Dahlias','Dimples'):paar('k5')
    elif n in('Dahlias Glitzer','Dimples Glitzer'):paar('g5')
    elif n=='Dimples Herz':paar('H7')
    elif n=='Dahlias Stachel':paar('a5')
    elif n=='Dimples Stachel':paar('a6')
    elif n=='Snakebites Ringe':paar('sr')
    elif n.startswith('Bridge'):paar({'Bridge':'k5','Bridge Glitzer':'g5','Bridge Stachel':'r7','Bridge Stern':'s7'}[n],S(2))
    elif n.startswith('Anti-Eyebrow'):
        P=sorted(S(2))
        for i,(x,y,_) in enumerate(P):st('r7' if e('Stachel') else 'g4' if e('Glitzer') else 'k4',x+((i or -1)*.6 if e('Stachel') else 0),y,1-i if e('Stachel') else 0)
    elif n=='Dermal Trio':
        for x,y,q in S(3):st('g5' if q==max(v[2] for v in S(3)) else 'g4',x,y)
    elif re.match('Dermal|Clown Eye|Monroe|Side Labret|Medusa|Labret|Tragus',n) and not e('Ring'):
        a=re.sub('^(Dermal|Clown Eye|Monroe|Side Labret|Medusa|Labret|Tragus) ?','',n);gr=bool(re.match('Dermal|Clown',n));mi=bool(re.match('Medusa|Labret',n));x,y,_=S(1)[0];x=M if mi else x
        st({'':'k5' if gr else 'k4','Glitzer':('t5' if n.startswith('Clown') else 'g5') if gr else 'g4','Herz':'H7' if gr else 'H6' if mi else 'H5','Stern':'s5','Kreuz':'kr','Stachel':'v5' if gr else 'v4' if mi else 'a4'}[a],x,y)
    elif n=='Conch Glitzer':st('g5',*S(1)[0][:2])
    elif n=='Daith Herz':st('H7',*S(1)[0][:2])
    elif n=='Daith Ring':st('da',*S(1)[0][:2])
    elif n=='Rook Ring':st('ro',*S(1)[0][:2])
    elif n=='Rook':
        P=S(2);st('k4',*P[0][:2]);st(['.d.','.w#','.l#'],P[1][0]+.5,P[1][1]-2);st('k4',P[1][0],P[1][1]+1)
    elif n in('Labret Ring',):st('lr',M,S(1)[0][1])
    elif n=='Side Labret Ring':st('sr',*S(1)[0][:2])
    elif n=='Spiderbites Ringe':
        x,y,_=S(1)[0];st('sr',x+1.6,y-1);st('sr',x-2.4,y+.6)
    elif n.startswith('Spiderbites'):
        for x,y,_ in S(2):st('a4' if e('Stachel') else 'g4' if e('Glitzer') else 'k4',x,y)
    elif n.startswith('Eyebrow'):
        if 'ring' in n.lower():
            x,y=np.average([p[:2] for p in S(2)],axis=0,weights=[p[2] for p in S(2)])
            if 'Doppel' in n:st('br',x-3,y);st('br',x+2,y)
            else:st('br',x-.6,y);st('k4',x+2,y)
        else:
            P=S(2)
            for i,(x,y,_) in enumerate(P):
                x=np.mean([p[0] for p in P])
                if e('Stachel'):st('u5' if i else 'o5',x,y)
                else:st('g5' if e('Glitzer') else 'k5',x,y);st(['m'],x,y-3 if i else y+3)
    elif n.startswith('Vertical Labret'):
        P=S(2,.5)
        for i,(x,y,_) in enumerate(P):
            if e('Stachel'):st('u4' if i else 'o4',M,y+(.5 if i else -.5))
            else:st('g4' if e('Glitzer') else 'k4',M,y)
    elif n.startswith('Nostril'):
        x,y,_=S(1)[0];a=n[8:]
        if 'ring' in a or a=='Ring':
            st('nrg' if a=='Glitzerring' else 'nr',x,y)
            if a=='Kugelring':st('k4',x-1,y+3.5)
        else:st({'':'k4','Fledermaus':'f7','Glitzer':'g4','Herz':'H5','Mond':'mo','Stachel':'r5','Stern':'s5'}[a],x+(.5 if a in('Stachel','Fledermaus') else 0),y)
    elif n.startswith('Septum'):
        yo=min(j+np.nonzero((A>.4).any(1))[0][0] for l,(c,A,i,j) in R.items() if (A>.4).any());a=n[7:]
        def oben(q,dy=0):st(q,M,yo+dy+len(B[q] if isinstance(q,str) else q)/2)
        if a=='':oben('q12')
        elif a=='Kugeln':oben('qk')
        elif a=='Doppelring':oben('qd')
        elif a=='Dornen':oben('qs')
        elif a=='Glitzer':oben('qg')
        else:
            oben('ri')
            if a=='Fledermaus':oben('f12',4)
            if a=='Herz':oben('H8',4)
            if a=='Tropfen':oben('t6',6)
            if a=='Kette':oben(Z('dwdwdwdw .w#w#w#. ..w#w#.. ...w#... ...##...'),6)
            if a=='Perlen':
                for x,y in((5.5,2),(5,5),(2.7,7.4)):st('k3',M+x,yo+y+.5);st('k3',M-x,yo+y+.5)
                st('k4',M,yo+8.4)
    elif n.startswith('Navel'):
        a=n[6:];P=S(0,.45);x=M;o=P[0][1];u=min(p[1] for p in P if p[1]>o+5)-0;uy=min(j+np.nonzero((A[int(o+4-j):]>.4).any(1))[0][0]+int(o+4-j) for l,(c,A,i,j) in R.items() if l=='');gl=a in('Glitzer','Ketten','Tropfen')
        st('g4' if gl else 'k4',x,o);st(['dw','dw','dl'],x,uy+1.5);y=uy+2
        if a in('','Glitzer'):st('g6' if gl else 'k6',x,y+3)
        elif a=='Herz':st('H8',x,y+3.5)
        elif a=='Stachel':st('dddd dwl# dwl# dwl# .wm. .wm. .lm. .##.'.split(),x,y+4)
        else:
            st('g6' if gl else 'k4',x,y+(3 if gl else 2));v=y+(6 if gl else 4)
            if a=='Fledermaus':st(['w#'],x,v+.5);st('f12',x,v+4)
            if a=='Kreuz':st(['w#'],x,v+.5);st('kr6',x,v+6)
            if a=='Mond':st(['w#'],x,v+.5);st('mo9',x-.4,v+5.5)
            if a=='Tropfen':st(['w#'],x,v+.5);st('t6',x,v+5)
            if a=='Ketten':
                kette(b,[(x-2.5,v-1),(x-3.5,v+5)],0);kette(b,[(x+1.6,v-1),(x+2.6,v+5)],0);kette(b,[(x-.6,v),(x-.6,v+8)],0);st('g3',x-3.4,v+6);st('g3',x+3.4,v+6);st('g4',x,v+9)
    elif n=='Nasenkette':
        c,A,i,j=R[''];K=[(q+i+.5,float((A[:,q]*np.arange(len(A))).sum()/A[:,q].sum())+j) for q in range(A.shape[1]) if A[:,q].max()>.3];xr=max(k[0] for k in K);xl=min(k[0] for k in K);K=[k for k in K if k[0]>xl+5 and k[0]<xr-1];K=[(x,float(np.interp(x,[q[0] for q in K[::4]],[q[1] for q in K[::4]]))) for x,_ in K];kette(b,K);st('nr',xl+3,K[0][1]-2);st('g5',*stellen(R['ml'][1],R['ml'][2],R['ml'][3],1)[0][:2])
    elif n=='Helix Kette':
        c,A,i,j=R[''];ys,xs=np.nonzero(A>.4);o=np.argmin(ys-xs);u=np.argmax(ys-xs);p=np.array([xs[o]+i-1.,ys[o]+j+2]);q=np.array([xs[u]+i+2.,ys[u]+j-2]);r=(q-p)[::-1]*np.array([-1,1]);r=r/np.hypot(*r);r=-r if (r[0]<0) else r
        for w in(1.5,6.5,11.5):
            m=(p+q)/2+r*w;T=np.linspace(0,1,40)[:,None];kette(b,(1-T)**2*p+2*T*(1-T)*m+T**2*q,0)
        st('k5',*p);st('k5',*q)
    elif n=='Helix Fledermaus':st('f9',*S(1)[0][:2])
    elif n in('Helix Glitzer','Helix Trio','Lobe Glitzer','Lobe Trio'):
        P=stellen(R[''][1],R[''][2],R[''][3],3,.3)
        for x,y,_ in P:st('g4' if e('Glitzer') else 'k4',x,y)
    elif n=='Helix Stacheln':
        # nach der Zeichnung der Ownerin: am Ohrrand angesetzt, oben nach oben, Mitte zur Seite, unten schräg nach unten
        for (x,y,_),(q_,dx,dy) in zip(S(3),(('ho',.6,-3.6),('hm',3.6,-.6),('hu',3.2,.7))):st(q_,x+dx,y+dy)
    elif n.startswith('Industrial'):
        c,A,i,j=R[''];ys,xs=np.nonzero(A>.4);o,u=np.argmin(ys),np.argmax(ys);P=[(xs[o]+i+.5,ys[o]+j+1.8),(xs[u]+i+.5,ys[u]+j-.8)]
        
        hA=R['hb'];T=np.linspace(0,1,160);hint=lambda x,y,Q:(0<=y-Q[3]<Q[1].shape[0] and 0<=x-Q[2]<Q[1].shape[1] and Q[1][y-Q[3],x-Q[2]])
        for dx,ch in((0,'w'),(1,'d')):
            for t in T:
                x,y=int(np.floor(P[0][0]+(P[1][0]-P[0][0])*t)),int(np.floor(P[0][1]+(P[1][1]-P[0][1])*t));l='hb' if hint(x,y,hA)>hint(x,y,R['']) else ''
                b.set(x+dx,y,(*F['l' if ch=='w' and t>.55 else ch][:3][::-1],255),l)
        q='g5' if e('Glitzer') else 'k5'
        if e('Stachel'):st('.ddd. dwwd. dwlm. .dlm# ...##'.split()[::-1] if 0 else Z('dd... dwd.. dwwld .dlm# .d##.'),*P[0]);st(Z('.dd.. dwwd. dwllm .dlm# ..###'),*P[1])
        else:
            for p in P:st(q,*p)
            if e('Glitzer'):st('g5',*stellen(R['ml'][1],R['ml'][2],R['ml'][3],3)[1][:2])
    elif n.startswith('Tunnel'):
        a=re.sub(r'^Tunnel ?| ?(XXL|groß|klein|mittel|riesig)$','',n);c,A,i,j=R[''];m=A>.4;ys,xs=np.nonzero(m);cx,cy=(xs.min()+xs.max()+1)/2+i,(ys.min()+ys.max()+1)/2+j;r=max(np.ptp(xs)+1,np.ptp(ys)+1)/2;gr=re.search(r'(XXL|groß|klein|mittel|riesig)$',n)[1]
        cx,cy=np.floor(cx)+.5,np.floor(cy)+.5;r=(int(round(2*r))|1)/2;mo=a in('Geist','Herz','Schleife','Totenkopf','Stern');w=(1. if mo else 1.6) if r<6 else (1.6 if mo else 2.2) if r<9 else 2.8;X,Y=np.meshgrid(np.arange(b.e[''].shape[1])+x0+.5,np.arange(b.e[''].shape[0])+y0+.5);d=np.hypot(X-cx,Y-cy);li=((X-cx)+(Y-cy))/np.maximum(d,1e-3)/1.42;voll=a in('Geist','Herz','Schleife','Totenkopf')
        for y,x in zip(*np.nonzero(d<r)):
            f=d[y,x]
            if f<r-w:
                if voll:b.set(x+x0,y+y0,(*F['b'][:3][::-1],255))
                continue
            v=li[y,x];k='d' if f>r-.75 else ('w' if v<-.45 else 'l' if v<.25 else 'm') if f>r-w+.9 or r<6 else ('d' if v<.1 else 'l')
            if a=='Glitzer' and f<=r-.75 and f>r-w+(0 if r<9 else .7):
                b.set(x+x0,y+y0,(*F['m'][:3][::-1],255));b.set(x+x0,y+y0,(*F['WKLDWKWD'[(x*3+y*5)%8]][:3][::-1],255),'ml');continue
            b.set(x+x0,y+y0,(*F[k][:3][::-1],255))
        q={'Geist':'G','Herz':'E','Schleife':'X','Totenkopf':'T','Stern':'S'}.get(a)
        if q:
            st(q+('5' if gr=='klein' else '9' if gr=='groß' else '13'),cx,cy)
            if gr=='XXL' and a in('Totenkopf','Geist'):st('SCH',cx,cy-6)
        if a=='Fledermaus':st('P17',cx,cy)
        if a=='Dornen':
            N=10 if r<9 else 14
            for k in range(N):
                t=2*np.pi*(k+.5)/N;ux,uy=np.cos(t),np.sin(t)
                for s_,ch in((r-1.4,'w'),(r-.4,'l'),(r+.6,'d')):b.set(int(np.floor(cx+ux*s_)),int(np.floor(cy+uy*s_)),(*F[ch][:3][::-1],255))
        # Ohrläppchen: die Linie im Ton der Figur statt schwarz (Wunsch), genau am Rand der gedehnten Haut, in der Kästchengröße der Figur
        G=gebiet(hp.split('|')[0],versatz(hp,g));K=G&~(np.roll(G,-1,0)&np.roll(G,1,1)&np.roll(G,-1,1));oy=np.nonzero(G.any(1))[0][0];K[:oy+3]=0;a_=cv2.imread(lagen['ml'][0],-1).copy();hh=a_[...,:3].max(-1);a_[...,3]=np.where((hh<40)&(a_[...,3]>90),255,0)
        import fein
        c2,A2,i2,j2=fein.netz(a_,lagen['ml'][1],g,3,seite,rand=12);N=np.zeros_like(G,np.uint8);N[j2:j2+A2.shape[0],i2:i2+A2.shape[1]]=A2>.3;N=cv2.dilate(N,np.ones((3,3),np.uint8))>0
        for y,x in zip(*np.nonzero(K&N)):
            for q_ in range(4):
                xx,yy=2*x+q_%2,2*y+q_//2
                if np.hypot(xx+.5-cx,yy+.5-cy)>r+.3:b.set(xx,yy,(*LINIE[::-1],LA),'ml')
        b.hp=pfad(G,3,-versatz(hp,g))+'|'+hp.split('|')[1]+'|'+pfad(np.hypot(*np.meshgrid(np.arange(520)+.5-cx,np.arange(420)+.5-cy))<r-(.9 if voll else w-.6 if w>1.2 else .8),1.5,-versatz(hp,g))+'|'+pfad(gebiet(hp.split('|')[3],versatz(hp,g),.2),3,-versatz(hp,g))
    else:rst()
    return b
LINIE=(66,24,18);LA=112
def ebene(o):
    b=zeichne(o['name'],'mann' if o['g']=='mann' else 'frau',{k:(v[0],v[1]) for k,v in o['lagen'].items()},o['seite'],o.get('hp'));z=b.e[o['l']];i0,j0=b.x0,b.y0
    if o.get('links'):z=z[:,::-1];i0=508-(i0+z.shape[1])
    x,y,w,h=o['ziel'];s=4 if max(w,h)<420 else 2;W,H=max(4,round(w*s)),max(4,round(h*s));ix=np.floor((x+(np.arange(W)+.5)*w/W)/1.5).astype(int)-i0;iy=np.floor((y+(np.arange(H)+.5)*h/H)/1.5).astype(int)-j0;ok=((iy>=0)&(iy<len(z)))[:,None]&((ix>=0)&(ix<z.shape[1]))[None];t=z[np.clip(iy,0,len(z)-1)][:,np.clip(ix,0,z.shape[1]-1)].copy();t[~ok]=0;return t.clip(0,255).astype(np.uint8)
