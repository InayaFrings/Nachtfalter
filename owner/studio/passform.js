/* Noctibat Fashion-Studio: Passform-System.
   Die KI liefert ein ganzes Bild (Figur mit Teil). Übernommen wird davon NUR das Teil, und nur innerhalb des Bereichs der Kategorie.
   Ergebnis = eigene Ebene (768 × 1600, durchsichtig) über der unveränderten Grundfigur. Danach prüft pruefe(), dass das stimmt. */
const BG = [235, 235, 235];                                         /* Hintergrund, auf dem die Figur an die KI geht */

/* Eingabebild für die KI: Grundfigur auf hellgrauem Grund (JPEG, wie bei den Versuchen mit FLUX.2) */
function eingabeBild(figImg) {
 const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d');
 x.fillStyle = `rgb(${BG})`; x.fillRect(0, 0, FIG.W, FIG.H); x.drawImage(figImg, 0, 0); return c.toDataURL('image/jpeg', 0.92);
}
function imageDataOf(img) { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d'); x.drawImage(img, 0, 0, FIG.W, FIG.H); return x.getImageData(0, 0, FIG.W, FIG.H); }

/* Zusammenhängende Stücke einer Maske (4er-Nachbarschaft); gibt Label-Array und Größen zurück */
function stuecke(m) {
 const W = FIG.W, H = FIG.H, lab = new Int32Array(W * H), sizes = [0], st = new Int32Array(W * H); let n = 0;
 for (let i = 0; i < m.length; i++) { if (!m[i] || lab[i]) continue; n++; let top = 0, cnt = 0; st[top++] = i; lab[i] = n;
  while (top) { const p = st[--top]; cnt++; const x = p % W, y = (p / W) | 0;
   if (x > 0 && m[p - 1] && !lab[p - 1]) { lab[p - 1] = n; st[top++] = p - 1; } if (x < W - 1 && m[p + 1] && !lab[p + 1]) { lab[p + 1] = n; st[top++] = p + 1; }
   if (y > 0 && m[p - W] && !lab[p - W]) { lab[p - W] = n; st[top++] = p - W; } if (y < H - 1 && m[p + W] && !lab[p + W]) { lab[p + W] = n; st[top++] = p + W; } }
  sizes.push(cnt); }
 return {lab, sizes};
}
function mErode(m, r) { const inv = mNew(); for (let i = 0; i < m.length; i++) inv[i] = m[i] ? 0 : 1; const d = mDil(inv, r); const o = mNew(); for (let i = 0; i < m.length; i++) o[i] = d[i] ? 0 : 1; return o; }
/* Löcher füllen: alles, was nicht vom Rand aus erreichbar ist */
function mFill(m) {
 const W = FIG.W, H = FIG.H, out = new Uint8Array(W * H), st = new Int32Array(W * H); let top = 0;
 const push = p => { if (!m[p] && !out[p]) { out[p] = 1; st[top++] = p; } };
 for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); } for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
 while (top) { const p = st[--top], x = p % W, y = (p / W) | 0; if (x > 0) push(p - 1); if (x < W - 1) push(p + 1); if (y > 0) push(p - W); if (y < H - 1) push(p + W); }
 const o = mNew(); for (let i = 0; i < o.length; i++) o[i] = out[i] ? 0 : 1; return o;
}

/* Teil aus dem KI-Bild herauslösen.
   orig = Grundfigur (ImageData mit Alpha), gen = KI-Bild (ImageData, gleiche Größe), z = zoneFor(...)
   Rückgabe: Ebene als Canvas + Maske + Kennzahlen */
function herausloesen(orig, gen, z, opt = {}) {
 const N = FIG.W * FIG.H, o = orig.data, g = gen.data, schwelle = opt.schwelle || 30;
 const kand = mNew();
 /* Hintergrundfarbe, die die KI tatsächlich gemalt hat (Median der vier Ecken), meist etwas dunkler als unser Grau */
 const ecken = []; for (const [x0, y0] of [[4, 4], [FIG.W - 28, 4], [4, FIG.H - 28], [FIG.W - 28, FIG.H - 28]]) for (let y = y0; y < y0 + 24; y += 4) for (let x = x0; x < x0 + 24; x += 4) { const i = (y * FIG.W + x) * 4; ecken.push([g[i], g[i + 1], g[i + 2]]); }
 const med = k => ecken.map(c => c[k]).sort((a, b) => a - b)[ecken.length >> 1], KB = [med(0), med(1), med(2)];
 /* KI-Hintergrund samt hellem Saum: vom Bildrand aus durch alle hellen, ungesättigten Punkte füllen (helle Kleidung hat eine Kontur und bleibt) */
 const kbl = (KB[0] + KB[1] + KB[2]) / 3, bgLike = mNew();
 for (let i = 0; i < N; i++) { const r = g[i * 4], gg = g[i * 4 + 1], b = g[i * 4 + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b); if (mx - mn < 18 && (r + gg + b) / 3 > kbl - 22) bgLike[i] = 1; }
 const genBGrand = mAndNot(bgLike, mFill(mAndNot(mNew().fill(1), bgLike)));   /* mit dem Rand verbundene helle Fläche */
 /* auch eingeschlossene helle Flächen (zwischen Arm und Rumpf) sind KI-Hintergrund, außer das Teil ist selbst hell:
    das erkennt man daran, dass dann im Bereich viel mehr helle Fläche als nur ein Saum übrig wäre */
 let hellZ = 0, zone = 0; for (let i = 0; i < N; i++) if (z.zone[i]) { zone++; if (bgLike[i] && !genBGrand[i]) hellZ++; }
 const genBG = hellZ < zone * 0.12 ? bgLike : genBGrand;
 const haut = opt.haut ? hautModell(orig) : null;                            /* Kleidung: was die KI als Haut malt, ist nie Stoff */
 /* Wo die Grundfigur ihr schwarzes Top bzw. ihre Shorts hat und das neue Teil sie bedecken soll, zählt jeder Stoffpunkt der KI,
    auch wenn er zufällig genauso dunkel ist wie das alte Teil (sonst Löcher im neuen Teil) */
 const B = BODY[opt.g || ST.g], alt = mNew();
 /* erst ab kurz über der Achsel: darüber liegen nur die Träger; malt die KI sie mit, sind sie kein Teil des neuen Oberteils */
 const reihen = {oberteil: [B.achsel - 30, B.huefte - 60], kleid: [B.achsel - 30, B.schritt + 20], jacke: [B.achsel - 30, B.huefte - 60], unterteil: [B.huefte - 50, B.schritt + 20]}[opt.kat];
 if (reihen && (B.altesTop || opt.kat === 'unterteil')) for (let y = reihen[0]; y < reihen[1]; y++) for (let x = 0; x < FIG.W; x++) { const i = y * FIG.W + x; if (o[i * 4 + 3] > 200 && o[i * 4] * .299 + o[i * 4 + 1] * .587 + o[i * 4 + 2] * .114 < 60) alt[i] = 1; }
 for (let i = 0; i < N; i++) {
  if (!z.zone[i]) continue;
  if (haut && haut(g[i * 4], g[i * 4 + 1], g[i * 4 + 2])) continue;
  const a = o[i * 4 + 3] / 255;                                               /* Original auf dem gleichen Grund wie bei der KI */
  const r = o[i * 4] * a + BG[0] * (1 - a), gg = o[i * 4 + 1] * a + BG[1] * (1 - a), b = o[i * 4 + 2] * a + BG[2] * (1 - a);
  const d = Math.max(Math.abs(g[i * 4] - r), Math.abs(g[i * 4 + 1] - gg), Math.abs(g[i * 4 + 2] - b));
  /* Hintergrund der KI ist nie das Teil: wo die KI schmaler gemalt hat, schaut ihr grauer Grund heraus */
  const bgNah = Math.abs(g[i * 4] - KB[0]) < 16 && Math.abs(g[i * 4 + 1] - KB[1]) < 16 && Math.abs(g[i * 4 + 2] - KB[2]) < 16;
  /* wo die Grundfigur durchsichtig ist (neben dem Körper), zählt nur, was sich deutlich vom KI-Grund abhebt */
  const dkb = Math.max(Math.abs(g[i * 4] - KB[0]), Math.abs(g[i * 4 + 1] - KB[1]), Math.abs(g[i * 4 + 2] - KB[2]));
  /* unter dem Oberteil liegen die Shorts der Grundfigur: dort zählt nur eine deutliche Änderung (sonst landet ein nachgemalter Bund im Oberteil) */
  const sw = opt.kat === 'oberteil' && i >= (B.huefte - 20) * FIG.W ? 70 : schwelle;
  if (B.altesTop && ['oberteil', 'kleid', 'jacke'].includes(opt.kat) && i < (B.achsel - 30) * FIG.W && o[i * 4 + 3] > 120 && (o[i * 4] * .299 + o[i * 4 + 1] * .587 + o[i * 4 + 2] * .114) < 70 && d < 45) continue;   /* alter Träger, von der KI nur nachgemalt */
  if ((d > sw || alt[i]) && !bgNah && !genBG[i] && (a > 0.5 || dkb > 42)) kand[i] = 1;
 }
 /* aufräumen: Krümel weg, kleine Lücken zu, Löcher füllen, nur große Stücke */
 let m = mDil(mErode(kand, 1), 1);
 m = mErode(mDil(m, 3), 3);
 m = mFill(m);
 const {lab, sizes} = stuecke(m), min = Math.max(250, (opt.minAnteil || 0.04) * Math.max(...sizes.slice(1), 0));
 for (let i = 0; i < N; i++) if (m[i] && sizes[lab[i]] < min) m[i] = 0;
 for (let i = 0; i < N; i++) if (!z.zone[i]) m[i] = 0;                        /* nie außerhalb des Bereichs */
 /* Saum säubern: am Rand (2 px) fliegt raus, was deutlich heller als der Stoff daneben und ungesättigt ist (KI-Hintergrund, Lichtsaum) oder Haut */
 const innen = mErode(m, 3), lum = i => g[i * 4] * .299 + g[i * 4 + 1] * .587 + g[i * 4 + 2] * .114;
 const sumL = new Float32Array(N), cnt = new Float32Array(N);
 for (let i = 0; i < N; i++) if (innen[i]) { sumL[i] = lum(i); cnt[i] = 1; }
 const box = (arr, r) => { const W = FIG.W, H = FIG.H, t = new Float32Array(N), o2 = new Float32Array(N);
  for (let y = 0; y < H; y++) { let acc = 0; for (let x = -r; x < W; x++) { if (x + r < W) acc += arr[y * W + x + r]; if (x - r - 1 >= 0) acc -= arr[y * W + x - r - 1]; if (x >= 0) t[y * W + x] = acc; } }
  for (let x = 0; x < W; x++) { let acc = 0; for (let y = -r; y < H; y++) { if (y + r < H) acc += t[(y + r) * W + x]; if (y - r - 1 >= 0) acc -= t[(y - r - 1) * W + x]; if (y >= 0) o2[y * W + x] = acc; } } return o2; };
 const sL = box(sumL, 6), sC = box(cnt, 6), saum = mAndNot(m, mErode(m, 2));
 let weg = 0;
 for (let i = 0; i < N; i++) { if (!saum[i] || sC[i] < 1) continue; const ref = sL[i] / sC[i], r = g[i * 4], gg = g[i * 4 + 1], b = g[i * 4 + 2], sat = Math.max(r, gg, b) - Math.min(r, gg, b);
  if ((lum(i) > ref + 45 && sat < 30) || (haut && haut(r, gg, b))) { m[i] = 0; weg++; } }
 /* Hautflecken, die die KI am Hals, an Schultern oder Bauch gemalt hat, gehören nicht zum Teil (an den Armen nicht, wegen Netzärmeln) */
 if (haut) { const lock = hautModell(orig, 1), fm = figMask(opt.g || ST.g, orig); ARMFM = fm; const arme = mArme(BODY[opt.g || ST.g], 0, FIG.H);
  for (let i = 0; i < N; i++) { if (!m[i] || arme[i] || innen[i] && !lock(g[i * 4], g[i * 4 + 1], g[i * 4 + 2])) continue; const ol = o[i * 4] * .299 + o[i * 4 + 1] * .587 + o[i * 4 + 2] * .114;
   if (o[i * 4 + 3] > 200 && ol > 90 && lock(g[i * 4], g[i * 4 + 1], g[i * 4 + 2])) { m[i] = 0; weg++; } }
  const {lab, sizes} = stuecke(m), gross = Math.max(...sizes.slice(1), 0); for (let i = 0; i < N; i++) if (m[i] && sizes[lab[i]] < Math.max(250, gross * 0.04)) m[i] = 0; }
 /* glatte Kante: Maske weichzeichnen und neu schneiden, Übergang 1 px weich (nur im Bereich) */
 const mf = new Float32Array(N); for (let i = 0; i < N; i++) mf[i] = m[i];
 const bl = box(box(mf, 1), 1);
 const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d'), out = x.createImageData(FIG.W, FIG.H), d = out.data;
 for (let i = 0; i < N; i++) {
  if (!z.zone[i]) { m[i] = 0; continue; }
  const v = bl[i] / 81, al = Math.round(Math.max(0, Math.min(1, (v - 0.35) / 0.3)) * 255); m[i] = al > 127 ? 1 : 0; if (!al) continue;
  /* Farbe am weichen Rand vom nächsten Stoffpunkt nehmen, nicht vom KI-Hintergrund */
  let k = i; if (!innen[i] && (genBG[i] || (haut && haut(g[i * 4], g[i * 4 + 1], g[i * 4 + 2])))) { for (const dd of [1, -1, FIG.W, -FIG.W, 2, -2, 2 * FIG.W, -2 * FIG.W]) { const j = i + dd; if (j >= 0 && j < N && innen[j]) { k = j; break; } } }
  d[i * 4] = g[k * 4]; d[i * 4 + 1] = g[k * 4 + 1]; d[i * 4 + 2] = g[k * 4 + 2]; d[i * 4 + 3] = al;
 }
 x.putImageData(out, 0, 0);
 let flaeche = 0, zf = 0; for (let i = 0; i < N; i++) { flaeche += m[i]; zf += z.zone[i]; }
 return {ebene: c, maske: m, flaeche, zoneFlaeche: zf, saumWeg: weg, bg: genBG};
}

/* Hautfarbe der Grundfigur lernen (deckende, helle, rötliche Punkte) und als Prüf-Funktion zurückgeben */
const HAUT = {};
function hautModell(orig, locker = 0) {
 const key = orig.data.length + ':' + orig.data[4000] + ':' + locker; if (HAUT[key]) return HAUT[key];
 const o = orig.data, A = [], B = [], L = [];
 for (let i = 0; i < o.length; i += 4 * 7) { if (o[i + 3] < 250) continue; const r = o[i], g = o[i + 1], b = o[i + 2], l = r * .299 + g * .587 + b * .114; if (l < 110 || r < b + 8 || r < g) continue; A.push(r - g); B.push(r - b); L.push(l); }
 const ms = v => { const m = v.reduce((a, b) => a + b, 0) / v.length; return [m, Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) || 1]; };
 const [ma, sa] = ms(A), [mb, sb] = ms(B), [ml, sl] = ms(L);
 const ka = locker ? 3.4 : 2.5, kl = locker ? 4 : 3;
 return HAUT[key] = (r, g, b) => { const l = r * .299 + g * .587 + b * .114; return Math.abs(r - g - ma) < ka * sa + 2 + locker * 3 && Math.abs(r - b - mb) < ka * sb + 2 + locker * 3 && l > ml - kl * sl && r > b; };
}

/* Prüfungen. Gibt Liste {ok, text, hart} zurück; hart = darf so nicht in den Shop */
function pruefe(origImg, ebeneCanvas, z, kat) {
 if (freiOf(kat)) return pruefeFrei(ebeneCanvas, katOf(kat).pet ? {x: 0, y: 0, w: FIG.W, h: FIG.H} : freiOf(kat));
 const L = [], add = (ok, text, hart = true) => L.push({ok, text, hart});
 const e = ebeneCanvas.getContext('2d').getImageData(0, 0, FIG.W, FIG.H).data, N = FIG.W * FIG.H;
 add(ebeneCanvas.width === FIG.W && ebeneCanvas.height === FIG.H, `Größe ${ebeneCanvas.width} × ${ebeneCanvas.height} (soll ${FIG.W} × ${FIG.H})`);
 let aussen = 0, deck = 0, halb = 0; for (let i = 0; i < N; i++) { const a = e[i * 4 + 3]; if (!a) continue; if (!z.zone[i]) aussen++; if (a === 255) deck++; else halb++; }
 add(aussen === 0, aussen === 0 ? 'Nichts außerhalb des Passform-Bereichs' : `${aussen} Bildpunkte außerhalb des Bereichs`);
 add(deck + halb > 0, deck > 0 ? 'Transparenz: Teil deckend, Rest durchsichtig' : halb > 0 ? 'Transparenz: Teil halb durchsichtig (Deckkraft eingestellt)' : 'Leere Ebene: die KI hat hier nichts gemalt');
 /* Figur bleibt unverändert: Bild = Grundfigur + Ebene; außerhalb der Ebene müssen alle Punkte gleich der Grundfigur sein */
 const comp = document.createElement('canvas'); comp.width = FIG.W; comp.height = FIG.H; const cx = comp.getContext('2d'); cx.drawImage(origImg, 0, 0); cx.drawImage(ebeneCanvas, 0, 0);
 const cd = cx.getImageData(0, 0, FIG.W, FIG.H).data, od = imageDataOf(origImg).data; let anders = 0;
 for (let i = 0; i < N; i++) { if (e[i * 4 + 3]) continue; for (let k = 0; k < 4; k++) if (cd[i * 4 + k] !== od[i * 4 + k]) { anders++; break; } }
 add(anders === 0, anders === 0 ? 'Grundfigur außerhalb des Teils Pixel für Pixel unverändert' : `${anders} Bildpunkte der Grundfigur verändert`);
 /* Reste: viele kleine Inseln deuten auf Bildfehler */
 const m = mNew(); for (let i = 0; i < N; i++) m[i] = e[i * 4 + 3] > 200 ? 1 : 0; const {sizes} = stuecke(m), inseln = sizes.slice(1).filter(s => s < 400).length;
 add(inseln <= 3, inseln <= 3 ? 'Keine losen Reste' : `${inseln} kleine lose Stücke`, false);
 /* Kleidung: altes Top/Shorts der Grundfigur muss bedeckt sein, wenn das Teil dort liegt */
 if (['oberteil', 'kleid'].includes(kat) && BODY[ST.g].altesTop) {
  const B = BODY[ST.g]; let alt = 0, altDeck = 0;
  for (let y = B.halsAnsatz; y < B.huefte - 60; y++) for (let x = 0; x < FIG.W; x++) { const i = y * FIG.W + x; if (od[i * 4 + 3] < 200 || !z.zone[i]) continue; const l = (od[i * 4] * .299 + od[i * 4 + 1] * .587 + od[i * 4 + 2] * .114); if (l < 50) { alt++; if (e[i * 4 + 3] > 200) altDeck++; } }
  if (alt > 200) add(altDeck / alt > 0.97, altDeck / alt > 0.97 ? 'Altes Top ist ganz bedeckt' : `Altes Top schaut noch heraus (${Math.round(100 - altDeck / alt * 100)} %)`, false);
 }
 return L;
}

/* Anliegen: Die KI malt Kleidung oft schmaler als die Grundfigur, dann schaut daneben Haut heraus.
   Je Zeile und je Körperstück der Grundfigur (Rumpf, Bein, Arm, oder Arm+Rumpf, wo sie sich berühren):
   1. schmale Lücken im Teil (bis 24 px, z. B. zwischen Ärmel und Rumpf) werden aus beiden Seiten gefüllt,
   2. liegt das Teil am Rand des Stücks nicht an, wird sein äußerster Lauf bis an den Rand gezogen (Farben gedehnt).
   Breite Lücken wie der Halsausschnitt bleiben frei. Nichts wird dazuerfunden, alles liegt im Passform-Bereich. */
/* Sperre je Ebene (Inaya 30.11.2026): Übernommen wird nur, was zum Teil gehört.
   Haare und Kopfbedeckung: nur Stücke, die am Kopf hängen (lose Teile wie Ketten, Ohrringe weiter unten oder Stoff an den Schultern fallen weg).
   Schuhe: nur Stücke an den Füßen. Haut, die die KI malt, ist bei Haaren, Kopfbedeckung, Taschen und Accessoires nie Teil (über herausloesen). */
function nurKategorie(ebene, orig, kat, sub, g) {
 const B = BODY[g], F = B.gesicht; let anker = null;
 if (kat === 'haare') anker = mEll(F.cx, F.cy - F.ry * .25, F.rx * 1.9, F.ry * 1.45);
 else if (kat === 'kopf') anker = mEll(F.cx, B.kopfOben + 25, F.rx * 2.2, F.ry * .95);
 else if (kat === 'schuhe') anker = mBand(B.knoechel - 30, FIG.H);
 if (!anker) return 0;
 const x = ebene.getContext('2d'), img = x.getImageData(0, 0, FIG.W, FIG.H), e = img.data, m = mNew();
 for (let i = 0; i < m.length; i++) m[i] = e[i * 4 + 3] > 40 ? 1 : 0;
 const {lab, sizes} = stuecke(m), behalten = new Uint8Array(sizes.length);
 for (let i = 0; i < m.length; i++) if (lab[i] && anker[i]) behalten[lab[i]] = 1;
 let n = 0; for (let i = 0; i < m.length; i++) if (lab[i] && !behalten[lab[i]] && e[i * 4 + 3]) { e[i * 4 + 3] = 0; n++; }
 x.putImageData(img, 0, 0); return n;
}

/* Schnittmaske Oberkörper: je Zeile linke und rechte Kante des Rumpfs (ohne Arme).
   Unter der Achsel (Arm getrennt) = mittleres Stück der Figur. Darüber, wo Arm und Brust sich berühren, wird die Körperlinie aus dem Bild der
   Figur nach oben verfolgt (stärkste Helligkeitskante, je Zeile höchstens 3 px seitlich), bis zur Achsel. Ergebnis wird je Figur gemerkt. */
const RUMPF = {};
function rumpfGrenzen(g, orig) {
 if (RUMPF[g]) return RUMPF[g];
 const B = BODY[g], W = FIG.W, o = orig.data, fm = figMask(g, orig), TL = new Int16Array(FIG.H).fill(-1), TR = new Int16Array(FIG.H).fill(-1);
 const segs = y => { const r = [], row = y * W; let s = -1; for (let xx = 0; xx <= W; xx++) { const on = xx < W && fm[row + xx]; if (on && s < 0) s = xx; if (!on && s >= 0) { if (xx - s > 2) r.push([s, xx - 1]); s = -1; } } return r; };
 const L = (x, y) => { let v = 0; for (let d = -2; d <= 2; d++) { const i = ((y + d) * W + x) * 4; v += o[i] * .3 + o[i + 1] * .59 + o[i + 2] * .11; } return v / 5; };
 let ay = -1; for (let y = B.achsel - 40; y < B.huefte; y++) if (segs(y).length >= 3) { ay = y; break; }
 if (ay < 0) return RUMPF[g] = {TL, TR, top: FIG.H, ay: FIG.H};
 for (let y = ay; y < B.handgelenk; y++) { const sg = segs(y); if (sg.length >= 3) { const m = sg.slice(1, -1); TL[y] = m[0][0]; TR[y] = m[m.length - 1][1]; } }
 const top = B.achsel; let xl = TL[ay], xr = TR[ay];
 for (let y = ay - 1; y >= top; y--) {
  for (const side of [0, 1]) { const x0 = side ? xr : xl; let best = x0, bv = -1;
   for (let x = x0 - 3; x <= x0 + 3; x++) { if (!fm[y * W + x]) continue; const gr = Math.abs(L(x + 2, y) - L(x - 2, y)); if (gr > bv) { bv = gr; best = x; } }
   if (side) xr = TR[y] = best; else xl = TL[y] = best; }
 }
 return RUMPF[g] = {TL, TR, top, ay};
}

/* Rumpf-Stoff, der auf den Arm läuft (die KI malt den Körper oft breiter), wird an der Schnittmaske abgeschnitten.
   Ein Ärmel bleibt: In Zeilen, in denen das Teil auch die Außenseite des Arms bedeckt, ist dort Ärmel, sonst nur Überstand. */
function armUeberstand(ebene, orig, kat, g) {
 if (!['oberteil', 'kleid', 'jacke'].includes(kat)) return 0;
 const B = BODY[g], W = FIG.W, R = rumpfGrenzen(g, orig), fm = figMask(g, orig), x = ebene.getContext('2d'), img = x.getImageData(0, 0, W, FIG.H), e = img.data;
 const y1 = B.handgelenk, rows = [];
 for (let y = R.top; y < y1; y++) {
  if (R.TL[y] < 0) { rows.push(null); continue; }
  const row = y * W; let a = -1, b = -1; for (let xx = 0; xx < W; xx++) if (fm[row + xx]) { if (a < 0) a = xx; b = xx; }
  const q = {y, L: null, R: null};
  const deck = (u, v) => { let c = 0, n = 0; for (let k = u; k <= v; k++) { if (!fm[row + k]) continue; n++; if (e[(row + k) * 4 + 3] > 200) c++; } return n ? c / n : 0; };
  if (R.TL[y] - a > 10) { const w = R.TL[y] - a; q.L = {u: a, v: R.TL[y] - 2, d: deck(a, a + Math.round(w * .3))}; }
  if (b - R.TR[y] > 10) { const w = b - R.TR[y]; q.R = {u: R.TR[y] + 2, v: b, d: deck(b - Math.round(w * .3), b)}; }
  rows.push(q);
 }
 let n = 0;
 rows.forEach((q, i) => { if (!q) return; for (const sd of ['L', 'R']) {
  const a = q[sd]; if (!a) continue; const v = []; for (let d = -6; d <= 6; d++) { const r = rows[i + d]; if (r && r[sd]) v.push(r[sd].d); }
  v.sort((p, r) => p - r); if (v[v.length >> 1] >= .5) continue;          /* Ärmel */
  const row = q.y * W; for (let k = a.u; k <= a.v; k++) if (e[(row + k) * 4 + 3]) { e[(row + k) * 4 + 3] = 0; n++; }
 } });
 x.putImageData(img, 0, 0); return n;
}

/* Ärmel auf den echten Arm legen (Oberteile, Kleider, Jacken).
   Die KI malt den Arm oft schmaler oder breiter als die Grundfigur; dann läge Körper-Stoff (oder der Druck von der Brust) auf der Innenseite
   des Arms. Je Zeile (getrennter Arm und bis 40 Zeilen über der Achsel): Wo der Ärmel der KI aufhört, erkennt man daran, dass sich die Farbe
   gegenüber der Ärmelmitte deutlich ändert oder nichts mehr da ist. Der Ärmel wird dann auf den ganzen Arm der Figur gestreckt bzw. gestaucht,
   und die echte Lücke zwischen Arm und Rumpf bleibt frei (außer bei Jacken). */
function aermelRichten(ebene, orig, kat, g) {
 if (!['oberteil', 'kleid', 'jacke'].includes(kat)) return 0;
 const B = BODY[g], W = FIG.W, x = ebene.getContext('2d'), img = x.getImageData(0, 0, W, FIG.H), e = img.data, src = new Uint8ClampedArray(e);
 const fm = figMask(g, orig), y1 = Math.min(B.handgelenk - 20, kat === 'oberteil' ? B.huefte - 10 : B.huefte + 40);
 const segs = y => { const r = [], row = y * W; let s = -1; for (let xx = 0; xx <= W; xx++) { const on = xx < W && fm[row + xx]; if (on && s < 0) s = xx; if (!on && s >= 0) { if (xx - s > 2) r.push([s, xx - 1]); s = -1; } } return r; };
 let ay = -1, aL = 0, aR = 0; for (let y = B.achsel - 40; y < y1; y++) { const sg = segs(y); if (sg.length >= 3) { ay = y; aL = sg[0][1]; aR = sg[sg.length - 1][0]; break; } }
 if (ay < 0) return 0;
 /* Farbe einer Spalte, über ±4 Zeilen gemittelt (nur deckende Punkte); null = dort ist nichts */
 const col = (y, k) => { let r = 0, gg = 0, bb = 0, c = 0; for (let d = -4; d <= 4; d++) { const i = (y + d) * W + k; if (src[i * 4 + 3] > 200) { r += src[i * 4]; gg += src[i * 4 + 1]; bb += src[i * 4 + 2]; c++; } } return c < 5 ? null : [r / c, gg / c, bb / c]; };
 const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
 const rows = [];
 for (let y = ay - 60; y < y1; y++) {
  const sg = segs(y), getrennt = sg.length >= 3, q = {y};
  for (const side of ['L', 'R']) {
   let l, r, ts;
   if (getrennt) { if (side === 'L') { [l, r] = sg[0]; ts = sg[1][0]; } else { [l, r] = sg[sg.length - 1]; ts = sg[sg.length - 2][1]; } }
   else { if (!sg.length) continue; if (side === 'L') { l = sg[0][0]; r = aL; ts = aL + 1; } else { r = sg[sg.length - 1][1]; l = aR; ts = aR - 1; } }
   const wdt = r - l; if (wdt < 16) continue;
   const dir = side === 'L' ? 1 : -1, aussen = side === 'L' ? l : r, innen = side === 'L' ? r : l;
   /* Bezugsfarbe: Median der äußeren Ärmelhälfte */
   const ref = []; for (let t = .15; t <= .5; t += .05) { const c = col(y, Math.round(aussen + dir * wdt * t)); if (c) ref.push(c); }
   if (ref.length < 4) continue; const md = k => ref.map(c => c[k]).sort((u, v) => u - v)[ref.length >> 1], R0 = [md(0), md(1), md(2)];
   const grenze = getrennt ? (side === 'L' ? Math.min(innen + 20, ts + 4) : Math.max(innen - 20, ts - 4)) : innen + dir * 6;
   let edge = -1, run = 0;
   for (let k = Math.round(aussen + dir * wdt * .5); dir > 0 ? k <= grenze : k >= grenze; k += dir) {
    const c = col(y, k); if (!c || dist(c, R0) > 60) { if (++run >= 3) { edge = k - dir * 2; break; } } else run = 0;
   }
   q[side] = {l, r, ts, edge, getrennt, ref: R0};
  }
  rows.push(q);
 }
 const med = (i, side) => { const v = []; for (let d = -5; d <= 5; d++) { const q = rows[i + d]; if (q && q[side] && q[side].edge >= 0) v.push(q[side].edge); } if (v.length < 5) return -1; v.sort((u, w) => u - w); return v[v.length >> 1]; };
 let n = 0; const cp = (to, from) => { e[to * 4] = src[from * 4]; e[to * 4 + 1] = src[from * 4 + 1]; e[to * 4 + 2] = src[from * 4 + 2]; e[to * 4 + 3] = 255; n++; };
 /* Zeilen über der Achsel nehmen die Kante der ersten getrennten Zeilen und laufen nach oben aus (keine waagerechte Stufe, der Druck bleibt) */
 const firstSep = side => { for (let i = 0; i < rows.length; i++) if (rows[i][side] && rows[i][side].getrennt) { const v = med(i, side); if (v >= 0) return v; } return -1; };
 const fs = {L: firstSep('L'), R: firstSep('R')};
 rows.forEach((q, i) => { for (const side of ['L', 'R']) {
  const a = q[side]; if (!a) continue; const row = q.y * W, {l, r, ts} = a;
  if (a.getrennt && kat !== 'jacke') { if (side === 'L') { for (let k = r + 2; k <= ts - 2; k++) if (!fm[row + k]) e[(row + k) * 4 + 3] = 0; } else { for (let k = ts + 2; k <= l - 2; k++) if (!fm[row + k]) e[(row + k) * 4 + 3] = 0; } }
  let ed = a.getrennt ? med(i, side) : med(i, side); if (!a.getrennt && ed < 0) ed = fs[side]; if (ed < 0) continue;
  /* über der Achsel (Arm und Rumpf berühren sich): nur dunklen Stoff ersetzen, der Druck von der Brust bleibt; oben läuft es aus */
  const oben = !a.getrennt, f = oben ? Math.min(1, Math.max(0, (q.y - (ay - 60)) / 15)) : 1, lumR = .299 * a.ref[0] + .587 * a.ref[1] + .114 * a.ref[2];
  const darf = k => { if (!oben) return true; const c = col(q.y, k); return !c || (.299 * c[0] + .587 * c[1] + .114 * c[2]) < lumR - 22; };
  /* Ärmel gespiegelt bis an die Innenkante des Arms fortsetzen (Muster bleibt gleich groß; 4 px vor der Kante, damit keine Naht doppelt wird) */
  if (side === 'L') { const ax = ed - 4; if (ax - l < 8 || r - ax < 4) continue; const bis = Math.round(ax + (r - ax) * f);
   for (let k = ax + 1; k <= bis; k++) { if (!fm[row + k] || !darf(k)) continue; let sx = ax - (k - ax); while (sx < l) sx += (ax - l); if (src[(row + sx) * 4 + 3] > 120) cp(row + k, row + sx); } }
  else { const ax = ed + 4; if (r - ax < 8 || ax - l < 4) continue; const bis = Math.round(ax - (ax - l) * f);
   for (let k = ax - 1; k >= bis; k--) { if (!fm[row + k] || !darf(k)) continue; let sx = ax + (ax - k); while (sx > r) sx -= (r - ax); if (src[(row + sx) * 4 + 3] > 120) cp(row + k, row + sx); } }
 } });
 x.putImageData(img, 0, 0); return n;
}

function anliegen(ebene, orig, z, maxLuecke = 40) {
 const x = ebene.getContext('2d'), img = x.getImageData(0, 0, FIG.W, FIG.H), e = img.data, o = orig.data, W = FIG.W;
 const src = new Uint8ClampedArray(e); let n = 0;
 const arme = mArme(BODY[ST.g], 0, FIG.H);                      /* an den Armen nichts ziehen (Ärmel und Netz bleiben, wie die KI sie malt) */
 const set = (row, k, k0, k1, f) => { if (!z.zone[row + k]) return; for (let c = 0; c < 3; c++) e[(row + k) * 4 + c] = src[(row + k0) * 4 + c] * (1 - f) + src[(row + k1) * 4 + c] * f; e[(row + k) * 4 + 3] = 255; n++; };
 for (let y = 0; y < FIG.H; y++) {
  const row = y * W, on = k => src[(row + k) * 4 + 3] > 200; let s = -1;
  for (let xx = 0; xx <= W; xx++) {
   const fig = xx < W && o[(row + xx) * 4 + 3] > 128;
   if (fig && s < 0) s = xx;
   if (fig || s < 0) continue;
   const a = s, b = xx - 1; s = -1; if (b - a < 4) continue;
   let armAnteil = 0; for (let k = a; k <= b; k++) armAnteil += arme[row + k]; if (armAnteil > (b - a + 1) * 0.5) continue;
   const runs = []; let r0 = -1;
   for (let k = Math.max(0, a - 4); k <= Math.min(W - 1, b + 4) + 1; k++) { const v = k <= Math.min(W - 1, b + 4) && on(k); if (v && r0 < 0) r0 = k; if (!v && r0 >= 0) { runs.push([r0, k - 1]); r0 = -1; } }
   if (!runs.length) continue;
   for (let i = 0; i + 1 < runs.length; i++) { const L = runs[i][1], R = runs[i + 1][0]; if (R - L - 1 > maxLuecke) continue; for (let k = L + 1; k < R; k++) set(row, k, L, R, (k - L) / (R - L)); }   /* auch zwischen Rumpf und Ärmel */
   const wdt = b - a + 1, first = runs[0], last = runs[runs.length - 1], weit = Math.min(32, Math.max(6, wdt * 0.3));
   /* Rand: Stoff von innen gespiegelt nach außen fortsetzen (behält Muster und Schattierung, keine Streifen) */
   if (first[0] > a && first[0] - a <= weit && first[1] - first[0] >= 2 * (first[0] - a)) { const gl = first[0]; for (let k = a; k < gl; k++) if (!arme[row + k]) { const m2 = Math.min(first[1], gl + (gl - k)); set(row, k, m2, m2, 0); } }
   if (last[1] < b && b - last[1] <= weit && last[1] - last[0] >= 2 * (b - last[1])) { const gr = last[1]; for (let k = gr + 1; k <= b; k++) if (!arme[row + k]) { const m2 = Math.max(last[0], gr - (k - gr)); set(row, k, m2, m2, 0); } }
  }
 }
 x.putImageData(img, 0, 0); return n;
}

/* Frau ↔ Mann: eine fertige Ebene auf die andere Grundfigur übertragen (ohne KI).
   Senkrecht stückweise über die Körpermaße (Kopf, Kinn, Hals, Schulter, Achsel, Taille, Hüfte, Schritt, Knie, Knöchel, Sohle),
   waagerecht je Zeile im Verhältnis der Körperbreite ohne Arme. Kopf-Teile (Gesicht, Haare, Kopfbedeckung) nach den Kopfmaßen.
   Danach liegt die Ebene am neuen Körper an und wird auf dessen Passform-Bereich beschnitten. */
/* Je Zeile: Rumpf/Beine (ohne Arme) und linker/rechter Arm als [von, bis], dazu die ganze Breite; geglättet */
const BRC = {};
function breiten(g) {
 if (BRC[g]) return BRC[g];
 const fm = figMask(g, ST.figData[g]); ARMFM = fm; const arme = mArme(BODY[g], 0, FIG.H), W = FIG.W, B = BODY[g], R = [];
 for (let y = 0; y < FIG.H; y++) {
  let ta = -1, tb = -1, fa = -1, fb = -1, la = -1, lb = -1, ra = -1, rb = -1;
  for (let x = 0; x < W; x++) { const i = y * W + x; if (!fm[i]) continue; if (fa < 0) fa = x; fb = x;
   if (arme[i]) { if (x < B.cx) { if (la < 0) la = x; lb = x; } else { if (ra < 0) ra = x; rb = x; } } else { if (ta < 0) ta = x; tb = x; } }
  R.push({t: ta < 0 ? null : [ta, tb], f: fa < 0 ? null : [fa, fb], l: la < 0 ? null : [la, lb], r: ra < 0 ? null : [ra, rb]});
 }
 for (let y = 1; y < FIG.H; y++) for (const k of ['t', 'f', 'l', 'r']) if (!R[y][k] && R[y - 1][k] && y < B.sohle) R[y][k] = R[y - 1][k];   /* Lücken überbrücken */
 /* senkrecht glätten (±14 Zeilen), sonst springt die Abbildung dort, wo sich Arm und Rumpf trennen (Stufe an der Achsel) */
 const S = R.map(r => ({...r}));
 for (const k of ['t', 'f', 'l', 'r']) for (let y = 0; y < FIG.H; y++) { if (!R[y][k]) continue; let a = 0, b = 0, n = 0;
  for (let d = -14; d <= 14; d++) { const q = R[y + d]; if (q && q[k]) { a += q[k][0]; b += q[k][1]; n++; } } S[y][k] = [a / n, b / n]; }
 return BRC[g] = S;
}
/* Wert x aus Spanne [a1,b1] (Ziel) in Spanne [a0,b0] (Quelle) abbilden */
const span = (x, z, q) => q[0] + (x - z[0]) * (q[1] - q[0]) / Math.max(1, z[1] - z[0]);
function uebertragen(quelle, gVon, gZu, k, sub) {
 if (!quelle.getContext) { const q = document.createElement('canvas'); q.width = FIG.W; q.height = FIG.H; q.getContext('2d').drawImage(quelle, 0, 0); quelle = q; }   /* gespeicherte Version (Bild) */
 const A = BODY[gVon], B = BODY[gZu], kopf = ['gesicht', 'haare', 'kopf'].includes(k);
 const P = ['kopfOben', 'kinn', 'halsAnsatz', 'schulter', 'achsel', 'taille', 'huefte', 'schritt', 'knie', 'knoechel', 'sohle'];
 const yMap = y => { /* Ziel-y → Quell-y */
  if (kopf) return A.kopfOben + (y - B.kopfOben) * (A.kinn - A.kopfOben) / (B.kinn - B.kopfOben);
  if (y <= B[P[0]]) return A[P[0]] + (y - B[P[0]]); if (y >= B[P[P.length - 1]]) return A[P[P.length - 1]] + (y - B[P[P.length - 1]]);
  for (let i = 0; i + 1 < P.length; i++) if (y <= B[P[i + 1]]) { const t = (y - B[P[i]]) / (B[P[i + 1]] - B[P[i]]); return A[P[i]] + t * (A[P[i + 1]] - A[P[i]]); } return y; };
 const wA = kopf ? null : breiten(gVon), wB = kopf ? null : breiten(gZu);
 const src = quelle.getContext('2d').getImageData(0, 0, FIG.W, FIG.H).data, c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H;
 const x = c.getContext('2d'), out = x.createImageData(FIG.W, FIG.H), d = out.data;
 const cA = kopf ? A.gesicht.cx : A.cx, cB = kopf ? B.gesicht.cx : B.cx;
 for (let y = 0; y < FIG.H; y++) {
  const ys = yMap(y), yi = Math.round(ys); if (yi < 0 || yi >= FIG.H) continue;
  const zb = kopf ? null : wB[y], qa = kopf ? null : wA[yi];
  for (let xx = 0; xx < FIG.W; xx++) {
   let xs;
   if (kopf || !zb || !qa) xs = cA + (xx - cB) * (kopf ? A.gesicht.rx / B.gesicht.rx : 1);
   else {
    const ganz = zb.f && qa.f ? span(xx, zb.f, qa.f) : cA + (xx - cB);                                  /* ganze Breite (Schultern) */
    let teil = ganz;
    if (zb.t && qa.t) {
     if (zb.l && qa.l && xx <= zb.l[1] + 6 && xx < zb.t[0]) teil = span(xx, zb.l, qa.l);                /* linker Arm auf linken Arm */
     else if (zb.r && qa.r && xx >= zb.r[0] - 6 && xx > zb.t[1]) teil = span(xx, zb.r, qa.r);           /* rechter Arm auf rechten Arm */
     else teil = span(xx, zb.t, qa.t);                                                                  /* Rumpf/Beine */
    }
    const t = Math.max(0, Math.min(1, (y - (B.achsel - 40)) / 80));                                    /* weicher Wechsel um die Achsel */
    xs = ganz * (1 - t) + teil * t;
   }
   xs = Math.round(xs); if (xs < 0 || xs >= FIG.W) continue;
   const si = (yi * FIG.W + xs) * 4, di = (y * FIG.W + xx) * 4; if (!src[si + 3]) continue;
   d[di] = src[si]; d[di + 1] = src[si + 1]; d[di + 2] = src[si + 2]; d[di + 3] = src[si + 3];
  }
 }
 x.putImageData(out, 0, 0);
 const z = zoneFor(gZu, k, sub);
 if (['oberteil', 'kleid', 'jacke', 'unterteil'].includes(k)) { const g0 = ST.g; ST.g = gZu; anliegen(c, ST.figData[gZu], z); ST.g = g0; }
 const e = x.getImageData(0, 0, FIG.W, FIG.H); for (let i = 0; i < z.zone.length; i++) if (!z.zone[i]) e.data[i * 4 + 3] = 0; x.putImageData(e, 0, 0);
 return c;
}

/* Altes Top: Was von Top/Trägern der Grundfigur neben dem neuen Oberteil/Kleid noch herausschaut, wird abgedeckt.
   Liegt Stoff des neuen Teils in der Nähe (bis 18 px), wird mit dessen Farbe aufgefüllt (Schulter läuft durch),
   sonst mit der Hautfarbe direkt daneben (der Träger verschwindet). Das alte Top ist Kleidung der Grundfigur, kein Körper. */
function altesTopWeg(ebene, orig, z, kat, g) {
 if (!['oberteil', 'kleid'].includes(kat) || !BODY[g].altesTop) return 0;   /* nur die Frau trägt ein Top */
 const B = BODY[g], W = FIG.W, x = ebene.getContext('2d'), img = x.getImageData(0, 0, W, FIG.H), e = img.data, o = orig.data;
 const lum = i => o[i * 4] * .299 + o[i * 4 + 1] * .587 + o[i * 4 + 2] * .114, y0 = B.halsAnsatz - 25, y1 = kat === 'kleid' ? B.schritt + 20 : B.huefte - 60;
 let U = mNew(), n = 0;
 for (let y = y0; y < y1; y++) for (let xx = 0; xx < W; xx++) { const i = y * W + xx; if (z.zone[i] && o[i * 4 + 3] > 120 && lum(i) < 70 && e[i * 4 + 3] < 128) U[i] = 1; }
 U = mAnd(mDil(U, 2), z.zone);
 const src = new Uint8ClampedArray(e);
 for (let i = 0; i < U.length; i++) {
  if (!U[i] || src[i * 4 + 3] > 200) continue;
  const px = i % W, py = (i / W) | 0; let best = -1, bd = 1e9;
  /* Stofffarbe nur, wenn der Punkt mitten im Teil liegt (links und rechts in der Zeile Stoff), sonst Haut: ein Träger über der Schulter verschwindet */
  let li = false, re = false, ob = false, un = false; for (let d = 1; d <= 18; d++) { if (px - d >= 0 && src[(i - d) * 4 + 3] > 200) li = true; if (px + d < W && src[(i + d) * 4 + 3] > 200) re = true; if (py - d >= 0 && src[(i - d * W) * 4 + 3] > 200) ob = true; if (py + d < FIG.H && src[(i + d * W) * 4 + 3] > 200) un = true; }
  if (li && re && ob && un) for (let r = 1; r <= 18 && best < 0; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
   if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const xx = px + dx, yy = py + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= FIG.H) continue;
   const j = yy * W + xx; if (src[j * 4 + 3] > 200) { const d = dx * dx + dy * dy; if (d < bd) { bd = d; best = j; } } }
  if (best >= 0) { e[i * 4] = src[best * 4]; e[i * 4 + 1] = src[best * 4 + 1]; e[i * 4 + 2] = src[best * 4 + 2]; }
  else {                                                          /* Haut: neben der Figur nichts malen, sonst stehen Hautkästchen über der Schulter */
   if (o[i * 4 + 3] < 8) continue;
   const hautOk = j => o[j * 4 + 3] > 200 && lum(j) > 100 && !U[j];
   /* Träger laufen senkrecht: in der Zeile zwischen der Haut links und rechts verlaufen lassen, so bleibt die Schattierung */
   let a = -1, bb = -1; for (let d = 1; d <= 14; d++) { if (a < 0 && px - d >= 0 && hautOk(i - d)) a = d; if (bb < 0 && px + d < W && hautOk(i + d)) bb = d; }
   if (a > 0 && bb > 0) { const t = a / (a + bb), j1 = i - a, j2 = i + bb; for (let k = 0; k < 3; k++) e[i * 4 + k] = o[j1 * 4 + k] * (1 - t) + o[j2 * 4 + k] * t; }
   else { let r = 0, gg = 0, b = 0, c = 0;
    for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) { const xx = px + dx, yy = py + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= FIG.H) continue; const j = yy * W + xx; if (hautOk(j)) { r += o[j * 4]; gg += o[j * 4 + 1]; b += o[j * 4 + 2]; c++; } }
    if (!c) continue; e[i * 4] = r / c; e[i * 4 + 1] = gg / c; e[i * 4 + 2] = b / c; }
   e[i * 4 + 3] = o[i * 4 + 3]; n++; continue; }
  e[i * 4 + 3] = 255; n++;
 }
 x.putImageData(img, 0, 0); return n;
}

/* Anschmiegen (Oberteile, Kleider, Jacken): Das Teil soll an der Haut anliegen.
   1. Schultern: Liegt in einer Spalte Stoff knapp unter der Schulterlinie der Figur (bis 70 px), wird bis an die Schulterlinie aufgefüllt
      (Stoff von unten gespiegelt). Am Hals nicht (Ausschnitt bleibt).
   2. Ärmel: In jeder Zeile des Arms, die der Ärmel schon zur Hälfte bedeckt, wird er bis an beide Armkanten gezogen (Netz bleibt Netz,
      Löcher im Ärmel werden nicht gefüllt).
   3. Bündchen: Endet ein langer Ärmel knapp über dem Handgelenk (bis 45 px), läuft er bis zum Handgelenk weiter. */
function anschmiegen(ebene, orig, z, kat, g) {
 if (!['oberteil', 'kleid', 'jacke'].includes(kat)) return 0;
 const B = BODY[g], W = FIG.W, H = FIG.H, x = ebene.getContext('2d'), img = x.getImageData(0, 0, W, H), e = img.data, o = orig.data;
 const fm = figMask(g, orig); ARMFM = fm; const arme = mArme(B, 0, H);
 const on = i => e[i * 4 + 3] > 200, fig = i => o[i * 4 + 3] > 128; let n = 0;
 const put = (i, j) => { if (!z.zone[i] || !fig(i)) return; e[i * 4] = e[j * 4]; e[i * 4 + 1] = e[j * 4 + 1]; e[i * 4 + 2] = e[j * 4 + 2]; e[i * 4 + 3] = 255; n++; };
 /* Halsbreite zwischen Kinn und Halsansatz (am Halsansatz beginnen beim Mann schon die Schultern), dazu 8 px Rand */
 const yh = Math.round(B.kinn + (B.halsAnsatz - B.kinn) * .5); let ha = Math.round(B.gesicht.cx), hb = ha; while (ha > 0 && fm[yh * W + ha - 1]) ha--; while (hb < W - 1 && fm[yh * W + hb + 1]) hb++; ha -= 8; hb += 8;
 /* Ausschnitt der KI: von der Mitte nach außen, bis das Teil oben an die Figur reicht. Innerhalb bleibt Haut (sonst entsteht über dem Kragen eine zweite Stufe mit dunklen Kanten) */
 const lueckeAt = xx => { let yf = -1; for (let y = Math.max(0, B.kinn); y < B.achsel + 60; y++) if (fig(y * W + xx)) { yf = y; break; } if (yf < 0) return 1e9; for (let y = yf; y < Math.min(H, yf + 90); y++) if (on(y * W + xx)) return y - yf; return 1e9; };
 /* vom Hals nach außen, solange der Kragen der KI noch ansteigt (Abstand zur Figur nimmt nach außen deutlich ab) */
 /* höchstens 40 px über den Hals hinaus und nur, solange der Abstand noch groß ist: sonst läuft es über die ganze Schulterschräge (beim Mann ist die KI-Schulter flacher als die Figur) */
 const aus = (x0, dir) => { let xx = x0; for (let k = 0; k < 140 && xx > 4 && xx < W - 5; k++) { const g1 = lueckeAt(xx), g2 = lueckeAt(xx + dir * 4); if (g1 >= 1e9 || (g1 > 14 && k < 40 && g1 - g2 > 2)) xx += dir; else break; } return xx; };
 ha = aus(ha, -1); hb = aus(hb, 1);
 /* 1. Schultern */
 for (let xx = 0; xx < W; xx++) {
  if (xx >= ha && xx <= hb) continue;
  let yf = -1; for (let y = Math.max(0, B.kinn); y < B.achsel + 60; y++) if (fig(y * W + xx)) { yf = y; break; } if (yf < 0 || yf > B.achsel) continue;
  let yg = -1; for (let y = yf; y < Math.min(H, yf + 70); y++) if (on(y * W + xx)) { yg = y; break; } if (yg <= yf) continue;
  { const dist = xx < ha ? ha - xx : xx - hb; if (yg - yf > 14 + dist * 1.2) continue; }   /* am Kragen sanft auslaufen statt senkrechter Stufe */
  for (let y = yf; y < yg; y++) put(y * W + xx, Math.min(H - 1, yg + (yg - y)) * W + xx);
 }
 /* 2. Ärmel bis an die Armkanten */
 for (let y = B.schulter; y < B.handgelenk; y++) {
  const row = y * W; let s = -1;
  for (let xx = 0; xx <= W; xx++) {
   const a = xx < W && fm[row + xx] && arme[row + xx]; if (a && s < 0) s = xx; if (a || s < 0) continue;
   const l = s, r = xx - 1; s = -1; if (r - l < 4) continue;
   /* gute Ärmelpunkte: deckend und nicht hell-ungesättigt (KI-Hintergrund, der durchs Netz oder neben dem Arm hängen blieb) */
   const gut = k => { const i = row + k; if (!on(i)) return false; const R = e[i * 4], G = e[i * 4 + 1], Bb = e[i * 4 + 2]; return !(Math.max(R, G, Bb) - Math.min(R, G, Bb) < 26 && R * .299 + G * .587 + Bb * .114 > 185); };
   let c = 0; for (let k = l; k <= r; k++) if (gut(k)) c++;
   if (c < (r - l + 1) * 0.35) continue;
   /* jede Stelle des Arms in dieser Zeile bekommt Ärmel: Lücken und helle Flecken mit Ärmel-Muster von daneben (gespiegelt) füllen */
   const src2 = []; for (let k = l; k <= r; k++) src2.push(gut(k) ? k : -1);
   for (let k = l; k <= r; k++) {
    if (src2[k - l] >= 0) continue; let g0 = -1;
    for (let d = 1; d <= r - l; d++) { if (k - d >= l && src2[k - d - l] >= 0) { g0 = k - d; break; } if (k + d <= r && src2[k + d - l] >= 0) { g0 = k + d; break; } }
    if (g0 < 0) continue; const m2 = g0 + (g0 - k); put(row + k, row + (m2 >= l && m2 <= r && src2[m2 - l] >= 0 ? m2 : g0));
   }
  }
 }
 /* 3. Bündchen bis zum Handgelenk */
 const yw = Math.round(B.handgelenk - 12);
 for (let xx = 0; xx < W; xx++) {
  let ye = -1; for (let y = yw; y > yw - 200; y--) { const i = y * W + xx; if (!arme[i] || !fig(i)) continue; if (on(i)) { ye = y; break; } }
  if (ye < 0 || yw - ye > 45 || yw - ye < 1) continue;
  let lang = 0; for (let y = ye; y > ye - 120; y--) if (on(y * W + xx)) lang++; if (lang < 90) continue;          /* nur lange Ärmel */
  for (let y = ye + 1; y <= yw; y++) put(y * W + xx, Math.max(0, ye - (y - ye)) * W + xx);
 }
 x.putImageData(img, 0, 0); return n;
}

/* Außen sauber: Eng anliegende Teile (Oberteile, Hosen, Strumpfhosen, Socken) enden an der Haut: nichts außerhalb der Figur (+1 px).
   Weite Teile (Kleider, Röcke, Jacken) dürfen abstehen, aber helle, ungesättigte Punkte neben dem Körper (KI-Hintergrund, Lichtsaum) fliegen raus. */
function aussenSauber(ebene, orig, kat, sub, g) {
 const W = FIG.W, H = FIG.H, x = ebene.getContext('2d'), img = x.getImageData(0, 0, W, H), e = img.data, fm = figMask(g, orig), nah = mDil(fm, 1);
 /* Helle, ungesättigte Flächen, die bis an den Rand des Teils reichen, sind KI-Hintergrund (z. B. zwischen Arm und Rumpf), kein Stoff.
    Ein heller Aufdruck mitten im Teil berührt den Rand nicht und bleibt. Ist das ganze Teil hell, wird nichts entfernt. */
 { const N = W * H, L = []; for (let i = 0; i < N; i++) if (e[i * 4 + 3] > 200) L.push(e[i * 4] * .299 + e[i * 4 + 1] * .587 + e[i * 4 + 2] * .114); L.sort((a, b) => a - b);
  if (L.length && L[L.length >> 1] < 150) {
   const hell = mNew(); for (let i = 0; i < N; i++) { if (e[i * 4 + 3] < 100) continue; const r = e[i * 4], gg = e[i * 4 + 1], b = e[i * 4 + 2]; if (Math.max(r, gg, b) - Math.min(r, gg, b) < 26 && r * .299 + gg * .587 + b * .114 > 185) hell[i] = 1; }
   const {lab, sizes} = stuecke(hell), amRand = new Uint8Array(sizes.length);
   for (let i = 0; i < N; i++) { if (!hell[i]) continue; const px = i % W; for (const j of [i - 1, i + 1, i - W, i + W]) { if (j < 0 || j >= N || (Math.abs((j % W) - px) > 1)) continue; if (e[j * 4 + 3] < 100) { amRand[lab[i]] = 1; break; } } }
   for (let i = 0; i < N; i++) if (hell[i] && amRand[lab[i]]) e[i * 4 + 3] = 0;
  } }
 const eng = kat === 'oberteil' || (kat === 'unterteil' && sub !== 'rock'); let n = 0;
 for (let i = 0; i < W * H; i++) { if (!e[i * 4 + 3] || nah[i]) continue;
  const r = e[i * 4], gg = e[i * 4 + 1], b = e[i * 4 + 2], sat = Math.max(r, gg, b) - Math.min(r, gg, b), l = r * .299 + gg * .587 + b * .114;
  if (eng || (l > 165 && sat < 35)) { e[i * 4 + 3] = 0; n++; } }
 x.putImageData(img, 0, 0); return n;
}

/* Glätten (letzter Schritt): Treppen an Kanten weg, lose Krümel weg, kleine Löcher zu, weiche 1-px-Kante.
   Bleibt im Passform-Bereich; eng anliegende Teile bleiben auf der Figur. Neue Randpunkte bekommen die Farbe des nächsten Stoffpunkts. */
function glaetten(ebene, orig, z, kat, sub, g) {
 const W = FIG.W, H = FIG.H, N = W * H, x = ebene.getContext('2d'), img = x.getImageData(0, 0, W, H), e = img.data, src = new Uint8ClampedArray(e);
 const fm = figMask(g, orig), eng = kat === 'oberteil' || (kat === 'unterteil' && sub !== 'rock'), erlaubt = eng ? mAnd(z.zone, mDil(fm, 1)) : z.zone;
 let m = mNew(); for (let i = 0; i < N; i++) m[i] = e[i * 4 + 3] > 127 ? 1 : 0;
 m = mDil(mErode(m, 1), 1);                                         /* Krümel und Fransen */
 m = mErode(mDil(m, 2), 2);                                         /* kleine Kerben und Löcher */
 const {lab, sizes} = stuecke(m), gross = Math.max(...sizes.slice(1), 0);
 for (let i = 0; i < N; i++) if (m[i] && (sizes[lab[i]] < Math.max(300, gross * 0.02) || !erlaubt[i])) m[i] = 0;
 /* Treppen: weichzeichnen und neu schneiden */
 const f = new Float32Array(N); for (let i = 0; i < N; i++) f[i] = m[i];
 const blur = a => { const t = new Float32Array(N), o = new Float32Array(N); for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { let s = 0; for (let d = -2; d <= 2; d++) s += a[y * W + Math.min(W - 1, Math.max(0, xx + d))]; t[y * W + xx] = s / 5; }
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { let s = 0; for (let d = -2; d <= 2; d++) s += t[Math.min(H - 1, Math.max(0, y + d)) * W + xx]; o[y * W + xx] = s / 5; } return o; };
 const b = blur(f);
 for (let i = 0; i < N; i++) {
  const al = erlaubt[i] ? Math.round(Math.max(0, Math.min(1, (b[i] - 0.3) / 0.4)) * 255) : 0;
  if (al && src[i * 4 + 3] < 128) {                                  /* neuer Punkt: Farbe vom nächsten Stoffpunkt */
   const px = i % W; let j = -1; for (let r = 1; r <= 4 && j < 0; r++) for (const d of [-r, r, -r * W, r * W, -r * W - r, -r * W + r, r * W - r, r * W + r]) { const k = i + d; if (k >= 0 && k < N && Math.abs((k % W) - px) <= r && src[k * 4 + 3] > 200) { j = k; break; } }
   if (j < 0) { e[i * 4 + 3] = 0; continue; } e[i * 4] = src[j * 4]; e[i * 4 + 1] = src[j * 4 + 1]; e[i * 4 + 2] = src[j * 4 + 2];
  }
  e[i * 4 + 3] = al;
 }
 x.putImageData(img, 0, 0);
}

/* Prüfung freier Designs (Avatar, Begleiter): freigestellt, nicht am Rand der Fläche abgeschnitten */
function pruefeFrei(c, f) {
 const L = [], add = (ok, text, hart = true) => L.push({ok, text, hart}), W = c.width, H = c.height, d = c.getContext('2d').getImageData(0, 0, W, H).data;
 add(W === FIG.W && H === FIG.H, `Größe ${W} × ${H} (soll ${FIG.W} × ${FIG.H})`);
 let deck = 0, rand = 0, aussen = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = d[(y * W + x) * 4 + 3]; if (a < 200) continue;
  if (x < f.x || y < f.y || x >= f.x + f.w || y >= f.y + f.h) { aussen++; continue; } deck++; if (x < f.x + 3 || y < f.y + 3 || x > f.x + f.w - 4 || y > f.y + f.h - 4) rand++; }
 add(deck > f.w * f.h * .02, deck > f.w * f.h * .02 ? 'Design freigestellt, Hintergrund durchsichtig' : 'Kaum etwas übrig: Freistellen hat nicht geklappt');
 add(rand < 40, rand < 40 ? 'Liegt ganz in der Fläche' : 'Am Rand der Fläche abgeschnitten', false);
 if (aussen) add(false, `${aussen} Bildpunkte liegen außerhalb der Fläche (werden beim Herunterladen mitgenommen)`, false);
 return L;
}
