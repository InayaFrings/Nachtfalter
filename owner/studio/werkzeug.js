/* Noctibat Fashion-Studio: Nacharbeiten mit Finger oder Apple Pencil.
   Radierer nimmt Teile der Ebene weg, Zurückholen malt das KI-Bild wieder hinein (nur im Passform-Bereich),
   „Rand“ macht das Teil ringsum schmaler und weicher. Formen schiebt den Stoff mit dem Finger (z. B. an den Körper heran),
   „Kante“ radiert nur, was über die Linie der Figur hinausragt, „Füllen“ deckt Stellen am Körper mit dem Stoff daneben zu,
   „An den Körper“ schneidet alles ab, was über die Figur hinausragt. Die Grundfigur wird dabei nie angefasst: bearbeitet wird nur die Ebene.
   Zwei Finger zoomen und verschieben die Ansicht, mit „Bewegen“ geht das auch mit einem Finger. */
const WZ = {tool: 'hand', size: 14, undo: [], ptr: new Map(), pinch: null, stroke: false, last: null};

/* Ansicht: eigene Vergrößerung statt automatisch auf den Bereich */
function viewMatrix() { return new DOMMatrix(getComputedStyle(cv).transform); }
function toFig(ev) { const r = $('stage').getBoundingClientRect(), p = viewMatrix().inverse().transformPoint(new DOMPoint(ev.clientX - r.left, ev.clientY - r.top)); return [p.x, p.y]; }
function setView(k, ox, oy) { ST.view = {k: Math.max(0.2, Math.min(12, k)), ox, oy}; cv.style.transform = `translate(${ST.view.ox}px,${ST.view.oy}px) scale(${ST.view.k})`; }

/* Quelle fürs Zurückholen: KI-Bild, beschnitten auf den Bereich */
function quelle() {
 const V = ST.vor; if (!V || !V.genImg) return null; if (V.quelle) return V.quelle;
 const z = zoneFor(ST.g, ST.k, ST.sub), c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d');
 x.drawImage(V.genImg, 0, 0, FIG.W, FIG.H); const d = x.getImageData(0, 0, FIG.W, FIG.H); for (let i = 0; i < z.zone.length; i++) if (!z.zone[i]) d.data[i * 4 + 3] = 0; x.putImageData(d, 0, 0);
 return V.quelle = c;
}
function snapshot() { const e = ST.vor.ebene; WZ.undo.push(e.getContext('2d').getImageData(0, 0, FIG.W, FIG.H)); if (WZ.undo.length > 20) WZ.undo.shift(); }
const WZ_EDIT = ['radier', 'zurueck', 'formen', 'kante', 'fuellen'];
/* Bereich und Figur für den laufenden Strich (einmal je Strich berechnet) */
function wzCtx() { if (!WZ.ctx) WZ.ctx = {z: zoneFor(ST.g, ST.k, ST.sub), fig: ST.figData[ST.g].data}; return WZ.ctx; }
/* Pixel-Werkzeuge auf einem Ausschnitt um (cx, cy) */
function pxDab(cx, cy, r, ddx, ddy) {
 const e = ST.vor.ebene.getContext('2d'), W = FIG.W, H = FIG.H, pad = Math.ceil(r + Math.abs(ddx) + Math.abs(ddy) + 26);
 const x0 = Math.max(0, Math.floor(cx - pad)), y0 = Math.max(0, Math.floor(cy - pad)), x1 = Math.min(W, Math.ceil(cx + pad)), y1 = Math.min(H, Math.ceil(cy + pad)), bw = x1 - x0, bh = y1 - y0;
 if (bw <= 0 || bh <= 0) return; const img = e.getImageData(x0, y0, bw, bh), d = img.data, s = new Uint8ClampedArray(d), {z, fig} = wzCtx();
 const at = (x, y) => (y * bw + x) * 4;
 for (let y = Math.max(y0, Math.floor(cy - r)); y < Math.min(y1, Math.ceil(cy + r)); y++) for (let x = Math.max(x0, Math.floor(cx - r)); x < Math.min(x1, Math.ceil(cx + r)); x++) {
  const dist = Math.hypot(x - cx, y - cy); if (dist > r) continue; const gi = y * W + x, li = at(x - x0, y - y0), fa = fig[gi * 4 + 3];
  if (WZ.tool === 'formen') {
   const t = 1 - dist / r, w = t * t * (3 - 2 * t), sx = x - ddx * w - x0, sy = y - ddy * w - y0;   /* weich: in der Mitte voll, außen gar nicht */
   const ix = Math.floor(sx), iy = Math.floor(sy), fx = sx - ix, fy = sy - iy; let R = 0, G = 0, B = 0, A = 0;
   for (const [ox, oy, k] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
    const qx = Math.min(bw - 1, Math.max(0, ix + ox)), qy = Math.min(bh - 1, Math.max(0, iy + oy)), q = at(qx, qy), a = s[q + 3] * k; R += s[q] * a; G += s[q + 1] * a; B += s[q + 2] * a; A += a; }
   if (A > 0.5) { d[li] = R / A; d[li + 1] = G / A; d[li + 2] = B / A; } d[li + 3] = A;
  } else if (WZ.tool === 'kante') { if (fa < 250) d[li + 3] = Math.min(s[li + 3], fa < 40 ? 0 : fa); }
  else if (WZ.tool === 'fuellen') {
   if (s[li + 3] > 200 || fa < 128 || !z.zone[gi]) continue;
   /* nächster Stoffpunkt, von dort gespiegelt weiter nach innen (Muster bleibt) */
   let best = -1, bd = 1e9, bx = 0, by = 0;
   for (let dy = -24; dy <= 24; dy += 2) for (let dx = -24; dx <= 24; dx += 2) { const qx = x - x0 + dx, qy = y - y0 + dy; if (qx < 0 || qy < 0 || qx >= bw || qy >= bh) continue; if (s[at(qx, qy) + 3] > 220) { const dd = dx * dx + dy * dy; if (dd < bd) { bd = dd; best = 1; bx = qx; by = qy; } } }
   if (best < 0) continue; const mx = bx + (bx - (x - x0)), my = by + (by - (y - y0)), q = mx >= 0 && my >= 0 && mx < bw && my < bh && s[at(mx, my) + 3] > 220 ? at(mx, my) : at(bx, by);
   d[li] = s[q]; d[li + 1] = s[q + 1]; d[li + 2] = s[q + 2]; d[li + 3] = 255;
  }
  if (!z.zone[gi] || (z.schutz && z.schutz[gi])) d[li + 3] = 0;   /* nie außerhalb des Passform-Bereichs */
 }
 e.putImageData(img, x0, y0);
}
/* Ganzes Teil an den Körper: alles, was über die Linie der Figur hinausragt, fällt weg (weiche Kante wie die Figur) */
function anKoerper() {
 const V = ST.vor; if (!V) return; adjFest(); snapshot(); const x = V.ebene.getContext('2d'), img = x.getImageData(0, 0, FIG.W, FIG.H), d = img.data, f = ST.figData[ST.g].data;
 for (let i = 0; i < FIG.W * FIG.H; i++) { const fa = f[i * 4 + 3]; if (fa < 250) d[i * 4 + 3] = Math.min(d[i * 4 + 3], fa < 40 ? 0 : fa); }
 x.putImageData(img, 0, 0); nachBearbeiten(); paintTools();
}
function dab(x0, y0, x1, y1) {
 if (['formen', 'kante', 'fuellen'].includes(WZ.tool)) {
  const r = WZ.tool === 'formen' ? WZ.size : WZ.size / 2, L = Math.hypot(x1 - x0, y1 - y0), steps = Math.max(1, Math.ceil(L / Math.max(1, r * (WZ.tool === 'formen' ? 0.15 : 0.35))));
  for (let s = 1; s <= steps || (steps === 1 && s === 1); s++) { const ax = x0 + (x1 - x0) * (s - 1) / steps, ay = y0 + (y1 - y0) * (s - 1) / steps, bx = x0 + (x1 - x0) * s / steps, by = y0 + (y1 - y0) * s / steps;
   if (WZ.tool === 'formen') { if (L > 0) pxDab(ax, ay, r, bx - ax, by - ay); } else pxDab(bx, by, r, 0, 0); }
  return;
 }
 const e = ST.vor.ebene.getContext('2d'), r = WZ.size / 2, steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (r * 0.35)));
 for (let s = 0; s <= steps; s++) {
  const x = x0 + (x1 - x0) * s / steps, y = y0 + (y1 - y0) * s / steps;
  e.save(); e.beginPath(); e.arc(x, y, r, 0, Math.PI * 2); e.clip();
  if (WZ.tool === 'radier') { e.globalCompositeOperation = 'destination-out'; e.fillStyle = '#000'; e.fillRect(x - r, y - r, 2 * r, 2 * r); }
  else if (WZ.tool === 'zurueck') { const q = quelle(); if (q) { e.clearRect(x - r, y - r, 2 * r, 2 * r); e.drawImage(q, x - r, y - r, 2 * r, 2 * r, x - r, y - r, 2 * r, 2 * r); } }
  e.restore();
 }
}
function nachBearbeiten() {
 const z = zoneFor(ST.g, ST.k, ST.sub); ST.vor.basis = null; ST.vor.rand = 0;
 ST.vor.checks = pruefe(ST.fig[ST.g], ST.vor.ebene, z, ST.k); ST.show = ST.vor.ebene; draw(); paintPanel();
}

/* Anpassen: Farbe (Farbton, Sättigung, Helligkeit, Umfärben auf eine Farbe), Lage (verschieben, Größe) und Rand.
   Alles wird vom Stand vor dem Anpassen (basis) neu berechnet, also beliebig oft änderbar; ein Pinselstrich übernimmt den Stand fest.
   Am Ende wird immer auf den Passform-Bereich beschnitten. */
const ADJ0 = {h: 0, s: 100, b: 100, tint: '', dx: 0, dy: 0, sc: 100, rand: 0};
function rgb2hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
 if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h, s, l]; }
function hsl2rgb(h, s, l) { if (!s) return [l * 255, l * 255, l * 255]; const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255]; }
function adjAktiv(a) { return a && Object.keys(ADJ0).some(k => a[k] !== ADJ0[k]); }
function adjAnwenden() {
 const V = ST.vor; if (!V) return; const A = V.adj = {...ADJ0, ...(V.adj || {})}, x = V.ebene.getContext('2d');
 if (!V.basis) { snapshot(); V.basis = x.getImageData(0, 0, FIG.W, FIG.H); }
 const z = zoneFor(ST.g, ST.k, ST.sub), N = FIG.W * FIG.H;
 /* Lage: Basis verschoben und skaliert um die Mitte des Bereichs */
 const bc = document.createElement('canvas'); bc.width = FIG.W; bc.height = FIG.H; bc.getContext('2d').putImageData(V.basis, 0, 0);
 const tc = document.createElement('canvas'); tc.width = FIG.W; tc.height = FIG.H; const t = tc.getContext('2d'), bx = z.box || {x0: 0, y0: 0, x1: FIG.W, y1: FIG.H}, mx = (bx.x0 + bx.x1) / 2, my = (bx.y0 + bx.y1) / 2, k = A.sc / 100;
 t.translate(mx + A.dx, my + A.dy); t.scale(k, k); t.translate(-mx, -my); t.drawImage(bc, 0, 0);
 const img = t.getImageData(0, 0, FIG.W, FIG.H), d = img.data;
 /* Farbe */
 const tint = A.tint ? [parseInt(A.tint.slice(1, 3), 16), parseInt(A.tint.slice(3, 5), 16), parseInt(A.tint.slice(5, 7), 16)] : null, th = tint ? rgb2hsl(...tint) : null;
 if (tint || A.h || A.s !== 100 || A.b !== 100) for (let i = 0; i < N; i++) { if (!d[i * 4 + 3]) continue;
  let [h, s2, l] = rgb2hsl(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
  if (th) { h = th[0]; s2 = th[1] * Math.min(1, 0.35 + s2); l = Math.min(1, l * (0.55 + th[2])); }      /* Umfärben: Licht und Schatten bleiben, Farbe neu */
  h = (h + A.h / 360 + 1) % 1; s2 = Math.min(1, s2 * A.s / 100); l = Math.min(1, l * A.b / 100);
  const [r, g, b] = hsl2rgb(h, s2, l); d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; }
 /* Rand und Bereich */
 const m = mNew(); for (let i = 0; i < N; i++) m[i] = d[i * 4 + 3] > 127 ? 1 : 0;
 const er = A.rand ? mErode(m, A.rand) : m, er2 = A.rand ? mErode(m, A.rand + 1) : m;
 for (let i = 0; i < N; i++) { if (!z.zone[i]) { d[i * 4 + 3] = 0; continue; } if (A.rand) d[i * 4 + 3] = er2[i] ? d[i * 4 + 3] : er[i] ? Math.min(d[i * 4 + 3], 120) : 0; }
 x.putImageData(img, 0, 0);
 V.checks = pruefe(ST.fig[ST.g], V.ebene, z, ST.k); ST.show = V.ebene; draw();
}
/* Pinselstrich nach dem Anpassen: aktuellen Stand fest übernehmen */
function adjFest() { const V = ST.vor; if (V && V.basis) { V.basis = null; V.adj = {...ADJ0}; } }
function randSetzen(n) { const V = ST.vor; if (!V) return; V.adj = {...ADJ0, ...(V.adj || {}), rand: n}; adjAnwenden(); }

/* ---------- Zeiger ---------- */
const stage = $('stage');
stage.addEventListener('pointerdown', ev => {
 if (ev.target.closest('.tools,.stagebar,.raum')) return;          /* Knöpfe im Bild nicht als Malstrich werten */
 WZ.ptr.set(ev.pointerId, {x: ev.clientX, y: ev.clientY}); stage.setPointerCapture(ev.pointerId);
 if (WZ.ptr.size === 2) {                                         /* zwei Finger: zoomen und verschieben */
  if (WZ.stroke && WZ.undo.length) { ST.vor.ebene.getContext('2d').putImageData(WZ.undo.pop(), 0, 0); WZ.stroke = false; draw(); }
  const [a, b] = [...WZ.ptr.values()], m = viewMatrix(); WZ.pinch = {d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, k: m.a, ox: m.e, oy: m.f}; return;
 }
 if (WZ.ptr.size > 1) return;
 const edit = ST.vor && !ST.roh && WZ_EDIT.includes(WZ.tool);
 if (edit) { adjFest(); snapshot(); WZ.stroke = true; WZ.ctx = null; const p = toFig(ev); WZ.last = p; if (WZ.tool !== 'formen') dab(p[0], p[1], p[0], p[1]); draw(); }
 else { const m = viewMatrix(); WZ.pan = {x: ev.clientX, y: ev.clientY, ox: m.e, oy: m.f, k: m.a}; }
});
stage.addEventListener('pointermove', ev => {
 if (!WZ.ptr.has(ev.pointerId)) return; WZ.ptr.set(ev.pointerId, {x: ev.clientX, y: ev.clientY});
 if (WZ.pinch && WZ.ptr.size === 2) {
  const [a, b] = [...WZ.ptr.values()], P = WZ.pinch, r = stage.getBoundingClientRect(), d = Math.hypot(a.x - b.x, a.y - b.y), k = P.k * d / P.d;
  const cx0 = P.cx - r.left, cy0 = P.cy - r.top, cx1 = (a.x + b.x) / 2 - r.left, cy1 = (a.y + b.y) / 2 - r.top;
  setView(k, cx1 - (cx0 - P.ox) * (k / P.k), cy1 - (cy0 - P.oy) * (k / P.k)); return;
 }
 if (WZ.stroke) { const p = toFig(ev); dab(WZ.last[0], WZ.last[1], p[0], p[1]); WZ.last = p; draw(); return; }
 if (WZ.pan && WZ.tool === 'hand') { setView(WZ.pan.k, WZ.pan.ox + ev.clientX - WZ.pan.x, WZ.pan.oy + ev.clientY - WZ.pan.y); }
});
const ende = ev => {
 WZ.ptr.delete(ev.pointerId); if (WZ.ptr.size < 2) WZ.pinch = null; if (WZ.ptr.size) return;
 WZ.pan = null; if (WZ.stroke) { WZ.stroke = false; nachBearbeiten(); }
};
stage.addEventListener('pointerup', ende); stage.addEventListener('pointercancel', ende);
stage.addEventListener('wheel', ev => { ev.preventDefault(); const m = viewMatrix(), r = stage.getBoundingClientRect(), k = m.a * Math.exp(-ev.deltaY * 0.002), px = ev.clientX - r.left, py = ev.clientY - r.top; setView(k, px - (px - m.e) * k / m.a, py - (py - m.f) * k / m.a); }, {passive: false});

/* Werkzeugleiste im Bild (nur bei einem neuen Entwurf mit KI-Bild) */
function paintTools() {
 const el = $('tools'), on = !!(ST.vor && !ST.roh && !ST.vor.raum);
 el.hidden = !on; if (!on) return;
 const kleid = ['oberteil', 'kleid', 'jacke', 'unterteil', 'schuhe'].includes(ST.k);
 const T = [['hand', 'Bewegen', 'Ansicht verschieben'], ['radier', 'Radierer', 'Teil wegradieren'], ['zurueck', 'Zurückholen', 'KI-Bild wieder hineinmalen'], ['formen', 'Formen', 'Stoff mit dem Finger schieben, z. B. an den Körper heran'],
  ['kante', 'Kante', 'radiert nur, was über die Linie der Figur hinausragt'], ['fuellen', 'Füllen', 'deckt freie Stellen am Körper mit dem Stoff daneben zu']];
 el.innerHTML = `${T.map(([k, n, t]) => `<button class="pill${WZ.tool === k ? ' on' : ''}" data-tool="${k}" title="${t}">${n}</button>`).join('')}
  <label class="pill sz">Größe <input type="range" min="4" max="60" value="${WZ.size}" id="wz-size"></label>
  <button class="pill" data-tool-undo="1"${WZ.undo.length ? '' : ' disabled'} aria-label="Rückgängig">↶</button>
  ${kleid ? '<button class="pill" data-tool-body="1" title="Schneidet alles ab, was über die Figur hinausragt">An den Körper</button>' : ''}`;
}
document.addEventListener('click', ev => {
 const t = ev.target.closest('[data-tool],[data-tool-undo],[data-tool-body]'); if (!t) return;
 if (t.dataset.toolBody) return anKoerper();
 if (t.dataset.tool) { WZ.tool = t.dataset.tool; return paintTools(); }
 if (WZ.undo.length) { ST.vor.ebene.getContext('2d').putImageData(WZ.undo.pop(), 0, 0); nachBearbeiten(); }
});
let adjT = null;
document.addEventListener('input', ev => {
 const t = ev.target; if (t.id === 'wz-size') return WZ.size = +t.value;
 if (!t.dataset.adj || !ST.vor) return;
 const k = t.dataset.adj, v = t.type === 'color' ? t.value : +t.value; ST.vor.adj = {...ADJ0, ...(ST.vor.adj || {}), [k]: v};
 const lab = document.querySelector(`[data-adjv="${k}"]`); if (lab) lab.textContent = t.type === 'color' ? '' : v + (k === 'h' ? '°' : k === 'rand' || k === 'dx' || k === 'dy' ? ' px' : ' %');
 clearTimeout(adjT); adjT = setTimeout(adjAnwenden, 60);
});
document.addEventListener('click', ev => {
 const t = ev.target.closest('[data-adj-reset],[data-tint-aus]'); if (!t || !ST.vor) return;
 if (t.dataset.adjReset) { ST.vor.adj = {...ADJ0}; adjAnwenden(); paintPanel(); }
 if (t.dataset.tintAus) { ST.vor.adj = {...ADJ0, ...(ST.vor.adj || {}), tint: ''}; adjAnwenden(); paintPanel(); }
});
