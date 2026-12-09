/* Weitere Ebenen (Inaya 09.12.2026: „alle Sachen bei einem haben, auf verschiedenen Ebenen“): beliebig viele Ebenen über dem Aufsatz,
   jede mit Name, Auge (ausgeblendet = wird nicht gespeichert ins Bild und nicht veröffentlicht) und Schalter „färbt sich mit“ (bei Leder).
   Im Arbeitsstand: ST.vor.ex = [{n, cv, t, h}], gespeichert in der Version als v.ex = [{n, img, t, h}].
   Bearbeitet wird eine weitere Ebene über den Platz des Aufsatzes: Auswahl = ST.lay 'auf' + ST.exSel = Nummer. Dann wird ihre Canvas mit dem
   Aufsatz getauscht (V.exM = Nummer, der Aufsatz parkt solange in ex[Nummer].cv) und wie beim Aufsatz in V.ebene getauscht (ebTauschA).
   So gehen alle Werkzeuge, Rückgängig und das Einfügen aus der Galerie ohne Änderung. Vor Speichern, Übertragen usw. wird zurückgetauscht (layNormal).
   Im Shop: Teil + Ebenen mit „färbt sich mit“ = Vorderteil, Aufsatz + die übrigen = ungefärbter Aufsatz (ml). Ohne Leder alles in ein Bild. */
ST.exSel = -1;
const exCvNeu = () => { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; return c; };
function exUnmount() { const V = ST.vor; if (!V || !(V.exM >= 0)) return; if (V.tauschA) ebTauschA(); const j = V.exM, a = V.auf; V.auf = V.ex[j].cv; V.ex[j].cv = a; V.exM = -1; }
function exMountRaw(j) { const V = ST.vor; if (!V || !V.ex || !V.ex[j]) return; if (V.exM === j) return; exUnmount(); if (V.tauschA) ebTauschA(); if (V.tausch) ebTausch(); aufCv(); const a = V.auf; V.auf = V.ex[j].cv; V.ex[j].cv = a; V.exM = j; }
/* echte Canvas: Aufsatz (i = -1) bzw. weitere Ebene i, egal was gerade getauscht ist */
function exReal(V, i) { const m = V.exM >= 0 ? V.exM : -1; if (i === m) return aufEb(V); if (i === -1) return V.ex[m].cv; return V.ex[i].cv; }
const exAuf = V => V && V.exM >= 0 ? V.ex[V.exM].cv : (V ? aufEb(V) : null);
const exListe = V => (V && V.ex ? V.ex.map((e, i) => ({...e, cv: exReal(V, i)})) : []);
/* laySync: gewählte weitere Ebene einhängen bzw. wieder aushängen */
{ const ls = laySync; laySync = function () { const V = ST.vor; if (V && !V.raum) { const want = ST.lay === 'auf' && layOk() && ST.exSel >= 0 && V.ex && V.ex[ST.exSel] ? ST.exSel : -1;
  if ((V.exM >= 0 ? V.exM : -1) !== want) { if (want >= 0) exMountRaw(want); else exUnmount(); } if (want < 0) ST.exSel = -1; } return ls.apply(this, arguments); }; }
{ const ln = layNormal; layNormal = function () { exUnmount(); ST.exSel = -1; return ln.apply(this, arguments); }; }
/* Zeichnen: Aufsatz und weitere Ebenen in ihrer Reihenfolge (studio.js draw) */
function exMalen(cx, ga, LV, V0) { if (!V0) return; const A = exAuf(V0); if (A && LV.auf !== false) { ga('auf'); cx.drawImage(A, 0, 0); cx.globalAlpha = 1; }
 if (V0.ex) V0.ex.forEach((e, i) => { if (!e.h) cx.drawImage(exReal(V0, i), 0, 0); }); }
/* Ein Bild für Noctibat: dazu die sichtbaren weiteren Ebenen */
{ const eb = ebenenBild; ebenenBild = function (V, g, ohneAuf) { const L = exListe(V).filter(e => !e.h && !cvLeer(e.cv));
  if (!L.length || ohneAuf) return eb.apply(this, arguments); const V2 = V.exM >= 0 ? {...V, ebene: teilEb(V), unter: unterEb(V), auf: exAuf(V), tausch: false, tauschA: false, exM: -1} : V;
  const b = eb.call(this, V2, g, ohneAuf), c = exCvNeu(), x = c.getContext('2d'); x.drawImage(b, 0, 0); for (const e of L) x.drawImage(e.cv, 0, 0); return c; }; }
async function exSpeichern(V) { if (!V || !V.ex || !V.ex.length) return null; const out = []; for (const e of exListe(V)) { if (cvLeer(e.cv)) continue; out.push({n: e.n, t: e.t ? 1 : 0, h: e.h ? 1 : 0, img: await STORE.saveImg(e.cv.toDataURL('image/png'))}); } return out.length ? out : null; }
async function exLaden(L, dx = 0, dy = 0) { const V = ST.vor; if (!V) return; V.ex = []; V.exM = -1; for (const e of L || []) { const c = exCvNeu(); try { const I = await loadImg(e.img && e.img.startsWith('data:') ? e.img : await STORE.loadImg(e.img)); c.getContext('2d').drawImage(I, dx, dy); } catch (er) {} V.ex.push({n: e.n || 'Ebene', cv: c, t: e.t ? 1 : 0, h: e.h ? 1 : 0}); } }
/* Rückgängig: welche Ebene gemeint war, steht im Schritt (x) */
{ const ve = vlE; vlE = function (lay) { const e = ve.apply(this, arguments); if (lay === 'auf' && ST.vor && ST.vor.exM >= 0) e.x = ST.vor.exM; return e; }; }
{ const ss = standSetzen; standSetzen = function (s) {
  if (s && s.lay === 'auf' && ST.vor) { const V = ST.vor, m = V.exM >= 0 ? V.exM : -1, x = s.x >= 0 ? s.x : -1; if (x !== m && (x === -1 || (V.ex && V.ex[x]))) { exReal(V, x).getContext('2d').putImageData(s.img, 0, 0); return; } }
  const r = ss.apply(this, arguments);
  if (s && s.lay === 'voll' && ST.vor) { const V = ST.vor; V.ex = (s.x || []).map(e => { const c = exCvNeu(); if (e.img) c.getContext('2d').putImageData(e.img, 0, 0); return {n: e.n, cv: c, t: e.t, h: e.h}; }); V.exM = -1; if (V.tauschA && ST.exSel >= 0) { ebTauschA(); ST.exSel = -1; ST.lay = 'teil'; } }
  return r; }; }
{ const vs = vollStand; vollStand = function (V) { const s = vs.apply(this, arguments); if (!s || !V) return s; if (V.exM >= 0) { const A = exAuf(V); s.au = A && !cvLeer(A) ? {lay: 'auf', img: A.getContext('2d').getImageData(0, 0, FIG.W, FIG.H), k: null} : null; }
  const L = exListe(V); if (L.length) s.x = L.map(e => ({lay: 'ex', n: e.n, t: e.t ? 1 : 0, h: e.h ? 1 : 0, img: e.cv.getContext('2d').getImageData(0, 0, FIG.W, FIG.H), k: null})); return s; }; }
{ const vt = vlTeile; vlTeile = function (e) { const r = vt.apply(this, arguments); return e && e.lay === 'voll' && e.x ? r.concat(e.x) : r; }; }
/* Sicherung auf dem Gerät: weitere Ebenen mit (Schreiben in studio.js über exAuf/exListe, Laden hier) */
{ const sl = sicherungLaden; sicherungLaden = async function (still) { const r = await sl.apply(this, arguments); const p = ST.cur; if (p && ST.vor) { const s = await kvGet('arbeit:' + p.id).catch(() => null); if (s && s.ex) { await exLaden(s.ex); paintLay(); draw(); } } return r; }; }
/* Ebenen-Leiste: Zeilen der weiteren Ebenen (über dem Aufsatz, oberste zuerst) und „+ Ebene“ */
function exRowsHTML() { const V = ST.vor; if (!V || !V.ex || !V.ex.length) return '';
 const ld = ST.cur && (ST.cur.ld || ST.cur.mt); return V.ex.map((e, i) => ({e, i})).reverse().map(({e, i}) => `<div class="lrow exrow${ST.lay === 'auf' && ST.exSel === i ? ' on' : ''}" data-lsel="auf" data-ex="${i}">
  <button class="pill ico lk" data-exeye="${i}" title="${e.h ? 'Einblenden' : 'Ausblenden (wird dann auch nicht gespeichert und nicht veröffentlicht)'}" aria-label="${e.h ? 'Einblenden' : 'Ausblenden'}">${svgI(e.h ? 'augeZu' : 'auge')}</button>
  <span class="lname"><b>${esc(e.n)}</b><small>${ld ? (e.t ? 'färbt sich mit' : 'bleibt immer gleich') : 'Ebene über dem Teil'}</small></span>
  <span class="exbtns">${ld ? `<button class="pill exb${e.t ? ' on' : ''}" data-ext="${i}" title="${e.t ? 'Färbt sich im Shop mit, antippen: bleibt immer gleich' : 'Bleibt im Shop immer gleich, antippen: färbt sich mit'}">${e.t ? 'Farbe' : 'fest'}</button>` : ''}
  <button class="pill exb" data-exup="${i}" title="Nach oben" aria-label="Nach oben">▲</button><button class="pill exb" data-exdn="${i}" title="Nach unten" aria-label="Nach unten">▼</button>
  <button class="pill exb" data-exren="${i}" title="Umbenennen" aria-label="Umbenennen">✎</button><button class="pill exb" data-exdel="${i}" title="Ebene löschen" aria-label="Ebene löschen">×</button></span></div>`).join(''); }
const exNeuHTML = () => ST.vor && layOk() ? `<button class="pill exneu" data-exneu="1" title="Neue leere Ebene über allen anderen">+ Ebene</button>` : '';
function exNeu(n) { const V = ST.vor; if (!V || !layOk()) return; if (typeof adjFest === 'function') adjFest(); V.ex = V.ex || []; if (V.exM === undefined) V.exM = -1;
 V.ex.push({n: n || ('Ebene ' + (V.ex.length + 1)), cv: exCvNeu(), t: 0, h: 0}); ST.exSel = V.ex.length - 1; ST.lay = 'auf'; laySync(); LAYV.auf = true; paintTools(); paintLay(); draw(); sicherungBald(); }
document.addEventListener('click', e => {
 const t = e.target.closest('[data-exneu],[data-exeye],[data-ext],[data-exup],[data-exdn],[data-exren],[data-exdel],.exrow[data-ex],[data-lsel]'); if (!t) return; const V = ST.vor; if (!V) return;
 if (t.matches('[data-lsel]') && !t.classList.contains('exrow')) { if (!e.target.closest('.lop')) ST.exSel = -1; return; }
 if (t.dataset.exneu) { e.stopPropagation(); return exNeu(); }
 if (t.classList.contains('exrow')) { ST.exSel = +t.dataset.ex; return; }   /* Auswahl: ebenen.js setzt danach ST.lay = 'auf' und laySync hängt die Ebene ein */
 e.stopPropagation(); e.preventDefault(); const i = +(t.dataset.exeye ?? t.dataset.ext ?? t.dataset.exup ?? t.dataset.exdn ?? t.dataset.exren ?? t.dataset.exdel), x = V.ex && V.ex[i]; if (!x) return;
 if (t.dataset.exeye !== undefined) x.h = x.h ? 0 : 1;
 else if (t.dataset.ext !== undefined) { x.t = x.t ? 0 : 1; toast(x.t ? `„${x.n}“ färbt sich im Shop mit` : `„${x.n}“ bleibt im Shop immer gleich`); }
 else if (t.dataset.exren !== undefined) { const n = prompt('Name der Ebene', x.n); if (n === null) return; x.n = n.trim() || x.n; }
 else if (t.dataset.exdel !== undefined) { if (!cvLeer(exReal(V, i)) && !confirm(`Ebene „${x.n}“ löschen?`)) return; if (typeof verlaufWechsel === 'function') verlaufWechsel(V); const sel = ST.exSel; exUnmount(); V.ex.splice(i, 1); ST.exSel = sel === i ? -1 : sel > i ? sel - 1 : sel; if (ST.exSel < 0 && ST.lay === 'auf') ST.lay = 'teil'; laySync(); }
 else { const j = t.dataset.exup !== undefined ? i + 1 : i - 1; if (j < 0 || j >= V.ex.length) return; const sel = ST.exSel; exUnmount(); [V.ex[i], V.ex[j]] = [V.ex[j], V.ex[i]]; ST.exSel = sel === i ? j : sel === j ? i : sel; laySync(); }
 paintTools(); paintLay(); draw(); sicherungBald();
}, true);
/* Shop: Teil + „färbt sich mit“ vorn, Aufsatz + feste Ebenen als ungefärbter Aufsatz (bei Leder) */
{ const pl = pubLayer; pubLayer = async function (p, v) { const r = await pl.apply(this, arguments); const L = (v.ex || []).filter(e => !e.h && e.img); if (!L.length) return r;
  const im = async id => loadImg(await STORE.loadImg(id)).catch(() => null), f = exCvNeu(), fx = f.getContext('2d'); let m = null;
  const getrennt = v.unter || v.tu || v.auf, T = !getrennt && v.teil ? await im(v.teil) : null; fx.drawImage(T || await loadImg(r.layer), 0, 0);   /* sonst wäre r.layer schon das ganze Bild samt Ebenen */
  if (p.ld || p.mt) { m = exCvNeu(); if (r.ml) m.getContext('2d').drawImage(await loadImg(r.ml), 0, 0); }
  for (const e of L) { const I = await im(e.img); if (!I) continue; if ((p.ld || p.mt) && !e.t) m.getContext('2d').drawImage(I, 0, 0); else fx.drawImage(I, 0, 0); }
  return {...r, layer: f.toDataURL('image/png'), ml: m && !cvLeer(m) ? m.toDataURL('image/png') : r.ml}; }; }
