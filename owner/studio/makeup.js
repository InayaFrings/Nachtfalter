/* Make-up-Studio (seit 05.12.2026, Inaya: „Make-up wie im Make-up-Editor von Face Card: Pinsel, Blenden, Spiegeln, Paletten, fertige Formen, Wimpern, Ebenen“).
   Eigener Bereich neben dem Fashion-Studio (Umschalter oben „Fashion | Make-up“). Eigene Umsetzung für Noctibat, nichts aus dem Spiel übernommen.
   Arbeitsfläche: das Gesicht der Grundfigur in hoher Auflösung (MU.S = 3 Pixel je Figur-Pixel, Ausschnitt MU_GEO[g].box). Jede Ebene ist entweder
   - Malebene (type 'paint'): eigenes Canvas, gemalt mit Pinseln, Radierer, Verwischen,
   - Element (type 'el'): fertige Form (Lidschatten-Form, Eyeliner, Wimpern, Brauen, Lippen, Rouge, Deko …) mit Farbe, Größe, Lage, Drehung, Spiegeln;
     wird aus den Parametern gezeichnet und bleibt immer bearbeitbar.
   Ebenen haben Deckkraft, Mischart, ein/aus, Reihenfolge. Gemalt wird nur auf der Figur (Deckkraft der Grundfigur), Schablonen (Lippen, ohne Augen,
   Augenpartie) begrenzen Pinsel zusätzlich. Spiegeln: jeder Abdruck auch an der Gesichtsachse (MU.ax, einstellbar), je Ebene abschaltbar.
   Speichern: Studio-Entwurf (k 'gesicht', sub 'makeup', Feld mu) mit allen Ebenen; zusätzlich eine Version = alle Ebenen als eine durchsichtige
   Ebene in Avatar-Größe (768 × 1664), damit „Im Shop veröffentlichen“ im Fashion-Studio wie gewohnt geht. Mischarten werden dafür über
   „Farbe zu Alpha“ gegen die Figur umgerechnet (muOverlay). Paletten, Looks und eigene Grafiken unter studio/data/mu/<schlüssel> (lokal kv 'mu:…'). */

/* ---------- Gesicht der Figuren v5 (05.12.2026 an den Bildern abgelesen; Augen aus HA_EYE in hautaugen.js) ---------- */
const MU_GEO = {
 frau: {box: [220, 128, 310, 350], lips: [[362,345],[366,341],[372,337.5],[377,337],[380,338.5],[383,337],[389,337.5],[395,341],[399,345],[394,348],[387,350.5],[380,351.5],[373,350.5],[367,348]],
  brows: [[[285,239],[299,232],[356,250]], [[475,240],[456,231],[401,250]]], nose: [380, 323]},
 mann: {box: [220, 106, 310, 350], lips: [[359,326],[364,322],[371,318.5],[376,317.5],[380,319],[384,317.5],[390,318.5],[396,322],[397,326],[391,328.5],[385,330],[380,330.5],[374,330],[367,328.5]],
  brows: [[[285,220],[300,212],[354,229]], [[469,222],[449,212],[397,229]]], nose: [380, 302]}};
const MU = {open: false, g: 'frau', S: 3, p: null, layers: [], act: null, tool: 'brush', brush: 'soft', view: {k: 1, x: 0, y: 0}, ptr: new Map(), sym: true, axOff: 0,
 cat: 'augen', prod: 'lidschatten', pal: 'nude', color: '#5b3f8c', undo: [], redo: [], dirty: false, stab: 0, sel: null, rt: 0, recent: [], tab: 'pinsel', zoomPre: 'gesicht'};
const muQ = s => document.querySelector(s);
const muCv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const muHex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const muRgba = (h, a) => { const [r, g, b] = muHex(h); return `rgba(${r},${g},${b},${a})`; };
const muMix = (a, b, t) => { const A = muHex(a), B = muHex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const muClamp = (v, a, b) => Math.max(a, Math.min(b, v));
const muRnd = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const muBox = () => MU_GEO[MU.g].box;
const muW = () => muBox()[2] * MU.S, muH = () => muBox()[3] * MU.S;

/* Achse der Gesichtsmitte (Median der Zeilen-Achsen im Gesicht) + eigene Verschiebung */
function muAxis() { const A = typeof symAchse === 'function' ? symAchse(MU.g) : null, b = muBox(); let v = BODY[MU.g].gesicht.cx;
 if (A) { const l = []; for (let y = b[1] + 60; y < b[1] + 240; y++) if (A[y]) l.push(A[y]); l.sort((p, q) => p - q); if (l.length) v = l[l.length >> 1]; } return v + MU.axOff; }
/* Augen: oberer und unterer Lidstrich von außen nach innen */
function muEye(side) { const P = HA_EYE[MU.g][side]; let io = 0, ii = 0; P.forEach((p, i) => { if (side ? p[0] > P[io][0] : p[0] < P[io][0]) io = i; if (side ? p[0] < P[ii][0] : p[0] > P[ii][0]) ii = i; });
 const n = P.length, ch = (a, b) => { const r = []; for (let i = a; ; i = (i + 1) % n) { r.push(P[i]); if (i === b) break; } return r; };
 let c1 = ch(io, ii), c2 = ch(ii, io).reverse(); const my = c => c.reduce((s, p) => s + p[1], 0) / c.length; if (my(c1) > my(c2)) [c1, c2] = [c2, c1];
 const cx = P.reduce((s, p) => s + p[0], 0) / n, cy = P.reduce((s, p) => s + p[1], 0) / n;
 return {side, o: P[io], i: P[ii], top: c1, bot: c2, c: [cx, cy], w: Math.abs(P[ii][0] - P[io][0]), out: side ? 1 : -1}; }
/* Punkt auf einem Linienzug bei t (0..1) samt Normale (nach oben bzw. außen) */
function muAt(ch, t) { const L = []; let tot = 0; for (let i = 1; i < ch.length; i++) { const d = Math.hypot(ch[i][0] - ch[i - 1][0], ch[i][1] - ch[i - 1][1]); L.push(d); tot += d; }
 let s = t * tot, i = 0; while (i < L.length - 1 && s > L[i]) { s -= L[i]; i++; } const a = ch[i], b = ch[i + 1] || a, u = L[i] ? s / L[i] : 0;
 const x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty) || 1; return {x, y, tx: tx / tl, ty: ty / tl}; }
const muUp = (q, down) => { let nx = q.ty, ny = -q.tx; if (down ? ny < 0 : ny > 0) { nx = -nx; ny = -ny; } return [nx, ny]; };

/* ---------- Paletten ---------- */
const MU_PAL = {
 nude: ['Nude', ['#f2d6c4', '#e2b49a', '#c98f73', '#a86e55', '#7d4f3d', '#4e3127']], smokey: ['Smokey Eyes', ['#d9d4d2', '#9b9294', '#6b6266', '#433c40', '#25212a', '#0f0d12']],
 gothic: ['Gothic', ['#1a1418', '#3b0f1f', '#5c1630', '#2d1b3d', '#4b2b5e', '#0b0a0c']], pink: ['Pink', ['#ffd6e6', '#f7a8c4', '#ef7aa3', '#e0567f', '#c43c6b', '#8f2350']],
 purple: ['Purple', ['#efe0ff', '#d0b2f5', '#a97be6', '#7b3fa8', '#5a2a82', '#331a4d']], blue: ['Blue', ['#d9ecff', '#9cc8f0', '#5b9bd6', '#2f6bb0', '#1d3f7a', '#0f2246']],
 brown: ['Brown', ['#e8cfb4', '#c9a07a', '#a0714b', '#7b4f30', '#573520', '#3a2214']], red: ['Red', ['#ffd0cc', '#f08a80', '#d9443b', '#a81e24', '#7a1218', '#4d0b10']],
 grunge: ['Grunge', ['#8a8670', '#6b5d4a', '#4f4a3a', '#5c3a2e', '#3a3a3a', '#1f1c19']], pastel: ['Pastell', ['#ffd8e8', '#ffe6c7', '#fff5bf', '#d6f5d6', '#cde7ff', '#e5d6ff']],
 glitter: ['Glitter', ['#ffffff', '#f5e6c8', '#e8c96a', '#c9c9d6', '#e7b6d8', '#b6d8f0']], neon: ['Neon', ['#ff2fa0', '#ff6a00', '#ffe600', '#39ff14', '#00e5ff', '#b026ff']],
 y2k: ['Y2K', ['#ff9ad5', '#c7a8ff', '#9fe7ff', '#d9ffef', '#e0e0e8', '#ffffff']], alternative: ['Alternative', ['#2a1a2e', '#6a1f4f', '#b0306a', '#2f5d50', '#d4d4d4', '#0b0a0c']],
 haut: ['Hauttöne', ['#fbeee4', '#f2d9c6', '#e3bba1', '#cf9f80', '#a8775a', '#6f4a35']], lippen: ['Lippen', ['#9e0f24', '#c41e3a', '#e04a6a', '#f08aa8', '#c47a6a', '#4b1b3e']]};

/* ---------- Pinsel ---------- */
/* s Größe (Figur-px), op Deckkraft, hd Härte, fl Farbintensität (Fluss je Abdruck), bl Weichzeichnung, sp Abstand, ps/po Stiftdruck auf Größe/Deckkraft,
   sh Schablone (aus | lippen | augenAus | augenpartie), ov ovaler Abdruck, tex Struktur */
const MU_BR = {
 soft: {n: 'Soft Brush', s: 22, op: 60, hd: 0, fl: 35, bl: 0, sp: .12, ps: 1, po: 1, sh: 'aus'},
 hard: {n: 'Hard Brush', s: 8, op: 100, hd: 90, fl: 100, bl: 0, sp: .08, ps: 1, po: 0, sh: 'aus'},
 air: {n: 'Airbrush', s: 34, op: 70, hd: 0, fl: 6, bl: 2, sp: .06, ps: 0, po: 1, sh: 'aus', air: 1},
 shadow: {n: 'Eyeshadow Brush', s: 14, op: 75, hd: 20, fl: 30, bl: 1, sp: .1, ps: 1, po: 1, sh: 'augenAus', ov: 1},
 liner: {n: 'Eyeliner Brush', s: 3, op: 100, hd: 95, fl: 100, bl: 0, sp: .06, ps: 1, po: 0, sh: 'aus', taper: 1},
 lip: {n: 'Lip Brush', s: 7, op: 85, hd: 55, fl: 70, bl: 0, sp: .08, ps: 0, po: 1, sh: 'lippen'},
 blush: {n: 'Blush Brush', s: 40, op: 35, hd: 0, fl: 12, bl: 3, sp: .1, ps: 0, po: 1, sh: 'augenAus'},
 detail: {n: 'Detail Brush', s: 2, op: 100, hd: 80, fl: 100, bl: 0, sp: .05, ps: 1, po: 1, sh: 'aus', taper: 1},
 smudge: {n: 'Smudge Brush', s: 16, op: 55, hd: 0, fl: 60, bl: 0, sp: .12, ps: 1, po: 1, sh: 'aus', smudge: 1},
 glitter: {n: 'Glitter Brush', s: 18, op: 100, hd: 60, fl: 70, bl: 0, sp: .5, ps: 0, po: 0, sh: 'aus', glit: 1},
 texture: {n: 'Texture Brush', s: 20, op: 70, hd: 10, fl: 40, bl: 0, sp: .14, ps: 1, po: 1, sh: 'aus', tex: 'puder'},
 lash: {n: 'Wimpern-Pinsel', s: 12, op: 100, hd: 90, fl: 100, bl: 0, sp: 0, ps: 0, po: 0, sh: 'aus', lash: 'natur'},
 freckle: {n: 'Sommersprossen', s: 26, op: 75, hd: 40, fl: 50, bl: 0, sp: .9, ps: 0, po: 0, sh: 'augenAus', streu: 1},
 erase: {n: 'Radierer', s: 16, op: 100, hd: 30, fl: 100, bl: 0, sp: .1, ps: 1, po: 1, sh: 'aus'}};
const MU_TEX = {puder: 'Puder', schwamm: 'Schwamm', kreide: 'Kreide', glanz: 'Satin'};
const MU_LASHB = {natur: 'Natürlich', doll: 'Doll', wispy: 'Wispy', cat: 'Cat Eye', unten: 'Unten'};
const MU_SH = {aus: 'Keine', lippen: 'Nur Lippen', augenAus: 'Augen frei lassen', augenpartie: 'Nur Augenpartie'};
const MU_SET = (() => { try { return JSON.parse(localStorage.getItem('nf-mu-br') || '{}'); } catch (e) { return {}; } })();
const muB = k => ({...MU_BR[k], ...(MU_SET[k] || {})});
const muBSet = (k, f, v) => { MU_SET[k] = {...(MU_SET[k] || {}), [f]: v}; try { localStorage.setItem('nf-mu-br', JSON.stringify(MU_SET)); } catch (e) {} };

/* ---------- Produkte (linke Leiste): Pinsel + Palette + Ebene ---------- */
const MU_CATS = [['basis', 'Basis', '<path d="M9 3h6v4H9z"/><path d="M8 7h8v13a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1z"/>'], ['wangen', 'Wangen', '<circle cx="12" cy="12" r="8.5"/><circle cx="8.5" cy="13.5" r="1.8"/><circle cx="15.5" cy="13.5" r="1.8"/>'],
 ['augen', 'Augen', '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.6"/>'], ['lippen', 'Lippen', '<path d="M3 12c3-4 5-4 6-3 1-1 2-1 3 0 1-1 2-1 3 0 1-1 3-1 6 3-3 4-6 6-9 6s-6-2-9-6z"/><path d="M3 12h18"/>'],
 ['brauen', 'Brauen', '<path d="M3 14c4-5 10-6 18-3"/><path d="M5 13l1-2M9 11l1-2M13 10l.6-2M17 10l.4-2"/>'], ['details', 'Details', '<path d="M12 3l1.8 5.4L19 9l-4.3 3.3L16 18l-4-3.2L8 18l1.3-5.7L5 9l5.2-.6z"/>'],
 ['eigene', 'Eigene', '<path d="M12 4v11M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>'], ['looks', 'Looks', '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>']];
const MU_PROD = {
 basis: [['foundation', 'Foundation', 'blush', 'haut', {s: 44, op: 30, fl: 14, bl: 4, sh: 'augenAus'}], ['concealer', 'Concealer', 'soft', 'haut', {s: 16, op: 45, fl: 25, sh: 'augenAus'}]],
 wangen: [['rouge', 'Rouge', 'blush', 'pink', {}], ['kontur', 'Kontur', 'blush', 'brown', {op: 30}, 'multiply'], ['highlight', 'Highlighter', 'soft', 'glitter', {s: 14, op: 55}, 'screen']],
 augen: [['lidschatten', 'Lidschatten', 'shadow', 'nude', {}], ['eyeliner', 'Eyeliner', 'liner', 'smokey', {}], ['wimpern', 'Wimpern', 'lash', 'smokey', {}]],
 lippen: [['lippenstift', 'Lippenstift', 'lip', 'lippen', {}], ['lipliner', 'Lipliner', 'detail', 'lippen', {s: 1.6, sh: 'aus'}], ['lipgloss', 'Lipgloss', 'soft', 'y2k', {s: 6, op: 40, sh: 'lippen'}, 'screen']],
 brauen: [['brauenstift', 'Brauenstift', 'detail', 'brown', {s: 1.4, op: 85}]],
 details: [['sommersprossen', 'Sommersprossen', 'freckle', 'brown', {}], ['glitzer', 'Glitzer', 'glitter', 'glitter', {}], ['facepaint', 'Facepaint', 'hard', 'alternative', {s: 5}]],
 eigene: [], looks: []};

/* ---------- Elemente (fertige Formen) ---------- */
const MU_EL = {};
const muEl = (type, n, cat, o) => MU_EL[type] = {n, cat, ...o};
/* Lidschatten-Formen: Fläche über dem Lidstrich, h = Höhe außen/Mitte/innen, ext = Verlängerung nach außen */
function muLidPath(ctx, E, hO, hM, hI, ext, extUp) { ctx.beginPath(); const N = 24, pts = [];
 for (let k = 0; k <= N; k++) { const t = k / N, q = muAt(E.top, t), [nx, ny] = muUp(q), h = t < .5 ? hO + (hM - hO) * (t / .5) : hM + (hI - hM) * ((t - .5) / .5); pts.push([q.x + nx * h, q.y + ny * h]); }
 const o = E.o; ctx.moveTo(o[0] + E.out * ext, o[1] - (extUp ?? ext * .55)); pts.forEach(p => ctx.lineTo(p[0], p[1]));
 for (let k = N; k >= 0; k--) { const q = muAt(E.top, k / N); ctx.lineTo(q.x, q.y + .8); } ctx.closePath(); }
function muUnderPath(ctx, E, hO, hM, hI) { ctx.beginPath(); const N = 20;
 for (let k = 0; k <= N; k++) { const q = muAt(E.bot, k / N); k ? ctx.lineTo(q.x, q.y - .5) : ctx.moveTo(q.x, q.y - .5); }
 for (let k = N; k >= 0; k--) { const t = k / N, q = muAt(E.bot, t), [nx, ny] = muUp(q, true), h = t < .5 ? hO + (hM - hO) * (t / .5) : hM + (hI - hM) * ((t - .5) / .5); ctx.lineTo(q.x + nx * h, q.y + ny * h); } ctx.closePath(); }
const muLidGrad = (ctx, E, c1, c2, a) => { const g = ctx.createLinearGradient(E.o[0], 0, E.i[0], 0); g.addColorStop(0, muRgba(c1, a)); g.addColorStop(1, muRgba(c2, a)); return g; };
const muUpGrad = (ctx, E, h, c1, c2, a) => { const g = ctx.createLinearGradient(0, E.c[1] - 8, 0, E.c[1] - 8 - h); g.addColorStop(0, muRgba(c1, a)); g.addColorStop(1, muRgba(c2, a * .15)); return g; };
const SHADOW = {
 smokey: ['Smokey Eyes', (x, E, el, a) => { x.fillStyle = muUpGrad(x, E, 30, el.c1, el.c2, a); muLidPath(x, E, 22, 26, 15, 10); x.fill(); x.fillStyle = muRgba(el.c1, a * .7); muUnderPath(x, E, 9, 7, 3); x.fill(); }, 7],
 cut: ['Cut Crease', (x, E, el, a) => { x.fillStyle = muRgba(el.c1, a); muLidPath(x, E, 24, 27, 15, 9); x.fill(); x.globalCompositeOperation = 'source-over'; x.fillStyle = muRgba(el.c2, Math.min(1, a * 1.1)); muLidPath(x, E, 9, 12, 7, 0, 0); x.fill(); }, 2.5],
 halo: ['Halo Eyes', (x, E, el, a) => { x.fillStyle = muLidGrad(x, E, el.c1, el.c1, a); muLidPath(x, E, 18, 22, 14, 5); x.fill(); const q = muAt(E.top, .52), [nx, ny] = muUp(q), g = x.createRadialGradient(q.x + nx * 8, q.y + ny * 8, 1, q.x + nx * 8, q.y + ny * 8, 13); g.addColorStop(0, muRgba(el.c2, a)); g.addColorStop(1, muRgba(el.c2, 0)); x.fillStyle = g; muLidPath(x, E, 18, 22, 14, 0); x.fill(); }, 4],
 gradient: ['Gradient Eyeshadow', (x, E, el, a) => { x.fillStyle = muLidGrad(x, E, el.c1, el.c2, a); muLidPath(x, E, 20, 22, 16, 6); x.fill(); }, 4],
 outer: ['Outer Corner Shadow', (x, E, el, a) => { const g = x.createRadialGradient(E.o[0], E.o[1] - 3, 2, E.o[0], E.o[1] - 3, E.w * .55); g.addColorStop(0, muRgba(el.c1, a)); g.addColorStop(1, muRgba(el.c1, 0)); x.fillStyle = g; muLidPath(x, E, 24, 14, 0, 10); x.fill(); muUnderPath(x, E, 7, 2, 0); x.fill(); }, 4],
 inner: ['Inner Corner Highlight', (x, E, el, a) => { const g = x.createRadialGradient(E.i[0] - E.out * 2, E.i[1] - 2, 0, E.i[0] - E.out * 2, E.i[1] - 2, 7); g.addColorStop(0, muRgba(el.c2, a)); g.addColorStop(1, muRgba(el.c2, 0)); x.fillStyle = g; x.beginPath(); x.arc(E.i[0] - E.out * 2, E.i[1] - 2, 7, 0, 7); x.fill(); }, 1.5, '#ffffff'],
 under: ['Under-Eye Shadow', (x, E, el, a) => { x.fillStyle = muRgba(el.c1, a); muUnderPath(x, E, 9, 10, 5); x.fill(); }, 4],
 dramatic: ['Dramatic Eyeshadow', (x, E, el, a) => { x.fillStyle = muUpGrad(x, E, 46, el.c1, el.c2, a); muLidPath(x, E, 40, 34, 18, 26, 22); x.fill(); x.fillStyle = muRgba(el.c1, a * .8); muUnderPath(x, E, 10, 6, 2); x.fill(); }, 6],
 gothic: ['Gothic Eyeshadow', (x, E, el, a) => { x.fillStyle = muRgba(el.c1, a); muLidPath(x, E, 30, 30, 20, 16, 4); x.fill(); muUnderPath(x, E, 16, 14, 8); x.fill(); x.beginPath(); const q = muAt(E.bot, .25); x.moveTo(q.x - 3, q.y); x.quadraticCurveTo(q.x, q.y + 26, q.x + 1, q.y + 30); x.quadraticCurveTo(q.x + 3, q.y + 22, q.x + 4, q.y); x.fill(); }, 3],
 wings: ['Extended Eyeshadow Wings', (x, E, el, a) => { x.fillStyle = muLidGrad(x, E, el.c1, el.c2, a); muLidPath(x, E, 20, 18, 10, 40, 26); x.fill(); }, 3]};
for (const [k, [n, f, soft, c2]] of Object.entries(SHADOW)) muEl('sh_' + k, n, 'lidschatten', {anchor: 'eye', f, soft, c2});
/* Eyeliner: Linie auf dem oberen (bzw. unteren) Lidstrich, dicker nach außen, mit Flügel */
function muLiner(x, E, thO, thI, wing, ang, wTh, low) { const ch = low ? E.bot : E.top, N = 26, up = [], dn = [];
 for (let k = 0; k <= N; k++) { const t = k / N, q = muAt(ch, t), [nx, ny] = muUp(q, low), th = thO + (thI - thO) * Math.pow(t, .8); up.push([q.x + nx * th, q.y + ny * th]); dn.push([q.x - nx * .6, q.y - ny * .6]); }
 x.beginPath(); if (wing > 0) { const o = ch[0], a = (ang * Math.PI) / 180, tip = [o[0] + E.out * wing * Math.cos(a), o[1] + (low ? 1 : -1) * wing * Math.sin(a)];
  x.moveTo(tip[0], tip[1]); const q = muAt(ch, .18), [nx, ny] = muUp(q, low); x.quadraticCurveTo((tip[0] + q.x) / 2, (tip[1] + q.y) / 2 + ny * wTh, q.x + nx * (thO + wTh * .6), q.y + ny * (thO + wTh * .6)); }
 else x.moveTo(up[0][0], up[0][1]);
 up.forEach(p => x.lineTo(p[0], p[1])); for (let k = dn.length - 1; k >= 0; k--) x.lineTo(dn[k][0], dn[k][1]); x.closePath(); x.fill(); }
const LINER = {
 classic: ['Classic Eyeliner', (x, E, a, w) => muLiner(x, E, 3.2 * w, 1.1 * w, 7, 22, 1.2)], thin: ['Thin Eyeliner', (x, E, a, w) => muLiner(x, E, 1.4 * w, .7 * w, 0)],
 thick: ['Thick Eyeliner', (x, E, a, w) => muLiner(x, E, 5.5 * w, 2.6 * w, 6, 18, 2)], winged: ['Winged Eyeliner', (x, E, a, w) => muLiner(x, E, 3.6 * w, 1.2 * w, 20, 24, 2.4)],
 dramatic: ['Dramatic Wing', (x, E, a, w) => muLiner(x, E, 6 * w, 2 * w, 34, 28, 4)], fox: ['Fox Eye', (x, E, a, w) => { muLiner(x, E, 3.4 * w, 1.6 * w, 32, 14, 2.2); x.beginPath(); const i = E.i; x.moveTo(i[0], i[1] - 2); x.lineTo(i[0] + E.out * -7, i[1] + 5); x.lineTo(i[0] - E.out * 1, i[1] + 1.5); x.fill(); }],
 gothic: ['Gothic Eyeliner', (x, E, a, w) => { muLiner(x, E, 6 * w, 4 * w, 20, 12, 3); muLiner(x, E, 4 * w, 2.4 * w, 10, -8, 2, true); }],
 double: ['Double Eyeliner', (x, E, a, w) => { muLiner(x, E, 3 * w, 1 * w, 18, 22, 2); const E2 = {...E, top: E.top.map(p => [p[0], p[1] - 9]), o: [E.o[0], E.o[1] - 9]}; muLiner(x, E2, 1.6 * w, .6 * w, 16, 26, 1); }],
 under: ['Under-Eye Eyeliner', (x, E, a, w) => muLiner(x, E, 2.4 * w, 1 * w, 0, 0, 0, true)],
 extended: ['Extended Eyeliner', (x, E, a, w) => { muLiner(x, E, 2.8 * w, 2 * w, 18, 16, 1.6); muLiner(x, E, 1.6 * w, .8 * w, 12, -6, 1, true); x.beginPath(); const i = E.i; x.moveTo(i[0], i[1] - 1.5); x.lineTo(i[0] - E.out * 9, i[1] + 2); x.lineTo(i[0], i[1] + 1.2); x.fill(); }]};
for (const [k, [n, f]] of Object.entries(LINER)) muEl('li_' + k, n, 'eyeliner', {anchor: 'eye', f: (x, E, el, a) => { x.fillStyle = muRgba(el.c1, a); f(x, E, a, el.w); }, soft: 0, c1: '#0b0a0c', w: 1});
/* Wimpern: einzelne gebogene Härchen entlang des Lidstrichs (eigene Vektor-Formen) */
function muHair(x, bx, by, nx, ny, out, len, lean, curl, w) { const dir = th => { const t = Math.tan(Math.min(1.3, th)), ex = nx + out * t, l = Math.hypot(ex, ny) || 1; return [ex / l, ny / l]; };
 const [ux, uy] = dir(lean), [vx, vy] = dir(lean + curl), cx = bx + ux * len * .55, cy = by + uy * len * .55, tx = cx + vx * len * .47, ty = cy + vy * len * .47, n = Math.max(8, Math.ceil(len * 1.6));
 for (let i = 0; i <= n; i++) { const u = i / n, px = (1 - u) * (1 - u) * bx + 2 * (1 - u) * u * cx + u * u * tx, py = (1 - u) * (1 - u) * by + 2 * (1 - u) * u * cy + u * u * ty; x.beginPath(); x.arc(px, py, w * Math.pow(1 - u, .9) + .18, 0, 7); x.fill(); } return [tx, ty]; }
function muLashes(x, E, o) { const ch = o.low ? E.bot : E.top, rnd = muRnd(o.seed || 7);
 for (let k = 0; k < o.n; k++) { const t = (k + .5) / o.n; if (t < (o.t0 || 0) || t > (o.t1 || 1)) continue; const q = muAt(ch, t), [nx, ny] = muUp(q, o.low), d = 1 - t;   /* t: 0 = außen, d: 1 = außen */
  let len = o.len * (o.f ? o.f(d, k, rnd) : (.7 + d * .45)); if (o.wild) len *= .7 + rnd() * .55; const lean = (o.lean ?? .2) * (.3 + d * 2.1) * (o.low ? .7 : 1);
  if (o.spike && k % o.spike === 0) { for (let s = -1; s <= 1; s++) muHair(x, q.x + q.tx * s * 1.4, q.y + q.ty * s * 1.4, nx, ny, E.out, len * 1.25, lean - s * .06, o.curl * .6, o.w * 1.1); continue; }
  muHair(x, q.x, q.y, nx, ny, E.out, len, lean, o.curl, o.w); } }
const LASH = {
 natural: ['Natural Lashes', {n: 20, len: 8, curl: .35, w: .55}], long: ['Long Lashes', {n: 20, len: 15, curl: .45, w: .6}], dramatic: ['Dramatic Lashes', {n: 28, len: 16, curl: .5, w: .8, wild: 1}],
 thick: ['Thick Lashes', {n: 34, len: 10, curl: .4, w: .95}], spiky: ['Spiky Lashes', {n: 24, len: 12, curl: .3, w: .6, spike: 4}],
 anime: ['Anime Lashes', {n: 7, len: 16, curl: .55, w: 2.1, lean: .32, t1: .7, f: d => .5 + d * .9}], gothic: ['Gothic Lashes', {n: 22, len: 18, curl: .2, w: .7, spike: 3, lean: .26}],
 scene: ['Scene/Emo Lashes', {n: 26, len: 14, curl: .25, w: .75, spike: 3, wild: 1, both: 1}], bottom: ['Bottom Lashes', {n: 16, len: 6, curl: .2, w: .45, low: 1}],
 cluster: ['Individual Lash Clusters', {n: 30, len: 13, curl: .4, w: .6, t0: .0, t1: .45, spike: 3}]};
for (const [k, [n, o]] of Object.entries(LASH)) muEl('la_' + k, n, 'wimpern', {anchor: 'eye', soft: 0, c1: '#0b0a0c', w: 1, f: (x, E, el) => { x.fillStyle = muRgba(el.c1, Math.min(1, el.int)); const L = {...o, len: o.len * (el.ln || 1), w: o.w * el.w, seed: el.seed}; muLashes(x, E, L); if (o.both) muLashes(x, E, {...L, low: 1, len: L.len * .5, n: 16}); }});
/* Augenbrauen über der eigenen Braue der Figur: Form aus außen, Bogen, innen; Härchen */
function muBrowPts(B, st) { const [o, p, i] = B, lift = st.lift || 0; return [o, [p[0], p[1] - lift], i]; }
const BROW = {natural: ['Natürlich', {th: [2.2, 4.5, 6]}], arched: ['Hoher Bogen', {th: [2, 4, 5.5], lift: 5}], straight: ['Gerade', {th: [2.5, 4.5, 6], lift: -4}], thin: ['Dünn', {th: [1, 1.8, 2.4]}],
 thick: ['Buschig', {th: [3.5, 6.5, 8.5]}], soft: ['Weich (Puder)', {th: [2.5, 5, 6.5], soft: 1}], emo: ['Emo dünn', {th: [.9, 1.6, 2.2], lift: 4}], gothic: ['Gothic eckig', {th: [1.4, 2.6, 3.2], lift: 9, eck: 1}]};
for (const [k, [n, st]] of Object.entries(BROW)) muEl('br_' + k, n, 'brauen', {anchor: 'brow', soft: st.soft ? 2.5 : 0, c1: '#3a2a22', w: 1, f: (x, Bg, el, a) => {
 const P = muBrowPts(Bg.pts, st), pt = t => { const s = t < .35 ? t / .35 : (t - .35) / .65, A = t < .35 ? P[0] : P[1], B2 = t < .35 ? P[1] : P[2]; if (st.eck) return [A[0] + (B2[0] - A[0]) * s, A[1] + (B2[1] - A[1]) * s];
  const c = [P[1][0], P[1][1] - 1.5]; if (t < .35) { const u = s; return [(1 - u) * (1 - u) * P[0][0] + 2 * (1 - u) * u * ((P[0][0] + c[0]) / 2) + u * u * c[0], (1 - u) * (1 - u) * P[0][1] + 2 * (1 - u) * u * (c[1] - 1) + u * u * c[1]]; } return [A[0] + (B2[0] - A[0]) * s, A[1] + (B2[1] - A[1]) * s + Math.sin(s * Math.PI) * 1.2]; };
 const th = t => (t < .35 ? st.th[0] + (st.th[1] - st.th[0]) * t / .35 : st.th[1] + (st.th[2] - st.th[1]) * (t - .35) / .65) * el.w;
 x.fillStyle = muRgba(el.c1, a * (st.soft ? .8 : .45)); x.beginPath(); const N = 30; for (let k = 0; k <= N; k++) { const [px, py] = pt(k / N); k ? x.lineTo(px, py - th(k / N) * .5) : x.moveTo(px, py - th(k / N) * .5); }
 for (let k = N; k >= 0; k--) { const [px, py] = pt(k / N); x.lineTo(px, py + th(k / N) * .5); } x.closePath(); x.fill(); if (st.soft) return;
 x.strokeStyle = muRgba(el.c1, a); x.lineCap = 'round'; const rnd = muRnd(el.seed || 3); for (let k = 0; k < 70; k++) { const t = rnd(), [px, py] = pt(t), h = th(t), oy = (rnd() - .5) * h * .9, ang = (t > .35 ? -.25 : -.7) * (Bg.side ? -1 : 1);
  x.lineWidth = .35 + rnd() * .35; x.beginPath(); x.moveTo(px, py + oy + h * .2); x.lineTo(px + Math.cos(ang) * 3 * (Bg.side ? -1 : 1) * -1, py + oy - h * .25); x.stroke(); } }});
/* Lippen: Fläche der Lippen der Figur, Licht und Schatten bleiben (Farbe × Helligkeit der Lippen) */
const LIPS = {matte: ['Matte Lipstick', {a: .92}], glossy: ['Glossy Lipstick', {a: .9, hl: .7}], gloss: ['Lip Gloss', {a: .38, hl: 1}], liner: ['Lip Liner', {line: 1}],
 gradient: ['Gradient Lips', {a: .9, grad: 1}], natural: ['Natural Lips', {a: .45}], dark: ['Dark Lipstick', {a: .96, c: '#2a0f1c'}]};
for (const [k, [n, st]] of Object.entries(LIPS)) muEl('lp_' + k, n, 'lippenstift', {anchor: 'lips', soft: 0, nomir: 1, c1: st.c || '#b0233c', c2: '#f4a6b8', lip: st});
/* Wangen, Kontur, Highlights */
const muCheek = E => [E.c[0] + E.out * 4, E.c[1] + 52];
muEl('bl_apfel', 'Rouge Apfel', 'rouge', {anchor: 'face', soft: 6, c1: '#ef7aa3', f: (x, E, el, a) => { const [cx, cy] = muCheek(E), g = x.createRadialGradient(cx, cy, 2, cx, cy, 22); g.addColorStop(0, muRgba(el.c1, a * .7)); g.addColorStop(1, muRgba(el.c1, 0)); x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, 24, 17, 0, 0, 7); x.fill(); }});
muEl('bl_draped', 'Rouge bis zur Schläfe', 'rouge', {anchor: 'face', soft: 6, c1: '#e0567f', f: (x, E, el, a) => { const [cx, cy] = muCheek(E); x.fillStyle = muRgba(el.c1, a * .5); x.beginPath(); x.ellipse(cx + E.out * 14, cy - 22, 30, 11, E.out * .9, 0, 7); x.fill(); }});
muEl('bl_y2k', 'Sonnen-Rouge über die Nase', 'rouge', {anchor: 'center', soft: 7, nomir: 1, c1: '#f08a80', f: (x, E, el, a) => { const N = MU_GEO[MU.g].nose, ax = muAxis(); x.fillStyle = muRgba(el.c1, a * .5); x.beginPath(); x.ellipse(ax, N[1] - 14, 62, 12, 0, 0, 7); x.fill(); }});
muEl('bl_herz', 'Herz-Rouge', 'rouge', {anchor: 'face', soft: 2, c1: '#ef7aa3', f: (x, E, el, a) => { const [cx, cy] = muCheek(E); x.fillStyle = muRgba(el.c1, a * .65); muShape(x, 'herz', cx, cy, 9, 1); }});
muEl('ko_wange', 'Kontur Wangenknochen', 'kontur', {anchor: 'face', soft: 5, c1: '#7d5848', blend: 'multiply', f: (x, E, el, a) => { const o = E.o; x.fillStyle = muRgba(el.c1, a * .45); x.beginPath(); x.ellipse(o[0] + E.out * -6, o[1] + 52, 30, 8, -E.out * .45, 0, 7); x.fill(); }});
muEl('ko_nase', 'Kontur Nase', 'kontur', {anchor: 'center', soft: 3, nomir: 1, c1: '#7d5848', blend: 'multiply', f: (x, E, el, a) => { const N = MU_GEO[MU.g].nose, ax = muAxis(); x.strokeStyle = muRgba(el.c1, a * .5); x.lineWidth = 3; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(ax + s * 7, N[1] - 50); x.lineTo(ax + s * 6.5, N[1] - 8); x.stroke(); } }});
muEl('ko_schlaefe', 'Kontur Schläfe', 'kontur', {anchor: 'face', soft: 7, c1: '#7d5848', blend: 'multiply', f: (x, E, el, a) => { x.fillStyle = muRgba(el.c1, a * .4); x.beginPath(); x.ellipse(E.o[0] + E.out * 2, E.o[1] - 38, 14, 22, 0, 0, 7); x.fill(); }});
muEl('hl_wange', 'Highlight Wangenknochen', 'highlight', {anchor: 'face', soft: 4, c1: '#fff4e2', blend: 'screen', f: (x, E, el, a) => { x.fillStyle = muRgba(el.c1, a * .6); x.beginPath(); x.ellipse(E.c[0] + E.out * 6, E.c[1] + 30, 18, 6, -E.out * .4, 0, 7); x.fill(); }});
muEl('hl_nase', 'Highlight Nasenrücken', 'highlight', {anchor: 'center', soft: 2.5, nomir: 1, c1: '#ffffff', blend: 'screen', f: (x, E, el, a) => { const N = MU_GEO[MU.g].nose, ax = muAxis(); x.strokeStyle = muRgba(el.c1, a * .6); x.lineWidth = 3; x.beginPath(); x.moveTo(ax, N[1] - 46); x.lineTo(ax, N[1] - 10); x.stroke(); }});
muEl('hl_amor', 'Highlight Amorbogen', 'highlight', {anchor: 'center', soft: 1.5, nomir: 1, c1: '#ffffff', blend: 'screen', f: (x, E, el, a) => { const L = MU_GEO[MU.g].lips, top = Math.min(...L.map(p => p[1])); x.fillStyle = muRgba(el.c1, a * .7); x.beginPath(); x.ellipse(muAxis(), top - 3, 4, 2, 0, 0, 7); x.fill(); }});
muEl('hl_braue', 'Highlight Brauenbogen', 'highlight', {anchor: 'face', soft: 3, c1: '#fff4e2', blend: 'screen', f: (x, E, el, a) => { x.fillStyle = muRgba(el.c1, a * .5); x.beginPath(); x.ellipse(E.c[0] + E.out * 10, E.c[1] - 30, 16, 4, E.out * .3, 0, 7); x.fill(); }});
/* Sommersprossen, Muttermale, Glitzer, Deko */
muEl('fr_nase', 'Sommersprossen Nase & Wangen', 'sommersprossen', {anchor: 'center', soft: .4, nomir: 1, c1: '#8a5a3c', seed: 11, f: (x, E, el, a) => { const N = MU_GEO[MU.g].nose, ax = muAxis(), rnd = muRnd(el.seed); x.fillStyle = muRgba(el.c1, a * .75);
 for (let k = 0; k < 90 * el.w; k++) { const ang = rnd() * 6.283, rr = Math.sqrt(rnd()); let px = ax + Math.cos(ang) * rr * 70, py = N[1] - 20 + Math.sin(ang) * rr * 18; if (Math.abs(px - ax) < 10 && py < N[1] - 40) continue; x.globalAlpha = .45 + rnd() * .55; x.beginPath(); x.arc(px, py, .5 + rnd() * .8, 0, 7); x.fill(); } x.globalAlpha = 1; }});
muEl('fr_wangen', 'Sommersprossen Wangen', 'sommersprossen', {anchor: 'face', soft: .4, c1: '#8a5a3c', seed: 21, f: (x, E, el, a) => { const [cx, cy] = muCheek(E), rnd = muRnd(el.seed); x.fillStyle = muRgba(el.c1, a * .75); for (let k = 0; k < 40 * el.w; k++) { const ang = rnd() * 6.283, rr = Math.sqrt(rnd()); x.globalAlpha = .45 + rnd() * .55; x.beginPath(); x.arc(cx + Math.cos(ang) * rr * 26, cy - 12 + Math.sin(ang) * rr * 14, .5 + rnd() * .8, 0, 7); x.fill(); } x.globalAlpha = 1; }});
for (const [k, n, pos, sh] of [['mm_wange', 'Muttermal Wange', 'wange', 'dot'], ['mm_lippe', 'Muttermal über der Lippe', 'lippe', 'dot'], ['mm_auge', 'Muttermal unter dem Auge', 'auge', 'dot'], ['mm_stern', 'Stern-Mal', 'auge', 'stern'], ['mm_herz', 'Herz-Mal', 'wange', 'herz']])
 muEl(k, n, 'muttermale', {anchor: 'face', soft: 0, mir0: 0, c1: sh === 'dot' ? '#3a2418' : '#0b0a0c', f: (x, E, el, a) => { const L = MU_GEO[MU.g].lips, p = pos === 'wange' ? [muCheek(E)[0] - E.out * 6, muCheek(E)[1] + 4] : pos === 'auge' ? [E.o[0] + E.out * -2, E.o[1] + 22] : [L[0][0] + 2, L[2][1] - 6]; x.fillStyle = muRgba(el.c1, a);
  if (sh === 'dot') { x.beginPath(); x.arc(p[0], p[1], 1.5 * el.w, 0, 7); x.fill(); } else muShape(x, sh === 'stern' ? 'stern' : 'herz', p[0], p[1], 4 * el.w, 1); }});
function muGlitterDots(x, cx, cy, rx, ry, n, el, a, seed) { const rnd = muRnd(seed); for (let k = 0; k < n; k++) { const ang = rnd() * 6.283, rr = Math.sqrt(rnd()), px = cx + Math.cos(ang) * rr * rx, py = cy + Math.sin(ang) * rr * ry, c = rnd() < .5 ? el.c1 : muMix(el.c1, '#ffffff', .6);
 x.fillStyle = muRgba(c, a * (.6 + rnd() * .4)); x.beginPath(); x.arc(px, py, .35 + rnd() * .65, 0, 7); x.fill(); if (rnd() < .08) { x.strokeStyle = muRgba('#ffffff', a); x.lineWidth = .35; const l = 1.5 + rnd() * 2; x.beginPath(); x.moveTo(px - l, py); x.lineTo(px + l, py); x.moveTo(px, py - l); x.lineTo(px, py + l); x.stroke(); } } }
muEl('gl_unter', 'Glitzer unter dem Auge', 'glitzer', {anchor: 'eye', soft: 0, c1: '#e7b6d8', seed: 5, f: (x, E, el, a) => { const q = muAt(E.bot, .45); muGlitterDots(x, q.x, q.y + 9, E.w * .5, 6, 140 * el.w, el, a, el.seed); }});
muEl('gl_lid', 'Glitzer auf dem Lid', 'glitzer', {anchor: 'eye', soft: 0, c1: '#f5e6c8', seed: 6, f: (x, E, el, a) => { const q = muAt(E.top, .5), [nx, ny] = muUp(q); muGlitterDots(x, q.x + nx * 9, q.y + ny * 9, E.w * .5, 7, 160 * el.w, el, a, el.seed); }});
muEl('gl_wange', 'Glitzer Wange', 'glitzer', {anchor: 'face', soft: 0, c1: '#c9c9d6', seed: 8, f: (x, E, el, a) => { const [cx, cy] = muCheek(E); muGlitterDots(x, cx + E.out * 8, cy - 22, 20, 9, 110 * el.w, el, a, el.seed); }});
muEl('gl_traene', 'Glitzer-Träne', 'glitzer', {anchor: 'eye', soft: 0, c1: '#b6d8f0', seed: 9, f: (x, E, el, a) => { const q = muAt(E.bot, .3); for (let k = 0; k < 6; k++) muGlitterDots(x, q.x, q.y + 6 + k * 6, 2.5 + k * .3, 2.5, 18 * el.w, el, a, el.seed + k); }});
function muShape(x, k, cx, cy, r, sx) { x.save(); x.translate(cx, cy); x.scale(sx * r / 10, r / 10); x.beginPath();
 if (k === 'herz') { x.moveTo(0, 8); x.bezierCurveTo(-11, 0, -9, -9, -4.5, -9); x.bezierCurveTo(-2, -9, 0, -7, 0, -5); x.bezierCurveTo(0, -7, 2, -9, 4.5, -9); x.bezierCurveTo(9, -9, 11, 0, 0, 8); }
 else if (k === 'stern') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? 4 : 10; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } x.closePath(); }
 else if (k === 'funkel') { for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i * Math.PI / 4, d = i % 2 ? 2.2 : 10; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } x.closePath(); }
 else if (k === 'traene') { x.moveTo(0, -10); x.bezierCurveTo(3, -4, 6, 0, 6, 3.5); x.arc(0, 3.5, 6, 0, Math.PI); x.bezierCurveTo(-6, 0, -3, -4, 0, -10); }
 else if (k === 'kreuz') { x.rect(-1.8, -10, 3.6, 20); x.rect(-6.5, -5.5, 13, 3.6); }
 else if (k === 'mond') { x.arc(0, 0, 9, Math.PI * .35, Math.PI * 1.65); x.arc(3.5, 0, 7, Math.PI * 1.58, Math.PI * .42, true); x.closePath(); }
 else if (k === 'fled') { x.moveTo(0, -2); x.quadraticCurveTo(-3, -6, -5, -3); x.quadraticCurveTo(-8, -6, -10, -1); x.quadraticCurveTo(-7, 0, -6, 3); x.quadraticCurveTo(-4, 1, -2, 3); x.lineTo(0, 1); x.lineTo(2, 3); x.quadraticCurveTo(4, 1, 6, 3); x.quadraticCurveTo(7, 0, 10, -1); x.quadraticCurveTo(8, -6, 5, -3); x.quadraticCurveTo(3, -6, 0, -2); }
 else { x.arc(0, 0, 10, 0, 7); }
 x.fill(); x.restore(); }
for (const [k, n, sh, c] of [['dk_herz', 'Herz', 'herz', '#e0156b'], ['dk_stern', 'Stern', 'stern', '#0b0a0c'], ['dk_kreuz', 'Kreuz', 'kreuz', '#0b0a0c'], ['dk_fled', 'Fledermaus', 'fled', '#0b0a0c'],
 ['dk_traene', 'Träne', 'traene', '#0b0a0c'], ['dk_mond', 'Mond', 'mond', '#e8c96a'], ['dk_funkel', 'Funkeln', 'funkel', '#ffffff']])
 muEl(k, n, 'deko', {anchor: 'face', soft: 0, mir0: 0, c1: c, f: (x, E, el, a) => { x.fillStyle = muRgba(el.c1, a); muShape(x, sh, E.o[0] + E.out * -4, E.o[1] + 26, 5 * el.w, E.side ? -1 : 1); }});
muEl('dk_steine', 'Strasssteine', 'deko', {anchor: 'eye', soft: 0, c1: '#d6c2ff', f: (x, E, el, a) => { for (let k = 0; k < 5; k++) { const q = muAt(E.bot, .1 + k * .17), px = q.x, py = q.y + 8 + Math.sin(k / 4 * Math.PI) * 3, r = (1.7 - Math.abs(k - 2) * .25) * el.w;
 const g = x.createRadialGradient(px - r * .3, py - r * .3, .1, px, py, r); g.addColorStop(0, muRgba('#ffffff', a)); g.addColorStop(.5, muRgba(el.c1, a)); g.addColorStop(1, muRgba(muMix(el.c1, '#000000', .45), a)); x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); } }});
muEl('dk_netz', 'Spinnennetz', 'deko', {anchor: 'face', soft: 0, mir0: 0, c1: '#0b0a0c', f: (x, E, el, a) => { const cx = E.o[0] + E.out * 6, cy = E.o[1] + 8, R = 22 * el.w; x.strokeStyle = muRgba(el.c1, a); x.lineWidth = .5;
 for (let k = 0; k < 5; k++) { const an = Math.PI * (.5 + k / 8) * (E.side ? -1 : 1) + (E.side ? Math.PI : 0); x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(an) * R * -E.out, cy + Math.sin(an) * R); x.stroke(); }
 for (let r = 6; r <= R; r += 5) { x.beginPath(); for (let k = 0; k < 5; k++) { const an = Math.PI * (.5 + k / 8) * (E.side ? -1 : 1) + (E.side ? Math.PI : 0); const px = cx + Math.cos(an) * r * -E.out, py = cy + Math.sin(an) * r; k ? x.quadraticCurveTo(cx + Math.cos(an - .1) * r * .85 * -E.out, cy + Math.sin(an - .1) * r * .85, px, py) : x.moveTo(px, py); } x.stroke(); } }});
muEl('img', 'Grafik', 'eigene', {anchor: 'eye', soft: 0});
const MU_ELCAT = {lidschatten: 'Lidschatten-Formen', eyeliner: 'Eyeliner', wimpern: 'Wimpern', brauen: 'Augenbrauen', lippenstift: 'Lippen', rouge: 'Rouge', kontur: 'Kontur', highlight: 'Highlights',
 sommersprossen: 'Sommersprossen', muttermale: 'Muttermale', glitzer: 'Glitzer', deko: 'Deko'};
const MU_CAT_EL = {basis: [], wangen: ['rouge', 'kontur', 'highlight'], augen: ['lidschatten', 'eyeliner', 'wimpern'], lippen: ['lippenstift'], brauen: ['brauen'], details: ['sommersprossen', 'muttermale', 'glitzer', 'deko'], eigene: [], looks: []};

/* ---------- Masken (Figur, Lippen, Augen) in Ebenen-Auflösung ---------- */
let MUFIG = null, MUMASK = null, MUMASKE = null, MUSH = {};
/* Augen schützen (05.12.2026, Inaya: „die Augen werden erkannt, beim Augen-Make-up kann ich nicht ins Innere vom Auge malen“).
   Augeninneres = gemessene Augenöffnung (HA_EYE) plus alle hellen Stellen (Augenweiß), die innerhalb der dunklen Lidlinie liegen
   (von außen nicht erreichbar, ohne über Dunkles zu gehen). Wirkt auf alle Ebenen beim Anzeigen und Exportieren; Gemaltes bleibt gespeichert. */
if (MU.eyeProt === undefined) { try { MU.eyeProt = localStorage.getItem('nf-mu-eye') !== '0'; } catch (e) { MU.eyeProt = true; } }
function muEyeInner(fig, g) { const W = FIG.W, H = FIG.H, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(fig, 0, 0); const d = x.getImageData(0, 0, W, H).data;
 const pc = document.createElement('canvas'); pc.width = W; pc.height = H; const px = pc.getContext('2d'); px.fillStyle = '#fff'; px.strokeStyle = '#fff'; px.lineJoin = 'round';
 const path = P => { px.beginPath(); P.forEach((p, i) => i ? px.lineTo(p[0], p[1]) : px.moveTo(p[0], p[1])); px.closePath(); };
 for (const P of HA_EYE[g]) { path(P); px.lineWidth = 14; px.stroke(); px.fill(); } const near = px.getImageData(0, 0, W, H).data;   /* Öffnung + 7 px */
 px.clearRect(0, 0, W, H); for (const P of HA_EYE[g]) { path(P); px.fill(); } const poly = px.getImageData(0, 0, W, H);
 const L = i => d[i * 4 + 3] < 128 ? 255 : .3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2];
 for (const P of HA_EYE[g]) { const xs = P.map(p => p[0]), ys = P.map(p => p[1]), x0 = Math.max(1, Math.min(...xs) - 16), x1 = Math.min(W - 2, Math.max(...xs) + 16), y0 = Math.max(1, Math.min(...ys) - 16), y1 = Math.min(H - 2, Math.max(...ys) + 16);
  const bw = x1 - x0 + 1, seen = new Uint8Array(bw * (y1 - y0 + 1)), st = [];
  const push = (xx, yy) => { if (xx < x0 || xx > x1 || yy < y0 || yy > y1) return; const k = (yy - y0) * bw + xx - x0; if (seen[k]) return; if (L(yy * W + xx) < 60) return; seen[k] = 1; st.push(xx, yy); };
  for (let xx = x0; xx <= x1; xx++) { push(xx, y0); push(xx, y1); } for (let yy = y0; yy <= y1; yy++) { push(x0, yy); push(x1, yy); }
  while (st.length) { const yy = st.pop(), xx = st.pop(); push(xx + 1, yy); push(xx - 1, yy); push(xx, yy + 1); push(xx, yy - 1); }
  for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) { const i = yy * W + xx; if (!seen[(yy - y0) * bw + xx - x0] && near[i * 4 + 3] > 128 && L(i) > 150) poly.data[i * 4 + 3] = 255; } }
 px.putImageData(poly, 0, 0); return pc; }

async function muFigPrep() {
 const g = MU.g, fig = await figur(g), [bx, by, bw, bh] = muBox(), S = MU.S, W = muW(), H = muH();
 MUFIG = muCv(W, H); const fx = MUFIG.getContext('2d'); fx.imageSmoothingQuality = 'high'; fx.drawImage(fig, -bx * S, -by * S, fig.width * S, fig.height * S);
 MUMASK = muCv(W, H); const mx = MUMASK.getContext('2d'); mx.drawImage(MUFIG, 0, 0); mx.globalCompositeOperation = 'source-in'; mx.fillStyle = '#fff'; mx.fillRect(0, 0, W, H);
 const eye = muEyeInner(fig, g); MUMASKE = muCv(W, H); const ex = MUMASKE.getContext('2d'); ex.drawImage(MUMASK, 0, 0); ex.globalCompositeOperation = 'destination-out'; muToLayer(ex); ex.filter = `blur(${.35 * S}px)`; ex.drawImage(eye, 0, 0); ex.filter = 'none'; ex.setTransform(1, 0, 0, 1, 0, 0);
 MUSH = {}; MU.fig = fig;
}
const muPolyFill = (x, P) => { x.beginPath(); P.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill(); };
function muToLayer(x) { const [bx, by] = muBox(); x.setTransform(MU.S, 0, 0, MU.S, -bx * MU.S, -by * MU.S); }
function muShMask(k) { if (MUSH[k]) return MUSH[k]; const c = muCv(muW(), muH()), x = c.getContext('2d'); muToLayer(x);
 if (k === 'lippen') { x.filter = `blur(${.6 * MU.S}px)`; x.fillStyle = '#fff'; muPolyFill(x, MU_GEO[MU.g].lips); }
 else if (k === 'augenAus') { x.fillStyle = '#fff'; x.fillRect(-9999, -9999, 99999, 99999); x.globalCompositeOperation = 'destination-out'; HA_EYE[MU.g].forEach(P => muPolyFill(x, P)); }
 else if (k === 'augenpartie') { x.filter = `blur(${4 * MU.S}px)`; x.fillStyle = '#fff'; for (const s of [0, 1]) { const E = muEye(s); x.beginPath(); x.ellipse(E.c[0] + E.out * 6, E.c[1] - 4, E.w * .85, E.w * .62, 0, 0, 7); x.fill(); } x.filter = 'none'; x.globalCompositeOperation = 'destination-out'; HA_EYE[MU.g].forEach(P => muPolyFill(x, P)); }
 return MUSH[k] = c; }

/* ---------- Ebenen ---------- */
const muId = () => 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
function muNewPaint(name, blend) { return {id: muId(), name, type: 'paint', cv: muCv(muW(), muH()), vis: true, op: 1, blend: blend || 'source-over', sym: true, dirty: true}; }
function muNewEl(type, o = {}) { const D = MU_EL[type]; const el = {type, c1: o.c1 || D.c1 || MU.color, c2: o.c2 || D.c2 || muMix(MU.color, '#ffffff', .55), op: 1, int: 1, soft: D.soft ?? 2, sc: 1, rot: 0, dx: 0, dy: 0, mir: D.nomir ? false : D.mir0 === 0 ? false : true, w: 1, ln: 1, seed: D.seed || Math.floor(Math.random() * 999), ...o};
 return {id: muId(), name: D.n, type: 'el', el, vis: true, op: 1, blend: D.blend || 'source-over', cv: muCv(muW(), muH()), dirty: true, edirty: true}; }
const muActL = () => MU.layers.find(l => l.id === MU.act) || null;
function muAddLayer(L, above) { const i = above ? MU.layers.findIndex(l => l.id === above.id) : MU.layers.length - 1; MU.layers.splice(i + 1, 0, L); MU.act = L.id; }

/* Elemente zeichnen: Augen-/Brauen-Formen je Seite mit eigener Geometrie (rechte Seite mit gespiegelter Lage), Gesicht-Formen links und an der Achse gespiegelt */
function muElAnchor(D, side) { if (D.anchor === 'eye') return muEye(side).c; if (D.anchor === 'brow') { const B = MU_GEO[MU.g].brows[side]; return [(B[0][0] + B[2][0]) / 2, (B[0][1] + B[1][1] + B[2][1]) / 3]; }
 if (D.anchor === 'lips') { const L = MU_GEO[MU.g].lips; return [L.reduce((s, p) => s + p[0], 0) / L.length, L.reduce((s, p) => s + p[1], 0) / L.length]; }
 if (D.anchor === 'center') { const N = MU_GEO[MU.g].nose; return [muAxis(), N[1] - 20]; } const E = muEye(0); return [E.c[0], E.c[1] + 40]; }
function muElDraw(x, L) { const el = L.el, D = MU_EL[el.type] || (el.type === 'img' ? {anchor: 'eye'} : null); if (!D) return; const a = muClamp(.85 * el.int, 0, 1);
 const sides = D.anchor === 'lips' || D.anchor === 'center' || (D.nomir) ? [0] : el.mir ? [0, 1] : [0];
 for (const side of sides) { x.save(); muToLayer(x); const ax = muAxis(), A0 = muElAnchor(D, 0);
  const geo = D.anchor === 'eye' ? muEye(side) : D.anchor === 'brow' ? {side, pts: MU_GEO[MU.g].brows[side]} : muEye(0);
  let A = A0; if (side && (D.anchor === 'face' || el.type === 'img')) { x.translate(2 * ax, 0); x.scale(-1, 1); }   /* Gesicht-Formen: links zeichnen und spiegeln */
  else if (side) A = muElAnchor(D, 1);
  const gesp = side && (D.anchor === 'face' || el.type === 'img'), sgn = side && !gesp && (D.anchor === 'eye' || D.anchor === 'brow') ? -1 : 1;
  x.translate(A[0] + el.dx * sgn, A[1] + el.dy); x.rotate(el.rot * Math.PI / 180 * sgn); x.scale(el.sc, el.sc); x.translate(-A[0], -A[1]);
  if (el.type === 'img') { const im = MUIMG[el.src]; if (im) { const w = (el.iw || 40), h = w * (im.height / im.width), src = el.tint ? muTint(im, el.c1) : im; x.globalAlpha = a;
   if (el.stk) { const E = muEye(0), q = muAt(E.top, .5), bx = q[0] - A[0], by = q[1] - A[1]; x.translate(bx, by); if (el.fx) x.scale(-1, 1); x.drawImage(src, -w / 2, -h * (el.by ?? .9), w, h); }   /* Wimpern-Sticker: Unterkante am oberen Lidrand */
   else { if (el.fx) { x.translate(A[0], 0); x.scale(-1, 1); x.translate(-A[0], 0); } x.drawImage(src, A[0] - w / 2, A[1] - h / 2, w, h); } } }
  else if (D.lip) muLipDraw(x, el, D.lip, a);
  else { D.f(x, D.anchor === 'brow' ? geo : (D.anchor === 'eye' ? geo : muEye(0)), el, a); }
  x.restore(); } }
function muLipDraw(x, el, st, a) { const L = MU_GEO[MU.g].lips, xs = L.map(p => p[0]), ys = L.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), lc = L[0][1];
 if (st.line) { x.strokeStyle = muRgba(el.c1, a); x.lineWidth = .9 * el.w; x.lineJoin = 'round'; x.beginPath(); L.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.stroke(); return; }
 x.save(); x.beginPath(); L.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.clip();
 if (st.grad) { const g = x.createRadialGradient((x0 + x1) / 2, lc, 1, (x0 + x1) / 2, lc, (x1 - x0) * .55); g.addColorStop(0, muRgba(el.c2, a * st.a)); g.addColorStop(1, muRgba(el.c1, a * st.a)); x.fillStyle = g; }
 else x.fillStyle = muRgba(el.c1, a * st.a); x.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4);
 x.fillStyle = muRgba('#000000', .18 * a); x.fillRect(x0 - 2, lc - .6, x1 - x0 + 4, 1.2);   /* Lippenspalt bleibt sichtbar */
 if (st.hl) { x.filter = `blur(${.8 * MU.S}px)`; x.fillStyle = `rgba(255,255,255,${.75 * st.hl * a})`; x.beginPath(); x.ellipse((x0 + x1) / 2 - 2, lc + (y1 - lc) * .45, (x1 - x0) * .16, 1.4, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse((x0 + x1) / 2 + 5, lc - (lc - y0) * .45, (x1 - x0) * .08, .8, 0, 0, 7); x.fill(); x.filter = 'none'; }
 x.restore(); }
function muElRender(L) { const c = L.cv, x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); const el = L.el, soft = el.soft || 0;
 if (soft > .05) { const t = muCv(c.width, c.height), tx = t.getContext('2d'); muElDraw(tx, L); x.filter = `blur(${soft * MU.S * .7}px)`; x.drawImage(t, 0, 0); x.filter = 'none'; } else muElDraw(x, L);
 if (MU_EL[el.type] && MU_EL[el.type].lip) muLipShade(c); L.edirty = false;
 const W = c.width, H = c.height, d = x.getImageData(0, 0, W, H).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let y = 0; y < H; y += 3) for (let xx = 0; xx < W; xx += 3) if (d[(y * W + xx) * 4 + 3] > 12) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
 const [bx, by] = muBox(), S = MU.S; L.bb = x1 < 0 ? null : [bx + x0 / S - 2, by + y0 / S - 2, bx + x1 / S + 2, by + y1 / S + 2]; }
/* Lippenfarbe × Helligkeit der Lippen der Figur (Licht und Schatten bleiben) */
function muLipShade(c) { const L = MU_GEO[MU.g].lips, [bx, by] = muBox(), S = MU.S, xs = L.map(p => p[0]), ys = L.map(p => p[1]); const X0 = Math.floor((Math.min(...xs) - bx - 3) * S), Y0 = Math.floor((Math.min(...ys) - by - 3) * S), W = Math.ceil((Math.max(...xs) - Math.min(...xs) + 6) * S), H = Math.ceil((Math.max(...ys) - Math.min(...ys) + 6) * S);
 const x = c.getContext('2d'), d = x.getImageData(X0, Y0, W, H), f = MUFIG.getContext('2d').getImageData(X0, Y0, W, H), D = d.data, F = f.data; const ls = []; for (let i = 0; i < F.length; i += 4) if (D[i + 3] > 60) ls.push(F[i] * .3 + F[i + 1] * .59 + F[i + 2] * .11); ls.sort((p, q) => p - q); const med = ls[ls.length >> 1] || 180;
 for (let i = 0; i < D.length; i += 4) { if (!D[i + 3]) continue; const l = (F[i] * .3 + F[i + 1] * .59 + F[i + 2] * .11) / med, k = muClamp(.55 + .45 * l, .35, 1.25); for (let ch = 0; ch < 3; ch++) D[i + ch] = muClamp(D[i + ch] * k, 0, 255); } x.putImageData(d, X0, Y0); }

/* ---------- Zusammensetzen und Anzeige ---------- */
let MUCOMP = null, MUTMP = null, MURAF = 0;
function muComposite() { const W = muW(), H = muH(); if (!MUCOMP || MUCOMP.width !== W || MUCOMP.height !== H) { MUCOMP = muCv(W, H); MUTMP = muCv(W, H); }
 const c = MUCOMP.getContext('2d'), t = MUTMP.getContext('2d'); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, W, H); c.drawImage(MUFIG, 0, 0);
 for (const L of MU.layers) { if (!L.vis) continue; if (L.type === 'el' && L.edirty) muElRender(L);
  t.globalCompositeOperation = 'source-over'; t.globalAlpha = 1; t.filter = 'none'; t.clearRect(0, 0, W, H); t.drawImage(L.cv, 0, 0);
  if (MUST && MUST.L === L) muStrokePreview(t);
  if (MUFLOAT && MUFLOAT.L === L) t.drawImage(MUFLOAT.cv, MUFLOAT.x, MUFLOAT.y);
  t.globalCompositeOperation = 'destination-in'; t.drawImage(MU.eyeProt && MUMASKE ? MUMASKE : MUMASK, 0, 0);
  c.globalAlpha = L.op; c.globalCompositeOperation = L.blend; c.drawImage(MUTMP, 0, 0); }
 c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
function muRender() { MURAF = 0; const cv = muQ('#mucv'); if (!cv || !MU.open || !MUFIG) return; const r = cv.getBoundingClientRect(), dpr = Math.min(2.5, devicePixelRatio || 1);
 if (cv.width !== Math.round(r.width * dpr) || cv.height !== Math.round(r.height * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
 const x = cv.getContext('2d'), V = MU.view, [bx, by, bw, bh] = muBox(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
 x.setTransform(dpr * V.k, 0, 0, dpr * V.k, dpr * V.x, dpr * V.y); x.imageSmoothingQuality = 'high'; x.drawImage(MU.fig, 0, 0);
 if (MU.need || !MUCOMP || MUST || MUFLOAT) { muComposite(); MU.need = 0; } x.drawImage(MUCOMP, bx, by, bw, bh);
 /* Hilfen: Achse, Auswahl, Rahmen des gewählten Elements */
 x.setTransform(dpr, 0, 0, dpr, 0, 0); MU.hdl = null; const sc = p => [V.x + p[0] * V.k, V.y + p[1] * V.k];
 if (MU.sym && (MU.showAx || MU.tool !== 'hand')) { const ax = muAxis(), [sx] = sc([ax, 0]); x.strokeStyle = MU.showAx ? 'rgba(185,156,255,.9)' : 'rgba(185,156,255,.28)'; x.setLineDash([6, 6]); x.lineWidth = 1; x.beginPath(); x.moveTo(sx, sc([0, by])[1]); x.lineTo(sx, sc([0, by + bh])[1]); x.stroke(); x.setLineDash([]); }
 if (MU.marq) { const m = MU.marq, [a0, b0] = sc([m.x0, m.y0]), [a1, b1] = sc([m.x1, m.y1]); x.strokeStyle = '#fff'; x.setLineDash([5, 4]); x.strokeRect(Math.min(a0, a1), Math.min(b0, b1), Math.abs(a1 - a0), Math.abs(b1 - b0)); x.setLineDash([]); }
 const L = muActL(); if (L && L.type === 'el' && ['select', 'move'].includes(MU.tool)) { const bb = muElBox(L); if (bb) { const [a0, b0] = sc([bb[0], bb[1]]), [a1, b1] = sc([bb[2], bb[3]]); x.strokeStyle = 'rgba(255,255,255,.85)'; x.setLineDash([4, 4]); x.strokeRect(a0, b0, a1 - a0, b1 - b0); x.setLineDash([]);
  const hs = [[a1, b1, 'sc'], [(a0 + a1) / 2, b0 - 22, 'rot']]; for (const [hx, hy] of hs) { x.fillStyle = '#fff'; x.beginPath(); x.arc(hx, hy, 9, 0, 7); x.fill(); x.strokeStyle = '#141416'; x.stroke(); } x.beginPath(); x.moveTo((a0 + a1) / 2, b0); x.lineTo((a0 + a1) / 2, b0 - 13); x.strokeStyle = '#fff'; x.stroke(); MU.hdl = {sc: [a1, b1], rot: [(a0 + a1) / 2, b0 - 22]}; } }
 if (MU.cursor && ['brush', 'erase', 'smudge'].includes(MU.tool)) { const b = muB(MU.tool === 'erase' ? 'erase' : MU.tool === 'smudge' ? 'smudge' : MU.brush), [cx, cy] = sc(MU.cursor); x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1; x.beginPath(); x.arc(cx, cy, Math.max(2, b.s / 2 * V.k), 0, 7); x.stroke(); }
 const z = muQ('#mu-zoom'); if (z) z.textContent = Math.round(V.k * 100) + ' %'; }
const muDraw = only => { if (!only) MU.need = 1; if (!MURAF) MURAF = requestAnimationFrame(muRender); };
/* Rahmen eines Elements: aus den gezeichneten Pixeln */
function muElBox(L) { if (L.edirty) muElRender(L); return L.bb || null; }

/* ---------- Pinsel-Engine ---------- */
let MUST = null, MUFLOAT = null;
const MUSTAMP = {};
function muNoise(k) { const N = 128, c = muCv(N, N), x = c.getContext('2d'), d = x.createImageData(N, N), rnd = muRnd(k.length * 99 + 7);
 for (let i = 0; i < N * N; i++) { let v; if (k === 'schwamm') v = rnd() < .45 ? 255 * (.5 + rnd() * .5) : 0; else if (k === 'kreide') v = 255 * Math.pow(rnd(), 1.8) * (rnd() < .8 ? 1 : 0); else if (k === 'glanz') v = 180 + rnd() * 75; else v = 255 * (.35 + rnd() * .65); d.data[i * 4 + 3] = v; }
 x.putImageData(d, 0, 0); if (k === 'schwamm') { const t = muCv(N, N), tx = t.getContext('2d'); tx.filter = 'blur(1.2px)'; tx.drawImage(c, 0, 0); return t; } return c; }
function muStamp(b, color) { const key = `${b.hd}|${b.tex || ''}|${color}|${b.texImg || ''}`; if (MUSTAMP[key]) return MUSTAMP[key]; const R = 64, c = muCv(R * 2, R * 2), x = c.getContext('2d');
 const hd = muClamp(b.hd / 100, 0, .98), g = x.createRadialGradient(R, R, R * hd, R, R, R); const [r, gg, bb] = muHex(color); g.addColorStop(0, `rgba(${r},${gg},${bb},1)`); if (hd < .98) g.addColorStop(Math.min(1, hd + .5 * (1 - hd)), `rgba(${r},${gg},${bb},.5)`); g.addColorStop(1, `rgba(${r},${gg},${bb},0)`);
 x.fillStyle = g; x.fillRect(0, 0, R * 2, R * 2);
 if (b.tex) { const tx = b.texImg && MUIMG[b.texImg] ? MUIMG[b.texImg] : muNoise(b.tex); x.globalCompositeOperation = 'destination-in'; const p = x.createPattern(tx, 'repeat'); x.fillStyle = p; x.fillRect(0, 0, R * 2, R * 2); }
 const ks = Object.keys(MUSTAMP); if (ks.length > 60) delete MUSTAMP[ks[0]]; return MUSTAMP[key] = c; }
function muStrokeStart(P, pres) { let L = muActL();
 if (!L || L.type !== 'paint') {   /* auf einem Element wird nicht gemalt: Malebene des Produkts nehmen oder neu anlegen */
  const nm = MU.tool === 'brush' ? (MU.prodName || 'Make-up') : null; L = (nm && MU.layers.find(l => l.type === 'paint' && l.name === nm)) || null;
  if (!L) { if (MU.tool !== 'brush') { toast('Zum Radieren oder Verwischen eine Malebene wählen.'); return false; } muState(); L = muNewPaint(nm, MU.prodBlend); muAddLayer(L, muActL()); } MU.act = L.id; muPanel(); } if (L.lock) { toast('Diese Ebene ist gesperrt.'); return false; }
 if (!L.vis) { L.vis = true; muPanel(); }
 const kind = MU.tool === 'erase' ? 'erase' : MU.tool === 'smudge' ? 'smudge' : MU.brush, b = muB(kind), W = muW(), H = muH();
 const sc = muCv(W, H), before = L.cv.getContext('2d').getImageData(0, 0, W, H);
 MUST = {L, kind, b, sc, sx: sc.getContext('2d'), before, last: P, acc: 0, len: 0, n: 0, box: [1e9, 1e9, -1e9, -1e9], rnd: muRnd(Date.now() & 0xffff), sm: P.slice(), carry: null, ax: muAxis(), color: MU.color, air: 0, pres};
 if (b.smudge) MUST.carry = [null, null];
 muStampAt(P, pres, 0, 0); if (b.air) MUST.air = setInterval(() => { if (MUST && MUST.cur) { muStampAt(MUST.cur, MUST.pres, 0, 0); muDraw(); } }, 40);
 return true; }
function muStrokeMove(P, pres) { const S = MUST; if (!S) return; S.pres = pres; let T = P; if (MU.stab > 0) { const k = 1 - MU.stab * .9; S.sm = [S.sm[0] + (P[0] - S.sm[0]) * k, S.sm[1] + (P[1] - S.sm[1]) * k]; T = S.sm; }
 const a = S.last, L = Math.hypot(T[0] - a[0], T[1] - a[1]), r = Math.max(.4, S.b.s / 2), gap = S.b.lash ? Math.max(1.4, S.b.s * .22) : S.b.glit || S.b.streu ? Math.max(1, r * S.b.sp) : Math.max(.25, r * 2 * S.b.sp);
 if (L > 0) { const dx = (T[0] - a[0]) / L, dy = (T[1] - a[1]) / L; let t = S.acc; while (t <= L) { muStampAt([a[0] + dx * t, a[1] + dy * t], pres, dx, dy); S.len += gap; S.n++; t += gap; } S.acc = t - L; }
 S.last = T; S.cur = T; muDraw(); }
function muStampAt(P, pres, dx, dy) { const S = MUST; muStamp1(P, pres, dx, dy, 1); const L = S.L; if (MU.sym && L.sym !== false) { const m = [2 * S.ax - P[0], P[1]]; if (Math.abs(m[0] - P[0]) > 1.5) muStamp1(m, pres, -dx, dy, -1); } }
function muStamp1(P, pres, dx, dy, side) { const S = MUST, b = S.b, X = S.sx, [bx, by] = muBox(), s = MU.S, px = (P[0] - bx) * s, py = (P[1] - by) * s;
 let r = Math.max(.35, b.s / 2) * s; if (b.ps && pres < 1) r *= .3 + .7 * pres; if (b.taper && S.n < 6) r *= .4 + S.n * .1;
 const al = muClamp((b.fl / 100) * (b.po && pres < 1 ? .25 + .75 * pres : 1), .01, 1), ext = (x0, y0, x1, y1) => { const B = S.box; B[0] = Math.min(B[0], x0); B[1] = Math.min(B[1], y0); B[2] = Math.max(B[2], x1); B[3] = Math.max(B[3], y1); };
 if (b.smudge) return muSmudge(px, py, r, side);
 if (b.lash) { if (!dx && !dy) return; const w = {natur: [1, .35, .2, .055], doll: [1.25, .5, .18, .065], wispy: [1.05, .38, .24, .05], cat: [.75, .4, .2, .055], unten: [.55, .2, .18, .045]}[b.lash] || [1, .35, .2, .055];
  let nx = -dy, ny = dx; const low = b.lash === 'unten'; if (low ? ny < 0 : ny > 0) { nx = -nx; ny = -ny; } const ax = S.ax, out = P[0] < ax ? -1 : 1, dd = muClamp((Math.abs(P[0] - ax) - 22) / 62, 0, 1);
  let len = b.s * w[0] * (.8 + dd * .35); if (b.lash === 'wispy') len *= .6 + S.rnd() * .55 + (S.n % 4 === 0 ? .25 : 0); if (b.lash === 'cat') len *= .55 + dd * 1.1;
  X.save(); X.setTransform(s, 0, 0, s, -bx * s, -by * s); X.fillStyle = S.color; const tip = muHair(X, P[0], P[1], nx, ny, out, len, w[2] * (.3 + dd * 2.2) * (low ? .7 : 1), w[1] * (.45 + dd * .55), Math.max(.3, len * w[3] * .55)); X.restore();
  ext(Math.min(px, (tip[0] - bx) * s) - 6, Math.min(py, (tip[1] - by) * s) - 6, Math.max(px, (tip[0] - bx) * s) + 6, Math.max(py, (tip[1] - by) * s) + 6); return; }
 if (b.glit || b.streu) { const n = Math.max(1, Math.round((b.fl / 100) * (b.streu ? 4 : 9) * (r / (12 * s) + .4))); for (let i = 0; i < n; i++) { const a = S.rnd() * 6.283, d = Math.sqrt(S.rnd()) * r, qx = px + Math.cos(a) * d, qy = py + Math.sin(a) * d;
   if (b.streu) { const rr = Math.max(.5 * s, r * (.04 + S.rnd() * .05)); X.globalAlpha = .5 + S.rnd() * .5; X.fillStyle = S.color; X.beginPath(); X.ellipse(qx, qy, rr, rr * (.75 + S.rnd() * .3), a, 0, 7); X.fill(); }
   else { const rr = Math.max(.3 * s, r * (.025 + S.rnd() * .035)), c = S.rnd() < .5 ? S.color : muMix(S.color, '#ffffff', .65); X.globalAlpha = .7 + S.rnd() * .3; X.fillStyle = c; X.beginPath(); X.arc(qx, qy, rr, 0, 7); X.fill();
    if (S.rnd() < .12) { const l = Math.max(2 * s, r * (.1 + S.rnd() * .12)); X.strokeStyle = '#fff'; X.lineWidth = Math.max(.5, rr * .6); X.beginPath(); X.moveTo(qx - l, qy); X.lineTo(qx + l, qy); X.moveTo(qx, qy - l); X.lineTo(qx, qy + l); X.stroke(); } } }
  X.globalAlpha = 1; ext(px - r - 4, py - r - 4, px + r + 4, py + r + 4); return; }
 const st = muStamp(b, MU.tool === 'erase' ? '#000000' : S.color); X.globalAlpha = al;
 if (b.ov && (dx || dy)) { X.save(); X.translate(px, py); X.rotate(Math.atan2(dy, dx)); X.scale(1, .62); X.drawImage(st, -r, -r, 2 * r, 2 * r); X.restore(); } else X.drawImage(st, px - r, py - r, 2 * r, 2 * r);
 X.globalAlpha = 1; ext(px - r - 2, py - r - 2, px + r + 2, py + r + 2); }
/* Verwischen: nimmt Farbe unter dem Pinsel auf und zieht sie mit (je Seite ein eigener „Farbvorrat“) */
function muSmudge(px, py, r, side) { const S = MUST, X = S.L.cv.getContext('2d'), k = side < 0 ? 1 : 0, d = Math.ceil(r * 2) + 2, st = S.b.op / 100;
 let c = S.carry[k]; if (!c || c.width !== d) { c = S.carry[k] = muCv(d, d); c.getContext('2d').drawImage(S.L.cv, px - d / 2, py - d / 2, d, d, 0, 0, d, d); return; }
 const m = muCv(d, d), mx = m.getContext('2d'); mx.drawImage(c, 0, 0); mx.globalCompositeOperation = 'destination-in'; const g = mx.createRadialGradient(d / 2, d / 2, 0, d / 2, d / 2, d / 2); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); mx.fillStyle = g; mx.fillRect(0, 0, d, d);
 X.globalAlpha = st; X.drawImage(m, px - d / 2, py - d / 2); X.globalAlpha = 1;
 const cx = c.getContext('2d'); cx.globalAlpha = .35; cx.drawImage(S.L.cv, px - d / 2, py - d / 2, d, d, 0, 0, d, d); cx.globalAlpha = 1;
 const B = S.box; B[0] = Math.min(B[0], px - d); B[1] = Math.min(B[1], py - d); B[2] = Math.max(B[2], px + d); B[3] = Math.max(B[3], py + d); }
/* Vorschau des laufenden Strichs auf der Ebene (in MUTMP) */
function muStrokePreview(t) { const S = MUST, b = S.b; if (b.smudge) return; const sh = muStrokeMasked(); t.globalAlpha = b.op / 100; t.filter = b.bl ? `blur(${b.bl * MU.S * .5}px)` : 'none';
 t.globalCompositeOperation = S.kind === 'erase' ? 'destination-out' : 'source-over'; t.drawImage(sh, 0, 0); t.globalAlpha = 1; t.filter = 'none'; t.globalCompositeOperation = 'source-over'; }
function muStrokeMasked() { const S = MUST, sh = S.b.sh && S.b.sh !== 'aus' && S.kind !== 'erase' ? muShMask(S.b.sh) : null; if (!sh) return S.sc; if (!S.mk) S.mk = muCv(S.sc.width, S.sc.height); const x = S.mk.getContext('2d');
 x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, S.mk.width, S.mk.height); x.drawImage(S.sc, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(sh, 0, 0); x.globalCompositeOperation = 'source-over'; return S.mk; }
function muStrokeEnd() { const S = MUST; if (!S) return; if (S.air) clearInterval(S.air); const L = S.L, X = L.cv.getContext('2d');
 if (!S.b.smudge) { const sh = muStrokeMasked(); X.globalAlpha = S.b.op / 100; X.filter = S.b.bl ? `blur(${S.b.bl * MU.S * .5}px)` : 'none'; X.globalCompositeOperation = S.kind === 'erase' ? 'destination-out' : 'source-over'; X.drawImage(sh, 0, 0); X.globalAlpha = 1; X.filter = 'none'; X.globalCompositeOperation = 'source-over'; }
 const B = S.box, pad = (S.b.bl || 0) * MU.S * 2 + 4, x0 = Math.max(0, Math.floor(B[0] - pad)), y0 = Math.max(0, Math.floor(B[1] - pad)), x1 = Math.min(L.cv.width, Math.ceil(B[2] + pad)), y1 = Math.min(L.cv.height, Math.ceil(B[3] + pad));
 if (x1 > x0 && y1 > y0) { const W = L.cv.width, img = new ImageData(x1 - x0, y1 - y0), sd = S.before.data, dd = img.data; for (let y = y0; y < y1; y++) dd.set(sd.subarray((y * W + x0) * 4, (y * W + x1) * 4), (y - y0) * (x1 - x0) * 4);
  muPush({k: 'paint', id: L.id, x: x0, y: y0, img}); L.dirty = true; MU.dirty = true; }
 MUST = null; muDraw(); }
function muStrokeCancel() { const S = MUST; if (!S) return; if (S.air) clearInterval(S.air); S.L.cv.getContext('2d').putImageData(S.before, 0, 0); MUST = null; muDraw(); }

/* ---------- Zurück / Wiederholen ---------- */
const muSnap = () => MU.layers.map(L => ({...L, el: L.el ? {...L.el} : undefined}));
function muPush(a) { MU.undo.push(a); if (MU.undo.length > 80) MU.undo.shift(); MU.redo = []; MU.dirty = true; muBar(); }
function muState() { muPush({k: 'state', layers: muSnap(), act: MU.act}); }
function muApply(a, from, to) { if (a.k === 'paint') { const L = MU.layers.find(l => l.id === a.id) || (a.L); if (!L) return; const X = L.cv.getContext('2d'), cur = X.getImageData(a.x, a.y, a.img.width, a.img.height); X.putImageData(a.img, a.x, a.y); to.push({...a, img: cur}); L.dirty = true; }
 else if (a.k === 'state') { to.push({k: 'state', layers: muSnap(), act: MU.act}); MU.layers = a.layers.map(L => ({...L, el: L.el ? {...L.el} : undefined, edirty: true})); MU.act = MU.layers.some(l => l.id === a.act) ? a.act : (MU.layers[MU.layers.length - 1] || {}).id; } }
function muUndo() { const a = MU.undo.pop(); if (!a) return; muApply(a, MU.undo, MU.redo); MU.dirty = true; muPanel(); muDraw(); muBar(); }
function muRedo() { const a = MU.redo.pop(); if (!a) return; muApply(a, MU.redo, MU.undo); MU.dirty = true; muPanel(); muDraw(); muBar(); }

/* ---------- Ansicht ---------- */
function muFit(pre) { const cv = muQ('#mucv'); if (!cv) return; const r = cv.getBoundingClientRect(); let [bx, by, bw, bh] = muBox();
 if (pre === 'augen') { const E0 = muEye(0), E1 = muEye(1); bx = E0.o[0] - 26; bw = E1.o[0] - E0.o[0] + 52; by = E0.c[1] - 52; bh = 100; }
 else if (pre === 'lippen') { const L = MU_GEO[MU.g].lips, xs = L.map(p => p[0]), ys = L.map(p => p[1]); bx = Math.min(...xs) - 30; bw = Math.max(...xs) - Math.min(...xs) + 60; by = Math.min(...ys) - 26; bh = Math.max(...ys) - Math.min(...ys) + 52; }
 else if (pre === 'gesicht') { by += 10; bh = 280; }
 const k = Math.min(r.width / bw, r.height / bh) * .92; MU.view = {k, x: r.width / 2 - (bx + bw / 2) * k, y: r.height / 2 - (by + bh / 2) * k}; MU.zoomPre = pre; muDraw(); muBar(); }
function muZoom(f, cx, cy) { const V = MU.view, cv = muQ('#mucv'), r = cv.getBoundingClientRect(); cx ??= r.width / 2; cy ??= r.height / 2; const k = muClamp(V.k * f, .3, 30), q = k / V.k; MU.view = {k, x: cx - (cx - V.x) * q, y: cy - (cy - V.y) * q}; MU.zoomPre = null; muDraw(); muBar(); }
const muFigPt = ev => { const r = muQ('#mucv').getBoundingClientRect(), V = MU.view; return [(ev.clientX - r.left - V.x) / V.k, (ev.clientY - r.top - V.y) / V.k]; };

/* ---------- Zeiger ---------- */
function muPointerDown(ev) { const cv = muQ('#mucv'); cv.setPointerCapture && cv.setPointerCapture(ev.pointerId); MU.ptr.set(ev.pointerId, {x: ev.clientX, y: ev.clientY});
 if (MU.ptr.size === 2) { if (MUST) muStrokeCancel(); MU.drag = null; const [a, b] = [...MU.ptr.values()]; MU.pinch = {d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, v: {...MU.view}}; return; }
 if (MU.ptr.size > 2) return; const P = muFigPt(ev), pres = ev.pointerType === 'pen' ? (ev.pressure || .5) : 1, T = MU.tool;
 if (T === 'hand' || ev.button === 1 || MU.space) { MU.drag = {k: 'pan', x: ev.clientX, y: ev.clientY, v: {...MU.view}}; return; }
 if (T === 'brush' || T === 'erase' || T === 'smudge') { if (muStrokeStart(P, pres)) MU.drag = {k: 'stroke'}; return; }
 if (T === 'pipette') { muPick(P); return; }
 const L = muActL();
 if (T === 'select' || T === 'move') { const r = muQ('#mucv').getBoundingClientRect(), sx = ev.clientX - r.left, sy = ev.clientY - r.top;
  if (L && L.type === 'el' && MU.hdl) { for (const h of ['sc', 'rot']) { const p = MU.hdl[h]; if (Math.hypot(sx - p[0], sy - p[1]) < 16) { muState(); const A = muElCenter(L); MU.drag = {k: h, A, el0: {...L.el}, d0: Math.hypot(P[0] - A[0], P[1] - A[1]), a0: Math.atan2(P[1] - A[1], P[0] - A[0])}; return; } } }
  if (T === 'select') { const hit = muHit(P); if (hit && hit.type === 'el') { const neu = MU.act !== hit.id; MU.act = hit.id; MU.marq = null; if (neu) { MU.tab = 'element'; muPanel(); } muDraw(); MU.drag = {k: 'elmove', p0: P, el0: {...hit.el}, L: hit}; return; }
   if (L && L.type === 'paint') { MU.marq = {x0: P[0], y0: P[1], x1: P[0], y1: P[1]}; MU.drag = {k: 'marq'}; muDraw(); return; } if (hit) { MU.act = hit.id; muPanel(); } muDraw(); return; }
  if (T === 'move' && L) { if (L.type === 'el') { MU.drag = {k: 'elmove', p0: P, el0: {...L.el}, L}; return; }
   if (L.lock) return toast('Diese Ebene ist gesperrt.'); const W = muW(), H = muH(), X = L.cv.getContext('2d'), before = X.getImageData(0, 0, W, H), [bx, by] = muBox(), S = MU.S;
   let rx = 0, ry = 0, rw = W, rh = H; if (MU.marq) { const m = MU.marq; rx = Math.max(0, Math.floor((Math.min(m.x0, m.x1) - bx) * S)); ry = Math.max(0, Math.floor((Math.min(m.y0, m.y1) - by) * S)); rw = Math.min(W - rx, Math.ceil(Math.abs(m.x1 - m.x0) * S)); rh = Math.min(H - ry, Math.ceil(Math.abs(m.y1 - m.y0) * S)); }
   if (rw < 2 || rh < 2) return; const fl = muCv(rw, rh); fl.getContext('2d').drawImage(L.cv, rx, ry, rw, rh, 0, 0, rw, rh); X.clearRect(rx, ry, rw, rh);
   MUFLOAT = {L, cv: fl, x: rx, y: ry, x0: rx, y0: ry}; MU.drag = {k: 'float', p0: P, before}; muDraw(); return; } } }
function muPointerMove(ev) { const cv = muQ('#mucv'); if (MU.ptr.has(ev.pointerId)) MU.ptr.set(ev.pointerId, {x: ev.clientX, y: ev.clientY});
 if (MU.pinch && MU.ptr.size >= 2) { const [a, b] = [...MU.ptr.values()], r = cv.getBoundingClientRect(), d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2, P = MU.pinch, k = muClamp(P.v.k * d / P.d, .3, 30);
  const fx = (P.cx - r.left - P.v.x) / P.v.k, fy = (P.cy - r.top - P.v.y) / P.v.k; MU.view = {k, x: cx - r.left - fx * k, y: cy - r.top - fy * k}; MU.zoomPre = null; muDraw(); return; }
 const P = muFigPt(ev); MU.cursor = P; const D = MU.drag; if (!D) { if (['brush', 'erase', 'smudge'].includes(MU.tool)) muDraw(true); return; }
 if (D.k === 'pan') { MU.view = {...D.v, x: D.v.x + ev.clientX - D.x, y: D.v.y + ev.clientY - D.y}; MU.zoomPre = null; muDraw(); return; }
 if (D.k === 'stroke') { const evs = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [ev]; for (const e of evs.length ? evs : [ev]) muStrokeMove(muFigPt(e), e.pointerType === 'pen' ? (e.pressure || .5) : 1); return; }
 if (D.k === 'marq') { MU.marq.x1 = P[0]; MU.marq.y1 = P[1]; muDraw(); return; }
 const L = muActL(); if (!L) return;
 if (D.k === 'elmove') { if (!D.pushed) { if (Math.hypot(P[0] - D.p0[0], P[1] - D.p0[1]) < .8) return; muState(); D.pushed = 1; } const sgn = 1; L.el.dx = D.el0.dx + (P[0] - D.p0[0]) * sgn; L.el.dy = D.el0.dy + (P[1] - D.p0[1]); L.edirty = true; muDraw(); muElPanelSync(); return; }
 if (D.k === 'sc') { const d = Math.hypot(P[0] - D.A[0], P[1] - D.A[1]); L.el.sc = muClamp(D.el0.sc * d / Math.max(4, D.d0), .2, 5); L.edirty = true; muDraw(); muElPanelSync(); return; }
 if (D.k === 'rot') { const a = Math.atan2(P[1] - D.A[1], P[0] - D.A[0]); let r = D.el0.rot + (a - D.a0) * 180 / Math.PI; r = ((r + 540) % 360) - 180; if (Math.abs(r) < 3) r = 0; L.el.rot = r; L.edirty = true; muDraw(); muElPanelSync(); return; }
 if (D.k === 'float') { MUFLOAT.x = MUFLOAT.x0 + (P[0] - D.p0[0]) * MU.S; MUFLOAT.y = MUFLOAT.y0 + (P[1] - D.p0[1]) * MU.S; muDraw(); } }
function muPointerUp(ev) { MU.ptr.delete(ev.pointerId); if (MU.ptr.size < 2) MU.pinch = null; if (MU.ptr.size) return; const D = MU.drag; MU.drag = null;
 if (D && D.k === 'stroke') muStrokeEnd();
 if (D && D.k === 'marq') { const m = MU.marq; if (Math.abs(m.x1 - m.x0) < 2 || Math.abs(m.y1 - m.y0) < 2) MU.marq = null; else toast('Auswahl: mit „Verschieben“ ziehen, oder Radierer/Pinsel benutzen.'); muDraw(); }
 if (D && D.k === 'float') { const L = MUFLOAT.L; L.cv.getContext('2d').drawImage(MUFLOAT.cv, MUFLOAT.x, MUFLOAT.y); if (MU.marq) { const dx = (MUFLOAT.x - MUFLOAT.x0) / MU.S, dy = (MUFLOAT.y - MUFLOAT.y0) / MU.S; MU.marq = {x0: MU.marq.x0 + dx, y0: MU.marq.y0 + dy, x1: MU.marq.x1 + dx, y1: MU.marq.y1 + dy}; }
  MUFLOAT = null; muPush({k: 'paint', id: L.id, x: 0, y: 0, img: D.before}); L.dirty = true; muDraw(); }
 if (D && (['sc', 'rot'].includes(D.k) || D.pushed)) { MU.dirty = true; muElPanelSync(); muBar(); } }
function muElCenter(L) { const bb = muElBox(L); return bb ? [(bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2] : [0, 0]; }
/* Antippen: oberste sichtbare Ebene mit Farbe unter dem Finger */
function muHit(P) { const [bx, by] = muBox(), S = MU.S, x = Math.round((P[0] - bx) * S), y = Math.round((P[1] - by) * S); if (x < 0 || y < 0 || x >= muW() || y >= muH()) return null;
 for (let i = MU.layers.length - 1; i >= 0; i--) { const L = MU.layers[i]; if (!L.vis) continue; if (L.type === 'el' && L.edirty) muElRender(L); const d = L.cv.getContext('2d').getImageData(Math.max(0, x - 3), Math.max(0, y - 3), 7, 7).data; for (let k = 3; k < d.length; k += 4) if (d[k] > 25) return L; } return null; }
function muPick(P) { const [bx, by] = muBox(), S = MU.S; muComposite(); const d = MUCOMP.getContext('2d').getImageData(muClamp(Math.round((P[0] - bx) * S), 0, muW() - 1), muClamp(Math.round((P[1] - by) * S), 0, muH() - 1), 1, 1).data;
 if (!d[3]) return toast('Hier ist keine Farbe.'); muSetColor('#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join('')); MU.tool = 'brush'; muPanel(); toast('Farbe aufgenommen'); }

/* ---------- Farbe ---------- */
function muSetColor(c) { MU.color = c; MU.recent = [c, ...MU.recent.filter(x => x !== c)].slice(0, 10); try { localStorage.setItem('nf-mu-rec', JSON.stringify(MU.recent)); } catch (e) {}
 const L = muActL(); if (L && L.type === 'el' && MU.tool !== 'brush') { muState(); L.el[MU.elC || 'c1'] = c; if (L.el.type === 'img') L.el.tint = 1; L.edirty = true; muDraw(); } }

/* ---------- Speicher (Paletten, Looks, eigene Grafiken) ---------- */
async function muStoreGet(k) { try { if (LOCAL) return (await kvGet('mu:' + k)) || null; const s = await fbDb.doc('studio/data/mu/' + k).get(); return s.exists ? s.data().v : null; } catch (e) { return null; } }
async function muStorePut(k, v) { if (LOCAL) return kvPut('mu:' + k, v); return fbDb.doc('studio/data/mu/' + k).set({v, ts: Date.now()}); }
const MUIMG = {};
const MUTINT = new Map();
function muTint(im, c) { const k = (im.src || '').slice(-60) + c; if (MUTINT.has(k)) return MUTINT.get(k); const t = document.createElement('canvas'); t.width = im.naturalWidth || im.width; t.height = im.naturalHeight || im.height; const x = t.getContext('2d');
 x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = c; x.globalAlpha = .9; x.fillRect(0, 0, t.width, t.height); if (MUTINT.size > 60) MUTINT.clear(); MUTINT.set(k, t); return t; }
async function muImgLoad(id) { if (MUIMG[id]) return MUIMG[id]; const d = /^(\/|assets\/)/.test(id) ? id : await STORE.loadImg(id); if (!d) return null; return MUIMG[id] = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = d; }); }
let MUPALS = [], MULOOKS = [], MUASSETS = [];
async function muLibLoad() { [MUPALS, MULOOKS, MUASSETS] = await Promise.all(['pal', 'looks', 'assets'].map(k => muStoreGet(k).then(v => v || []))); for (const a of MUASSETS) muImgLoad(a.img).then(() => muPanel()); }

/* ---------- Projekt: neu, öffnen, speichern, Export ---------- */
function muNew() { MU.p = {id: uid('p'), name: '', k: 'gesicht', sub: 'makeup', g: MU.g, prompt: '', refs: [], versions: [], status: 'entwurf', ts: Date.now(), mu: {v: 1}}; MU.layers = [];
 const L = muNewPaint('Lidschatten'); MU.layers.push(L); MU.act = L.id; MU.undo = []; MU.redo = []; MU.dirty = false; MU.axOff = 0; MU.marq = null; }
async function muOpenProject(id) { const p = (ST.projects || []).find(x => x.id === id); if (!p) return; if (p.g && p.g !== MU.g) { MU.g = p.g; ST.g = p.g; await muFigPrep(); }
 MU.p = JSON.parse(JSON.stringify(p)); MU.layers = []; MU.undo = []; MU.redo = []; MU.axOff = (p.mu && p.mu.ax) || 0;
 const W = muW(), H = muH(), ld = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
 if (p.mu && p.mu.layers) for (const s of p.mu.layers) { const L = {...s, cv: muCv(W, H), dirty: false, edirty: true};
   if (s.type === 'paint' && s.img) { const d = await STORE.loadImg(s.img).catch(() => null), im = d ? await ld(d) : null; if (im) L.cv.getContext('2d').drawImage(im, 0, 0, W, H); }
   if (s.type === 'el' && s.el && s.el.type === 'img') await muImgLoad(s.el.src); MU.layers.push(L); }
 else { const v = (p.versions || []).slice(-1)[0]; const L = muNewPaint('Make-up'); if (v) { const d = await STORE.loadImg(v.img).catch(() => null), im = d ? await ld(d) : null; if (im) { const [bx, by] = muBox(); L.cv.getContext('2d').drawImage(im, -bx * MU.S, -by * MU.S, im.width * MU.S, im.height * MU.S); } } MU.layers.push(L); }
 if (!MU.layers.length) MU.layers.push(muNewPaint('Make-up')); MU.act = MU.layers[MU.layers.length - 1].id; MU.dirty = false; MU.list = false; muPanel(); muFit('gesicht'); toast('Make-up geöffnet'); }
/* Overlay in Avatar-Größe: alle Ebenen (mit Mischarten) über der Figur, dann „Farbe zu Alpha“ gegen die Figur → durchsichtige Ebene */
function muOverlayHi(only) { const W = muW(), H = muH(), save = MU.layers; if (only) MU.layers = [only]; muComposite(); MU.layers = save;
 const C = MUCOMP.getContext('2d').getImageData(0, 0, W, H), F = MUFIG.getContext('2d').getImageData(0, 0, W, H), c = C.data, f = F.data, o = new ImageData(W, H), od = o.data;
 for (let i = 0; i < c.length; i += 4) { if (!f[i + 3]) continue; let a = 0; for (let k = 0; k < 3; k++) { const cc = c[i + k], ff = f[i + k], d = cc - ff; if (Math.abs(d) < 1.5) continue; const ak = d > 0 ? d / Math.max(1, 255 - ff) : -d / Math.max(1, ff); if (ak > a) a = ak; }
  if (a < .012) continue; a = Math.min(1, a); for (let k = 0; k < 3; k++) od[i + k] = muClamp(f[i + k] + (c[i + k] - f[i + k]) / a, 0, 255); od[i + 3] = Math.round(a * 255 * (f[i + 3] / 255)); }
 const out = muCv(W, H); out.getContext('2d').putImageData(o, 0, 0); muComposite(); return out; }
function muOverlay(only) { const hi = muOverlayHi(only), c = muCv(FIG.W, FIG.H), [bx, by, bw, bh] = muBox(), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(hi, bx, by, bw, bh); return c; }
async function muSave(asNew) { if (!MU.p) return; const nm = muQ('#mu-name'); MU.p.name = (nm && nm.value.trim()) || MU.p.name || 'Make-up ' + new Date().toLocaleDateString('de-DE');
 if (asNew) { MU.p = {...MU.p, id: uid('p'), versions: [], name: MU.p.name + ' (Variante)', shop: undefined, status: 'entwurf'}; delete MU.p.shop; MU.layers.forEach(L => L.dirty = true); }
 toast('Wird gespeichert …'); try {
  const layers = []; for (const L of MU.layers) { const s = {id: L.id, name: L.name, type: L.type, vis: L.vis, op: L.op, blend: L.blend, sym: L.sym, lock: !!L.lock};
   if (L.type === 'paint') { if (L.dirty || !L.img) { L.img = await STORE.saveImg(L.cv.toDataURL('image/png')); L.dirty = false; } s.img = L.img; } else s.el = {...L.el}; layers.push(s); }
  const ov = muOverlay(), img = await STORE.saveImg(ov.toDataURL('image/png'));
  MU.p.mu = {v: 1, S: MU.S, box: muBox(), ax: MU.axOff, layers}; MU.p.versions = [...(MU.p.versions || []), {id: uid('v'), img, ts: Date.now(), g: MU.g, k: 'gesicht', sub: 'makeup', ok: true, mu: 1}]; MU.p.ts = Date.now();
  if (typeof meinOrdner === 'function') meinOrdner(MU.p);
  await STORE.saveProject(MU.p); const i = ST.projects.findIndex(x => x.id === MU.p.id); if (i >= 0) ST.projects[i] = JSON.parse(JSON.stringify(MU.p)); else ST.projects.push(JSON.parse(JSON.stringify(MU.p)));
  MU.dirty = false; muBar(); muListHTML(); toast('Gespeichert. Im Fashion-Studio unter Augen-Make-up kannst du es im Shop veröffentlichen.'); } catch (e) { toast('Speichern hat nicht geklappt: ' + (e.message || e)); } }
function muDownload(c, name) { c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000); }, 'image/png'); }
function muExport(k) { const n = (MU.p && MU.p.name || 'make-up').replace(/[^\wäöüÄÖÜß-]+/g, '-'), L = muActL();
 if (k === 'all') return muDownload(muOverlay(), n + '.png');
 if (k === 'hi') return muDownload(muOverlayHi(), n + '-hochaufgeloest.png');
 if (k === 'layer' && L) return muDownload(muOverlay(L), n + '-' + L.name.replace(/[^\wäöüÄÖÜß-]+/g, '-') + '.png');
 if (k === 'avatar') { const c = muCv(FIG.W, FIG.H), x = c.getContext('2d'); x.drawImage(MU.fig, 0, 0); x.drawImage(muOverlay(), 0, 0); return muDownload(c, n + '-mit-avatar.png'); } }
async function muLookSave() { const name = prompt('Name des Looks:', (MU.p && MU.p.name) || 'Mein Look'); if (!name) return; toast('Look wird gespeichert …');
 const layers = []; for (const L of MU.layers) { const s = {name: L.name, type: L.type, vis: L.vis, op: L.op, blend: L.blend, sym: L.sym}; if (L.type === 'paint') s.img = await STORE.saveImg(L.cv.toDataURL('image/png')); else s.el = {...L.el}; layers.push(s); }
 const t = muCv(120, 120), tx = t.getContext('2d'), [bx, by] = muBox(); muComposite(); tx.drawImage(MUCOMP, 0, 0, muW(), muW(), 0, 0, 120, 120);
 MULOOKS = [{id: uid('k'), name, g: MU.g, layers, th: t.toDataURL('image/jpeg', .8), ts: Date.now()}, ...MULOOKS]; await muStorePut('looks', MULOOKS); toast('Look gespeichert'); muPanel(); }
async function muLookApply(id) { const k = MULOOKS.find(x => x.id === id); if (!k) return; muState(); const W = muW(), H = muH();
 for (const s of k.layers) { const L = {...s, id: muId(), cv: muCv(W, H), dirty: true, edirty: true}; if (s.type === 'paint' && s.img) { const d = await STORE.loadImg(s.img).catch(() => null); if (d) { const im = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = d; }); if (im) L.cv.getContext('2d').drawImage(im, 0, 0, W, H); } } MU.layers.push(L); MU.act = L.id; }
 MU.dirty = true; muPanel(); muDraw(); toast('Look „' + k.name + '“ übernommen' + (k.g !== MU.g ? ' (für die andere Figur gespeichert, bitte prüfen)' : '')); }

/* ---------- Oberfläche ---------- */
const MU_TOOLS = [['brush', 'Pinsel', '<path d="M14.5 3.5l6 6-7.5 7.5-6-6z"/><path d="M7 11l-3.5 3.5a2.5 2.5 0 0 0 0 3.5l2.5 2.5a2.5 2.5 0 0 0 3.5 0L13 17"/>'], ['erase', 'Radierer', '<path d="M4 15l9-9 7 7-6 6H8z"/><path d="M9 20h11"/>'],
 ['smudge', 'Verwischen / Verblenden', '<path d="M8 21c0-3 2-4 2-7V6a2 2 0 0 1 4 0v5"/><path d="M14 11a2 2 0 0 1 4 0v3c0 4-2 7-6 7"/>'], ['pipette', 'Pipette', '<path d="M14 4l6 6-2 2-6-6z"/><path d="M13 7l-8 8v4h4l8-8"/>'],
 ['select', 'Auswahl: Element antippen oder Rahmen ziehen', '<path d="M4 4h4M4 4v4M20 4h-4M20 4v4M4 20h4M4 20v-4M20 20h-4M20 20v-4"/>'], ['move', 'Verschieben', '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>'],
 ['hand', 'Ansicht verschieben', '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V12M14 11.5V6a1.5 1.5 0 0 1 3 0v8c0 4-3 7-7 7-3 0-4.5-1.5-6-4l-2-3.5a1.5 1.5 0 0 1 2.5-1.5L8 15"/>']];
const muSvg = (p, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
function muShell() { let el = muQ('#mu'); if (el) return el; el = document.createElement('div'); el.id = 'mu'; el.className = 'mu'; el.hidden = true;
 el.innerHTML = `<aside class="mul" id="mul"></aside><div class="mutools" id="mutools"></div><section class="mumid"><canvas id="mucv"></canvas><div class="mubar" id="mubar"></div><div class="mulist" id="mulist" hidden></div></section><aside class="mur" id="mur"></aside>
  <input type="file" id="mu-imp" accept="image/png,image/svg+xml,image/webp,image/gif" hidden>`;
 muQ('#app').insertBefore(el, muQ('#toast')); const cv = el.querySelector('#mucv');
 cv.addEventListener('pointerdown', muPointerDown); cv.addEventListener('pointermove', muPointerMove); cv.addEventListener('pointerup', muPointerUp); cv.addEventListener('pointercancel', muPointerUp);
 cv.addEventListener('pointerleave', () => { MU.cursor = null; muDraw(true); });
 cv.addEventListener('wheel', ev => { ev.preventDefault(); const r = cv.getBoundingClientRect(); if (ev.ctrlKey || ev.metaKey || Math.abs(ev.deltaY) > 40 && !ev.deltaX) muZoom(Math.exp(-ev.deltaY * .0025), ev.clientX - r.left, ev.clientY - r.top); else { MU.view.x -= ev.deltaX; MU.view.y -= ev.deltaY; muDraw(); } }, {passive: false});
 el.addEventListener('click', muClick); el.addEventListener('input', muInput); el.addEventListener('change', muChange);
 el.querySelector('#mu-imp').addEventListener('change', muImport); addEventListener('resize', () => { if (MU.open) { muLayout(); muDraw(); } }); return el; }
function muLayout() { const el = muQ('#mu'), h = muQ('header.top'); if (el && h) el.style.top = h.getBoundingClientRect().bottom + 'px'; }
function muTools() { muQ('#mutools').innerHTML = MU_TOOLS.map(([k, n, p]) => `<button class="mutb${MU.tool === k ? ' on' : ''}" data-mut="${k}" title="${n}" aria-label="${n}">${muSvg(p)}</button>`).join('') + `<span class="musep"></span><button class="mutb" data-mua="lay+" title="Neue Malebene" aria-label="Neue Malebene">${muSvg('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>')}</button>`; }
function muBar() { const b = muQ('#mubar'); if (!b) return; b.innerHTML = `<button class="pill ico" data-mua="undo"${MU.undo.length ? '' : ' disabled'} title="Rückgängig">${muSvg('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', 20)}</button>
  <button class="pill ico" data-mua="redo"${MU.redo.length ? '' : ' disabled'} title="Wiederholen">${muSvg('<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>', 20)}</button><span class="musep2"></span>
  <button class="pill ico" data-mua="zo" title="Herauszoomen">${muSvg('<circle cx="11" cy="11" r="7"/><path d="M8 11h6M20 20l-4-4"/>', 20)}</button><span class="muz" id="mu-zoom"></span><button class="pill ico" data-mua="zi" title="Hineinzoomen">${muSvg('<circle cx="11" cy="11" r="7"/><path d="M8 11h6M11 8v6M20 20l-4-4"/>', 20)}</button>
  ${['gesicht', 'augen', 'lippen'].map(z => `<button class="pill${MU.zoomPre === z ? ' on' : ''}" data-muz="${z}">${{gesicht: 'Gesicht', augen: 'Augen', lippen: 'Lippen'}[z]}</button>`).join('')}<span class="musep2"></span>
  <button class="pill musym${MU.eyeProt ? ' on' : ''}" data-mua="eye" title="Augen schützen: ins Innere der Augen kommt kein Make-up">${muSvg('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>' + (MU.eyeProt ? '' : '<path d="M4 4l16 16"/>'), 18)} Augen ${MU.eyeProt ? 'geschützt' : 'frei'}</button>
  <button class="pill musym${MU.sym ? ' on' : ''}" data-mua="sym" title="Spiegeln: was du auf einer Gesichtshälfte malst, kommt gespiegelt auf die andere">${muSvg('<path d="M12 3v18"/><path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/>', 18)} Spiegel ${MU.sym ? 'an' : 'aus'}</button>
  <button class="pill musave" data-mua="save">${MU.dirty ? '● ' : ''}Speichern</button><button class="pill" data-mua="exp">Export</button>`; const z = muQ('#mu-zoom'); if (z) z.textContent = Math.round(MU.view.k * 100) + ' %'; }
/* Wimpern-Sticker (05.12.2026, Inaya: „wie bei PicsArt vorgefertigte Wimpern zum Draufsetzen, gratis aus dem Internet“). Dateien in assets/wimpern/,
   Herkunft und Lizenz in assets/wimpern/LIZENZEN.txt. f = Außenwinkel liegt in der Datei rechts (wird fürs linke Auge gedreht), w = Breite × Augenbreite, by = Unterkante (0–1). */
const MU_STK = [];
function muStkPlace(k) { const S = MU_STK.find(x => x.id === k); if (!S || !MU.p) return; muImgLoad(S.src).then(im => { if (!im) return toast('Sticker nicht gefunden');
 muState(); const E = muEye(0), L = muNewEl('img', {src: S.src, iw: Math.round(E.w * (S.w || 1.2)), stk: 1, by: S.by ?? .9, fx: !!S.f, mir: true, soft: 0, int: 1, c1: '#111111'}); L.name = S.n;
 muAddLayer(L, muActL()); MU.tool = 'select'; MU.tab = 'element'; muPanel(); muDraw(); toast(`„${S.n}“ sitzt auf beiden Augen. Ziehen, drehen, Größe über die Griffe, Farbe antippen = einfärben.`); }); }
function muLeft() { const c = MU.cat; const prods = MU_PROD[c] || [], els = (MU_CAT_EL[c] || []);
 let h = `<div class="mucats">${MU_CATS.map(([k, n, p]) => `<button class="mucat${c === k ? ' on' : ''}" data-mucat="${k}">${muSvg(p, 20)}<span>${n}</span></button>`).join('')}</div><div class="mulist2">`;
 if (prods.length) h += `<div class="muh">Produkte</div><div class="muprods">${prods.map(([k, n]) => `<button class="muprod${MU.prod === k ? ' on' : ''}" data-muprod="${k}">${n}</button>`).join('')}</div>`;
 if (c === 'augen' && MU_STK.length) h += `<div class="muh">Wimpern-Sticker</div><div class="muels mustks">${MU_STK.map(S => `<button class="muel" data-mustk="${S.id}" title="${esc(S.n)}"><img alt="" src="${S.src}"><span>${esc(S.n)}</span></button>`).join('')}</div>`;
 for (const ec of els) { const list = Object.entries(MU_EL).filter(([, d]) => d.cat === ec); h += `<div class="muh">${MU_ELCAT[ec]}</div><div class="muels">${list.map(([k, d]) => `<button class="muel" data-muel="${k}" title="${d.n}">${muElThumb(k)}<span>${d.n}</span></button>`).join('')}</div>`; }
 if (c === 'augen') h += `<div class="muh">Paletten</div><div class="mupals">${Object.entries(MU_PAL).filter(([k]) => !['haut', 'lippen'].includes(k)).map(([k, [n, cs]]) => `<button class="mupal${MU.pal === k ? ' on' : ''}" data-mupal="${k}"><span class="mupalc">${cs.map(x => `<i style="background:${x}"></i>`).join('')}</span>${n}</button>`).join('')}</div>`;
 if (c === 'eigene') h += `<div class="muh">Eigene Grafiken</div><p class="munote">PNG mit durchsichtigem Hintergrund oder SVG. Antippen legt sie aufs Gesicht, als Struktur werden sie zur Pinselstruktur.</p>
  <label class="mufld">Ablegen unter<select id="mu-impcat">${['wimpern', 'eyeliner', 'lidschatten', 'brauen', 'deko', 'textur'].map(k => `<option value="${k}">${k === 'textur' ? 'Pinselstruktur' : MU_ELCAT[k] || k}</option>`).join('')}</select></label>
  <button class="btn" data-mua="imp">Grafik importieren</button><div class="muels">${MUASSETS.map(a => `<button class="muel" data-muasset="${a.id}" title="${esc(a.name)}">${MUIMG[a.img] ? `<img alt="" src="${MUIMG[a.img].src}">` : '<i></i>'}<span>${esc(a.name)}</span><b data-muassetx="${a.id}" title="Entfernen">×</b></button>`).join('') || '<p class="munote">Noch keine.</p>'}</div>`;
 if (c === 'looks') h += `<div class="muh">Eigene Looks</div><button class="btn" data-mua="looksave">Aktuellen Look speichern</button><div class="muels">${MULOOKS.map(k => `<button class="muel" data-mulook="${k.id}" title="${esc(k.name)}"><img alt="" src="${k.th}"><span>${esc(k.name)}</span><b data-mulookx="${k.id}" title="Entfernen">×</b></button>`).join('') || '<p class="munote">Noch keine gespeichert.</p>'}</div>`;
 muQ('#mul').innerHTML = h + '</div>'; }
const MUTH = {};
function muElThumb(k) { if (MUTH[k + MU.g]) return `<img alt="" src="${MUTH[k + MU.g]}">`; if (!MUFIG) return '<i></i>'; const D = MU_EL[k], L = muNewEl(k, {c1: D.c1 || MU_PAL.purple[1][3], c2: D.c2 || MU_PAL.purple[1][1], mir: false}); muElRender(L);
 const A = muElAnchor(D, 0), [bx, by] = muBox(), S = MU.S, R = D.anchor === 'lips' ? 34 : D.anchor === 'center' ? 80 : 46, sx = (A[0] - bx - R) * S, sy = (A[1] - by - R) * S, c = muCv(96, 96), x = c.getContext('2d');
 x.drawImage(MUFIG, sx, sy, R * 2 * S, R * 2 * S, 0, 0, 96, 96); x.drawImage(L.cv, sx, sy, R * 2 * S, R * 2 * S, 0, 0, 96, 96); MUTH[k + MU.g] = c.toDataURL('image/jpeg', .82); return `<img alt="" src="${MUTH[k + MU.g]}">`; }
function muRight() { const L = muActL(), t = MU.tab, tabs = [['pinsel', 'Pinsel'], ['farbe', 'Farbe'], ['ebenen', 'Ebenen'], ...(L && L.type === 'el' ? [['element', 'Element']] : [])];
 let h = `<div class="mutabs">${tabs.map(([k, n]) => `<button class="${t === k ? 'on' : ''}" data-mutab="${k}">${n}</button>`).join('')}</div><div class="murb">`;
 if (t === 'pinsel') h += muBrushHTML(); else if (t === 'farbe') h += muColorHTML(); else if (t === 'ebenen') h += muLayersHTML(); else if (t === 'element') h += muElHTML();
 muQ('#mur').innerHTML = h + '</div>'; }
const muSl = (k, n, v, mn, mx, st, unit, attr = 'data-mub') => `<label class="musl"><span>${n}</span><input type="range" min="${mn}" max="${mx}" step="${st}" value="${v}" ${attr}="${k}"><b data-muv="${k}">${v}${unit}</b></label>`;
function muBrushHTML() { const kind = MU.tool === 'erase' ? 'erase' : MU.tool === 'smudge' ? 'smudge' : MU.brush, b = muB(kind);
 let h = `<div class="muh">Pinsel</div><div class="mubrs">${Object.entries(MU_BR).filter(([k]) => k !== 'erase').map(([k, d]) => `<button class="mubr${kind === k ? ' on' : ''}" data-mubr="${k}">${muBrIcon(k)}<span>${d.n}</span></button>`).join('')}</div>
  <div class="muh">${MU_BR[kind].n}${MU.tool === 'erase' ? '' : ` <i class="mudot" style="background:${MU.color}"></i>`}</div>
  ${muSl('s', 'Größe', b.s, .5, 120, .5, '')}${muSl('op', b.smudge ? 'Stärke' : 'Deckkraft', b.op, 1, 100, 1, ' %')}${b.smudge || b.lash ? '' : muSl('hd', 'Härte', b.hd, 0, 100, 1, ' %')}
  ${b.smudge || b.lash ? '' : muSl('fl', b.glit || b.streu ? 'Dichte' : 'Farbintensität', b.fl, 1, 100, 1, ' %')}${b.smudge || b.lash || b.glit || b.streu ? '' : muSl('bl', 'Weichzeichnung', b.bl, 0, 12, .5, '')}`;
 if (b.tex !== undefined) h += `<label class="mufld">Struktur<select data-mubs="tex">${Object.entries(MU_TEX).map(([k, n]) => `<option value="${k}"${b.tex === k ? ' selected' : ''}>${n}</option>`).join('')}${MUASSETS.filter(a => a.cat === 'textur').map(a => `<option value="img:${a.img}"${b.texImg === a.img ? ' selected' : ''}>${esc(a.name)}</option>`).join('')}</select></label>`;
 if (b.lash) h += `<label class="mufld">Wimpernform<select data-mubs="lash">${Object.entries(MU_LASHB).map(([k, n]) => `<option value="${k}"${b.lash === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label><p class="munote">Am Lidstrich entlang ziehen. Innen stehen die Wimpern fast gerade, nach außen werden sie schräger.</p>`;
 if (kind !== 'smudge') h += `<label class="mufld">Schablone<select data-mubs="sh">${Object.entries(MU_SH).map(([k, n]) => `<option value="${k}"${b.sh === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`;
 h += `<div class="murow2"><label class="muchk"><input type="checkbox" data-mubc="ps"${b.ps ? ' checked' : ''}> Stiftdruck: Größe</label><label class="muchk"><input type="checkbox" data-mubc="po"${b.po ? ' checked' : ''}> Stiftdruck: Deckkraft</label></div>
  ${muSl('stab', 'Stabilisator', Math.round(MU.stab * 100), 0, 90, 5, ' %', 'data-mug')}<button class="pill" data-mua="brreset">Pinsel zurücksetzen</button>`;
 return h; }
const MUBI = {};
function muBrIcon(k) { const key = k + JSON.stringify(muB(k)); if (MUBI[key]) return MUBI[key]; return MUBI[key] = muBrIcon0(k); }
function muBrIcon0(k) { const c = muCv(56, 32), x = c.getContext('2d'), b = muB(k); x.fillStyle = '#141416'; x.fillRect(0, 0, 56, 32);
 if (b.lash) { x.fillStyle = '#eee'; for (let i = 0; i < 8; i++) muHair(x, 8 + i * 5.5, 22, 0, -1, i > 3 ? 1 : -1, 9 + (i > 4 ? 3 : 0), .2 + i * .04, .35, .7); }
 else if (b.glit || b.streu) { const r = muRnd(k.length); for (let i = 0; i < 26; i++) { x.fillStyle = b.glit ? (r() < .5 ? '#fff' : '#d6c2ff') : '#c08a68'; x.beginPath(); x.arc(6 + r() * 44, 6 + r() * 20, b.glit ? .6 + r() * 1.2 : 1 + r(), 0, 7); x.fill(); } }
 else { const st = muStamp({...b, hd: b.smudge ? 0 : b.hd}, '#eeeeee'), w = b.smudge ? 6 : Math.max(2, Math.min(9, b.s / 4)); for (let i = 0; i < 40; i++) { const t = i / 39, px = 7 + t * 42, py = 16 + Math.sin(t * Math.PI * 2) * 6; x.globalAlpha = muClamp(b.fl / 100 * (b.smudge ? .4 : 1), .05, 1); x.drawImage(st, px - w, py - w, 2 * w, 2 * w); } }
 return `<img alt="" src="${c.toDataURL()}">`; }
function muColorHTML() { const pal = MU_PAL[MU.pal] || MU_PAL.nude, L = muActL(), elc = L && L.type === 'el';
 return `<div class="mucolnow"><i style="background:${MU.color}"></i><label class="mufld">HEX<input id="mu-hex" value="${MU.color}" maxlength="7" spellcheck="false" autocomplete="off"></label><label class="mucpick" title="Farbe frei wählen"><input type="color" id="mu-colin" value="${MU.color}"></label><button class="pill ico" data-mut="pipette" title="Pipette">${muSvg(MU_TOOLS[3][2], 18)}</button></div>
  ${elc ? `<p class="munote">Farbe wirkt auf das gewählte Element: <button class="pill${(MU.elC || 'c1') === 'c1' ? ' on' : ''}" data-muelc="c1">Farbe 1</button> <button class="pill${MU.elC === 'c2' ? ' on' : ''}" data-muelc="c2">Farbe 2</button></p>` : ''}
  <div class="muh">Palette</div><select class="musel" data-mupals="1">${Object.entries(MU_PAL).map(([k, [n]]) => `<option value="${k}"${MU.pal === k ? ' selected' : ''}>${n}</option>`).join('')}${MUPALS.map(p => `<option value="u:${p.id}"${MU.pal === 'u:' + p.id ? ' selected' : ''}>★ ${esc(p.name)}</option>`).join('')}</select>
  <div class="musw">${muPalCols().map(c => `<button class="${c === MU.color ? 'on' : ''}" data-mucol="${c}" style="background:${c}" title="${c}"></button>`).join('')}</div>
  ${MU.pal.startsWith('u:') ? `<div class="murow2"><button class="pill" data-mua="paladd">+ Aktuelle Farbe hinzufügen</button><button class="pill" data-mua="paldel">Palette löschen</button></div>` : ''}
  <button class="pill" data-mua="palnew">+ Eigene Palette anlegen</button>
  ${MU.recent.length ? `<div class="muh">Zuletzt benutzt</div><div class="musw">${MU.recent.map(c => `<button data-mucol="${c}" style="background:${c}" title="${c}"></button>`).join('')}</div>` : ''}
  <div class="muh">Hauttöne</div><div class="musw">${MU_PAL.haut[1].map(c => `<button data-mucol="${c}" style="background:${c}"></button>`).join('')}</div>`; }
function muPalCols() { if (MU.pal.startsWith('u:')) { const p = MUPALS.find(x => 'u:' + x.id === MU.pal); return p ? p.cols : []; } return (MU_PAL[MU.pal] || MU_PAL.nude)[1]; }
const MU_BLEND = {'source-over': 'Normal', multiply: 'Multiplizieren', screen: 'Negativ multiplizieren', overlay: 'Ineinanderkopieren', 'soft-light': 'Weiches Licht', color: 'Farbe'};
function muLayersHTML() { return `<div class="murow2"><button class="pill" data-mua="lay+">+ Malebene</button><span class="munote">Element-Ebenen entstehen beim Antippen einer fertigen Form links.</span></div>
 <div class="mulays">${MU.layers.slice().reverse().map(L => `<div class="mulay${L.id === MU.act ? ' on' : ''}" data-mulay="${L.id}">
  <button class="pill ico" data-mulvis="${L.id}" title="${L.vis ? 'Ausblenden' : 'Einblenden'}">${muSvg(L.vis ? '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.6"/>' : '<path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3.2 3.8M6.2 7.6C3.9 9.3 2.5 12 2.5 12s3.5 6 9.5 6a9.6 9.6 0 0 0 4-.9"/>', 18)}</button>
  <span class="mulayn"><b>${esc(L.name)}</b><small>${L.type === 'el' ? 'Element' : 'Malebene'} · ${Math.round(L.op * 100)} %${L.blend !== 'source-over' ? ' · ' + MU_BLEND[L.blend] : ''}${L.type === 'paint' && L.sym === false ? ' · ohne Spiegeln' : ''}${L.type === 'el' && L.el.mir === false && !MU_EL[L.el.type]?.nomir ? ' · ohne Spiegeln' : ''}</small></span>
  <span class="mulayb"><button class="pill ico" data-mulup="${L.id}" title="Nach oben">${muSvg('<path d="M12 19V5M6 11l6-6 6 6"/>', 16)}</button><button class="pill ico" data-muldn="${L.id}" title="Nach unten">${muSvg('<path d="M12 5v14M6 13l6 6 6-6"/>', 16)}</button></span></div>`).join('')}</div>
 ${muActL() ? muLayerOpts(muActL()) : ''}`; }
function muLayerOpts(L) { return `<div class="muh">Ebene „${esc(L.name)}“</div><label class="mufld">Name<input id="mu-lname" value="${esc(L.name)}" maxlength="40"></label>
 ${muSl('lop', 'Deckkraft', Math.round(L.op * 100), 0, 100, 1, ' %', 'data-mul')}<label class="mufld">Mischart<select data-mulb="1">${Object.entries(MU_BLEND).map(([k, n]) => `<option value="${k}"${L.blend === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
 ${L.type === 'paint' ? `<label class="muchk"><input type="checkbox" data-mulsym="1"${L.sym !== false ? ' checked' : ''}> Diese Ebene spiegeln (wenn „Spiegel an“)</label><label class="muchk"><input type="checkbox" data-mullock="1"${L.lock ? ' checked' : ''}> Sperren</label>` : ''}
 <div class="murow2"><button class="pill" data-mua="laydup">Duplizieren</button><button class="pill" data-mua="layreset">Zurücksetzen</button><button class="pill" data-mua="laymerge">Nach unten zusammenführen</button><button class="pill warn" data-mua="laydel">Löschen</button></div>`; }
function muElHTML() { const L = muActL(); if (!L || L.type !== 'el') return ''; const el = L.el, D = MU_EL[el.type] || {}, two = /^sh_|lp_gradient/.test(el.type);
 return `<div class="muh">${esc(L.name)}</div><div class="murow2"><button class="pill${(MU.elC || 'c1') === 'c1' ? ' on' : ''}" data-muelc="c1"><i class="mudot" style="background:${el.c1}"></i> Farbe${two ? ' 1' : ''}</button>${two ? `<button class="pill${MU.elC === 'c2' ? ' on' : ''}" data-muelc="c2"><i class="mudot" style="background:${el.c2}"></i> Farbe 2</button>` : ''}<label class="mucpick" title="Farbe frei wählen"><input type="color" id="mu-elcol" value="${el[MU.elC || 'c1']}"></label></div>
 <div class="musw">${muPalCols().map(c => `<button data-mucol="${c}" style="background:${c}"></button>`).join('')}</div>
 ${muSl('sc', 'Größe', Math.round(el.sc * 100), 20, 300, 1, ' %', 'data-mue')}${muSl('rot', 'Drehung', Math.round(el.rot), -180, 180, 1, '°', 'data-mue')}${muSl('op', 'Deckkraft', Math.round(L.op * 100), 0, 100, 1, ' %', 'data-mue')}
 ${muSl('int', 'Intensität', Math.round(el.int * 100), 5, 150, 1, ' %', 'data-mue')}${muSl('soft', 'Weichheit', el.soft, 0, 12, .1, '', 'data-mue')}
 ${/^(li_|la_|br_|fr_|gl_|mm_|dk_)/.test(el.type) || el.type === 'lp_liner' ? muSl('w', /^la_/.test(el.type) ? 'Dicke' : /^(fr_|gl_)/.test(el.type) ? 'Menge' : 'Breite', Math.round(el.w * 100), 20, 300, 1, ' %', 'data-mue') : ''}${/^la_/.test(el.type) ? muSl('ln', 'Länge', Math.round(el.ln * 100), 40, 220, 1, ' %', 'data-mue') : ''}
 ${el.type === 'img' ? muSl('iw', 'Breite', Math.round(el.iw || 40), 4, 200, 1, '', 'data-mue') + `<div class="murow2"><button class="pill" data-mua="elflip">Seitenverkehrt</button>${el.tint ? '<button class="pill" data-mua="eluntint">Originalfarbe</button>' : '<span class="munote">Farbe antippen = einfärben</span>'}</div>` : ''}
 <div class="murow2"><button class="pill ico" data-muen="0,-1" title="Hoch">↑</button><button class="pill ico" data-muen="0,1" title="Runter">↓</button><button class="pill ico" data-muen="-1,0" title="Links">←</button><button class="pill ico" data-muen="1,0" title="Rechts">→</button><span class="munote">Feinschieben (1 px)</span></div>
 ${D.nomir ? '' : `<label class="muchk"><input type="checkbox" data-muemir="1"${el.mir ? ' checked' : ''}> Auf der anderen Gesichtshälfte spiegeln</label>`}
 <div class="murow2"><button class="pill" data-mua="elreset">Lage zurücksetzen</button><button class="pill" data-mua="elpaint">In Malebene umwandeln</button></div>`; }
function muElPanelSync() { if (MU.tab !== 'element') return; const L = muActL(); if (!L || L.type !== 'el') return; for (const [k, v] of [['sc', Math.round(L.el.sc * 100)], ['rot', Math.round(L.el.rot)]]) { const i = document.querySelector(`[data-mue="${k}"]`), b = document.querySelector(`[data-muv="${k}"]`); if (i) i.value = v; if (b) b.textContent = v + (k === 'rot' ? '°' : ' %'); } }
function muPanel() { if (!MU.open) return; muTools(); muLeft(); muRight(); muBar(); muListHTML(); }
function muListHTML() { const el = muQ('#mulist'); if (!el) return; el.hidden = !MU.list; if (!MU.list) return; const ps = (ST.projects || []).filter(p => p.k === 'gesicht' && !p.del && (p.mu || (p.sub === 'makeup' && (p.versions || []).length)) && (p.g === MU.g || p.g === 'alle')).sort((a, b) => (b.ts || 0) - (a.ts || 0));
 el.innerHTML = `<div class="mulisth"><b>Make-up ${MU.g === 'mann' ? 'Mann' : 'Frau'}</b><button class="pill ico" data-mua="listx" title="Schließen">×</button></div><button class="go" data-mua="new">+ Neues Make-up</button>
  <div class="mulistg">${ps.map(p => `<button class="mulisti" data-muopen="${p.id}"><span class="mulistth" data-muth="${p.id}"></span><b>${esc(p.name || 'Ohne Namen')}</b><small>${p.mu ? 'Make-up-Studio' : 'aus dem Fashion-Studio'} · ${new Date(p.ts || 0).toLocaleDateString('de-DE')}</small></button>`).join('') || '<p class="munote">Noch keine Make-ups für diese Figur.</p>'}</div>`;
 for (const p of ps) { const v = (p.versions || []).slice(-1)[0]; if (!v) continue; STORE.loadImg(v.img).then(d => { if (!d) return; const s = el.querySelector(`[data-muth="${p.id}"]`); if (s) s.style.backgroundImage = `url("${d}")`; }).catch(() => {}); } }

/* ---------- Klicks und Eingaben ---------- */
async function muClick(e) { const t = e.target.closest('[data-mut],[data-mua],[data-mucat],[data-muprod],[data-muel],[data-mupal],[data-mutab],[data-mubr],[data-mucol],[data-mulay],[data-mulvis],[data-mulup],[data-muldn],[data-muelc],[data-muen],[data-muz],[data-muopen],[data-muasset],[data-muassetx],[data-mustk],[data-mulook],[data-mulookx]'); if (!t) return; const d = t.dataset;
 if (d.mulvis) { e.stopPropagation(); const L = MU.layers.find(l => l.id === d.mulvis); muState(); L.vis = !L.vis; muPanel(); return muDraw(); }
 if (d.mulup || d.muldn) { e.stopPropagation(); const id = d.mulup || d.muldn, i = MU.layers.findIndex(l => l.id === id), j = i + (d.mulup ? 1 : -1); if (j < 0 || j >= MU.layers.length) return; muState(); [MU.layers[i], MU.layers[j]] = [MU.layers[j], MU.layers[i]]; muPanel(); return muDraw(); }
 if (d.mustk) return muStkPlace(d.mustk);
 if (d.muassetx) { e.stopPropagation(); if (!confirm('Diese Grafik aus der Bibliothek entfernen?')) return; MUASSETS = MUASSETS.filter(a => a.id !== d.muassetx); await muStorePut('assets', MUASSETS); return muPanel(); }
 if (d.mulookx) { e.stopPropagation(); if (!confirm('Diesen Look löschen?')) return; MULOOKS = MULOOKS.filter(a => a.id !== d.mulookx); await muStorePut('looks', MULOOKS); return muPanel(); }
 if (d.mut) { MU.tool = d.mut; if (d.mut === 'brush' || d.mut === 'erase' || d.mut === 'smudge') MU.tab = 'pinsel'; if (d.mut !== 'select' && d.mut !== 'move') MU.marq = MU.marq && ['erase', 'brush'].includes(d.mut) ? MU.marq : null; muPanel(); return muDraw(); }
 if (d.mucat) { MU.cat = d.mucat; const p0 = (MU_PROD[d.mucat] || [])[0]; if (p0 && !(MU_PROD[d.mucat] || []).some(p => p[0] === MU.prod)) muProduct(p0[0], true); return muPanel(); }
 if (d.muprod) return muProduct(d.muprod);
 if (d.muel) return muPlaceEl(d.muel);
 if (d.mupal) { MU.pal = d.mupal; const cs = muPalCols(); if (cs.length) muSetColor(cs[Math.min(3, cs.length - 1)]); MU.tab = 'farbe'; return muPanel(); }
 if (d.mutab) { MU.tab = d.mutab; return muRight(); }
 if (d.mubr) { MU.brush = d.mubr; MU.tool = d.mubr === 'smudge' ? 'smudge' : 'brush'; if (d.mubr === 'smudge') MU.brush = MU.brush; muPanel(); return muDraw(); }
 if (d.mucol) { muSetColor(d.mucol); if (MU.tool === 'pipette' || MU.tool === 'erase') MU.tool = 'brush'; muPanel(); return muDraw(); }
 if (d.mulay && !e.target.closest('button')) { MU.act = d.mulay; MU.marq = null; const L = muActL(); if (L && L.type === 'el' && !['select', 'move'].includes(MU.tool)) MU.tool = 'select'; muPanel(); return muDraw(); }
 if (d.muelc) { MU.elC = d.muelc; return muRight(); }
 if (d.muen) { const L = muActL(); if (!L || L.type !== 'el') return; const [dx, dy] = d.muen.split(',').map(Number); muState(); L.el.dx += dx; L.el.dy += dy; L.edirty = true; return muDraw(); }
 if (d.muz) return muFit(d.muz);
 if (d.muopen) { if (MU.dirty && !confirm('Ungespeicherte Änderungen verwerfen?')) return; return muOpenProject(d.muopen); }
 if (d.muasset) { const a = MUASSETS.find(x => x.id === d.muasset); if (!a) return; if (a.cat === 'textur') { muBSet('texture', 'tex', 'puder'); muBSet('texture', 'texImg', a.img); MU.brush = 'texture'; MU.tool = 'brush'; MU.tab = 'pinsel'; toast('Als Struktur für den Texture Brush gesetzt'); return muPanel(); }
  const im = await muImgLoad(a.img); if (!im) return toast('Grafik nicht gefunden'); muState(); const L = muNewEl('img', {src: a.img, iw: a.cat === 'wimpern' || a.cat === 'eyeliner' ? 44 : 30, mir: a.cat !== 'deko'}); L.name = a.name;
  muAddLayer(L, muActL()); MU.tool = 'select'; MU.tab = 'element'; muPanel(); return muDraw(); }
 if (d.mulook) return muLookApply(d.mulook);
 const a = d.mua; if (!a) return; const L = muActL();
 if (a === 'undo') return muUndo(); if (a === 'redo') return muRedo(); if (a === 'zi') return muZoom(1.25); if (a === 'zo') return muZoom(.8);
 if (a === 'eye') { MU.eyeProt = !MU.eyeProt; try { localStorage.setItem('nf-mu-eye', MU.eyeProt ? '1' : '0'); } catch (e) {} MU.need = 1; muBar(); muDraw(); return toast(MU.eyeProt ? 'Augen geschützt: ins Augeninnere kommt kein Make-up' : 'Augen frei: du kannst auch ins Auge malen (z. B. Linsen, Glanz)'); }
 if (a === 'sym') { MU.sym = !MU.sym; muBar(); muDraw(); return toast(MU.sym ? 'Spiegel an: alles kommt gespiegelt auf die andere Gesichtshälfte' : 'Spiegel aus'); }
 if (a === 'save') return muSave(); if (a === 'exp') return muExpMenu(t); if (a === 'listx') { MU.list = false; return muListHTML(); }
 if (a === 'new') { if (MU.dirty && !confirm('Ungespeicherte Änderungen verwerfen?')) return; muNew(); MU.list = false; muPanel(); return muFit('gesicht'); }
 if (a === 'lay+') { muState(); const n = muNewPaint('Ebene ' + (MU.layers.length + 1)); muAddLayer(n, L); MU.tool = 'brush'; muPanel(); return muDraw(); }
 if (a === 'laydel' && L) { if (!confirm(`Ebene „${L.name}“ löschen?`)) return; muState(); MU.layers = MU.layers.filter(l => l !== L); MU.act = (MU.layers[MU.layers.length - 1] || {}).id; muPanel(); return muDraw(); }
 if (a === 'laydup' && L) { muState(); const n = {...L, id: muId(), name: L.name + ' Kopie', el: L.el ? {...L.el} : undefined, cv: muCv(muW(), muH()), dirty: true, edirty: true}; if (L.type === 'paint') n.cv.getContext('2d').drawImage(L.cv, 0, 0); muAddLayer(n, L); muPanel(); return muDraw(); }
 if (a === 'layreset' && L) { if (L.type === 'paint') { const X = L.cv.getContext('2d'); muPush({k: 'paint', id: L.id, x: 0, y: 0, img: X.getImageData(0, 0, muW(), muH())}); X.clearRect(0, 0, muW(), muH()); L.dirty = true; } else { muState(); Object.assign(L.el, {sc: 1, rot: 0, dx: 0, dy: 0, int: 1, op: 1, soft: (MU_EL[L.el.type] || {}).soft ?? 2, w: 1, ln: 1}); L.op = 1; L.edirty = true; } muPanel(); return muDraw(); }
 if (a === 'laymerge' && L) { const i = MU.layers.indexOf(L); if (i < 1) return toast('Darunter liegt keine Ebene.'); const B = MU.layers[i - 1]; if (B.type !== 'paint') return toast('Zusammenführen geht nur auf eine Malebene darunter.'); muState();
  const X = B.cv.getContext('2d'); muPush({k: 'paint', id: B.id, x: 0, y: 0, img: X.getImageData(0, 0, muW(), muH())}); if (L.type === 'el' && L.edirty) muElRender(L); X.globalAlpha = L.op; X.globalCompositeOperation = L.blend; X.drawImage(L.cv, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; B.dirty = true;
  MU.layers.splice(i, 1); MU.act = B.id; muPanel(); return muDraw(); }
 if ((a === 'elflip' || a === 'eluntint') && L && L.type === 'el') { muState(); if (a === 'elflip') L.el.fx = !L.el.fx; else L.el.tint = 0; L.edirty = true; muPanel(); return muDraw(); }
 if (a === 'elreset' && L && L.type === 'el') { muState(); Object.assign(L.el, {sc: 1, rot: 0, dx: 0, dy: 0}); L.edirty = true; muPanel(); return muDraw(); }
 if (a === 'elpaint' && L && L.type === 'el') { muState(); if (L.edirty) muElRender(L); L.type = 'paint'; L.sym = false; L.dirty = true; const c = muCv(muW(), muH()); c.getContext('2d').drawImage(L.cv, 0, 0); L.cv = c; delete L.el; MU.tab = 'ebenen'; MU.tool = 'brush'; muPanel(); return muDraw(); }
 if (a === 'brreset') { const k = MU.tool === 'erase' ? 'erase' : MU.tool === 'smudge' ? 'smudge' : MU.brush; delete MU_SET[k]; try { localStorage.setItem('nf-mu-br', JSON.stringify(MU_SET)); } catch (e2) {} return muRight(); }
 if (a === 'palnew') { const n = prompt('Name der Palette:', 'Meine Palette'); if (!n) return; const p = {id: uid('c'), name: n, cols: [MU.color]}; MUPALS.push(p); MU.pal = 'u:' + p.id; await muStorePut('pal', MUPALS); return muRight(); }
 if (a === 'paladd') { const p = MUPALS.find(x => 'u:' + x.id === MU.pal); if (!p) return; if (!p.cols.includes(MU.color)) p.cols.push(MU.color); await muStorePut('pal', MUPALS); return muRight(); }
 if (a === 'paldel') { if (!confirm('Diese Palette löschen?')) return; MUPALS = MUPALS.filter(x => 'u:' + x.id !== MU.pal); MU.pal = 'nude'; await muStorePut('pal', MUPALS); return muRight(); }
 if (a === 'imp') return muQ('#mu-imp').click(); if (a === 'looksave') return muLookSave();
 if (a === 'list') { MU.list = !MU.list; return muListHTML(); } if (a === 'saveas') return muSave(true);
 if (a.startsWith('ex:')) { muQ('#muexp') && muQ('#muexp').remove(); return muExport(a.slice(3)); } }
function muExpMenu(btn) { let m = muQ('#muexp'); if (m) return m.remove(); m = document.createElement('div'); m.id = 'muexp'; m.className = 'muexp';
 m.innerHTML = [['all', 'Ganzes Make-up (PNG, Avatar-Größe, durchsichtig)'], ['hi', 'Ganzes Make-up hochaufgelöst (nur Gesicht)'], ['layer', 'Gewählte Ebene / gewähltes Element'], ['avatar', 'Mit Avatar (PNG)']].map(([k, n]) => `<button class="pill" data-mua="ex:${k}">${n}</button>`).join('')
  + `<span class="musep2"></span><button class="pill" data-mua="saveas">Als neue Variante speichern</button><button class="pill" data-mua="list">Make-ups öffnen …</button>`;
 muQ('#mubar').appendChild(m); }
function muProduct(k, quiet) { let P = null; for (const c of Object.keys(MU_PROD)) for (const p of MU_PROD[c]) if (p[0] === k) P = p; if (!P) return; const [id, name, br, pal, over, blend] = P;
 MU.prod = id; MU.prodName = name; MU.prodBlend = blend; MU.brush = br; MU.tool = br === 'smudge' ? 'smudge' : 'brush'; MU.pal = pal; for (const [f, v] of Object.entries(over || {})) if (!(MU_SET[br] && f in MU_SET[br])) muBSet(br, f, v);
 const cs = muPalCols(); if (cs.length && !cs.includes(MU.color)) MU.color = cs[Math.min(2, cs.length - 1)];
 /* eigene Malebene je Produkt (z. B. „Rouge“), sonst neu anlegen */
 let L = MU.layers.find(l => l.type === 'paint' && l.name === name); if (!L && MU.p && !quiet) { muState(); L = muNewPaint(name, blend); muAddLayer(L, muActL()); } if (L) MU.act = L.id;
 MU.tab = 'pinsel'; if (!quiet) { muPanel(); muDraw(); } }
function muPlaceEl(k) { const D = MU_EL[k]; if (!D || !MU.p) return; muState(); const cs = muPalCols(), dark = cs[Math.min(4, cs.length - 1)] || MU.color, light = cs[1] || '#ffffff';
 const o = /^sh_/.test(k) ? {c1: D.c2 && k === 'sh_inner' ? D.c2 : MU.color, c2: k === 'sh_inner' ? '#ffffff' : light} : /^lp_/.test(k) ? (MU_PAL.lippen[1].includes(MU.color) || MU.pal === 'lippen' ? {c1: MU.color} : {}) : /^(bl_|ko_|hl_)/.test(k) ? {} : {};
 const L = muNewEl(k, o); muAddLayer(L, muActL()); MU.tool = 'select'; MU.tab = 'element'; MU.elC = 'c1'; muPanel(); muDraw(); toast(`„${D.n}“ liegt auf einer eigenen Ebene. Ziehen = verschieben, Griffe = Größe/Drehen.`); }
function muInput(e) { const t = e.target, d = t.dataset;
 if (d.mub) { const k = MU.tool === 'erase' ? 'erase' : MU.tool === 'smudge' ? 'smudge' : MU.brush, v = +t.value; muBSet(k, d.mub, v); const b = document.querySelector(`[data-muv="${d.mub}"]`); if (b) b.textContent = v + (['op', 'hd', 'fl'].includes(d.mub) ? ' %' : ''); muDraw(); return; }
 if (d.mug) { MU.stab = +t.value / 100; const b = document.querySelector('[data-muv="stab"]'); if (b) b.textContent = t.value + ' %'; return; }
 const L = muActL();
 if (d.mul && L) { if (!MU.lop) { muState(); MU.lop = 1; } L.op = +t.value / 100; const b = document.querySelector('[data-muv="lop"]'); if (b) b.textContent = t.value + ' %'; return muDraw(); }
 if (d.mue && L && L.type === 'el') { if (!MU.lop) { muState(); MU.lop = 1; } const v = +t.value; if (d.mue === 'op') L.op = v / 100; else L.el[d.mue] = ['sc', 'int', 'w', 'ln'].includes(d.mue) ? v / 100 : v; L.edirty = true; const b = document.querySelector(`[data-muv="${d.mue}"]`); if (b) b.textContent = v + (d.mue === 'rot' ? '°' : ['soft', 'iw'].includes(d.mue) ? '' : ' %'); return muDraw(); }
 if (t.id === 'mu-hex') { const v = t.value.trim(); if (/^#?[0-9a-f]{6}$/i.test(v)) { muSetColor('#' + v.replace('#', '').toLowerCase()); const s = muQ('.mucolnow i'); if (s) s.style.background = MU.color; muDraw(); } return; }
 if (t.id === 'mu-colin') { muSetColor(t.value); const s = muQ('.mucolnow i'); if (s) s.style.background = t.value; const h = muQ('#mu-hex'); if (h) h.value = t.value; return muDraw(); }
 if (t.id === 'mu-elcol' && L && L.type === 'el') { if (!MU.lop) { muState(); MU.lop = 1; } L.el[MU.elC || 'c1'] = t.value; if (L.el.type === 'img') L.el.tint = 1; L.edirty = true; return muDraw(); }
 if (t.id === 'mu-lname' && L) { L.name = t.value; MU.dirty = true; } }
function muChange(e) { const t = e.target, d = t.dataset; MU.lop = 0; const L = muActL();
 if (d.mubs) { const k = MU.tool === 'erase' ? 'erase' : MU.tool === 'smudge' ? 'smudge' : MU.brush; if (d.mubs === 'tex' && t.value.startsWith('img:')) { muBSet(k, 'tex', 'puder'); muBSet(k, 'texImg', t.value.slice(4)); muImgLoad(t.value.slice(4)); } else { muBSet(k, d.mubs, t.value); if (d.mubs === 'tex') muBSet(k, 'texImg', ''); } return muRight(); }
 if (d.mubc) { const k = MU.tool === 'erase' ? 'erase' : MU.tool === 'smudge' ? 'smudge' : MU.brush; muBSet(k, d.mubc, t.checked ? 1 : 0); return; }
 if (d.mupals) { MU.pal = t.value; const cs = muPalCols(); if (cs.length) muSetColor(cs[Math.min(3, cs.length - 1)]); return muRight(); }
 if (d.mulb && L) { muState(); L.blend = t.value; muPanel(); return muDraw(); }
 if (d.mulsym && L) { muState(); L.sym = t.checked; return muPanel(); }
 if (d.mullock && L) { L.lock = t.checked; return muPanel(); }
 if (d.muemir && L && L.type === 'el') { muState(); L.el.mir = t.checked; L.edirty = true; muPanel(); return muDraw(); }
 if (t.id === 'mu-lname') { muPanel(); }
 if (d.mue || d.mul) { muPanel(); } }
async function muImport(e) { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 4e6) return toast('Die Datei ist zu groß (höchstens 4 MB).');
 const url = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); }), im = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = url; }); if (!im) return toast('Das Bild ließ sich nicht öffnen.');
 const M = 1024, s = Math.min(1, M / Math.max(im.width || M, im.height || M)), c = muCv(Math.max(1, Math.round((im.width || M) * s)), Math.max(1, Math.round((im.height || M) * s))); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
 const id = await STORE.saveImg(c.toDataURL('image/png')), cat = (muQ('#mu-impcat') || {}).value || 'deko', name = f.name.replace(/\.[^.]+$/, '').slice(0, 30); await muImgLoad(id);
 MUASSETS.push({id: uid('a'), img: id, name, cat, ts: Date.now()}); await muStorePut('assets', MUASSETS); toast('Grafik gespeichert unter „Eigene“'); muPanel(); }

/* ---------- Öffnen / Schließen, Umschalter ---------- */
async function muOpen() { const el = muShell(); MU.open = true; document.body.classList.add('muon'); el.hidden = false; muLayout(); muModeSync();
 try { MU.recent = JSON.parse(localStorage.getItem('nf-mu-rec') || '[]'); } catch (e2) { MU.recent = []; }
 if (MU.g !== ST.g || !MUFIG) { MU.g = ST.g === 'mann' ? 'mann' : 'frau'; await muFigPrep(); for (const k in MUTH) delete MUTH[k]; }
 if (!MU.p) { muNew(); MU.list = true; } muLibLoad().then(() => muPanel()); muPanel(); requestAnimationFrame(() => muFit(MU.zoomPre || 'gesicht')); }
function muClose() { MU.open = false; document.body.classList.remove('muon'); const el = muQ('#mu'); if (el) el.hidden = true; muModeSync(); if (typeof draw === 'function') draw(); }
function muModeSync() { document.querySelectorAll('#mode button').forEach(b => b.classList.toggle('on', (b.dataset.mode === 'makeup') === MU.open)); }
async function muGender(g) { if (!MU.open || g === MU.g) return; if (MU.dirty && !confirm('Ungespeicherte Änderungen am Make-up verwerfen?')) return; MU.g = g; await muFigPrep(); for (const k in MUTH) delete MUTH[k]; muNew(); MU.list = true; muPanel(); muFit('gesicht'); }
(function muInit() { const h = muQ('header.top'); if (!h || muQ('#mode')) return; const s = document.createElement('div'); s.className = 'seg mode'; s.id = 'mode';
 s.innerHTML = '<button data-mode="fashion" class="on">Fashion</button><button data-mode="makeup">Make-up</button>'; h.insertBefore(s, muQ('#gender'));
 s.addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (!b) return; b.dataset.mode === 'makeup' ? muOpen() : muClose(); });
 muQ('#gender').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b && MU.open) setTimeout(() => muGender(b.dataset.g), 0); });
 document.addEventListener('keydown', e => { if (!MU.open) return; const tag = (e.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.stopImmediatePropagation(); return e.shiftKey ? muRedo() : muUndo(); }
  if (e.key === ' ') { MU.space = true; e.preventDefault(); } const k = MU.tool === 'erase' ? 'erase' : MU.tool === 'smudge' ? 'smudge' : MU.brush;
  if (e.key === '[' || e.key === ']') { const b = muB(k); muBSet(k, 's', muClamp(+(b.s * (e.key === ']' ? 1.15 : .87)).toFixed(1), .5, 120)); muRight(); muDraw(); }
  const map = {b: 'brush', e: 'erase', s: 'smudge', i: 'pipette', v: 'move', m: 'select', h: 'hand'}; if (map[e.key]) { MU.tool = map[e.key]; muPanel(); muDraw(); } }, true);
 document.addEventListener('keyup', e => { if (e.key === ' ') MU.space = false; }, true); })();
