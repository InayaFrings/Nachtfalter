/* Haut & Augen (Inaya 01.12.2026: „Augenfarbe und Hautfarbe im Studio richtig zuschneiden; für eine Farbe zugeschnitten gilt es für alle; die Farben ändern“).
   Je Figur zwei Masken: Haut (wo der Hautton wirkt) und Augen (Iris, wo die Augenfarbe wirkt). Eine Maske gilt für alle Töne bzw. alle Augenfarben.
   Farben je Ton / Augenfarbe frei wählbar. „In Noctibat veröffentlichen“ rechnet alle Varianten für Frau und Mann aus der Noctibat-Grundfigur
   (/pwa/av2/<g>.webp) und legt sie in shopv2/_haut_<g>_<ton> bzw. shopv2/_auge_<g>_<farbe> ab (k:'_ha'); Noctibat nimmt diese statt der festen Bilder.
   Stand (Farben, Masken als Bild) in studio/data/ha/stand bzw. lokal kv 'ha:stand'. */
/* Augenöffnungen der Figuren v5 (05.12.2026, Inayas neue Figuren; an der Lidlinie abgelesen) */
const HA_EYE = {frau: [[[288,264],[297,259],[310,257],[322,257],[335,259],[344,264],[350,274],[354,283],[357,295],[357,297],[347,298],[335,300],[322,300],[310,298],[300,291],[292,280],[290,270]],
                      [[402,296],[404,286],[409,274],[416,264],[427,258],[440,257],[452,258],[462,260],[469,262],[465,272],[461,285],[455,294],[446,299],[434,301],[421,300],[409,297]]],
                mann: [[[287,245],[296,240],[309,238],[320,238],[333,240],[342,245],[347,254],[351,263],[354,275],[354,277],[344,278],[333,280],[320,280],[309,278],[299,271],[291,260],[289,250]],[[398,276],[400,266],[405,254],[411,245],[422,239],[435,238],[446,239],[456,241],[463,243],[459,252],[455,265],[449,274],[440,279],[429,281],[416,280],[405,277]]]}; /* v1220: Augen der Frau auf den Mann übertragen (Größe .9694, an seinen alten Augenmitten) */
/* Masken, die vor den neuen Figuren gespeichert wurden, passen nicht mehr: dann gelten die Startmasken */
const HA_FIG_TS = 1796482667000;
const HA_F0 = {normal: '#ecc4a6', gebraeunt: '#c48c62', dunkel: '#784e34', blau: '#4682c8', gruen: '#469655', braun: '#7d4e2a'};
const HA_TON = [['normal', 'Normal'], ['gebraeunt', 'Gebräunt'], ['dunkel', 'Dunkelbraun']], HA_AUG = [['blau', 'Blau'], ['gruen', 'Grün'], ['braun', 'Braun']];
const HA = {g: 'frau', mode: 'haut', ton: 'normal', auge: 'blau', tool: 'minus', size: 6, zeigen: true, farben: {...HA_F0}, m: {}, base: {}, ids: {}, undo: [], view: {k: 1, x: 0, y: 0}, ptr: new Map(), offen: false, geaendert: false, mm: null};
const haHex = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16));
const haCanvas = () => { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; return c; };
async function haBase(g) {
 if (HA.base[g]) return HA.base[g];
 const im = await loadImg('/pwa/av2/' + g + '.webp?v=3'), c = haCanvas(), x = c.getContext('2d'); x.drawImage(im, 0, 0);
 const d = x.getImageData(0, 0, FIG.W, FIG.H).data, L = new Float32Array(FIG.W * FIG.H);
 for (let i = 0; i < L.length; i++) L[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2];
 return (HA.base[g] = {d, L});
}
/* Startmasken: Haut = ganze Figur ohne Augenöffnungen, Augen = bisherige Iris aus den Noctibat-Bildern */
async function haStartMaske(g, art) {
 const B = await haBase(g), m = new Uint8Array(FIG.W * FIG.H);
 if (art === 'haut') {
  for (let i = 0; i < m.length; i++) { const k = i * 4; if (!B.d[k + 3]) continue; const l = B.L[i], r = B.d[k], b = B.d[k + 2];   /* nur wo der Hautton auch wirkt: warm (Haut), nicht Stoff, nicht Linien */
   let w = Math.min(1, Math.max(0, (l - 22) / 40)); if (l < 150) w *= Math.max(Math.min(1, Math.max(0, (r - b - 9) / 7)), Math.min(1, Math.max(0, (l - 120) / 30))); m[i] = w > .08 ? 255 : 0; }
  const c = haCanvas(), x = c.getContext('2d'); x.fillStyle = '#000';
  for (const P of HA_EYE[g]) { x.beginPath(); P.forEach(([px, py], k) => k ? x.lineTo(px, py) : x.moveTo(px, py)); x.closePath(); x.fill(); }
  const e = x.getImageData(0, 0, FIG.W, FIG.H).data; for (let i = 0; i < m.length; i++) if (e[i * 4 + 3] > 127) m[i] = 0;
  return m;
 }
 if (art === 'linse') {   /* Linsen-Bereich (06.12.2026, Inaya: „die Vermessung der Augen säubern“): Start = Augeninneres aus HA_EYE + Augenweiß (muEyeInner) */
  const e = muEyeInner(await figur(g), g).getContext('2d').getImageData(0, 0, FIG.W, FIG.H).data; for (let i = 0; i < m.length; i++) m[i] = e[i * 4 + 3] > 127 ? 255 : 0; return m; }
 try { const im = await loadImg('/pwa/av2/auge-' + g + '-blau.webp?v=3'), c = haCanvas(), x = c.getContext('2d'); x.drawImage(im, 0, 0);
  const e = x.getImageData(0, 0, FIG.W, FIG.H).data; for (let i = 0; i < m.length; i++) if (e[i * 4 + 3] > 8) m[i] = 255; } catch (e) { /* ohne Startmaske */ }
 return m;
}
function haMaskZuBild(m) { const c = haCanvas(), x = c.getContext('2d'), im = x.createImageData(FIG.W, FIG.H); for (let i = 0; i < m.length; i++) im.data[i * 4 + 3] = m[i]; x.putImageData(im, 0, 0); return c.toDataURL('image/png'); }
async function haBildZuMask(url) { const im = await loadImg(url), c = haCanvas(), x = c.getContext('2d'); x.drawImage(im, 0, 0); const e = x.getImageData(0, 0, FIG.W, FIG.H).data, m = new Uint8Array(FIG.W * FIG.H); for (let i = 0; i < m.length; i++) m[i] = e[i * 4 + 3]; return m; }
async function haStandLaden() {
 let s = null; try { s = LOCAL ? await kvGet('ha:stand') : ((await fbDb.doc('studio/data/ha/stand').get()).data() || null); } catch (e) { /* noch nichts gespeichert */ }
 if (s) { HA.farben = {...HA_F0, ...(s.farben || {})}; HA.ids = (s.ts || 0) >= HA_FIG_TS ? s.masken || {} : {}; }
}
async function haMaske(g, art) {
 HA.m[g] = HA.m[g] || {}; if (HA.m[g][art]) return HA.m[g][art];
 const id = HA.ids && HA.ids[g] && HA.ids[g][art];
 if (id) { try { const u = await STORE.loadImg(id); if (u) return (HA.m[g][art] = await haBildZuMask(u)); } catch (e) { /* Startmaske */ } }
 return (HA.m[g][art] = await haStartMaske(g, art));
}
async function haSpeichern(still) {
 const masken = JSON.parse(JSON.stringify(HA.ids || {}));
 for (const g of Object.keys(HA.m)) for (const art of Object.keys(HA.m[g])) { const m = HA.m[g][art]; if (!m || !m._neu) continue; masken[g] = masken[g] || {}; masken[g][art] = await STORE.saveImg(haMaskZuBild(m)); m._neu = false; }
 const s = {farben: HA.farben, masken, ts: Date.now()}; HA.ids = masken;
 if (LOCAL) await kvPut('ha:stand', s); else await fbDb.doc('studio/data/ha/stand').set(s);
 HA.geaendert = false; if (!still) toast('Haut & Augen gespeichert');
}
/* Hautton: Licht und Schatten bleiben, Stoff (fast grau) und Linien (fast schwarz) bleiben, nur in der Haut-Maske */
function haHaut(B, m, T, out, x0, y0, x1, y1) {
 const d = B.d, W = FIG.W;
 for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
  const i = y * W + x, k = i * 4; out[k] = d[k]; out[k + 1] = d[k + 1]; out[k + 2] = d[k + 2]; out[k + 3] = d[k + 3]; if (!m[i] || !d[k + 3]) continue;
  const l = B.L[i]; let w = Math.min(1, Math.max(0, (l - 15) / 45)); w = w * w * (3 - 2 * w);   /* (01.12.2026) im Bereich zählt nur die Helligkeit: Kanten zwischen Haut und Linie werden mitgefärbt, sonst blieben helle Ränder */
  w *= m[i] / 255; const s = l / 212, hl = Math.max(0, l - 232) * .6;
  for (let c = 0; c < 3; c++) out[k + c] = d[k + c] * (1 - w) + Math.min(255, T[c] * s + hl) * w;
 }
}
/* Wirksame Haut-Maske: der Bereich plus 3 px Rand (Kantenpixel an Linien und am Umriss), nie in die Augenöffnungen und nie außerhalb der Figur */
const HA_EYEM = {};
function haEyeMask(g) { if (HA_EYEM[g]) return HA_EYEM[g]; const c = haCanvas(), x = c.getContext('2d'); x.fillStyle = '#000';
 for (const P of HA_EYE[g]) { x.beginPath(); P.forEach(([px, py], k) => k ? x.lineTo(px, py) : x.moveTo(px, py)); x.closePath(); x.fill(); }
 const e = x.getImageData(0, 0, FIG.W, FIG.H).data, m = new Uint8Array(FIG.W * FIG.H); for (let i = 0; i < m.length; i++) m[i] = e[i * 4 + 3] > 127 ? 1 : 0; return (HA_EYEM[g] = m); }
/* Kleidung der Grundfigur (Top, Shorts): große dunkle, fast graue Flächen; bleibt immer ungefärbt. Öffnen mit 3 px nimmt dünne Linien und Kanten heraus. */
const HA_STOFF = {};
function haStoff(g, B) { if (HA_STOFF[g]) return HA_STOFF[g]; const W = FIG.W, H = FIG.H, N = W * H, d = B.d; let a = new Uint8Array(N);
 for (let i = 0; i < N; i++) a[i] = d[i * 4 + 3] && B.L[i] < 130 && d[i * 4] - d[i * 4 + 2] < 12 ? 1 : 0;
 const pass = (src, r, op) => { const t = new Uint8Array(N), o = new Uint8Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = op ? 0 : 1; for (let k = -r; k <= r; k++) { const xx = x + k; const q = xx < 0 || xx >= W ? 0 : src[y * W + xx]; v = op ? (v | q) : (v & q); } t[y * W + x] = v; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = op ? 0 : 1; for (let k = -r; k <= r; k++) { const yy = y + k; const q = yy < 0 || yy >= H ? 0 : t[yy * W + x]; v = op ? (v | q) : (v & q); } o[y * W + x] = v; } return o; };
 a = pass(pass(a, 5, 1), 5, 0); a = pass(pass(a, 4, 0), 4, 1);   /* 23.12.2026 (Inaya: Top und Shorts wurden an hellen Stellen mitgefärbt): erst schließen (Glanzlichter im Stoff), dann öffnen */
 const seen = new Uint8Array(N), keep = new Uint8Array(N);                        /* nur große Flächen (Top, Shorts), keine Stücke von Umriss oder Wimpern */
 for (let s0 = 0; s0 < N; s0++) { if (!a[s0] || seen[s0]) continue; const st = [s0], comp = []; seen[s0] = 1;
  while (st.length) { const j = st.pop(); comp.push(j); const x = j % W; for (const k of [x > 0 ? j - 1 : -1, x < W - 1 ? j + 1 : -1, j - W, j + W]) if (k >= 0 && k < N && a[k] && !seen[k]) { seen[k] = 1; st.push(k); } }
  if (comp.length > 9000) for (const j of comp) keep[j] = 1; }
 for (let i = 0; i < N; i++) if (keep[i] && (!d[i * 4 + 3] || (B.L[i] > 165 && d[i * 4] - d[i * 4 + 2] >= 8))) keep[i] = 0;   /* helle warme Haut daneben bleibt Haut */
 return (HA_STOFF[g] = keep); }
function haEff(g, m, B, rect) {
 const W = FIG.W, H = FIG.H, E = haEyeMask(g), full = !m._eff || !rect; if (!full && m._effV === m._v) return m._eff;
 const eff = full ? (m._eff = new Uint8Array(W * H)) : m._eff, R = full ? [0, 0, W, H] : rect.map(Math.round);
 const x0 = Math.max(1, R[0] - 4), y0 = Math.max(1, R[1] - 4), x1 = Math.min(W - 1, R[2] + 4), y1 = Math.min(H - 1, R[3] + 4);
 const tmp = new Uint8Array((x1 - x0 + 4) * (y1 - y0 + 4)), tw = x1 - x0 + 4, at = (x, y) => (y - y0 + 2) * tw + (x - x0 + 2);
 for (let y = y0 - 2; y < y1 + 2; y++) for (let x = x0 - 2; x < x1 + 2; x++) if (x >= 0 && y >= 0 && x < W && y < H) tmp[at(x, y)] = m[y * W + x];
 for (let pass = 0; pass < 3; pass++) { const src = tmp.slice(); for (let y = y0 - 1; y < y1 + 1; y++) for (let x = x0 - 1; x < x1 + 1; x++) { if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) continue; const i = y * W + x, t = at(x, y); if (src[t] === 255 || !B.d[i * 4 + 3] || E[i]) continue;
   const v = Math.max(src[t - 1], src[t + 1], src[t - tw], src[t + tw]); if (v > tmp[t]) tmp[t] = v; } }
 const S = haStoff(g, B); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * W + x; eff[i] = S[i] ? 0 : tmp[at(x, y)]; }
 m._effV = m._v; return eff; }
/* Augenfarbe: nur in der Augen-Maske; Glanzpunkt bleibt, Dunkles (Pupille, Lidlinie) bleibt; Ergebnis = durchsichtige Ebene */
function haMitte(B, m) { const ls = []; for (let i = 0; i < m.length; i++) if (m[i] > 127 && B.L[i] > 25 && B.L[i] < 205) ls.push(B.L[i]); ls.sort((a, b) => a - b); return (ls[ls.length >> 1] || 80) / 255; }
function haAuge(B, m, T, mm, out, x0, y0, x1, y1) {
 const W = FIG.W, Tn = T.map(v => v / 255);
 for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
  const i = y * W + x, k = i * 4; out[k] = out[k + 1] = out[k + 2] = out[k + 3] = 0; if (!m[i]) continue; const l = B.L[i] / 255;   /* (01.12.2026, Inaya: „manche Stellen sind gesperrt“) überall, wo gemalt ist, keine Sperre für Helles oder Dunkles mehr */
  for (let c = 0; c < 3; c++) out[k + c] = 255 * (l < mm ? Tn[c] * l / mm : Tn[c] + (1 - Tn[c]) * (l - mm) / (1 - mm) * .7);
  out[k + 3] = m[i];
 }
}
/* ---------- Ansicht ---------- */
let HAIMG = null, HATMP = null;
async function haMalen(rect) {
 const g = HA.g, B = await haBase(g), mh = await haMaske(g, 'haut'), ma = await haMaske(g, 'auge'), c = $('ha-cv'); if (!c) return; const x = c.getContext('2d');
 if (!HAIMG) { HAIMG = x.createImageData(FIG.W, FIG.H); HATMP = new Uint8ClampedArray(FIG.W * FIG.H * 4); }
 const o = HAIMG.data, R = rect ? rect.map(Math.round) : [0, 0, FIG.W, FIG.H], X0 = Math.max(0, R[0]), Y0 = Math.max(0, R[1]), X1 = Math.min(FIG.W, R[2]), Y1 = Math.min(FIG.H, R[3]); if (X1 <= X0 || Y1 <= Y0) return;
 const ml = HA.mode === 'linse' ? await haMaske(g, 'linse') : null;
 if (HA.mode === 'haut') haHaut(B, haEff(g, mh, B, rect), haHex(HA.farben[HA.ton]), o, X0, Y0, X1, Y1);
 else if (ml) { for (let y = Y0; y < Y1; y++) for (let xx = X0; xx < X1; xx++) { const k = (y * FIG.W + xx) * 4; o[k] = B.d[k]; o[k + 1] = B.d[k + 1]; o[k + 2] = B.d[k + 2]; o[k + 3] = B.d[k + 3]; } }
 else {
  for (let y = Y0; y < Y1; y++) for (let xx = X0; xx < X1; xx++) { const k = (y * FIG.W + xx) * 4; o[k] = B.d[k]; o[k + 1] = B.d[k + 1]; o[k + 2] = B.d[k + 2]; o[k + 3] = B.d[k + 3]; }
  if (HA.mm == null) HA.mm = haMitte(B, ma); haAuge(B, ma, haHex(HA.farben[HA.auge]), HA.mm, HATMP, X0, Y0, X1, Y1);
  for (let y = Y0; y < Y1; y++) for (let xx = X0; xx < X1; xx++) { const k = (y * FIG.W + xx) * 4, a = HATMP[k + 3] / 255; if (a) for (let q = 0; q < 3; q++) o[k + q] = o[k + q] * (1 - a) + HATMP[k + q] * a; }
 }
 if (HA.zeigen || ml) { const m = ml || (HA.mode === 'haut' ? mh : ma), op = HA.mode === 'haut' ? .3 : .55;
  for (let y = Y0; y < Y1; y++) for (let xx = X0; xx < X1; xx++) { const i = y * FIG.W + xx, k = i * 4; if (!m[i]) continue; const a = op * m[i] / 255;
   o[k] = o[k] * (1 - a) + 170 * a; o[k + 1] = o[k + 1] * (1 - a) + 110 * a; o[k + 2] = o[k + 2] * (1 - a) + 255 * a; if (!o[k + 3]) o[k + 3] = Math.round(255 * a); } }
 x.putImageData(HAIMG, 0, 0, X0, Y0, X1 - X0, Y1 - Y0);
}
function haView() { const c = $('ha-cv'), v = HA.view; if (c) c.style.transform = `translate(${v.x}px,${v.y}px) scale(${v.k})`; }
function haFit() {
 const st = $('ha-stage'); if (!st) return; const r = st.getBoundingClientRect(), H = HA.g === 'mann' ? 252 : 278;
 const box = HA.mode !== 'haut' ? [265, H - 55, 495, H + 45] : [180, 60, 590, 1600], k = Math.min(r.width / (box[2] - box[0]), r.height / (box[3] - box[1])) * .95;
 HA.view = {k, x: r.width / 2 - (box[0] + box[2]) / 2 * k, y: r.height / 2 - (box[1] + box[3]) / 2 * k}; haView();
}
function haIco(k) { return `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k]}</svg>`; }
function haPanel() {
 const P = $('ha-p'); if (!P) return; const F = HA.mode === 'haut' ? HA_TON : HA_AUG, cur = HA.mode === 'haut' ? HA.ton : HA.auge, col = HA.farben[cur], nm = F.find(f => f[0] === cur)[1], li = HA.mode === 'linse';
 P.innerHTML = `<div class="row">${[['haut', 'Hautfarbe'], ['auge', 'Augenfarbe'], ['linse', 'Linsen-Bereich']].map(([k, n]) => `<button class="chip${HA.mode === k ? ' on' : ''}" data-ham="${k}">${n}</button>`).join('')}</div>
  <p class="note">${li ? 'Lila = hier dürfen Kontaktlinsen liegen: das ganze Innere des Auges bis an die Lidlinie (Iris und Augenweiß). Mit dem Radierer wegnehmen, was über die Lidlinie oder die Wimpern geht, mit dem Pinsel Lücken füllen. Speichern, dann passt Claude die Linsen daran an.' : HA.mode === 'haut' ? 'Lila = hier wirkt der Hautton. Mit dem Radierer Stellen herausnehmen, mit dem Pinsel dazunehmen. Gilt für alle Hauttöne. Linien und Kleidung bleiben auch im Lila dunkel.' : 'Lila = hier wirkt die Augenfarbe. Überall, wo du malst, wird gefärbt (Helles heller, Dunkles dunkler). Den Glanzpunkt am besten mit dem Radierer frei lassen. Gilt für alle Augenfarben.'}</p>
  ${li ? '' : `<label class="halbl">Farbe ansehen</label><div class="row">${F.map(([k, n]) => `<button class="chip${cur === k ? ' on' : ''}" data-hav="${k}">${n}</button>`).join('')}</div>
  <label class="halbl">Farbe für „${nm}“</label><div class="row"><input type="color" id="ha-col" value="${col}"><button class="btn" data-haf="1">Standardfarbe</button></div>`}
  <label class="halbl">Bereich zuschneiden</label>
  <div class="row hatools">${[['hand', 'hand', 'Ansicht verschieben'], ['plus', 'zplus', 'Pinsel: Bereich dazu'], ['minus', 'radier', 'Radierer: Bereich weg']].map(([t, i, n]) => `<button class="pill ico${HA.tool === t ? ' on' : ''}" data-hat="${t}" title="${n}" aria-label="${n}">${haIco(i)}</button>`).join('')}
   <label class="pill sz" title="Größe">${haIco('groesse')}<input type="range" min="1" max="60" value="${HA.size}" id="ha-sz" aria-label="Größe"><span class="szn" id="ha-szn">${HA.size}</span></label>
   <button class="pill ico" data-haundo="1" title="Rückgängig" aria-label="Rückgängig"${HA.undo.length ? '' : ' disabled'}>${haIco('undo')}</button>
   <button class="pill ico${HA.zeigen ? ' on' : ''}" data-hazeig="1" title="Bereich lila zeigen" aria-label="Bereich lila zeigen">${haIco('vorlage')}</button>
   <button class="pill" data-hastart="1" title="Bereich auf den Anfang zurücksetzen">Bereich zurücksetzen</button></div>
  ${HA.mode !== 'haut' ? '<div class="row"><button class="pill" data-hasym="1" title="Bereich des rechten Auges gespiegelt aufs linke Auge legen">Rechtes Auge auf das linke übertragen</button><button class="pill" data-hasym="0" title="Bereich des linken Auges gespiegelt aufs rechte Auge legen">Linkes auf das rechte</button></div>' : ''}
  <div class="row haend"><button class="btn" data-hasave="1">Speichern</button>${li ? '' : '<button class="go" data-hapub="1">In Noctibat veröffentlichen</button>'}</div>
  ${li ? '<p class="note">Der Linsen-Bereich wird nur gespeichert, nicht veröffentlicht. Frau und Mann haben je einen eigenen Bereich (oben umschalten).</p>' : '<p class="note">Veröffentlichen rechnet alle Hauttöne und Augenfarben für Frau und Mann neu und ersetzt sie in Noctibat.</p>'}`;
}
async function haAuf() {
 HA.offen = true; const el = $('ha'); el.hidden = false; document.body.style.overflow = 'hidden'; HA.g = ST.g === 'mann' ? 'mann' : 'frau'; await haStandLaden();
 el.innerHTML = `<div class="ohead"><h2>Haut & Augen</h2><div class="seg">${[['frau', 'Frau'], ['mann', 'Mann']].map(([g, n]) => `<button data-hag="${g}" class="${HA.g === g ? 'on' : ''}">${n}</button>`).join('')}</div>
  <button class="pill ico" data-hazu="1" aria-label="Schließen" title="Schließen"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
  <div class="hagrid"><div class="hastage" id="ha-stage"><canvas id="ha-cv" width="${FIG.W}" height="${FIG.H}"></canvas></div><div class="panel hap" id="ha-p"></div></div>`;
 haPanel(); haFit(); await haMalen();
}
async function haZu() { if (HA.geaendert && confirm('Änderungen an Haut & Augen speichern?')) await haSpeichern(); $('ha').hidden = true; document.body.style.overflow = ''; HA.offen = false; }
async function haVeroeffentlichen() {
 if (!confirm('Alle Hauttöne und Augenfarben für Frau und Mann neu rechnen und in Noctibat ersetzen?')) return;
 await haSpeichern(true);
 const webp = (() => { const c = document.createElement('canvas'); c.width = c.height = 2; return c.toDataURL('image/webp').startsWith('data:image/webp'); })(); let n = 0;
 for (const g of ['frau', 'mann']) {
  const B = await haBase(g), mh = await haMaske(g, 'haut'), ma = await haMaske(g, 'auge'), mm = haMitte(B, ma), c = haCanvas(), x = c.getContext('2d'), im = x.createImageData(FIG.W, FIG.H);
  for (const [ton] of HA_TON) { toast(`Wird gerechnet und hochgeladen … ${++n} von 12`); haHaut(B, haEff(g, mh, B), haHex(HA.farben[ton]), im.data, 0, 0, FIG.W, FIG.H); x.putImageData(im, 0, 0);
   await STORE.publish({id: `_haut_${g}_${ton}`, name: 'Hautton ' + ton, k: '_ha', g}, webp ? c.toDataURL('image/webp', .9) : c.toDataURL('image/png')); }
  for (const [au] of HA_AUG) { toast(`Wird gerechnet und hochgeladen … ${++n} von 12`); haAuge(B, ma, haHex(HA.farben[au]), mm, im.data, 0, 0, FIG.W, FIG.H); x.putImageData(im, 0, 0);
   await STORE.publish({id: `_auge_${g}_${au}`, name: 'Augenfarbe ' + au, k: '_ha', g}, c.toDataURL('image/png')); }
 }
 toast('Veröffentlicht: Noctibat zeigt jetzt die neuen Hauttöne und Augenfarben');
}
/* ---------- Bedienung ---------- */
document.addEventListener('click', async ev => {
 const t = ev.target.closest('#b-ha,[data-hazu],[data-hag],[data-ham],[data-hav],[data-haf],[data-hat],[data-haundo],[data-hazeig],[data-hastart],[data-hasave],[data-hapub],[data-hasym]'); if (!t) return;
 if (t.id === 'b-ha') return haAuf();
 if (t.dataset.hazu) return haZu();
 if (t.dataset.hag) { HA.g = t.dataset.hag; HA.mm = null; HA.undo = []; document.querySelectorAll('[data-hag]').forEach(b => b.classList.toggle('on', b.dataset.hag === HA.g)); haFit(); return haMalen(); }
 if (t.dataset.ham) { HA.mode = t.dataset.ham; HA.undo = []; haPanel(); haFit(); return haMalen(); }
 if (t.dataset.hav) { if (HA.mode === 'haut') HA.ton = t.dataset.hav; else HA.auge = t.dataset.hav; haPanel(); return haMalen(); }
 if (t.dataset.haf) { const k = HA.mode === 'haut' ? HA.ton : HA.auge; HA.farben[k] = HA_F0[k]; HA.geaendert = true; haPanel(); return haMalen(); }
 if (t.dataset.hat) { HA.tool = t.dataset.hat; return haPanel(); }
 if (t.dataset.hazeig) { HA.zeigen = !HA.zeigen; haPanel(); return haMalen(); }
 if (t.dataset.haundo) { const u = HA.undo.pop(); if (u) { u._neu = true; HA.m[HA.g][HA.mode] = u; HA.mm = null; HA.geaendert = true; } haPanel(); return haMalen(); }
 if (t.dataset.hasym) { haSym(+t.dataset.hasym); haPanel(); return haMalen(); }
 if (t.dataset.hastart) { if (!confirm('Bereich auf den Anfang zurücksetzen?')) return; HA.undo.push(HA.m[HA.g][HA.mode]); const m = await haStartMaske(HA.g, HA.mode); m._neu = true; HA.m[HA.g][HA.mode] = m; HA.mm = null; HA.geaendert = true; haPanel(); return haMalen(); }
 if (t.dataset.hasave) return haSpeichern();
 if (t.dataset.hapub) { try { await haVeroeffentlichen(); } catch (e) { toast('Veröffentlichen hat nicht geklappt: ' + (e.message || e)); } }
});
document.addEventListener('input', ev => {
 const t = ev.target; if (!HA.offen) return;
 if (t.id === 'ha-sz') { HA.size = +t.value; const n = $('ha-szn'); if (n) n.textContent = HA.size; }
 if (t.id === 'ha-col') { const k = HA.mode === 'haut' ? HA.ton : HA.auge; HA.farben[k] = t.value; HA.geaendert = true; clearTimeout(HA.ct); HA.ct = setTimeout(() => haMalen(), 60); }
});
/* Augen-Bereich spiegeln (05.12.2026, Inaya: „die rechte Seite, wie ich das beim Auge gemacht habe, auch auf die linke Seite“).
   von = 1: Auge rechts im Bild → links. Gespiegelt um die Mitte der beiden Augenöffnungen (HA_EYE), Breite/Höhe auf die Zielöffnung gestreckt. */
function haSym(von) { const g = HA.g, art = HA.mode === 'linse' ? 'linse' : 'auge', m = HA.m[g] && HA.m[g][art]; if (!m) return; const W = FIG.W, H = FIG.H;
 const bx = P => { const xs = P.map(p => p[0]), ys = P.map(p => p[1]); return {x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys)}; };
 const S = bx(HA_EYE[g][von]), D = bx(HA_EYE[g][1 - von]), sx = (S.x1 - S.x0) / (D.x1 - D.x0), sy = (S.y1 - S.y0) / (D.y1 - D.y0), pad = 14;
 HA.undo.push(m.slice()); if (HA.undo.length > 20) HA.undo.shift(); const n = m.slice();
 for (let y = Math.max(0, D.y0 - pad); y <= Math.min(H - 1, D.y1 + pad); y++) for (let x = Math.max(0, D.x0 - pad); x <= Math.min(W - 1, D.x1 + pad); x++) {
  const fx = S.x1 - (x - D.x0) * sx, fy = S.y0 + (y - D.y0) * sy, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
  if (x0 < 0 || y0 < 0 || x0 >= W - 1 || y0 >= H - 1) { n[y * W + x] = 0; continue; }
  const v = m[y0 * W + x0] * (1 - tx) * (1 - ty) + m[y0 * W + x0 + 1] * tx * (1 - ty) + m[(y0 + 1) * W + x0] * (1 - tx) * ty + m[(y0 + 1) * W + x0 + 1] * tx * ty; n[y * W + x] = Math.round(v); }
 n._neu = true; HA.m[g][art] = n; HA.mm = null; HA.geaendert = true; toast(von ? 'Rechtes Auge aufs linke übertragen' : 'Linkes Auge aufs rechte übertragen'); }
const haPos = ev => { const r = $('ha-cv').getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * FIG.W, (ev.clientY - r.top) / r.height * FIG.H]; };
function haDab(a, b) {
 const m = HA.m[HA.g][HA.mode], v = HA.tool === 'plus' ? 255 : 0, r = HA.size / 2, B = HA.base[HA.g], W = FIG.W, n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.max(.5, r * .4)));
 for (let s = 0; s <= n; s++) { const px = a[0] + (b[0] - a[0]) * s / n, py = a[1] + (b[1] - a[1]) * s / n;
  for (let y = Math.floor(py - r); y <= Math.ceil(py + r); y++) for (let x = Math.floor(px - r); x <= Math.ceil(px + r); x++) {
   if (x < 0 || y < 0 || x >= W || y >= FIG.H || (x + .5 - px) ** 2 + (y + .5 - py) ** 2 > Math.max(.25, r * r)) continue; const i = y * W + x; if (v && !B.d[i * 4 + 3]) continue; m[i] = v; } }
 m._neu = true; m._v = (m._v || 0) + 1; HA.geaendert = true; if (HA.mode === 'auge') HA.mm = null; const pad = r + 4;
 haMalen([Math.min(a[0], b[0]) - pad, Math.min(a[1], b[1]) - pad, Math.max(a[0], b[0]) + pad, Math.max(a[1], b[1]) + pad]);
}
document.addEventListener('pointerdown', ev => {
 if (!HA.offen || !ev.target.closest('#ha-stage')) return; ev.preventDefault(); const st = $('ha-stage'); try { st.setPointerCapture(ev.pointerId); } catch (e) { /* egal */ }
 HA.ptr.set(ev.pointerId, {x: ev.clientX, y: ev.clientY});
 if (HA.ptr.size === 2) {                                            /* zwei Finger: zoomen und verschieben, angefangener Strich zählt nicht */
  if (HA.strich) { const u = HA.undo.pop(); if (u) { u._neu = true; HA.m[HA.g][HA.mode] = u; haMalen(); } HA.strich = false; }
  const [p, q] = [...HA.ptr.values()]; HA.pinch = {d: Math.hypot(p.x - q.x, p.y - q.y), cx: (p.x + q.x) / 2, cy: (p.y + q.y) / 2, k: HA.view.k, vx: HA.view.x, vy: HA.view.y}; return; }
 if (HA.ptr.size > 1) return;
 if (HA.tool === 'hand') { HA.pan = {x: ev.clientX, y: ev.clientY, vx: HA.view.x, vy: HA.view.y}; return; }
 const m = HA.m[HA.g] && HA.m[HA.g][HA.mode]; if (!m) return; HA.undo.push(m.slice()); if (HA.undo.length > 20) HA.undo.shift();
 HA.strich = true; HA.last = haPos(ev); haDab(HA.last, HA.last);
});
document.addEventListener('pointermove', ev => {
 if (!HA.offen || !HA.ptr.has(ev.pointerId)) return; HA.ptr.set(ev.pointerId, {x: ev.clientX, y: ev.clientY});
 if (HA.pinch && HA.ptr.size === 2) { const [p, q] = [...HA.ptr.values()], P = HA.pinch, r = $('ha-stage').getBoundingClientRect(), k = Math.max(.2, Math.min(40, P.k * Math.hypot(p.x - q.x, p.y - q.y) / P.d));
  const c0x = P.cx - r.left, c0y = P.cy - r.top, c1x = (p.x + q.x) / 2 - r.left, c1y = (p.y + q.y) / 2 - r.top;
  HA.view = {k, x: c1x - (c0x - P.vx) * k / P.k, y: c1y - (c0y - P.vy) * k / P.k}; haView(); return; }
 if (HA.pan) { HA.view = {k: HA.view.k, x: HA.pan.vx + ev.clientX - HA.pan.x, y: HA.pan.vy + ev.clientY - HA.pan.y}; haView(); return; }
 if (HA.strich) { const p = haPos(ev); haDab(HA.last, p); HA.last = p; }
});
const haEnde = ev => { if (!HA.offen) return; HA.ptr.delete(ev.pointerId); if (HA.ptr.size < 2) HA.pinch = null; if (!HA.ptr.size) { HA.pan = null; if (HA.strich) { HA.strich = false; haPanel(); } } };
document.addEventListener('pointerup', haEnde); document.addEventListener('pointercancel', haEnde);
document.addEventListener('wheel', ev => {
 if (!HA.offen || !ev.target.closest('#ha-stage')) return; ev.preventDefault(); const v = HA.view, r = $('ha-stage').getBoundingClientRect();
 if (!ev.ctrlKey) { HA.view = {k: v.k, x: v.x - ev.deltaX, y: v.y - ev.deltaY}; return haView(); }
 const k = Math.max(.2, Math.min(40, v.k * Math.exp(-ev.deltaY * .01))), px = ev.clientX - r.left, py = ev.clientY - r.top;
 HA.view = {k, x: px - (px - v.x) * k / v.k, y: py - (py - v.y) * k / v.k}; haView();
}, {passive: false});
