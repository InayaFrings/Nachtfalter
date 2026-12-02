/* Noctibat Fashion-Studio: Objekt gestalten und Galerie (Inaya 01.12.2026: „es macht keinen Sinn, immer neue Bilder zu entwerfen, nur für 2 kleine
   Kugeln im Gesicht“). Im Reiter „Objekt gestalten“ (Kategorie objekt, freie Fläche ohne Avatar, zonen.js) entwirft man ein Objekt mit KI, Hochladen
   oder Stift und speichert es wie jeden Entwurf. Alle gespeicherten Objekte (neueste Version) bilden die Galerie. In jedem Kleidungs-Entwurf holt
   „Objekt aus der Galerie einfügen“ ein Objekt auf die gewählte Ebene: mittig in der Ansicht, ausgewählt mit dem Werkzeug „Anordnen“
   (ziehen = verschieben, Ecke = größer/kleiner). Danach gehen Duplizieren, „Auf die andere Seite“, Spiegeln usw. wie gewohnt. */
const GAL = {thumbs: {}};
const galListe = () => [...ST.projects, ...(ST.galExtra || [])].filter(p => p.k === 'objekt' && (p.versions || []).length).sort((a, b) => b.ts - a.ts);
/* Objekt einer Version: nur der Inhalt, ohne leeren Rand */
async function galObjekt(p) {
 const v = p.versions[p.versions.length - 1], L = await versLayer(v); if (!L) return null;
 const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d'); x.drawImage(L, 0, 0, FIG.W, FIG.H);
 const d = x.getImageData(0, 0, FIG.W, FIG.H).data; let x0 = FIG.W, y0 = FIG.H, x1 = -1, y1 = -1;
 for (let y = 0; y < FIG.H; y++) for (let xx = 0; xx < FIG.W; xx++) if (d[(y * FIG.W + xx) * 4 + 3] > 8) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
 if (x1 < 0) return null; const w = x1 - x0 + 1, h = y1 - y0 + 1, o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(c, x0, y0, w, h, 0, 0, w, h); o.ox = x0; o.oy = y0; return o;
}
async function galThumb(p) {
 const v = p.versions[p.versions.length - 1], k = v.id; if (GAL.thumbs[k]) return GAL.thumbs[k];
 const o = await galObjekt(p); if (!o) return ''; const c = document.createElement('canvas'); c.width = c.height = 120; const x = c.getContext('2d'), s = Math.min(100 / o.width, 100 / o.height, 4);
 x.drawImage(o, (120 - o.width * s) / 2, (120 - o.height * s) / 2, o.width * s, o.height * s); return GAL.thumbs[k] = c.toDataURL('image/png');
}
function galZu() { const el = document.getElementById('galov'); if (el) el.remove(); }
async function galAuf() {
 galZu(); const L = galListe(), el = document.createElement('div'); el.id = 'galov';
 el.innerHTML = `<div class="galcard" role="dialog" aria-modal="true" aria-label="Galerie"><div class="galhd"><b>Objekt einfügen</b><button class="btn" data-galx="1">Schließen</button></div>
  ${L.length ? `<div class="galgrid">${L.map(p => `<button class="galit" data-galid="${p.id}" title="${esc(p.name || 'Ohne Namen')}"><span class="galimg" data-galth="${p.id}"></span><small>${esc(p.name || 'Ohne Namen')}</small></button>`).join('')}</div>`
   : '<p class="note">Noch keine Objekte. Im Reiter „Objekt gestalten“ (ganz rechts) entwirfst du eins und speicherst es, dann steht es hier.</p>'}</div>`;
 document.body.append(el);
 for (const p of L) galThumb(p).then(u => { const sp = el.querySelector(`[data-galth="${p.id}"]`); if (sp && u) sp.innerHTML = `<img alt="" src="${u}">`; }).catch(() => {});
}
/* Mitte dessen, was gerade im Bild zu sehen ist (in Figur-Koordinaten) */
function galSicht() { const r = $('stage').getBoundingClientRect(), iL = !$('tools').hidden ? $('tools').offsetWidth + 8 : 0, iR = ($('lay') || {}).offsetWidth || 0, a = toFig({clientX: r.left + iL, clientY: r.top}), b = toFig({clientX: r.right - iR, clientY: r.bottom}); return [a[0], a[1], b[0], b[1]]; }
function galMitte() { const r = $('stage').getBoundingClientRect(), iL = !$('tools').hidden ? $('tools').offsetWidth + 8 : 0, iR = ($('lay') || {}).offsetWidth || 0;
 const p = toFig({clientX: r.left + iL + (r.width - iL - iR) / 2, clientY: r.top + r.height / 2}); return [Math.max(20, Math.min(FIG.W - 20, p[0])), Math.max(20, Math.min(FIG.H - 20, p[1]))]; }
async function galEinfuegen(id) {
 const p = [...ST.projects, ...(ST.galExtra || [])].find(x => x.id === id); if (!p || !ST.cur) return; galZu(); toast('Objekt wird eingefügt …');
 const o = await galObjekt(p); if (!o) return toast('Dieses Objekt ist leer.');
 if (!ST.vor) {                                                    /* noch kein Teil: leere Ebene anlegen */
  const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H;
  ST.vor = {ebene: c, genImg: null, checks: [], seed: 0, prompt: 'objekt', off: null}; ST.show = c; ST.roh = null; ST.zone = false; ST.lay = 'teil';
 }
 if (typeof adjFest === 'function') adjFest();
 const [mx0, my0] = galMitte(), s = 1,   /* 1:1 in Originalgröße (Inaya 02.12.2026: „in genauso großen Pixeln, wie ich sie brauche“) */ w = Math.max(1, Math.round(o.width * s)), h = Math.max(1, Math.round(o.height * s)), vis = galSicht(), drin = o.ox !== undefined && o.ox + w / 2 > vis[0] && o.ox + w / 2 < vis[2] && o.oy + h / 2 > vis[1] && o.oy + h / 2 < vis[3], x0 = drin ? o.ox : Math.round(mx0 - w / 2), y0 = drin ? o.oy : Math.round(my0 - h / 2);   /* an der Stelle, wo es gestaltet wurde, wenn die gerade zu sehen ist (z. B. Haare über dem Avatar), sonst mitten in der Ansicht */
 snapshot(); const ctx = aktivCv().getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(o, x0, y0, w, h);
 WZ.sel = selAusBild(x => { x.imageSmoothingQuality = 'high'; x.drawImage(o, x0, y0, w, h); }); WZ.selMode = null; WZ.tool = 'anordnen'; rahmenKurz();
 if (typeof zoneMitwachsen === 'function') zoneMitwachsen();
 ST.vor.checks = pruefe(ST.fig[ST.g], ST.vor.ebene, zoneFor(ST.g, ST.k, ST.sub), ST.k); nachBearbeiten(); paintTools(); draw(); await paintPanel();
 toast(`„${p.name || 'Objekt'}“ eingefügt: ziehen = verschieben; kurz antippen zeigt die Ecken (größer/kleiner) und oben den Griff zum Drehen`);
}
document.addEventListener('click', e => {
 const t = e.target.closest('[data-gal],[data-galx],[data-galid]'); if (!t) { if (e.target.id === 'galov') galZu(); return; }
 e.preventDefault(); e.stopImmediatePropagation();
 if (t.dataset.galx) return galZu();
 if (t.dataset.galid) return galEinfuegen(t.dataset.galid);
 if (t.dataset.gal) return galAuf();
}, true);
{ const st = document.createElement('style'); st.textContent = `
#galov{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.6);display:grid;place-items:center;padding:16px}
#galov .galcard{width:min(560px,100%);max-height:80vh;overflow:auto;background:#141318;border:1px solid #ffffff22;border-radius:16px;padding:14px;color:#f2f0f4}
#galov .galhd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
#galov .galgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:10px}
#galov .galit{display:grid;gap:6px;justify-items:center;padding:8px;border-radius:12px;border:1px solid #ffffff22;background:#1d1c22;color:inherit;cursor:pointer;font:inherit}
#galov .galit:hover{border-color:#f2f0f4}
#galov .galimg{width:96px;height:96px;border-radius:8px;background-color:#2a2930;background-image:linear-gradient(45deg,#ffffff10 25%,transparent 25%,transparent 75%,#ffffff10 75%),linear-gradient(45deg,#ffffff10 25%,transparent 25%,transparent 75%,#ffffff10 75%);background-size:12px 12px;background-position:0 0,6px 6px}
#galov .galimg{display:grid;place-items:center}#galov .galimg img{max-width:100%;max-height:100%}
#galov .galit small{font-size:12px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
`; document.head.append(st); }
