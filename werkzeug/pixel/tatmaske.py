"""Haut-Masken für Tattoos an die Pixel-Figuren anpassen (29.12.2026, Wunsch: „Tattoos sollen auch dort liegen, wo Haut nachgezeichnet wird, z. B. bei tief sitzenden Hosen oder der Augenbraue“).
   python tatmaske.py <repo> <ordner mit den alten Masken>  -> pwa/px/tatmask-<g>.png, tatmask-<g>-h.png (unter Hose, Rock, Kleid: samt Hüftstreifen) und die Körperteile tatreg-<g>-<teil>.png, tatreg-<g>-rumpf-h.png"""
import sys,cv2,numpy as np
R,A=sys.argv[1:3];K=np.ones((3,3),np.uint8)
def haut(f):
    f=f.astype(int);b,g,r,a=[f[...,i] for i in range(4)];l=.299*r+.587*g+.114*b
    h=((a>200)&(r-b>8)&(l>118)).astype(np.uint8);return (cv2.morphologyEx(h,cv2.MORPH_CLOSE,np.ones((15,15),np.uint8))>0)&(a>200)&(l>118)      # helle Glanzpunkte in der Haut gehören dazu
def lies(n):
    m=cv2.imread(f'{A}/{n}.png',-1);return m
def neu(m,H,wert,extra=None,kopf=400):
    """Maske auf die Haut der Figur legen: unterhalb des Kopfs 4 Punkte wachsen lassen und auf die Haut zuschneiden, Kopf bleibt (Augen frei)"""
    a=m[...,3].copy();g=cv2.dilate(a,K,iterations=4);o=np.where(H,g,0);o[:kopf]=a[:kopf]
    if extra is not None:o=np.maximum(o,np.where(extra,wert,0)).astype(np.uint8)
    q=np.zeros_like(m);q[...,:3]=np.where(o[...,None]>0,255,0);q[...,3]=o;return q
for g in('frau','mann'):
    F=cv2.imread(f'{R}/pwa/px/{g}.webp',-1)[:1600];Fh=cv2.imread(f'{R}/pwa/px/{g}-h.webp',-1)[:1600];H,Hh=haut(F),haut(Fh)
    m=lies(f'tatmask-{g}');W=int(np.median(m[...,3][m[...,3]>60]));print(g,'Wert',W,'RGB',np.unique(m[m[...,3]>60][:,:3])[-3:])
    st=np.zeros(H.shape,bool);st[690:830]=(Hh&~H)[690:830]                                         # Hüfte, wo sonst die Shorts sitzen
    st=cv2.morphologyEx(st.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)).astype(bool)&Hh;st[:,:236]=0;st[:,-236:]=0
    cv2.imwrite(f'{R}/pwa/px/tatmask-{g}.png',neu(m,H,W));cv2.imwrite(f'{R}/pwa/px/tatmask-{g}-h.png',neu(m,Hh,W,st))
    for t in('kopf','rumpf','arml','armr','beinl','beinr'):
        r=lies(f'tatreg-{g}-{t}');cv2.imwrite(f'{R}/pwa/px/tatreg-{g}-{t}.png',neu(r,H,W))
        if t=='rumpf':cv2.imwrite(f'{R}/pwa/px/tatreg-{g}-{t}-h.png',neu(r,Hh,W,st))
