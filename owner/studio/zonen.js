/* Noctibat Fashion-Studio: Passform-Schablonen.
   Jede Kategorie hat je Grundfigur (v2, 768 × 1600) einen festen Bereich, in dem ein Teil liegen darf. Die KI darf nur dort malen,
   übernommen wird nur, was dort liegt. Alles außerhalb bleibt die Originalfigur (Prüfung in pruefen.js).
   Maße in Bildpunkten der Grundfiguren, gemessen am 30.11.2026 (Raster-Bild, Kopfmaße wie bei den Frisuren). */
/* Arbeitsfläche seit 02.12.2026 (Inaya: unter den Füßen war zu wenig Platz, Schuhsohlen wurden abgeschnitten) 1664 hoch.
   Die Grundfigur bleibt 768 × 1600 und liegt oben (FIG.FH); ältere Bilder mit 1600 Höhe werden beim Laden unten mit leerem Platz ergänzt (loadImg). */
const FIG = {W: 768, H: 1664, FH: 1600};

/* Körpermaße je Figur (y-Werte, x-Mitte, halbe Rumpfbreite, Gesicht als Ellipse) */
const BODY = {   /* v5 (05.12.2026, Inayas neue Figuren, Frau mit Bandeau): Kopf oben und Sohle wie v3, Augen, Schritt, Knie, Schultern neu gemessen; v3 in figuren/v3/, v2 in figuren/v2/ */
 frau: {altesTop: true, cx: 381, kopfOben: 110, augen: 276, brauen: 241, kinn: 372, halsAnsatz: 426, schulter: 445, achsel: 582, brust: 520, taille: 670,
  huefte: 720, schritt: 872, ellbogen: 700, handgelenk: 840, finger: 962, knie: 1083, knoechel: 1400, sohle: 1591, rumpf: 90,
  gesicht: {cx: 375, cy: 290, rx: 98, ry: 90}},
 mann: {cx: 381, kopfOben: 91, augen: 251, brauen: 217, kinn: 352, halsAnsatz: 402, schulter: 426, achsel: 560, brust: 500, taille: 642,
  huefte: 710, schritt: 851, ellbogen: 690, handgelenk: 830, finger: 961, knie: 1077, knoechel: 1400, sohle: 1591, rumpf: 105,
  gesicht: {cx: 375, cy: 268, rx: 100, ry: 90}},
};

/* Kategorien wie im Noctibat-Shop (TABS, BOTTOM_SUB, Gesicht-Unterreiter). z = Ebenen-Reihenfolge, hinten = Teil liegt hinter der Figur */
const KATS = [
 {k: 'gesicht', n: 'Gesicht', subs: [['augen', 'Augen'], ['lippen', 'Lippen'], ['makeup', 'Make-up'], ['bart', 'Bart']], z: 30}, /* v1128 (Inaya): keine Augenbrauen mehr */
 {k: 'haare', n: 'Haare', z: 80, hinten: true},                 /* Frisur samt Pony in einem (Inaya 30.11.2026: kein eigener Reiter Pony) */
 {k: 'kopf', n: 'Kopfbedeckung', z: 90},
 {k: 'oberteil', n: 'Oberteile', z: 50},
 {k: 'kleid', n: 'Kleider', z: 52},
 {k: 'jacke', n: 'Jacken', z: 60},
 {k: 'unterteil', n: 'Unterteile', subs: [['hose', 'Hosen'], ['rock', 'Röcke'], ['beine', 'Strumpfhosen, Socken und Stulpen'], ['strumpf', 'Strumpfhosen'], ['socke', 'Socken'], ['ok', 'Overknees'], ['bstulpe', 'Beinstulpen']], z: 45},
 {k: 'schuhe', n: 'Schuhe', z: 48},
 {k: 'acc', n: 'Accessoires', z: 95},
 {k: 'tasche', n: 'Taschen', z: 96},
 {k: 'schmuck', n: 'Schmuck', subs: [['schmuck', 'Schmuck'], ['piercing', 'Piercings'], ['guertel', 'Gürtel']], z: 97},   /* v1129 (Inaya): Piercings und Gürtel eigene Reiter im Shop */
 {k: 'moebel', n: 'Möbel', z: 0, raum: true, subs: [['poster', 'Poster'], ['bett', 'Betten'], ['sofa', 'Sofas'], ['lampe', 'Lampen'], ['fenster', 'Fenster'], ['schrank', 'Schränke'], ['tisch', 'Tische'], ['tier', 'Haustiere'], ['teppich', 'Teppiche'], ['deko', 'Deko'], ['wand', 'Wand'], ['boden', 'Boden']]},
];
/* Freie Designs (Inaya 30.11.2026: „ein extra Feld, wo ich Avatar-Designs und Begleiter-Designs machen kann“): ganze Figur bzw. ganzer
   Begleiter, ohne Grundfigur darunter. Die Ebene hat Figurgröße (768 × 1600), das Design liegt in der Fläche `frei` (Begleiter: Quadrat in der Mitte). */
/* Avatar-Design und Begleiter-Design sind wieder raus (Inaya 30.11.2026: mit Avatar und Begleitern zufrieden); der Code dafür bleibt (freiRun, freiPrompt …). */
KATS.unshift(
 /* Kopfbedeckungen und Halsbänder für die Begleiter (Inaya 30.11.2026): der Begleiter steht darunter, die KI malt nur das Teil, das Studio setzt es auf Kopf bzw. Hals */
 {k: 'bhut', n: 'Begleiter-Kopfbedeckung', z: 3, pet: 'hat', frei: {x: 0, y: 416, w: 768, h: 768}, subs: [['fled', 'Fledermaus'], ['katze', 'Katze'], ['hase', 'Hase'], ['rabe', 'Rabe']]},
 {k: 'bhals', n: 'Begleiter-Halsband', z: 4, pet: 'neck', frei: {x: 0, y: 416, w: 768, h: 768}, subs: [['fled', 'Fledermaus'], ['katze', 'Katze'], ['hase', 'Hase'], ['rabe', 'Rabe']]});
/* Objekt gestalten (Inaya 01.12.2026): kleine Einzelteile (z. B. Piercing-Kugeln) einmal entwerfen, in der Galerie speichern und in jedem Entwurf einsetzen (objekte.js) */
KATS.push({k: 'objekt', n: 'Objekt', z: 99, frei: {x: 0, y: 0, w: 768, h: FIG.H}});   /* seit 02.12.2026 ganze Figurfläche: mit dem Avatar blass im Hintergrund in genau der Größe gestalten, die man braucht */
const katOf = k => KATS.find(c => c.k === k);
const freiOf = k => (katOf(k) || {}).frei || null;

/* ---------- Masken (Uint8Array 0/1, W × H) ---------- */
function mNew() { return new Uint8Array(FIG.W * FIG.H); }
function mOr(a, b) { const o = a.slice(); for (let i = 0; i < o.length; i++) o[i] |= b[i]; return o; }
function mAndNot(a, b) { const o = a.slice(); for (let i = 0; i < o.length; i++) if (b[i]) o[i] = 0; return o; }
function mAnd(a, b) { const o = a.slice(); for (let i = 0; i < o.length; i++) o[i] &= b[i]; return o; }
function mBand(y0, y1) { const m = mNew(), a = Math.max(0, Math.round(y0)) * FIG.W, b = Math.min(FIG.H, Math.round(y1)) * FIG.W; m.fill(1, a, Math.max(a, b)); return m; }
function mBox(x0, y0, x1, y1) { const m = mNew(); for (let y = Math.max(0, Math.round(y0)); y < Math.min(FIG.H, Math.round(y1)); y++) m.fill(1, y * FIG.W + Math.max(0, Math.round(x0)), y * FIG.W + Math.min(FIG.W, Math.round(x1))); return m; }
function mEll(cx, cy, rx, ry) { const m = mNew(); for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(FIG.H - 1, Math.ceil(cy + ry)); y++) for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(FIG.W - 1, Math.ceil(cx + rx)); x++) { const u = (x - cx) / rx, v = (y - cy) / ry; if (u * u + v * v <= 1) m[y * FIG.W + x] = 1; } return m; }
/* Arme (mit Händen) zwischen y0 und y1. Je Zeile die Stücke der Figur: sind es mindestens drei (Arm, Rumpf/Beine, Arm),
   gehören das äußerste linke und rechte Stück zum Arm; liegt der Arm am Rumpf an (ein Stück), gilt der Abstand zur Mitte.
   So bleiben Hüften und seitliche Oberschenkel beim Rumpf bzw. bei den Beinen (Inaya 30.11.2026). */
let ARMFM = null;
function mArme(B, y0, y1, extra = 0) {
 const m = mNew(), fm = ARMFM;
 for (let y = Math.max(0, Math.round(y0)); y < Math.min(FIG.H, Math.round(y1)); y++) {
  const row = y * FIG.W, seg = [];
  if (fm) { let s = -1; for (let x = 0; x <= FIG.W; x++) { const on = x < FIG.W && fm[row + x]; if (on && s < 0) s = x; if (!on && s >= 0) { if (x - s > 2) seg.push([s, x]); s = -1; } } }
  if (seg.length >= 3) { for (const [a, b] of [seg[0], seg[seg.length - 1]]) for (let x = Math.max(0, a - extra); x < Math.min(FIG.W, b + extra); x++) m[row + x] = 1; }
  else for (let x = 0; x < FIG.W; x++) if (Math.abs(x - B.cx) > B.rumpf - extra) m[row + x] = 1;
 }
 return m;
}
/* Weiten um r Bildpunkte (Quadrat), zwei Durchgänge mit laufendem Maximum */
function mDil(src, r) {
 if (r <= 0) return src.slice(); const W = FIG.W, H = FIG.H, t = new Uint8Array(W * H), o = new Uint8Array(W * H);
 for (let y = 0; y < H; y++) { let last = -1e9; const row = y * W; for (let x = 0; x < W; x++) { if (src[row + x]) last = x; if (x - last <= r) t[row + x] = 1; } last = 1e9; for (let x = W - 1; x >= 0; x--) { if (src[row + x]) last = x; if (last - x <= r) t[row + x] = 1; } }
 for (let x = 0; x < W; x++) { let last = -1e9; for (let y = 0; y < H; y++) { if (t[y * W + x]) last = y; if (y - last <= r) o[y * W + x] = 1; } last = 1e9; for (let y = H - 1; y >= 0; y--) { if (t[y * W + x]) last = y; if (last - y <= r) o[y * W + x] = 1; } }
 return o;
}

/* Figur-Maske (Alpha > 128) aus dem Bild */
const FIGMASK = {};
function figMask(g, imgData) { if (FIGMASK[g]) return FIGMASK[g]; const m = mNew(), d = imgData.data; for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 128 ? 1 : 0; return FIGMASK[g] = m; }

/* Bereich einer Kategorie (und Unterkategorie) für eine Figur.
   Gibt {zone, schutz} zurück: zone = hier darf das Teil liegen, schutz = hier darf es nie liegen (z. B. Gesicht bei Kleidung). */
function zoneOf(g, k, sub, fm) {
 const B = BODY[g], F = B.gesicht, dil = r => mDil(fm, r); ARMFM = fm;
 const gesicht = mEll(F.cx, F.cy, F.rx * 0.98, F.ry * 0.98);
 const unterGesicht = mAnd(gesicht, mBand(B.augen + 14, FIG.H));               /* Nase, Mund, Kinn */
 const haende = mAnd(mArme(B, B.handgelenk - 10, B.finger + 10), fm);
 let zone = mNew(), schutz = mNew();
 switch (k) {
  case 'gesicht': {
   const s = sub || 'augen';
   if (s === 'augen') zone = mEll(F.cx, B.augen, F.rx * 0.95, 26);
   else if (s === 'brauen') zone = mEll(F.cx, B.brauen, F.rx * 0.95, 18);
   else if (s === 'lippen') zone = mEll(F.cx, F.cy + F.ry * 0.62, F.rx * 0.5, 22);
   else if (s === 'bart') zone = mAnd(mEll(F.cx, F.cy + F.ry * 0.55, F.rx * 1.05, F.ry * 0.55), fm);
   else zone = mAnd(gesicht, mBand(B.brauen - 20, F.cy + F.ry));             /* Make-up: ganzes Gesicht unter der Stirn */
   break; }
  case 'haare': zone = mAndNot(mBox(B.cx - 230, B.kopfOben - 80, B.cx + 230, B.huefte + 40), unterGesicht); schutz = unterGesicht; break;
  case 'kopf': zone = mBox(B.cx - 230, Math.max(0, B.kopfOben - 200), B.cx + 230, B.brauen + 4); schutz = unterGesicht; break;
  case 'oberteil': zone = mOr(mAnd(mBand(B.kinn + 18, B.huefte - 6), dil(5)), mAnd(mArme(B, B.schulter, B.handgelenk + 15), dil(5))); schutz = mOr(gesicht, haende); break;   /* endet am Bund der Shorts (längere Teile: Kleider) */
  case 'kleid': zone = mOr(mOr(mAnd(mBand(B.kinn + 18, B.knoechel), dil(5)), mAnd(mBand(B.taille, B.knoechel), mBox(B.cx - 230, 0, B.cx + 230, FIG.H))), mAnd(mArme(B, B.schulter, B.handgelenk + 15), dil(5))); schutz = mOr(gesicht, haende); break;
  case 'jacke': zone = mOr(mAnd(mBand(B.kinn + 10, B.schritt + 120), dil(12)), mAnd(mArme(B, B.schulter, B.handgelenk + 25, 20), dil(10))); schutz = mOr(gesicht, haende); break;
  case 'unterteil': {
   const s = sub || 'hose', arme = mAnd(mArme(B, B.achsel, B.finger + 12), dil(2));
   if (s === 'hose') zone = mAnd(mBand(B.taille - 12, B.knoechel + 12), dil(6));
   else if (s === 'rock') zone = mAnd(mBand(B.taille - 12, B.knie + 160), mOr(dil(6), mBox(B.cx - 210, 0, B.cx + 210, FIG.H)));
   else if (s === 'beine') zone = mAnd(mBand(B.taille - 12, B.sohle + 4), dil(8));   /* v1133: ein Reiter für Strumpfhosen, Socken, Overknees, Stulpen */
   else if (s === 'strumpf') zone = mAnd(mBand(B.taille - 12, B.sohle + 4), dil(2));
   else if (s === 'socke') zone = mAnd(mBand(B.knoechel - 140, B.sohle + 4), dil(3));
   else if (s === 'ok') zone = mAnd(mBand(B.knie - 120, B.sohle + 4), dil(3));
   else zone = mAnd(mBand(B.knie + 40, B.knoechel + 40), dil(8));                /* Beinstulpen */
   zone = mAndNot(zone, arme); schutz = mOr(gesicht, arme); break; }
  case 'schuhe': {   /* unter den Füßen bis zum unteren Rand der Arbeitsfläche Platz für Sohlen und Absätze (02.12.2026) */
   const fuss = mAnd(mBand(B.sohle - 90, B.sohle + 1), fm), sp = new Uint8Array(FIG.W);
   for (let y = B.sohle - 90; y <= B.sohle; y++) for (let x = 0; x < FIG.W; x++) if (fuss[y * FIG.W + x]) for (let d = -36; d <= 36; d++) if (x + d >= 0 && x + d < FIG.W) sp[x + d] = 1;
   const unten = mNew(); for (let y = B.sohle - 90; y < FIG.H; y++) for (let x = 0; x < FIG.W; x++) if (sp[x]) unten[y * FIG.W + x] = 1;
   zone = mOr(mAnd(mBand(B.knoechel - 220, FIG.H), dil(16)), unten); schutz = gesicht; break; }
  case 'acc': zone = mBox(0, 0, FIG.W, FIG.H); break;                         /* überall, die Prüfung hält den Rest unverändert */
  case 'tasche': zone = mAnd(mBand(B.schulter, B.knie), dil(70)); schutz = gesicht; break;
  case 'schmuck': {
   const ohren = mOr(mEll(F.cx - F.rx * 1.05, B.augen + 30, 22, 55), mEll(F.cx + F.rx * 1.05, B.augen + 30, 22, 55));
   const hals = mAnd(mBand(B.kinn - 5, B.halsAnsatz + 90), dil(10));
   const hand = mAnd(mArme(B, B.handgelenk - 60, B.finger + 15), dil(10));
   const s = sub || 'schmuck';
   if (s === 'guertel') { zone = mAnd(mBand(B.taille - 25, B.huefte + 80), dil(30)); break; }          /* Gürtel: um Taille und Hüfte */
   if (s === 'piercing') { zone = mOr(mOr(gesicht, ohren), mAnd(mBand(B.taille - 60, B.huefte), dil(4))); break; }  /* Gesicht, Ohren, Bauchnabel */
   zone = mOr(mOr(mOr(ohren, hals), hand), gesicht); break; }                  /* Ketten, Armbänder, Ohrringe, Handstulpen */
  case 'bhut': case 'bhals': zone = mBox(0, 0, FIG.W, FIG.H); break;   /* Zubehör darf über den Rand der Begleiter-Fläche ragen (hohe Hüte) */
  case 'avatar': case 'begleiter': case 'objekt': { const f = KATS.find(c => c.k === k).frei; zone = mBox(f.x, f.y, f.x + f.w, f.y + f.h); break; }   /* freie Designs: ganze Fläche, nichts geschützt */
  default: zone = mNew();
 }
 const roh = zone; zone = mAndNot(zone, schutz);
 /* Seit 30.11.2026 abends keine roten Schutzflächen mehr (Inaya: „die lila Flächen zeigen schon, wo man malen darf“): die Zone ist die ganze
    lila Fläche, nichts ist extra geschützt. Wo eine Kategorie Gesicht/Arme nicht braucht, ist das schon in der Zone selbst ausgespart. */
 return {zone: roh, schutz: mNew(), roh};
}

/* Maske als halbdurchsichtige Farbfläche zeichnen (für die Vorschau der Passform) */
function maskToCanvas(m, rgba) {
 const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d'), d = x.createImageData(FIG.W, FIG.H);
 for (let i = 0; i < m.length; i++) if (m[i]) { d.data[i * 4] = rgba[0]; d.data[i * 4 + 1] = rgba[1]; d.data[i * 4 + 2] = rgba[2]; d.data[i * 4 + 3] = rgba[3]; }
 x.putImageData(d, 0, 0); return c;
}
