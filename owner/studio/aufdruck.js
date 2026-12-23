/* Aufdruck als eigene Ebene (23.12.2026, Inaya: „Aufdrucke immer auf einer eigenen Ebene, damit sie sich nicht mit einfärben; schwarzes Shirt mit weißem Aufdruck →
   im Shop weiß, dann wird der Aufdruck schwarz“). Nach jedem KI-Entwurf von Kleidung malt die KI den Aufdruck magenta an (druckPrompt), das Studio nimmt genau diese Stellen
   aus dem Teil heraus (Aufsatz-Ebene) und füllt darunter den Stoff von außen nach innen auf. „Aufsatz passt sich an“ (mk) wird dabei gesetzt.
   Knopf „Aufdruck als eigene Ebene abtrennen“ im Bearbeiten-Kasten macht dasselbe für ein offenes Teil. Ohne Aufdruck passiert nichts. */
const DRUCK_KATS = ['oberteil', 'kleid', 'jacke', 'unterteil', 'kopf', 'schuhe', 'tasche', 'acc'];
const druckPrompt = () => `${typeof STIL === 'string' ? STIL + ' ' : ''}Keep the image exactly the same: same person, pose, framing and clothing. Recolor ONLY the printed graphics on the clothing (logos, lettering, text, pictures, skulls, motifs, patches, embroidered images) in pure flat magenta #FF00FF. Do not recolor the plain fabric, its texture, stripes, seams, folds, lace, buttons, zippers or the person. If the clothing has no print, return the image unchanged.`;
const druckOk = () => { const V = ST.vor; return !!(V && V.ebene && !V.raum && DRUCK_KATS.includes(ST.k) && !(typeof katOf === 'function' && (katOf(ST.k).frei || katOf(ST.k).raum)) && (V.genImg || V.kiCv)); };
const druckMag = (d, i) => d[i] > 170 && d[i + 2] > 140 && d[i + 1] < 120 && d[i] - d[i + 1] > 90 && d[i + 2] - d[i + 1] > 60;
/* T = Teil, G = KI-Bild (gleiche Lage), D = KI-Bild mit magenta Aufdruck; alles FIG.W × FIG.H */
function druckTrennen(T, G, D) {
 const W = FIG.W, H = FIG.H, N = W * H, t = T.data, g = G.data, d = D.data, M = new Uint8Array(N); let n = 0, na = 0;
 /* die KI gibt ihr Bild oft ein paar Pixel verschoben zurück: Markierung über die übrigen (nicht magenta) Stellen am KI-Bild ausrichten */
 let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let i = 0; i < N; i++) if (druckMag(d, i * 4) && !druckMag(g, i * 4)) { const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
 if (x1 < 0) return null; const Lm = (a, k) => a[k] * .3 + a[k + 1] * .59 + a[k + 2] * .11; let best = [0, 0], bs = Infinity; const bx0 = Math.max(14, x0 - 40), bx1 = Math.min(W - 15, x1 + 40), by0 = Math.max(14, y0 - 40), by1 = Math.min(H - 15, y1 + 40);
 for (let sy = -12; sy <= 12; sy++) for (let sx = -12; sx <= 12; sx++) { let sc = 0, c = 0; for (let y = by0; y <= by1; y += 2) for (let x = bx0; x <= bx1; x += 2) { const k = (y * W + x) * 4; if (druckMag(d, k)) continue; sc += Math.abs(Lm(d, k) - Lm(g, ((y + sy) * W + x + sx) * 4)); c++; } if (c && sc / c < bs) { bs = sc / c; best = [sx, sy]; } }
 for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = x + best[0], Y = y + best[1]; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const i = Y * W + X, k = i * 4; if (t[k + 3] > 40 && druckMag(d, (y * W + x) * 4) && !druckMag(g, k)) { M[i] = 1; } }
 { /* Markierung wächst in angrenzende Stellen, die klar anders aussehen als der Stoff drumherum (die KI malt Motive oft nicht ganz an), höchstens 16 px */
  const ring = []; for (let y = Math.max(0, y0 - 30); y <= Math.min(H - 1, y1 + 30); y += 2) for (let x = Math.max(0, x0 - 30); x <= Math.min(W - 1, x1 + 30); x += 2) { const i = y * W + x; if (!M[i] && t[i * 4 + 3] > 200) ring.push(i); }
  const med = c => { const v = ring.map(i => t[i * 4 + c]).sort((p, q) => p - q); return v.length ? v[v.length >> 1] : 0; }, F = [med(0), med(1), med(2)], far = k => Math.hypot(t[k] - F[0], t[k + 1] - F[1], t[k + 2] - F[2]) > 48;
  let fr = []; for (let i = 0; i < N; i++) if (M[i]) fr.push(i);
  for (let st = 0; st < 16 && fr.length; st++) { const nx = []; for (const i of fr) { const x = i % W; for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && !M[j] && t[j * 4 + 3] > 40 && far(j * 4)) { M[j] = 1; nx.push(j); } } fr = nx; } }
 for (let i = 0; i < N; i++) { if (t[i * 4 + 3] > 40) na++; if (M[i]) n++; }
 if (n < 120 || n > na * .85) return null;                                   /* kein Aufdruck bzw. ganzes Teil angemalt */
 const R = new Uint8Array(N); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (M[y * W + x]) for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H && dx * dx + dy * dy <= 25 && t[(Y * W + X) * 4 + 3] > 0) R[Y * W + X] = 1; }
 /* Stoff unter dem Aufdruck: von außen nach innen mitteln (Ring für Ring) */
 const B = new Float32Array(N * 3), known = new Uint8Array(N); for (let i = 0; i < N; i++) if (!R[i] && t[i * 4 + 3] > 120) { known[i] = 1; B[i * 3] = t[i * 4]; B[i * 3 + 1] = t[i * 4 + 1]; B[i * 3 + 2] = t[i * 4 + 2]; }
 let todo = []; for (let i = 0; i < N; i++) if (R[i]) todo.push(i);
 for (let pass = 0; pass < 400 && todo.length; pass++) { const nxt = [], set = [];
  for (const i of todo) { const x = i % W; let s0 = 0, s1 = 0, s2 = 0, c = 0; for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W, x > 0 ? i - W - 1 : -1, x < W - 1 ? i - W + 1 : -1, x > 0 ? i + W - 1 : -1, x < W - 1 ? i + W + 1 : -1]) if (j >= 0 && j < N && known[j]) { s0 += B[j * 3]; s1 += B[j * 3 + 1]; s2 += B[j * 3 + 2]; c++; }
   if (c) set.push(i, s0 / c, s1 / c, s2 / c); else nxt.push(i); }
  for (let q = 0; q < set.length; q += 4) { const i = set[q]; B[i * 3] = set[q + 1]; B[i * 3 + 1] = set[q + 2]; B[i * 3 + 2] = set[q + 3]; known[i] = 1; }
  if (!set.length) break; todo = nxt; }
 const auf = new ImageData(W, H), teil = new ImageData(new Uint8ClampedArray(t), W, H), a = auf.data, o = teil.data; let m = 0;
 for (let i = 0; i < N; i++) { if (!R[i] || !known[i]) continue; const k = i * 4; if (M[i]) for (let c = 0; c < 3; c++) o[k + c] = Math.round(B[i * 3 + c]); const dr = t[k] - B[i * 3], dg = t[k + 1] - B[i * 3 + 1], db = t[k + 2] - B[i * 3 + 2], dist = Math.sqrt(dr * dr + dg * dg + db * db);
  let w = Math.min(1, Math.max(0, (dist - 22) / 38)); if (M[i]) w = Math.max(w, Math.min(1, Math.max(0, (dist - 10) / 30))); if (w <= 0) continue;
  a[k] = t[k]; a[k + 1] = t[k + 1]; a[k + 2] = t[k + 2]; a[k + 3] = Math.round(w * t[k + 3]); m++;
  const wt = M[i] ? 1 : w; for (let c = 0; c < 3; c++) o[k + c] = Math.round(t[k + c] * (1 - wt) + B[i * 3 + c] * wt); }   /* in der markierten Fläche ganz Stoff, auch unter Augen/Linien des Motivs */
 return m < 80 ? null : {auf, teil, n: m};
}
async function druckAbtrennen(still) {
 if (!druckOk()) { if (!still) toast('Dafür braucht es ein offenes Teil mit KI-Bild.'); return false; }
 if (typeof layNormal === 'function') layNormal();
 const V = ST.vor, gen = (typeof kiBild === 'function' && kiBild()) || V.genImg, busy0 = ST.busy; ST.busy = 'Aufdruck wird erkannt …'; draw(); paintPanel();
 try {
  const p = {...(ST.cur || {}), g: ST.g, k: ST.k, sub: ST.sub}, d = await kiAuftrag(druckPrompt(), [urlOf(gen)], t => { ST.busy = t; }, p, 'Aufdruck wird erkannt …', 'klein9'), Dimg = await loadImg(d);
  const cv = (img) => { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d'); x.drawImage(img, 0, 0, FIG.W, FIG.H); return x.getImageData(0, 0, FIG.W, FIG.H); };
  const te = teilEb(V), T = te.getContext('2d').getImageData(0, 0, FIG.W, FIG.H), r = druckTrennen(T, cv(gen), cv(Dimg));
  if (!r) { if (!still) toast('Kein Aufdruck gefunden.'); return false; }
  if (typeof verlaufWechsel === 'function') verlaufWechsel(V);                 /* ein Schritt zurück stellt alles wieder her */
  te.getContext('2d').putImageData(r.teil, 0, 0);
  const ac = aufCv(), ax = ac.getContext('2d'), tmp = document.createElement('canvas'); tmp.width = FIG.W; tmp.height = FIG.H; tmp.getContext('2d').putImageData(r.auf, 0, 0); ax.drawImage(tmp, 0, 0);
  if (typeof LAYV === 'object') LAYV.auf = true; if (ST.cur) ST.cur.mk = 1; V.haarBasis = null; V.farbReg = null;
  if (typeof sicherungBald === 'function') sicherungBald(); toast('Aufdruck liegt jetzt auf der Ebene „Aufsatz“ und färbt sich nicht mit.'); return true;
 } catch (e) { console.warn('aufdruck', e); if (!still) toast('Aufdruck abtrennen hat nicht geklappt: ' + (e.message || e)); return false; }
 finally { ST.busy = busy0 || null; draw(); paintPanel(); }
}
/* nach jedem KI-Entwurf von Kleidung automatisch (nicht beim Ausbessern, Übertragen, Nachzeichnen, nicht mit dem Mac) */
{ const gen0 = generate; generate = async function (opt = {}) { const vor = ST.vor, r = await gen0.apply(this, arguments);
   if (!opt.ausbessern && !opt.uebertrag && !opt.nachzeichnen && ST.vor && ST.vor !== vor && KI.provider !== 'mac' && druckOk() && !(typeof cvLeer === 'function' && ST.vor.auf && !cvLeer(ST.vor.auf))) await druckAbtrennen(true);
   return r; }; }
/* Knopf im Bearbeiten-Kasten */
{ const pp0 = paintPanel; paintPanel = async function () { const r = await pp0.apply(this, arguments); try { const adj = document.querySelector('#panel details.adj, details.adj');
   if (adj && druckOk() && !ST.busy && !document.querySelector('[data-druck]')) adj.insertAdjacentHTML('beforebegin', '<button class="pill" data-druck="1" title="Die KI erkennt den Aufdruck, er kommt auf die Ebene Aufsatz und färbt sich im Shop nicht mit">Aufdruck als eigene Ebene abtrennen</button>'); } catch {} return r; }; }
document.addEventListener('click', e => { if (e.target.closest?.('[data-druck]')) { e.preventDefault(); druckAbtrennen(false); } });
