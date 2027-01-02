# v1736 (Inaya: "alle Rahmen gleich gross, muessen ins Auge springen"): misst jeden Beitragsrahmen pwa/rahmen/b-*.gif und rechnet [Mitte der Linie im Bild, Vergroesserung], damit jedes Motiv das 16 px breite Band ausfuellt. Ausgabe = PFR_B in index.html. python3 werkzeug/rahmen/band.py
import re,numpy as np
from PIL import Image
B,ZIEL,MAX,INNEN=16,14.5,17,27
s=open('index.html').read();R={k:int(v) for k,v in re.findall(r'(\w+):(\d+)',re.search(r'const PFR_R = \{([^}]*)\}',s).group(1))};o=[]
for k,r in R.items():
    i=Image.open(f'pwa/rahmen/b-{k}.gif');A=None
    for f in range(getattr(i,'n_frames',1)):
        i.seek(f);a=np.array(i.convert('RGBA'))[...,3]>40;A=a if A is None else A|a
    W=len(A);c=r+min(24,(W-2*r)//3);L=[A[:c,c:W-c].mean(1),A[c:W-c,:c].mean(0)]
    E=[np.where(x>.3)[0] for x in L];lo=min(e.min() for e in E);hi=max(e.max() for e in E)+1
    if k in('feuer','engelrahm','fledrahmen'):lo,hi=E[1].min(),E[1].max()+1
    T=hi-lo;m=(lo+hi)/2;ecke=A[:c,:c];d=max(np.where(np.diag(ecke))[0].max(initial=0),0)+1
    zs=[n/3 for n in range(2,8)];z=min((z for z in zs if T*z<=MAX or z==zs[0]),key=lambda z:abs(T*z-ZIEL))
    while z>2/3+.01 and (d-m)*z+B/2>INNEN+6:z-=1/3
    # grosse Fluegel, Netze und Monde an den Ecken: Motiv bleibt klein, dafuer hat das Band ihre Farbe (CSS „Band in Farbe“)
    z={'engelrahm':2/3,'fledrahmen':2/3,'netz':1,'mond':4/3}.get(k,z)
    if k in('fleder','schwarm','kirschen','engel','schleife','schaedel','kreuze','herzen'):m,z=20,4/3 # gezeichnet mit ruhig.py
    z={'dornpx':1}.get(k,z)
    o.append((k,m,round(z,4),T,round(T*z,1),d))
print('const PFR_B = {'+', '.join(f"{k}:[{m:g},{z:g}]" for k,m,z,*_ in o)+'};')
import sys;[print(x,file=sys.stderr) for x in sorted(o,key=lambda x:x[4])]
