# kleine Fassung fuer die Tastatur der App: nur ihre Emojis + Totenkoepfe
import re,sys; from fontTools import subset; from fontTools.ttLib import TTFont
S='/private/tmp/claude-501/s/956512751197/scratchpad/'; t=open('/Users/swibblemacmini/noctibat-app/ios/Noctibat/Tastatur.swift',encoding='utf8').read()
e=' '.join(re.findall(r'\("[a-z]+", "([^"]+)"\)',t)); print(len(e.split()),'Emojis'); f=TTFont(S+'emo/nfemoji.ttf'); cm=f.getBestCmap(); print('fehlt',[hex(ord(c)) for c in set(e) if ord(c) not in cm and c!=' '])
o=subset.Options(); o.layout_features=['*']; o.name_IDs=['*']; o.notdef_outline=True; o.glyph_names=False
s=subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in set(e) if c!=' ']+list(range(0xE700,0xE710))+[0x200D,0xFE0F]); s.subset(f); f.save(S+'emo/NoctiEmoji.ttf'); import os; print(os.path.getsize(S+'emo/NoctiEmoji.ttf'),len(f.getGlyphOrder()))
