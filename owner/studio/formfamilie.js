/* Form auf alle Farben übertragen (05.12.2026, Inaya: „die schwarzen Schuhe anpassen, dann werden alle anderen Schuhe von der Form automatisch
   angepasst; Oberteil in einer Farbe anpassen, in allen Farben an die neue Version anpassen“).
   Grundlage: die veröffentlichte Fassung vor der Änderung (alt) und die neue Fassung desselben Teils. Daraus wird die Verformung geschätzt
   (zuerst Verschiebung + Größe des ganzen Teils, dann je Randpunkt der neuen Form der passende Randpunkt der alten Form) und jede andere Farbe
   genauso verformt (Moving Least Squares, `autoMlsWarp`). Die Form am Ende ist genau die neue (Deckkraft der neuen Fassung), Muster und Farben
   kommen aus der jeweiligen Farbe. Wo die Farbe an einer Stelle nichts hat (neu dazugemaltes Stück), wird die neue Fassung in die Farbe
   umgerechnet (Farbtabelle aus alt ↔ Farbe an derselben Stelle). Vorder- und Hinterteil (Hinterhaare) getrennt. */
const FF = {busy: false};
const ffFam = p => p.cfam ? 'c:' + p.cfam : 's:' + String(oStamm(p)).toLowerCase().trim();
function ffSiblings(p) { if (!p) return []; const f = ffFam(p);
 return (ST.projects || []).filter(q => q.id !== p.id && !q.del && istFrei(q) && q.g === p.g && q.k === p.k && (q.sub || null) === (p.sub || null)
  && (ffFam(q) === f || (p.cfam && q.id === p.cfam) || q.cfam === p.id || (q.cfam && p.cfam && q.cfam === p.cfam))); }
/* Welche Fassungen? neu = gezeigte bzw. neueste Version, alt = die zuletzt veröffentlichte (wenn neu noch nicht im Shop ist),
   sonst die vorher veröffentlichte (shop.prev), sonst die Version davor */
function ffVers(p) { const vs = p.versions || [], sh = p.shop || {}, neu = (vs.find(v => v.id === ST.showV && p === ST.cur) || vs.at(-1)); if (!neu) return null;
 let alt = sh.version && sh.version !== neu.id ? sh.version : sh.prev && sh.prev !== neu.id ? sh.prev : null;
 if (!alt) { const i = vs.findIndex(v => v.id === neu.id); alt = i > 0 ? vs[i - 1].id : null; }
 const a = vs.find(v => v.id === alt); return a ? {alt: a, neu} : null; }
function ffCv() { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; return c; }
async function ffImgs(p, v) { const r = await pubLayer(p, v), out = {};
 for (const k of ['layer', 'back']) { if (!r[k]) { out[k] = null; continue; } const im = await loadImg(r[k]), c = ffCv(); c.getContext('2d').drawImage(im, 0, 0); out[k] = c.getContext('2d').getImageData(0, 0, FIG.W, FIG.H); }
 return out; }
const ffEmpty = d => { if (!d) return true; for (let i = 3; i < d.data.length; i += 16) if (d.data[i] > 8) return false; return true; };
function ffMask(d, th = 100) { const W = FIG.W, H = FIG.H, m = new Uint8Array(W * H); if (!d) return m; for (let i = 0; i < W * H; i++) m[i] = d.data[i * 4 + 3] > th ? 1 : 0; return m; }
function ffBox(m) { const W = FIG.W, H = FIG.H; let x0 = W, y0 = H, x1 = -1, y1 = -1, n = 0, sx = 0, sy = 0;
 for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y * W + x]) { n++; sx += x; sy += y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
 return n ? {x0, y0, x1, y1, n, cx: sx / n, cy: sy / n} : null; }
function ffEdge(m, step = 5) { const W = FIG.W, H = FIG.H, pts = [], seen = new Set();
 for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!m[i] || (m[i - 1] && m[i + 1] && m[i - W] && m[i + W])) continue;
  const key = ((y / step) | 0) * 10000 + ((x / step) | 0); if (seen.has(key)) continue; seen.add(key); pts.push([x, y]); }
 return pts; }
/* Verschiebung und Größe des ganzen Teils: beste Überdeckung der beiden Formen (auf ein Viertel verkleinert) */
function ffGlobal(mo, mn, bo, bn) { const W = FIG.W, H = FIG.H, q = 4, w = Math.ceil(W / q), h = Math.ceil(H / q), A = new Uint8Array(w * h), B = new Uint8Array(w * h);
 for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, j = ((y / q) | 0) * w + ((x / q) | 0); if (mo[i]) A[j] = 1; if (mn[i]) B[j] = 1; }
 const nb = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (B[y * w + x]) nb.push(x, y);
 const c = [bo.cx / q, bo.cy / q], cn = [bn.cx / q, bn.cy / q]; let best = {s: 1, tx: 0, ty: 0, v: -1};
 const sc = (s, tx, ty) => { let v = 0; for (let k = 0; k < nb.length; k += 2) { const sx = Math.round((nb[k] - cn[0] - tx) / s + c[0]), sy = Math.round((nb[k + 1] - cn[1] - ty) / s + c[1]); if (sx >= 0 && sy >= 0 && sx < w && sy < h && A[sy * w + sx]) v++; } return v; };
 for (let s = 0.86; s <= 1.141; s += 0.02) for (let ty = -10; ty <= 10; ty += 2) for (let tx = -10; tx <= 10; tx += 2) { const v = sc(s, tx, ty); if (v > best.v) best = {s, tx, ty, v}; }
 const b0 = best; for (let s = b0.s - 0.02; s <= b0.s + 0.021; s += 0.01) for (let ty = b0.ty - 2; ty <= b0.ty + 2; ty += 0.5) for (let tx = b0.tx - 2; tx <= b0.tx + 2; tx += 0.5) { const v = sc(s, tx, ty); if (v > best.v) best = {s, tx, ty, v}; }
 /* neu → alt: x_alt = (x_neu − cn − t) / s + c (in vollen Pixeln) */
 return {s: best.s, tx: best.tx * q, ty: best.ty * q, cn: [bn.cx, bn.cy], co: [bo.cx, bo.cy]}; }
/* Kontrollpunkte: Randpunkte der neuen Form (Ziel) → passender Randpunkt der alten Form (Quelle) */
function ffPoints(mo, mn) { const bo = ffBox(mo), bn = ffBox(mn); if (!bo || !bn) return null; const G = ffGlobal(mo, mn, bo, bn);
 const gOf = (x, y) => [(x - G.cn[0] - G.tx) / G.s + G.co[0], (y - G.cn[1] - G.ty) / G.s + G.co[1]];
 const eo = ffEdge(mo, 3), en = ffEdge(mn, 6), C = 16, grid = new Map();
 for (const p of eo) { const k = ((p[1] / C) | 0) * 1000 + ((p[0] / C) | 0); (grid.get(k) || grid.set(k, []).get(k)).push(p); }
 const R = 28, cand = [];
 for (const q of en) { const g = gOf(q[0], q[1]); let bd = R * R, bp = null; const gx = (g[0] / C) | 0, gy = (g[1] / C) | 0;
  for (let yy = gy - 2; yy <= gy + 2; yy++) for (let xx = gx - 2; xx <= gx + 2; xx++) { const L = grid.get(yy * 1000 + xx); if (!L) continue; for (const p of L) { const d = (p[0] - g[0]) ** 2 + (p[1] - g[1]) ** 2; if (d < bd) { bd = d; bp = p; } } }
  cand.push({q, g, r: bp ? [bp[0] - g[0], bp[1] - g[1]] : null}); }
 /* Rest-Verschiebung glätten: Median der Nachbarn im Umkreis von 36 px (gegen falsche Zuordnungen) */
 const has = cand.filter(c => c.r), P = [], Q = [], step = Math.max(1, Math.round(cand.length / 140));
 for (let i = 0; i < cand.length; i += step) { const c = cand[i], nx = [], ny = [];
  for (const d of has) if ((d.q[0] - c.q[0]) ** 2 + (d.q[1] - c.q[1]) ** 2 < 1296) { nx.push(d.r[0]); ny.push(d.r[1]); }
  const med = a => { if (!a.length) return 0; a.sort((x, y) => x - y); return a[a.length >> 1]; };
  P.push([c.g[0] + med(nx), c.g[1] + med(ny)]); Q.push([c.q[0], c.q[1]]); }
 /* Ecken weit außen: halten das Bild ruhig, wo kein Teil ist */
 for (const [x, y] of [[0, 0], [FIG.W - 1, 0], [0, FIG.H - 1], [FIG.W - 1, FIG.H - 1]]) { const g = gOf(x, y); P.push(g); Q.push([x, y]); }
 return {P, Q, G}; }
/* Farbtabelle alt → Farbe (an denselben Stellen), für Stücke, die es in der Farbe nicht gibt */
function ffLut(pairs) { const N = 16 ** 3, cnt = new Float32Array(N), sb = new Float32Array(N * 3), ss = new Float32Array(N * 3); let gc = 0; const gb = [0, 0, 0], gs = [0, 0, 0];
 for (const [a, b] of pairs) { if (!a || !b) continue; const A = a.data, B = b.data;
  for (let i = 0; i < A.length; i += 8) { if (A[i + 3] < 200 || B[i + 3] < 200) continue; const k = (A[i] >> 4) * 256 + (A[i + 1] >> 4) * 16 + (A[i + 2] >> 4);
   cnt[k]++; for (let c = 0; c < 3; c++) { sb[k * 3 + c] += A[i + c]; ss[k * 3 + c] += B[i + c]; gb[c] += A[i + c]; gs[c] += B[i + c]; } gc++; } }
 const near = new Int32Array(N).fill(-1); const filled = []; for (let k = 0; k < N; k++) if (cnt[k] >= 3) { near[k] = k; filled.push(k); }
 return (r, g, b) => { const k = (r >> 4) * 256 + (g >> 4) * 16 + (b >> 4); let j = near[k];
  if (j < 0 && filled.length) { let bd = 1e9; const kr = r >> 4, kg = g >> 4, kb = b >> 4; for (const f of filled) { const d = ((f >> 8) - kr) ** 2 + (((f >> 4) & 15) - kg) ** 2 + ((f & 15) - kb) ** 2; if (d < bd) { bd = d; j = f; } } near[k] = j; }
  if (j < 0) { if (!gc) return [r, g, b]; return [0, 1, 2].map(c => Math.max(0, Math.min(255, gs[c] / gc + ([r, g, b][c] - gb[c] / gc)))); }
  const n = cnt[j]; return [0, 1, 2].map(c => Math.max(0, Math.min(255, ss[j * 3 + c] / n + ([r, g, b][c] - sb[j * 3 + c] / n)))); }; }
function ffWarpOne(alt, neu, sib, lut) { if (!neu || ffEmpty(neu)) return null; if (!sib || ffEmpty(sib)) sib = null;
 const W = FIG.W, H = FIG.H, out = new ImageData(W, H), O = out.data, N = neu.data;
 let wd = null; if (sib && alt && !ffEmpty(alt)) { const pts = ffPoints(ffMask(alt), ffMask(neu));
  if (pts) { const L = new Float32Array(W * H * 4), S = sib.data; for (let i = 0; i < S.length; i += 4) { const a = S[i + 3]; L[i + 3] = a; if (a) { L[i] = S[i]; L[i + 1] = S[i + 1]; L[i + 2] = S[i + 2]; } } wd = autoMlsWarp(L, pts.P, pts.Q, 8); } }
 else if (sib) { wd = new Float32Array(W * H * 4); const S = sib.data; for (let i = 0; i < S.length; i++) wd[i] = S[i]; }
 for (let i = 0; i < N.length; i += 4) { const a = N[i + 3]; if (!a) continue; O[i + 3] = a;
  if (wd && wd[i + 3] > 24) { O[i] = wd[i]; O[i + 1] = wd[i + 1]; O[i + 2] = wd[i + 2]; }
  else { const c = lut(N[i], N[i + 1], N[i + 2]); O[i] = c[0]; O[i + 1] = c[1]; O[i + 2] = c[2]; } }
 return out; }
/* Eine Farbe neu rechnen: {layer, back} als ImageData */
async function ffRechnen(p, vAlt, vNeu, q) { const vq = (q.versions || []).find(x => x.id === (q.shop || {}).version) || (q.versions || []).at(-1); if (!vq) return null;
 const [A, Nn, S] = [FF.alt || (FF.alt = await ffImgs(p, vAlt)), FF.neu || (FF.neu = await ffImgs(p, vNeu)), await ffImgs(q, vq)];
 const lut = ffLut([[A.layer, S.layer], [A.back, S.back]]);
 return {layer: ffWarpOne(A.layer, Nn.layer, S.layer, lut), back: Nn.back && !ffEmpty(Nn.back) ? ffWarpOne(A.back, Nn.back, S.back, lut) : null, vq}; }
function ffUrl(d) { const c = ffCv(); if (d) c.getContext('2d').putImageData(d, 0, 0); return c.toDataURL('image/png'); }
function ffThumb(r, box) { const c = document.createElement('canvas'), s = 150 / Math.max(box.x1 - box.x0 + 20, box.y1 - box.y0 + 20); c.width = c.height = 150; const x = c.getContext('2d');
 const t = ffCv(), tx = t.getContext('2d'); if (r.back) { const b = ffCv(); b.getContext('2d').putImageData(r.back, 0, 0); tx.drawImage(b, 0, 0); } if (r.layer) { const f = ffCv(); f.getContext('2d').putImageData(r.layer, 0, 0); tx.drawImage(f, 0, 0); }
 const w = (box.x1 - box.x0 + 20) * s, h = (box.y1 - box.y0 + 20) * s; x.drawImage(t, box.x0 - 10, box.y0 - 10, box.x1 - box.x0 + 20, box.y1 - box.y0 + 20, (150 - w) / 2, (150 - h) / 2, w, h); return c.toDataURL('image/png'); }
/* Fenster: Vorschau aller Farben, abwählbar, dann speichern + neu veröffentlichen */
async function ffOpen(p, vAltId, vNeuId) { if (FF.busy) return; p = p || ST.cur; if (!p) return;
 if (p === ST.cur && ST.vor) { await keepVersion(true); if (ST.vor) return; p = ST.cur; }   /* offene Änderung zuerst als Version speichern */
 let vAlt = (p.versions || []).find(v => v.id === vAltId), vNeu = (p.versions || []).find(v => v.id === vNeuId);
 if (!vAlt || !vNeu) { const f = ffVers(p); if (f) { vAlt = f.alt; vNeu = f.neu; } }
 if (!vAlt || !vNeu || vAlt.id === vNeu.id) return toast('Es fehlt die alte Fassung: erst das Teil anpassen und speichern.');
 FF.vNeu = vNeu;
 const sibs = ffSiblings(p); if (!sibs.length) return toast('Zu diesem Teil gibt es im Shop keine anderen Farben.');
 FF.busy = true; FF.alt = FF.neu = null; FF.res = {}; FF.p = p; FF.sel = new Set(sibs.map(q => q.id));
 let ov = $('ffov'); if (!ov) { ov = document.createElement('div'); ov.id = 'ffov'; ov.className = 'ffov'; document.body.appendChild(ov); }
 ov.hidden = false; ov.innerHTML = `<div class="ffbox"><div class="ffhd"><b>Form auf alle Farben übertragen</b><button class="pill ico" data-ffx title="Schließen">×</button></div>
  <p class="note">„${esc(p.name)}“ wurde angepasst${(p.shop || {}).version !== vNeu.id ? ' und wird mit neu veröffentlicht' : ''}. So sehen die anderen Farben mit der neuen Form aus. Abgewählte Farben bleiben, wie sie sind.</p>
  <div class="ffgrid">${sibs.map(q => `<label class="ffit" data-ffq="${q.id}"><input type="checkbox" checked data-ffsel="${q.id}"><span class="ffth"><i>rechnet …</i></span><small>${esc(q.name)}</small></label>`).join('')}</div>
  <div class="row"><button class="go" data-ffgo disabled>Übernehmen und neu veröffentlichen</button><button class="btn" data-ffx>Nicht jetzt</button></div><p class="note ffst"></p></div>`;
 try { const bx = ffBox(ffMask((FF.neu = await ffImgs(p, vNeu)).layer, 8)) || {x0: 0, y0: 0, x1: FIG.W - 1, y1: FIG.H - 1};
  for (const q of sibs) { if (ov.hidden) break; await new Promise(r => setTimeout(r, 0));
   try { const r = await ffRechnen(p, vAlt, vNeu, q); if (!r) throw new Error('keine Version'); FF.res[q.id] = r; const el = ov.querySelector(`[data-ffq="${q.id}"] .ffth`); if (el) el.innerHTML = `<img src="${ffThumb(r, bx)}" alt="">`; }
   catch (e) { const el = ov.querySelector(`[data-ffq="${q.id}"]`); if (el) { el.classList.add('bad'); el.querySelector('.ffth').innerHTML = '<i>geht nicht</i>'; el.querySelector('input').checked = false; FF.sel.delete(q.id); } } }
  const go = ov.querySelector('[data-ffgo]'); if (go) go.disabled = false; }
 finally { FF.busy = false; } }
async function ffApply() { const ov = $('ffov'), p = FF.p, ids = [...FF.sel].filter(id => FF.res[id]); if (!ids.length) { ov.hidden = true; return; }
 const st = ov.querySelector('.ffst'), go = ov.querySelector('[data-ffgo]'); go.disabled = true; let ok = 0;
 for (const id of ids) { const q = ST.projects.find(x => x.id === id), r = FF.res[id]; if (!q) continue; st.textContent = `Speichert ${ok + 1} von ${ids.length}: ${q.name} …`;
  try { const fUrl = ffUrl(r.layer), bUrl = r.back ? ffUrl(r.back) : null, front = await STORE.saveImg(fUrl);
   let img = front, extra = {}; if (bUrl) { const back = await STORE.saveImg(bUrl), c = ffCv(), x = c.getContext('2d'); x.drawImage(await loadImg(bUrl), 0, 0); x.drawImage(await loadImg(fUrl), 0, 0); img = await STORE.saveImg(c.toDataURL('image/png')); extra = {teil: front, unter: back, tu: 0}; }
   const v = {id: uid('v'), img, ki: null, ts: Date.now(), g: q.g, k: q.k, sub: q.sub || null, ok: true, ff: p.id, ...extra};
   q.versions = [...(q.versions || []), v]; const L = await pubLayer(q, v), sh = q.shop || {};
   await STORE.publish({id: shopId(q), name: q.name, k: q.k, sub: q.sub || null, g: q.g, paar: sh.sid ? (sh.paar || null) : (q.paar || null), fam: q.fam || null, cfam: q.cfam || null, cf: q.cf || null, cfn: q.cfn || null, t0: sh.t0 || sh.ts || Date.now(), preis: sh.preis ?? PREIS[q.k] ?? 200, thumb: L.thumb}, L.layer, L.back);
   q.shop = {...sh, prev: sh.version, version: v.id, ts: Date.now()}; q.shopTs = Date.now(); q.ts = Date.now(); await STORE.saveProject(q); ok++; }
  catch (e) { toast(`${q.name}: ${e.message || e}`); } }
 if (p.shop && p.shop.version !== FF.vNeu.id) { try { st.textContent = `Veröffentlicht „${p.name}“ neu …`; const v = FF.vNeu, L = await pubLayer(p, v), sh = p.shop;
   await STORE.publish({id: shopId(p), name: p.name, k: p.k, sub: p.sub || null, g: p.g, paar: sh.sid ? (sh.paar || null) : (p.paar || null), fam: p.fam || null, cfam: p.cfam || null, cf: p.cf || null, cfn: p.cfn || null, t0: sh.t0 || sh.ts || Date.now(), preis: sh.preis ?? PREIS[p.k] ?? 200, thumb: L.thumb}, L.layer, L.back);
   p.shop = {...sh, prev: sh.version, version: v.id, ts: Date.now()}; p.shopTs = Date.now(); p.ts = Date.now(); await STORE.saveProject(p); if (ST.cur && ST.cur.id === p.id) ST.cur.shop = p.shop; } catch (e) { toast(`${p.name}: ${e.message || e}`); } }
 ov.hidden = true; toast(`${ok} ${ok === 1 ? 'Farbe hat' : 'Farben haben'} die neue Form und sind neu im Shop`); if (typeof paintPanel === 'function') paintPanel(); }
function ffBtnHTML(p) { if (!p || !istFrei(p) || (!ffVers(p) && !ST.vor)) return ''; const n = ffSiblings(p).length; if (!n) return '';
 return `<button class="btn" data-ffopen title="Die Form dieses Teils (gezeigte bzw. neueste Version) auf die anderen Farben übertragen und alles neu veröffentlichen">Form auf ${n} andere ${n === 1 ? 'Farbe' : 'Farben'} übertragen</button>`; }
document.addEventListener('click', e => { const t = e.target.closest('[data-ffopen],[data-ffx],[data-ffgo]'); if (!t) return;
 if (t.hasAttribute('data-ffopen')) return ffOpen(ST.cur);
 if (t.hasAttribute('data-ffx')) { $('ffov').hidden = true; return; }
 if (t.hasAttribute('data-ffgo')) return ffApply(); });
document.addEventListener('change', e => { const id = e.target.dataset && e.target.dataset.ffsel; if (!id) return; if (e.target.checked) FF.sel.add(id); else FF.sel.delete(id); });
