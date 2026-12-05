/* Schminken mit Pinseln (seit 05.12.2026, Inaya: „beim Make-up dasselbe Prinzip wie in dem Roblox-Game: Make-up selbst gestalten, mit Brushes, wie Wimpern geformt
   und sowas; Make-up mit KI-Bildern ist schwierig“). Eigene Umsetzung für Noctibat (keine fremden Grafiken): Produkte wie im echten Schminktisch, jedes mit
   eigenem Pinsel (weich für Rouge/Highlighter, fein für Eyeliner, Wimpern-Pinsel mit fünf Wimpernformen, Sommersprossen, Glitzer, Stempel),
   Farbe, Deckkraft, Weichheit, Größe (Regler oben mittig), Spiegeln auf die andere Gesichtshälfte. Gemalt wird auf die Ebene des Teils, nur auf der Figur,
   ein Strich = eine Maske (überlappt sich nicht auf), Zurück wie überall. Werkzeug 'schminke' (werkzeug.js dab → smkDab), Leiste rechts in #lay (smkPanel). */
const SMK_TABS = [['teint', 'Teint'], ['augen', 'Augen'], ['lippen', 'Lippen'], ['extra', 'Extras']];
const SMK_PINK = ['#f7a8c4', '#ef7aa3', '#e0567f', '#d8848a', '#c95a6a', '#f4b39a', '#b0476c', '#9c6bd4'];
const SMK_P = {
 foundation: {t: 'teint', n: 'Foundation', s: 60, st: 30, w: 95, f: ['#f6e3d6', '#efd2bf', '#e3bba1', '#cf9f80', '#b07e5e', '#865a3e', '#5f3d29', '#f2f0ee']},
 concealer: {t: 'teint', n: 'Concealer', s: 22, st: 40, w: 85, f: ['#fbeee4', '#f5e0cf', '#efd3bd', '#e2bf9f', '#f3e9f6', '#eef6e9']},
 kontur: {t: 'teint', n: 'Kontur', s: 34, st: 28, w: 95, f: ['#8d6b5c', '#735447', '#5e4239', '#7c5f6b', '#55453f', '#6a4a5a']},
 rouge: {t: 'teint', n: 'Rouge', s: 40, st: 32, w: 95, f: SMK_PINK},
 highlight: {t: 'teint', n: 'Highlighter', s: 16, st: 55, w: 90, f: ['#ffffff', '#fff4e2', '#ffe8f3', '#e9f6ff', '#f3e6ff', '#fff6b8']},
 lidschatten: {t: 'augen', n: 'Lidschatten', s: 20, st: 55, w: 80, f: ['#1a1418', '#4b2b5e', '#7b3fa8', '#c06cd6', '#e0567f', '#8a1e2e', '#c47a3a', '#3b6fb0', '#2f8a6a', '#d9c2a8', '#f0e3ff', '#ffffff']},
 eyeliner: {t: 'augen', n: 'Eyeliner', s: 4, st: 100, w: 8, f: ['#0b0a0c', '#3a2418', '#4b1b6e', '#7a0f24', '#1d3a8a', '#0f6b4f', '#e0156b', '#ffffff']},
 wimpern: {t: 'augen', n: 'Wimpern', s: 14, st: 100, w: 0, f: ['#0b0a0c', '#2b1d16', '#4b1b6e', '#e0156b', '#ffffff'], wimper: 1},
 lippenstift: {t: 'lippen', n: 'Lippenstift', s: 10, st: 85, w: 35, f: ['#9e0f24', '#c41e3a', '#e04a6a', '#f08aa8', '#c47a6a', '#8a4b4b', '#4b1b3e', '#1a1418', '#6b2fa0', '#ffffff']},
 lipliner: {t: 'lippen', n: 'Lipliner', s: 3, st: 90, w: 12, f: ['#5a1020', '#7a1a2e', '#8a4b4b', '#3a1a2a', '#1a1418', '#b05a6a']},
 gloss: {t: 'lippen', n: 'Lipgloss', s: 8, st: 45, w: 80, f: ['#ffffff', '#ffe0ee', '#ffeedd', '#f3e6ff', '#ffd1dc']},
 sommersprossen: {t: 'extra', n: 'Sommersprossen', s: 30, st: 70, w: 40, f: ['#8a5a3c', '#6b4128', '#a8724f', '#c08a68', '#5a3a2a'], streu: 'punkt'},
 glitzer: {t: 'extra', n: 'Glitzer', s: 26, st: 95, w: 50, f: ['#ffffff', '#ffd7f0', '#d6c2ff', '#fff2b0', '#bfefff', '#ffb3c8'], streu: 'glitzer'},
 farbe: {t: 'extra', n: 'Facepaint', s: 12, st: 100, w: 12, f: ['#0b0a0c', '#ffffff', '#e0156b', '#7b3fa8', '#3b6fb0', '#2f8a6a', '#f2c94c', '#c41e3a', '#8a8a92']},
 stempel: {t: 'extra', n: 'Stempel', s: 14, st: 100, w: 0, f: ['#0b0a0c', '#e0156b', '#7b3fa8', '#ffffff', '#c41e3a', '#3b6fb0'], stempel: 1},
};
/* Wimpernformen: Länge l (× Größe), Abstand g (× Länge), Schwung c, Neigung zur Strichrichtung n, Breite b (× Länge), unten = nach unten */
const SMK_WI = {natur: {n: 'Natürlich', l: 1, g: .2, c: .35, t: .22, b: .075}, doll: {n: 'Doll', l: 1.25, g: .3, c: .55, t: .18, b: .09}, wispy: {n: 'Wispy', l: 1.05, g: .12, c: .38, t: .25, b: .06, wild: 1},
 cat: {n: 'Cat Eye', l: .7, g: .18, c: .4, t: .2, b: .075, cat: 1}, unten: {n: 'Unten', l: .55, g: .22, c: .2, t: .18, b: .06, unten: 1}};
const SMK_ST = {herz: 'Herz', stern: 'Stern', traene: 'Träne', kreuz: 'Kreuz', mond: 'Mond', fled: 'Fledermaus'};
const SMK = (() => { try { const v = JSON.parse(localStorage.getItem('nf-studio-smk') || 'null'); if (v && SMK_P[v.p]) return {sp: true, wi: 'natur', stp: 'herz', set: {}, ...v}; } catch (e) {} return {p: 'rouge', tab: 'teint', sp: true, wi: 'natur', stp: 'herz', set: {}}; })();
const smkMerk = () => { try { localStorage.setItem('nf-studio-smk', JSON.stringify(SMK)); } catch (e) {} };
const smkO = k => ({f: SMK_P[k].f[0], s: SMK_P[k].s, st: SMK_P[k].st, w: SMK_P[k].w, ...(SMK.set[k] || {})});
function smkWahl(k) { if (!SMK_P[k]) return; SMK.p = k; SMK.tab = SMK_P[k].t; WZ.size = smkO(k).s; smkMerk(); const n = $('wz-szn'), r = $('wz-size'); if (n) n.textContent = WZ.size; if (r) r.value = groesseZuRegler(WZ.size); }
const smkStd = sub => sub === 'lippen' ? 'lippenstift' : sub === 'augen' ? 'eyeliner' : sub === 'bart' ? 'farbe' : SMK.p || 'lidschatten';
/* kleiner fester Zufall je Strich (Sommersprossen und Glitzer bleiben beim Spiegeln gleich) */
const smkRnd = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ---------- Pinsel ---------- */
function smkDab(x0, y0, x1, y1) {
 const V = ST.vor; if (!V) return; let S = WZ.smk; const W = FIG.W, H = FIG.H;
 if (!S) {
  const m = document.createElement('canvas'); m.width = W; m.height = H; const mx = m.getContext('2d', {willReadFrequently: true}); mx.fillStyle = '#000'; mx.fillRect(0, 0, W, H); mx.globalCompositeOperation = 'lighten';
  const o = smkO(SMK.p); SMK.set[SMK.p] = {...(SMK.set[SMK.p] || {}), s: WZ.size}; smkMerk();
  S = WZ.smk = {m, mx, base: aktivCv().getContext('2d').getImageData(0, 0, W, H), acc: 0, n: 0, len: 0, P: SMK_P[SMK.p], o, ax: typeof symAchse === 'function' ? symAchse(ST.g) : null, fa: ST.figData[ST.g].data,
   rnd: smkRnd(Date.now() & 0xffffff), c: [parseInt(o.f.slice(1, 3), 16), parseInt(o.f.slice(3, 5), 16), parseInt(o.f.slice(5, 7), 16)], box: null};
 }
 const P = S.P, r = Math.max(.6, WZ.size / 2), L = Math.hypot(x1 - x0, y1 - y0), wi = SMK_WI[SMK.wi] || SMK_WI.natur;
 const gap = P.wimper ? Math.max(1.6, WZ.size * wi.l * wi.g) : P.streu ? Math.max(1, r * .9) : P.stempel ? Math.max(4, r * 2.6) : Math.max(.6, r * .22);
 S.box = null;
 if (S.n === 0 && !P.wimper) { smkStempel(S, x0, y0, 0, 0); S.n = 1; S.acc = gap; }
 if (L > 0) { const dx = (x1 - x0) / L, dy = (y1 - y0) / L; let t = S.acc;
  while (t <= L) { smkStempel(S, x0 + dx * t, y0 + dy * t, dx, dy); S.len += gap; S.n++; t += gap; } S.acc = t - L; }
 if (S.box) smkMalen(S);
}
/* ein Abdruck (und gespiegelt auf der anderen Gesichtshälfte) */
function smkStempel(S, x, y, dx, dy) {
 smkAbdruck(S, x, y, dx, dy, 1);
 if (SMK.sp && S.ax) { const a = S.ax[Math.max(0, Math.min(FIG.H - 1, Math.round(y)))] || BODY[ST.g].gesicht.cx; if (Math.abs(x - a) > 2) smkAbdruck(S, 2 * a - x, y, -dx, dy, -1); }
}
function smkAbdruck(S, x, y, dx, dy, sx) {
 const P = S.P, o = S.o, mx = S.mx, r = Math.max(.6, WZ.size / 2), rnd = S.rnd; let R = r;
 const box = (x0, y0, x1, y1) => { const b = S.box || (S.box = [1e9, 1e9, -1e9, -1e9]); b[0] = Math.min(b[0], x0); b[1] = Math.min(b[1], y0); b[2] = Math.max(b[2], x1); b[3] = Math.max(b[3], y1); };
 mx.fillStyle = mx.strokeStyle = '#fff';
 if (P.wimper) {                                                     /* eine Wimper: gebogenes Haar, das zur Spitze dünner wird */
  if (!dx && !dy) return; const w = SMK_WI[SMK.wi] || SMK_WI.natur;
  /* Wimpern fächern wie echte: innen (nah an der Gesichtsmitte) fast gerade, nach außen schräger und mehr geschwungen, egal in welche Richtung man zieht */
  const a = (S.ax && S.ax[Math.max(0, Math.min(FIG.H - 1, Math.round(y)))]) || BODY[ST.g].gesicht.cx, out = x < a ? -1 : 1, dd = Math.max(0, Math.min(1, (Math.abs(x - a) - 22) / 62));
  let len = WZ.size * w.l * (.8 + dd * .35); if (w.wild) len *= .6 + rnd() * .55 + (S.n % 4 === 0 ? .25 : 0); if (w.cat) len *= .55 + dd * 1.1;
  let nx = -dy, ny = dx; if (w.unten ? ny < 0 : ny > 0) { nx = -nx; ny = -ny; }   /* oben: Haar zeigt nach oben, unten: nach unten */
  const vl = Math.hypot(nx, ny) || 1; nx /= vl; ny /= vl;
  const dir = th => { const t = Math.tan(Math.min(1.25, th)), ex = nx + out * t, l = Math.hypot(ex, ny) || 1; return [ex / l, ny / l]; };
  const lean = w.t * (.3 + dd * 2.2) * (w.unten ? .7 : 1), [ux, uy] = dir(lean), [vx, vy] = dir(lean + w.c * (.45 + dd * .55));
  const cx = x + ux * len * .55, cy = y + uy * len * .55, tx = cx + vx * len * .47, ty = cy + vy * len * .47;
  const bw = Math.max(.45, len * w.b * .55), n = Math.max(8, Math.ceil(len * 1.5));
  for (let i = 0; i <= n; i++) { const u = i / n, px = (1 - u) * (1 - u) * x + 2 * (1 - u) * u * cx + u * u * tx, py = (1 - u) * (1 - u) * y + 2 * (1 - u) * u * cy + u * u * ty, rr = bw * Math.pow(1 - u, .9) + .22;
   mx.beginPath(); mx.arc(px, py, rr, 0, Math.PI * 2); mx.fill(); }
  box(Math.min(x, tx, cx) - bw - 2, Math.min(y, ty, cy) - bw - 2, Math.max(x, tx, cx) + bw + 2, Math.max(y, ty, cy) + bw + 2); return;
 }
 if (P.streu) {                                                      /* Sommersprossen bzw. Glitzer: Punkte im Pinselkreis */
  const k = Math.max(1, Math.round((o.w / 100) * (P.streu === 'punkt' ? 5 : 9) * (r / 14 + .3)));
  for (let i = 0; i < k; i++) { const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
   if (P.streu === 'punkt') { const rr = Math.max(.55, r * (.045 + rnd() * .05)), v = 150 + Math.round(rnd() * 105); mx.fillStyle = `rgb(${v},${v},${v})`; mx.beginPath(); mx.ellipse(px, py, rr, rr * (.75 + rnd() * .3), a, 0, Math.PI * 2); mx.fill(); }
   else { const rr = Math.max(.45, r * (.025 + rnd() * .035)); mx.fillStyle = '#fff'; mx.beginPath(); mx.arc(px, py, rr, 0, Math.PI * 2); mx.fill();
    if (rnd() < .16) { const l = Math.max(2, r * (.12 + rnd() * .12)); mx.lineWidth = Math.max(.6, rr * .7); mx.beginPath(); mx.moveTo(px - l, py); mx.lineTo(px + l, py); mx.moveTo(px, py - l); mx.lineTo(px, py + l); mx.stroke(); } } }
  mx.fillStyle = '#fff'; box(x - r - 3, y - r - 3, x + r + 3, y + r + 3); return;
 }
 if (P.stempel) { smkForm(mx, SMK.stp, x, y, r, sx); box(x - r - 2, y - r - 2, x + r + 2, y + r + 2); return; }
 /* runder Pinsel: Mitte voll, Rand nach Weichheit weich (Farbverlauf auf Schwarz, „lighten“ = stärkster Wert gewinnt) */
 const w = o.w / 100, r0 = R * (1 - w), g = mx.createRadialGradient(x, y, Math.max(0, r0 - .01), x, y, R + .5);
 g.addColorStop(0, '#fff'); if (w > 0) g.addColorStop(Math.min(.999, r0 / (R + .5) + .001), '#fff'); g.addColorStop(1, '#000');
 mx.fillStyle = g; mx.fillRect(x - R - 1, y - R - 1, 2 * R + 2, 2 * R + 2); mx.fillStyle = '#fff'; box(x - R - 2, y - R - 2, x + R + 2, y + R + 2);
}
function smkForm(mx, k, x, y, r, sx) {
 mx.save(); mx.translate(x, y); mx.scale(sx * r / 10, r / 10); mx.beginPath();
 if (k === 'herz') { mx.moveTo(0, 8); mx.bezierCurveTo(-11, 0, -9, -9, -4.5, -9); mx.bezierCurveTo(-2, -9, 0, -7, 0, -5); mx.bezierCurveTo(0, -7, 2, -9, 4.5, -9); mx.bezierCurveTo(9, -9, 11, 0, 0, 8); }
 else if (k === 'stern') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? 4 : 10; mx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } mx.closePath(); }
 else if (k === 'traene') { mx.moveTo(0, -10); mx.bezierCurveTo(3, -4, 6, 0, 6, 3.5); mx.arc(0, 3.5, 6, 0, Math.PI); mx.bezierCurveTo(-6, 0, -3, -4, 0, -10); }
 else if (k === 'kreuz') { mx.rect(-1.8, -10, 3.6, 20); mx.rect(-6.5, -5.5, 13, 3.6); }
 else if (k === 'mond') { mx.arc(0, 0, 9, Math.PI * .35, Math.PI * 1.65); mx.arc(3.5, 0, 7, Math.PI * 1.58, Math.PI * .42, true); mx.closePath(); }
 else { mx.moveTo(0, -2); mx.quadraticCurveTo(-3, -6, -5, -3); mx.quadraticCurveTo(-8, -6, -10, -1); mx.quadraticCurveTo(-7, 0, -6, 3); mx.quadraticCurveTo(-4, 1, -2, 3); mx.lineTo(0, 1);   /* Fledermaus */
  mx.lineTo(2, 3); mx.quadraticCurveTo(4, 1, 6, 3); mx.quadraticCurveTo(7, 0, 10, -1); mx.quadraticCurveTo(8, -6, 5, -3); mx.quadraticCurveTo(3, -6, 0, -2); }
 mx.fill(); mx.restore();
}
/* Maske des Strichs in der Farbe über den Stand vor dem Strich legen, nur im veränderten Ausschnitt und nur auf der Figur */
function smkMalen(S) {
 const W = FIG.W, H = FIG.H, b = S.box, x0 = Math.max(0, Math.floor(b[0])), y0 = Math.max(0, Math.floor(b[1])), x1 = Math.min(W, Math.ceil(b[2])), y1 = Math.min(H, Math.ceil(b[3])), bw = x1 - x0, bh = y1 - y0; if (bw <= 0 || bh <= 0) return;
 const md = S.mx.getImageData(x0, y0, bw, bh).data, ctx = aktivCv().getContext('2d'), out = ctx.createImageData(bw, bh), od = out.data, B = S.base.data, F = S.fa, al = S.o.st / 100, [cr, cg, cb] = S.c;
 for (let yy = 0; yy < bh; yy++) for (let xx = 0; xx < bw; xx++) { const k = (yy * bw + xx) * 4, g = ((y0 + yy) * W + x0 + xx) * 4, m = md[k] / 255 * al * F[g + 3] / 255, a = B[g + 3] / 255;
  if (m <= 0) { od[k] = B[g]; od[k + 1] = B[g + 1]; od[k + 2] = B[g + 2]; od[k + 3] = B[g + 3]; continue; }
  const A = m + a * (1 - m); od[k] = (cr * m + B[g] * a * (1 - m)) / A; od[k + 1] = (cg * m + B[g + 1] * a * (1 - m)) / A; od[k + 2] = (cb * m + B[g + 2] * a * (1 - m)) / A; od[k + 3] = A * 255; }
 ctx.putImageData(out, x0, y0);
}

/* ---------- Leiste rechts (in #lay, oben) ---------- */
function smkHTML() {
 const k = SMK.p, P = SMK_P[k], o = smkO(k), tab = SMK.tab || P.t;
 const tabs = SMK_TABS.map(([t, n]) => `<button class="chip${tab === t ? ' on' : ''}" data-smkt="${t}">${n}</button>`).join('');
 const prods = Object.entries(SMK_P).filter(([, p]) => p.t === tab).map(([key, p]) => `<button class="smkprod${key === k ? ' on' : ''}" data-smkp="${key}"><span class="smkdot" style="background:${esc(smkO(key).f)}"></span>${p.n}</button>`).join('');
 const sl = (key, n, mn, mx2) => `<label class="pill sz pr fa" title="${n}"><span class="fan">${n}</span><input type="range" min="${mn}" max="${mx2}" step="5" value="${o[key]}" data-smko="${key}" aria-label="${n}"><span class="szn" data-smkon="${key}">${o[key]} %</span></label>`;
 return `<div class="lhd">Schminken</div><div class="smktabs">${tabs}</div><div class="smkprods">${prods}</div>
  ${P.wimper ? `<div class="lhd">Wimpernform</div><div class="smkchips">${Object.entries(SMK_WI).map(([w, d]) => `<button class="chip${SMK.wi === w ? ' on' : ''}" data-smkw="${w}">${d.n}</button>`).join('')}</div>` : ''}
  ${P.stempel ? `<div class="lhd">Form</div><div class="smkchips">${Object.entries(SMK_ST).map(([s, n]) => `<button class="chip${SMK.stp === s ? ' on' : ''}" data-smks="${s}">${n}</button>`).join('')}</div>` : ''}
  <div class="lhd">Farbe</div><div class="smkcols">${P.f.map(c => `<button class="smkcol${o.f === c ? ' on' : ''}" data-smkf="${c}" style="background:${c}" aria-label="Farbe ${c}" title="${c}"></button>`).join('')}<label class="smkcol eig" title="Eigene Farbe"><input type="color" data-smkc="1" aria-label="Eigene Farbe"></label></div>
  <div class="lpr">${sl('st', 'Deckkraft', 5, 100)}${P.wimper || P.stempel ? '' : sl('w', P.streu ? 'Dichte' : 'Weichheit', 0, 100)}</div>
  <button class="pill smksp${SMK.sp ? ' on' : ''}" data-smksp="1">${SMK.sp ? '✓ ' : ''}Spiegeln: beide Gesichtshälften</button>
  <p class="lnote">${P.wimper ? 'Am Lidstrich entlang ziehen (vom inneren zum äußeren Augenwinkel), die Wimpern wachsen nach oben, bei „Unten“ nach unten. Größe oben = Wimpernlänge.' : P.stempel ? 'Antippen setzt die Form, Ziehen setzt mehrere.' : 'Größe oben in der Mitte. Ein Strich deckt nicht doppelt, für mehr Farbe nochmal darübermalen.'}</p>`;
}
function smkPanel() {
 const el = $('lay'); if (!el) return; let box = $('smkp'); const on = WZ.tool === 'schminke' && ST.vor && ST.k === 'gesicht';
 if (!on) { if (box) box.remove(); return; }
 if (!box || box.parentNode !== el) { box = document.createElement('div'); box.id = 'smkp'; box.className = 'smkp'; el.prepend(box); box._h = null; }
 if (box._h && (LAYDRAG || FARBPICK)) return;
 const H = smkHTML(); if (box._h !== H) { box.innerHTML = H; box._h = H; }
 const c = box.querySelector('[data-smkc]'); if (c && document.activeElement !== c) c.value = smkO(SMK.p).f;
}
{ const pl = paintLay; paintLay = function () { pl.apply(this, arguments); smkPanel(); }; }
/* Start aus dem Seitenkasten: ohne Teil eine leere Ebene anlegen */
function smkStart() {
 if (!ST.cur) return; if (typeof adjFest === 'function' && ST.vor) adjFest();
 if (!ST.vor) { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; ST.vor = {ebene: c, genImg: null, checks: [], seed: 0, prompt: 'schminken', off: null}; ST.show = c; ST.roh = null; ST.zone = false; ST.lay = 'teil'; ST.showV = null; }
 WZ.tool = 'schminke'; smkWahl(SMK_P[SMK.p] && SMK_P[SMK.p].t === ({lippen: 'lippen', augen: 'augen'}[ST.sub] || SMK_P[SMK.p].t) ? SMK.p : smkStd(ST.sub));
 ST.vor.checks = pruefe(ST.fig[ST.g], ST.vor.ebene, zoneFor(ST.g, ST.k, ST.sub), ST.k); draw(); paintTools(); paintPanel();
 toast('Schminken: rechts Produkt, Farbe und Pinsel wählen, dann direkt aufs Gesicht malen (zwei Finger zoomen).');
}
WZ_EDIT.push('schminke');
ICO.schminke = '<path d="M14.5 3.5l6 6-7.5 7.5-6-6z"/><path d="M7 11l-3.5 3.5a2.5 2.5 0 0 0 0 3.5l2.5 2.5a2.5 2.5 0 0 0 3.5 0L13 17"/><path d="M17.5 6.5l-6 6"/>';
TOOLINFO.schminke = ['Schminken', 'Make-up mit Pinseln aufs Gesicht malen: Foundation, Rouge, Highlighter, Lidschatten, Eyeliner, Wimpern, Lippenstift, Sommersprossen, Glitzer, Stempel (rechts auswählen)'];
const smkNeu = ev => { if (WZ.tool === 'schminke') WZ.smk = null; };
$('stage').addEventListener('pointerdown', smkNeu, true);
document.addEventListener('click', e => {
 if (e.target.closest('[data-smk-start]')) return smkStart();
 const t = e.target.closest('[data-smkt],[data-smkp],[data-smkw],[data-smks],[data-smkf],[data-smksp]'); if (!t) return;
 if (t.dataset.smkt) { SMK.tab = t.dataset.smkt; const f = Object.keys(SMK_P).find(k => SMK_P[k].t === SMK.tab); if (f && SMK_P[SMK.p].t !== SMK.tab) smkWahl(f); else smkMerk(); }
 else if (t.dataset.smkp) smkWahl(t.dataset.smkp);
 else if (t.dataset.smkw) { SMK.wi = t.dataset.smkw; smkMerk(); }
 else if (t.dataset.smks) { SMK.stp = t.dataset.smks; smkMerk(); }
 else if (t.dataset.smkf) { SMK.set[SMK.p] = {...(SMK.set[SMK.p] || {}), f: t.dataset.smkf}; smkMerk(); }
 else if (t.dataset.smksp) { SMK.sp = !SMK.sp; smkMerk(); toast(SMK.sp ? 'Spiegeln an: was du auf einer Gesichtshälfte malst, kommt auf die andere mit' : 'Spiegeln aus'); }
 WZ.tool = 'schminke'; smkPanel(); paintTools();
});
document.addEventListener('input', e => {
 const k = e.target.dataset && e.target.dataset.smko; if (k) { SMK.set[SMK.p] = {...(SMK.set[SMK.p] || {}), [k]: +e.target.value}; smkMerk(); const n = document.querySelector(`[data-smkon="${k}"]`); if (n) n.textContent = e.target.value + ' %'; return; }
 if (e.target.dataset && e.target.dataset.smkc) { SMK.set[SMK.p] = {...(SMK.set[SMK.p] || {}), f: e.target.value}; smkMerk(); }
});
document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.smkc) { if (typeof farbPickEnde === 'function') farbPickEnde(); smkPanel(); } });
