"""(29.12.2026, Inaya: „Zeichne die komplette Grundform sauber nach, Kopf oben runder, kein Knick in der Schulter, Achseln, Beine, Hände“)
Umriss der Grundfigur als glatte Bögen, von Hand gesetzt (linke Hälfte, Kästchen im Netz 154 × 320), dazu Hände, Zehen und Achseln als Pixelzeichnung.
Punkte: Zeile -> erste (links) bzw. letzte (rechts) Spalte. Dazwischen läuft ein weicher Bogen ohne Überschwingen."""
import numpy as np
KOPF={44:22,48:21.7,52:20.9,56:20,60:18,62:17,63:16,64:16,65:15,66:14,67:13,68:12,69:11,70:9,71:7,72:5,73:4,74:4}   # halbe Breite ab der Schläfe, darüber ein Oval
SCH=dict(a=22.3,b=23.35,y=44)
OHR=[(56,50.6),(52.4,50.5),(50.5,51.5),(49.5,53),(49.6,56.4),(50.6,58.9),(52.8,60.8),(56,62.4),(60,62.4),(60,50.6)]
L=dict(
 frau=dict(hals=4,
  aussen={81:71,82:70.2,83:68.9,84:67,85:64.2,86:60,87:55,88:52.9,89:51.7,90:51,92:50,95:49.2,99:48.8,104:49.1,109:49.5,115:49.7,122:49.4,127:48.7,131:47.6,135:46.4,139:45.4,144:44.5,151:43.3,158:41.8,166:40.3},
  innen={114:58,118:58,123:57.4,129:56.4,135:55.5,140:54.4,145:52.7,150:50.6,155:48.5,160:46.7,166:45.2},auf=114,
  rumpf={113:59.4,117:60.8,121:62.4,126:64.1,130:65,133:65.3,136:64.7,139:62.9,142:60.6,145:58.2,150:55.4,156:53.2,162:51.7,167:51.4,171:51.9,176:52.6,184:53.4,190:54.5,196:56.1,204:58.4,210:59.8,215:60.5,220:60.6,225:60,229:58.8,233:57.4,238:56.3,243:56,248:56.3,254:57.4,260:59,266:60.5,272:61.7,278:62.2,283:62.2,288:61.6,293:60.6,297:59,301:57,305:54.8,308:53.4},
  bein={171:74,200:74,210:73.6,218:73,224:72.4,229:71.5,232:71.3,236:72,241:72.9,246:72.8,252:71.7,258:70.6,265:70,272:69.7,279:70,286:70.8,292:71.6,298:72.2,304:72.7,308:73},schritt=172,
  achsel=[(56,97,.35),(56,98,.8),(57,99,1),(57,100,1),(57,101,1),(57,102,1),(58,103,1),(58,104,1),(58,105,1),(58,106,1),(58,107,1),(58,108,1),(58,109,1),(58,110,1),(58,111,1),(58,112,1),(58,113,1),(58,114,1),(58,115,1)],wo=(54,58,95,116),
  hand=(36,164),zeh=(0,0)),
 mann=dict(hals=5,
  aussen={77:70,78:69.2,79:67.6,80:65.5,81:63.2,82:60.6,83:57,84:53.4,85:51.3,86:50,88:48.2,90:47.2,93:46.3,97:45.9,102:46.4,107:46.9,113:47,119:46.7,124:46,128:44.9,133:43.3,138:42,144:41.2,152:40.6,160:39.6,166:38.6},
  innen={112:57.4,116:57.2,121:56.2,126:55,131:54.4,136:53.8,141:52.8,145:51.4,149:49.7,154:47.9,159:46.5,166:45},auf=112,
  rumpf={111:58.8,116:59.2,122:60,128:60.7,133:60.6,137:59.7,141:58.2,145:56.4,150:54.3,156:52.7,161:51.8,166:51.8,170:52.6,178:53,185:53,192:53.5,199:54.5,205:55.7,210:56.9,215:57.8,220:58,225:57.6,229:56.8,233:55.6,238:54.5,243:54,248:54.3,254:55.5,260:57.1,266:58.7,273:60.2,280:61,286:61.1,290:60.6,294:59.5,298:57.8,302:55.7,305:54,308:52.6},
  bein={169:73,205:73,212:72.6,219:72,225:71.5,230:70.7,233:70.5,237:71,242:71.8,247:71.9,253:71,259:70,266:69.4,273:69.2,279:69.5,285:70.2,291:70.9,297:71.4,303:71.7,308:72},schritt=169,
  achsel=[(56,96,.35),(56,97,.65),(56,98,1),(57,99,1),(57,100,1),(57,101,1),(57,102,1),(58,103,1),(58,104,1),(58,105,1),(58,106,1),(58,107,1),(58,108,1),(58,109,1),(58,110,1),(58,111,1),(58,101,.7),(59,102,.7),(59,103,.8),(59,104,.8)],wo=(54,57,94,112),
  hand=(35,163),zeh=(-1,0)))
# Hände und Zehen: Kästchen für Kästchen entlang der Linien der glatten Originalfigur nachgezogen (Inaya: nur säubern, nicht umzeichnen; Daumen etwas breiter, läuft weiter in die Hand)
# O Linie, o weiche Linie, . Haut, s zarter Schatten, d hintere Finger, Leerzeichen = frei
_FINGER="""
 O....O  O..O
 O....O  O..O
  Os..O  O..O
  Os..O  O..O
  Os..Od O..O
   O..OddO..O
   Os..OddOO
    O...OdddO
    O....OodO
     O....OdO
      OO...OO
        OOOO
"""
HAND={'frau':"""
    O.....O
    O....O
    O....O
    O....O
    O....O
    O....O
    O.....O
    O.....O
   O.......O
   O.......O
   O........O
   O...s....O
   O...o....O
  O....Oo...O
  O...sOO...O
  O...OOO...O"""+_FINGER.replace(' O....O  ','  O...O  '),'mann':"""
    O.....O
    O.....O
   O......O
   O......O
   O......O
   O......O
   O.......O
   O.......O
   O........O
  O.........O
  O.........O
  O....s....O
  O....o....O
 O.....Oo...O
 O....sOO...O
 O....OOO...O"""+_FINGER}
FUSS="""
   O................O
  O.................O
  O.................O
 O..................O
 O..................O
O..o................O
O..O..o..o...o......O
O..O..O..O..oO......O
O.O...O..O...O.....O
OOO..O..O....O.sss.O
  OOOO..O....O.....O
     OO.O....O.....O
      OOO...OO.....O
         OOO  OOOOO
"""
FY=304                                  # erste Zeile der Fußzeichnung, letzte Spalte 73 bzw. 72
def bogen(P,y):
    """weicher Bogen durch die Punkte (monoton je Abschnitt, kein Überschwingen)"""
    X=np.array(sorted(P),float);V=np.array([P[int(k)] for k in X],float);h=np.diff(X);s=np.diff(V)/h;m=np.zeros(len(X));m[0]=s[0];m[-1]=s[-1]
    for i in range(1,len(X)-1):
        if s[i-1]*s[i]>0:w1=2*h[i]+h[i-1];w2=h[i]+2*h[i-1];m[i]=(w1+w2)/(w1/s[i-1]+w2/s[i])
    y=np.asarray(y,float);i=np.clip(np.searchsorted(X,y,'right')-1,0,len(h)-1);t=np.clip((y-X[i])/h[i],0,1);H=h[i]
    return (1+2*t)*(1-t)**2*V[i]+t*(1-t)**2*H*m[i]+t*t*(3-2*t)*V[i+1]+t*t*(t-1)*H*m[i+1]
def karte(s):return [z for z in s.strip('\n').split('\n')]
def maske(g,d,H=333,W=154,KM=75):
    """linke Körperhälfte + ganzer Kopf"""
    import cv2
    q=L[g];M=np.zeros((H,W),bool);Y,X=np.mgrid[0:H,0:W];rd=lambda v:np.floor(np.asarray(v)+.5)
    for y in range(15,75):
        w=SCH['a']*np.sqrt(max(0,1-((SCH['y']-y)/SCH['b'])**2))-.3 if y<44 else bogen(KOPF,y)
        if w>0:M[y+d]|=np.abs(X[0]-KM)<=rd(w)
    p=(np.array(OHR)*16).round().astype(np.int32);o=np.zeros((90*16,W*16),np.uint8);cv2.fillPoly(o,[p+8],1);o=o.reshape(90,16,W,16).mean((1,3))>.5;o|=o[:,np.clip(2*KM-X[0],0,W-1)];M[d:90+d]|=o if d>=0 else False
    if d<0:M[:90+d]|=o[-d:]
    A=q['aussen'];y0=min(A);M[73+d:y0+1]|=np.abs(X[73+d:y0+1]-KM)<=q['hals']
    k=np.zeros_like(M)
    for y in range(y0,q['hand'][1]):
        a=rd(bogen(A,y));e=rd(bogen(q['innen'],y)) if y>=q['auf'] else 76;k[y]|=(X[y]>=a)&(X[y]<=e)
        if y>=q['auf']:k[y]|=(X[y]>=rd(bogen(q['rumpf'],y)))&(X[y]<=76)
    for y in range(q['hand'][1],FY):k[y]|=(X[y]>=rd(bogen(q['rumpf'],y)))&(X[y]<=(78 if y<q['schritt'] else rd(bogen(q['bein'],y))))
    for z,(x0,y0) in ((HAND[g],q['hand']),(FUSS,(53+q['zeh'][0],FY))):
        for i,r in enumerate(karte(z)):
            k[y0+i,[x0+x for x,v in enumerate(r) if v!=' ']]=True
    return M,k
