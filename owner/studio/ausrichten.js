/* Noctibat Fashion-Studio: KI-Bild automatisch an den Avatar ausrichten (Inaya 01.12.2026: „es wird richtig ausgeschnitten, sitzt aber nicht
   automatisch richtig auf dem Avatar“). Die KI („Schnell“/„Genauer“) zeichnet das ganze Bild neu und verschiebt bzw. vergrößert den Kopf dabei oft
   ein paar Bildpunkte. Vor dem Ausschneiden wird das KI-Bild darum so verschoben und skaliert, dass es auf der unveränderten Grundfigur liegt.
   Verglichen werden die Umrisslinien (Helligkeitskanten) von KI-Bild und Figur in einem Bereich, den das neue Teil nicht verdeckt:
   bei Haaren, Kopfbedeckung und Gesicht Augen, Nase, Mund, Kinn und Hals, sonst die ganze Figur ohne den Bereich des Teils.
   Suche erst grob (¼ Größe), dann fein (½ Größe); Ergebnis: Skalierung s um den Bezugspunkt c und Verschiebung (dx, dy). */
function ausrKanten(src, f, W0, H0) {   /* Kantenstärke in 1/f Größe (Float32Array), src: Bild/Canvas in Figurgröße */
 const W = Math.round(W0 / f), H = Math.round(H0 / f), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', {willReadFrequently: true});
 x.fillStyle = '#ececec'; x.fillRect(0, 0, W, H); x.drawImage(src, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data, L = new Float32Array(W * H), E = new Float32Array(W * H);
 for (let i = 0; i < W * H; i++) L[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2];
 for (let y = 1; y < H - 1; y++) for (let xx = 1; xx < W - 1; xx++) { const i = y * W + xx;
  const gx = L[i - W + 1] + 2 * L[i + 1] + L[i + W + 1] - L[i - W - 1] - 2 * L[i - 1] - L[i + W - 1], gy = L[i + W - 1] + 2 * L[i + W] + L[i + W + 1] - L[i - W - 1] - 2 * L[i - W] - L[i - W + 1];
  E[i] = Math.min(255, Math.hypot(gx, gy) / 4); }
 return {E, W, H};
}
/* Vergleichsbereich (Figur-Koordinaten): Uint8Array in Figurgröße */
function ausrBereich(g, k, sub) {
 const W = FIG.W, H = FIG.H, B = BODY[g], F = B.gesicht, M = new Uint8Array(W * H), FD = ST.figData[g].data;
 if (['haare', 'kopf', 'gesicht'].includes(k)) {   /* Gesicht unterhalb der Stirn (Pony reicht bis zu den Brauen), Kinn, Hals */
  /* Gesicht, Kinn, Hals und Schlüsselbein (Mitte, dort liegt auch langes Haar meist nicht); malt die KI ein anderes Gesicht, tragen Kinn, Hals und Brust */
  const y0 = B.brauen + 8, y1 = B.schulter + 90;
  for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (FD[i * 4 + 3] < 120) continue;
   const inG = ((x - F.cx) / (F.rx * .82)) ** 2 + ((y - F.cy) / (F.ry * 1.15)) ** 2 < 1, hals = y > B.kinn && Math.abs(x - F.cx) < (y < B.halsAnsatz ? 46 : 110); if (inG || hals) M[i] = 1; }
  if (k === 'gesicht') for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (y > B.kinn - 20 && y < B.halsAnsatz + 120 && FD[i * 4 + 3] > 120) M[i] = 1; else if (y >= B.augen - 30 && y <= B.kinn) M[i] = 0; }
  return {M, c: [F.cx, (B.augen + B.kinn) / 2]};
 }
 const z = zoneFor(g, k, sub); for (let i = 0; i < W * H; i++) if (FD[i * 4 + 3] > 120 && !z.zone[i]) M[i] = 1;   /* Figur außerhalb des Teils */
 return {M, c: [B.cx, (B.kopfOben + B.sohle) / 2]};
}
/* Ähnlichkeit (normierte Kreuzkorrelation der Kanten) für eine Lage s/dx/dy (in Figur-Bildpunkten) */
function ausrWert(FE, KE, P, f, c, s, dx, dy) {
 const W = FE.W, H = FE.H; let sf = 0, sk = 0, sff = 0, skk = 0, sfk = 0, n = 0;
 for (let k = 0; k < P.length; k++) { const q = P[k], x = q % W, y = q / W | 0;
  const X = Math.round(((x * f - c[0]) * s + c[0] + dx) / f), Y = Math.round(((y * f - c[1]) * s + c[1] + dy) / f); if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
  const a = FE.E[q], b = KE.E[Y * W + X]; sf += a; sk += b; sff += a * a; skk += b * b; sfk += a * b; n++; }
 if (n < 50) return -1; const cv = sfk - sf * sk / n, va = sff - sf * sf / n, vb = skk - sk * sk / n; return va > 0 && vb > 0 ? cv / Math.sqrt(va * vb) : -1;
}
/* genImg: KI-Bild (Figurgröße), g: Figur, k/sub: Kategorie. Gibt {cv (ausgerichtetes KI-Bild), s, dx, dy, q0, q} zurück. */
function kiAusrichten(genImg, g, k, sub) {
 const fig = ST.fig[g]; if (!fig || !ST.figData[g]) return null;
 const {M, c} = ausrBereich(g, k, sub), out = {s: 1, dx: 0, dy: 0};
 let best = {s: 1, dx: 0, dy: 0};
 for (const [f, sS, sN, dS, dN] of [[4, .015, 5, 4, 12], [2, .005, 3, 2, 4], [1, .0025, 2, 1, 2]]) {   /* grob → fein */
  const FE = ausrKanten(fig, f, FIG.W, FIG.H), KE = ausrKanten(genImg, f, FIG.W, FIG.H), P = [];
  for (let y = 0; y < FE.H; y++) for (let x = 0; x < FE.W; x++) { const X = Math.min(FIG.W - 1, x * f), Y = Math.min(FIG.H - 1, y * f); if (M[Y * FIG.W + X] && (f > 1 || (x + y) % 2 === 0)) P.push(y * FE.W + x); }
  const b0 = {...best}; let lb = {...b0, q: ausrWert(FE, KE, P, f, c, b0.s, b0.dx, b0.dy)};
  for (let i = -sN; i <= sN; i++) for (let a = -dN; a <= dN; a++) for (let b = -dN; b <= dN; b++) {
   const s = b0.s + i * sS, dx = b0.dx + a * dS, dy = b0.dy + b * dS, q = ausrWert(FE, KE, P, f, c, s, dx, dy); if (q > lb.q) lb = {s, dx, dy, q}; }
  best = lb;
  if (f === 1) out.q0 = ausrWert(FE, KE, P, 1, c, 1, 0, 0);   /* unverändert, zum Vergleich in voller Größe */
 }
 Object.assign(out, {s: best.s, dx: best.dx, dy: best.dy, q: best.q, c});
 if (!(out.q > out.q0 + .03)) Object.assign(out, {s: 1, dx: 0, dy: 0, q: out.q0, aus: 1});   /* nicht klar besser: so lassen, wie die KI es gemalt hat */
 /* KI-Bild so zeichnen, dass Figur-Punkt p auf KI-Punkt s·(p − c) + c + d fällt; außen mit der Hintergrundfarbe des KI-Bilds füllen */
 const cv = document.createElement('canvas'); cv.width = FIG.W; cv.height = FIG.H; const x = cv.getContext('2d');
 const t = document.createElement('canvas'); t.width = t.height = 8; const tx = t.getContext('2d'); tx.drawImage(genImg, 0, 0, 8, 8); const e = tx.getImageData(0, 0, 1, 1).data;
 x.fillStyle = `rgb(${e[0]},${e[1]},${e[2]})`; x.fillRect(0, 0, FIG.W, FIG.H); x.imageSmoothingQuality = 'high';
 const s = out.s; x.setTransform(1 / s, 0, 0, 1 / s, c[0] - (c[0] + out.dx) / s, c[1] - (c[1] + out.dy) / s); x.drawImage(genImg, 0, 0, FIG.W, FIG.H);
 out.cv = cv; return out;
}
/* Für Entwurf und Laden: gibt das ausgerichtete KI-Bild (als Bild) zurück, sonst das Original; info für die Meldung */
async function kiAusgerichtet(genImg, g, k, sub) {
 try { await figur(g); const a = kiAusrichten(genImg, g, k, sub); if (!a || a.aus || (Math.abs(a.dx) < 1 && Math.abs(a.dy) < 1 && Math.abs(a.s - 1) < .002)) return {img: genImg, info: null};
  const img = await loadImg(a.cv.toDataURL('image/png'));
  return {img, info: `KI-Bild an deinen Avatar angepasst (${a.dx > 0 ? '+' : ''}${a.dx} / ${a.dy > 0 ? '+' : ''}${a.dy} px, Größe ${(100 / a.s).toFixed(1).replace('.', ',')} %)`}; }
 catch (e) { console.warn('kiAusrichten', e); return {img: genImg, info: null}; }
}
