# Emoji (Noto, OFL) -> Pixelbild: Raster n x n, wenige Farben, dunkler Umriss wie bei den Noctibat-Stickern
from PIL import Image
import io
from collections import Counter
UM=(14,12,18)
def lum(c): return .3*c[0]+.59*c[1]+.11*c[2]
def pixel(png,n=20,cols=9,um=True):
    im=Image.open(io.BytesIO(png)).convert('RGBA'); bb=im.getchannel('A').point(lambda v:255 if v>60 else 0).getbbox()
    if not bb: return None
    im=im.crop(bb); w,h=im.size; m=max(w,h); m=max(m,96); q=Image.new('RGBA',(m,m),(0,0,0,0)); q.paste(im,((m-w)//2,(m-h)//2))
    S=5; z=q.resize((n*S,n*S),Image.LANCZOS); a=z.getchannel('A').load()
    bg=Image.new('RGB',z.size,(0,0,0)); rgb=z.convert('RGB')
    # nur sichtbare Punkte in die Farbauswahl
    px=rgb.load(); vis=[px[x,y] for y in range(n*S) for x in range(n*S) if a[x,y]>140]
    if not vis: return None
    v=Image.new('RGB',(len(vis),1)); v.putdata(vis); pal=v.quantize(cols,Image.MEDIANCUT,kmeans=3); P=pal.getpalette()[:cols*3]; P=[tuple(P[i:i+3]) for i in range(0,len(P),3)]
    qz=rgb.quantize(palette=pal,dither=Image.NONE).load()
    G=[[None]*n for _ in range(n)]
    for Y in range(n):
        for X in range(n):
            c=Counter(); s=0
            for j in range(S):
                for i in range(S):
                    if a[X*S+i,Y*S+j]>110:
                        s+=1; k=qz[X*S+i,Y*S+j]; c[k]+=1
            if s*2<S*S: continue
            # kleine dunkle Teile (Augen, Muender) nicht verlieren
            best=max(c,key=lambda k:c[k]*(1.35 if lum(P[k])<70 else 1.12 if lum(P[k])>235 else 1)); G[Y][X]=P[best]
    if not um: return G
    O=[[None]*(n+2) for _ in range(n+2)]
    for y in range(n):
        for x in range(n): O[y+1][x+1]=G[y][x]
    R=[r[:] for r in O]
    for y in range(n+2):
        for x in range(n+2):
            if O[y][x] is None and any(0<=y+b<n+2 and 0<=x+a<n+2 and O[y+b][x+a] is not None for a,b in((1,0),(-1,0),(0,1),(0,-1))): R[y][x]=UM
    return R
def bild(G,z):
    n=len(G); im=Image.new('RGBA',(n,n),(0,0,0,0)); im.putdata([(*c,255) if c else (0,0,0,0) for r in G for c in r]); return im.resize((n*z,n*z),Image.NEAREST)
