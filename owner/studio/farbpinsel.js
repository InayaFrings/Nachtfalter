/* Noctibat Fashion-Studio: Farbstift und Farbradierer (Inaya 02.12.2026: „wenn man nicht alles ausgewählt bekommt, um es einzufärben, neben den Stiften rechts
   noch der Farbstift, um die Stellen, die nicht getroffen wurden, einzufärben, und der Farbradierer, um die Farben auszufärben“).
   Farbstift: malt die zuletzt gewählte Umfärbung (Farbfeld bzw. „Farbe anpassen“) auf die Stellen unter dem Pinsel, Licht und Schatten bleiben. Gerechnet wird
   aus den Farben vor dem Umfärben (haarBasis bzw. farbBasisAdj), dadurch wird nichts doppelt gefärbt. Farbradierer: holt dort die Farben vor dem Umfärben zurück.
   Durchsichtigkeit ändert sich nie, Deckkraft und weicher Rand wie beim Stift. Beim Farbfeld mit Auswahl wächst bzw. schrumpft die Auswahl mit, damit eine spätere
   andere Farbe die nachgemalten Stellen mitnimmt. */
ICO.farbstift = '<path d="M4 20l1.2-4.6L14 6.6a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8z"/><path d="M12.6 8l3.4 3.4"/><path d="M20.5 16.2c0 1.2-.9 2.1-2 2.1s-2-.9-2-2.1c0-1.2 2-3.5 2-3.5s2 2.3 2 3.5z" fill="currentColor"/>';
ICO.farbradier = '<path d="M14 4.5l5.5 5.5-8 8H6.5l-3-3z"/><path d="M9 9.5l5.5 5.5"/><path d="M6.5 18H12"/><path d="M21 17.3c0 1-.8 1.8-1.8 1.8s-1.7-.8-1.7-1.8c0-1 1.7-3 1.7-3s1.8 2 1.8 3z"/><path d="M16.8 20.6l5-5.2"/>';
TOOLINFO.farbstift = ['Farbstift', 'malt die zuletzt gewählte Farbe (Farbfeld oder „Farbe anpassen“) auf Stellen, die beim Umfärben nicht getroffen wurden; Licht und Schatten bleiben'];
TOOLINFO.farbradier = ['Farbradierer', 'holt unter dem Pinsel die Farben von vor dem Umfärben zurück (die Form bleibt, nur die Farbe geht weg)'];
WZ_EDIT.push('farbstift', 'farbradier');
function farbPinselHTML() { return ['farbstift', 'farbradier'].map(k => `<button class="pill ico${WZ.tool === k ? ' on' : ''}" data-tool="${k}" title="${TOOLINFO[k][0]}: ${TOOLINFO[k][1]}" aria-label="${TOOLINFO[k][0]}">${svgI(k)}</button>`).join(''); }
const hexRgb = x => [1, 3, 5].map(k => parseInt(x.slice(k, k + 2), 16));
/* zu Beginn eines Strichs: Quellen festlegen; false = geht nicht (Hinweis) */
function farbStart() {
 const V = ST.vor, L = V.farbLetzt, W = FIG.W, H = FIG.H, rd = c => c ? c.getContext('2d').getImageData(0, 0, W, H).data : null;
 const orig = V.haarBasis || V.farbBasisAdj || null;
 if (WZ.tool === 'farbradier' && !orig) { toast('Hier wurde noch nichts umgefärbt, darum gibt es nichts zum Ausfärben.'); return false; }
 if (WZ.tool === 'farbstift' && !L) { toast('Erst eine Farbe wählen: im Farbfeld oder unter „Farbe anpassen“. Dann malt der Farbstift genau diese Farbe nach.'); return false; }
 const F = {base: aktivCv().getContext('2d').getImageData(0, 0, W, H), cov: new Float32Array(W * H), radier: WZ.tool === 'farbradier', orig: rd(orig)};
 if (!F.radier) {
  if (L.art === 'hf') { const f = HAARFARBEN[L.k]; if (!f || !L.lohi) { toast('Diese Farbe ist nicht mehr da. Bitte noch einmal im Farbfeld wählen.'); return false; }
   const P = f.p.map(hexRgb), st = [0, .38, .72, 1], lut = L.lohi.lut;
   F.src = rd(V.haarBasis); F.ziel = (r, g, b) => { const t = lut[Math.round(.299 * r + .587 * g + .114 * b)]; let k = 0; while (k < 2 && t > st[k + 1]) k++; const u = (t - st[k]) / (st[k + 1] - st[k]); return [0, 1, 2].map(c => P[k][c] + (P[k + 1][c] - P[k][c]) * u); };
   F.sel = L.reg && L.reg.sel; }
  else { const A = L.A, th = A.tint ? rgb2hsl(...hexRgb(A.tint)) : null; F.src = rd(V.farbBasisAdj); F.ziel = (r, g, b) => adjPx(r, g, b, A, th); }
 } else F.sel = L && L.art === 'hf' && L.reg && L.reg.sel;
 WZ.farb = F; return true;
}
/* Pinselstrich: Abstand zur Strecke, weicher Rand (RAD.w) und Deckkraft (RAD.st) wie beim Stift; je Strich zählt die stärkste Deckung (nichts summiert sich) */
function farbDab(x0, y0, x1, y1) {
 const F = WZ.farb; if (!F) return; const W = FIG.W, H = FIG.H, r = Math.max(.6, WZ.size / 2), wk = Math.min(r, Math.max(1, r * (RAD.w || 0) / 100)), st = (RAD.st || 100) / 100;
 const bx0 = Math.max(0, Math.floor(Math.min(x0, x1) - r - 1)), by0 = Math.max(0, Math.floor(Math.min(y0, y1) - r - 1)), bx1 = Math.min(W - 1, Math.ceil(Math.max(x0, x1) + r + 1)), by1 = Math.min(H - 1, Math.ceil(Math.max(y0, y1) + r + 1));
 if (bx1 < bx0 || by1 < by0) return; const w = bx1 - bx0 + 1, h = by1 - by0 + 1, e = aktivCv().getContext('2d'), img = e.getImageData(bx0, by0, w, h), d = img.data, B = F.base.data;
 const dx = x1 - x0, dy = y1 - y0, LL = dx * dx + dy * dy; let n = 0;
 for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
  const t = LL ? Math.max(0, Math.min(1, ((x + .5 - x0) * dx + (y + .5 - y0) * dy) / LL)) : 0, ab = Math.hypot(x + .5 - (x0 + dx * t), y + .5 - (y0 + dy * t));
  if (ab > r) continue; const m = (ab <= r - wk ? 1 : (r - ab) / wk) * st, j = y * W + x, q = j * 4; if (!B[q + 3] || m <= F.cov[j]) continue; F.cov[j] = m;
  let ziel;
  if (F.radier) { if (!F.orig || !F.orig[q + 3]) continue; ziel = [F.orig[q], F.orig[q + 1], F.orig[q + 2]]; }
  else { const S = F.src && F.src[q + 3] ? F.src : B; ziel = F.ziel(S[q], S[q + 1], S[q + 2]); }
  const o = ((y - by0) * w + (x - bx0)) * 4; for (let c = 0; c < 3; c++) d[o + c] = Math.round(B[q + c] + (ziel[c] - B[q + c]) * m);
  if (F.sel && m >= .5) F.sel[j] = F.radier ? 0 : 1; n++; }
 if (!n) return; e.putImageData(img, bx0, by0); if (F.sel) WZ.selV = (WZ.selV || 0) + 1;
}
