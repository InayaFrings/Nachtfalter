# v1736: Reiter-Symbole (Kleidung, Moebel, Begleiter, Gestalten) im selben schlichten Strich wie nfi.py: eine Linie, keine Falten, keine grauen Flaechen. python3 werkzeug/symbole/reiter.py schreibt sie in index.html
import re
p=lambda d:f'<path d="{d}"/>'
k=lambda x,y,r:f'<circle cx="{x}" cy="{y}" r="{r}"/>'
T={
'tattoo':p('M12 20.500C7.500 17.300 4 14 4 9.800a4.300 4.300 0 0 1 8-2.200 4.300 4.300 0 0 1 8 2.200c0 4.200-3.500 7.500-8 10.700z')+p('M2.500 11.500h19v4h-19z'),
'kleid':p('M8.500 3v3.500L9.500 11 4.500 20.500h15L14.500 11l1-4.500V3M8.500 6.500c1 1.300 2.200 2 3.500 2s2.500-.7 3.500-2M9.500 11h5'),
'jacke':p('M8.500 3.500L4 6v14.500h16V6l-4.500-2.500L12 9z')+p('M12 9v11.500'),
'rock':p('M7.500 4h9v3.500l4 12.500h-17l4-12.500z')+p('M7.500 7.500h9'),
'strumpf':p('M6.500 3h11v4L16 21h-3l-1-11-1 11H8L6.500 7z')+p('M6.500 7h11'),
'socke':p('M8.500 3h6.500v9.500l3.500 3a3 3 0 0 1-4 4.500l-6-5z')+p('M8.500 7H15'),
'beine':p('M6.500 3h11L16 21h-3l-1-11-1 11H8z')+p('M8 14.500h2.500M13.500 14.500H16'),
'bstulpe':p('M8 5c2.700 1.200 5.300 1.200 8 0v13c-2.700 1.200-5.300 1.200-8 0z')+p('M8 9c2.700 1.200 5.300 1.200 8 0M8 14c2.700 1.200 5.300 1.200 8 0'),
'shoes':p('M6 3.500h7V13l6 3c1.500.8 2 2 2 4.500H5V14z')+p('M5 17h15.500'),
'hacc':p('M3.500 15.500C3.500 10 6.700 6.500 11.300 6.500c4.400 0 7.400 3.300 7.400 8.300')+p('M3.500 15.500c5-1.500 10-1.700 15.200-.7 2 .5 2.800 1.700 2.800 3.700-4-1.500-7-2-10.200-1.800')+p('M11.300 6.500c-1.500 2.500-2 5-1.800 7.800'),
'back':k(6.5,17.5,2.5)+k(17.5,17.5,2.5)+p('M8 15.500L16.500 4M16 15.500L7.500 4'),
'brows':p('M3 8c2-2 4.300-2.300 7-1M21 8c-2-2-4.300-2.300-7-1')+p('M3.500 14.500c2 2.300 4.500 2.300 6.500 0M14 14.500c2 2.300 4.500 2.300 6.500 0'),
'eyeform':p('M2.500 12c2.700-4.300 5.900-6.500 9.500-6.500s6.800 2.200 9.500 6.500c-2.700 4.300-5.900 6.500-9.500 6.500S5.200 16.300 2.500 12z')+k(12,12,3.2),
'tasche':p('M4.500 9.500h15L18 20.500H6z')+p('M8.500 9.500V7.500a3.500 3.500 0 0 1 7 0v2'),
'arm':'<ellipse cx="12" cy="9.500" rx="8.500" ry="4"/>'+p('M3.500 9.500V14c0 2.200 3.800 4 8.500 4s8.500-1.800 8.500-4V9.500'),
'stulpe':p('M7.500 21v-7l-2.800-3.300a1.500 1.500 0 0 1 2.300-2L9 11V5a1.400 1.400 0 0 1 2.800 0v4.500V4a1.400 1.400 0 0 1 2.800 0v5.500V5.500a1.400 1.400 0 0 1 2.800 0V14l-1 7z')+p('M7.500 17h9.400'),
'guertel':p('M2.500 9h6M15.500 9h6v6h-6M8.500 15h-6V9')+'<rect x="8.500" y="7" width="7" height="10"/>'+p('M12 12h3.500'),
'pierc':p('M9 5.800a7 7 0 1 0 6 0')+k(12,5,1.8),
'm_poster':'<rect x="5" y="3.500" width="14" height="17"/>'+p('M5 17l4.500-5 3 3.500 2-2.500 4.500 4')+k(14.5,8,1.4),
'm_lampe':p('M8 3.500h8l3 7H5z')+p('M12 10.500v10M8 20.500h8'),
'm_tisch':p('M3 7.500h18v3.500H3z')+p('M5.500 11v9.500M18.500 11v9.500'),
'm_teppich':'<rect x="6" y="5.500" width="12" height="13"/>'+p('M6 5.500v-3M10 5.500v-3M14 5.500v-3M18 5.500v-3M6 18.500v3M10 18.500v3M14 18.500v3M18 18.500v3'),
'm_deko':p('M9 11.500h6v9H9zM6.500 20.500h11M12 11.500V9.500')+p('M12 9.500c-2-2-1.700-3.700 0-6 1.700 2.300 2 4 0 6z'),
'm_boden':p('M7.500 6h9l4.500 13H3z')+p('M12 6v13M5.500 12h13'),
'p_hals':p('M4 8c5 4.500 11 4.500 16 0v3.500c-5 4.500-11 4.500-16 0z')+p('M12 15v1.500')+k(12,18.8,2.2),
'p_augen':k(12,12,8.7)+p('M9.500 9.500l5 5M14.500 9.500l-5 5'),
'p_ruecken':p('M8.500 4.500c2.300 1.700 4.700 1.700 7 0 2.700 4 4.300 9 5 15.500H3.500c.7-6.500 2.300-11.500 5-15.500z')+p('M12 5.800V20'),
}
S=lambda x:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+x+'</svg>'
G={
'postFr':S('<rect x="3" y="3" width="18" height="18"/><rect x="7" y="7" width="10" height="10"/>'),
'postFrC':S('<rect x="3" y="3" width="18" height="18"/>'+k(12,12,3.8)),
'glitC':S(p('M3.500 15h8M3.500 19h5')+k(16.5,8.5,4.5)),
'animC':S(p('M3.500 7c3-3 5.500 3 8.500 0s5.500 3 8.500 0')+k(12,16,3.8)),
'aura':S(k(12,9.5,3)+p('M7 20c.2-3.500 2-5.300 5-5.300s4.800 1.800 5 5.300M12 2v1.500M5.500 4.500l1 1M18.500 4.500l-1 1M3 10.500h1.500M19.500 10.500H21')),
}
X={ # einzelne Zeichen: alt -> neu
'''const VF_OK = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M4.8 8.3l2.1 2.1 4.3-4.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>\'''':"const VF_OK = '"+S(k(12,12,8.7)+p('M8 12.300l2.800 2.800L16 9.500'))+"'",
'''const VF_NO = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M8 4.3v4.6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="8" cy="11.4" r="1" fill="currentColor"/></svg>\'''':"const VF_NO = '"+S(k(12,12,8.7)+p('M12 7.500v5.500M12 16.300v.1'))+"'",
}
# Zweite Runde (Inaya: "fuer jede Funktion nur ein Symbol", "Symbole fuer Zimmer, Moebelhaus, Garderobe und Mall optimieren")
T.update({
'kleid':p('M8.500 3v3.500L9.500 11 4 20c5 1.700 11 1.700 16 0l-5.500-9 1-4.500V3M8.500 6.500c1 1.300 2.200 2 3.500 2s2.500-.7 3.500-2M9.500 11h5'),
'jacke':p('M8.500 3.500L4.500 5.800 2.500 17.500H6V20.500h12V17.500h3.500L19.500 5.800 15.500 3.500 12 9z')+p('M12 9v11.500M6 17.500V10.500M18 17.500V10.500'),
'rock':p('M7.500 4h9v3.500h-9z')+p('M7.500 7.500l-4 12c5.500 1.700 11.500 1.700 17 0l-4-12M10.200 7.500L9 20.600M13.800 7.500L15 20.600'),
'beine':p('M8 2.500h7V12l-.5 3.500 4.300 2.600c1.300.9.9 2.900-.8 2.900H9L8 14z')+p('M8 6h7'),
'shoes':p('M6 3h7v9.500l5.500 3c1.300.7 2 1.700 2 3.200v1.800H5V14z')+p('M5 17.500h15.300M13 6.300h-2.500M13 9.400h-2.500'),
'back':p('M8 20.500c-2.700 0-4-2.700-4-7.500 0-6 3-9.500 8-9.500s8 3.500 8 9.500c0 4.800-1.300 7.500-4 7.500')+p('M7.700 12.300c3-.4 5-1.800 6-4 .7 1.900 1.500 2.900 2.600 3.500v1.700a4.300 4.300 0 0 1-8.600 0z'),
'eyeform':p('M3 14c2.500-4 5.500-6 9-6s6.500 2 9 6c-2.500 3.300-5.500 5-9 5s-6.500-1.700-9-5z')+k(12,13.6,2.7)+p('M12 8V4.500M7.500 9.300L5.800 6.300M16.500 9.300l1.700-3'),
'mascara':p('M2.62 18.13L7.85 12.89L11.11 16.15L5.87 21.38Q5.03 22.23 4.18 21.38L2.62 19.82Q1.77 18.97 2.62 18.13z')+p('M9.48 14.52L20.09 3.91M10.61 9.85L14.86 12.68M12.17 7.16L17.54 11.12M14.29 5.04L19.66 9.00M17.05 3.70L21.01 6.25'),          # Mascara-Bürstchen mit Borsten (Inaya 02.01.2027: das vorige sah aus wie ein Eis)
'tasche':p('M4 10h16l-1 10.500H5z')+p('M7.500 10c0-4.300 1.600-6.500 4.500-6.500s4.500 2.200 4.500 6.500M4.300 14h5.200M14.500 14h5.200')+'<rect x="9.500" y="12.200" width="5" height="3.600"/>',
'm_poster':'<rect x="5" y="3.500" width="14" height="17"/>'+p('M12 7.300l1.400 2.900 3.200.4-2.300 2.200.6 3.200-2.900-1.600L9.100 16l.6-3.200-2.300-2.200 3.200-.4z'),
'm_fenster':p('M5.500 20.500V11c0-3.500 2.400-6.400 6.500-8 4.100 1.600 6.500 4.500 6.500 8v9.500z')+p('M12 3v17.500M5.500 12.500h13'),
'm_schrank':'<rect x="5" y="3" width="14" height="16.5"/>'+p('M12 3v16.500M9.700 10.300v2M14.300 10.300v2M7 19.500v2M17 19.500v2'),
'm_tisch':p('M3 6.500h18v3H3zM5 9.500v11M19 9.500v11M5 14h14M11 11.800h2'),
'm_tier':p('M5 4l4 3.500h6L19 4v9.500a7 7 0 0 1-14 0z')+p('M9.300 12v.6M14.700 12v.6M11.300 15.500l.7.7.7-.7'),
'm_teppich':p('M4.500 6.500h15v11h-15zM4.500 6.500h-2M4.500 10.200h-2M4.500 13.800h-2M4.500 17.500h-2M19.500 6.500h2M19.500 10.200h2M19.500 13.800h2M19.500 17.500h2')+p('M12 9l4 3-4 3-4-3z'),
'm_boden':p('M7 6h10l4.500 13h-19z')+p('M4.800 12.500h14.400M12 6v6.500M8.500 12.500L7.300 19M15.500 12.500l1.200 6.500'),
'p_augen':p('M4 9.300l5.300 5.400M9.300 9.300L4 14.700M14.700 9.300l5.300 5.400M20 9.300l-5.300 5.400'),
})
ZIMMER=p('M4 20.500h16M6.500 20.500V3.500h11v17')+p('M6.500 3.500L13 6v16.500l-6.500-2M10.400 13.500v.8')
AUS=p('M9 4L4.500 6.800l1.800 3.800 2-1V20h7.400V9.600l2 1 1.800-3.800L15 4q-.8 2-3 2T9 4z')+p('M4 3.500l16 17')
def eins(s):
    # eine Funktion = ein Symbol in der ganzen App
    ns={};exec(open('werkzeug/symbole/nfi.py').read().split("if __name__")[0],ns);I=ns['I'];n=lambda a,b:(s.count(a),a)
    def feld(s,obj,key,neu,hund=1):
        a=s.index(obj+' = {') if obj+' = {' in s else s.index(obj+' = (');m=re.compile(rf"(?<=[\s{{,]){key}:(?:[A-Za-z_]+\()?([`'])(.*?)\1",re.S).search(s,a)
        assert m and m.start()-a<9000,(obj,key);v=m.group(2);h=re.match(r'<svg[^>]*>',v)
        return s[:m.start(2)]+((h.group(0)+neu+'</svg>') if h else neu)+s[m.end(2):]
    for obj,key,neu in(('MOB_ICONS','room',ZIMMER),('PTICO','room',ZIMMER),('HE_ICO','zimmer',ZIMMER),('BU_I','ein',ZIMMER),('PROOM_ICO','stube',re.search(r"\n  m_sofa:'([^']*)'",s).group(1)),
        ('BU_I','aus',AUS),('BU_I','farb',I['haken']),('PE_ICO','du',I['person']),('PE_ICO','li',I['link']),('PE_ICO','au',I['palette']),('AR_T','hl',None),
        ('ZS_I','rot',I['drehen']),('NFI','fx',I['funkeln']),('CHKI','play',I['play']),('SYM','effekt',I['funkeln']),('SYM','farbe',I['palette']),
        ('PTA_ICO','deco',p('M12 12L4 7.500v9zM12 12l8-4.500v9z')+k(12,12,1.800))):
        if neu:s=feld(s,obj,key,neu)
    a=s.index("AR_T = {");b=s.index("hl:['Highlights', '",a)+len("hl:['Highlights', '");s=s[:b]+I['sternk']+s[s.index("'",b):]
    for name,neu in(('STK_PLUS',I['stickerplus']),('LT_UNDRESS',AUS),('LT_EMPTY_ROOM',re.search(r"leer:BU_SV\('([^']*)'",s).group(1)),('VF_OK',I['hakenk'])):
        m=re.search(rf"const {name} = '(<svg[^>]*>)(.*?)</svg>'",s);s=s[:m.start(2)]+neu+s[m.end(2):]
    a=s.index("const OHNE_I = ");b=s.index('</svg>',a);c=s.index('<circle',a);s=s[:c]+'<circle cx="12" cy="12" r="8" stroke-dasharray="3.6 2.680"/>'+s[b:]
    t=re.search(r"\n  p_farbe:'([^']*)'",s);s=s[:t.start(1)]+I['palette']+s[t.end(1):]
    return s
if __name__=='__main__':
    f='index.html';s=open(f).read()
    a=s.index('const TABI = {');e=s.index('const furnTabBtn');e=s.index('});',s.index('Object.assign(TABI, {\n  p_hals',e))
    t=s[a:e]
    for n,v in T.items():
        t,c=re.subn(rf"(\n  {n}:)'[^'\n]*'",lambda m:m.group(1)+"'"+v+"'",t);assert c==1,(n,c)
    s=s[:a]+t+s[e:]
    a=s.index('const PS_ICO = {');e=s.index('PS_ICO.winC',a);t=s[a:e]
    for n,v in G.items():
        t,c=re.subn(rf"(\n  {n}:)'[^'\n]*'",lambda m:m.group(1)+"'"+v+"'",t);assert c==1,(n,c)
    s=s[:a]+t+s[e:]
    for x,y in X.items():s=s.replace(x,y)
    s,c=re.subn(r"(a:)'<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"15\" cy=\"12\" r=\"6\.5\"/>.*?</svg>'",lambda m:m.group(1)+"'<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"3\" y=\"5.500\" width=\"12\" height=\"13\"/>"+p('M15 6a6.300 6.300 0 0 1 0 12')+"</svg>'",s,count=1);
    s=eins(s)
    open(f,'w').write(s)
