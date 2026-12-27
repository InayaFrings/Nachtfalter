# Schritt 1: alle Emojis umrechnen -> emo/alle.json {glyph: [Farben, Raster]}
import sys,json; sys.path.insert(0,'/private/tmp/claude-501/s/956512751197/scratchpad/emo')
from px import *; from fontTools.ttLib import TTFont; from multiprocessing import Pool
S='/private/tmp/claude-501/s/956512751197/scratchpad/'
def eins(a):
    n,b=a; G=pixel(b,20,9)
    if not G: return n,None
    F=[]; R=[]
    for r in G:
        for c in r:
            if c is None: R.append(-1); continue
            c=tuple(min(255,round(v/8)*8) for v in c) if c!=UM else c
            if c not in F: F.append(c)
            R.append(F.index(c))
    return n,[F,R]
if __name__=='__main__':
    f=TTFont(S+'noto2/NotoColorEmoji.ttf'); d=f['CBDT'].strikeData[0]
    with Pool(3) as p: E=dict(p.imap_unordered(eins,[(n,g.imageData) for n,g in d.items() if getattr(g,'imageData',None)],64))
    json.dump(E,open(S+'emo/alle.json','w')); print(len(E),sum(v is None for v in E.values()))
