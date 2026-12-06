/* Noctibat Fashion-Studio: Haare sauber ausschneiden, symmetrisch machen, an den Kopf anlegen, umfärben (Inaya 01.12.2026:
   „nur perfekt die Haare ausgeschnitten, perfekt an den Avatar angelegt, links und rechts symmetrisch“).
   Ablauf haarSchnitt(KI-Bild, Figur):
   1. Haarfarbe lernen: Bildpunkte oben auf dem Kopf, die die KI anders als die Glatze gemalt hat → Farbton, Sättigung, Helligkeit.
   2. Jeder Bildpunkt bekommt einen Haar-Wert: ähnlicher Farbton/Sättigung wie das gelernte Haar und anders als Figur bzw. Hintergrund.
      Augen und Mund der Figur sind nie Haar (die KI malt dort oft in Haarfarbe nach).
   3. Nur was mit dem Haar auf dem Kopf zusammenhängt, kleine Lücken zwischen Strähnen werden geschlossen, Löcher gefüllt.
      Haare hinter Hals und Schultern (wo die Figur durchsichtig ist) bleiben, dort deckt das Haar nichts von der Figur.
   4. Anlegen: die Glatze oberhalb des natürlichen Haaransatzes ist immer ganz bedeckt (Farben vom Haar daneben, nie Haut).
   5. Symmetrie: die vollständigere Hälfte wird an der Kopfmitte gespiegelt, an der Mitte weich überblendet.
   6. Weicher Rand ohne hellen Saum (Randfarben aus dem Haar innen). */
const HAAR_CX = 373.5;   /* Kopfmitte beider Grundfiguren (gemessen) */
const HAARFARBEN = {
 schwarz: {n: 'Schwarz', p: ['#040305', '#0f0e12', '#25232c', '#4f4c5e']},   /* dunkler seit 02.12.2026 (Inaya), Shop-Haare damit umgefärbt */
 platinblond: {n: 'Platinblond', p: ['#8d8779', '#cdc6b4', '#ece7da', '#fffdf7']},
 dunkelblond: {n: 'Dunkelblond', p: ['#3c2a12', '#7a5a30', '#b38f5c', '#e0c592']},
 braun: {n: 'Braun', p: ['#110904', '#2b170b', '#4d2f1b', '#76543a']},   /* seit 02.12.2026 dunkler (Inaya), wie die braunen Haare im Shop */
 hellbraun: {n: 'Hellbraun', p: ['#3a2212', '#7a5232', '#b0835a', '#dcb88e']},
 anthrazit: {n: 'Anthrazit', p: ['#08080a', '#1f1f24', '#40404a', '#7a7a86']},   /* v1207 dunkler */
 dunkelbraun: {n: 'Dunkelbraun', p: ['#0a0503', '#1c0f07', '#331e12', '#553826']},
 rot: {n: 'Rot', p: ['#2a0306', '#6e0a14', '#b81a28', '#f07a76']},   /* v1206: klarer (wie HF_N in index.html) */
 weiss: {n: 'Weiß', p: ['#8a8a8e', '#c9c9cd', '#ececef', '#ffffff']},
 pink: {n: 'Pink', p: ['#380a26', '#8a1c58', '#cc3a82', '#f8a0cc']},
 lila: {n: 'Lila', p: ['#1a0834', '#46208a', '#7a48cc', '#c8acf6']},
 blau: {n: 'Blau', p: ['#05143a', '#164aa0', '#2f7fe0', '#a8d0ff']},
 gruen: {n: 'Grün', p: ['#04210d', '#135c2a', '#2fae52', '#a8ecba']},
 gelb: {n: 'Gelb', p: ['#3a2c02', '#9a7408', '#f2c418', '#fff2a0']},
 neonpink: {n: 'Neonpink', p: ['#3d0026', '#b0006a', '#ff2fa8', '#ff9be0']},   /* 06.12.2026 (Inaya): Neonfarben, gleich mit HF_N in index.html */
 neonrot: {n: 'Neonrot', p: ['#3a0004', '#c4001a', '#ff2a3d', '#ff9ea6']},
 neonorange: {n: 'Neonorange', p: ['#3a1200', '#c24400', '#ff7a00', '#ffc27a']},
 neongelb: {n: 'Neongelb', p: ['#2e3300', '#8c9c00', '#e6ff1a', '#f8ffa8']},
 neongruen: {n: 'Neongrün', p: ['#002e0c', '#00a334', '#2bff6a', '#b0ffc8']},
 neonblau: {n: 'Neonblau', p: ['#001a3d', '#0060c9', '#00c8ff', '#a6f2ff']},
 neonlila: {n: 'Neonlila', p: ['#1e0040', '#7000d6', '#b23bff', '#e5b0ff']},
};
function haarHsv(r, g, b) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), v = mx / 255, s = mx ? (mx - mn) / mx : 0; let h = 0;
 if (mx !== mn) { h = mx === r ? ((g - b) / (mx - mn)) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4; h *= 60; if (h < 0) h += 360; } return [h, s, v]; }
function haarPoly(ctx, pts, dil) { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); if (dil) { ctx.lineWidth = dil * 2; ctx.stroke(); } }
/* genImg: KI-Bild (Figur mit Frisur), g: 'frau'|'mann'. Gibt {ebene, info} zurück. */
function haarSchnitt(genImg, g, opt = {}) {
 const W = FIG.W, H = FIG.H, N = W * H, B = BODY[g], F = B.gesicht;
 const kc = document.createElement('canvas'); kc.width = W; kc.height = H; const kx = kc.getContext('2d', {willReadFrequently: true}); kx.drawImage(genImg, 0, 0, W, H); const K = kx.getImageData(0, 0, W, H).data;
 const fd = (ST.figData && ST.figData[g]) || (() => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(opt.fig, 0, 0); return x.getImageData(0, 0, W, H); })(), FD = fd.data;
 /* Hintergrund des KI-Bilds (Ecken) */
 const ecke = []; for (const [x0, y0] of [[4, 4], [W - 24, 4], [4, H - 24], [W - 24, H - 24]]) for (let y = y0; y < y0 + 20; y += 4) for (let x = x0; x < x0 + 20; x += 4) { const i = (y * W + x) * 4; ecke.push([K[i], K[i + 1], K[i + 2]]); }
 const bgc = [0, 1, 2].map(c => ecke.map(e => e[c]).sort((a, b) => a - b)[ecke.length >> 1]);
 const diff = i => { const a = FD[i * 4 + 3] / 255, r = K[i * 4], gg = K[i * 4 + 1], b = K[i * 4 + 2];
  const df = Math.abs(r - FD[i * 4]) + Math.abs(gg - FD[i * 4 + 1]) + Math.abs(b - FD[i * 4 + 2]), db = Math.abs(r - bgc[0]) + Math.abs(gg - bgc[1]) + Math.abs(b - bgc[2]); return a * df + (1 - a) * db; };
 /* Augen und Mund der Figur: nie Haar */
 const ec = document.createElement('canvas'); ec.width = W; ec.height = H; const ex = ec.getContext('2d', {willReadFrequently: true}); ex.fillStyle = '#fff'; ex.strokeStyle = '#fff';
 (typeof HA_EYE !== 'undefined' && HA_EYE[g] || []).forEach(p => haarPoly(ex, p, 7));
 const mundY = B.augen + (B.kinn - B.augen) * .62; ex.beginPath(); ex.ellipse(F.cx, mundY, 34, 20, 0, 0, Math.PI * 2); ex.fill();
 /* Wangen und Kinn (innen im Gesicht, unter den Augen) und der Hals: dort malt die KI Rouge und Schatten, Haar liegt nie darauf */
 ex.save(); ex.beginPath(); ex.rect(0, B.augen + 6, W, H); ex.clip(); ex.beginPath(); ex.ellipse(F.cx, F.cy + F.ry * .2, F.rx * .8, F.ry * .82, 0, 0, Math.PI * 2); ex.fill(); ex.restore();

 /* Hals: nur wo die Figur selbst ist (Haar hinter dem Hals, neben ihm, bleibt) */
 for (let y = B.kinn - 6; y < B.halsAnsatz + 40; y++) for (let x = Math.round(F.cx - 44); x <= F.cx + 44; x++) if (FD[(y * W + x) * 4 + 3] > 90) { ex.fillRect(x, y, 1, 1); }
 const EM = ex.getImageData(0, 0, W, H).data;
 /* 1. Haarfarbe lernen (oben auf dem Kopf, wo die KI etwas anderes als die Glatze gemalt hat) */
 const ys = Math.max(0, B.kopfOben - 40), ye = B.kopfOben + 70, hs = [], ss = [], vs = [];
 for (let y = ys; y < ye; y += 2) for (let x = Math.round(HAAR_CX - 90); x < HAAR_CX + 90; x += 2) { const i = y * W + x; if (diff(i) < 60) continue; const [h, s, v] = haarHsv(K[i * 4], K[i * 4 + 1], K[i * 4 + 2]); hs.push(h); ss.push(s); vs.push(v); }
 if (hs.length < 50) throw new Error('Auf dem Kopf ist kein Haar zu erkennen.');
 /* Farbton als Kreismittel */
 let sx = 0, sy = 0; hs.forEach((h, k) => { const w = ss[k]; sx += Math.cos(h * Math.PI / 180) * w; sy += Math.sin(h * Math.PI / 180) * w; });
 const hue = (Math.atan2(sy, sx) * 180 / Math.PI + 360) % 360, sSort = ss.slice().sort((a, b) => a - b), sLo = sSort[Math.floor(sSort.length * .1)], sMed = sSort[sSort.length >> 1];
 const bunt = sMed > .18;   /* braune/rote/blonde KI-Haare: über den Farbton; schwarze/graue: über Dunkelheit */
 const vSort = vs.slice().sort((a, b) => a - b), vHi = vSort[Math.floor(vSort.length * .95)];
 /* 2. Haar-Wert je Bildpunkt (0 … 1) */
 const S = new Float32Array(N), DK = new Uint8Array(N);
 /* Hautfarbe der KI lernen: Wangen unter den Augen, neben der Nase */
 const sk = []; for (let y = Math.round(B.augen + 30); y < B.augen + 55; y += 2) for (const x0 of [F.cx - 62, F.cx + 40]) for (let x = x0; x < x0 + 22; x += 2) { const i = y * W + Math.round(x); if (EM[i * 4 + 3] > 100) continue; sk.push([K[i * 4], K[i * 4 + 1], K[i * 4 + 2]]); }
 /* dazu Hals, Brustbein, Bauch (Mitte, wo die Figur Haut hat): die KI malt den Körper oft wärmer als das Gesicht */
 for (let y = B.kinn + 25; y < (B.schritt || 845) - 20; y += 6) for (let x = Math.round(F.cx - 26); x <= F.cx + 26; x += 6) { const i = y * W + x; if (FD[i * 4 + 3] < 200) continue; const [, s2, v2] = haarHsv(K[i * 4], K[i * 4 + 1], K[i * 4 + 2]); if (v2 > .68 && s2 < .42) sk.push([K[i * 4], K[i * 4 + 1], K[i * 4 + 2]]); }
 const SKS = sk.filter((_, k) => k % Math.max(1, Math.floor(sk.length / 160)) === 0), skinD = (r, g2, b) => { let m = 999; for (const e of SKS) { const d = Math.abs(r - e[0]) + Math.abs(g2 - e[1]) + Math.abs(b - e[2]); if (d < m) m = d; } return m; };
 for (let y = 0; y < (opt.yMax || H); y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (EM[i * 4 + 3] > 100) continue;
  const df = diff(i); if (df < 28) continue; const [h, s, v] = haarHsv(K[i * 4], K[i * 4 + 1], K[i * 4 + 2]); let w;
  if (bunt) { const dh = Math.min(Math.abs(h - hue), 360 - Math.abs(h - hue)); w = (1 - Math.min(1, Math.max(0, (dh - 14) / 16))) * Math.min(1, Math.max(0, (s - sLo * .55) / (sLo * .5 + .02))); if (v < .16 && s > .08) DK[i] = 1; if (v > vHi + .04 && s < sLo * .6) w = Math.min(w, .3); }
  else { w = v < .42 ? 1 : v < .55 ? (.55 - v) / .13 : 0; if (s > .35) w *= .3; }
  /* Haut, wie die KI sie gemalt hat (Wangen gelernt): nie Haar */
  if (w > 0 && v > .68 && s < .42) { const dsk = skinD(K[i * 4], K[i * 4 + 1], K[i * 4 + 2]); if (dsk < 55) w *= Math.min(1, Math.max(0, (dsk - 25) / 30)); }   /* nur helle, blasse Punkte können Haut sein (Löcher im Haar füllt später das Lochfüllen) */
  /* unterhalb des Kinns auf der Figur (Hals, Brust, Kleidung): strenger */
  if (y > B.kinn + 10 && FD[i * 4 + 3] > 200) w *= Math.min(1, Math.max(0, (df - 30) / 25));
  S[i] = w * Math.min(1, (df - 28) / 30); }
 /* sehr dunkle Bildpunkte (Schatten im Haar) nur nahe am farbigen Haar, sonst sind es Umrisslinien der Figur */
 { const C0 = new Uint8Array(N); for (let i = 0; i < N; i++) C0[i] = S[i] > .45 ? 1 : 0; const nah = haarMorph(C0, 3, 'dil'); const EMm = new Uint8Array(N); for (let i = 0; i < N; i++) EMm[i] = EM[i * 4 + 3] > 100 ? 1 : 0; const augNah = haarMorph(EMm, 12, 'dil'), eng = haarMorph(C0, 1, 'dil'); for (let i = 0; i < N; i++) { if (!DK[i] || !nah[i] || augNah[i]) continue; if ((i / W | 0) > B.kinn + 10 && FD[i * 4 + 3] > 200 && !eng[i]) continue; S[i] = Math.max(S[i], .9); } }   /* auf dem Körper (Träger, Nähte): dunkle Punkte nur als Umriss direkt am Haar */   /* Lidstrich und Wimpern der KI neben den Augen sind kein Haar */
 /* 3. Maske, schließen, mit dem Kopf verbunden */
 let M = new Uint8Array(N); for (let i = 0; i < N; i++) M[i] = S[i] > .45 ? 1 : 0;
 M = haarMorph(haarMorph(M, 2, 'dil'), 2, 'ero');   /* runde Werkzeuge, sonst entstehen eckige Stufen am Rand */
 /* dünne Linien (Umrisse der Figur, Nähte, Kordeln) weg: Öffnen mit 3 px, danach nur, was bis 4 px am geöffneten Haar liegt (Strähnenspitzen bleiben) */
 { const O = haarMorph(haarMorph(M, 3, 'ero'), 3, 'dil'), nah = haarMorph(O, 4, 'dil'); for (let i = 0; i < N; i++) M[i] = M[i] && nah[i] ? 1 : 0; }
 const keep = new Uint8Array(N), st = []; for (let y = Math.max(0, B.kopfOben - 60); y < B.kopfOben + 50; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (M[i] && !keep[i]) { keep[i] = 1; st.push(i); } }
 while (st.length) { const i = st.pop(), x = i % W; for (const n of [i - 1, i + 1, i - W, i + W]) { if (n < 0 || n >= N || keep[n] || !M[n]) continue; if (Math.abs(n % W - x) > 1) continue; keep[n] = 1; st.push(n); } }
 /* Löcher im Haar füllen (kleiner als 900 px, nicht Augen/Mund) */
 haarLoecher(keep, W, H, 900, EM, K, FD);
 /* Kerben am Rand schließen (rund, 6 px): nur mit Bildpunkten, die nach Haar oder Haar-Umriss aussehen */
 { const zu = haarMorph(haarMorph(keep, 6, 'dil'), 6, 'ero'); for (let i = 0; i < N; i++) if (zu[i] && !keep[i] && EM[i * 4 + 3] < 100 && (DK[i] || S[i] > .15)) keep[i] = 1; }
 /* 5. Symmetrie */
 const out = new Uint8ClampedArray(N * 4); for (let i = 0; i < N; i++) if (keep[i]) { out[i * 4] = K[i * 4]; out[i * 4 + 1] = K[i * 4 + 1]; out[i * 4 + 2] = K[i * 4 + 2]; out[i * 4 + 3] = 255; }
 /* Hintergrund-Maske (BiRefNet, freistellen.js, seit 01.12.2026): wo das Haar an den KI-Hintergrund grenzt (die Figur ist dort durchsichtig),
    gilt die weiche Maske des Modells: Lücken zwischen Strähnen werden durchsichtig, Strähnenspitzen bleiben fein, Randfarben ohne Hintergrund.
    Über der Figur (Gesicht, Hals, Schultern) bleibt der Haar-Schnitt von oben. */
 if (opt.matte) { const A = opt.matte, C = opt.mfarbe || K, nah = haarMorph(keep, 6, 'dil');
  for (let i = 0; i < N; i++) { if (!nah[i] || FD[i * 4 + 3] > 90 || EM[i * 4 + 3] > 100) continue; const a = A[i];
   if (!keep[i] && (a < .04 || !(S[i] > .08 || DK[i]))) continue;   /* außerhalb des Schnitts nur, was nach Haar aussieht */
   out[i * 4] = C[i * 4]; out[i * 4 + 1] = C[i * 4 + 1]; out[i * 4 + 2] = C[i * 4 + 2]; out[i * 4 + 3] = Math.round(a * 255); } }
 const ebene = document.createElement('canvas'); ebene.width = W; ebene.height = H; const ox = ebene.getContext('2d'); ox.putImageData(new ImageData(out, W, H), 0, 0);
 const symSeite = opt.sym === true ? haarSymmetrie(ebene, opt.seite, g) : null;   /* nur noch auf ausdrücklichen Wunsch (Inaya 02.12.2026: „nicht automatisch spiegeln, nur wenn ich es anklicke“), sonst über die Knöpfe „Symmetrisch“ */
 /* 4. Anlegen: die Glatze oberhalb des natürlichen Haaransatzes ist ganz bedeckt; fehlt dort Haar, kommt die Farbe vom nächsten Haar in derselben Zeile
    (nie Haut aus dem KI-Bild, sonst stünden auf dunkler Haut helle Flecken) */
 if (opt.anlegen) { const d = ox.getImageData(0, 0, W, H), dd = d.data, scalp = opt.ansatz || Math.round(B.kopfOben + (B.brauen - B.kopfOben) * .5);
  for (let y = 0; y < scalp; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (FD[i * 4 + 3] < 90 || dd[i * 4 + 3] > 200) continue; let j = -1;
   for (let k = 1; k < 120 && j < 0; k++) { for (const xx of [x - k, x + k]) if (xx >= 0 && xx < W && dd[(y * W + xx) * 4 + 3] > 220) { j = y * W + xx; break; } }
   if (j < 0 && y > 0 && dd[((y - 1) * W + x) * 4 + 3] > 200) j = (y - 1) * W + x; if (j < 0) continue;
   dd[i * 4] = dd[j * 4]; dd[i * 4 + 1] = dd[j * 4 + 1]; dd[i * 4 + 2] = dd[j * 4 + 2]; dd[i * 4 + 3] = 255; }
  ox.putImageData(d, 0, 0); }
 /* Stirn zwischen den Ponysträhnen: blasse, helle Haut aus dem KI-Bild weg (auf dunkler Haut sähe man sonst helle Flecken) */
 { const d = ox.getImageData(0, 0, W, H), dd = d.data, y0 = Math.round(B.kopfOben + (B.brauen - B.kopfOben) * .45);
  for (let y = y0; y < B.brauen + 16; y++) for (let x = Math.round(F.cx - F.rx * .95); x <= F.cx + F.rx * .95; x++) { const i = (y * W + x) * 4; if (!dd[i + 3]) continue; const [, s2, v2] = haarHsv(dd[i], dd[i + 1], dd[i + 2]); if (v2 > .72 && s2 < .2) dd[i + 3] = 0; }
  ox.putImageData(d, 0, 0); }
 /* lose Krümel (unter 500 Bildpunkten) weg */
 { const d = ox.getImageData(0, 0, W, H), dd = d.data, seen = new Uint8Array(N); for (let i = 0; i < N; i++) { if (seen[i] || dd[i * 4 + 3] < 20) continue; const st = [i], comp = []; seen[i] = 1;
   while (st.length) { const j = st.pop(); comp.push(j); const x = j % W; for (const n of [j - 1, j + 1, j - W, j + W]) { if (n < 0 || n >= N || seen[n] || dd[n * 4 + 3] < 20) continue; if (Math.abs(n % W - x) > 1) continue; seen[n] = 1; st.push(n); } }
   if (comp.length < 500) comp.forEach(j => dd[j * 4 + 3] = 0); } ox.putImageData(d, 0, 0); }
 if (opt.anlegen) haarAnlegen(ebene, g);   /* automatisch füllen nur auf Wunsch; Inaya malt Lücken lieber selbst auf der Unterlage (ebenen.js) */
 haarRand(ebene, opt.matte ? FD : null);
 return {ebene, seite: symSeite, info: {hue: Math.round(hue), bunt, sMed: +sMed.toFixed(2)}};
}
/* Anlegen an Kopf und Körper (Inaya 01.12.2026: „an jeder Stelle vom Kopf und vom Körper direkt sitzen, keine Lücken“):
   Zeile für Zeile und auf jeder Seite: hängt neben der Figur Haar (höchstens max px entfernt), wird der Spalt bis an die Figur (2 px darunter) gefüllt.
   So füllt sich nur, wo auf dieser Seite wirklich Haar hängt; unter dem Ende der Frisur wächst nichts nach. Farbe: die Haarfarbe daneben
   (ohne Umrisslinie), über ±8 Zeilen geglättet, zur Figur hin bis 28 % dunkler wie Haar, das dahinter liegt. Gibt die Zahl gefüllter Bildpunkte zurück. */
function haarAnlegen(cv, g, max = 80) {
 const W = FIG.W, H = FIG.H, x = cv.getContext('2d'), D = x.getImageData(0, 0, W, H), d = D.data, FD = ST.figData[g].data, src = new Uint8ClampedArray(d);
 const hair = i => src[i * 4 + 3] > 128, fig = i => FD[i * 4 + 3] > 128, L = [], R = [];
 for (let y = 0; y < H; y++) { const o = y * W; let fl = -1, fr = -1;
  for (let xx = 0; xx < W; xx++) if (fig(o + xx)) { if (fl < 0) fl = xx; fr = xx; }
  if (fl < 0) continue;
  /* nächstes Haar neben der Figur (mindestens 3 px breit, keine Krümel) */
  for (let xx = fl - 1, run = 0; xx >= Math.max(0, fl - max - 3); xx--) { if (hair(o + xx)) { if (++run >= 3) { const xh = xx + 2; if (fl - xh - 1 > 0) L.push({y, xh, a: xh + 1, b: Math.min(fr, fl + 2)}); break; } } else run = 0; }
  for (let xx = fr + 1, run = 0; xx <= Math.min(W - 1, fr + max + 3); xx++) { if (hair(o + xx)) { if (++run >= 3) { const xh = xx - 2; if (xh - fr - 1 > 0) R.push({y, xh, a: Math.max(fl, fr - 2), b: xh - 1}); break; } } else run = 0; }
 }
 let n = 0;
 for (const [Z, dir] of [[L, 1], [R, -1]]) {
  /* Haarfarbe neben dem Spalt (3 … 16 px ins Haar, ohne Umrisslinie), danach über ±8 Zeilen geglättet: keine Streifen, keine Treppen */
  for (const z of Z) { let r = 0, gg = 0, b = 0, m = 0; for (let k = 3; k <= 16; k++) { const X = z.xh - dir * k; if (X < 0 || X >= W) break; const q = (z.y * W + X) * 4; if (src[q + 3] < 200) continue; r += src[q]; gg += src[q + 1]; b += src[q + 2]; m++; }
   if (!m) { const q = (z.y * W + z.xh) * 4; r = src[q]; gg = src[q + 1]; b = src[q + 2]; m = 1; } z.c = [r / m, gg / m, b / m]; }
  const byY = new Map(Z.map(z => [z.y, z]));
  for (const z of Z) { const s = [0, 0, 0]; let m = 0; for (let k = -8; k <= 8; k++) { const o = byY.get(z.y + k); if (!o) continue; for (let c = 0; c < 3; c++) s[c] += o.c[c]; m++; } z.s = s.map(v => v / m); }
  for (const z of Z) { const x0 = dir > 0 ? z.xh + 1 : z.b, x1 = dir > 0 ? z.b : z.xh - 1, w = x1 - x0 + 1;
   for (let X = x0; X <= x1; X++) { const i = (z.y * W + X) * 4; if (d[i + 3] > 250) continue; const k = dir > 0 ? X - z.xh : z.xh - X, t = 1 - .28 * Math.min(1, k / Math.max(10, w));
    d[i] = z.s[0] * t; d[i + 1] = z.s[1] * t; d[i + 2] = z.s[2] * t; d[i + 3] = 255; n++; } }
 }
 x.putImageData(D, 0, 0); return n;
}
/* runde Morphologie über Weichzeichnen: 'dil' = wachsen, 'ero' = schrumpfen um r px */
function haarMorph(A, r, mode) { const W = FIG.W, H = FIG.H, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', {willReadFrequently: true}), D = x.createImageData(W, H);
 for (let i = 0; i < W * H; i++) { D.data[i * 4 + 3] = A[i] ? 255 : 0; } x.putImageData(D, 0, 0); const o = document.createElement('canvas'); o.width = W; o.height = H; const ox = o.getContext('2d', {willReadFrequently: true}); ox.filter = `blur(${r * .7}px)`; ox.drawImage(c, 0, 0);
 const B = ox.getImageData(0, 0, W, H).data, O = new Uint8Array(W * H), t = mode === 'dil' ? 12 : 243; for (let i = 0; i < W * H; i++) O[i] = mode === 'dil' ? (B[i * 4 + 3] > t ? 1 : 0) : (B[i * 4 + 3] > t ? 1 : 0); return O; }
function mErode(A, r) { const W = FIG.W, H = FIG.H, O = new Uint8Array(W * H); for (let y = r; y < H - r; y++) for (let x = r; x < W - r; x++) { let ok = 1; for (let dy = -r; dy <= r && ok; dy++) for (let dx = -r; dx <= r; dx++) if (!A[(y + dy) * W + x + dx]) { ok = 0; break; } O[y * W + x] = ok; } return O; }
function haarLoecher(M, W, H, max, EM, K, FDd) { const seen = new Uint8Array(W * H);
 for (let i = 0; i < W * H; i++) { if (M[i] || seen[i]) continue; const st = [i], comp = []; seen[i] = 1; let rand = false;
  while (st.length) { const j = st.pop(); comp.push(j); const x = j % W, y = j / W | 0; if (x === 0 || y === 0 || x === W - 1 || y === H - 1) rand = true; if (comp.length > max) { rand = true; }
   for (const n of [j - 1, j + 1, j - W, j + W]) { if (n < 0 || n >= W * H || seen[n] || M[n]) continue; if (Math.abs(n % W - x) > 1) continue; seen[n] = 1; st.push(n); } }
  if (rand || comp.length > max || comp.some(j => EM[j * 4 + 3] > 100)) continue;
  /* Haut zwischen Strähnen (z. B. Stirn zwischen den Ponysträhnen) bleibt frei, dort scheint die Figur durch */
  if (K && FDd) { let gleich = 0; for (const j of comp) { const d0 = Math.abs(K[j * 4] - FDd[j * 4]) + Math.abs(K[j * 4 + 1] - FDd[j * 4 + 1]) + Math.abs(K[j * 4 + 2] - FDd[j * 4 + 2]); if (FDd[j * 4 + 3] > 200 && d0 < 34) gleich++; } if (gleich > comp.length * .5) continue; }   /* die KI zeigt dort die unveränderte Haut der Figur (Glanzlichter im Haar werden dagegen gefüllt) */
  comp.forEach(j => M[j] = 1); } }
/* Spiegeln an der Kopfmitte: seite 'l' (Betrachter links ist Vorlage), 'r', sonst die Hälfte mit mehr Haar; an der Mitte 8 px weich überblendet */
function haarSymmetrie(cv, seite, g) { const W = cv.width, H = cv.height, src = cv.getContext('2d').getImageData(0, 0, W, H).data, A = g && typeof symAchse === 'function' ? symAchse(g) : null, ax = y => A ? A[y] : HAAR_CX;   /* Achse je Zeile aus der Figur */
 if (!seite) { let l = 0, r = 0; for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) if (src[(y * W + xx) * 4 + 3] > 128) { if (xx < ax(y)) l++; else r++; } seite = l >= r ? 'l' : 'r'; }
 haarSymmetrieAchse(cv, seite, A || HAAR_CX); return seite; }
/* Weicher Rand ohne hellen Saum: Randfarben aus dem Haar innen, Kante 1 px weich */
function haarRand(cv, FDm) {   /* FDm: Figur; mit Hintergrund-Maske bleibt die weiche Kante dort, wo keine Figur ist, wie sie ist */ const W = cv.width, H = cv.height, x = cv.getContext('2d'), D = x.getImageData(0, 0, W, H), d = D.data, a0 = new Uint8Array(W * H);
 for (let i = 0; i < W * H; i++) a0[i] = d[i * 4 + 3] > 128 ? 1 : 0;
 const inn = mErode(a0, 2);
 for (let y = 2; y < H - 2; y++) for (let xx = 2; xx < W - 2; xx++) { const i = y * W + xx; if (!a0[i] || inn[i]) continue; let r = 0, g = 0, b = 0, n = 0;
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const j = (y + dy) * W + xx + dx; if (j >= 0 && j < W * H && inn[j]) { r += d[j * 4]; g += d[j * 4 + 1]; b += d[j * 4 + 2]; n++; } }
  if (n) { const L = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2], Ln = (.299 * r + .587 * g + .114 * b) / n; if (L > Ln + 18) { d[i * 4] = r / n; d[i * 4 + 1] = g / n; d[i * 4 + 2] = b / n; } } }
 x.putImageData(D, 0, 0);
 const bl = document.createElement('canvas'); bl.width = W; bl.height = H; const bx = bl.getContext('2d'); bx.filter = 'blur(.9px)'; bx.drawImage(cv, 0, 0); const BA = bx.getImageData(0, 0, W, H).data;
 for (let i = 0; i < W * H; i++) if (d[i * 4 + 3] && !(FDm && FDm[i * 4 + 3] <= 90)) d[i * 4 + 3] = Math.min(255, Math.round(BA[i * 4 + 3] * 1.08)); x.putImageData(D, 0, 0); }
/* Umfärben über die Helligkeit (Licht und Schatten bleiben): pal = 4 Farben dunkel → hell */
/* Umfärben (seit 01.12.2026 unabhängig von der Farbe, in der die KI gemalt hat, Inaya: „Blau auf braunen und auf blonden Haaren muss gleich aussehen“):
   jede Helligkeit wird nach ihrem Rang in der Frisur eingeordnet (Histogramm-Ausgleich, 80 %, dazu 20 % linear), dann über den Verlauf pal (4 Farben dunkel → hell) gefärbt.
   So hat jede Frisur in jeder Farbe dieselbe Verteilung aus Schatten, Mitte und Glanz. ref: Zuordnung einer anderen Ebene (die Unterlage färbt sich wie die Haare). */
/* Index in die Zuordnung: Haare nach Helligkeit (Luma), Kleidung nach dem hellsten Kanal (Wert V): sonst sind dunkles Weinrot und kräftiges Rot fast gleich hell */
const hfIdx = (lo, r, g, b) => lo && lo.key === 'v' ? Math.max(r, g, b) : Math.round(.299 * r + .587 * g + .114 * b);
function haarFaerben(cv, pal, ref) { const W = cv.width, H = cv.height, o = document.createElement('canvas'); o.width = W; o.height = H; const ox = o.getContext('2d'); ox.drawImage(cv, 0, 0); const D = ox.getImageData(0, 0, W, H), d = D.data;
 let lut = ref && ref.lut, key = ref && ref.key;
 /* Kleidung (Inaya 06.12.2026: „dunkle Stellen ein dunklerer Ton, helle ein hellerer“): Abstände in der Helligkeit bleiben wie im Original. Die mittlere Helligkeit
    der Stelle wird die gewählte Farbe (pal[2]), jede andere liegt um genauso viel heller oder dunkler im Verlauf. Kein Histogramm-Ausgleich (der machte aus einem
    glatten Stoff harte Kontraste); Haare bleiben beim Rang-Verfahren, damit jede Frisur in jeder Farbe gleich aussieht. */
 if (!lut && typeof ST === 'object' && ST.k && ST.k !== 'haare') { const hv = new Float64Array(256); let sw = 0; key = 'v';
  /* Bezug = die eigentliche Farbe der Stelle: Helligkeit gewichtet nach Buntheit (das kräftige Rot zählt, nicht die fast schwarzen Schatten) */
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), w = .05 + ((mx - mn) / 255) ** 2; hv[mx] += w; sw += w; } if (!sw) return o;
  let vm = 128, q = 0; for (let v = 0; v < 256; v++) { q += hv[v]; if (q >= sw / 2) { vm = Math.max(8, Math.min(247, v)); break; } }
  /* Schwarz bleibt schwarz, Weiß bleibt weiß, die Farbe der Stelle wird pal[2]; dazwischen gleichmäßig (dunkler bleibt dunkler, heller bleibt heller) */
  const Pp = pal.map(x => [1, 3, 5].map(k => parseInt(x.slice(k, k + 2), 16))), Lp = Pp.map(c => .299 * c[0] + .587 * c[1] + .114 * c[2]), st = [0, .38, .72, 1];
  lut = new Float32Array(256); for (let v = 0; v < 256; v++) { const y = v <= vm ? Lp[2] * v / vm : Lp[2] + (v - vm) * (255 - Lp[2]) / (255 - vm);
   if (y <= Lp[0]) { lut[v] = 0; continue; } if (y >= Lp[3]) { lut[v] = 1; continue; } let k = 0; while (k < 2 && y > Lp[k + 1]) k++; lut[v] = st[k] + (y - Lp[k]) / Math.max(1, Lp[k + 1] - Lp[k]) * (st[k + 1] - st[k]); } }
 if (!lut) { const h = new Float64Array(256); let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { h[Math.round(.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2])]++; n++; } if (!n) return o;
  const c = new Float64Array(256); let a = 0; for (let v = 0; v < 256; v++) { c[v] = (a + h[v] / 2) / n; a += h[v]; }
  let lo = 0, hi = 255, q = 0; for (let v = 0; v < 256; v++) { q += h[v]; if (q / n <= .02) lo = v; if (q / n <= .985) hi = v; }
  lut = new Float32Array(256); for (let v = 0; v < 256; v++) lut[v] = .8 * c[v] + .2 * Math.max(0, Math.min(1, (v - lo) / Math.max(1, hi - lo))); }
 const P = pal.map(x => [1, 3, 5].map(k => parseInt(x.slice(k, k + 2), 16))), stops = [0, .38, .72, 1];
 const LO = {key}; for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const t = lut[hfIdx(LO, d[i], d[i + 1], d[i + 2])]; let k = 0; while (k < stops.length - 2 && t > stops[k + 1]) k++;
  const u = (t - stops[k]) / (stops[k + 1] - stops[k]); for (let c = 0; c < 3; c++) d[i + c] = Math.round(P[k][c] + (P[k + 1][c] - P[k][c]) * u); }
 ox.putImageData(D, 0, 0); o.lohi = key ? {lut, key} : {lut}; return o; }

/* ---------- Werkzeuge im Studio (Kategorie Haare) ---------- */
/* Haare sauber ausschneiden: aus dem KI-Bild neu (ersetzt die Ebene), mit Rückgängig */
async function haarWerkzeug() { const V = ST.vor; if (!V || !V.genImg) return toast('Dafür braucht es ein KI-Bild.'); adjFest();
 const src = kiBild() || V.genImg, hm = typeof hgMaske === 'function' ? await hgMaske(src).catch(() => null) : null; snapshot();
 try { const r = haarSchnitt(src, ST.g, hm || {}), x = V.ebene.getContext('2d'); x.clearRect(0, 0, FIG.W, FIG.H); x.drawImage(r.ebene, 0, 0); V.haarBasis = null; if (r.seite) kiNeu(K => haarSymmetrieAchse(K, r.seite, symAchse(ST.g) || HAAR_CX)); zoneMitwachsen(); toast('Haare sauber ausgeschnitten und am Kopf angelegt'); }
 catch (e) { WZ.undo.pop(); toast('Ging nicht: ' + (e.message || e)); } draw(); paintTools(); sicherungBald(); }
/* Symmetrisch: eine Hälfte an der Mitte spiegeln (Kopf-Teile an der Kopfmitte, sonst an der Körpermitte) */
function symWerkzeug(seite) { const V = ST.vor; if (!V) return; adjFest(); snapshot(); const kopf = ['haare', 'kopf', 'gesicht'].includes(ST.k);
 const cx = symAchse(ST.g) || (kopf ? HAAR_CX : BODY[ST.g].cx); haarSymmetrieAchse(V.ebene, seite, cx);
 if (V.genImg && typeof kiNeu === 'function') kiNeu(K => haarSymmetrieAchse(K, seite, cx));   /* KI-Bild genauso spiegeln, sonst holt der KI-Bild-Pinsel die falsche Seite */
 V.haarBasis = null; zoneMitwachsen(); toast(seite === 'l' ? 'Linke Hälfte auf rechts gespiegelt' : 'Rechte Hälfte auf links gespiegelt'); draw(); paintTools(); sicherungBald(); }
/* KI-Bild genauso spiegeln wie die Haare (sonst holt der KI-Bild-Pinsel die andere Seite zurück); gibt ein neues Canvas zurück */
function haarKiSpiegel(img, seite, g) { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; c.getContext('2d').drawImage(img, 0, 0, FIG.W, FIG.H); haarSymmetrieAchse(c, seite, symAchse(g) || HAAR_CX); return c; }
/* Spiegelachse je Bildzeile aus der Figur selbst (Inaya 01.12.2026: nach „Symmetrisch“ lag das Haar rechts weiter vom Arm weg als links).
   Die Grundfiguren stehen leicht schräg: Mitte am Kopf x 373, an den Armen 382, an den Beinen 393. Eine feste Achse durch den Kopf
   verschob das Gespiegelte an den Armen um rund 17 px. Jetzt: Mitte zwischen linkem und rechtem Rand der Figur je Zeile, über ±30 Zeilen geglättet. */
const SYMA = {};
function symAchse(g) { const D = ST.figData && ST.figData[g]; if (!D) return null; if (SYMA[g] && SYMA[g]._d === D) return SYMA[g];
 const W = FIG.W, H = FIG.H, d = D.data, raw = new Float32Array(H).fill(NaN);
 for (let y = 0; y < H; y++) { let L = -1, R = -1; for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 128) { if (L < 0) L = x; R = x; } if (L >= 0 && R - L > 20) raw[y] = (L + R) / 2; }
 let last = NaN; for (let y = 0; y < H; y++) { if (isNaN(raw[y])) raw[y] = last; else last = raw[y]; } last = NaN; for (let y = H - 1; y >= 0; y--) { if (isNaN(raw[y])) raw[y] = last; else last = raw[y]; }
 if (isNaN(raw[0])) return null; const glatt = (Q, r) => { const O = new Float32Array(H); for (let y = 0; y < H; y++) { let s = 0, n = 0; for (let k = Math.max(0, y - r); k <= Math.min(H - 1, y + r); k++) { s += Q[k]; n++; } O[y] = s / n; } return O; }, A = glatt(glatt(raw, 60), 60);   /* zweimal geglättet: sanfter Übergang Kopf → Schultern, keine Knicke */
 A._d = D; return SYMA[g] = A; }
function haarSymmetrieAchse(cv, seite, cx0) { const W = cv.width, H = cv.height, x = cv.getContext('2d'), D = x.getImageData(0, 0, W, H), d = D.data, src = new Uint8ClampedArray(d);
 /* Gespiegelte Stelle liegt meist zwischen zwei Bildpunkten (Achse je Zeile mit Nachkommastellen): beide mischen statt runden, sonst bekommen schräge Strähnen Treppen (Inaya 01.12.2026: „bricht das Bild“) */
 for (let y = 0; y < H; y++) { const cx = typeof cx0 === 'number' ? cx0 : cx0[y];
  for (let xx = 0; xx < W; xx++) { const eigen = seite === 'l' ? xx < cx : xx > cx; if (eigen) continue; const mx = 2 * cx - xx, x0 = Math.floor(mx), f = mx - x0; if (x0 < 0 || x0 + 1 >= W) continue;
   const i = (y * W + xx) * 4, j0 = (y * W + x0) * 4, j1 = j0 + 4, w0 = src[j0 + 3] * (1 - f), w1 = src[j1 + 3] * f, ma = w0 + w1, t = Math.min(1, Math.abs(xx - cx) / 8) * .5 + .5;
   const oa = src[i + 3], wa = ma * t, wo = oa * (1 - t), na = wa + wo; if (na < .5) { d[i] = d[i + 1] = d[i + 2] = d[i + 3] = 0; continue; }
   for (let c = 0; c < 3; c++) { const mc = ma > 0 ? (src[j0 + c] * w0 + src[j1 + c] * w1) / ma : 0; d[i + c] = Math.round((mc * wa + src[i + c] * wo) / na); }
   d[i + 3] = Math.round(na); } }
 x.putImageData(D, 0, 0); }
/* Haarfarbe: immer von derselben Grundlage aus (wiederholtes Umfärben verschlechtert nichts) */
/* Umfärben für alle Teile (seit 01.12.2026): mit Auswahl nur die Auswahl (z. B. nur das Grüne im Kleid, nur der Aufdruck), sonst das ganze Teil.
   Jede Stelle merkt sich ihre Farbe (V.farbReg) und wird immer aus derselben Grundlage (V.haarBasis = Stand vor dem ersten Umfärben) berechnet,
   der Helligkeitsverlauf jeweils nur aus dieser Stelle: Schwarz bleibt ohne blauen Schimmer, wenn nur das Grüne blau wird. Malen/Radieren danach
   macht den neuen Stand zur Grundlage. Die gemalte Unterlage färbt sich nur beim Umfärben des ganzen Teils mit. */
function haarFarbeWerkzeug(k, weiter) { const V = ST.vor, f = HAARFARBEN[k]; if (!V || !f) return; adjFest(); if (!weiter) snapshot();   /* weiter = gleiche Farbwahl im offenen Farbfenster: kein neuer Schritt fürs Zurück */
 if (!V.haarBasis) { const b = document.createElement('canvas'); b.width = FIG.W; b.height = FIG.H; b.getContext('2d').drawImage(V.ebene, 0, 0); V.haarBasis = b; V.farbReg = []; }
 const sel = WZ.sel || null; V.farbReg = sel ? (V.farbReg || []).filter(r => r.sel !== sel).concat([{sel, k}]) : [{sel: null, k}];
 const W = FIG.W, H = FIG.H, out = V.haarBasis.getContext('2d').getImageData(0, 0, W, H), od = out.data, bd = new Uint8ClampedArray(od);
 for (const r of V.farbReg) { let src = V.haarBasis;
  if (r.sel) { const c = document.createElement('canvas'); c.width = W; c.height = H; const cx = c.getContext('2d'), im = new ImageData(new Uint8ClampedArray(bd), W, H); for (let i = 0; i < r.sel.length; i++) if (!r.sel[i]) im.data[i * 4 + 3] = 0; cx.putImageData(im, 0, 0); src = c; }
  const n = haarFaerben(src, HAARFARBEN[r.k].p), nd = n.getContext('2d').getImageData(0, 0, W, H).data; r.lohi = n.lohi;
  for (let i = 0; i < W * H; i++) { if (r.sel && !r.sel[i]) continue; if (!bd[i * 4 + 3]) continue; od[i * 4] = nd[i * 4]; od[i * 4 + 1] = nd[i * 4 + 1]; od[i * 4 + 2] = nd[i * 4 + 2]; }
  if (!r.sel) V.haarLut = n.lohi; }
 V.ebene.getContext('2d').putImageData(out, 0, 0); if (!sel) V.haarFarbe = k; { const r = V.farbReg[V.farbReg.length - 1]; V.farbLetzt = {art: 'hf', k, lohi: r.lohi, reg: r}; }   /* für Farbstift/Farbradierer */
 if (!sel && V.unter && typeof cvLeer === 'function' && !cvLeer(V.unter)) {   /* gemalte Unterlage färbt sich mit (gleiche Zuordnung wie das Teil) */
  if (!V.unterBasis) { const b = document.createElement('canvas'); b.width = FIG.W; b.height = FIG.H; b.getContext('2d').drawImage(V.unter, 0, 0); V.unterBasis = b; }
  const u = haarFaerben(V.unterBasis, f.p, V.haarLut), ux = V.unter.getContext('2d'); ux.clearRect(0, 0, FIG.W, FIG.H); ux.drawImage(u, 0, 0); }
 if (!weiter) toast((ST.k === 'haare' ? 'Haarfarbe: ' : 'Farbe: ') + f.n + (sel ? ' (nur die Auswahl)' : '')); draw(); paintTools(); sicherungBald(); }
/* Farbe abwählen = Original (Inaya 05.12.2026: „Farbe lässt sich nicht mehr abwählen, Zurückholen malt dann in der Farbe“): erster Punkt im Farbfeld.
   Ohne Auswahl: ganzes Teil (und Unterlage) zurück auf die Farben vor dem Einfärben, mit Auswahl nur dort. Danach malen KI-Bild-Pinsel, Farbstift usw. wieder ohne Farbe.
   Wurde nach dem Einfärben schon gemalt (Grundlage weg), wird nur die Farbe abgewählt; die Pixel holt dann „Zurück“. */
function farbeOriginal() { const V = ST.vor; if (!V) return; adjFest(); const sel = WZ.sel || null, mitU = !sel && V.haarBasis && V.unterBasis && V.unter;
 if (mitU && typeof vlPush === 'function') vlPush(stand('zwei')); else snapshot();
 let px = false;
 if (V.haarBasis) { const x = V.ebene.getContext('2d');
  if (sel) { const W = FIG.W, H = FIG.H, cur = x.getImageData(0, 0, W, H), b = V.haarBasis.getContext('2d').getImageData(0, 0, W, H).data;
   for (let i = 0; i < sel.length; i++) if (sel[i] && cur.data[i * 4 + 3]) { cur.data[i * 4] = b[i * 4]; cur.data[i * 4 + 1] = b[i * 4 + 1]; cur.data[i * 4 + 2] = b[i * 4 + 2]; }
   x.putImageData(cur, 0, 0); V.farbReg = (V.farbReg || []).filter(r => r.sel !== sel); }
  else { x.clearRect(0, 0, FIG.W, FIG.H); x.drawImage(V.haarBasis, 0, 0); V.farbReg = [];
   if (mitU) { const ux = V.unter.getContext('2d'); ux.clearRect(0, 0, FIG.W, FIG.H); ux.drawImage(V.unterBasis, 0, 0); V.unterBasis = null; } }
  px = true; }
 if (!sel || !(V.farbReg || []).length) { V.haarFarbe = null; V.haarLut = null; V.farbLetzt = null; V.kiFarbCv = null; V.farbReg = px && !sel ? null : V.farbReg; if (!sel) V.haarBasis = null; }
 toast(px ? (sel ? 'Auswahl wieder in Originalfarbe' : 'Wieder Originalfarben, keine Farbe mehr ausgewählt') : 'Farbe abgewählt: neue Striche wieder in Originalfarbe (schon gemalte Stellen holt „Zurück“)');
 draw(); paintTools(); if (typeof paintLay === 'function') paintLay(); sicherungBald(); }
/* Alle Grundfarben als eigene Entwürfe (Varianten) speichern */
async function haarVarianten() { if (typeof layNormal === 'function') layNormal(); const p = ST.cur, V = ST.vor; if (!p || !V) return; p.name = ($('e-name') || {}).value ?? p.name; adjFest();
 const basis = (p.name || 'Frisur').trim().replace(/\s+(Schwarz|Platinblond|Dunkelblond|Braun|Hellbraun|Rot|Weiß|Pink|Lila|Blau|Grün|Gelb)$/i, '') || 'Frisur', keys = ['schwarz', 'platinblond', 'dunkelblond', 'braun'];
 if (!confirm(`Vier Entwürfe speichern: „${basis}“ in ${keys.map(k => HAARFARBEN[k].n).join(', ')}?`)) return;
 const grund = V.haarBasis || V.ebene; let ki = null; if (V.genImg) { const kc = document.createElement('canvas'); kc.width = FIG.W; kc.height = FIG.H; kc.getContext('2d').drawImage(kiBild() || V.genImg, 0, 0); ki = await STORE.saveImg(kc.toDataURL('image/jpeg', .9)); }
 toast('Varianten werden gespeichert …'); let n = 0;
 const ub = V.unter && typeof cvLeer === 'function' && !cvLeer(V.unter) ? (V.unterBasis || V.unter) : null;
 for (const k of keys) { const t = haarFaerben(grund, HAARFARBEN[k].p), u = ub ? haarFaerben(ub, HAARFARBEN[k].p, t.lohi) : null;   /* gemalte Unterlage mitfärben und zusammensetzen */
  const eb = u || V.teilUnten ? ebenenBild({ebene: t, unter: u, teilUnten: V.teilUnten}, ST.g) : t;
  const img = await STORE.saveImg(eb.toDataURL('image/png')), now = Date.now();
  const q = {...JSON.parse(JSON.stringify(p)), id: uid('p'), name: `${basis} ${HAARFARBEN[k].n}`, refs: [], shop: null, status: 'entwurf', paar: null, fam: p.fam || p.id, ts: now,
   versions: [{id: uid('v'), img, ki, off: null, ts: now, seed: V.seed || 0, g: ST.g, k: ST.k, sub: ST.sub, ok: true}]};
  try { await STORE.saveProject(q); ST.projects.push(q); n++; } catch (e) { toast('Speichern hat nicht geklappt: ' + (e.message || e)); break; } }
 toast(`${n} Varianten gespeichert (im Ordner unter Haare)`); }

/* Hinterhaare ergänzen (Inaya 01.12.2026: „die Haare müssten zwischen den Beinen weitergehen, aber zeichnen kann ich das nicht“):
   Zeile für Zeile: liegt links und rechts Haar (äußerste Strähnen-Bänder der Ebene Haare), wird die Lücke dazwischen auf der Ebene Unterlage
   mit Haar gefüllt: Strähnen aus derselben Zeile, vom inneren Rand des linken bzw. rechten Bands hin und her gespiegelt fortgesetzt, 28 % dunkler
   (liegt hinten). Die Unterlage liegt hinter der Figur: man sieht es nur, wo kein Körper ist (zwischen den Beinen, neben dem Hals), in Noctibat liegt
   Kleidung davor. Wo nur noch eine Seite Haar hat (Spitzen ungleich lang), nimmt es diese Seite und die letzte Lücke. Schon Gemaltes auf der Unterlage bleibt. */
function hinterhaarWerkzeug() {
 if (typeof layNormal === 'function') layNormal();
 const V = ST.vor; if (!V || V.raum) return; adjFest();
 const W = FIG.W, H = FIG.H, src = V.ebene.getContext('2d').getImageData(0, 0, W, H).data, U = unterCv(), ux = U.getContext('2d'), uD = ux.getImageData(0, 0, W, H), u = uD.data;
 const runs = y => { const R = []; let s = -1, gap = 0; for (let x = 0; x <= W; x++) { const on = x < W && src[(y * W + x) * 4 + 3] > 110;
   if (on) { if (s < 0) s = x; gap = 0; } else if (s >= 0) { gap++; if (gap > 3 || x === W) { R.push([s, x - gap]); s = -1; gap = 0; } } } return R.filter(r => r[1] - r[0] >= 5); };
 /* 1. je Zeile Lücke [a, b] und die beiden Bänder bestimmen */
 const Z = new Array(H).fill(null); let last = null;
 for (let y = 0; y < H; y++) {
  const R = runs(y); let Lb = null, Rb = null;
  if (R.length >= 2) { Lb = R[0]; Rb = R[R.length - 1]; if (Rb[0] - Lb[1] < 3) { Lb = Rb = null; } }
  if (Lb && Rb) last = [Lb[1] + 1, Rb[0] - 1];
  else if (last && R.length) { Lb = R.find(q => q[1] < last[0] + 4) ? R[0] : null; Rb = R.find(q => q[0] > last[1] - 4) ? R[R.length - 1] : null; if (!Lb && !Rb) { last = null; continue; } }
  else { last = null; continue; }
  Z[y] = {a: last[0], b: last[1], L: Lb, R: Rb}; }
 /* 2. Gerade Strähnen statt kopierter Stücke (Inaya 01.12.2026: „zicke-zacke“): Farbe je Zeile = mittlere Haarfarbe der beiden Bänder
    (über ±25 Zeilen geglättet, so bleiben Licht und Schatten von oben nach unten), dazu je Spalte ein fester Strähnen-Verlauf:
    Strähnen 3–8 px breit, jede eigene Helligkeit, zur Kante hin dunkler, feine dunkle Fugen. Nichts hängt von der Zeile ab, also laufen alle Linien senkrecht. */
 const C = new Float32Array(H * 3), CN = new Float32Array(H); let yEnd = -1;
 for (let y = 0; y < H; y++) { const z = Z[y]; if (!z) continue; yEnd = y; let r = 0, g = 0, bb = 0, m = 0;
  for (const band of [z.L, z.R]) if (band) for (let x = band[0]; x <= band[1]; x++) { const j = (y * W + x) * 4; if (src[j + 3] > 200) { r += src[j]; g += src[j + 1]; bb += src[j + 2]; m++; } }
  if (m) { C[y * 3] = r / m; C[y * 3 + 1] = g / m; C[y * 3 + 2] = bb / m; CN[y] = 1; } }
 const CS = new Float32Array(H * 3); for (let y = 0; y < H; y++) { if (!Z[y]) continue; let s0 = 0, s1 = 0, s2 = 0, m = 0; for (let k = Math.max(0, y - 25); k <= Math.min(H - 1, y + 25); k++) if (CN[k]) { s0 += C[k * 3]; s1 += C[k * 3 + 1]; s2 += C[k * 3 + 2]; m++; } if (m) { CS[y * 3] = s0 / m; CS[y * 3 + 1] = s1 / m; CS[y * 3 + 2] = s2 / m; } }
 let seed = 11; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
 const F = new Float32Array(W), END = new Int16Array(W); { let x = 0; while (x < W) { const w = 3 + Math.floor(rnd() * 6), hell = .78 + rnd() * .38, ende = Math.round(rnd() * 45);
   for (let k = 0; k < w && x < W; k++, x++) { const t = (k + .5) / w, rund = 1 - Math.pow(Math.abs(t - .5) * 2, 2) * .28; F[x] = hell * rund * (k === 0 ? .82 : 1); END[x] = ende; } } }
 let n = 0;
 for (let y = 0; y < H; y++) { const z = Z[y]; if (!z) continue;
  for (let x = z.a; x <= z.b; x++) { const i = (y * W + x) * 4; if (u[i + 3] > 0 || src[i + 3] > 200) continue;
   const ende = yEnd - END[x], rest = ende - y; if (rest < 0) continue; const al = rest < 14 ? rest / 14 : 1, f = F[x] * .74;
   u[i] = Math.min(255, Math.round(CS[y * 3] * f)); u[i + 1] = Math.min(255, Math.round(CS[y * 3 + 1] * f)); u[i + 2] = Math.min(255, Math.round(CS[y * 3 + 2] * f)); u[i + 3] = Math.round(255 * al); n++; } }
 if (!n) return toast('Hier gibt es keine Lücke zwischen linken und rechten Haaren zum Füllen.');
 /* Rückgängig für die Unterlage (vorher merken), dann schreiben */
 const lay0 = ST.lay; ST.lay = 'unter'; snapshot(); ST.lay = lay0;
 ux.putImageData(uD, 0, 0); V.unterBasis = null; LAYV.unter = true;
 toast('Hinterhaare ergänzt (Ebene „Hinterhaare“, liegt hinter dem Körper). Zum Kürzen die Ebene „Hinterhaare“ wählen und radieren.'); draw(); paintTools(); if (typeof paintLay === 'function') paintLay(); sicherungBald();
}
