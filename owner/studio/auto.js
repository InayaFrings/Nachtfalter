/* Automatischer Ablauf (Inaya 05.12.2026: „nur noch Copy-Paste: Foto rein, perfekt für meinen Avatar generiert und angepasst“).
   1. Die KI malt das Teil auf die Figur (wie bisher, Bild A).
   2. Ein zweiter KI-Schritt füllt genau dieses Teil flach magenta (Bild D, kiMark in ki.js). Daraus kommt die Maske: kein Rätseln mehr,
      was Haut, Hintergrund oder altes Top ist.
   3. autoSchnitt: D auf A und A auf die Grundfigur ausrichten (Kanten-Korrelation), Hintergrund der KI nie übernehmen, Löcher prüfen
      (Haut in Rissen bleibt Loch, Druck/Details gehören dazu: Farbe ≠ Haut oder von der KI beim Markieren verändert), Randfarben
      entmischen (kein weißer Saum), dann formtreu an den Körper anlegen (MLS starr: Kragen, Nähte und Druck bleiben in Form;
      Schultern und Seiten bis an die Umrisslinie der Figur). Haare: Lücke zu Hals und Schultern mit Haar dahinter füllen.
   Getestet als Python-Prototyp an Hose, Shirt, Haaren für Frau und Mann (Scratchpad ex/pipe.py), hier dieselben Schritte. */
/* Nicht mehr formen (Inaya 05.12.2026: „nur erstellen und etwas größer machen, an den Avatar anpassen übernehme ich“): Teil wird nur freigestellt und in Größe
   und Position auf die Figur gesetzt. Kein Anziehen an Kopf/Körper, kein Glatze-Auffüllen, kein Haut-Übermalen, keine Arm-Aussparungen, keine Schuh-Verlängerung. */
const AUTO_FORMEN = true;   /* seit 05.12.2026 abends wieder an (Inaya: „Klamotten sollen wieder an den Avatar angeglichen werden“) */
const AUTO_KATS = ['oberteil', 'kleid', 'jacke', 'unterteil', 'schuhe', 'haare', 'kopf', 'acc', 'tasche', 'schmuck'];
const autoOk = k => AUTO_KATS.includes(k);
const AUTO_ITEM = {oberteil: 'the top', kleid: 'the dress', jacke: 'the jacket', unterteil: {hose: 'the pants', rock: 'the skirt', beine: 'the legwear (tights, socks or leg warmers)'},
 schuhe: 'the shoes', haare: 'all of the hair', kopf: 'the headwear', acc: 'the accessory', tasche: 'the bag', schmuck: 'the jewelry'};
function autoItem(k, sub) { const v = AUTO_ITEM[k]; return typeof v === 'object' ? (v[sub] || Object.values(v)[0]) : (v || 'the new item'); }
function autoMarkPrompt(k, sub) {   /* Teile wie Kragen, Spitze, Rüschen gehören dazu (sonst ließ die KI Spitzenkragen und Armloch-Rüschen ungefärbt, 05.12.2026) */
 const teile = ['haare', 'kopf', 'schuhe'].includes(k) ? '' : ' including all of its parts: collar, lace, ruffles, frills, trims, straps, bows, buttons, prints and see-through parts';
 return `Edit this image. Fill ${autoItem(k, sub)}${teile} completely with flat solid magenta #FF00FF, exactly inside its outline, covering it fully. ` +
  'Keep everything else exactly identical: background, face, skin, body, arms, legs and all other clothing unchanged. No shading on the magenta.';
}

/* ---------- kleine Bildwerkzeuge (Float32, eine Zahl je Pixel bzw. drei Farben) ---------- */
const AW = () => FIG.W, AH = () => FIG.H;
function autoRGB(img) { const W = AW(), H = AH(), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(img, 0, 0, W, H);
 const d = x.getImageData(0, 0, W, H).data, o = new Float32Array(W * H * 3); for (let i = 0, j = 0; i < d.length; i += 4, j += 3) { o[j] = d[i]; o[j + 1] = d[i + 1]; o[j + 2] = d[i + 2]; } return o; }
/* Abstand zum nächsten Pixel der Menge S (S[i] = 1), mit Index (Felzenszwalb & Huttenlocher) */
function autoEdt(S, W, H, idxOut) {
 const INF = 1e20, N = W * H, f = new Float64Array(Math.max(W, H)), d = new Float64Array(Math.max(W, H)), v = new Int32Array(Math.max(W, H)), z = new Float64Array(Math.max(W, H) + 1), ix = new Int32Array(Math.max(W, H));
 const D = new Float64Array(N), I = idxOut ? new Int32Array(N) : null, tmpI = idxOut ? new Int32Array(N) : null;
 const pass = (n, get, set, getI, setI) => {
  for (let q = 0; q < n; q++) f[q] = get(q);
  let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
  for (let q = 1; q < n; q++) { let s; while (true) { const r = v[k]; s = ((f[q] + q * q) - (f[r] + r * r)) / (2 * q - 2 * r); if (s <= z[k]) { k--; if (k < 0) { k = 0; break; } } else break; } k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
  k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; d[q] = (q - r) * (q - r) + f[r]; ix[q] = r; }
  for (let q = 0; q < n; q++) { set(q, d[q]); if (setI) setI(q, getI(ix[q])); }
 };
 for (let i = 0; i < N; i++) D[i] = S[i] ? 0 : INF;
 if (I) for (let i = 0; i < N; i++) tmpI[i] = i;
 for (let x = 0; x < W; x++) pass(H, q => D[q * W + x], (q, val) => { D[q * W + x] = val; }, I ? r => tmpI[r * W + x] : null, I ? (q, val) => { I[q * W + x] = val; } : null);
 if (I) tmpI.set(I);
 for (let y = 0; y < H; y++) { const o = y * W; pass(W, q => D[o + q], (q, val) => { D[o + q] = val; }, I ? r => tmpI[o + r] : null, I ? (q, val) => { I[o + q] = val; } : null); }
 const R = new Float32Array(N); for (let i = 0; i < N; i++) R[i] = Math.sqrt(D[i]); if (I) idxOut.set(I); return R;
}
function autoLabel(M, W, H) { const L = new Int32Array(W * H), sizes = [0], st = new Int32Array(W * H); let n = 0;
 for (let s = 0; s < M.length; s++) { if (!M[s] || L[s]) continue; n++; let sp = 0, c = 0; st[sp++] = s; L[s] = n;
  while (sp) { const j = st[--sp]; c++; const x = j % W; if (x > 0 && M[j - 1] && !L[j - 1]) { L[j - 1] = n; st[sp++] = j - 1; } if (x < W - 1 && M[j + 1] && !L[j + 1]) { L[j + 1] = n; st[sp++] = j + 1; }
   if (j >= W && M[j - W] && !L[j - W]) { L[j - W] = n; st[sp++] = j - W; } if (j < W * (H - 1) && M[j + W] && !L[j + W]) { L[j + W] = n; st[sp++] = j + W; } }
  sizes.push(c); } return {L, sizes, n}; }
function autoFloodBorder(M, W, H) { /* Menge M, die mit dem Bildrand verbunden ist */ const o = new Uint8Array(W * H), st = new Int32Array(W * H); let sp = 0;
 const push = j => { if (M[j] && !o[j]) { o[j] = 1; st[sp++] = j; } };
 for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); } for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
 while (sp) { const j = st[--sp], x = j % W; if (x > 0) push(j - 1); if (x < W - 1) push(j + 1); if (j >= W) push(j - W); if (j < W * (H - 1)) push(j + W); } return o; }
function autoBlur(F, W, H, r, passes = 3) {   /* Kastenfilter mehrfach ≈ Gauß */
 const a = Float32Array.from(F), b = new Float32Array(F.length), n = 2 * r + 1;
 for (let p = 0; p < passes; p++) {
  for (let y = 0; y < H; y++) { const o = y * W; let s = 0; for (let x = -r; x <= r; x++) s += a[o + Math.min(W - 1, Math.max(0, x))];
   for (let x = 0; x < W; x++) { b[o + x] = s / n; s += a[o + Math.min(W - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; } }
  for (let x = 0; x < W; x++) { let s = 0; for (let y = -r; y <= r; y++) s += b[Math.min(H - 1, Math.max(0, y)) * W + x];
   for (let y = 0; y < H; y++) { a[y * W + x] = s / n; s += b[Math.min(H - 1, y + r + 1) * W + x] - b[Math.max(0, y - r) * W + x]; } }
 } return a; }
const autoMax = arr => { let m = 0; for (let i = 0; i < arr.length; i++) if (arr[i] > m) m = arr[i]; return m; };
function autoLab(R) { const N = R.length / 3, o = new Float32Array(R.length), lin = c => { c /= 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }, f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
 for (let i = 0; i < N; i++) { const r = lin(R[i * 3]), g = lin(R[i * 3 + 1]), b = lin(R[i * 3 + 2]);
  const X = (r * .4124 + g * .3576 + b * .1805) / .95047, Y = r * .2126 + g * .7152 + b * .0722, Z = (r * .0193 + g * .1192 + b * .9505) / 1.08883;
  const fx = f(X), fy = f(Y), fz = f(Z); o[i * 3] = (116 * fy - 16) * 2.55; o[i * 3 + 1] = 500 * (fx - fy) + 128; o[i * 3 + 2] = 200 * (fy - fz) + 128; } return o; }   /* Skala wie OpenCV (8 Bit) */
const autoMed = arr => { if (!arr.length) return 0; const s = Float32Array.from(arr).sort(); return s[s.length >> 1]; };

/* Kanten (Sobel) verkleinert um q */
function autoEdges(R, W, H, q) { const w = Math.floor(W / q), h = Math.floor(H / q), g = new Float32Array(w * h);
 for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let dy = 0; dy < q; dy++) for (let dx = 0; dx < q; dx++) { const j = ((y * q + dy) * W + x * q + dx) * 3; s += .299 * R[j] + .587 * R[j + 1] + .114 * R[j + 2]; } g[y * w + x] = s / (q * q); }
 const e = new Float32Array(w * h); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x;
  const gx = g[i - w + 1] + 2 * g[i + 1] + g[i + w + 1] - g[i - w - 1] - 2 * g[i - 1] - g[i + w - 1], gy = g[i + w - 1] + 2 * g[i + w] + g[i + w + 1] - g[i - w - 1] - 2 * g[i - w] - g[i - w + 1]; e[i] = Math.hypot(gx, gy); }
 return {e, w, h}; }
/* Ausrichten: Maßstab um die Bildmitte + Verschiebung, so dass die Kanten von src auf ref passen (nur wo wt = 1). Ergebnis: x_ref = s·(x − cx) + cx + dx */
function autoAlign(src, ref, wt, sc0, sc1, ry, rx) {
 const W = AW(), H = AH(), cx = W / 2, cy = H / 2;
 const run = (q, scales, dys, dxs) => { const S = autoEdges(src, W, H, q), Rf = autoEdges(ref, W, H, q), w = S.w, h = S.h, wq = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) wq[y * w + x] = wt[(y * q) * W + x * q] ? 1 : 0;
  const b = new Float32Array(w * h); let bb = 0; for (let i = 0; i < b.length; i++) { b[i] = Rf.e[i] * wq[i]; bb += b[i] * b[i]; }
  let best = null; const es = new Float32Array(w * h);
  for (const s of scales) {
   for (let y = 0; y < h; y++) { const sy = Math.round(((y * q - cy) / s + cy) / q); for (let x = 0; x < w; x++) { const sx = Math.round(((x * q - cx) / s + cx) / q); es[y * w + x] = sx >= 0 && sx < w && sy >= 0 && sy < h ? S.e[sy * w + sx] : 0; } }
   for (const dy of dys) for (const dx of dxs) { const oy = Math.round(dy / q), ox = Math.round(dx / q); let ab = 0, aa = 0;
    for (let y = Math.max(0, oy); y < Math.min(h, h + oy); y++) { const yo = (y - oy) * w; for (let x = Math.max(0, ox); x < Math.min(w, w + ox); x++) { const i = y * w + x; if (!wq[i]) continue; const a = es[yo + x - ox]; ab += a * b[i]; aa += a * a; } }
    const c = ab / Math.sqrt(aa * bb + 1e-6); if (!best || c > best.c) best = {c, s, dx, dy}; } }
  return best; };
 const rng = (a, b, st) => { const o = []; for (let v = a; v <= b + 1e-9; v += st) o.push(+v.toFixed(4)); return o; };
 const b1 = run(4, rng(sc0, sc1, .01), rng(-ry, ry, 4), rng(-rx, rx, 4));
 const b2 = run(2, rng(b1.s - .006, b1.s + .006, .003), rng(b1.dy - 4, b1.dy + 4, 2), rng(b1.dx - 4, b1.dx + 4, 2));
 return b2;
}
/* Bild (n Kanäle) mit der Ausrichtung in die Zielkoordinaten bringen (bilinear) */
function autoWarp(F, ch, al, fill) { const W = AW(), H = AH(), cx = W / 2, cy = H / 2, o = new Float32Array(W * H * ch);
 for (let y = 0; y < H; y++) { const sy = (y - al.dy - cy) / al.s + cy; for (let x = 0; x < W; x++) { const sx = (x - al.dx - cx) / al.s + cx, j = (y * W + x) * ch;
  const x0 = Math.floor(sx), y0 = Math.floor(sy), fx = sx - x0, fy = sy - y0;
  if (x0 < 0 || y0 < 0 || x0 >= W - 1 || y0 >= H - 1) { for (let c = 0; c < ch; c++) o[j + c] = fill[c]; continue; }
  for (let c = 0; c < ch; c++) { const p = (y0 * W + x0) * ch + c; o[j + c] = (F[p] * (1 - fx) + F[p + ch] * fx) * (1 - fy) + (F[p + W * ch] * (1 - fx) + F[p + W * ch + ch] * fx) * fy; } } }
 return o; }

/* ---------- formtreu anlegen (Moving Least Squares, starr) ---------- */
function autoMls(vx, vy, P, Q, alpha = 1.6) {   /* ein Punkt v → f(v) */
 let ws = 0, psx = 0, psy = 0, qsx = 0, qsy = 0; const n = P.length, w = new Float64Array(n);
 for (let i = 0; i < n; i++) { const dx = vx - P[i][0], dy = vy - P[i][1]; w[i] = 1 / (Math.pow(dx * dx + dy * dy, alpha) + 1e-6); ws += w[i]; psx += w[i] * P[i][0]; psy += w[i] * P[i][1]; qsx += w[i] * Q[i][0]; qsy += w[i] * Q[i][1]; }
 psx /= ws; psy /= ws; qsx /= ws; qsy /= ws; const vpx = vx - psx, vpy = vy - psy; let f0 = 0, f1 = 0;
 for (let i = 0; i < n; i++) { const phx = P[i][0] - psx, phy = P[i][1] - psy, qhx = Q[i][0] - qsx, qhy = Q[i][1] - qsy;
  const a11 = phx * vpx + phy * vpy, a12 = phx * vpy - phy * vpx, a21 = phy * vpx - phx * vpy, a22 = phy * vpy + phx * vpx;
  f0 += w[i] * (qhx * a11 + qhy * a21); f1 += w[i] * (qhx * a12 + qhy * a22); }
 const nf = Math.hypot(f0, f1) + 1e-9, nv = Math.hypot(vpx, vpy); return [nv * f0 / nf + qsx, nv * f1 / nf + qsy];
}
function autoMlsWarp(L, P, Q, step = 10) {   /* L: RGBA Float32; rückwärts (Ziel → Quelle) */
 const W = AW(), H = AH(), gw = Math.ceil(W / step) + 1, gh = Math.ceil(H / step) + 1, mx = new Float32Array(gw * gh), my = new Float32Array(gw * gh);
 for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) { const r = autoMls(gx * step, gy * step, Q, P); mx[gy * gw + gx] = r[0]; my[gy * gw + gx] = r[1]; }
 const o = new Float32Array(L.length);
 for (let y = 0; y < H; y++) { const gyf = y / step, gy0 = Math.min(gh - 2, Math.floor(gyf)), ty = gyf - gy0;
  for (let x = 0; x < W; x++) { const gxf = x / step, gx0 = Math.min(gw - 2, Math.floor(gxf)), tx = gxf - gx0, i0 = gy0 * gw + gx0;
   const sx = (mx[i0] * (1 - tx) + mx[i0 + 1] * tx) * (1 - ty) + (mx[i0 + gw] * (1 - tx) + mx[i0 + gw + 1] * tx) * ty;
   const sy = (my[i0] * (1 - tx) + my[i0 + 1] * tx) * (1 - ty) + (my[i0 + gw] * (1 - tx) + my[i0 + gw + 1] * tx) * ty;
   const x0 = Math.floor(sx), y0 = Math.floor(sy), fx = sx - x0, fy = sy - y0, j = (y * W + x) * 4; if (x0 < 0 || y0 < 0 || x0 >= W - 1 || y0 >= H - 1) continue;
   const p = (y0 * W + x0) * 4, a00 = L[p + 3] * (1 - fx) * (1 - fy), a10 = L[p + 7] * fx * (1 - fy), a01 = L[p + W * 4 + 3] * (1 - fx) * fy, a11 = L[p + W * 4 + 7] * fx * fy, A = a00 + a10 + a01 + a11;
   if (A <= 0) continue; for (let c = 0; c < 3; c++) o[j + c] = (L[p + c] * a00 + L[p + 4 + c] * a10 + L[p + W * 4 + c] * a01 + L[p + W * 4 + 4 + c] * a11) / A; o[j + 3] = A; } }
 return o; }
/* Arme der Figur: je Zeile ab der Achsel das äußerste linke und rechte Stück; wo der Arm am Körper liegt (weniger Stücke), wird die Innenkante
   aus den Zeilen darüber und darunter ergänzt (seit 05.12.2026, gegen Kleider, die an die Arme gezogen wurden) */
function autoArme(fa, B) { const W = AW(), H = AH(), ya = Math.round(B.achsel), y0 = Math.round(B.schulter + 30), y1 = Math.min(H - 1, Math.round(B.finger + 30)), al = new Float32Array(H).fill(NaN), ar = new Float32Array(H).fill(NaN);
 for (let y = ya; y <= y1; y++) { const row = y * W, seg = []; let st = -1; for (let x = 0; x <= W; x++) { const on = x < W && fa[row + x]; if (on && st < 0) st = x; if (!on && st >= 0) { if (x - st > 2) seg.push([st, x]); st = -1; } }
  if (seg.length >= 3) { al[y] = seg[0][1]; ar[y] = seg[seg.length - 1][0]; } }
 for (const A of [al, ar]) { let last = -1; for (let y = y0; y <= y1; y++) if (!isNaN(A[y])) { if (last >= 0 && y - last > 1) for (let t = last + 1; t < y; t++) A[t] = A[last] + (A[y] - A[last]) * (t - last) / (y - last); else if (last < 0) for (let t = y0; t < y; t++) A[t] = A[y]; last = y; }
  if (last >= 0) for (let t = last + 1; t <= y1; t++) A[t] = A[last]; }   /* über der Achsel (Arm liegt an der Brust): Innenkante senkrecht nach oben bis kurz unter die Schulter */
 const m = new Uint8Array(W * H); for (let y = y0; y <= y1; y++) { if (isNaN(al[y])) continue; for (let x = 0; x < W; x++) if (fa[y * W + x] && (x < al[y] || x >= ar[y])) m[y * W + x] = 1; } return m; }
function autoFit(L, fa, FL, B, ok, k, fd) {   /* ok(x, y, nx, ny): welche Randpunkte wandern dürfen (Haare nur am Kopf); k: Kategorie (Ärmel dürfen an den Arm) */
 const W = AW(), H = AH(), N = W * H, a = new Uint8Array(N); for (let i = 0; i < N; i++) a[i] = L[i * 4 + 3] > 128 ? 1 : 0;
 const arm = ok ? null : autoArme(fa, B), aerm = ['oberteil', 'jacke', 'kleid'].includes(k);
 const notA = new Uint8Array(N); for (let i = 0; i < N; i++) notA[i] = a[i] ? 0 : 1; const dist = autoEdt(notA, W, H);   /* Abstand innen zum Rand */
 const neck = new Uint8Array(W); { const y = B.halsAnsatz - 35; for (let x = 0; x < W; x++) neck[x] = fa[y * W + x]; }
 const P = [], Q = [], seen = new Set(), MAXG = 34;
 for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!a[i] || (a[i - 1] && a[i + 1] && a[i - W] && a[i + W])) continue;
  const cell = (y / 10 | 0) * 1000 + (x / 10 | 0); if (seen.has(cell)) continue; seen.add(cell);
  const x0 = Math.max(x - 3, 0), x1 = Math.min(x + 3, W - 1), y0 = Math.max(y - 3, 0), y1 = Math.min(y + 3, H - 1);
  let nx = -(dist[y * W + x1] - dist[y * W + x0]), ny = -(dist[y1 * W + x] - dist[y0 * W + x]); const nn = Math.hypot(nx, ny); P.push([x, y]); let tgt = [x, y];
  const oben = aerm && y < B.taille + 20;   /* Oberkörper: altes Top der Figur ist kein Platz für Stoff (unten dürfen Rock/Hose die Shorts bedecken) */
  const aufArm = arm && arm[i], darf = !aufArm || (aerm && y < B.ellbogen);   /* auf dem Arm: nur Ärmel (über dem Ellbogen) */
  const seite = oben && y > B.schulter + 30 && Math.abs(nx / nn) > .6;   /* Oberkörper seitlich: nicht verbreitern (Brust/Arm der Figur liegt dort, die Form der KI bleibt) */
  if (nn > 1e-6 && fa[i] && darf && !seite && (ok ? ok(x, y, nx / nn, ny / nn) : !(neck[x] && ny / nn < -.5))) { nx /= nn; ny /= nn; let best = 0, dark = 0;
   for (let t = 1; t <= MAXG; t++) { const xx = Math.round(x + nx * t), yy = Math.round(y + ny * t); if (xx < 0 || yy < 0 || xx >= W || yy >= H || !fa[yy * W + xx]) { best = dark || t > 1 ? t - 1 : 0; break; }
    const j = yy * W + xx; if (a[j]) { best = 0; break; } if (arm && !aufArm && arm[j]) { if (!dark) best = 0; break; }   /* Rumpf des Teils nie auf den Arm ziehen */
    if (FL[j] < 95) { dark++; best = t; if (oben && dark > 7) { best = 0; break; } } else if (dark) break;
    else if (oben && fd && fd[j * 4] - fd[j * 4 + 2] < 10) { best = 0; break; } }   /* helle, nicht hautfarbene Stelle = Kleidung der Figur (altes Top): nicht dorthin ziehen */   /* breiter als eine Umrisslinie = Kleidung der Figur: nicht drüberziehen */
   if (best >= 2) tgt = [x + nx * (best + 1), y + ny * (best + 1)]; }
  Q.push(tgt); }
 if (P.length < 6) return L;
 /* Verschiebungen mit Nachbarn glätten (gegen Zacken) */
 const D = Q.map((q, i) => [q[0] - P[i][0], q[1] - P[i][1]]), Q2 = P.map((p, i) => { let sx = 0, sy = 0, sw = 0; for (let j = 0; j < P.length; j++) { const dx = P[j][0] - p[0], dy = P[j][1] - p[1], d2 = dx * dx + dy * dy; if (d2 > 625) continue; const w = Math.exp(-d2 / 200); sx += w * D[j][0]; sy += w * D[j][1]; sw += w; } return [p[0] + sx / sw, p[1] + sy / sw]; });
 const moved = Q2.filter((q, i) => Math.hypot(q[0] - P[i][0], q[1] - P[i][1]) > 1).length; if (!moved) return L;
 return autoMlsWarp(L, P, Q2);
}
function autoDock(L, fa, B, G = 14) {   /* Haare: Lücke zu Hals/Schultern füllen */
 const W = AW(), H = AH(), N = W * H, h = new Uint8Array(N), notH = new Uint8Array(N), notF = new Uint8Array(N);
 for (let i = 0; i < N; i++) { h[i] = L[i * 4 + 3] > 128 ? 1 : 0; notH[i] = h[i]; notF[i] = fa[i]; }
 const dH = autoEdt(h, W, H), dF = autoEdt(fa, W, H), gap = new Uint8Array(N);
 for (let y = Math.max(0, B.schulter - 20); y < Math.min(H, B.achsel - 10); y++)   /* nur an den Schultern; an Hals und Wange ist eine Lücke meist echt */ for (let x = 0; x < W; x++) { const i = y * W + x; if (!fa[i] && !h[i] && dH[i] <= G && dF[i] <= G && dH[i] + dF[i] <= G + 2) gap[i] = 1; }
 const wgt = new Float32Array(N), cr = [0, 1, 2].map(() => new Float32Array(N)); for (let i = 0; i < N; i++) if (h[i]) { wgt[i] = 1; for (let c = 0; c < 3; c++) cr[c][i] = L[i * 4 + c]; }
 const den = autoBlur(wgt, W, H, 4), nums = cr.map(a => autoBlur(a, W, H, 4)), ga = autoBlur(Float32Array.from(gap), W, H, 1, 2);
 for (let i = 0; i < N; i++) { if (h[i] || ga[i] <= 0) continue; const a0 = L[i * 4 + 3] / 255, aa = ga[i], na = Math.max(a0, aa); if (na <= 0) continue;
  for (let c = 0; c < 3; c++) { const col = nums[c][i] / Math.max(den[i], 1e-4) * .8; L[i * 4 + c] = (L[i * 4 + c] * a0 + col * (1 - a0) * aa) / na; } L[i * 4 + 3] = na * 255; }
 return L;
}

/* ---------- der Ablauf ---------- */
/* Passform-Bereich der Kategorie, großzügig geweitet: dort darf das Teil liegen (gegen Umrisse, die die KI beim Markieren manchmal mitmalt) */
const AUTO_ZK = ['oberteil', 'kleid', 'jacke', 'unterteil', 'schuhe'];   /* Kleidung: Passform als grober Rahmen */
function autoZone(g, k, sub, r = 50) { const z = zoneFor(g, k, sub); return mDil(z.zone, r); }
/* Markierung prüfen: Rand des Bildes (Hintergrund) darf kaum magenta sein, und es muss überhaupt etwas markiert sein */
function autoMarkCheck(img, zd) {   /* zd: Passform-Bereich (geweitet), Markierung soll fast ganz darin liegen */
 const W = 192, H = 416, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(img, 0, 0, W, H);
 const d = x.getImageData(0, 0, W, H).data, mg = i => (d[i] + d[i + 2]) / 2 - d[i + 1] > 100; let rand = 0, rn = 0, alle = 0;
 for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { const i = (y * W + xx) * 4, m = mg(i); if (m) alle++; if (y < 6 || y >= H - 6 || xx < 6 || xx >= W - 6) { rn++; if (m) rand++; } }
 let aus = 0; if (zd) for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { const i = (y * W + xx) * 4; if (mg(i) && !zd[Math.min(AH() - 1, y * 4 + 2) * AW() + Math.min(AW() - 1, xx * 4 + 2)]) aus++; }
 /* lückenlos? Anteil Magenta in der geschlossenen Fläche (3 px schließen = 12 px im großen Bild, Löcher füllen) */
 const M = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) M[i] = mg(i * 4) ? 1 : 0;
 const step = (S, v) => { const o = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { let r0 = !v; for (let dy = -1; dy <= 1 && r0 !== v; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, x2 = xx + dx; const s0 = yy < 0 || x2 < 0 || yy >= H || x2 >= W ? 0 : S[yy * W + x2]; if (!!s0 === v) { r0 = v; break; } } o[y * W + xx] = r0 ? 1 : 0; } return o; };
 let C = M; for (let t = 0; t < 3; t++) C = step(C, true); for (let t = 0; t < 3; t++) C = step(C, false);
 const out = autoFloodBorder(Uint8Array.from(C, v => v ? 0 : 1), W, H); let cl = 0; for (let i = 0; i < W * H; i++) if (!out[i]) cl++;
 const voll = cl ? alle / cl : 1;
 const r = rand / rn, a = alle / (W * H), au = alle ? aus / alle : 0; return {ok: r < .08 && a > .004 && a < .45 && au < .06 && voll > .86, rand: r, anteil: a, aussen: au, voll};
}
async function autoSchnitt(imgA, imgD, g, k, sub) {
 const W = AW(), H = AH(), N = W * H, B = BODY[g], fd = ST.figData[g].data;
 const A = autoRGB(imgA); let D = autoRGB(imgD);
 const fa = new Uint8Array(N), FL = new Float32Array(N); for (let i = 0; i < N; i++) { fa[i] = fd[i * 4 + 3] > 128 ? 1 : 0; FL[i] = fa[i] ? (fd[i * 4] + fd[i * 4 + 1] + fd[i * 4 + 2]) / 3 : 255; }
 const mag = R => { const m = new Float32Array(N); for (let i = 0; i < N; i++) { const r = R[i * 3], gg = R[i * 3 + 1], b = R[i * 3 + 2]; m[i] = Math.min(1, Math.max(0, ((r + b) / 2 - gg - 60) / 80)); } return m; };
 /* 1) D auf A */
 let m = mag(D); { const m0 = new Uint8Array(N); for (let i = 0; i < N; i++) m0[i] = m[i] > .5 ? 1 : 0; const dm = autoEdt(m0, W, H), wt = new Uint8Array(N); for (let i = 0; i < N; i++) wt[i] = dm[i] > 12 ? 1 : 0;
  const al = autoAlign(D, A, wt, .98, 1.02, 20, 16); D = autoWarp(D, 3, al, [235, 235, 235]); m = mag(D); }
 /* Umrisse, die die KI beim Markieren mitmalt: dünne Linien (bis 8 px) weit außerhalb der Passform fallen weg, dicke Teile (langer Mantel) bleiben */
 if (AUTO_ZK.includes(k)) { const zd = autoZone(g, k, sub, 40), notM = new Uint8Array(N); for (let i = 0; i < N; i++) notM[i] = m[i] > .5 ? 0 : 1;
  const dIn = autoEdt(notM, W, H), E = new Uint8Array(N); for (let i = 0; i < N; i++) E[i] = dIn[i] > 4 ? 1 : 0; const dE = autoEdt(E, W, H);
  for (let i = 0; i < N; i++) if (!zd[i] && dE[i] > 4.5) m[i] = 0; }
 /* 2) Hintergrund der KI */
 const bord = [[], [], []]; for (let x = 0; x < W; x += 2) for (const y of [0, H - 1]) for (let c = 0; c < 3; c++) bord[c].push(A[(y * W + x) * 3 + c]); for (let y = 0; y < H; y += 2) for (const x of [0, W - 1]) for (let c = 0; c < 3; c++) bord[c].push(A[(y * W + x) * 3 + c]);
 const bgc = bord.map(autoMed); const bgM = new Uint8Array(N); for (let i = 0; i < N; i++) bgM[i] = Math.max(Math.abs(A[i * 3] - bgc[0]), Math.abs(A[i * 3 + 1] - bgc[1]), Math.abs(A[i * 3 + 2] - bgc[2])) < 16 ? 1 : 0;
 const bgA = autoFloodBorder(bgM, W, H); for (let i = 0; i < N; i++) if (bgA[i]) m[i] = 0;
 /* 3) Maske: Hauptstücke */
 const hard = new Uint8Array(N); for (let i = 0; i < N; i++) hard[i] = m[i] > .5 ? 1 : 0;
 const lb = autoLabel(hard, W, H), mx = autoMax(lb.sizes), keep = new Uint8Array(N); if (!mx) throw new Error('Die KI hat das Teil nicht markiert.');
 for (let i = 0; i < N; i++) if (lb.L[i] && lb.sizes[lb.L[i]] >= Math.max(200, mx * .02)) keep[i] = 1;
 /* 4) Löcher und offene Stellen: Haut bleibt frei, Druck und Details gehören dazu */
 const LAB = autoLab(A), sk = [[], [], []]; for (let y = 250; y < 330; y++) for (let x = 330; x < 420; x++) { const i = y * W + x; if (keep[i] || bgA[i]) continue; for (let c = 0; c < 3; c++) sk[c].push(LAB[i * 3 + c]); }
 const skin = sk.map(autoMed), dsk = new Float32Array(N), dDA = new Float32Array(N), dbg = new Float32Array(N);
 for (let i = 0; i < N; i++) { dsk[i] = Math.hypot(LAB[i * 3] - skin[0], LAB[i * 3 + 1] - skin[1], LAB[i * 3 + 2] - skin[2]); dDA[i] = Math.max(Math.abs(D[i * 3] - A[i * 3]), Math.abs(D[i * 3 + 1] - A[i * 3 + 1]), Math.abs(D[i * 3 + 2] - A[i * 3 + 2])); dbg[i] = Math.hypot(A[i * 3] - bgc[0], A[i * 3 + 1] - bgc[1], A[i * 3 + 2] - bgc[2]); }
 const notK = new Uint8Array(N); for (let i = 0; i < N; i++) notK[i] = keep[i] ? 0 : 1;
 const outside = autoFloodBorder(notK, W, H), holes = new Uint8Array(N); for (let i = 0; i < N; i++) holes[i] = notK[i] && !outside[i] ? 1 : 0;
 const hl = autoLabel(holes, W, H), add = new Uint8Array(N), strict = k === 'jacke';   /* Jacke: durch die Öffnung sieht man andere Kleidung, nur echt Markiertes zählt */
 { const dl = Array.from({length: hl.n + 1}, () => []), dd = Array.from({length: hl.n + 1}, () => []); for (let i = 0; i < N; i++) { const l = hl.L[i]; if (!l) continue; if (dl[l].length < 4000) { dl[l].push(dsk[i]); dd[l].push(dDA[i]); } }
  const fill = new Uint8Array(hl.n + 1); for (let l = 1; l <= hl.n; l++) fill[l] = hl.sizes[l] < 30 || (!strict && autoMed(dl[l]) > 14) || autoMed(dd[l]) > 28 ? 1 : 0;
  for (let i = 0; i < N; i++) if (hl.L[i] && fill[hl.L[i]]) add[i] = 1; }
 { const base = new Uint8Array(N); for (let i = 0; i < N; i++) base[i] = keep[i] || add[i] ? 1 : 0;
  const d1 = autoEdt(base, W, H), dil = new Uint8Array(N); for (let i = 0; i < N; i++) dil[i] = d1[i] <= 12 ? 0 : 1;   /* dil = außerhalb der Dehnung */
  const d2 = autoEdt(dil, W, H), dB = autoEdt(bgA, W, H);
  for (let i = 0; i < N; i++) if (!base[i] && d2[i] > 12 && dB[i] > 1.5 && ((!strict && dsk[i] > 18) || dDA[i] > 28) && dbg[i] > 20) add[i] = 1; }
 const alpha = new Float32Array(N); { const kd = autoEdt(keep, W, H); for (let i = 0; i < N; i++) alpha[i] = keep[i] || add[i] ? 1 : (kd[i] <= 1.5 && !bgA[i] ? m[i] : 0); }
 /* 5) Randfarben: kein weißer Saum */
 const in5 = new Uint8Array(N); for (let i = 0; i < N; i++) in5[i] = alpha[i] > .5 ? 0 : 1; const dIn = autoEdt(in5, W, H);   /* Abstand innen zum Rand */
 const inner = new Uint8Array(N); for (let i = 0; i < N; i++) inner[i] = dIn[i] > 3 ? 1 : 0; const NI = new Int32Array(N); autoEdt(inner, W, H, NI);
 const dBg = autoEdt(bgA, W, H), L = new Float32Array(N * 4);
 for (let i = 0; i < N; i++) { const j = NI[i]; let r = A[i * 3], gg = A[i * 3 + 1], b = A[i * 3 + 2], a = alpha[i]; if (a > 0 && dIn[i] <= 4) {
   const cr = A[j * 3], cg = A[j * 3 + 1], cb = A[j * 3 + 2], Lum = (r + gg + b) / 3, Li = (cr + cg + cb) / 3, sat = Math.max(r, gg, b) - Math.min(r, gg, b);
   if (dBg[i] <= 5) { const t = Math.min(1, dbg[i] / Math.max(Math.hypot(cr - bgc[0], cg - bgc[1], cb - bgc[2]), 1)); a = Math.min(a, t); r = cr; gg = cg; b = cb; }
   else if (dIn[i] <= 2 && Lum > Li + 20 && sat < 30) { r = cr; gg = cg; b = cb; } }
  L[i * 4] = r; L[i * 4 + 1] = gg; L[i * 4 + 2] = b; L[i * 4 + 3] = a * 255; }
 /* 6) auf die Grundfigur ausrichten */
 const Ff = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const t = fd[i * 4 + 3] / 255; for (let c = 0; c < 3; c++) Ff[i * 3 + c] = fd[i * 4 + c] * t + bgc[c] * (1 - t); }
 const kd2 = autoEdt(keep, W, H), wt2 = new Uint8Array(N); for (let i = 0; i < N; i++) wt2[i] = kd2[i] > 20 ? 1 : 0;
 const al2 = autoAlign(A, Ff, wt2, .95, 1.05, 28, 20);
 let Lw = autoWarp(L, 4, al2, [0, 0, 0, 0]); const Aw = autoWarp(A, 3, al2, bgc);
 /* 7) je Art anlegen */
 if (k === 'haare') {
  const mw = autoWarp(m, 1, al2, [0]), dF = autoEdt(fa, W, H);   /* dunkle Umrisslinie der KI-Figur weg, aber nur, wo die KI dort keine Haare markiert hat */
  for (let i = 0; i < N; i++) if (!fa[i] && dF[i] <= 12 && mw[i] < .5 && (.299 * Lw[i * 4] + .587 * Lw[i * 4 + 1] + .114 * Lw[i * 4 + 2]) < 95) Lw[i * 4 + 3] = 0;
  /* Kopf der Figur ganz bedecken: Haarrand wandert über Glatze und Ohren bis an den Kopfumriss (nicht über das Gesicht) */
  const G = B.gesicht; if (AUTO_FORMEN) Lw = autoFit(Lw, fa, FL, B, (x, y, nx, ny) => y < B.kinn && ny < .4 && (y < B.brauen || ((x - G.cx) / G.rx) ** 2 + ((y - G.cy) / G.ry) ** 2 > .8));
  if (AUTO_FORMEN) Lw = autoDock(Lw, fa, B);
 } else if (AUTO_FORMEN && ['oberteil', 'kleid', 'jacke', 'unterteil', 'schuhe'].includes(k)) Lw = autoFit(Lw, fa, FL, B, null, k, fd);
 /* 7a) Altes Top der Figur (Frau) schaut neben einem schmaleren Oberteil/Kleid heraus: dort wird Haut daraus (Haut aus dem ausgerichteten KI-Bild, an den
    Hautton der Figur angeglichen; wo die KI dort dunkel ist, der Hautton der Figur). Nie Stoff hinziehen (sonst Beulen Richtung Arm, Inaya 05.12.2026) */
 if (AUTO_FORMEN && B.altesTop && ['oberteil', 'kleid', 'jacke'].includes(k)) {
  const arm = autoArme(fa, B), op = new Uint8Array(N); for (let i = 0; i < N; i++) op[i] = Lw[i * 4 + 3] > 200 ? 1 : 0; const NI3 = new Int32Array(N), dT = autoEdt(op, W, H, NI3);
  const ya = Math.round(B.halsAnsatz + 10), yb = Math.round(B.taille + 60), G = B.gesicht, fs = [[], [], []], ks = [[], [], []];   /* Hautton der KI an die Figur angleichen (Wangen) */
  for (let y = Math.round(G.cy); y < G.cy + G.ry * .5; y += 2) for (let x = Math.round(G.cx - G.rx * .7); x < G.cx + G.rx * .7; x += 2) { const i = y * W + x; if (fd[i * 4 + 3] < 250 || FL[i] < 150) continue; for (let c = 0; c < 3; c++) { fs[c].push(fd[i * 4 + c]); ks[c].push(Aw[i * 3 + c]); } }
  const tf = [0, 1, 2].map(c => fs[c].length > 50 ? autoMed(fs[c]) / Math.max(1, autoMed(ks[c])) : 1);
  const skinF = [0, 1, 2].map(c => fs[c].length > 50 ? autoMed(fs[c]) * .9 : [205, 180, 165][c]);   /* wo die KI dort dunkel ist: Hautton der Figur, etwas schattiert */
  /* nur dicke dunkle Flächen (altes Top, Träger), keine dünnen Umrisslinien der Figur */
  const nd = new Uint8Array(N); for (let i = 0; i < N; i++) nd[i] = fa[i] && FL[i] <= 90 ? 0 : 1; const dD = autoEdt(nd, W, H), core = new Uint8Array(N); for (let i = 0; i < N; i++) core[i] = dD[i] > 2.6 ? 1 : 0; const dC = autoEdt(core, W, H);
  /* Hautton aus der Umgebung (helle, warme Stellen der Figur, weich gemittelt) */
  const sw = new Float32Array(N), sc = [0, 1, 2].map(() => new Float32Array(N)); for (let i = 0; i < N; i++) if (fa[i] && FL[i] > 140 && dC[i] > 4.5) { sw[i] = 1; for (let c = 0; c < 3; c++) sc[c][i] = fd[i * 4 + c]; }
  const swb = autoBlur(sw, W, H, 7), scb = sc.map(a => autoBlur(a, W, H, 7));
  for (let y = ya; y < yb; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (op[i] || arm[i] || dT[i] > 40 || fd[i * 4 + 3] < 60 || FL[i] > (dC[i] <= 3.5 ? 140 : 90) || dC[i] > 3.5) continue;   /* weicher Rand der Träger mit */
   const lum = .299 * Aw[i * 3] + .587 * Aw[i * 3 + 1] + .114 * Aw[i * 3 + 2], hell = lum > 110, a0 = Lw[i * 4 + 3] / 255, j = NI3[i];
   const lok = swb[i] > .02;
   for (let c = 0; c < 3; c++) Lw[i * 4 + c] = (lok ? scb[c][i] / swb[i] : hell ? Math.min(255, Aw[i * 3 + c] * tf[c]) : skinF[c]) * (1 - a0) + Lw[i * 4 + c] * a0; Lw[i * 4 + 3] = Math.max(Lw[i * 4 + 3], fd[i * 4 + 3]); }
 }
 /* 7b) Arme und Hände der Figur bleiben vorn (Röcke, Hosen, Kleider, Oberteile): die Figur liegt unter der Ebene, also wird die Ebene dort durchsichtig.
    Unter der Taille immer (Arme hängen vor dem Rock), darüber nur, wo die KI dort selbst Haut gemalt hat; Hände immer (außer Schmuck, Tasche, Accessoire). */
 if (AUTO_FORMEN && !['haare', 'kopf', 'schuhe', 'schmuck', 'acc', 'tasche'].includes(k)) {
  const arm = new Uint8Array(N), lower = ['kleid', 'unterteil'].includes(k);
  for (let y = Math.round(B.achsel); y < Math.min(H, Math.round(B.finger + 30)); y++) { const row = y * W, seg = []; let st = -1;
   for (let x = 0; x <= W; x++) { const on = x < W && fa[row + x]; if (on && st < 0) st = x; if (!on && st >= 0) { if (x - st > 2) seg.push([st, x]); st = -1; } }
   if (seg.length < 3) continue; for (const [a0, b0] of [seg[0], seg[seg.length - 1]]) for (let x = a0; x < b0; x++) arm[row + x] = 1; }
  const dA = autoEdt(arm, W, H);
  for (let i = 0; i < N; i++) { if (dA[i] > 1.5 || !Lw[i * 4 + 3]) continue; const y = (i / W) | 0, fa8 = fd[i * 4 + 3] / 255; if (!fa8) continue;
   const hand = y >= B.handgelenk - 8, skin = Math.max(Math.abs(Aw[i * 3] - fd[i * 4]), Math.abs(Aw[i * 3 + 1] - fd[i * 4 + 1]), Math.abs(Aw[i * 3 + 2] - fd[i * 4 + 2])) < 48;
   if (hand || (lower && y > B.taille) || skin) Lw[i * 4 + 3] *= 1 - fa8; }
 }
 /* 7c) Schuhe: Fuß der Figur ganz bedecken (Zehen, die unter der Sohle hervorschauen); Farbe vom nächsten Punkt des Schuhs */
 if (AUTO_FORMEN && k === 'schuhe') {
  const op = new Uint8Array(N); for (let i = 0; i < N; i++) op[i] = Lw[i * 4 + 3] > 200 ? 1 : 0; const NI2 = new Int32Array(N), dS = autoEdt(op, W, H, NI2);
  for (let i = 0; i < N; i++) { const y = (i / W) | 0; if (y < B.knoechel - 40 || op[i] || dS[i] > 18 || fd[i * 4 + 3] < 10) continue; const j = NI2[i]; if (((j / W) | 0) >= y) continue;   /* nur unter dem Schuh, nie den Schaft nach oben verlängern */
   for (let c = 0; c < 3; c++) Lw[i * 4 + c] = Lw[j * 4 + c]; Lw[i * 4 + 3] = Math.max(Lw[i * 4 + 3], fd[i * 4 + 3]); }
 }
 /* 8) Krümel weg */
 { const aa = new Uint8Array(N); for (let i = 0; i < N; i++) aa[i] = Lw[i * 4 + 3] > 20 ? 1 : 0; const lc = autoLabel(aa, W, H), m2 = autoMax(lc.sizes); for (let i = 0; i < N; i++) if (lc.L[i] && lc.sizes[lc.L[i]] < Math.max(40, m2 * .01)) Lw[i * 4 + 3] = 0; }
 const toCv = (F, ch) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H);
  for (let i = 0; i < N; i++) { im.data[i * 4] = F[i * ch]; im.data[i * 4 + 1] = F[i * ch + 1]; im.data[i * 4 + 2] = F[i * ch + 2]; im.data[i * 4 + 3] = ch === 4 ? F[i * 4 + 3] : 255; } x.putImageData(im, 0, 0); return c; };
 return {ebene: toCv(Lw, 4), gen: toCv(Aw, 3), info: `Ausgerichtet (${Math.round(al2.c * 100)} %)`};
}
