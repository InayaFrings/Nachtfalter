/* Kante verbessern (seit 05.12.2026, wie „Auswählen und maskieren“ / „Kante verbessern“ in Photoshop; Inaya: „als nächstes Photoshop-Werkzeug Kanten verbessern“).
   Arbeitet auf dem Umriss der gewählten Ebene (mit Auswahl nur dort), Live-Vorschau, Übernehmen/Abbrechen:
   Glätten = Umriss ohne Zacken (weichgezeichnetes Abstandsfeld), Weiche Kante = Übergang in px, Kontrast = Übergang wieder härter,
   Kante verschieben = Umriss nach innen/außen (px), Farben dekontaminieren = Randpixel bekommen die Farbe des Inneren (kein heller/dunkler Saum).
   Innen weiter weg vom Rand bleibt jeder Pixel wie er ist (z. B. durchscheinende Spitze). Nutzt autoEdt/autoBlur aus auto.js. */
const KV0 = {glatt: 0, weich: 0, kontrast: 0, versch: 0, deko: 0};
const KV = {open: false, v: {...KV0}, base: null, cv: null, sd: null, sdB: {}, ni: null, sel: null, raf: 0};
function kvCv() { return layCv(ST.figEdit ? 'teil' : (ST.lay || 'teil')); }
function kvStart() {
 if (!ST.vor) return toast('Erst ein Teil entwerfen oder eine Version bearbeiten.'); if (KV.open) return;
 if (typeof adjFest === 'function') adjFest(); snapshot(); WZ.tool = 'hand';
 const cv = kvCv(), W = FIG.W, H = FIG.H, N = W * H, base = cv.getContext('2d').getImageData(0, 0, W, H), d = base.data;
 const ins = new Uint8Array(N), out = new Uint8Array(N); for (let i = 0; i < N; i++) { ins[i] = d[i * 4 + 3] >= 128 ? 1 : 0; out[i] = 1 - ins[i]; }
 const dOut = autoEdt(ins, W, H), dIn = autoEdt(out, W, H), sd = new Float32Array(N);   /* Abstand zum Umriss: innen positiv, außen negativ */
 for (let i = 0; i < N; i++) sd[i] = ins[i] ? dIn[i] - .5 : -(dOut[i] - .5);
 const core = new Uint8Array(N); for (let i = 0; i < N; i++) core[i] = d[i * 4 + 3] > 245 && sd[i] > 2.5 ? 1 : 0; const ni = new Int32Array(N); autoEdt(core, W, H, ni);   /* nächster Pixel aus dem Inneren */
 Object.assign(KV, {open: true, v: {...KV0}, base, cv, sd, sdB: {0: sd}, ni, sel: WZ.sel || null}); kvPanel(); draw(); paintTools();
}
function kvRechnen() {
 const {base, cv, sd, ni, sel} = KV, v = KV.v, W = FIG.W, H = FIG.H, N = W * H, b = base.data, out = new ImageData(new Uint8ClampedArray(b), W, H), o = out.data;
 const aktiv = v.glatt || v.weich || v.kontrast || v.versch;
 let S = sd; if (v.glatt) { S = KV.sdB[v.glatt]; if (!S) { const c = sd.map(x => Math.max(-40, Math.min(40, x))); S = KV.sdB[v.glatt] = autoBlur(c, W, H, Math.round(v.glatt), 3); } }
 const w = Math.max(.6, v.weich * (1 - v.kontrast / 100) + .6 * (v.kontrast / 100)), s = v.versch, band = Math.max(Math.abs(s), w, v.glatt * 1.5) + 3, dk = v.deko / 100;
 for (let i = 0; i < N; i++) { if (sel && !sel[i]) continue; const j = i * 4;
  if (aktiv && Math.abs(sd[i]) <= band + Math.abs(s)) { const t = (S[i] + s) / w, a = Math.max(0, Math.min(1, .5 + t * .5)); const a8 = Math.round(a * 255);
   if (a8 && !b[j + 3]) { const q = ni[i] * 4; o[j] = b[q]; o[j + 1] = b[q + 1]; o[j + 2] = b[q + 2]; }   /* neu dazugekommener Rand: Farbe von innen */
   o[j + 3] = a8; }
  if (dk && o[j + 3] && o[j + 3] < 250 || dk && o[j + 3] && Math.abs(sd[i]) < 2.5) { const q = ni[i] * 4; for (let c = 0; c < 3; c++) o[j + c] = o[j + c] * (1 - dk) + b[q + c] * dk; } }
 cv.getContext('2d').putImageData(out, 0, 0); draw();
}
function kvBald() { if (!KV.raf) KV.raf = requestAnimationFrame(() => { KV.raf = 0; kvRechnen(); }); }
function kvEnde(ok) {
 if (!KV.open) return; if (KV.raf) { cancelAnimationFrame(KV.raf); KV.raf = 0; }
 if (ok) kvRechnen(); else { KV.cv.getContext('2d').putImageData(KV.base, 0, 0); WZ.undo.pop(); }
 Object.assign(KV, {open: false, base: null, cv: null, sd: null, sdB: {}, ni: null, sel: null}); const p = $('kvpanel'); if (p) p.remove();
 if (ok) { zoneMitwachsen(); nachBearbeiten(); toast('Kante verbessert'); } draw(); paintTools();
}
const KV_SL = [['glatt', 'Glätten', 0, 20, 'px', 'Umriss ohne Zacken und Treppen'], ['weich', 'Weiche Kante', 0, 20, 'px', 'Breite des weichen Übergangs am Rand'],
 ['kontrast', 'Kontrast', 0, 100, '%', 'macht den Übergang wieder härter'], ['versch', 'Kante verschieben', -15, 15, 'px', 'Umriss nach innen (minus) oder außen (plus)'], ['deko', 'Farben dekontaminieren', 0, 100, '%', 'Randpixel bekommen die Farbe des Teils: kein heller oder dunkler Saum vom Hintergrund']];
function kvPanel() {
 let p = $('kvpanel'); if (!p) { p = document.createElement('div'); p.id = 'kvpanel'; p.className = 'kvp'; document.body.appendChild(p); }
 p.innerHTML = `<div class="kvh"><b>Kante verbessern</b>${KV.sel ? '<span class="kvsel">nur Auswahl</span>' : ''}</div>` +
  KV_SL.map(([k, n, mn, mx, u, t]) => `<label class="kvr" title="${t}"><span class="kvn">${n}</span><input type="range" min="${mn}" max="${mx}" step="1" value="${KV.v[k]}" data-kv="${k}" aria-label="${n}"><span class="kvv" data-kvv="${k}">${KV.v[k]} ${u}</span></label>`).join('') +
  `<div class="kvb"><button class="pill" data-kv-reset="1">Zurücksetzen</button><button class="pill" data-kv-x="1">Abbrechen</button><button class="pill go" data-kv-ok="1">Übernehmen</button></div>
  <p class="kvt">Tipp: Hintergrund oben im Bild auf hell, dunkel oder Karo stellen, dann sieht man Säume am besten.</p>`;
 /* über der rechten Spalte, damit das Bild frei bleibt; im großen Arbeitsbereich (Spalte weg) unten links im Bild */
 const pn = $('panel'), rp = pn && pn.offsetParent && !document.body.classList.contains('vollbild') ? pn.getBoundingClientRect() : null, r = $('stage').getBoundingClientRect();
 p.style.top = p.style.bottom = p.style.left = p.style.width = '';
 if (rp && rp.width > 240) { p.style.left = rp.left + 'px'; p.style.top = Math.max(8, rp.top) + 'px'; p.style.width = Math.min(rp.width, 420) + 'px'; }
 else { p.style.left = Math.max(8, r.left + 12) + 'px'; p.style.bottom = Math.max(8, innerHeight - r.bottom + 12) + 'px'; }
}
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.kv; if (!k || !KV.open) return; KV.v[k] = +e.target.value; const u = KV_SL.find(x => x[0] === k)[4], s = document.querySelector(`[data-kvv="${k}"]`); if (s) s.textContent = KV.v[k] + ' ' + u; kvBald(); });
document.addEventListener('click', e => {
 if (e.target.closest('[data-tool-kv]')) { e.stopPropagation(); return KV.open ? kvEnde(false) : kvStart(); }
 if (!KV.open) return;
 if (e.target.closest('[data-kv-ok]')) return kvEnde(true);
 if (e.target.closest('[data-kv-x]')) return kvEnde(false);
 if (e.target.closest('[data-kv-reset]')) { KV.v = {...KV0}; kvPanel(); return kvBald(); }
 if (e.target.closest('#tools [data-tool], #tools [data-sel], #panel [data-act], [data-tool-undo], [data-tool-redo]') && !e.target.closest('#kvpanel')) kvEnde(true);   /* anderes Werkzeug: Kante übernehmen */
}, true);
/* solange offen: im Bild nur ansehen, verschieben, zoomen (kein Malen auf dem alten Stand) */
$('stage').addEventListener('pointerdown', () => { if (KV.open && WZ.tool !== 'hand') WZ.tool = 'hand'; }, true);
addEventListener('resize', () => { if (KV.open) kvPanel(); });
