/* Make-up-Studio als Malprogramm (05.12.2026, Inaya: „funktional so ein bisschen wie bei Krita, von den Pinseln und der Funktionalität her, so mäßig ein zweites Krita“).
   Eigene Umsetzung nach dem Prinzip solcher Programme, nichts übernommen: Werkzeugkasten links, Werkzeugleiste oben (Vorlage, Radiermodus, Alpha sperren,
   Mischmodus, Größe, Deckkraft, Fluss), rechts Farbwähler (Farbkreis, Vorder-/Hintergrundfarbe), Reiter (Farbe, Vorlagen, Pinsel-Editor, Werkzeug-Optionen,
   Make-up, Verlauf) und immer sichtbar die Ebenen. Pinsel-Engine mit Spitzen, Abstand, Lasieren/Aufbauen, Mischmodus, Struktur, Airbrush und Dynamik
   (Druck, Tempo, Langsam, Verlauf, Zufall, Neigung, Richtung → Größe, Deckkraft, Fluss, Drehung, Streuung, Farbe). Werkzeuge: Pinsel, Linie, Füllen,
   Verlauf, Farbe aufnehmen, Verschieben, Transformieren, Auswahl (Rechteck, Ellipse, Lasso, Zauberstab, ähnliche Farbe), Formen bearbeiten, Ansicht,
   Zoom, Drehen. Filter, Schnellpalette (Rechtsklick), Arbeitsfläche drehen und spiegeln, Tastenkürzel wie in Malprogrammen üblich.
   Läuft auf den Daten von makeup.js (Ebenen, Speichern, Export unverändert). Ersetzt dort: Oberfläche, Pinsel-Engine, Zeiger, Ansicht. */

const MK_OLD = {stamp1: muStamp1, left: muLeft, pd: muPointerDown, pm: muPointerMove, pu: muPointerUp, push: muPush, el: muElHTML, save: muSave, lib: muLibLoad};
let MKXF = null, MKPV = null, MKF = null, MKCLIP = null, MKU = [], MUACC = null;
const MK_LS = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
const MK_SS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
Object.assign(MU, {bg: '#ffffff', erase: false, smooth: MK_LS('nf-mk-sm', 'einfach'), pcurve: MK_LS('nf-mk-pc', 'lin'), touchPan: MK_LS('nf-mk-tp', true), fav: MK_LS('nf-mk-fav', ['soft', 'hard', 'shadow', 'liner', 'lip', 'blush', 'smudge', 'k_ink', 'k_pencil', 'k_rad_weich']),
 selM: null, selEdge: null, selMode: 'neu', selFeather: 0, tol: 18, wandSrc: 'alle', fillSrc: 'alle', fillSel: false, fillGrow: 1, fillOp: 100, gradT: 'linear', gradK: 'fg', gradOp: 100, gradRev: false,
 pickSrc: 'bild', pickBack: false, xfKeep: true, prevBrush: 'hard', hsv: [270, .55, .55], hsvFor: '', presGrp: 'makeup', presQ: '', open2: {}});
MU.view.r = MU.view.r || 0; MU.view.m = MU.view.m || 1;

/* ---------- Pinsel-Vorlagen ---------- */
const MK_GRP = {makeup: 'Make-up', malen: 'Malen', skizze: 'Skizze', tinte: 'Tinte', fx: 'Effekte', misch: 'Verwischen', rad: 'Radierer', eigen: 'Eigene'};
const MK_SENS = {druck: 'Druck', tempo: 'Tempo', langsam: 'Langsam', verlauf: 'Verlauf', zufall: 'Zufall', neigung: 'Neigung', richtung: 'Richtung'};
const MK_CUR = {lin: 'Gerade', weich: 'Weich', hart: 'Hart', umk: 'Umgekehrt'};
const MK_TIPS = {rund: 'Rund', eckig: 'Eckig', fleck: 'Fleck', borsten: 'Borsten', spray: 'Spray', stern: 'Stern', herz: 'Herz'};
const MK_BLEND = {'source-over': 'Normal', multiply: 'Multiplizieren', screen: 'Aufhellen (Screen)', overlay: 'Überlagern', 'soft-light': 'Weiches Licht', 'hard-light': 'Hartes Licht',
 darken: 'Abdunkeln', lighten: 'Aufhellen', 'color-dodge': 'Farbig abwedeln', 'color-burn': 'Farbig nachbelichten', difference: 'Differenz', exclusion: 'Ausschluss', hue: 'Farbton', saturation: 'Sättigung', color: 'Farbe', luminosity: 'Helligkeit'};
Object.assign(MU_BLEND, MK_BLEND);
const dz = (on, sens, o = {}) => ({on: on ? 1 : 0, sens, cur: 'lin', min: 0, ...o});
const MK_DEF = {s: 10, op: 100, fl: 100, hd: 50, ratio: 1, ang: 0, sp: .1, tip: 'rund', mode: 'wash', bm: 'source-over', bl: 0, sh: 'aus', fade: 150, airR: 40,
 dyn: {size: dz(0, ['druck']), op: dz(0, ['druck']), fl: dz(0, ['druck']), rot: dz(0, ['richtung'], {amt: 180}), scat: dz(0, ['zufall'], {amt: 1}), col: dz(0, ['zufall'], {h: 0, sat: 0, v: 0})},
 tex: {on: 0, pat: 'puder', st: 60, sc: 1, img: ''}};
const MK_PR = {
 k_basic: {n: 'Rund hart', grp: 'malen', s: 8, hd: 92, sp: .07, dyn: {size: dz(1, ['druck'], {min: .1})}},
 k_basic_op: {n: 'Rund, Druck = Deckkraft', grp: 'malen', s: 14, hd: 80, sp: .06, dyn: {op: dz(1, ['druck'])}},
 k_soft: {n: 'Weiches Airbrush', grp: 'malen', s: 44, hd: 0, fl: 8, sp: .05, air: 1, dyn: {fl: dz(1, ['druck'])}},
 k_schatten: {n: 'Schattieren (Multiplizieren)', grp: 'malen', s: 34, hd: 0, fl: 14, bm: 'multiply', sp: .06, dyn: {fl: dz(1, ['druck'], {min: .2})}},
 k_aquarell: {n: 'Aquarell', grp: 'malen', s: 32, hd: 15, op: 70, fl: 20, bm: 'multiply', tip: 'fleck', sp: .12, tex: {on: 1, pat: 'schwamm', st: 40, sc: 1},
  dyn: {size: dz(1, ['druck'], {min: .5}), rot: dz(1, ['zufall'], {amt: 180}), scat: dz(1, ['zufall'], {amt: .12}), col: dz(1, ['zufall'], {h: 0, sat: 4, v: 6})}},
 k_borsten: {n: 'Borstenpinsel', grp: 'malen', s: 18, hd: 60, tip: 'borsten', fl: 70, sp: .05, dyn: {size: dz(1, ['druck'], {min: .4}), rot: dz(1, ['richtung'], {amt: 0})}},
 k_pencil: {n: 'Bleistift', grp: 'skizze', s: 2.4, hd: 80, op: 90, fl: 85, sp: .05, tex: {on: 1, pat: 'kreide', st: 55, sc: 1}, dyn: {size: dz(1, ['druck'], {min: .5}), op: dz(1, ['druck'], {min: .2})}},
 k_hb: {n: 'Graphit weich', grp: 'skizze', s: 6, hd: 40, op: 75, fl: 45, ratio: .7, sp: .06, tex: {on: 1, pat: 'kreide', st: 70, sc: 1}, dyn: {op: dz(1, ['druck']), rot: dz(1, ['richtung'], {amt: 0})}},
 k_kreide: {n: 'Pastellkreide', grp: 'skizze', s: 18, hd: 30, fl: 60, ratio: .6, sp: .08, tex: {on: 1, pat: 'kreide', st: 85, sc: 1}, dyn: {rot: dz(1, ['richtung'], {amt: 0}), fl: dz(1, ['druck'], {min: .3})}},
 k_ink: {n: 'Tintenstift', grp: 'tinte', s: 3, hd: 95, sp: .04, dyn: {size: dz(1, ['druck'], {cur: 'weich', min: .05})}},
 k_ink_tempo: {n: 'Tusche (schnell = dünn)', grp: 'tinte', s: 6, hd: 95, sp: .04, dyn: {size: dz(1, ['druck', 'langsam'], {min: .1})}},
 k_marker: {n: 'Marker (keilförmig)', grp: 'tinte', s: 12, hd: 75, ratio: .3, ang: 45, op: 80, bm: 'multiply', sp: .04},
 k_fein: {n: 'Feinliner', grp: 'tinte', s: 1.4, hd: 100, sp: .03},
 k_spray: {n: 'Spraydose', grp: 'fx', s: 44, hd: 50, tip: 'spray', fl: 55, sp: .3, air: 1, dyn: {rot: dz(1, ['zufall'], {amt: 180})}},
 k_sterne: {n: 'Funkelsterne', grp: 'fx', s: 10, tip: 'stern', hd: 90, sp: 1.6, dyn: {size: dz(1, ['zufall'], {min: .3}), rot: dz(1, ['zufall'], {amt: 180}), scat: dz(1, ['zufall'], {amt: 1.4}), col: dz(1, ['zufall'], {h: 0, sat: 0, v: 25})}},
 k_herzen: {n: 'Herzchen', grp: 'fx', s: 8, tip: 'herz', hd: 90, sp: 1.8, dyn: {size: dz(1, ['zufall'], {min: .5}), rot: dz(1, ['zufall'], {amt: 25}), scat: dz(1, ['zufall'], {amt: 1})}},
 k_glanz: {n: 'Glanzlicht', grp: 'fx', s: 12, hd: 0, fl: 22, bm: 'screen', sp: .06, dyn: {fl: dz(1, ['druck'])}},
 k_misch_weich: {n: 'Verblenden weich', grp: 'misch', s: 30, op: 35, hd: 0, fl: 60, sp: .12, smudge: 1, ps: 1, po: 1},
 k_misch_stark: {n: 'Verwischen stark', grp: 'misch', s: 14, op: 80, hd: 0, fl: 60, sp: .1, smudge: 1, ps: 1, po: 1},
 k_rad_hart: {n: 'Radierer hart', grp: 'rad', s: 10, hd: 95, sp: .06, eraser: 1, dyn: {size: dz(1, ['druck'], {min: .3})}},
 k_rad_weich: {n: 'Radierer weich', grp: 'rad', s: 36, hd: 0, fl: 30, sp: .06, eraser: 1, dyn: {fl: dz(1, ['druck'])}}};
for (const [k, g] of Object.entries({soft: 'makeup', hard: 'makeup', air: 'makeup', shadow: 'makeup', liner: 'makeup', lip: 'makeup', blush: 'makeup', detail: 'makeup', glitter: 'makeup', texture: 'makeup', lash: 'makeup', freckle: 'makeup', smudge: 'misch', erase: 'rad'}))
 if (MU_BR[k]) MU_BR[k].grp = g;
if (MU_BR.erase) MU_BR.erase.eraser = 1;
const mkPresetRaw = k => MK_PR[k] || MU_BR[k] || MKU.find(p => p.id === k) || null;
const mkAllPresets = () => [...Object.keys(MU_BR).map(k => [k, MU_BR[k]]), ...Object.entries(MK_PR), ...MKU.map(p => [p.id, p])];
function mkConv(b) { const d = JSON.parse(JSON.stringify(MK_DEF)), o = {...d, ...b, dyn: {...d.dyn}, tex: {...d.tex}};
 for (const [k, v] of Object.entries(b.dyn || {})) o.dyn[k] = {...d.dyn[k], ...v};
 if (b.tex && typeof b.tex === 'object') o.tex = {...d.tex, ...b.tex}; else if (typeof b.tex === 'string' && b.tex) o.tex = {...d.tex, on: 1, pat: b.tex, st: 80, img: b.texImg || ''};
 if (b.ps !== undefined && !(b.dyn && b.dyn.size)) o.dyn.size = dz(b.ps, ['druck'], {min: .3});
 if (b.po !== undefined && !(b.dyn && b.dyn.fl)) o.dyn.fl = dz(b.po, ['druck'], {min: .25});
 if (b.ov && !(b.dyn && b.dyn.rot)) { o.ratio = b.ratio || .62; o.dyn.rot = dz(1, ['richtung'], {amt: 0}); }
 if (b.smudge || b.lash || b.glit || b.streu) o.tex = typeof b.tex === 'string' ? b.tex : '';
 return o; }
muB = k => mkConv({...(mkPresetRaw(k) || MU_BR.soft), ...(MU_SET[k] || {})});
function mkBSetPath(k, path, v) { const b = muB(k), ps = path.split('.'); if (ps.length === 1) return muBSet(k, path, v);
 const top = JSON.parse(JSON.stringify(b[ps[0]])); let o = top; for (let i = 1; i < ps.length - 1; i++) o = o[ps[i]]; o[ps[ps.length - 1]] = v; muBSet(k, ps[0], top); }
const mkSpecial = b => !!(b.smudge || b.lash || b.glit || b.streu);

/* ---------- Ansicht: drehen, spiegeln, zoomen ---------- */
const mkV = () => { const V = MU.view; if (V.r === undefined) V.r = 0; if (!V.m) V.m = 1; return V; };
function mkMat(V = mkV()) { const c = Math.cos(V.r), s = Math.sin(V.r), k = V.k, m = V.m; return [k * m * c, k * m * s, -k * s, k * c, V.x, V.y]; }
const mkF2S = (p, M = mkMat()) => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]];
function mkS2F(sx, sy, M = mkMat()) { const det = M[0] * M[3] - M[1] * M[2], x = sx - M[4], y = sy - M[5]; return [(M[3] * x - M[2] * y) / det, (-M[1] * x + M[0] * y) / det]; }
function mkPlace(F, sx, sy) { const V = mkV(), M = mkMat(V); V.x = sx - (M[0] * F[0] + M[2] * F[1]); V.y = sy - (M[1] * F[0] + M[3] * F[1]); }
const mkCvR = () => muQ('#mucv').getBoundingClientRect();
muFigPt = ev => { const r = mkCvR(); return mkS2F(ev.clientX - r.left, ev.clientY - r.top); };
muZoom = function (f, cx, cy) { const r = mkCvR(), V = mkV(); cx ??= r.width / 2; cy ??= r.height / 2; const F = mkS2F(cx, cy); V.k = muClamp(V.k * f, .3, 40); mkPlace(F, cx, cy); MU.zoomPre = null; muDraw(); muBar(); };
muFit = function (pre) { const cv = muQ('#mucv'); if (!cv) return; const r = cv.getBoundingClientRect(); let [bx, by, bw, bh] = muBox();
 if (pre === 'augen') { const E0 = muEye(0), E1 = muEye(1); bx = E0.o[0] - 26; bw = E1.o[0] - E0.o[0] + 52; by = E0.c[1] - 52; bh = 100; }
 else if (pre === 'lippen') { const L = MU_GEO[MU.g].lips, xs = L.map(p => p[0]), ys = L.map(p => p[1]); bx = Math.min(...xs) - 30; bw = Math.max(...xs) - Math.min(...xs) + 60; by = Math.min(...ys) - 26; bh = Math.max(...ys) - Math.min(...ys) + 52; }
 else if (pre === 'gesicht') { by += 10; bh = 280; }
 const V = mkV(); V.k = Math.min(r.width / bw, r.height / bh) * .92; mkPlace([bx + bw / 2, by + bh / 2], r.width / 2, r.height / 2); MU.zoomPre = pre; muDraw(); muBar(); };
function mkRotate(rad, abs) { const r = mkCvR(), V = mkV(), F = mkS2F(r.width / 2, r.height / 2); V.r = abs ? rad : V.r + rad; V.r = Math.atan2(Math.sin(V.r), Math.cos(V.r)); mkPlace(F, r.width / 2, r.height / 2); muDraw(); muBar(); }
function mkMirrorView() { const r = mkCvR(), V = mkV(), F = mkS2F(r.width / 2, r.height / 2); V.m *= -1; mkPlace(F, r.width / 2, r.height / 2); muDraw(); muBar(); toast(V.m < 0 ? 'Ansicht gespiegelt (nur zum Prüfen, das Bild bleibt gleich)' : 'Ansicht normal'); }
function mkZoom100() { const r = mkCvR(), V = mkV(), F = mkS2F(r.width / 2, r.height / 2); V.k = MU.S; mkPlace(F, r.width / 2, r.height / 2); muDraw(); muBar(); }

/* ---------- Farbe ---------- */
function mkHex2Hsv(h) { const [r, g, b] = muHex(h).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let hh = 0;
 if (d) { if (mx === r) hh = ((g - b) / d) % 6; else if (mx === g) hh = (b - r) / d + 2; else hh = (r - g) / d + 4; hh *= 60; if (hh < 0) hh += 360; } return [hh, mx ? d / mx : 0, mx]; }
function mkHsv2Hex(h, s, v) { h = ((h % 360) + 360) % 360; s = muClamp(s, 0, 1); v = muClamp(v, 0, 1); const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
 return '#' + [f(5), f(3), f(1)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join(''); }
function mkHsvSync() { if (MU.hsvFor === MU.color) return; const h = mkHex2Hsv(MU.color); if (h[1] < .01 || h[2] < .01) h[0] = MU.hsv[0]; MU.hsv = h; MU.hsvFor = MU.color; }
function mkSetFG(c, keep) { MU.color = c; MU.hsvFor = ''; if (!keep) muSetColor(c); mkHsvSync(); mkColorSync(); }
function mkJit(c, j) { const h = mkHex2Hsv(c); return mkHsv2Hex(Math.round((h[0] + j[0]) / 4) * 4, Math.round(muClamp(h[1] + j[1], 0, 1) * 33) / 33, Math.round(muClamp(h[2] + j[2], 0, 1) * 33) / 33); }
function mkWheelDraw(cv) { if (!cv) return; mkHsvSync(); const dpr = Math.min(2.5, devicePixelRatio || 1), S = cv.clientWidth || 180; if (cv.width !== Math.round(S * dpr)) { cv.width = Math.round(S * dpr); cv.height = Math.round(S * dpr); }
 const x = cv.getContext('2d'), R = S / 2, r1 = R - 2, r0 = R - 17, side = (r0 - 5) * Math.SQRT2, x0 = R - side / 2, [h, s, v] = MU.hsv; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, S, S);
 for (let a = 0; a < 360; a += 2) { x.beginPath(); x.strokeStyle = `hsl(${a},100%,50%)`; x.lineWidth = r1 - r0; x.arc(R, R, (r0 + r1) / 2, (a - 1.6 - 90) * Math.PI / 180, (a + 1.6 - 90) * Math.PI / 180); x.stroke(); }
 x.fillStyle = `hsl(${h},100%,50%)`; x.fillRect(x0, x0, side, side); let g = x.createLinearGradient(x0, 0, x0 + side, 0); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(x0, x0, side, side);
 g = x.createLinearGradient(0, x0, 0, x0 + side); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(x0, x0, side, side);
 const ha = (h - 90) * Math.PI / 180; x.lineWidth = 2; x.strokeStyle = '#fff'; x.beginPath(); x.arc(R + Math.cos(ha) * (r0 + r1) / 2, R + Math.sin(ha) * (r0 + r1) / 2, (r1 - r0) / 2 + 1, 0, 7); x.stroke();
 const mx = x0 + s * side, my = x0 + (1 - v) * side; x.strokeStyle = v > .55 && s < .5 ? '#000' : '#fff'; x.beginPath(); x.arc(mx, my, 6, 0, 7); x.stroke(); cv._g = {R, r0, r1, side, x0}; }
function mkWheelPtr(cv, ev, start) { const g = cv._g; if (!g) return; const r = cv.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top, d = Math.hypot(px - g.R, py - g.R);
 if (start) cv._mode = d >= g.r0 - 3 ? 'h' : 's';
 if (cv._mode === 'h') MU.hsv[0] = ((Math.atan2(py - g.R, px - g.R) * 180 / Math.PI + 90) + 360) % 360;
 else { MU.hsv[1] = muClamp((px - g.x0) / g.side, 0, 1); MU.hsv[2] = muClamp(1 - (py - g.x0) / g.side, 0, 1); }
 MU.color = mkHsv2Hex(...MU.hsv); MU.hsvFor = MU.color; document.querySelectorAll('canvas.mkwheel').forEach(mkWheelDraw); mkColorSync(true); }
function mkWheelWire(root) { (root || document).querySelectorAll('canvas.mkwheel').forEach(cv => { if (cv._w) return; cv._w = 1; mkWheelDraw(cv);
 cv.addEventListener('pointerdown', e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} cv._down = 1; mkWheelPtr(cv, e, true); });
 cv.addEventListener('pointermove', e => { if (cv._down) mkWheelPtr(cv, e); });
 const up = () => { if (!cv._down) return; cv._down = 0; muSetColor(MU.color); mkColorSync(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); }); }
function mkColorSync(live) { mkHsvSync(); document.querySelectorAll('.mkfg').forEach(e => e.style.background = MU.color); document.querySelectorAll('.mkbgc').forEach(e => e.style.background = MU.bg);
 document.querySelectorAll('input.mkhex').forEach(e => { if (document.activeElement !== e) e.value = MU.color; });
 for (const [k, v] of [['h', Math.round(MU.hsv[0])], ['s', Math.round(MU.hsv[1] * 100)], ['v', Math.round(MU.hsv[2] * 100)]]) { const i = muQ(`[data-mkhsv="${k}"]`), b = muQ(`[data-mkv="hsv${k}"]`); if (i && document.activeElement !== i) i.value = v; if (b) b.textContent = v + (k === 'h' ? '°' : ' %'); }
 if (!live) document.querySelectorAll('canvas.mkwheel').forEach(mkWheelDraw); muDraw(true); }

/* ---------- Pinselspitzen und Struktur ---------- */
const MKTIP = new Map(), MKTEX = new Map();
function mkTipMask(tip, hd) { const key = tip + '|' + Math.round(hd); if (MKTIP.has(key)) return MKTIP.get(key); const R = 64, N = R * 2, c = muCv(N, N), x = c.getContext('2d'), h = muClamp(hd / 100, 0, .99);
 const soft = (d, e) => d <= e ? 1 : d >= 1 ? 0 : (t => 1 - t * t * (3 - 2 * t))((d - e) / (1 - e));
 if (tip === 'stern' || tip === 'herz') { x.fillStyle = '#000'; x.translate(R, R); x.beginPath();
  if (tip === 'stern') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? R * .4 : R * .98; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } }
  else { x.moveTo(0, R * .9); x.bezierCurveTo(-R * 1.25, R * .05, -R * .65, -R * .95, 0, -R * .38); x.bezierCurveTo(R * .65, -R * .95, R * 1.25, R * .05, 0, R * .9); }
  x.closePath(); x.fill(); MKTIP.set(key, c); return c; }
 const im = x.createImageData(N, N), d = im.data, rnd = muRnd(tip.length * 31 + 5), dots = [];
 if (tip === 'borsten') for (let i = 0; i < 34; i++) { const a = rnd() * 6.283, rr = Math.sqrt(rnd()) * .78; dots.push([Math.cos(a) * rr, Math.sin(a) * rr, .09 + rnd() * .1, .5 + rnd() * .5]); }
 if (tip === 'spray') for (let i = 0; i < 90; i++) { const a = rnd() * 6.283, rr = Math.sqrt(rnd()) * .95; dots.push([Math.cos(a) * rr, Math.sin(a) * rr, .025 + rnd() * .035, .6 + rnd() * .4]); }
 const ph = [rnd() * 6, rnd() * 6, rnd() * 6];
 for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) { const nx = (xx + .5 - R) / R, ny = (y + .5 - R) / R; let a = 0;
  if (tip === 'rund') a = soft(Math.hypot(nx, ny), h);
  else if (tip === 'eckig') a = soft(Math.max(Math.abs(nx), Math.abs(ny)), h);
  else if (tip === 'fleck') { const an = Math.atan2(ny, nx), rad = .78 + .1 * Math.sin(an * 3 + ph[0]) + .07 * Math.sin(an * 5 + ph[1]) + .05 * Math.sin(an * 9 + ph[2]); a = soft(Math.hypot(nx, ny) / rad, h * .8) * (.75 + .25 * Math.sin(nx * 9 + ny * 7 + ph[0])); }
  else for (const [cx, cy, r, w] of dots) { const v = soft(Math.hypot(nx - cx, ny - cy) / r, Math.min(h, .9)) * w; if (v > a) a = v; }
  d[(y * N + xx) * 4 + 3] = Math.round(muClamp(a, 0, 1) * 255); }
 x.putImageData(im, 0, 0); MKTIP.set(key, c); return c; }
function mkTip(tip, hd, color) { const key = tip + '|' + Math.round(hd) + '|' + color; if (MKTIP.has(key)) return MKTIP.get(key); const m = mkTipMask(tip, hd), c = muCv(m.width, m.height), x = c.getContext('2d');
 x.drawImage(m, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); if (MKTIP.size > 400) { const k0 = [...MKTIP.keys()].find(k => k.split('|').length === 3); MKTIP.delete(k0); } MKTIP.set(key, c); return c; }
function mkDab(X, b, px, py, r, ang, a, color) { const tp = mkTip(b.tip || 'rund', b.hd, color); X.globalAlpha = a; X.save(); X.translate(px, py); if (ang) X.rotate(ang); if ((b.ratio || 1) !== 1) X.scale(1, b.ratio); X.drawImage(tp, -r, -r, 2 * r, 2 * r); X.restore(); X.globalAlpha = 1; }
function mkTexPat(x, t) { const key = `${t.pat}|${t.img}|${t.st}|${t.sc}`; let c = MKTEX.get(key);
 if (!c) { const src = t.img && MUIMG[t.img] ? MUIMG[t.img] : muNoise(t.pat || 'puder'), n = Math.max(16, Math.round(128 * (t.sc || 1))), base = muCv(n, n), bx = base.getContext('2d'); bx.drawImage(src, 0, 0, n, n);
  const id = bx.getImageData(0, 0, n, n), d = id.data, st = muClamp((t.st || 0) / 100, 0, 1); for (let i = 3; i < d.length; i += 4) { const lum = src === MUIMG[t.img] ? (d[i - 3] + d[i - 2] + d[i - 1]) / 765 * d[i] / 255 : d[i] / 255; d[i] = Math.round(255 * (1 - st * (1 - lum))); d[i - 3] = d[i - 2] = d[i - 1] = 0; }
  bx.putImageData(id, 0, 0); c = base; MKTEX.set(key, c); }
 return x.createPattern(c, 'repeat'); }

/* ---------- Dynamik ---------- */
function mkCur(v, c) { v = muClamp(v, 0, 1); return c === 'weich' ? 1 - (1 - v) * (1 - v) : c === 'hart' ? v * v : c === 'umk' ? 1 - v : v; }
function mkDyn(o, sv) { if (!o || !o.on) return 1; let v = 1; for (const s of o.sens || []) v *= mkCur(sv[s] ?? 1, o.cur); const mn = o.min || 0; return mn + (1 - mn) * v; }
function mkDynV(o, sv) { let v = 1; for (const s of o.sens || []) if (s !== 'richtung') v *= mkCur(sv[s] ?? 1, o.cur); return v; }
function mkDabCalc(b, sv, rnd, r0, dir, side) { const D = b.dyn || {}; let r = r0 * mkDyn(D.size, sv), a = (b.fl / 100) * mkDyn(D.fl, sv) * mkDyn(D.op, sv); if (b.mode === 'buildup') a *= b.op / 100;
 let ang = (b.ang || 0) * Math.PI / 180 * side;
 if (D.rot && D.rot.on) { const ss = D.rot.sens || []; if (ss.includes('richtung')) ang += dir; if (ss.some(s => s !== 'richtung')) ang += (mkDynV(D.rot, sv) - .5) * 2 * (D.rot.amt || 0) * Math.PI / 180 * side; }
 let ox = 0, oy = 0; if (D.scat && D.scat.on) { const k = (D.scat.amt || 1) * 2 * r * mkDynV(D.scat, sv); ox = (rnd() - .5) * 2 * k; oy = (rnd() - .5) * 2 * k; }
 let col = null; if (D.col && D.col.on && (D.col.h || D.col.sat || D.col.v)) { const v = mkDynV(D.col, sv); col = [(rnd() - .5) * 2 * (D.col.h || 0) * v, (rnd() - .5) * 2 * (D.col.sat || 0) / 100 * v, (rnd() - .5) * 2 * (D.col.v || 0) / 100 * v]; }
 return {r, a: muClamp(a, 0, 1), ang, ox, oy, col}; }
const mkPres = (e) => e.pointerType === 'pen' ? mkCur(e.pressure || .5, MU.pcurve) : 1;
const mkTilt = e => e.pointerType === 'pen' ? muClamp(1 - Math.hypot(e.tiltX || 0, e.tiltY || 0) / 70, 0, 1) : .5;
function mkSV(S, pres, dx, dy) { return {druck: pres, tempo: S.spd, langsam: 1 - S.spd, verlauf: muClamp(S.len / (S.b.fade || 150), 0, 1), zufall: S.rnd(), neigung: S.tilt ?? .5, richtung: (Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI)}; }

/* ---------- Pinsel-Engine ---------- */
muStamp1 = function (P, pres, dx, dy, side) { const S = MUST, b = S.b; if (mkSpecial(b)) return MK_OLD.stamp1(P, pres, dx, dy, side);
 const s = MU.S, [bx, by] = muBox(), sv = mkSV(S, pres, dx, dy), d = mkDabCalc(b, sv, S.rnd, Math.max(.35, b.s / 2) * s, Math.atan2(dy, dx), side);
 let r = d.r; if (b.taper && S.n < 6) r *= .4 + S.n * .1; r = Math.max(.3, r);
 const px = (P[0] - bx) * s + d.ox, py = (P[1] - by) * s + d.oy, color = S.er ? '#000000' : d.col ? mkJit(S.color, d.col) : S.color;
 mkDab(S.sx, b, px, py, r, d.ang, d.a, color); const B = S.box, e = r + 2; B[0] = Math.min(B[0], px - e); B[1] = Math.min(B[1], py - e); B[2] = Math.max(B[2], px + e); B[3] = Math.max(B[3], py + e); };
muStrokeStart = function (P, pres, o = {}) { let L = muActL();
 if (!L || L.type !== 'paint') { const nm = MU.prodName || 'Make-up'; L = MU.layers.find(l => l.type === 'paint' && l.name === nm) || null;
  if (!L) { muState(); L = muNewPaint(nm, MU.prodBlend); muAddLayer(L, muActL()); } MU.act = L.id; muPanel(); }
 if (L.lock) { toast('Diese Ebene ist gesperrt.'); return false; } if (!L.vis) { L.vis = true; muPanel(); }
 const b = muB(MU.brush), er = !b.smudge && (MU.erase || b.eraser || o.er), W = muW(), H = muH(), sc = muCv(W, H);
 MUST = {L, kind: er ? 'erase' : MU.brush, er, b, sc, sx: sc.getContext('2d'), before: L.cv.getContext('2d').getImageData(0, 0, W, H), last: P, raw: P, acc: null, len: 0, n: 0, box: [1e9, 1e9, -1e9, -1e9],
  rnd: muRnd(Date.now() & 0xffff), sm: P.slice(), lz: P.slice(), hist: [P], carry: b.smudge ? [null, null] : null, ax: muAxis(), color: MU.color, air: 0, pres, tilt: o.tilt ?? .5, spd: 0, t: performance.now(), nosm: !!o.nosm};
 const tool0 = MU.tool; if (er) MU.tool = 'erase'; muStampAt(P, pres, 0, 0); MU.tool = tool0;
 if (b.air) MUST.air = setInterval(() => { if (MUST && MUST.cur) { const t = MU.tool; if (MUST.er) MU.tool = 'erase'; muStampAt(MUST.cur, MUST.pres, 0, 0); MU.tool = t; muDraw(); } }, b.airR || 40);
 return true; };
muStrokeMove = function (P, pres, o = {}) { const S = MUST; if (!S) return; const now = o.t || performance.now(); if (o.tilt !== undefined) S.tilt = o.tilt; S.pres = pres;
 const dt = Math.max(1, now - S.t), dd = Math.hypot(P[0] - S.raw[0], P[1] - S.raw[1]) * MU.view.k; S.spd = S.spd * .75 + .25 * muClamp(dd / dt / 2.5, 0, 1); S.t = now; S.raw = P;
 let T = P; const st = MU.stab;
 if (!S.nosm && st > 0 && MU.smooth !== 'aus') {
  if (MU.smooth === 'gewichtet') { S.hist.push(P); const n = 2 + Math.round(st * 18); while (S.hist.length > n) S.hist.shift(); let sx = 0, sy = 0, w = 0; S.hist.forEach((q, i) => { const ww = i + 1; sx += q[0] * ww; sy += q[1] * ww; w += ww; }); T = [sx / w, sy / w]; }
  else if (MU.smooth === 'stabil') { const R = st * 28 / MU.view.k, d = Math.hypot(P[0] - S.lz[0], P[1] - S.lz[1]); if (d > R) { const k = (d - R) / d; S.lz = [S.lz[0] + (P[0] - S.lz[0]) * k, S.lz[1] + (P[1] - S.lz[1]) * k]; } T = S.lz.slice(); }
  else { const k = 1 - st * .9; S.sm = [S.sm[0] + (P[0] - S.sm[0]) * k, S.sm[1] + (P[1] - S.sm[1]) * k]; T = S.sm.slice(); } }
 const a = S.last, L = Math.hypot(T[0] - a[0], T[1] - a[1]); S.cur = T; if (L <= 0) return; const b = S.b, ux = (T[0] - a[0]) / L, uy = (T[1] - a[1]) / L;
 const gapOf = () => b.lash ? Math.max(1.4, b.s * .22) : b.glit || b.streu ? Math.max(1, b.s / 2 * b.sp) : Math.max(.2, b.s * mkDyn(b.dyn.size, mkSV(S, pres, ux, uy)) * b.sp);
 let gap = gapOf(), t = S.acc ?? gap; const tool0 = MU.tool; if (S.er) MU.tool = 'erase';
 while (t <= L) { muStampAt([a[0] + ux * t, a[1] + uy * t], pres, ux, uy); S.n++; S.len += gap; gap = gapOf(); t += gap; }
 MU.tool = tool0; S.acc = t - L; S.last = T; muDraw(); };
function mkStrokeMasked() { const S = MUST, b = S.b, sh = b.sh && b.sh !== 'aus' && !S.er ? muShMask(b.sh) : null, sel = MU.selM, tex = b.tex && b.tex.on && !mkSpecial(b);
 if (!sh && !sel && !tex) return S.sc; if (!S.mk) S.mk = muCv(S.sc.width, S.sc.height); const x = S.mk.getContext('2d'), W = S.mk.width, H = S.mk.height;
 x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); x.drawImage(S.sc, 0, 0); x.globalCompositeOperation = 'destination-in';
 if (sh) x.drawImage(sh, 0, 0); if (sel) x.drawImage(sel, 0, 0); if (tex) { x.fillStyle = mkTexPat(x, b.tex); x.fillRect(0, 0, W, H); } x.globalCompositeOperation = 'source-over'; return S.mk; }
const mkGco = (S) => S.er ? 'destination-out' : S.L.alock ? 'source-atop' : (S.b.bm || 'source-over');
muStrokePreview = function (t) { const S = MUST, b = S.b; if (b.smudge) return; t.globalAlpha = b.mode === 'buildup' ? 1 : b.op / 100; t.filter = b.bl ? `blur(${b.bl * MU.S * .5}px)` : 'none';
 t.globalCompositeOperation = mkGco(S); t.drawImage(mkStrokeMasked(), 0, 0); t.globalAlpha = 1; t.filter = 'none'; t.globalCompositeOperation = 'source-over'; };
muStrokeEnd = function () { const S = MUST; if (!S) return; if (S.air) clearInterval(S.air); const L = S.L, X = L.cv.getContext('2d');
 if (!S.b.smudge) { X.globalAlpha = S.b.mode === 'buildup' ? 1 : S.b.op / 100; X.filter = S.b.bl ? `blur(${S.b.bl * MU.S * .5}px)` : 'none'; X.globalCompositeOperation = mkGco(S); X.drawImage(mkStrokeMasked(), 0, 0); X.globalAlpha = 1; X.filter = 'none'; X.globalCompositeOperation = 'source-over'; }
 const B = S.box, pad = (S.b.bl || 0) * MU.S * 2 + 4, x0 = Math.max(0, Math.floor(B[0] - pad)), y0 = Math.max(0, Math.floor(B[1] - pad)), x1 = Math.min(L.cv.width, Math.ceil(B[2] + pad)), y1 = Math.min(L.cv.height, Math.ceil(B[3] + pad));
 if (x1 > x0 && y1 > y0) { const W = L.cv.width, img = new ImageData(x1 - x0, y1 - y0), sd = S.before.data, dd = img.data; for (let y = y0; y < y1; y++) dd.set(sd.subarray((y * W + x0) * 4, (y * W + x1) * 4), (y - y0) * (x1 - x0) * 4);
  MU.hn = (S.er ? 'Radieren: ' : '') + S.b.n; muPush({k: 'paint', id: L.id, x: x0, y: y0, img}); L.dirty = true; MU.dirty = true; }
 MUST = null; muDraw(); mkThumbsSoon(); };
muPush = function (a) { a.n = a.n || MU.hn || (a.k === 'paint' ? 'Malen' : 'Ebenen geändert'); MU.hn = null; MK_OLD.push(a); mkHistSoon(); };

/* ---------- Bild zusammensetzen ---------- */
muComposite = function () { const W = muW(), H = muH(); if (!MUCOMP || MUCOMP.width !== W || MUCOMP.height !== H) { MUCOMP = muCv(W, H); MUTMP = muCv(W, H); MUACC = muCv(W, H); }
 const c = MUCOMP.getContext('2d'), t = MUTMP.getContext('2d'), ac = MUACC.getContext('2d'); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, W, H); c.drawImage(MUFIG, 0, 0); ac.clearRect(0, 0, W, H);
 for (const L of MU.layers) { if (!L.vis) continue; if (L.type === 'el' && L.edirty) muElRender(L);
  t.globalCompositeOperation = 'source-over'; t.globalAlpha = 1; t.filter = 'none'; t.clearRect(0, 0, W, H); t.drawImage(L.cv, 0, 0);
  if (MKXF && MKXF.L === L) mkXfDraw(t);
  if (MUST && MUST.L === L) muStrokePreview(t);
  if (MKPV && MKPV.L === L) { t.globalAlpha = MKPV.op; t.globalCompositeOperation = MKPV.gco; t.drawImage(MKPV.cv, 0, 0); t.globalAlpha = 1; t.globalCompositeOperation = 'source-over'; }
  t.globalCompositeOperation = 'destination-in'; t.drawImage(MU.eyeProt && MUMASKE ? MUMASKE : MUMASK, 0, 0); if (L.clip) t.drawImage(MUACC, 0, 0); t.globalCompositeOperation = 'source-over';
  c.globalAlpha = L.op; c.globalCompositeOperation = L.blend; c.drawImage(MUTMP, 0, 0); ac.globalAlpha = L.op; ac.drawImage(MUTMP, 0, 0); ac.globalAlpha = 1; }
 c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; };
muRender = function () { MURAF = 0; const cv = muQ('#mucv'); if (!cv || !MU.open || !MUFIG) return; const r = cv.getBoundingClientRect(), dpr = Math.min(2.5, devicePixelRatio || 1);
 if (cv.width !== Math.round(r.width * dpr) || cv.height !== Math.round(r.height * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
 const x = cv.getContext('2d'), M = mkMat(), [bx, by, bw, bh] = muBox(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
 x.setTransform(dpr * M[0], dpr * M[1], dpr * M[2], dpr * M[3], dpr * M[4], dpr * M[5]); x.imageSmoothingQuality = 'high'; x.drawImage(MU.fig, 0, 0);
 if (MU.need || !MUCOMP || MUST || MKXF || MKPV) { muComposite(); MU.need = 0; } x.drawImage(MUCOMP, bx, by, bw, bh);
 if (MU.selEdge) { x.imageSmoothingEnabled = false; x.drawImage(MU.selEdge, bx, by, bw, bh); x.imageSmoothingEnabled = true; }
 x.setTransform(dpr, 0, 0, dpr, 0, 0); MU.hdl = null; const sc = p => mkF2S(p, M), line = (pts, close) => { x.beginPath(); pts.forEach((p, i) => { const q = sc(p); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); }); if (close) x.closePath(); };
 const ants = () => { x.lineWidth = 1; x.strokeStyle = '#000'; x.setLineDash([]); x.stroke(); x.strokeStyle = '#fff'; x.setLineDash([5, 4]); x.stroke(); x.setLineDash([]); };
 if (MU.sym && (MU.showAx || ['brush', 'line'].includes(MU.tool))) { const ax = muAxis(); line([[ax, by], [ax, by + bh]]); x.strokeStyle = 'rgba(185,156,255,.28)'; x.setLineDash([6, 6]); x.lineWidth = 1; x.stroke(); x.setLineDash([]); }
 const D = MU.drag;
 if (D && D.k === 'sel') { const a = D.a, b = D.b || a; if (D.t === 'rsel') line([a, [b[0], a[1]], b, [a[0], b[1]]], true); else if (D.t === 'esel') { const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, rx = Math.abs(b[0] - a[0]) / 2, ry = Math.abs(b[1] - a[1]) / 2, pts = []; for (let i = 0; i < 48; i++) pts.push([cx + Math.cos(i / 48 * 6.283) * rx, cy + Math.sin(i / 48 * 6.283) * ry]); line(pts, true); } else line(D.pts, false); ants(); }
 if (D && (D.k === 'line' || D.k === 'grad') && D.b) { line([D.a, D.b]); x.lineWidth = 3; x.strokeStyle = 'rgba(0,0,0,.6)'; x.stroke(); x.lineWidth = 1.5; x.strokeStyle = '#fff'; x.stroke(); for (const p of [D.a, D.b]) { const q = sc(p); x.beginPath(); x.arc(q[0], q[1], 5, 0, 7); x.fillStyle = '#fff'; x.fill(); } }
 if (MKXF) { const h = mkXfHandles(); line(h.box, true); ants(); for (const [hx, hy] of [...h.c, ...h.e]) { x.fillStyle = '#fff'; x.strokeStyle = '#141416'; x.lineWidth = 1.5; x.beginPath(); x.rect(hx - 6, hy - 6, 12, 12); x.fill(); x.stroke(); } x.beginPath(); x.arc(h.ctr[0], h.ctr[1], 4, 0, 7); x.strokeStyle = '#fff'; x.stroke(); }
 const L = muActL(); if (L && L.type === 'el' && MU.tool === 'elem') { const bb = muElBox(L); if (bb) { const P4 = [[bb[0], bb[1]], [bb[2], bb[1]], [bb[2], bb[3]], [bb[0], bb[3]]]; line(P4, true); x.strokeStyle = 'rgba(255,255,255,.85)'; x.setLineDash([4, 4]); x.stroke(); x.setLineDash([]);
  const s2 = P4.map(sc), top = [(s2[0][0] + s2[1][0]) / 2, (s2[0][1] + s2[1][1]) / 2], cen = sc([(bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2]), ux = top[0] - cen[0], uy = top[1] - cen[1], ul = Math.hypot(ux, uy) || 1, rot = [top[0] + ux / ul * 22, top[1] + uy / ul * 22];
  for (const [hx, hy] of [s2[2], rot]) { x.fillStyle = '#fff'; x.beginPath(); x.arc(hx, hy, 9, 0, 7); x.fill(); x.strokeStyle = '#141416'; x.stroke(); } x.beginPath(); x.moveTo(top[0], top[1]); x.lineTo(rot[0], rot[1]); x.strokeStyle = '#fff'; x.stroke(); MU.hdl = {sc: s2[2], rot}; } }
 if (MU.cursor && ['brush', 'line'].includes(MU.tool) && !MKXF) { const b = muB(MU.brush), [cx, cy] = sc(MU.cursor), rr = Math.max(2, b.s / 2 * MU.view.k), V = mkV(); x.save(); x.translate(cx, cy); x.rotate(V.r); x.scale(V.m, 1); x.rotate((b.ang || 0) * Math.PI / 180);
  x.beginPath(); if ((b.tip || 'rund') === 'eckig') x.rect(-rr, -rr * (b.ratio || 1), 2 * rr, 2 * rr * (b.ratio || 1)); else x.ellipse(0, 0, rr, rr * (b.ratio || 1), 0, 0, 7); x.lineWidth = 1; x.strokeStyle = 'rgba(0,0,0,.55)'; x.stroke(); x.beginPath(); if ((b.tip || 'rund') === 'eckig') x.rect(-rr + 1, -rr * (b.ratio || 1) + 1, 2 * rr - 2, 2 * rr * (b.ratio || 1) - 2); else x.ellipse(0, 0, Math.max(1, rr - 1), Math.max(1, rr * (b.ratio || 1) - 1), 0, 0, 7); x.strokeStyle = MU.erase || b.eraser ? 'rgba(255,140,150,.95)' : 'rgba(255,255,255,.85)'; x.stroke(); x.restore(); }
 mkBarLive(); };

/* ---------- Auswahl ---------- */
function mkMaskCanvas(m, W, H) { const c = muCv(W, H), x = c.getContext('2d'), id = x.createImageData(W, H), d = id.data; for (let i = 0; i < m.length; i++) if (m[i]) { const j = i * 4; d[j] = d[j + 1] = d[j + 2] = 255; d[j + 3] = m[i] === 1 ? 255 : m[i]; } x.putImageData(id, 0, 0); return c; }
function mkBlurAlpha(c, r) { if (r < .5) return c; const W = c.width, H = c.height, x = c.getContext('2d'), id = x.getImageData(0, 0, W, H), d = id.data, a = new Float32Array(W * H); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
 mkBox1(a, W, H, Math.round(r)); for (let i = 0; i < a.length; i++) { const j = i * 4; d[j] = d[j + 1] = d[j + 2] = 255; d[j + 3] = a[i]; } x.putImageData(id, 0, 0); return c; }
function mkBox1(a, W, H, r) { if (r < 1) return; const t = new Float32Array(a.length); for (let pass = 0; pass < 3; pass++) {
  for (let y = 0; y < H; y++) { let s = 0; const o = y * W; for (let x = -r; x <= r; x++) s += a[o + muClamp(x, 0, W - 1)]; for (let x = 0; x < W; x++) { t[o + x] = s / (2 * r + 1); s += a[o + Math.min(W - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; } }
  for (let x = 0; x < W; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[muClamp(y, 0, H - 1) * W + x]; for (let y = 0; y < H; y++) { a[y * W + x] = s / (2 * r + 1); s += t[Math.min(H - 1, y + r + 1) * W + x] - t[Math.max(0, y - r) * W + x]; } } } }
function mkSelApply(mask, mode) { const W = muW(), H = muH(); if (MU.selFeather > 0 && mask) mkBlurAlpha(mask, MU.selFeather * MU.S);
 if (!MU.selM || mode === 'neu') MU.selM = mode === 'minus' || mode === 'schnitt' ? (MU.selM && mode !== 'neu' ? MU.selM : null) : mask;
 else { const x = MU.selM.getContext('2d'); x.globalCompositeOperation = mode === 'plus' ? 'source-over' : mode === 'minus' ? 'destination-out' : 'destination-in'; x.drawImage(mask, 0, 0); x.globalCompositeOperation = 'source-over'; }
 if (mode === 'schnitt' && !MU.selM) MU.selM = null; mkSelEdge(); muDraw(); mkPanelSoft(); }
function mkSelEdge() { if (!MU.selM) { MU.selEdge = null; return; } const W = MU.selM.width, H = MU.selM.height, d = MU.selM.getContext('2d').getImageData(0, 0, W, H).data, e = new ImageData(W, H), ed = e.data; let any = 0;
 const inn = (x, y) => x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] >= 128;
 for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!inn(x, y)) continue; any = 1; if (inn(x - 1, y) && inn(x + 1, y) && inn(x, y - 1) && inn(x, y + 1)) continue; const j = (y * W + x) * 4; ed[j] = ed[j + 1] = ed[j + 2] = 255; ed[j + 3] = 255;
  for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) if (nx >= 0 && ny >= 0 && nx < W && ny < H && !inn(nx, ny)) { const k = (ny * W + nx) * 4; if (!ed[k + 3]) ed[k + 3] = 230; } }
 if (!any) { MU.selM = null; MU.selEdge = null; return; } const c = muCv(W, H); c.getContext('2d').putImageData(e, 0, 0); MU.selEdge = c; }
function mkSelShape(t, a, b, pts) { const W = muW(), H = muH(), c = muCv(W, H), x = c.getContext('2d'); muToLayer(x); x.fillStyle = '#fff'; x.beginPath();
 if (t === 'rsel') x.rect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
 else if (t === 'esel') x.ellipse((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) / 2, Math.abs(b[1] - a[1]) / 2, 0, 0, 7);
 else pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill(); return c; }
function mkSample(src) { const W = muW(), H = muH(); if (src === 'alle') { muComposite(); return MUCOMP.getContext('2d').getImageData(0, 0, W, H).data; } const L = muActL(); if (!L) return new Uint8ClampedArray(W * H * 4); if (L.type === 'el' && L.edirty) muElRender(L); return L.cv.getContext('2d').getImageData(0, 0, W, H).data; }
function mkFlood(d, W, H, x0, y0, tol, global) { const i0 = (y0 * W + x0) * 4, r0 = d[i0], g0 = d[i0 + 1], b0 = d[i0 + 2], a0 = d[i0 + 3], t = tol * 2.55, m = new Uint8Array(W * H);
 const ok = i => { const j = i * 4, a = d[j + 3], ca = Math.min(a, a0) / 255; return Math.max(Math.abs(a - a0), ca * Math.max(Math.abs(d[j] - r0), Math.abs(d[j + 1] - g0), Math.abs(d[j + 2] - b0))) <= t; };
 if (global) { for (let i = 0; i < m.length; i++) if (ok(i)) m[i] = 1; return m; }
 const st = [x0, y0]; while (st.length) { const y = st.pop(), x = st.pop(); let l = x; while (l >= 0 && !m[y * W + l] && ok(y * W + l)) l--; l++; let up = false, dn = false;
  for (let xx = l; xx < W && !m[y * W + xx] && ok(y * W + xx); xx++) { m[y * W + xx] = 1;
   if (y > 0) { const k = (y - 1) * W + xx; if (!m[k] && ok(k)) { if (!up) { st.push(xx, y - 1); up = true; } } else up = false; }
   if (y < H - 1) { const k = (y + 1) * W + xx; if (!m[k] && ok(k)) { if (!dn) { st.push(xx, y + 1); dn = true; } } else dn = false; } } }
 return m; }
const mkLP = P => { const [bx, by] = muBox(); return [Math.round((P[0] - bx) * MU.S), Math.round((P[1] - by) * MU.S)]; };
function mkWand(P, mode, global) { const W = muW(), H = muH(), [x, y] = mkLP(P); if (x < 0 || y < 0 || x >= W || y >= H) return; const m = mkFlood(mkSample(MU.wandSrc), W, H, x, y, MU.tol, global); mkSelApply(mkMaskCanvas(m, W, H), mode); }
function mkSelAll() { const c = muCv(muW(), muH()), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); MU.selM = c; mkSelEdge(); muDraw(); mkPanelSoft(); }
function mkSelNone() { MU.selM = null; MU.selEdge = null; muDraw(); mkPanelSoft(); }
function mkSelInvert() { const c = muCv(muW(), muH()), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); if (MU.selM) { x.globalCompositeOperation = 'destination-out'; x.drawImage(MU.selM, 0, 0); } MU.selM = c; mkSelEdge(); muDraw(); mkPanelSoft(); }
function mkSelGrow(px) { if (!MU.selM) return; const c = MU.selM, r = Math.abs(px) * MU.S; mkBlurAlpha(c, r); const x = c.getContext('2d'), id = x.getImageData(0, 0, c.width, c.height), d = id.data; for (let i = 3; i < d.length; i += 4) d[i] = px > 0 ? (d[i] > 8 ? 255 : 0) : (d[i] > 247 ? 255 : 0); x.putImageData(id, 0, 0); mkSelEdge(); muDraw(); }
function mkSelFromLayer() { const L = muActL(); if (!L) return; if (L.type === 'el' && L.edirty) muElRender(L); const c = muCv(muW(), muH()), x = c.getContext('2d'); x.drawImage(L.cv, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); MU.selM = c; mkSelEdge(); muDraw(); mkPanelSoft(); }
function mkBBox(c) { const W = c.width, H = c.height, d = c.getContext('2d').getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
 for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 2) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return x1 < 0 ? null : {x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1}; }
const mkPaintL = (msg = true) => { const L = muActL(); if (!L || L.type !== 'paint') { if (msg) toast('Das geht auf Malebenen. Wähle unten bei den Ebenen eine Malebene.'); return null; } if (L.lock) { if (msg) toast('Diese Ebene ist gesperrt.'); return null; } return L; };
function mkLayerOp(name, fn) { const L = mkPaintL(); if (!L) return; const X = L.cv.getContext('2d'), before = X.getImageData(0, 0, muW(), muH()); fn(L, X); MU.hn = name; muPush({k: 'paint', id: L.id, x: 0, y: 0, img: before}); L.dirty = true; muDraw(); mkThumbsSoon(); }
function mkClearSel() { mkLayerOp(MU.selM ? 'Auswahl leeren' : 'Ebene leeren', (L, X) => { if (MU.selM) { X.globalCompositeOperation = 'destination-out'; X.drawImage(MU.selM, 0, 0); X.globalCompositeOperation = 'source-over'; } else X.clearRect(0, 0, muW(), muH()); }); }
function mkFillSel(col) { mkLayerOp('Mit Farbe füllen', (L, X) => { const c = muCv(muW(), muH()), x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); if (MU.selM) { x.globalCompositeOperation = 'destination-in'; x.drawImage(MU.selM, 0, 0); } X.globalCompositeOperation = L.alock ? 'source-atop' : 'source-over'; X.drawImage(c, 0, 0); X.globalCompositeOperation = 'source-over'; }); }
function mkCopy(cut) { const L = muActL(); if (!L) return; if (L.type === 'el' && L.edirty) muElRender(L); const c = muCv(muW(), muH()), x = c.getContext('2d'); x.drawImage(L.cv, 0, 0); if (MU.selM) { x.globalCompositeOperation = 'destination-in'; x.drawImage(MU.selM, 0, 0); } MKCLIP = c; if (cut && L.type === 'paint') mkClearSel(); toast(cut ? 'Ausgeschnitten' : 'Kopiert'); }
function mkPaste() { if (!MKCLIP) return toast('Nichts kopiert.'); MU.hn = 'Einfügen'; muState(); const n = muNewPaint('Eingefügt'); n.cv.getContext('2d').drawImage(MKCLIP, 0, 0); n.sym = false; muAddLayer(n, muActL()); muPanel(); muDraw(); toast('Als neue Ebene eingefügt'); }
function mkSelToLayer() { const L = muActL(); if (!L) return; mkCopy(false); MU.hn = 'Auswahl in neue Ebene'; muState(); const n = muNewPaint(L.name + ' (Ausschnitt)'); n.cv.getContext('2d').drawImage(MKCLIP, 0, 0); n.sym = false; muAddLayer(n, L); muPanel(); muDraw(); }

/* ---------- Füllen und Verlauf ---------- */
function mkFill(P) { const L = mkPaintL(); if (!L) return; const W = muW(), H = muH(), [x, y] = mkLP(P); let mc;
 if (MU.fillSel && MU.selM) mc = MU.selM; else { if (x < 0 || y < 0 || x >= W || y >= H) return; mc = mkMaskCanvas(mkFlood(mkSample(MU.fillSrc), W, H, x, y, MU.tol, false), W, H); if (MU.fillGrow > 0) mkSelGrowC(mc, MU.fillGrow); if (MU.selM) { const mx = mc.getContext('2d'); mx.globalCompositeOperation = 'destination-in'; mx.drawImage(MU.selM, 0, 0); } }
 mkLayerOp('Füllen', (L2, X) => { const c = muCv(W, H), cx = c.getContext('2d'); cx.drawImage(mc, 0, 0); cx.globalCompositeOperation = 'source-in'; cx.fillStyle = MU.color; cx.fillRect(0, 0, W, H); X.globalAlpha = MU.fillOp / 100; X.globalCompositeOperation = L2.alock ? 'source-atop' : 'source-over'; X.drawImage(c, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; }); }
function mkSelGrowC(c, px) { const x = c.getContext('2d'), t = muCv(c.width, c.height), tx = t.getContext('2d'); for (let dx = -px; dx <= px; dx++) for (let dy = -px; dy <= px; dy++) tx.drawImage(c, dx, dy); x.drawImage(t, 0, 0); }
function mkGradCanvas(a, b) { const W = muW(), H = muH(), c = muCv(W, H), x = c.getContext('2d'); muToLayer(x); const fg = MU.color, bgc = MU.gradK === 'fgbg' ? MU.bg : muRgba(MU.color, 0); let c0 = muRgba(fg, 1), c1 = MU.gradK === 'fgbg' ? muRgba(bgc, 1) : bgc; if (MU.gradRev) [c0, c1] = [c1, c0];
 const len = Math.max(.5, Math.hypot(b[0] - a[0], b[1] - a[1])); let g;
 if (MU.gradT === 'radial') { g = x.createRadialGradient(a[0], a[1], 0, a[0], a[1], len); g.addColorStop(0, c0); g.addColorStop(1, c1); }
 else if (MU.gradT === 'spiegel') { g = x.createLinearGradient(2 * a[0] - b[0], 2 * a[1] - b[1], b[0], b[1]); g.addColorStop(0, c1); g.addColorStop(.5, c0); g.addColorStop(1, c1); }
 else { g = x.createLinearGradient(a[0], a[1], b[0], b[1]); g.addColorStop(0, c0); g.addColorStop(1, c1); }
 x.fillStyle = g; x.fillRect(-2000, -2000, 6000, 6000); x.setTransform(1, 0, 0, 1, 0, 0); if (MU.selM) { x.globalCompositeOperation = 'destination-in'; x.drawImage(MU.selM, 0, 0); } return c; }

/* ---------- Transformieren und Verschieben ---------- */
function mkXfBegin(quiet) { const L = muActL(); if (!L || L.type !== 'paint') { if (!quiet) toast('Transformieren geht auf Malebenen. Fertige Formen bearbeitest du mit dem Werkzeug „Formen bearbeiten“.'); return false; } if (L.lock) { toast('Diese Ebene ist gesperrt.'); return false; }
 const W = muW(), H = muH(), X = L.cv.getContext('2d'), before = X.getImageData(0, 0, W, H), tmp = muCv(W, H), tx = tmp.getContext('2d'); tx.drawImage(L.cv, 0, 0); if (MU.selM) { tx.globalCompositeOperation = 'destination-in'; tx.drawImage(MU.selM, 0, 0); }
 const bb = mkBBox(tmp); if (!bb) { if (!quiet) toast('Hier ist auf dieser Ebene nichts.'); return false; } const cv = muCv(bb.w, bb.h); cv.getContext('2d').drawImage(tmp, -bb.x, -bb.y);
 if (MU.selM) { X.globalCompositeOperation = 'destination-out'; X.drawImage(MU.selM, 0, 0); X.globalCompositeOperation = 'source-over'; } else X.clearRect(0, 0, W, H);
 MKXF = {L, cv, w: bb.w, h: bb.h, cx: bb.x + bb.w / 2, cy: bb.y + bb.h / 2, sx: 1, sy: 1, rot: 0, before, sel: !!MU.selM}; muDraw(); mkHud(); return true; }
function mkXfDraw(t) { const F = MKXF; t.save(); t.translate(F.cx, F.cy); t.rotate(F.rot); t.scale(F.sx, F.sy); t.imageSmoothingQuality = 'high'; t.drawImage(F.cv, -F.w / 2, -F.h / 2); t.restore(); }
function mkXfCommit() { if (!MKXF) return; const F = MKXF; MKXF = null; const X = F.L.cv.getContext('2d'); X.save(); X.translate(F.cx, F.cy); X.rotate(F.rot); X.scale(F.sx, F.sy); X.imageSmoothingQuality = 'high'; X.drawImage(F.cv, -F.w / 2, -F.h / 2); X.restore();
 if (F.sel) { const m = muCv(muW(), muH()), mx = m.getContext('2d'); mx.translate(F.cx, F.cy); mx.rotate(F.rot); mx.scale(F.sx, F.sy); mx.drawImage(F.cv, -F.w / 2, -F.h / 2); mx.setTransform(1, 0, 0, 1, 0, 0); mx.globalCompositeOperation = 'source-in'; mx.fillStyle = '#fff'; mx.fillRect(0, 0, m.width, m.height); MU.selM = m; mkSelEdge(); }
 MU.hn = F.mv ? 'Verschieben' : 'Transformieren'; muPush({k: 'paint', id: F.L.id, x: 0, y: 0, img: F.before}); F.L.dirty = true; mkHud(); muDraw(); mkThumbsSoon(); }
function mkXfCancel() { if (!MKXF) return; MKXF.L.cv.getContext('2d').putImageData(MKXF.before, 0, 0); MKXF = null; mkHud(); muDraw(); }
function mkXfHandles() { const F = MKXF, [bx, by] = muBox(), S = MU.S, cs = Math.cos(F.rot), sn = Math.sin(F.rot), M = mkMat();
 const loc = (u, v) => { const lx = u * F.w / 2 * F.sx, ly = v * F.h / 2 * F.sy, px = F.cx + lx * cs - ly * sn, py = F.cy + lx * sn + ly * cs; return mkF2S([bx + px / S, by + py / S], M); };
 const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => loc(u, v)), e = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([u, v]) => loc(u, v)); const box = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const lx = u * F.w / 2 * F.sx, ly = v * F.h / 2 * F.sy; return [bx + (F.cx + lx * cs - ly * sn) / S, by + (F.cy + lx * sn + ly * cs) / S]; });
 return {c, e, box, ctr: loc(0, 0), cu: [[-1, -1], [1, -1], [1, 1], [-1, 1]], eu: [[0, -1], [1, 0], [0, 1], [-1, 0]]}; }
function mkXfLocal(P) { const F = MKXF, [bx, by] = muBox(), px = (P[0] - bx) * MU.S - F.cx, py = (P[1] - by) * MU.S - F.cy, cs = Math.cos(-F.rot), sn = Math.sin(-F.rot); return [px * cs - py * sn, px * sn + py * cs]; }
function mkXfDown(ev, P) { if (!MKXF && !mkXfBegin()) return; const F = MKXF, h = mkXfHandles(), r = mkCvR(), sx = ev.clientX - r.left, sy = ev.clientY - r.top, hit = (q) => Math.hypot(sx - q[0], sy - q[1]) < 16;
 const base = {F0: {...F}, P0: P, L0: mkXfLocal(P)};
 for (let i = 0; i < 4; i++) if (hit(h.c[i])) return MU.drag = {k: 'xfs', u: h.cu[i], ...base}; for (let i = 0; i < 4; i++) if (hit(h.e[i])) return MU.drag = {k: 'xfe', u: h.eu[i], ...base};
 const l = base.L0; if (Math.abs(l[0]) <= F.w / 2 * Math.abs(F.sx) + 4 && Math.abs(l[1]) <= F.h / 2 * Math.abs(F.sy) + 4) return MU.drag = {k: 'xfm', ...base};
 MU.drag = {k: 'xfr', a0: Math.atan2((P[1] - muBox()[1]) * MU.S - F.cy, (P[0] - muBox()[0]) * MU.S - F.cx), ...base}; }
function mkXfMove(ev, P) { const D = MU.drag, F = MKXF, F0 = D.F0; if (!F) return;
 if (D.k === 'xfm') { F.cx = F0.cx + (P[0] - D.P0[0]) * MU.S; F.cy = F0.cy + (P[1] - D.P0[1]) * MU.S; }
 else if (D.k === 'xfr') { let a = Math.atan2((P[1] - muBox()[1]) * MU.S - F0.cy, (P[0] - muBox()[0]) * MU.S - F0.cx) - D.a0 + F0.rot; if (ev.shiftKey) a = Math.round(a / (Math.PI / 12)) * Math.PI / 12; F.rot = a; }
 else { const l = mkXfLocal(P), [u, v] = D.u, cs = Math.cos(F.rot - F0.rot), sn = Math.sin(F.rot - F0.rot); const lx = l[0], ly = l[1];
  if (D.k === 'xfs') { const keep = MU.xfKeep !== !!ev.shiftKey; if (keep) { const cx = u * F0.w / 2 * F0.sx, cy = v * F0.h / 2 * F0.sy, f = (lx * cx + ly * cy) / (cx * cx + cy * cy); F.sx = F0.sx * f; F.sy = F0.sy * f; } else { F.sx = lx / (u * F0.w / 2); F.sy = ly / (v * F0.h / 2); } }
  else if (u) F.sx = lx / (u * F0.w / 2); else F.sy = ly / (v * F0.h / 2); void cs; void sn;
  const mn = 2 / Math.max(F.w, F.h); if (Math.abs(F.sx) < mn) F.sx = mn * Math.sign(F.sx || 1); if (Math.abs(F.sy) < mn) F.sy = mn * Math.sign(F.sy || 1); }
 muDraw(); mkHud(); }
function mkHud() { const h = muQ('#mkhud'); if (!h) return; if (MKF) return mkFiltPaint();
 if (MKXF && !MKXF.mv) { h.hidden = false; h.innerHTML = `<span>${Math.round(Math.abs(MKXF.sx) * 100)} % × ${Math.round(Math.abs(MKXF.sy) * 100)} % · ${Math.round(MKXF.rot * 180 / Math.PI)}°</span><button class="pill" data-mka="xfh">↔ Spiegeln</button><button class="pill" data-mka="xfv">↕ Spiegeln</button><button class="pill" data-mka="xf90">90° drehen</button><button class="pill" data-mka="xfx">Abbrechen</button><button class="pill musave" data-mka="xfok">Übernehmen</button>`; }
 else { h.hidden = true; h.innerHTML = ''; } }

/* ---------- Filter ---------- */
const MK_FILT = {blur: ['Weichzeichnen', {r: ['Radius', 0, 30, 4, '']}], hsv: ['Farbton / Sättigung / Helligkeit', {h: ['Farbton', -180, 180, 0, '°'], s: ['Sättigung', -100, 100, 0, ''], v: ['Helligkeit', -100, 100, 0, '']}],
 bc: ['Helligkeit / Kontrast', {b: ['Helligkeit', -100, 100, 0, ''], c: ['Kontrast', -100, 100, 0, '']}], desat: ['Entsättigen', {}], inv: ['Farben umkehren', {}], noise: ['Körnung hinzufügen', {a: ['Stärke', 0, 60, 12, '']}]};
function mkFiltOpen(k) { mkXfCommit(); const L = mkPaintL(); if (!L) return; const v = {}; for (const [p, d] of Object.entries(MK_FILT[k][1])) v[p] = d[3]; MKF = {k, L, before: L.cv.getContext('2d').getImageData(0, 0, muW(), muH()), v}; mkFiltPaint(); mkFiltRun(); }
function mkFiltPaint() { const h = muQ('#mkhud'); if (!h || !MKF) return; const [n, ps] = MK_FILT[MKF.k]; h.hidden = false;
 h.innerHTML = `<b>${n}</b>${Object.entries(ps).map(([p, d]) => `<label class="musl"><span>${d[0]}</span><input type="range" min="${d[1]}" max="${d[2]}" step="1" value="${MKF.v[p]}" data-mkf="${p}"><b data-mkv="f${p}">${MKF.v[p]}${d[4]}</b></label>`).join('')}${MU.selM ? '<span class="munote">nur in der Auswahl</span>' : ''}<button class="pill" data-mka="fx">Abbrechen</button><button class="pill musave" data-mka="fok">Anwenden</button>`; }
let MKFR = 0; const mkFiltSoon = () => { if (!MKFR) MKFR = requestAnimationFrame(() => { MKFR = 0; mkFiltRun(); }); };
function mkFiltRun() { const F = MKF; if (!F) return; const W = muW(), H = muH(), src = F.before.data, out = new ImageData(new Uint8ClampedArray(src), W, H), d = out.data, v = F.v;
 if (F.k === 'blur') { const r = Math.round(v.r * MU.S / 3); if (r > 0) { const n = W * H, ch = [0, 1, 2, 3].map(() => new Float32Array(n)); for (let i = 0; i < n; i++) { const a = src[i * 4 + 3] / 255; ch[3][i] = src[i * 4 + 3]; for (let c = 0; c < 3; c++) ch[c][i] = src[i * 4 + c] * a; }
   ch.forEach(a => mkBox1(a, W, H, r)); for (let i = 0; i < n; i++) { const a = ch[3][i]; d[i * 4 + 3] = a; for (let c = 0; c < 3; c++) d[i * 4 + c] = a > .5 ? ch[c][i] / (a / 255) : 0; } } }
 else if (F.k === 'hsv' || F.k === 'desat') { for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const hx = '#' + [d[i], d[i + 1], d[i + 2]].map(q => q.toString(16).padStart(2, '0')).join(''), [h, s, vv] = mkHex2Hsv(hx);
   const nh = F.k === 'desat' ? h : h + v.h, ns = F.k === 'desat' ? 0 : v.s >= 0 ? s + (1 - s) * v.s / 100 : s * (1 + v.s / 100), nv = F.k === 'desat' ? vv : v.v >= 0 ? vv + (1 - vv) * v.v / 100 : vv * (1 + v.v / 100), [r, g, b] = muHex(mkHsv2Hex(nh, ns, nv)); d[i] = r; d[i + 1] = g; d[i + 2] = b; } }
 else if (F.k === 'bc') { const c = v.c * 2.55, f = 259 * (c + 255) / (255 * (259 - c)); for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) d[i + k] = f * (d[i + k] - 128) + 128 + v.b * 1.6; }
 else if (F.k === 'inv') { for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) d[i + k] = 255 - d[i + k]; }
 else if (F.k === 'noise') { const rnd = muRnd(7); for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const n = (rnd() - .5) * 2 * v.a; for (let k = 0; k < 3; k++) d[i + k] = d[i + k] + n; } }
 if (MU.selM) { const m = MU.selM.getContext('2d').getImageData(0, 0, W, H).data; for (let i = 0; i < d.length; i += 4) { const t = m[i + 3] / 255; if (t >= 1) continue; for (let k = 0; k < 4; k++) d[i + k] = src[i + k] + (d[i + k] - src[i + k]) * t; } }
 F.L.cv.getContext('2d').putImageData(out, 0, 0); muDraw(); }
function mkFiltEnd(ok) { const F = MKF; if (!F) return; MKF = null; if (ok) { MU.hn = MK_FILT[F.k][0]; muPush({k: 'paint', id: F.L.id, x: 0, y: 0, img: F.before}); F.L.dirty = true; } else F.L.cv.getContext('2d').putImageData(F.before, 0, 0); mkHud(); muDraw(); mkThumbsSoon(); }

/* ---------- Farbe aufnehmen ---------- */
function mkPickAt(P, back, live) { const W = muW(), H = muH(), [x, y] = mkLP(P); if (x < 0 || y < 0 || x >= W || y >= H) return; let d;
 if (MU.pickSrc === 'ebene') { const L = muActL(); if (!L) return; if (L.type === 'el' && L.edirty) muElRender(L); d = L.cv.getContext('2d').getImageData(x, y, 1, 1).data; } else { if (!live || !MUCOMP) muComposite(); d = MUCOMP.getContext('2d').getImageData(x, y, 1, 1).data; }
 if (!d[3]) { if (!live) toast('Hier ist keine Farbe.'); return; } const hx = '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join(''); MU.color = hx; MU.hsvFor = ''; mkColorSync(true);
 if (!live) { muSetColor(hx); mkColorSync(); if (back) { MU.tool = 'brush'; muPanel(); } } }

/* ---------- Zeiger ---------- */
function mkPinchStart() { const [a, b] = [...MU.ptr.values()], r = mkCvR(), cx = (a.x + b.x) / 2 - r.left, cy = (a.y + b.y) / 2 - r.top; MU.pinch = {d: Math.hypot(a.x - b.x, a.y - b.y), ang: Math.atan2(b.y - a.y, b.x - a.x), F: mkS2F(cx, cy), k0: MU.view.k, r0: MU.view.r}; }
function mkNorm() { if (MU.tool === 'erase') { MU.tool = 'brush'; MU.erase = true; } if (MU.tool === 'smudge') { MU.tool = 'brush'; MU.brush = 'smudge'; } if (MU.tool === 'select') MU.tool = 'elem'; if (MU.tool === 'pipette') MU.tool = 'pick';
 if (MKXF && !MKXF.mv && MU.tool !== 'xf') mkXfCommit(); }
function mkSetTool(t) { if (MKXF && t !== 'xf') mkXfCommit(); if (MU.tool === t && t === 'xf' && MKXF) return; MU.tool = t; if (t === 'xf' && !mkXfBegin()) MU.tool = muActL() && muActL().type === 'el' ? 'elem' : 'brush'; muPanel(); muDraw(); }
function mkPD(ev) { const cv = muQ('#mucv'); if (ev.button === 2) return; try { cv.setPointerCapture(ev.pointerId); } catch (e) {} MU.ptr.set(ev.pointerId, {x: ev.clientX, y: ev.clientY, t: ev.pointerType}); mkMenuClose(); mkPopClose();
 if (ev.pointerType === 'pen') MU.penSeen = true; const touchOnly = ev.pointerType === 'touch' && MU.penSeen && MU.touchPan;
 if (MU.ptr.size === 2) { if (MUST) muStrokeCancel(); if (MU.drag && MU.drag.k === 'sel') MU.drag = null; MU.drag = null; mkPinchStart(); muDraw(); return; } if (MU.ptr.size > 2) return;
 mkNorm(); const P = muFigPt(ev), pres = mkPres(ev), T = MU.tool, r = mkCvR(), sx = ev.clientX - r.left, sy = ev.clientY - r.top;
 if (T === 'hand' || ev.button === 1 || MU.space || touchOnly) { MU.drag = MU.rotKey ? {k: 'rotv', a0: Math.atan2(sy - r.height / 2, sx - r.width / 2), r0: MU.view.r} : {k: 'pan', x: ev.clientX, y: ev.clientY, v: {...MU.view}}; return; }
 if (MU.rotKey || T === 'rotv') { MU.drag = {k: 'rotv', a0: Math.atan2(sy - r.height / 2, sx - r.width / 2), r0: MU.view.r}; return; }
 if (T === 'zoom') { MU.drag = {k: 'zoomd', y0: ev.clientY, k0: MU.view.k, F: P, s: [sx, sy], alt: ev.altKey, moved: 0}; return; }
 if (T === 'brush') { if (ev.ctrlKey || ev.metaKey || ev.altKey) { mkPickAt(P, false); MU.drag = {k: 'pick'}; return; } if (ev.shiftKey) { MU.drag = {k: 'bsize', x0: ev.clientX, s0: muB(MU.brush).s}; return; }
  if (muStrokeStart(P, pres, {tilt: mkTilt(ev), er: ev.button === 5 || (ev.buttons & 32)})) MU.drag = {k: 'stroke'}; return; }
 if (T === 'line') { MU.drag = {k: 'line', a: P, b: P}; return; }
 if (T === 'fill') return mkFill(P);
 if (T === 'grad') { const L = mkPaintL(); if (L) MU.drag = {k: 'grad', a: P, b: null, L}; return; }
 if (T === 'pick') { mkPickAt(P, MU.pickBack, true); MU.drag = {k: 'pick', back: MU.pickBack}; return; }
 if (T === 'move') { if (!mkXfBegin(false)) return; MKXF.mv = 1; MU.drag = {k: 'xfm', F0: {...MKXF}, P0: P}; return; }
 if (T === 'xf') return mkXfDown(ev, P);
 const mode = ev.shiftKey && ev.altKey ? 'schnitt' : ev.shiftKey ? 'plus' : ev.altKey ? 'minus' : MU.selMode;
 if (T === 'rsel' || T === 'esel' || T === 'lsel') { MU.drag = {k: 'sel', t: T, a: P, b: P, pts: [P], mode}; return; }
 if (T === 'csel' || T === 'fsel') return mkWand(P, mode, T === 'fsel');
 if (T === 'elem') { const L = muActL(), hit = muHit(P), onH = L && L.type === 'el' && MU.hdl && ['sc', 'rot'].some(h => Math.hypot(sx - MU.hdl[h][0], sy - MU.hdl[h][1]) < 16);
  if (onH || (hit && hit.type === 'el')) { MU.tool = 'select'; MK_OLD.pd(ev); MU.tool = 'elem'; if (MU.drag) MU.drag.old = 1; muPanel(); return; } if (hit) { MU.act = hit.id; muPanel(); muDraw(); } } }
function mkPM(ev) { const cv = muQ('#mucv'); if (MU.ptr.has(ev.pointerId)) MU.ptr.set(ev.pointerId, {...MU.ptr.get(ev.pointerId), x: ev.clientX, y: ev.clientY});
 if (MU.pinch && MU.ptr.size >= 2) { const [a, b] = [...MU.ptr.values()], r = cv.getBoundingClientRect(), d = Math.hypot(a.x - b.x, a.y - b.y), ang = Math.atan2(b.y - a.y, b.x - a.x), P = MU.pinch, V = mkV();
  V.k = muClamp(P.k0 * d / P.d, .3, 40); let rr = P.r0 + (ang - P.ang) * V.m; const deg = ((rr * 180 / Math.PI) % 360 + 540) % 360 - 180; if (Math.abs(deg) < 4) rr = 0; V.r = rr; mkPlace(P.F, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); MU.zoomPre = null; muDraw(); return; }
 const P = muFigPt(ev); MU.cursor = P; const D = MU.drag; if (!D) { if (['brush', 'line'].includes(MU.tool)) muDraw(true); return; }
 if (D.old) return MK_OLD.pm(ev);
 if (D.k === 'pan') { MU.view.x = D.v.x + ev.clientX - D.x; MU.view.y = D.v.y + ev.clientY - D.y; MU.zoomPre = null; muDraw(); return; }
 if (D.k === 'rotv') { const r = cv.getBoundingClientRect(), a = Math.atan2(ev.clientY - r.top - r.height / 2, ev.clientX - r.left - r.width / 2); let n = D.r0 + (a - D.a0); if (ev.shiftKey) n = Math.round(n / (Math.PI / 12)) * Math.PI / 12; mkRotate(n, true); return; }
 if (D.k === 'zoomd') { const dy = ev.clientY - D.y0; if (Math.abs(dy) > 3) D.moved = 1; MU.view.k = muClamp(D.k0 * Math.exp(-dy / 150), .3, 40); mkPlace(D.F, D.s[0], D.s[1]); muDraw(); return; }
 if (D.k === 'stroke') { const evs = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [ev]; for (const e of evs.length ? evs : [ev]) muStrokeMove(muFigPt(e), mkPres(e), {tilt: mkTilt(e), t: e.timeStamp}); return; }
 if (D.k === 'bsize') { const s = muClamp(+(D.s0 * Math.exp((ev.clientX - D.x0) / 140)).toFixed(1), .5, 120); muBSet(MU.brush, 's', s); mkBarLive(true); muDraw(true); return; }
 if (D.k === 'pick') { mkPickAt(P, false, true); return; }
 if (D.k === 'line') { let b = P; if (ev.shiftKey) { const dx = P[0] - D.a[0], dy = P[1] - D.a[1], l = Math.hypot(dx, dy), a = Math.round(Math.atan2(dy, dx) / (Math.PI / 12)) * Math.PI / 12; b = [D.a[0] + Math.cos(a) * l, D.a[1] + Math.sin(a) * l]; } D.b = b; muDraw(true); return; }
 if (D.k === 'grad') { D.b = P; MKPV = {L: D.L, cv: mkGradCanvas(D.a, P), op: MU.gradOp / 100, gco: D.L.alock ? 'source-atop' : 'source-over'}; muDraw(); return; }
 if (D.k === 'sel') { D.b = P; if (D.t === 'lsel') { const l = D.pts[D.pts.length - 1]; if (Math.hypot(P[0] - l[0], P[1] - l[1]) > .6 / MU.view.k * 3) D.pts.push(P); } muDraw(true); return; }
 if (D.k && D.k.startsWith('xf')) return mkXfMove(ev, P); }
function mkPU(ev) { MU.ptr.delete(ev.pointerId); if (MU.ptr.size < 2) MU.pinch = null; if (MU.ptr.size) return; const D = MU.drag; if (D && D.old) { MK_OLD.pu(ev); mkThumbsSoon(); return; } MU.drag = null; if (!D) return;
 if (D.k === 'stroke') muStrokeEnd();
 else if (D.k === 'pick') { muSetColor(MU.color); mkColorSync(); if (D.back) { MU.tool = 'brush'; muPanel(); } }
 else if (D.k === 'bsize') mkBarFull();
 else if (D.k === 'zoomd' && !D.moved) muZoom(D.alt || ev.altKey ? .67 : 1.5, D.s[0], D.s[1]);
 else if (D.k === 'line') { if (D.b && Math.hypot(D.b[0] - D.a[0], D.b[1] - D.a[1]) > .3 && muStrokeStart(D.a, 1, {nosm: 1})) { muStrokeMove(D.b, 1); muStrokeEnd(); } }
 else if (D.k === 'grad') { MKPV = null; if (D.b && Math.hypot(D.b[0] - D.a[0], D.b[1] - D.a[1]) > .3) { const c = mkGradCanvas(D.a, D.b); mkLayerOp('Verlauf', (L, X) => { X.globalAlpha = MU.gradOp / 100; X.globalCompositeOperation = L.alock ? 'source-atop' : 'source-over'; X.drawImage(c, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; }); } muDraw(); }
 else if (D.k === 'sel') { const a = D.a, b = D.b; const tiny = D.t === 'lsel' ? D.pts.length < 3 : Math.abs(b[0] - a[0]) < .8 || Math.abs(b[1] - a[1]) < .8; if (tiny) { if (D.mode === 'neu') mkSelNone(); } else mkSelApply(mkSelShape(D.t, a, b, D.pts), D.mode); muDraw(); }
 else if (D.k === 'xfm' && MKXF && MKXF.mv) mkXfCommit();
 else if (D.k && D.k.startsWith('xf')) mkHud(); }

/* ---------- Oberfläche ---------- */
const MKI = {brush: '<path d="M14.5 3.5l6 6-7.5 7.5-6-6z"/><path d="M7 11l-3.5 3.5a2.5 2.5 0 0 0 0 3.5l2.5 2.5a2.5 2.5 0 0 0 3.5 0L13 17"/>', line: '<path d="M5 19L19 5"/><circle cx="5" cy="19" r="1.6"/><circle cx="19" cy="5" r="1.6"/>',
 fill: '<path d="M4 12l7-7 8 8-7 7z"/><path d="M11 5L8 2"/><path d="M20 15s2 2.5 2 3.5a2 2 0 0 1-4 0c0-1 2-3.5 2-3.5z"/>', grad: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M11 5v14" opacity=".5"/><path d="M15 5v14" opacity=".25"/>',
 pick: '<path d="M14 4l6 6-2 2-6-6z"/><path d="M13 7l-8 8v4h4l8-8"/>', move: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
 xf: '<rect x="5" y="5" width="14" height="14"/><rect x="3" y="3" width="4" height="4"/><rect x="17" y="3" width="4" height="4"/><rect x="3" y="17" width="4" height="4"/><rect x="17" y="17" width="4" height="4"/>',
 rsel: '<rect x="4" y="5" width="16" height="14" stroke-dasharray="3 2.5"/>', esel: '<ellipse cx="12" cy="12" rx="8.5" ry="7" stroke-dasharray="3 2.5"/>', lsel: '<path d="M6 16c-3-4 1-11 7-11 5 0 7 4 5 7-2 3-7 2-8 5" stroke-dasharray="3 2.5"/><path d="M9 17c1 2 0 4-2 4"/>',
 csel: '<path d="M4 20L15 9"/><path d="M15 3v3M18.5 4.5l-2 2M21 9h-3M18.5 13.5l-2-2M12 6.5L10.5 5"/>', fsel: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="16" r="3"/><circle cx="16" cy="8" r="3" stroke-dasharray="2 2"/><circle cx="8" cy="16" r="3" stroke-dasharray="2 2"/>',
 elem: '<path d="M5 3l12 7-5 1.5L9 17z"/><path d="M14 14l5 5"/>', hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V12M14 11.5V6a1.5 1.5 0 0 1 3 0v8c0 4-3 7-7 7-3 0-4.5-1.5-6-4l-2-3.5a1.5 1.5 0 0 1 2.5-1.5L8 15"/>',
 zoom: '<circle cx="11" cy="11" r="7"/><path d="M8 11h6M11 8v6M20 20l-4-4"/>', rotv: '<path d="M4 12a8 8 0 1 1 3 6.2"/><path d="M4 19v-5h5"/>',
 erase: '<path d="M4 15l9-9 7 7-6 6H8z"/><path d="M9 20h11"/>', alock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><text x="12" y="19" font-size="7" text-anchor="middle" fill="currentColor" stroke="none" font-weight="700">α</text>',
 clip: '<path d="M7 4v10a5 5 0 0 0 10 0V4"/><path d="M12 20v-4" /><path d="M4 9l3-3 3 3"/>', lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
 eye: '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.6"/>', eyex: '<path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3.2 3.8M6.2 7.6C3.9 9.3 2.5 12 2.5 12s3.5 6 9.5 6a9.6 9.6 0 0 0 4-.9"/>',
 plus: '<path d="M12 5v14M5 12h14"/>', dup: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>', dn: '<path d="M12 5v14M6 13l6 6 6-6"/>',
 merge: '<path d="M12 4v10M7 10l5 5 5-5"/><path d="M4 20h16"/>', del: '<path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/>', clear: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 9l6 6M15 9l-6 6"/>',
 mirv: '<path d="M12 3v18"/><path d="M9 7L4 12l5 5V7zM15 7l5 5-5 5V7z"/>', sym: '<path d="M12 3v18"/><path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/>', und: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', red: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
 swap: '<path d="M7 4L4 7l3 3"/><path d="M4 7h11a4 4 0 0 1 4 4v1"/><path d="M17 20l3-3-3-3"/><path d="M20 17H9a4 4 0 0 1-4-4v-1"/>', star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'};
const MK_TOOLS = [['brush', 'Pinsel', 'B'], ['line', 'Linie', 'V'], ['fill', 'Füllen', 'F'], ['grad', 'Verlauf', 'G'], ['pick', 'Farbe aufnehmen', 'P'], ['move', 'Verschieben', 'T'], ['xf', 'Transformieren', 'Strg+T'],
 ['rsel', 'Rechteck-Auswahl', 'Strg+R'], ['esel', 'Ellipsen-Auswahl', 'J'], ['lsel', 'Lasso-Auswahl', 'Q'], ['csel', 'Zauberstab', 'W'], ['fsel', 'Ähnliche Farbe auswählen', ''], ['elem', 'Fertige Formen bearbeiten', 'A'], ['hand', 'Ansicht verschieben', 'H / Leertaste'], ['zoom', 'Zoomen', 'Z'], ['rotv', 'Arbeitsfläche drehen', 'Umschalt+Leertaste']];
muShell = function () { let el = muQ('#mu'); if (el) return el; el = document.createElement('div'); el.id = 'mu'; el.className = 'mu mk'; el.hidden = true;
 el.innerHTML = `<div class="mubar mkbar" id="mubar"></div><div class="mkbox" id="mutools"></div><section class="mumid"><canvas id="mucv"></canvas><div class="mkhud" id="mkhud" hidden></div><div class="mulist" id="mulist" hidden></div></section><aside class="mur mkdock" id="mur"></aside>
  <input type="file" id="mu-imp" accept="image/png,image/svg+xml,image/webp,image/gif" hidden>`;
 muQ('#app').insertBefore(el, muQ('#toast')); const cv = el.querySelector('#mucv');
 cv.addEventListener('pointerdown', mkPD); cv.addEventListener('pointermove', mkPM); cv.addEventListener('pointerup', mkPU); cv.addEventListener('pointercancel', mkPU);
 cv.addEventListener('pointerleave', () => { MU.cursor = null; muDraw(true); }); cv.addEventListener('contextmenu', e => { e.preventDefault(); mkPopOpen(e.clientX, e.clientY); });
 cv.addEventListener('wheel', ev => { ev.preventDefault(); const r = cv.getBoundingClientRect(); if (ev.altKey) return mkRotate(ev.deltaY * .004); if (ev.ctrlKey || ev.metaKey || Math.abs(ev.deltaY) > 40 && !ev.deltaX) muZoom(Math.exp(-ev.deltaY * .0025), ev.clientX - r.left, ev.clientY - r.top); else { MU.view.x -= ev.deltaX; MU.view.y -= ev.deltaY; muDraw(); } }, {passive: false});
 el.addEventListener('click', muClick); el.addEventListener('click', mkClick); el.addEventListener('input', muInput); el.addEventListener('input', mkInput); el.addEventListener('change', muChange); el.addEventListener('change', mkChange);
 el.addEventListener('dblclick', e => { const n = e.target.closest('[data-mklname]'); if (n) mkRename(n.dataset.mklname); });
 el.querySelector('#mu-imp').addEventListener('change', muImport); addEventListener('resize', () => { if (MU.open) { muLayout(); muDraw(); } });
 document.addEventListener('pointerdown', e => { if (!MU.open) return; if (!e.target.closest('#mkmenu,[data-mka="presets"],[data-mka="selm"],[data-mka="filtm"]')) mkMenuClose(); if (!e.target.closest('#mkpop,#mucv')) mkPopClose(); }, true);
 return el; };
muTools = function () { mkNorm(); const el = muQ('#mutools'); if (!el) return; el.innerHTML = MK_TOOLS.map(([k, n, key]) => `<button class="mutb${MU.tool === k ? ' on' : ''}" data-mkt="${k}" title="${n}${key ? ' (' + key + ')' : ''}" aria-label="${n}">${muSvg(MKI[k], 19)}</button>`).join('')
 + `<span class="mkfgbg"><button class="mkfg" data-mka="fgedit" title="Vordergrundfarbe" style="background:${MU.color}"></button><button class="mkbgc" data-mka="swap" title="Hintergrundfarbe: antippen tauscht (X)" style="background:${MU.bg}"></button></span>`; };
const mkTopSl = (k, n, v, mn, mx, st, u) => `<label class="mktsl" title="${n}"><span>${n}</span><input type="range" min="${mn}" max="${mx}" step="${st}" value="${v}" data-mkb="${k}"><b data-mkv="${k}">${v}${u}</b></label>`;
function mkBarFull() { const b = muQ('#mubar'); if (!b) return; const k = MU.brush, B = muB(k), L = muActL();
 b.innerHTML = `<div class="mkgrp"><button class="mkpre" data-mka="presets" title="Pinsel-Vorlage wählen"><img src="${mkIcon(k)}" alt=""><span>${esc(B.n)}</span><i>▾</i></button>
  <button class="mkic${MU.erase || B.eraser ? ' on' : ''}" data-mka="erase" title="Radiermodus (E)">${muSvg(MKI.erase, 18)}</button>
  <button class="mkic${L && L.alock ? ' on' : ''}" data-mka="alock" title="Alpha sperren: nur dort malen, wo auf der Ebene schon Farbe ist">${muSvg(MKI.alock, 18)}</button>
  <select class="mksel" data-mkbs="bm" title="Mischmodus des Pinsels">${Object.entries(MK_BLEND).map(([v, n]) => `<option value="${v}"${(B.bm || 'source-over') === v ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
  <div class="mkgrp mkgsl">${mkTopSl('s', 'Größe', B.s, .5, 120, .5, '')}${mkTopSl('op', 'Deckkraft', B.op, 1, 100, 1, ' %')}${mkTopSl('fl', 'Fluss', B.fl, 1, 100, 1, ' %')}</div>
  <div class="mkgrp"><button class="mkic musym${MU.sym ? ' on' : ''}" data-mua="sym" title="Gespiegelt malen (Gesichtsmitte)">${muSvg(MKI.sym, 18)}</button><button class="mkic${mkV().m < 0 ? ' on' : ''}" data-mka="mirv" title="Ansicht spiegeln (M)">${muSvg(MKI.mirv, 18)}</button>
   <button class="mkic" data-mka="rotl" title="Nach links drehen (4)">${muSvg('<path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 5v5h5"/>', 18)}</button><button class="mkrot" data-mka="rot0" title="Drehung zurücksetzen (5)" id="mk-rot">0°</button><button class="mkic" data-mka="rotr" title="Nach rechts drehen (6)">${muSvg(MKI.rotv, 18)}</button>
   <button class="mkic musym${MU.eyeProt ? ' on' : ''}" data-mua="eye" title="Augen schützen: ins Augeninnere kommt kein Make-up">${muSvg('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>' + (MU.eyeProt ? '' : '<path d="M4 4l16 16"/>'), 18)}</button></div>
  <div class="mkgrp"><button class="mkic" data-mua="zo" title="Herauszoomen">${muSvg('<circle cx="11" cy="11" r="7"/><path d="M8 11h6M20 20l-4-4"/>', 18)}</button><button class="mkrot" data-mka="z100" id="mu-zoom" title="100 % (1)">100 %</button><button class="mkic" data-mua="zi" title="Hineinzoomen">${muSvg(MKI.zoom, 18)}</button>
   ${['gesicht', 'augen', 'lippen'].map(z => `<button class="pill${MU.zoomPre === z ? ' on' : ''}" data-muz="${z}">${{gesicht: 'Gesicht', augen: 'Augen', lippen: 'Lippen'}[z]}</button>`).join('')}</div>
  <div class="mkgrp"><button class="mkic" data-mua="undo" title="Rückgängig (Strg+Z)">${muSvg(MKI.und, 18)}</button><button class="mkic" data-mua="redo" title="Wiederholen (Strg+Umschalt+Z)">${muSvg(MKI.red, 18)}</button>
   <button class="pill" data-mka="selm">Auswahl ▾</button><button class="pill" data-mka="filtm">Filter ▾</button><button class="pill" data-mua="list" title="Make-ups öffnen oder neu anfangen">Öffnen</button><button class="pill musave" data-mua="save">Speichern</button><button class="pill" data-mua="exp">Export</button></div>`;
 mkBarLive(); }
function mkBarLive(sizeOnly) { const b = muQ('#mubar'); if (!b || !b.firstElementChild) return; const B = muB(MU.brush);
 for (const k of ['s', 'op', 'fl']) { const i = b.querySelector(`[data-mkb="${k}"]`), v = b.querySelector(`[data-mkv="${k}"]`); if (i && document.activeElement !== i) i.value = B[k]; if (v) v.textContent = B[k] + (k === 's' ? '' : ' %'); } if (sizeOnly) return;
 const u = b.querySelector('[data-mua="undo"]'), r = b.querySelector('[data-mua="redo"]'); if (u) u.disabled = !MU.undo.length; if (r) r.disabled = !MU.redo.length;
 const sv = b.querySelector('[data-mua="save"]'); if (sv) sv.textContent = (MU.dirty ? '● ' : '') + 'Speichern'; const z = b.querySelector('#mu-zoom'); if (z) z.textContent = Math.round(MU.view.k * 100) + ' %';
 const ro = b.querySelector('#mk-rot'); if (ro) ro.textContent = Math.round(mkV().r * 180 / Math.PI) + '°'; const sy = b.querySelector('[data-mua="sym"]'); if (sy) sy.classList.toggle('on', !!MU.sym); const ey = b.querySelector('[data-mua="eye"]'); if (ey) ey.classList.toggle('on', !!MU.eyeProt);
 b.querySelectorAll('[data-muz]').forEach(e => e.classList.toggle('on', MU.zoomPre === e.dataset.muz)); }
muBar = function () { const b = muQ('#mubar'); if (b && !b.firstElementChild) return mkBarFull(); mkBarLive(); };
muPanel = function () { if (!MU.open) return; mkNorm(); muTools(); mkBarFull(); muRight(); muListHTML(); mkHud(); };
let MKPS = 0; function mkPanelSoft() { if (!MKPS) MKPS = requestAnimationFrame(() => { MKPS = 0; if (MU.open) muRight(); }); }
muLeft = function () { if (muQ('#mul')) MK_OLD.left(); };

/* Rechte Seite: Farbwähler, Reiter, Ebenen */
const MK_TABS = [['farbe', 'Farbe'], ['vorlagen', 'Vorlagen'], ['pinsel', 'Pinsel'], ['werkzeug', 'Werkzeug'], ['makeup', 'Make-up'], ['verlauf', 'Verlauf']];
muRight = function () { const el = muQ('#mur'); if (!el) return; mkNorm(); const L = muActL(); if (MU.tab === 'ebenen') MU.tab = 'vorlagen'; if (MU.tab === 'element' && !(L && L.type === 'el')) MU.tab = 'makeup';
 const tabs = [...MK_TABS, ...(L && L.type === 'el' ? [['element', 'Form']] : [])], t = MU.tab, sc = el.querySelector('.mkpanel'), keep = sc ? sc.scrollTop : 0, sl = el.querySelector('.mklist'), keepL = sl ? sl.scrollTop : 0;
 let body = ''; if (t === 'farbe') body = mkColorTab(); else if (t === 'vorlagen') body = mkPresetsHTML(); else if (t === 'pinsel') body = mkBrushEd(); else if (t === 'werkzeug') body = mkToolOpts(); else if (t === 'makeup') body = '<aside class="mkmul" id="mul"></aside>'; else if (t === 'verlauf') body = mkHistHTML(); else if (t === 'element') body = MK_OLD.el();
 el.innerHTML = `<div class="mkcol"><canvas class="mkwheel"></canvas><div class="mkcols"><div class="mkfgbg2"><button class="mkfg" style="background:${MU.color}" title="Vordergrundfarbe"></button><button class="mkbgc" data-mka="swap" style="background:${MU.bg}" title="Hintergrundfarbe (X tauscht)"></button></div>
  <button class="pill ico" data-mka="swap" title="Farben tauschen (X)">${muSvg(MKI.swap, 16)}</button><button class="pill ico" data-mka="cdef" title="Schwarz/Weiß (D)">◐</button><input class="mkhex" value="${MU.color}" maxlength="7" spellcheck="false" autocomplete="off"><div class="mkrec">${MU.recent.slice(0, 8).map(c => `<button data-mucol="${c}" style="background:${c}" title="${c}"></button>`).join('')}</div></div></div>
  <div class="mktabs">${tabs.map(([k, n]) => `<button class="${t === k ? 'on' : ''}" data-mktab="${k}">${n}</button>`).join('')}</div><div class="mkpanel">${body}</div>
  <div class="mklay">${mkLayersHTML()}</div>`;
 if (t === 'makeup') MK_OLD.left(); mkWheelWire(el); mkThumbs(); const sc2 = el.querySelector('.mkpanel'); if (sc2) sc2.scrollTop = keep; const sl2 = el.querySelector('.mklist'); if (sl2) sl2.scrollTop = keepL; };
function mkColorTab() { const [h, s, v] = MU.hsv;
 return `<div class="muh">Farbregler</div>${muSl('h', 'Farbton', Math.round(h), 0, 359, 1, '°', 'data-mkhsv').replace('data-muv="h"', 'data-mkv="hsvh"')}${muSl('s', 'Sättigung', Math.round(s * 100), 0, 100, 1, ' %', 'data-mkhsv').replace('data-muv="s"', 'data-mkv="hsvs"')}${muSl('v', 'Helligkeit', Math.round(v * 100), 0, 100, 1, ' %', 'data-mkhsv').replace('data-muv="v"', 'data-mkv="hsvv"')}
  <div class="murow2"><label class="mucpick" title="Farbe frei wählen (System)"><input type="color" id="mu-colin" value="${MU.color}"></label><button class="pill" data-mkt="pick">Pipette (P)</button></div>
  <div class="muh">Palette</div><select class="musel" data-mupals="1">${Object.entries(MU_PAL).map(([k, [n]]) => `<option value="${k}"${MU.pal === k ? ' selected' : ''}>${n}</option>`).join('')}${MUPALS.map(p => `<option value="u:${p.id}"${MU.pal === 'u:' + p.id ? ' selected' : ''}>★ ${esc(p.name)}</option>`).join('')}</select>
  <div class="musw">${muPalCols().map(c => `<button class="${c === MU.color ? 'on' : ''}" data-mucol="${c}" style="background:${c}" title="${c}"></button>`).join('')}</div>
  ${MU.pal.startsWith('u:') ? `<div class="murow2"><button class="pill" data-mua="paladd">+ Aktuelle Farbe</button><button class="pill" data-mua="paldel">Palette löschen</button></div>` : ''}<button class="pill" data-mua="palnew">+ Eigene Palette</button>
  <div class="muh">Hauttöne</div><div class="musw">${MU_PAL.haut[1].map(c => `<button data-mucol="${c}" style="background:${c}"></button>`).join('')}</div><div class="muh">Lippen</div><div class="musw">${MU_PAL.lippen[1].map(c => `<button data-mucol="${c}" style="background:${c}"></button>`).join('')}</div>`; }
function mkPresetsHTML(pop) { const q = (MU.presQ || '').toLowerCase(), g = MU.presGrp, list = mkAllPresets().filter(([k, p]) => (q ? (p.n || '').toLowerCase().includes(q) : g === 'fav' ? MU.fav.includes(k) : (p.grp || 'eigen') === g));
 return `<div class="mkpg"><button class="${g === 'fav' ? 'on' : ''}" data-mkpg="fav">★</button>${Object.entries(MK_GRP).map(([k, n]) => `<button class="${g === k ? 'on' : ''}" data-mkpg="${k}">${n}</button>`).join('')}</div>
  <input class="mkpq" placeholder="Vorlage suchen …" value="${esc(MU.presQ || '')}" data-mkpq="1"${pop ? ' data-pop="1"' : ''}>
  <div class="mkpgrid">${list.map(([k, p]) => `<button class="mkpi${MU.brush === k ? ' on' : ''}" data-mkp="${k}" title="${esc(p.n)}"><img src="${mkIcon(k)}" alt=""><span>${esc(p.n)}</span>${MU.fav.includes(k) ? '<i>★</i>' : ''}</button>`).join('') || '<p class="munote">Keine Vorlagen.</p>'}</div>`; }
const MKIC = {};
function mkIcon(k) { const b = muB(k), key = k + JSON.stringify(b); if (MKIC[key]) return MKIC[key]; let url;
 if (mkSpecial(b)) url = (muBrIcon(k).match(/src="([^"]+)"/) || [])[1];
 else { const W = 112, H = 40, c = muCv(W, H), x = c.getContext('2d'), s = muCv(W, H), sx = s.getContext('2d'), rnd = muRnd(9), R = Math.max(1.3, Math.min(10, b.s / 2.2)), S = {spd: .4, len: 0, b, rnd, tilt: .5};
  x.fillStyle = '#141416'; x.fillRect(0, 0, W, H); let last = null, acc = 0;
  for (let i = 0; i <= 240; i++) { const t = i / 240, px = 9 + t * 94, py = 20 + Math.sin(t * Math.PI * 2) * 8, pres = .15 + .85 * Math.sin(t * Math.PI); if (last) { const d = Math.hypot(px - last[0], py - last[1]); S.len += d * 3; acc += d; }
   const dx = last ? px - last[0] : 1, dy = last ? py - last[1] : 0, sv = mkSV(S, pres, dx, dy); const gap = Math.max(.4, 2 * R * mkDyn(b.dyn.size, sv) * b.sp); if (last && acc < gap) { last = [px, py]; continue; } acc = 0; last = [px, py];
   const d = mkDabCalc(b, sv, rnd, R, Math.atan2(dy, dx), 1); mkDab(sx, b, px + d.ox, py + d.oy, Math.max(.4, d.r), d.ang, d.a, d.col ? mkJit('#eeeeee', d.col) : '#eeeeee'); }
  if (b.tex && b.tex.on) { sx.globalCompositeOperation = 'destination-in'; sx.fillStyle = mkTexPat(sx, b.tex); sx.fillRect(0, 0, W, H); sx.globalCompositeOperation = 'source-over'; }
  x.globalAlpha = b.mode === 'buildup' ? 1 : b.op / 100; x.drawImage(s, 0, 0); if (b.eraser) { x.globalAlpha = 1; x.fillStyle = '#ff8a98'; x.font = '700 10px sans-serif'; x.fillText('R', 3, 11); } url = c.toDataURL(); }
 return MKIC[key] = url || ''; }
const mkSlB = (path, n, v, mn, mx, st, u) => `<label class="musl"><span>${n}</span><input type="range" min="${mn}" max="${mx}" step="${st}" value="${v}" data-mkb="${path}"><b data-mkv="${path}">${v}${u}</b></label>`;
function mkSec(id, title, inner, on) { const open = MU.open2[id] ?? ['spitze', 'deck'].includes(id); return `<details class="mksec" data-mksec="${id}"${open ? ' open' : ''}><summary>${on !== undefined ? `<input type="checkbox" data-mkbc="${on[0]}"${on[1] ? ' checked' : ''}>` : ''}<b>${title}</b></summary><div>${inner}</div></details>`; }
function mkDynHTML(key, n, o, extra) { const sens = Object.entries(MK_SENS).map(([s, sn]) => `<button class="mkchip${(o.sens || []).includes(s) ? ' on' : ''}" data-mksens="${key}|${s}">${sn}</button>`).join('');
 return mkSec('d_' + key, n, `<div class="mkchips">${sens}</div><label class="mufld">Kurve<select data-mkbs="dyn.${key}.cur">${Object.entries(MK_CUR).map(([c, cn]) => `<option value="${c}"${o.cur === c ? ' selected' : ''}>${cn}</option>`).join('')}</select></label>${extra}`, [`dyn.${key}.on`, o.on]); }
function mkBrushEd() { const k = MU.brush, b = muB(k), raw = mkPresetRaw(k) || {}, D = b.dyn, sp = mkSpecial(b), custom = k.startsWith('u_');
 let h = `<div class="mkedh"><img src="${mkIcon(k)}" alt=""><div><b>${esc(b.n)}</b><small>${MK_GRP[raw.grp || 'eigen'] || ''}${MU_SET[k] ? ' · geändert' : ''}</small></div><button class="pill ico${MU.fav.includes(k) ? ' on' : ''}" data-mka="fav" title="Favorit für die Schnellpalette">${muSvg(MKI.star, 16)}</button></div>`;
 if (!sp) h += mkSec('spitze', 'Pinselspitze', `<div class="mktips">${Object.entries(MK_TIPS).map(([t, n]) => `<button class="mktip${(b.tip || 'rund') === t ? ' on' : ''}" data-mktip="${t}" title="${n}"><img src="${mkTipMask(t, 60).toDataURL()}" alt=""><span>${n}</span></button>`).join('')}</div>
  ${mkSlB('s', 'Größe', b.s, .5, 120, .5, '')}${mkSlB('hd', 'Härte', b.hd, 0, 100, 1, ' %')}${mkSlB('ratio', 'Seitenverh.', b.ratio, .1, 1, .05, '')}${mkSlB('ang', 'Winkel', b.ang, -90, 90, 1, '°')}${mkSlB('sp', 'Abstand', b.sp, .02, 3, .01, '')}`);
 else h += mkSec('spitze', 'Pinsel', `${mkSlB('s', 'Größe', b.s, .5, 120, .5, '')}${b.smudge ? '' : mkSlB('fl', b.glit || b.streu ? 'Dichte' : 'Farbintensität', b.fl, 1, 100, 1, ' %')}${b.lash ? `<label class="mufld">Wimpernform<select data-mkbs="lash">${Object.entries(MU_LASHB).map(([v, n]) => `<option value="${v}"${b.lash === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}`);
 h += mkSec('deck', 'Deckkraft und Fluss', `${mkSlB('op', b.smudge ? 'Stärke' : 'Deckkraft', b.op, 1, 100, 1, ' %')}${sp ? '' : mkSlB('fl', 'Fluss', b.fl, 1, 100, 1, ' %')}
  ${sp ? '' : `<div class="mkseg"><button class="${b.mode !== 'buildup' ? 'on' : ''}" data-mkmode="wash" title="Ein Strich deckt höchstens bis zur Deckkraft">Lasieren</button><button class="${b.mode === 'buildup' ? 'on' : ''}" data-mkmode="buildup" title="Farbe baut sich im Strich auf">Aufbauen</button></div>
  <label class="mufld">Mischmodus<select data-mkbs="bm">${Object.entries(MK_BLEND).map(([v, n]) => `<option value="${v}"${(b.bm || 'source-over') === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`}${b.smudge ? '' : mkSlB('bl', 'Weichzeichnen', b.bl || 0, 0, 12, .5, '')}`);
 if (!sp) { h += `<div class="muh">Dynamik</div>`
  + mkDynHTML('size', 'Größe', D.size, mkSlB('dyn.size.min', 'Mindestens', Math.round(D.size.min * 100) / 100, 0, 1, .01, ''))
  + mkDynHTML('op', 'Deckkraft', D.op, mkSlB('dyn.op.min', 'Mindestens', Math.round(D.op.min * 100) / 100, 0, 1, .01, ''))
  + mkDynHTML('fl', 'Fluss', D.fl, mkSlB('dyn.fl.min', 'Mindestens', Math.round(D.fl.min * 100) / 100, 0, 1, .01, ''))
  + mkDynHTML('rot', 'Drehung', D.rot, mkSlB('dyn.rot.amt', 'Spielraum', D.rot.amt, 0, 180, 1, '°') + '<p class="munote">„Richtung“ dreht die Spitze mit dem Strich.</p>')
  + mkDynHTML('scat', 'Streuung', D.scat, mkSlB('dyn.scat.amt', 'Weite', D.scat.amt, 0, 5, .05, '×'))
  + mkDynHTML('col', 'Farbe', D.col, mkSlB('dyn.col.h', 'Farbton ±', D.col.h, 0, 180, 1, '°') + mkSlB('dyn.col.sat', 'Sättigung ±', D.col.sat, 0, 100, 1, ' %') + mkSlB('dyn.col.v', 'Helligkeit ±', D.col.v, 0, 100, 1, ' %'))
  + mkSec('tex', 'Struktur', `<label class="mufld">Muster<select data-mkbs="tex.pat">${Object.entries(MU_TEX).map(([v, n]) => `<option value="${v}"${b.tex.pat === v && !b.tex.img ? ' selected' : ''}>${n}</option>`).join('')}${MUASSETS.filter(a => a.cat === 'textur').map(a => `<option value="img:${a.img}"${b.tex.img === a.img ? ' selected' : ''}>${esc(a.name)}</option>`).join('')}</select></label>${mkSlB('tex.st', 'Stärke', b.tex.st, 0, 100, 1, ' %')}${mkSlB('tex.sc', 'Größe', b.tex.sc, .25, 4, .05, '×')}`, ['tex.on', b.tex.on])
  + mkSec('air', 'Airbrush', `${mkSlB('airR', 'Takt', b.airR || 40, 10, 200, 5, ' ms')}<p class="munote">Malt weiter, solange du den Stift hältst.</p>`, ['air', b.air])
  + mkSec('fade', 'Verlauf-Länge', mkSlB('fade', 'Länge', b.fade, 10, 600, 5, ' px') + '<p class="munote">Für den Sensor „Verlauf“: nach dieser Strichlänge ist der Wert voll.</p>'); }
 h += mkSec('sh', 'Schablone', `<label class="mufld">Nur malen in<select data-mkbs="sh">${Object.entries(MU_SH).map(([v, n]) => `<option value="${v}"${b.sh === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`);
 h += `<div class="murow2"><button class="pill" data-mka="psave">Als neue Vorlage speichern</button>${custom ? '<button class="pill" data-mka="pover">Vorlage überschreiben</button><button class="pill warn" data-mka="pdel">Vorlage löschen</button>' : `<button class="pill" data-mka="preset0"${MU_SET[k] ? '' : ' disabled'}>Zurücksetzen</button>`}</div>`;
 return h; }
function mkToolOpts() { const T = MU.tool, n = (MK_TOOLS.find(t => t[0] === T) || [])[1] || '', segs = (key, opts, cur) => `<div class="mkseg">${opts.map(([v, l]) => `<button class="${cur === v ? 'on' : ''}" data-mkopt="${key}|${v}">${l}</button>`).join('')}</div>`;
 const tolSl = muSl('tol', 'Toleranz', MU.tol, 0, 100, 1, ' %', 'data-mkg'), selBtns = `<div class="murow2"><button class="pill" data-mka="sall">Alles (Strg+A)</button><button class="pill" data-mka="snone">Aufheben</button><button class="pill" data-mka="sinv">Umkehren</button><button class="pill" data-mka="slay">Aus Ebene</button></div>`;
 let h = `<div class="muh">${n}</div>`;
 if (T === 'brush' || T === 'line') h += `<label class="mufld">Glätten${''}<select data-mkopts="smooth">${[['aus', 'Aus'], ['einfach', 'Einfach'], ['gewichtet', 'Gewichtet'], ['stabil', 'Stabilisator']].map(([v, l]) => `<option value="${v}"${MU.smooth === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>${muSl('stab', 'Stärke', Math.round(MU.stab * 100), 0, 90, 5, ' %', 'data-mkg')}
  <label class="mufld">Druckkurve des Stifts<select data-mkopts="pcurve">${Object.entries(MK_CUR).filter(([k]) => k !== 'umk').map(([v, l]) => `<option value="${v}"${MU.pcurve === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
  <label class="muchk"><input type="checkbox" data-mkchk="touchPan"${MU.touchPan ? ' checked' : ''}> Mit Stift: Finger verschieben nur die Ansicht</label><label class="muchk"><input type="checkbox" data-mkchk="sym"${MU.sym ? ' checked' : ''}> Gespiegelt malen (Gesichtsmitte)</label>
  ${muSl('axo', 'Mitte verschieben', MU.axOff || 0, -20, 20, .5, '', 'data-mkg')}<p class="munote">Umschalt + ziehen ändert die Größe, Strg/Alt + tippen nimmt Farbe auf. ${T === 'line' ? 'Umschalt beim Ziehen: 15°-Schritte.' : ''}</p>`;
 else if (T === 'fill') h += `${tolSl}<label class="mufld">Farbgrenzen aus${''}<select data-mkopts="fillSrc"><option value="alle"${MU.fillSrc === 'alle' ? ' selected' : ''}>Ganzem Bild (mit Avatar)</option><option value="ebene"${MU.fillSrc === 'ebene' ? ' selected' : ''}>Aktueller Ebene</option></select></label>${muSl('fillGrow', 'Rand vergrößern', MU.fillGrow, 0, 6, 1, ' px', 'data-mkg')}${muSl('fillOp', 'Deckkraft', MU.fillOp, 1, 100, 1, ' %', 'data-mkg')}<label class="muchk"><input type="checkbox" data-mkchk="fillSel"${MU.fillSel ? ' checked' : ''}> Ganze Auswahl füllen</label>`;
 else if (T === 'grad') h += `${segs('gradT', [['linear', 'Linear'], ['radial', 'Kreis'], ['spiegel', 'Gespiegelt']], MU.gradT)}${segs('gradK', [['fg', 'Farbe → durchsichtig'], ['fgbg', 'Vorder- → Hintergrund']], MU.gradK)}${muSl('gradOp', 'Deckkraft', MU.gradOp, 1, 100, 1, ' %', 'data-mkg')}<label class="muchk"><input type="checkbox" data-mkchk="gradRev"${MU.gradRev ? ' checked' : ''}> Umkehren</label>`;
 else if (T === 'pick') h += `${segs('pickSrc', [['bild', 'Ganzes Bild'], ['ebene', 'Nur Ebene']], MU.pickSrc)}<label class="muchk"><input type="checkbox" data-mkchk="pickBack"${MU.pickBack ? ' checked' : ''}> Danach zurück zum Pinsel</label>`;
 else if (T === 'xf' || T === 'move') h += `<label class="muchk"><input type="checkbox" data-mkchk="xfKeep"${MU.xfKeep ? ' checked' : ''}> Seitenverhältnis halten (Umschalt = frei)</label><p class="munote">${T === 'xf' ? 'Ecken = Größe, Kanten = eine Richtung, außen ziehen = drehen (Umschalt: 15°), innen = verschieben. Enter übernimmt, Esc bricht ab.' : 'Zieht die Ebene oder die Auswahl.'}</p>`;
 else if (['rsel', 'esel', 'lsel', 'csel', 'fsel'].includes(T)) h += `${segs('selMode', [['neu', 'Neu'], ['plus', 'Dazu'], ['minus', 'Weg'], ['schnitt', 'Schnitt']], MU.selMode)}${muSl('selFeather', 'Weiche Kante', MU.selFeather, 0, 20, .5, ' px', 'data-mkg')}
  ${['csel', 'fsel'].includes(T) ? tolSl + `<label class="mufld">Farben aus<select data-mkopts="wandSrc"><option value="alle"${MU.wandSrc === 'alle' ? ' selected' : ''}>Ganzem Bild (mit Avatar)</option><option value="ebene"${MU.wandSrc === 'ebene' ? ' selected' : ''}>Aktueller Ebene</option></select></label>` : ''}${selBtns}<p class="munote">Umschalt = dazu, Alt = weg. Gemalt wird danach nur in der Auswahl.</p>`;
 else if (T === 'elem') h += `<p class="munote">Fertige Formen (Lidschatten, Eyeliner, Wimpern …) antippen und ziehen, Griffe für Größe und Drehung. Einstellungen im Reiter „Form“.</p>`;
 else h += `<p class="munote">Zwei Finger: verschieben, zoomen, drehen. Mausrad: verschieben, Strg+Rad: zoomen, Alt+Rad: drehen.</p><div class="murow2"><button class="pill" data-mka="rot0">Drehung zurücksetzen</button><button class="pill" data-mka="mirv">Ansicht spiegeln</button><button class="pill" data-mka="z100">100 %</button></div>`;
 if (MU.selM) h += `<div class="muh">Auswahl</div><div class="murow2"><button class="pill" data-mka="sgrow">Vergrößern</button><button class="pill" data-mka="sshrink">Verkleinern</button><button class="pill" data-mka="scopy">In neue Ebene</button><button class="pill" data-mka="sclear">Inhalt löschen</button><button class="pill" data-mka="sfill">Füllen</button><button class="pill" data-mka="snone">Aufheben</button></div>`;
 h += `<details class="mksec"><summary><b>Tastenkürzel</b></summary><div class="mkkeys">${[['B / E', 'Pinsel / Radiermodus'], ['[ ]', 'Pinsel kleiner / größer'], ['Umschalt + ziehen', 'Pinselgröße'], ['I / O', 'Deckkraft − / +'], ['X / D', 'Farben tauschen / Schwarz-Weiß'], ['K / L', 'Farbe dunkler / heller'], ['/', 'Vorherige Vorlage'], ['Strg+Z / Strg+Umschalt+Z', 'Rückgängig / Wiederholen'], ['Strg+A / Strg+Umschalt+A', 'Alles / nichts auswählen'], ['Strg+Umschalt+I', 'Auswahl umkehren'], ['Entf / Rücktaste', 'Leeren / mit Farbe füllen'], ['Strg+C / X / V', 'Kopieren / Ausschneiden / Einfügen'], ['Strg+J / Strg+E', 'Ebene duplizieren / nach unten zusammenführen'], ['Einfg', 'Neue Ebene'], ['M', 'Ansicht spiegeln'], ['4 / 6 / 5', 'Drehen / zurücksetzen'], ['1 / 2', '100 % / Gesicht'], ['Leertaste / Umschalt+Leertaste', 'Verschieben / Drehen'], ['Tab', 'Nur Arbeitsfläche'], ['Rechtsklick', 'Schnellpalette']].map(([a, b]) => `<span>${a}</span><span>${b}</span>`).join('')}</div></details>`;
 return h; }
function mkLayersHTML() { const L = muActL(), I = (p, s = 15) => muSvg(p, s);
 return `<div class="mklhead"><b>Ebenen</b>${L ? `<select class="mksel" data-mkl="blend">${Object.entries(MK_BLEND).map(([v, n]) => `<option value="${v}"${L.blend === v ? ' selected' : ''}>${n}</option>`).join('')}</select><label class="mklop"><input type="range" min="0" max="100" value="${Math.round(L.op * 100)}" data-mkl="op"><b data-mkv="lop">${Math.round(L.op * 100)} %</b></label>` : ''}</div>
 <div class="mklist">${MU.layers.slice().reverse().map(l => `<div class="mkly${l.id === MU.act ? ' on' : ''}${l.clip ? ' clip' : ''}" data-mklay="${l.id}"><button class="mklb" data-mklvis="${l.id}" title="${l.vis ? 'Ausblenden' : 'Einblenden'}">${I(l.vis ? MKI.eye : MKI.eyex)}</button>
  <canvas class="mkth" data-mkth="${l.id}" width="46" height="34"></canvas><span class="mkln" data-mklname="${l.id}" title="Doppelt tippen = umbenennen"><b>${esc(l.name)}</b><small>${l.type === 'el' ? 'Form' : 'Malebene'}${l.op < 1 ? ' · ' + Math.round(l.op * 100) + ' %' : ''}${l.blend !== 'source-over' ? ' · ' + (MK_BLEND[l.blend] || l.blend) : ''}</small></span>
  ${l.type === 'paint' ? `<button class="mklb${l.alock ? ' on' : ''}" data-mklal="${l.id}" title="Alpha sperren">${I(MKI.alock)}</button>` : ''}<button class="mklb${l.clip ? ' on' : ''}" data-mklclip="${l.id}" title="Alpha erben: nur sichtbar, wo darunter schon etwas ist">${I(MKI.clip)}</button><button class="mklb${l.lock ? ' on' : ''}" data-mkllock="${l.id}" title="Sperren">${I(MKI.lock)}</button></div>`).join('')}</div>
 <div class="mklbtns"><button data-mkla="new" title="Neue Malebene (Einfg)">${I(MKI.plus)}</button><button data-mkla="dup" title="Duplizieren (Strg+J)">${I(MKI.dup)}</button><button data-mkla="up" title="Nach oben">${I(MKI.up)}</button><button data-mkla="dn" title="Nach unten">${I(MKI.dn)}</button>
  <button data-mkla="merge" title="Nach unten zusammenführen (Strg+E)">${I(MKI.merge)}</button><button data-mkla="clear" title="Ebene leeren">${I(MKI.clear)}</button><button data-mkla="sym" title="Diese Ebene spiegeln an/aus" class="${L && L.sym !== false && L.type === 'paint' ? 'on' : ''}">${I(MKI.sym)}</button><button data-mkla="del" title="Löschen">${I(MKI.del)}</button></div>`; }
function mkThumbs() { document.querySelectorAll('canvas[data-mkth]').forEach(c => { const L = MU.layers.find(l => l.id === c.dataset.mkth); if (!L) return; if (L.type === 'el' && L.edirty) muElRender(L); const x = c.getContext('2d');
  x.fillStyle = '#26232b'; x.fillRect(0, 0, c.width, c.height); const s = Math.min(c.width / L.cv.width, c.height / L.cv.height), w = L.cv.width * s, h = L.cv.height * s; x.globalAlpha = .35; x.drawImage(MUFIG, (c.width - w) / 2, (c.height - h) / 2, w, h); x.globalAlpha = 1; x.drawImage(L.cv, (c.width - w) / 2, (c.height - h) / 2, w, h); }); }
let MKTS = 0; const mkThumbsSoon = () => { clearTimeout(MKTS); MKTS = setTimeout(mkThumbs, 120); };
function mkHistHTML() { const u = MU.undo, r = MU.redo; return `<p class="munote">Antippen springt zu diesem Schritt.</p><div class="mkhist"><button class="${!u.length ? 'on' : ''}" data-mkh="0">Anfang</button>${u.map((a, i) => `<button class="${i === u.length - 1 ? 'on' : ''}" data-mkh="${i + 1}">${esc(a.n || 'Schritt')}</button>`).join('')}${r.slice().reverse().map((a, i) => `<button class="redo" data-mkh="${u.length + i + 1}">${esc(a.n || 'Schritt')}</button>`).join('')}</div>`; }
let MKHS = 0; const mkHistSoon = () => { if (MU.tab !== 'verlauf' || MKHS) return; MKHS = requestAnimationFrame(() => { MKHS = 0; const p = muQ('.mkpanel'); if (p && MU.tab === 'verlauf') p.innerHTML = mkHistHTML(); }); };
function mkHistGo(n) { while (MU.undo.length > n) { const a = MU.undo.pop(); muApply(a, MU.undo, MU.redo); } while (MU.undo.length < n && MU.redo.length) { const a = MU.redo.pop(); muApply(a, MU.redo, MU.undo); } MU.dirty = true; muPanel(); muDraw(); }
function mkRename(id) { const L = MU.layers.find(l => l.id === id); if (!L) return; const n = prompt('Name der Ebene:', L.name); if (!n) return; MU.hn = 'Umbenennen'; muState(); L.name = n.slice(0, 40); muPanel(); }

/* Menüs, Schnellpalette */
function mkMenuClose() { const m = muQ('#mkmenu'); if (m) m.remove(); }
function mkMenu(btn, html, cls = '') { mkMenuClose(); const m = document.createElement('div'); m.id = 'mkmenu'; m.className = 'mkmenu ' + cls; m.innerHTML = html; muQ('#mu').appendChild(m); const r = btn.getBoundingClientRect(), R = muQ('#mu').getBoundingClientRect();
 m.style.left = Math.max(6, Math.min(r.left - R.left, R.width - m.offsetWidth - 6)) + 'px'; m.style.top = (r.bottom - R.top + 6) + 'px'; return m; }
function mkPopClose() { const p = muQ('#mkpop'); if (p) p.remove(); }
function mkPopOpen(cx, cy) { mkPopClose(); const p = document.createElement('div'); p.id = 'mkpop'; p.className = 'mkpop'; const fav = MU.fav.filter(k => mkPresetRaw(k)).slice(0, 12), R = 128;
 p.innerHTML = fav.map((k, i) => { const a = -Math.PI / 2 + i / fav.length * Math.PI * 2; return `<button class="mkpopb${MU.brush === k ? ' on' : ''}" data-mkp="${k}" title="${esc(muB(k).n)}" style="left:${150 + Math.cos(a) * R - 24}px;top:${150 + Math.sin(a) * R - 24}px"><img src="${mkIcon(k)}" alt=""></button>`; }).join('')
  + `<canvas class="mkwheel" style="left:${150 - 62}px;top:${150 - 62}px"></canvas><div class="mkpoprec">${MU.recent.slice(0, 8).map(c => `<button data-mucol="${c}" style="background:${c}"></button>`).join('')}</div>`;
 muQ('#mu').appendChild(p); const Rm = muQ('#mu').getBoundingClientRect(); p.style.left = muClamp(cx - Rm.left - 150, 4, Rm.width - 304) + 'px'; p.style.top = muClamp(cy - Rm.top - 150, 4, Rm.height - 334) + 'px';
 p.addEventListener('click', e => { if (e.target.closest('[data-mkp],[data-mucol]')) setTimeout(mkPopClose, 0); }); mkWheelWire(p); }
function mkPickPreset(k) { if (MU.brush !== k) MU.prevBrush = MU.brush; MU.brush = k; const raw = mkPresetRaw(k) || {}; MU.erase = false; void raw; if (MKXF) mkXfCommit(); MU.tool = 'brush'; muPanel(); muDraw(true); }

/* ---------- Klicks und Eingaben ---------- */
async function mkClick(e) { const t = e.target.closest('[data-mkt],[data-mka],[data-mktab],[data-mkp],[data-mkpg],[data-mklay],[data-mklvis],[data-mklal],[data-mklclip],[data-mkllock],[data-mkla],[data-mktip],[data-mkmode],[data-mksens],[data-mkopt],[data-mkh]'); if (!t) return; const d = t.dataset;
 if (d.mkt) { mkSetTool(d.mkt); return; }
 if (d.mktab) { MU.tab = d.mktab; return muRight(); }
 if (d.mkp) { mkPickPreset(d.mkp); if (t.closest('#mkmenu')) mkMenuClose(); return; }
 if (d.mkpg) { MU.presGrp = d.mkpg; MU.presQ = ''; const m = t.closest('#mkmenu'); if (m) { m.innerHTML = mkPresetsHTML(true); return; } return muRight(); }
 if (d.mkh !== undefined) return mkHistGo(+d.mkh);
 const lid = d.mklvis || d.mklal || d.mklclip || d.mkllock; if (lid) { e.stopPropagation(); const L = MU.layers.find(l => l.id === lid); if (!L) return; MU.hn = d.mklvis ? (L.vis ? 'Ausblenden' : 'Einblenden') : d.mklal ? 'Alpha sperren' : d.mklclip ? 'Alpha erben' : 'Sperren'; muState();
  if (d.mklvis) L.vis = !L.vis; else if (d.mklal) L.alock = !L.alock; else if (d.mklclip) L.clip = !L.clip; else L.lock = !L.lock; muPanel(); return muDraw(); }
 if (d.mklay && !e.target.closest('button')) { if (MKXF) mkXfCommit(); MU.act = d.mklay; const L = muActL(); if (L && L.type === 'el') { MU.tool = 'elem'; MU.tab = 'element'; } else if (MU.tool === 'elem') MU.tool = 'brush'; muPanel(); return muDraw(); }
 if (d.mkla) return mkLayerAct(d.mkla);
 if (d.mktip) { mkBSetPath(MU.brush, 'tip', d.mktip); return mkBrushChanged(true); }
 if (d.mkmode) { muBSet(MU.brush, 'mode', d.mkmode); return mkBrushChanged(true); }
 if (d.mksens) { const [key, s] = d.mksens.split('|'), o = muB(MU.brush).dyn[key], ss = new Set(o.sens || []); ss.has(s) ? ss.delete(s) : ss.add(s); mkBSetPath(MU.brush, `dyn.${key}.sens`, [...ss]); if (ss.size && !o.on) mkBSetPath(MU.brush, `dyn.${key}.on`, 1); return mkBrushChanged(true); }
 if (d.mkopt) { const [k, v] = d.mkopt.split('|'); MU[k] = v; return muRight(); }
 const a = d.mka; if (!a) return; const B = muB(MU.brush);
 if (a === 'presets') { if (muQ('#mkmenu.pres')) return mkMenuClose(); return mkMenu(t, mkPresetsHTML(true), 'pres'); }
 if (a === 'erase') { MU.erase = !MU.erase; if (MU.tool !== 'brush') MU.tool = 'brush'; muPanel(); return toast(MU.erase ? 'Radiermodus an (E)' : 'Radiermodus aus'); }
 if (a === 'alock') { const L = mkPaintL(); if (!L) return; MU.hn = 'Alpha sperren'; muState(); L.alock = !L.alock; muPanel(); return toast(L.alock ? 'Alpha gesperrt: du malst nur auf vorhandener Farbe' : 'Alpha frei'); }
 if (a === 'mirv') return mkMirrorView(); if (a === 'rotl') return mkRotate(-Math.PI / 12); if (a === 'rotr') return mkRotate(Math.PI / 12); if (a === 'rot0') return mkRotate(0, true); if (a === 'z100') return mkZoom100();
 if (a === 'swap') { [MU.color, MU.bg] = [MU.bg, MU.color]; MU.hsvFor = ''; return muPanel(); } if (a === 'cdef') { MU.color = '#000000'; MU.bg = '#ffffff'; MU.hsvFor = ''; return muPanel(); }
 if (a === 'fgedit') { MU.tab = 'farbe'; return muRight(); }
 if (a === 'selm') { if (muQ('#mkmenu.selm')) return mkMenuClose(); return mkMenu(t, [['sall', 'Alles auswählen', 'Strg+A'], ['snone', 'Auswahl aufheben', 'Strg+Umschalt+A'], ['sinv', 'Auswahl umkehren', 'Strg+Umschalt+I'], ['slay', 'Auswahl aus Ebene', ''], ['sgrow', 'Vergrößern', ''], ['sshrink', 'Verkleinern', ''], ['sfeather', 'Weiche Kante …', ''], ['scopy', 'In neue Ebene kopieren', 'Strg+Alt+J'], ['sclear', 'Inhalt löschen', 'Entf'], ['sfill', 'Mit Vordergrundfarbe füllen', 'Rücktaste']].map(([k, n, s]) => `<button data-mka="${k}"><span>${n}</span><small>${s}</small></button>`).join(''), 'selm'); }
 if (a === 'filtm') { if (muQ('#mkmenu.filtm')) return mkMenuClose(); return mkMenu(t, Object.entries(MK_FILT).map(([k, [n]]) => `<button data-mka="f:${k}"><span>${n}</span></button>`).join(''), 'filtm'); }
 if (a.startsWith('f:')) { mkMenuClose(); const k = a.slice(2); if (!Object.keys(MK_FILT[k][1]).length) { mkFiltOpen(k); return mkFiltEnd(true); } return mkFiltOpen(k); }
 if (a === 'fok') return mkFiltEnd(true); if (a === 'fx') return mkFiltEnd(false);
 if (a === 'sall') { mkMenuClose(); return mkSelAll(); } if (a === 'snone') { mkMenuClose(); return mkSelNone(); } if (a === 'sinv') { mkMenuClose(); return mkSelInvert(); } if (a === 'slay') { mkMenuClose(); return mkSelFromLayer(); }
 if (a === 'sgrow' || a === 'sshrink') { mkMenuClose(); if (!MU.selM) return toast('Keine Auswahl.'); const v = prompt(a === 'sgrow' ? 'Um wie viele Pixel vergrößern?' : 'Um wie viele Pixel verkleinern?', '2'); if (!v) return; return mkSelGrow((a === 'sgrow' ? 1 : -1) * Math.max(.5, +v || 1)); }
 if (a === 'sfeather') { mkMenuClose(); if (!MU.selM) return toast('Keine Auswahl.'); const v = prompt('Weiche Kante in Pixeln:', '3'); if (!v) return; mkBlurAlpha(MU.selM, (+v || 0) * MU.S); mkSelEdge(); return muDraw(); }
 if (a === 'scopy') { mkMenuClose(); return mkSelToLayer(); } if (a === 'sclear') { mkMenuClose(); return mkClearSel(); } if (a === 'sfill') { mkMenuClose(); return mkFillSel(MU.color); }
 if (a === 'xfok') return mkXfCommit(); if (a === 'xfx') { mkXfCancel(); MU.tool = 'brush'; return muPanel(); }
 if (a === 'xfh' && MKXF) { MKXF.sx *= -1; muDraw(); return mkHud(); } if (a === 'xfv' && MKXF) { MKXF.sy *= -1; muDraw(); return mkHud(); } if (a === 'xf90' && MKXF) { MKXF.rot += Math.PI / 2; muDraw(); return mkHud(); }
 if (a === 'fav') { const k = MU.brush; MU.fav = MU.fav.includes(k) ? MU.fav.filter(x => x !== k) : [...MU.fav, k].slice(-12); MK_SS('nf-mk-fav', MU.fav); return muRight(); }
 if (a === 'preset0') { delete MU_SET[MU.brush]; try { localStorage.setItem('nf-mu-br', JSON.stringify(MU_SET)); } catch (e2) {} return mkBrushChanged(true); }
 if (a === 'psave') { const n = prompt('Name der neuen Vorlage:', B.n + ' (eigene)'); if (!n) return; const p = {...JSON.parse(JSON.stringify(B)), id: 'u_' + uid('p'), n: n.slice(0, 40), grp: 'eigen'}; MKU.push(p); await muStorePut('presets', MKU); MU.presGrp = 'eigen'; return mkPickPreset(p.id); }
 if (a === 'pover') { const i = MKU.findIndex(p => p.id === MU.brush); if (i < 0) return; MKU[i] = {...JSON.parse(JSON.stringify(B)), id: MKU[i].id, n: MKU[i].n, grp: 'eigen'}; delete MU_SET[MU.brush]; try { localStorage.setItem('nf-mu-br', JSON.stringify(MU_SET)); } catch (e2) {} await muStorePut('presets', MKU); toast('Vorlage gespeichert'); return muPanel(); }
 if (a === 'pdel') { if (!confirm(`Vorlage „${B.n}“ löschen?`)) return; MKU = MKU.filter(p => p.id !== MU.brush); await muStorePut('presets', MKU); MU.brush = 'soft'; return muPanel(); } }
function mkLayerAct(a) { const L = muActL(), i = L ? MU.layers.indexOf(L) : -1; if (MKXF) mkXfCommit();
 if (a === 'new') { MU.hn = 'Neue Ebene'; muState(); const n = muNewPaint('Ebene ' + (MU.layers.length + 1)); muAddLayer(n, L); if (MU.tool === 'elem') MU.tool = 'brush'; muPanel(); return muDraw(); }
 if (!L) return;
 if (a === 'dup') { MU.hn = 'Ebene duplizieren'; muState(); const n = {...L, id: muId(), name: L.name + ' Kopie', el: L.el ? {...L.el} : undefined, cv: muCv(muW(), muH()), dirty: true, edirty: true}; if (L.type === 'paint') n.cv.getContext('2d').drawImage(L.cv, 0, 0); muAddLayer(n, L); muPanel(); return muDraw(); }
 if (a === 'up' || a === 'dn') { const j = i + (a === 'up' ? 1 : -1); if (j < 0 || j >= MU.layers.length) return; MU.hn = 'Ebene verschieben'; muState(); [MU.layers[i], MU.layers[j]] = [MU.layers[j], MU.layers[i]]; muPanel(); return muDraw(); }
 if (a === 'merge') { if (i < 1) return toast('Darunter liegt keine Ebene.'); const B = MU.layers[i - 1]; if (B.type !== 'paint') return toast('Zusammenführen geht nur auf eine Malebene darunter.'); MU.hn = 'Zusammenführen'; muState();
  const X = B.cv.getContext('2d'); MU.hn = 'Zusammenführen'; muPush({k: 'paint', id: B.id, x: 0, y: 0, img: X.getImageData(0, 0, muW(), muH())}); if (L.type === 'el' && L.edirty) muElRender(L); const t = muCv(muW(), muH()), tx = t.getContext('2d'); tx.drawImage(L.cv, 0, 0); if (L.clip) { tx.globalCompositeOperation = 'destination-in'; tx.drawImage(B.cv, 0, 0); }
  X.globalAlpha = L.op; X.globalCompositeOperation = B.alock ? 'source-atop' : L.blend; X.drawImage(t, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; B.dirty = true; MU.layers.splice(i, 1); MU.act = B.id; muPanel(); return muDraw(); }
 if (a === 'clear') { if (L.type !== 'paint') return toast('Leeren geht auf Malebenen.'); const X = L.cv.getContext('2d'); MU.hn = 'Ebene leeren'; muPush({k: 'paint', id: L.id, x: 0, y: 0, img: X.getImageData(0, 0, muW(), muH())}); X.clearRect(0, 0, muW(), muH()); L.dirty = true; mkThumbsSoon(); return muDraw(); }
 if (a === 'sym') { if (L.type !== 'paint') return; MU.hn = 'Spiegeln der Ebene'; muState(); L.sym = L.sym === false; muPanel(); return toast(L.sym !== false ? 'Diese Ebene wird gespiegelt bemalt (wenn „Gespiegelt malen“ an ist)' : 'Diese Ebene ohne Spiegeln'); }
 if (a === 'del') { if (!confirm(`Ebene „${L.name}“ löschen?`)) return; MU.hn = 'Ebene löschen'; muState(); MU.layers = MU.layers.filter(l => l !== L); MU.act = (MU.layers[Math.max(0, i - 1)] || MU.layers[MU.layers.length - 1] || {}).id; muPanel(); return muDraw(); } }
function mkBrushChanged(full) { if (full) muRight(); mkBarFull(); muDraw(true); }
function mkInput(e) { const t = e.target, d = t.dataset;
 if (d.mkb) { const v = +t.value; mkBSetPath(MU.brush, d.mkb, v); document.querySelectorAll(`[data-mkv="${d.mkb}"]`).forEach(b => b.textContent = v + ({op: ' %', fl: ' %', hd: ' %', ang: '°', 'tex.st': ' %', airR: ' ms', fade: ' px', 'dyn.rot.amt': '°', 'dyn.col.h': '°', 'dyn.col.sat': ' %', 'dyn.col.v': ' %', 'dyn.scat.amt': '×', 'tex.sc': '×'}[d.mkb] || ''));
  document.querySelectorAll(`input[data-mkb="${d.mkb}"]`).forEach(i => { if (i !== t) i.value = v; }); clearTimeout(t._ic); t._ic = setTimeout(() => { const im = muQ('.mkpre img'), ie = muQ('.mkedh img'); if (im) im.src = mkIcon(MU.brush); if (ie) ie.src = mkIcon(MU.brush); }, 250); return muDraw(true); }
 if (d.mkhsv) { const v = +t.value; if (d.mkhsv === 'h') MU.hsv[0] = v; else MU.hsv[d.mkhsv === 's' ? 1 : 2] = v / 100; MU.color = mkHsv2Hex(...MU.hsv); MU.hsvFor = MU.color; return mkColorSync(); }
 if (t.id === 'mu-colin') { MU.hsvFor = ''; return mkColorSync(); }
 if (t.classList.contains('mkhex')) { const v = t.value.trim(); if (/^#?[0-9a-f]{6}$/i.test(v)) mkSetFG('#' + v.replace('#', '').toLowerCase()); return; }
 if (d.mkg) { const v = +t.value, b = t.parentElement.querySelector('b'); if (d.mkg === 'stab') MU.stab = v / 100; else if (d.mkg === 'axo') { MU.axOff = v; muDraw(); } else MU[d.mkg] = v; if (b) b.textContent = v + ({stab: ' %', tol: ' %', fillOp: ' %', gradOp: ' %', fillGrow: ' px', selFeather: ' px'}[d.mkg] || ''); return; }
 if (d.mkl) { const L = muActL(); if (!L) return; if (d.mkl === 'op') { if (!MU.lop) { MU.hn = 'Deckkraft der Ebene'; muState(); MU.lop = 1; } L.op = +t.value / 100; const b = muQ('[data-mkv="lop"]'); if (b) b.textContent = t.value + ' %'; return muDraw(); } }
 if (d.mkf && MKF) { MKF.v[d.mkf] = +t.value; const b = muQ(`[data-mkv="f${d.mkf}"]`); if (b) b.textContent = t.value + (MK_FILT[MKF.k][1][d.mkf][4] || ''); return mkFiltSoon(); }
 if (d.mkpq) { MU.presQ = t.value; const box = t.parentElement, g = box.querySelector('.mkpgrid'), tmp = document.createElement('div'); tmp.innerHTML = mkPresetsHTML(); if (g) g.replaceWith(tmp.querySelector('.mkpgrid')); } }
function mkChange(e) { const t = e.target, d = t.dataset;
 if (d.mkbs) { let v = t.value; if (d.mkbs === 'tex.pat' && v.startsWith('img:')) { mkBSetPath(MU.brush, 'tex.img', v.slice(4)); muImgLoad(v.slice(4)); mkBSetPath(MU.brush, 'tex.on', 1); } else { mkBSetPath(MU.brush, d.mkbs, v); if (d.mkbs === 'tex.pat') { mkBSetPath(MU.brush, 'tex.img', ''); mkBSetPath(MU.brush, 'tex.on', 1); } } return mkBrushChanged(true); }
 if (d.mkbc) { mkBSetPath(MU.brush, d.mkbc, t.checked ? 1 : 0); return mkBrushChanged(true); }
 if (d.mkopts) { MU[d.mkopts] = t.value; if (d.mkopts === 'smooth') MK_SS('nf-mk-sm', t.value); if (d.mkopts === 'pcurve') MK_SS('nf-mk-pc', t.value); return; }
 if (d.mkchk) { MU[d.mkchk] = t.checked; if (d.mkchk === 'touchPan') MK_SS('nf-mk-tp', t.checked); if (d.mkchk === 'sym') { muBar(); muDraw(); } return; }
 if (d.mkl === 'blend') { const L = muActL(); if (!L) return; MU.hn = 'Mischmodus der Ebene'; muState(); L.blend = t.value; muPanel(); return muDraw(); }
 if (d.mkl === 'op') { MU.lop = 0; mkPanelSoft(); }
 if (d.mkb) { MU.lop = 0; mkIcon(MU.brush); mkBarFull(); if (MU.tab === 'vorlagen') mkPanelSoft(); } }
document.addEventListener('toggle', e => { const s = e.target; if (s.dataset && s.dataset.mksec) MU.open2[s.dataset.mksec] = s.open; }, true);

/* ---------- Tastenkürzel ---------- */
function mkKey(e) { if (!MU.open) return false; const k = e.key, kl = k.length === 1 ? k.toLowerCase() : k, c = e.ctrlKey || e.metaKey, B = muB(MU.brush), done = () => { e.preventDefault(); e.stopImmediatePropagation(); return true; };
 if (c && kl === 'z') { if (MKXF) { mkXfCancel(); return done(); } e.shiftKey ? muRedo() : muUndo(); return done(); } if (c && kl === 'y') { muRedo(); return done(); }
 if (c && kl === 't') { mkSetTool('xf'); return done(); } if (c && kl === 'r') { mkSetTool('rsel'); return done(); }
 if (c && kl === 'a') { e.shiftKey ? mkSelNone() : mkSelAll(); return done(); } if (c && kl === 'd') { mkSelNone(); return done(); } if (c && e.shiftKey && kl === 'i') { mkSelInvert(); return done(); }
 if (c && e.altKey && kl === 'j') { mkSelToLayer(); return done(); } if (c && kl === 'j') { mkLayerAct('dup'); return done(); } if (c && kl === 'e') { mkLayerAct('merge'); return done(); }
 if (c && kl === 'c') { mkCopy(false); return done(); } if (c && kl === 'x') { mkCopy(true); return done(); } if (c && kl === 'v') { mkPaste(); return done(); } if (c && kl === 's') { muSave(); return done(); }
 if (c && e.shiftKey && kl === 'n') { mkLayerAct('new'); return done(); } if (c) return false;
 if (k === 'Insert') { mkLayerAct('new'); return done(); } if (k === 'Delete') { mkClearSel(); return done(); } if (k === 'Backspace') { mkFillSel(e.shiftKey ? MU.bg : MU.color); return done(); }
 if (k === 'Enter') { if (MKXF) mkXfCommit(); if (MKF) mkFiltEnd(true); return done(); } if (k === 'Escape') { if (MKXF) { mkXfCancel(); MU.tool = 'brush'; muPanel(); } else if (MKF) mkFiltEnd(false); else if (MU.drag) { MU.drag = null; MKPV = null; muDraw(); } mkMenuClose(); mkPopClose(); return done(); }
 if (k === 'Tab') { muQ('#mu').classList.toggle('mkfocus'); setTimeout(() => { muLayout(); muDraw(); }, 30); return done(); }
 if (k === ' ') { if (e.shiftKey) MU.rotKey = true; MU.space = true; return done(); }
 if (k === '[' || k === ']') { muBSet(MU.brush, 's', muClamp(+(B.s * (k === ']' ? 1.15 : .87)).toFixed(1), .5, 120)); mkBarLive(true); if (MU.tab === 'pinsel') mkPanelSoft(); muDraw(true); return done(); }
 const tools = {b: 'brush', v: 'line', f: 'fill', g: 'gradient', p: 'pick', t: 'move', j: 'esel', q: 'lsel', w: 'csel', a: 'elem', h: 'hand', z: 'zoom'}; if (tools[kl]) { mkSetTool(tools[kl] === 'gradient' ? 'grad' : tools[kl]); if (kl === 'b') { MU.erase = false; muPanel(); } return done(); }
 if (kl === 'e') { MU.erase = !MU.erase; if (MU.tool !== 'brush') MU.tool = 'brush'; muPanel(); muDraw(true); return done(); }
 if (kl === 'x') { [MU.color, MU.bg] = [MU.bg, MU.color]; MU.hsvFor = ''; muPanel(); return done(); } if (kl === 'd') { MU.color = '#000000'; MU.bg = '#ffffff'; MU.hsvFor = ''; muPanel(); return done(); }
 if (kl === 'i' || kl === 'o') { muBSet(MU.brush, 'op', muClamp(B.op + (kl === 'o' ? 10 : -10), 1, 100)); mkBarLive(true); return done(); }
 if (kl === 'k' || kl === 'l') { mkHsvSync(); MU.hsv[2] = muClamp(MU.hsv[2] + (kl === 'l' ? .05 : -.05), 0, 1); MU.color = mkHsv2Hex(...MU.hsv); MU.hsvFor = MU.color; mkColorSync(); return done(); }
 if (kl === 'm') { mkMirrorView(); return done(); } if (k === '4') { mkRotate(-Math.PI / 12); return done(); } if (k === '6') { mkRotate(Math.PI / 12); return done(); } if (k === '5') { mkRotate(0, true); return done(); }
 if (k === '1') { mkZoom100(); return done(); } if (k === '2') { muFit('gesicht'); return done(); } if (k === '/') { mkPickPreset(MU.prevBrush || 'hard'); return done(); }
 return false; }
function mkKeyUp(e) { if (e.key === ' ' || e.key === 'Shift') MU.rotKey = false; }

/* ---------- Speichern, Bibliothek, Öffnen ---------- */
muSave = async function (...a) { mkXfCommit(); if (MKF) mkFiltEnd(true); return MK_OLD.save(...a); };
muLibLoad = async function () { await MK_OLD.lib(); MKU = (await muStoreGet('presets')) || []; };
