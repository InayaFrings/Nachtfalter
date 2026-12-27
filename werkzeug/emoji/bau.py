# Schritt 2: Pixel-Emoji-Schrift (COLRv0). python bau.py <ausgabe> [ohneton]
import sys,json,collections; from fontTools.ttLib import TTFont,newTable; from fontTools.fontBuilder import FontBuilder; from fontTools.pens.ttGlyphPen import TTGlyphPen
S='/private/tmp/claude-501/s/956512751197/scratchpad/'; OUT=sys.argv[1]; N=22; Z=100; X0=100; Y0=1800; ADV=N*Z+2*X0
f=TTFont(S+'noto2/NotoColorEmoji.ttf'); f['GSUB'].table; cm={k:v for k,v in f.getBestCmap().items() if k not in (0x20,0x23,0x2A,0xA9,0xAE,0x3030,0x303D) and not 0x30<=k<=0x39}; E=json.load(open(S+'emo/alle.json')); SK=json.load(open(S+'emo/schaedel.json'))
order=list(f.getGlyphOrder())
for i,k in enumerate(SK): n='nf_'+k; order.append(n); E[n]=SK[k]; cm[0xE700+i]=n
order.append('nfvs'); cm[0xFE0F]='nfvs'
def umriss(cells):
    C=set(cells); K=collections.defaultdict(list)
    for x,y in C:
        if (x,y-1) not in C: K[(x,y)].append((x+1,y))
        if (x+1,y) not in C: K[(x+1,y)].append((x+1,y+1))
        if (x,y+1) not in C: K[(x+1,y+1)].append((x,y+1))
        if (x-1,y) not in C: K[(x,y+1)].append((x,y))
    L=[]
    while K:
        s=next(iter(K)); p=[s]; c=s; d=None
        while True:
            Q=K[c]
            if len(Q)>1 and d: # an Ecken, die sich beruehren, rechts herum abbiegen
                r=(-d[1],d[0]); j=next((i for i,q in enumerate(Q) if (q[0]-c[0],q[1]-c[1])==r),0)
            else: j=0
            e=Q.pop(j)
            if not Q: del K[c]
            nd=(e[0]-c[0],e[1]-c[1])
            if nd==d: p[-1]=e
            else: p.append(e)
            d=nd; c=e
            if c==s: break
        p.pop()
        if len(p)>2:
            a,b,z=p[-1],p[0],p[1]
            if (a[0]==b[0]==z[0]) or (a[1]==b[1]==z[1]): p.pop(0)
        L.append(p)
    return L
G={}; form={}; COL={}; pal={}; zusatz=[]; T=str.maketrans('','')
def ebene(cells):
    k=frozenset(cells)
    if k in form: return form[k]
    n='p%d'%len(form); form[k]=n; zusatz.append(n); pen=TTGlyphPen(None)
    for p in umriss(cells):
        q=[(X0+x*Z,Y0-y*Z) for x,y in p]; pen.moveTo(q[0]); [pen.lineTo(a) for a in q[1:]]; pen.closePath()
    G[n]=pen.glyph(); return n
leer=TTGlyphPen(None).glyph()
for n in order:
    G[n]=leer; e=E.get(n)
    if not e: continue
    F,R=e; z=collections.Counter(r for r in R if r>=0); um=max(z,key=lambda i:(sum(F[i])<70, z[i])); ord_=[um]+[i for i,_ in z.most_common() if i!=um]; L=[]
    for j,i in enumerate(ord_):
        rest=set(ord_[j:]); c=tuple(F[i]); pi=pal.setdefault(c,len(pal)); L.append((ebene([(k%N,k//N) for k,r in enumerate(R) if r in rest]),pi))
    COL[n]=L
go=order+zusatz; print(len(go),'Glyphen',len(pal),'Farben',sum(map(len,COL.values())),'Ebenen')
fb=FontBuilder(2048,isTTF=True); json.dump(sorted(cm),open(S+'emo/cmap.json','w')); fb.setupGlyphOrder(go); fb.setupCharacterMap(cm); fb.setupGlyf(G)
hm={n:(ADV,0) for n in go}; alt=f['hmtx']
for n in order:
    if n in alt.metrics and alt[n][0]==0: hm[n]=(0,0)
    elif n not in COL: hm[n]=(alt[n][0] if n in alt.metrics else 0,0)
hm['nfvs']=(0,0); hm={n:(a,getattr(G[n],'xMin',0) or 0) for n,(a,_) in hm.items()}; fb.setupHorizontalMetrics(hm); fb.setupHorizontalHeader(ascent=1900,descent=-500); fb.setupOS2(sTypoAscender=1900,sTypoDescender=-500,sTypoLineGap=0,usWinAscent=1900,usWinDescent=500)
fb.setupNameTable({'familyName':'Noctibat Pixel Emoji','styleName':'Regular','uniqueFontIdentifier':'noctibat-pixel-emoji-1','fullName':'Noctibat Pixel Emoji','psName':'NoctibatPixelEmoji','version':'Version 1.0','copyright':'Based on Noto Color Emoji, Copyright 2022 Google Inc.','licenseDescription':'This Font Software is licensed under the SIL Open Font License, Version 1.1.','licenseInfoURL':'https://openfontlicense.org'})
fb.setupPost(keepGlyphNames=False); fb.font['GSUB']=f['GSUB']
from fontTools.ttLib.tables import otTables as ot
gd=newTable('GDEF'); gd.table=ot.GDEF(); gd.table.Version=0x00010000; gd.table.GlyphClassDef=ot.GlyphClassDef(); gd.table.GlyphClassDef.classDefs={'nfvs':3}; gd.table.AttachList=gd.table.LigCaretList=gd.table.MarkAttachClassDef=None; fb.font['GDEF']=gd
for l in fb.font['GSUB'].table.LookupList.Lookup: l.LookupFlag|=8 # unsichtbares Zusatzzeichen FE0F ueberspringen (Safari braucht es in der Schrift)
fb.setupCOLR(COL,version=0); fb.setupCPAL([[(r/255,g/255,b/255,1) for r,g,b in pal]]); fb.font.save(OUT+'.ttf')
g=TTFont(OUT+'.ttf'); g.flavor='woff2'; g.save(OUT+'.woff2'); import os; print(os.path.getsize(OUT+'.ttf'),os.path.getsize(OUT+'.woff2'))
