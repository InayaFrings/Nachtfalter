/* Noctibat Fashion-Studio (Owner, iPad): Bedienung.
   Kategorien wie im Shop, Grundfiguren v2 (Frau/Mann) unverändert als Bild, Passform-Bereich je Kategorie, Entwürfe mit Referenzbildern,
   KI-Entwurf (Cloudflare oder Mac), Prüfungen, Versionen, Frau ↔ Mann, Freigabe für den Shop. */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
/* Hintergrund im Bild (Inaya 30.11.2026: dunkle Jacke auf dunklem Grund nicht zu sehen): 'd' dunkel, 'w' hell, 'k' Karo (durchsichtig), gemerkt auf dem Gerät */
let BGW = 'd'; try { BGW = localStorage.getItem('nf-studio-bg') || 'd'; } catch (e) {}
const ST = {g: 'frau', k: 'oberteil', sub: null, zone: true, fit: 'zone', projects: [], cur: null, refImgs: {}, fig: {}, figData: {}};
const cv = $('cv'), cx = cv.getContext('2d');
let toastT;
function toast(t) { const el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, 2600); }
/* Bilder in alter Figurgröße (768 × 1600) kommen als Canvas in der neuen Arbeitsfläche (768 × FIG.H) zurück, oben bündig, unten leer (seit 02.12.2026) */
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => { if (i.naturalWidth === FIG.W && i.naturalHeight === FIG.FH && FIG.H !== FIG.FH) { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; c.getContext('2d').drawImage(i, 0, 0); c.src = src; return res(c); } res(i); }; i.onerror = rej; i.src = src; });

/* Schalter „Nur das Teil / Auf dem Avatar“ (Inaya 23.12.2026: Kleidung wie die Haare getrennt vom Avatar generieren, aber wählbar): Feld p.objw je Entwurf,
   sonst die zuletzt gewählte Art (localStorage nf-studio-objw), sonst wie OBJ_STD (objfit.js) */
/* objfit.js lädt nach studio.js, darum hier dieselbe Liste wie objArt (sonst fehlt der Schalter beim ersten Zeichnen) */
const objKann = p => !!p && (['oberteil', 'kleid', 'jacke', 'schuhe'].includes(p.k) || (p.k === 'unterteil' && (p.sub === 'rock' || p.sub === 'hose')));
function objWeg(p) { if (!objKann(p)) return 'av'; if (p.objw === 'obj' || p.objw === 'av') return p.objw;
 let l = null; try { l = localStorage.getItem('nf-studio-objw'); } catch (e) {} return l === 'obj' || l === 'av' ? l : (typeof OBJ_STD !== 'undefined' && OBJ_STD ? 'obj' : 'av'); }
/* ---------- Figuren ---------- */
async function figur(g) {
 if (ST.fig[g]) return ST.fig[g];
 /* Grundfigur bearbeiten (Inaya 30.11.2026): eine selbst ausgebesserte Fassung liegt als Entwurf fig_<g> (k '_fig'), sonst die Datei */
 const ov = (ST.projects || []).find(p => p.id === 'fig_' + g && p.img), od = ov ? await STORE.loadImg(ov.img).catch(() => null) : null;
 const img = (od ? await loadImg(od).catch(() => null) : null) || await loadImg(`figuren/${g}.png?v=6`); if (img.width !== FIG.W || (img.height !== FIG.H && img.height !== FIG.FH)) throw new Error('Grundfigur hat eine falsche Größe');
 const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
 ST.figData[g] = x.getImageData(0, 0, FIG.W, FIG.H); return ST.fig[g] = img;
}
const ZC = {};
/* Eigene Passform des offenen Entwurfs: Maske 768 × 1600 (1 = Teil darf hier liegen). Gespeichert als Bild (p.zm).
   Eigene Schutzfläche (rot, Inaya 30.11.2026: selbst wegradieren, dazumalen oder ganz ausschalten): ZS, gespeichert als Bild (p.zs).
   Ohne eigene Schutzfläche gilt der Standard (Gesicht, Hände je nach Kategorie). */
const ZM = {pid: null, m: null, v: 0}, ZS = {pid: null, m: null, v: 0};
function zoneFor(g, k, sub) {
 const p = ST.cur, mine = p && p.g === g && p.k === k && (p.sub || '') === (sub || '');
 const zm = mine && ZM.m && ZM.pid === p.id, zs = false;   /* eigene Schutzflächen gibt es nicht mehr */
 if (zm || zs) {
  const key2 = 'zm|' + p.id + '|' + (zm ? ZM.v : '-') + '|' + (zs ? ZS.v : '-'); if (ZC[key2]) return ZC[key2];
  for (const k2 in ZC) if (k2.startsWith('zm|')) delete ZC[k2];
  const base = zoneStd(g, k, sub), sch = zs ? ZS.m : base.schutz, src = zm ? ZM.m : (base.roh || base.zone), zone = mNew(); let x0 = FIG.W, y0 = FIG.H, x1 = -1, y1 = -1;
  for (let i = 0; i < zone.length; i++) if (src[i] && !sch[i]) { zone[i] = 1; const x = i % FIG.W, y = (i / FIG.W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return ZC[key2] = {...base, zone, schutz: sch, eigen: zm ? 1 : 0, schutzEigen: zs ? 1 : 0, box: x1 < 0 ? base.box : {x0, y0, x1, y1}, cvZone: maskToCanvas(zone, [185, 156, 255, 95]), cvSchutz: zs ? maskToCanvas(sch, [255, 90, 90, 70]) : base.cvSchutz};
 }
 return zoneStd(g, k, sub);
}
/* Startwerte zum Bearbeiten: aktuell gültige Passform bzw. Schutzfläche */
function zmStart() { if (!ZM.m || ZM.pid !== ST.cur.id) { const z = zoneFor(ST.g, ST.k, ST.sub); ZM.pid = ST.cur.id; ZM.m = z.zone.slice(); } }
function zsStart() { if (!ZS.m || ZS.pid !== ST.cur.id) { const z = zoneFor(ST.g, ST.k, ST.sub); ZS.pid = ST.cur.id; ZS.m = z.schutz.slice(); } }
async function zsSave() { const p = ST.cur; if (!p) return; p.zs = ZS.m && ZS.pid === p.id ? await STORE.saveImg(zmBild(ZS.m)) : null; if (ST.vor) ST.vor.quelle = null; await saveCur(true); }
async function maskeLaden(id) { const d = await STORE.loadImg(id).catch(() => null); if (!d) return null;
 const img = await loadImg(d), c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
 const a = x.getImageData(0, 0, FIG.W, FIG.H).data, m = mNew(); for (let i = 0; i < m.length; i++) m[i] = a[i * 4 + 3] > 127 ? 1 : 0; return m; }
async function zmLoad(p) {
 ZS.pid = p ? p.id : null; ZS.m = null; ZS.v++;
 if (p && p.zs) { const m = await maskeLaden(p.zs); if (m && ZS.pid === p.id) { ZS.m = m; ZS.v++; } }
 ZM.pid = p ? p.id : null; ZM.m = null; ZM.v++; if (typeof skWeg === 'function') skWeg();
 if (!p || !p.zm) return; const d = await STORE.loadImg(p.zm).catch(() => null); if (!d) return;
 const img = await loadImg(d), c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
 const a = x.getImageData(0, 0, FIG.W, FIG.H).data, m = mNew(); for (let i = 0; i < m.length; i++) m[i] = a[i * 4 + 3] > 127 ? 1 : 0;
 if (ZM.pid === p.id) { ZM.m = m; ZM.v++; }
}
function zmBild(m) { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d'), d = x.createImageData(FIG.W, FIG.H); for (let i = 0; i < m.length; i++) if (m[i]) { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = 255; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); return c.toDataURL('image/png'); }
async function zmSave() { const p = ST.cur; if (!p) return; if (!ZM.m) { p.zm = null; } else p.zm = await STORE.saveImg(zmBild(ZM.m)); if (ST.vor) ST.vor.quelle = null; await saveCur(true); }
function zoneStd(g, k, sub) { const key = g + '|' + k + '|' + (sub || ''); if (ZC[key]) return ZC[key];
 const r = zoneOf(g, k, sub, figMask(g, ST.figData[g])); let x0 = FIG.W, y0 = FIG.H, x1 = -1, y1 = -1;
 for (let y = 0; y < FIG.H; y++) for (let x = 0; x < FIG.W; x++) if (r.zone[y * FIG.W + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
 return ZC[key] = {...r, box: x1 < 0 ? null : {x0, y0, x1, y1}, cvZone: maskToCanvas(r.zone, [185, 156, 255, 95]), cvSchutz: maskToCanvas(r.schutz, [255, 90, 90, 70])}; }

/* ---------- Zeichnen ---------- */
function karo() { if (!ST.karo) { const k = document.createElement('canvas'); k.width = k.height = 32; const kx = k.getContext('2d'); kx.fillStyle = '#2b2830'; kx.fillRect(0, 0, 32, 32); kx.fillStyle = '#3a3640'; kx.fillRect(0, 0, 16, 16); kx.fillRect(16, 16, 16, 16); ST.karo = cx.createPattern(k, 'repeat'); } return ST.karo; }
async function draw() {
 const kat = katOf(ST.k);
 $('raum').hidden = true;
 if (ST.figEdit) {                                                  /* Grundfigur bearbeiten: Figur auf Karomuster (Hintergrund wählbar), sonst nichts */
  cx.clearRect(0, 0, FIG.W, FIG.H); cx.fillStyle = ST.figEdit.bg === 'k' ? karo() : ST.figEdit.bg === 'w' ? '#ffffff' : '#141218'; cx.fillRect(0, 0, FIG.W, FIG.H);
  /* Inaya: beim Radieren genau sehen, was weggeht, darum keine lila Vorlage; nur der Original-Pinsel zeigt blass, was er zurückholt */
  if (ST.vor && ST.vor.genImg && WZ.tool === 'original' && typeof geistSichtbar === 'function' && geistSichtbar()) { const gq = geist(); if (gq) { cx.globalAlpha = .3; cx.drawImage(gq, 0, 0); cx.globalAlpha = 1; } }
  if (ST.show) cx.drawImage(ST.show, 0, 0); if (typeof WZ !== 'undefined' && WZ.sel && ST.vor) cx.drawImage(selBild(), 0, 0);
  { const o = ST.fit; ST.fit = 'full'; fit(null); ST.fit = o; }
  $('zinfo').textContent = 'Grundfigur bearbeiten: wegradieren, mit dem Zauberstab weiße Reste wählen und entfernen, Original-Pinsel holt zurück. Zwei Finger zoomen.'; return;
 }
 if (kat.frei) {                                                    /* Avatar-/Begleiter-Design: keine Grundfigur darunter, Karomuster = durchsichtig */
  const z = zoneFor(ST.g, ST.k, ST.sub), f = kat.frei; cx.clearRect(0, 0, FIG.W, FIG.H); cx.fillStyle = BGW === 'w' ? '#f2f0f4' : BGW === 'd' ? '#141218' : karo(); cx.fillRect(f.x, f.y, f.w, f.h);
  if (kat.pet && !ST.roh && !ST.figAus) { cx.globalAlpha = .92; petMalen(cx, ST.sub); cx.globalAlpha = 1; }   /* Begleiter darunter (Auge-Knopf blendet ihn aus) */
  if (ST.k === 'objekt' && !ST.roh && !ST.figAus && ST.fig[ST.g]) { cx.globalAlpha = .35; cx.drawImage(ST.fig[ST.g], 0, 0); cx.globalAlpha = 1; } else if (ST.k === 'objekt' && !ST.fig[ST.g]) figur(ST.g).then(() => draw());   /* Objekt: Avatar blass als Größen-Vorlage (Auge-Knopf blendet ihn aus) */   /* Begleiter darunter (Auge-Knopf blendet ihn aus) */
  if (ST.roh) cx.drawImage(ST.roh, 0, 0, FIG.W, FIG.H);
  else { if (ST.vor && ST.vor.genImg && typeof geistSichtbar === 'function' && geistSichtbar()) { const gq = geist(); if (gq) { cx.globalAlpha = .3; cx.drawImage(gq, 0, 0); cx.globalAlpha = 1; } }
   if (ST.show) cx.drawImage(ST.show, 0, 0); if (typeof WZ !== 'undefined' && WZ.sel && ST.vor) cx.drawImage(selBild(), 0, 0); if (typeof lassoMalen === 'function' && ST.vor) lassoMalen(cx); }
  { const o = ST.fit; ST.fit = 'zone'; fit(kat.pet ? {x0: f.x, y0: f.y - 60, x1: f.x + f.w, y1: f.y + f.h} : z.box); ST.fit = o; }
  $('zinfo').textContent = ST.roh ? 'So hat die KI das Bild gemalt.' : ST.k === 'objekt' ? (ST.show ? 'Dein Objekt. Lege es mit Verschieben und Größe so auf den blassen Avatar, wie du es brauchst: beim Einfügen landet es dort.' : 'Objekt gestalten: der Avatar liegt blass im Hintergrund, damit das Objekt gleich die richtige Größe hat.') : kat.pet ? (ST.show ? 'Auf den Begleiter gesetzt. Mit Verschieben, Größe und Formen genau anpassen, dann behalten und speichern.' : (kat.pet === 'hat' ? 'Hier entwirfst du Kopfbedeckungen für den Begleiter. Die KI malt nur das Teil, das Studio setzt es auf den Kopf.' : 'Hier entwirfst du Halsbänder für den Begleiter. Die KI malt nur das Teil, das Studio setzt es an den Hals.')) : ST.show ? (kat.k === 'avatar' ? 'Dein Avatar-Design, freigestellt. Mit den Werkzeugen nacharbeiten, dann behalten und speichern.' : 'Dein Begleiter-Design, freigestellt. Mit den Werkzeugen nacharbeiten, dann behalten und speichern.')
   : (kat.k === 'avatar' ? 'Hier entwirfst du ganze Avatare (Grundfiguren). Deine echte Grundfigur bleibt dabei unverändert.' : 'Hier entwirfst du Begleiter. Die Begleiter in Noctibat bleiben dabei unverändert.');
  return;
 }
 if (kat.raum) {                                                    /* Möbel: eigenes Bild 768 × 768 auf Wand und Boden */
  cx.clearRect(0, 0, FIG.W, FIG.H); cx.fillStyle = '#2a2531'; cx.fillRect(0, 0, RAUM.W, RAUM.H * 0.62); cx.fillStyle = '#3a3340'; cx.fillRect(0, RAUM.H * 0.62, RAUM.W, RAUM.H * 0.38);
  if (ST.roh) cx.drawImage(ST.roh, 0, 0, RAUM.W, RAUM.H); else if (ST.show) cx.drawImage(ST.show, 0, 0);
  ST.view = null; fit({x0: 40, y0: 40, x1: RAUM.W - 40, y1: RAUM.H - 40});
  $('zinfo').textContent = ST.show ? 'Freigestelltes Möbelstück (Hintergrund durchsichtig).' : 'Möbel malt die KI einzeln, schräg von oben wie die Zimmer in Noctibat. Danach wird es freigestellt.'; return;
 }
 const img = await figur(ST.g), z = zoneFor(ST.g, ST.k, ST.sub);
 cx.clearRect(0, 0, FIG.W, FIG.H);
 if (!ST.figAus && BGW !== 'd') { cx.fillStyle = BGW === 'w' ? '#f2f0f4' : karo(); cx.fillRect(0, 0, FIG.W, FIG.H); }   /* heller oder Karo-Hintergrund */
 if (ST.figAus) {                                                  /* Figur ausgeblendet: Karomuster, damit man sieht, was durchsichtig ist */
  cx.fillStyle = karo(); cx.fillRect(0, 0, FIG.W, FIG.H);
 }
 if (ST.roh) { cx.drawImage(ST.roh, 0, 0, FIG.W, FIG.H); fit(z.box); $('zinfo').textContent = 'So hat die KI das ganze Bild gemalt. Übernommen wird davon nur das Teil.'; return; }
 const LV = typeof LAYV !== 'undefined' ? LAYV : {teil: true, unter: true}, LO = typeof LAYO !== 'undefined' ? LAYO : {teil: 100, fig: 100, unter: 100, ki: 100}, V0 = ST.vor, ga = k => { cx.globalAlpha = LO[k] / 100; };
 const UNb = V0 ? (V0.tausch ? V0.ebene : V0.unter) : null, TEb = V0 && V0.tausch && V0.unter ? V0.unter : V0 && V0.tauschA && V0.auf ? V0.auf : ST.show, AUb = V0 ? (V0.tauschA ? V0.ebene : V0.auf) : null;   /* AUb: Aufsatz über dem Teil (ebenen.js) */   /* bei gewählter Unterlage sind die Canvas getauscht (ebenen.js) */
 if (V0 && V0.genImg && LV.ki && !ST.zone && typeof kiBild === 'function') { const kb = kiBild(); if (kb) { ga('ki'); cx.drawImage(kb, 0, 0); cx.globalAlpha = 1; } }   /* Ebene „KI-Bild“ ganz unten (ebenen.js), mit Verschiebung wie das Teil */
 if (UNb && LV.unter && !ST.zone) { ga('unter'); cx.drawImage(UNb, 0, 0); cx.globalAlpha = 1; }           /* Ebene „Unterlage“ unter dem Avatar (ebenen.js) */
 if (V0 && V0.teilUnten && TEb && LV.teil) { ga('teil'); cx.drawImage(TEb, 0, 0); cx.globalAlpha = 1; }          /* Teil unter den Avatar geschoben */
 if (!ST.figAus) { ga('fig'); cx.drawImage(img, 0, 0); cx.globalAlpha = 1; }
 if (ST.vor && ST.vor.cutSrc && WZ.tool === 'holen' && !ST.zone && typeof geistCut === 'function') { const gq = geistCut(); if (gq) { cx.globalAlpha = .3; cx.drawImage(gq, 0, 0); cx.globalAlpha = 1; } }   /* Zurückholen nach der Schnittmaske: Vorlage blass lila */
 if (typeof GEIST_TOOLS !== 'undefined' && ST.vor && ST.vor.genImg && !ST.zone && geistSichtbar()) { const gq = geist(); if (gq) { cx.globalAlpha = .3; cx.drawImage(gq, 0, 0); cx.globalAlpha = 1; } }   /* blasse lila Vorlage aus dem KI-Bild */
 if (typeof exMalenUnter === 'function' && !ST.zone) exMalenUnter(cx, V0);   /* weitere Ebenen unter dem Teil (mehrebenen.js) */
 if (TEb && LV.teil && !(V0 && V0.teilUnten)) { ga('teil'); cx.drawImage(TEb, 0, 0); cx.globalAlpha = 1; }
 if (typeof exMalen === 'function') { if (!ST.zone) exMalen(cx, ga, LV, V0); } else if (AUb && LV.auf !== false && !ST.zone) { ga('auf'); cx.drawImage(AUb, 0, 0); cx.globalAlpha = 1; }   /* Aufsatz (z. B. Nieten) ganz oben */
 if (typeof punkteMalen === 'function') punkteMalen(cx);                 /* Griffe der Vektorpunkte */
 if (typeof WZ !== 'undefined' && WZ.sel && ST.vor && !ST.zone && (typeof rahmenAn !== 'function' || rahmenAn()) && WZ.stroke !== 'rot2') cx.drawImage(selBild(), 0, 0);   /* beim Anordnen nur beim Berühren getönt */
 if (typeof lassoMalen === 'function' && ST.vor && !ST.zone) lassoMalen(cx);              /* Lasso beim Ziehen */
 if (typeof anordnenMalen === 'function' && !ST.zone) anordnenMalen(cx);                /* Rahmen mit Ecken der Auswahl (Baukasten) */
 if (typeof gitterMalen === 'function' && !ST.zone) gitterMalen(cx);                  /* Pins des Formgitters */
 if (typeof WZ !== 'undefined' && WZ.markN && ST.vor && !ST.zone) { cx.globalAlpha = .45; cx.drawImage(WZ.markCv, 0, 0); cx.globalAlpha = 1; }
 if (ST.zone) { cx.drawImage(z.cvSchutz, 0, 0); cx.drawImage(z.cvZone, 0, 0); if (typeof WZ !== 'undefined' && WZ.skN) cx.drawImage(WZ.skCv, 0, 0); }
 if (ST.zone && ST.cur) { fit(z.box); $('zinfo').textContent = (z.eigen ? 'Eigene Passform. ' : 'Standard-Passform. ') + 'Lila = hier darf das Teil liegen. Mit „Bereich +“ und „Bereich −“ selbst zeichnen, „Speichern“ legt sie unter einem Namen ab.'; return; }
 if (ST.show) { fit(z.box); $('zinfo').textContent = 'Deine unveränderte Grundfigur mit dem Teil als eigener Ebene.'; return; }
 fit(z.box);
 $('zinfo').textContent = ST.zone ? 'Lila: hier darf das Teil liegen. Alles andere bleibt Pixel für Pixel deine Grundfigur.' : '';
}
function fit(box) {
 if (typeof topH === 'function') topH();                               /* Höhen fürs Querformat immer frisch messen */
 const st = $('stage'), iL = !$('tools').hidden ? $('tools').offsetWidth + 8 : 0, iR = ($('lay') || {}).offsetWidth || 0, sw = st.clientWidth - iL - iR, sh = st.clientHeight;
 let b = {x0: 0, y0: 0, x1: FIG.W, y1: FIG.H};
 if (ST.fit === 'zone' && box) { const pad = 40; b = {x0: box.x0 - pad, y0: box.y0 - pad, x1: box.x1 + pad, y1: box.y1 + pad}; }
 const k = Math.min(sw / (b.x1 - b.x0), sh / (b.y1 - b.y0)), ox = iL + (sw - (b.x1 - b.x0) * k) / 2 - b.x0 * k, oy = (sh - (b.y1 - b.y0) * k) / 2 - b.y0 * k;
 cv.style.width = FIG.W + 'px'; cv.style.height = FIG.H + 'px';
 const v = ST.view || {k, ox, oy}; cv.style.transform = `translate(${v.ox}px,${v.oy}px) scale(${v.k})`;
 if (typeof paintTools === 'function') paintTools();
}
const topH = () => {
 const r = document.documentElement.style; r.setProperty('--toph', ((document.querySelector('.top') || {}).offsetHeight || 64) + 'px');
 /* Querformat: Bild und Einstellungen genau so hoch, dass alles ohne Scrollen auf den Bildschirm passt */
 const st = $('stage'), pa = $('panel'), note = $('zinfo'); if (!st || !pa) return;
 if (innerWidth >= 900) { const y = st.getBoundingClientRect().top + scrollY, py = pa.getBoundingClientRect().top + scrollY, nh = note ? Math.max(20, note.offsetHeight) + 10 : 30;
  r.setProperty('--stageh', Math.max(380, innerHeight - y - 46 - 10) + 'px'); r.setProperty('--panelh', Math.max(300, innerHeight - py - 10) + 'px'); }   /* 46 = höchstens zwei Zeilen Hinweis */
 else { r.removeProperty('--stageh'); r.removeProperty('--panelh'); }
};
addEventListener('resize', () => { topH(); draw(); }); setTimeout(topH, 0);

/* ---------- Leisten ---------- */
/* Reiter wie in der Noctibat-Garderobe (Inaya 01.12.2026: „die Symbole für die Garderobe auch ins Fashion-Studio, mit denselben Kategorien“):
   ein Reiter = Kategorie k + Unterkategorie sub. Strumpfhosen, Socken, Overknees und Beinstulpen sind EIN Reiter (sub 'beine'; alte Entwürfe mit
   strumpf/socke/ok/bstulpe gehören dazu, LEGW). Unterkategorien als Text gibt es nur noch bei Möbeln und Begleiter-Zubehör. */
const LEGW = ['beine', 'strumpf', 'socke', 'ok', 'bstulpe'];
const STABS = [{l: 'Kleider', k: 'kleid', i: 'kleid'}, {l: 'Oberteile', k: 'oberteil', i: 'ober'}, {l: 'Jacken', k: 'jacke', i: 'jacke'},
 {l: 'Röcke', k: 'unterteil', sub: 'rock', i: 'rock'}, {l: 'Hosen', k: 'unterteil', sub: 'hose', i: 'hose'}, {l: 'Strumpfhosen, Socken und Stulpen', k: 'unterteil', sub: 'beine', i: 'beine'},
 {l: 'Schuhe', k: 'schuhe', i: 'shoes'}, {l: 'Kopfbedeckung', k: 'kopf', i: 'hacc'}, {l: 'Haare', k: 'haare', i: 'back'}, {l: 'Bart', k: 'gesicht', sub: 'bart', i: 'beard', g: 'mann'},
 {l: 'Augen', k: 'gesicht', sub: 'augen', i: 'eyeform'}, {l: 'Lippen', k: 'gesicht', sub: 'lippen', i: 'face'}, {l: 'Augen-Make-up', k: 'gesicht', sub: 'makeup', i: 'mascara'},
 {l: 'Schmuck', k: 'schmuck', sub: 'schmuck', i: 'kette'}, {l: 'Piercings', k: 'schmuck', sub: 'piercing', i: 'pierc'}, {l: 'Gürtel', k: 'schmuck', sub: 'guertel', i: 'guertel'},
 {l: 'Taschen', k: 'tasche', i: 'tasche'}, {l: 'Accessoires', k: 'acc', i: 'zub'},
 {l: 'Möbel', k: 'moebel', i: 'm_sofa', sep: 1}, {l: 'Begleiter-Kopfbedeckung', k: 'bhut', i: 'b_hut'}, {l: 'Begleiter-Halsband', k: 'bhals', i: 'b_hals'}, {l: 'Objekt gestalten', k: 'objekt', i: 'objekt', sep: 1}];
const subGleich = (a, b) => (a || null) === (b || null) || (LEGW.includes(a) && LEGW.includes(b));
const tabOn = t => t.k === ST.k && (!t.sub || subGleich(t.sub, ST.sub));
function paintKats() {
 const T = STABS.filter(t => !t.g || t.g === ST.g);
 if (!T.some(tabOn)) { const f = T.find(t => t.k === ST.k) || T[0]; ST.k = f.k; if (f.sub) ST.sub = f.sub; }
 $('kats').innerHTML = T.map(t => `<button class="ktab${tabOn(t) ? ' on' : ''}${t.sep ? ' sep' : ''}" data-k="${t.k}"${t.sub ? ` data-sub="${t.sub}"` : ''} title="${esc(t.l)}" aria-label="${esc(t.l)}"><svg viewBox="0 0 24 24" aria-hidden="true">${SYM[t.i] || ''}</svg></button>`).join('');
 const lbl = T.find(tabOn); if ($('katname')) $('katname').textContent = lbl ? lbl.l : '';
 const kat = katOf(ST.k), subs = kat.raum || kat.pet ? (kat.subs || []) : [];
 if (subs.length && !subs.find(s => s[0] === ST.sub)) ST.sub = subs[0][0];
 if (!(kat.subs || []).length) ST.sub = null;
 $('subs').innerHTML = subs.map(s => `<button class="chip${s[0] === ST.sub ? ' on' : ''}" data-sub="${s[0]}">${esc(s[1])}</button>`).join('');
 document.querySelectorAll('#gender button').forEach(b => b.classList.toggle('on', b.dataset.g === ST.g)); requestAnimationFrame(() => { const h0 = getComputedStyle(document.documentElement).getPropertyValue('--stageh'); topH(); if (getComputedStyle(document.documentElement).getPropertyValue('--stageh') !== h0) draw(); });
 $('b-bg').hidden = !!kat.raum; $('b-bg').innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/>${BGW === 'd' ? '<path d="M3.5 3.5h17v17h-17z" fill="currentColor" opacity=".85"/>' : BGW === 'k' ? '<path d="M3.5 3.5h5.7v5.7H3.5zM14.8 3.5h5.7v5.7h-5.7zM9.2 9.2h5.6v5.6H9.2zM3.5 14.8h5.7v5.7H3.5zM14.8 14.8h5.7v5.7h-5.7z" fill="currentColor"/>' : ''}</svg>`;
 $('b-figed').hidden = !!(kat.frei || kat.raum) || istHelfer(); $('b-figed').classList.toggle('on', !!ST.figEdit);
 if (kat.frei) ST.zone = false; $('b-zone').hidden = !!(kat.frei || kat.raum); $('b-fig').hidden = !!((kat.frei && !kat.pet && ST.k !== 'objekt') || kat.raum);
 $('b-zone').classList.toggle('on', ST.zone); $('b-fig').classList.toggle('on', !!ST.figAus);
 const sv = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
 const eye = '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';
 $('b-fig').innerHTML = sv(ST.figAus ? eye + '<path d="M3 3l18 18"/>' : eye); $('b-fig').title = $('b-fig').ariaLabel = ST.figAus ? 'Grundfigur einblenden' : 'Grundfigur ausblenden';
 $('b-zone').innerHTML = sv('<circle cx="12" cy="4.5" r="2.2" stroke-dasharray="2 2"/><path d="M8 21V10h8v11M8 10L5 15M16 10l3 5" stroke-dasharray="2.5 2"/>'); $('b-zone').title = $('b-zone').ariaLabel = 'Passform: Fläche ansehen und selbst zeichnen'; $('b-fit').innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ST.fit === 'zone' ? '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>' : '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'}</svg>`; $('b-fit').title = $('b-fit').ariaLabel = ST.fit === 'zone' ? 'Ganze Figur zeigen' : 'Auf den Bereich zoomen';
}

/* ---------- Entwürfe ---------- */
const newProject = () => ({id: uid('p'), name: '', k: ST.k, sub: ST.sub, g: katOf(ST.k).raum || ST.k === 'begleiter' || ST.k === 'objekt' || katOf(ST.k).pet ? 'alle' : ST.g, prompt: '', refs: [], versions: [], status: 'entwurf', ts: Date.now()});
const mine = () => ST.projects.filter(p => ((p.von !== 'claudeki' && !p.alt) || (ST.cur && p.id === ST.cur.id)) && p.k === ST.k && subGleich(p.sub, ST.sub) && (p.g === ST.g || p.g === 'alle')).sort((a, b) => b.ts - a.ts);
async function refThumb(id) { if (ST.refImgs[id]) return ST.refImgs[id]; const d = await STORE.loadImg(id); return ST.refImgs[id] = d || ''; }
async function kiListeMalen() {
 const el = $('kib'), p = ST.cur; if (!el || !p || katOf(p.k).raum) return; const l = await kiBilder(p); if (!l.length || !el.isConnected) return;
 el.innerHTML = `<label>KI-Bilder dieses Entwurfs (antippen = wieder laden)</label><div class="kirow">${l.map(k => `<button class="kit${ST.vor && ST.vor.kiId === k.id ? ' on' : ''}" data-kiload="${k.id}" title="${new Date(k.ts).toLocaleString('de-DE')}"><span data-kith="${k.id}"></span></button>`).join('')}</div>`;
 for (const k of l) { const sp = el.querySelector(`[data-kith="${k.id}"]`); if (!sp) continue; kiThumb(k.id).then(u => { if (u && sp.isConnected) sp.style.backgroundImage = `url('${u}')`; }).catch(() => {}); }
}
async function paintPanel() { if (ST.figEdit) return figEditPanel(); queueMicrotask(() => setTimeout(kiListeMalen, 0)); if (typeof aufMerken === 'function') aufMerken();
 const p = ST.cur, kat = katOf(ST.k), sub = (kat.subs || []).find(s => s[0] === ST.sub), list = mine();
 const where = `${kat.n}${sub ? ' · ' + sub[1] : ''}${kat.raum || ST.k === 'begleiter' || ST.k === 'objekt' || kat.pet ? '' : ' · ' + (ST.g === 'frau' ? 'Frau' : 'Mann')}`, fk = kat.frei;
 if (!p) {
  $('panel').innerHTML = `<h2>${esc(where)}</h2>
   <button class="go" data-act="new">+ Neuer Entwurf</button>
   ${list.length ? `<div class="plist">${list.map(x => `<button class="pit" data-open="${x.id}"><b>${esc(x.name || 'Ohne Namen')}</b><span class="badge">${esc(x.status)}</span><small>${new Date(x.ts).toLocaleDateString('de-DE')}</small></button>`).join('')}</div>`
    : '<p class="note">Noch keine Entwürfe in dieser Kategorie.</p>'}`;
  return;
 }
 const thumbs = await Promise.all(p.refs.map(refThumb));
 const V = ST.vor, vthumbs = await Promise.all((p.versions || []).map(versThumb)), nv = (p.versions || []).length, arbeit = !!(V || nv);
 /* Neu geordnet (Inaya 02.12.2026: „Seitenkasten neu anordnen und gestalten, weiter bearbeiten soll weiter oben stehen“):
    Kopf · Name · Bearbeiten (Weiter bearbeiten bzw. aktuelles Teil, Speichern, Versionen) · Shop (nur Owner) · Neu entwerfen (zugeklappt, sobald es etwas gibt) · Löschen.
    Name und Beschreibung werden bei jeder Eingabe übernommen (eingabeMerken), damit ein KI-Wechsel oder Neuzeichnen nichts verliert. */
 const hart = V && V.checks.some(c => c.hart && !c.ok), nOk = V ? V.checks.filter(c => c.ok).length : 0, helferVon = p.von === 'helfer' && !istHelfer() ? (p.hn ? '@' + p.hn : 'einem Helfer') : '';
 const ico = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
 const I = {stift: '<path d="M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10z"/><path d="M14 7l3 3"/>', save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>', var: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>', ki: '<path d="M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>'};
 const versRow = nv ? `<div class="pvers">${(p.versions || []).map((v, i) => `<button class="ref vt${ST.showV === v.id && !V ? ' sel' : ''}" data-vers="${v.id}" title="Version ${i + 1}"><img alt="" src="${vthumbs[i]}"><span>${i + 1}</span></button>`).join('')}</div>` : '';
 const extra = (V || ST.showV) ? `<div class="row pmini">${!kat.raum ? '<button class="btn" data-act="png">Als PNG</button>' : ''}${katOf(p.k) && !katOf(p.k).raum && !fk ? `<button class="btn" data-act="xfer">Auf ${p.g === 'frau' ? 'Mann' : 'Frau'} übertragen</button>` : ''}</div>` : '';
 const work = !arbeit ? '' : V ? `<section class="pb pwork"><h3>Aktuelles Teil · ungespeichert</h3>
   <div class="row prim"><button class="go" data-act="save">${ico(I.save)} Speichern</button><button class="btn" data-act="variante" title="Als eigenen Entwurf speichern, das Original bleibt">${ico(I.var)} Als neue Variante</button></div>
   <details class="checks"${hart ? ' open' : ''}><summary>${hart ? '✕ Prüfung: noch nicht fertig' : `✓ Prüfung: alles in Ordnung (${nOk})`}</summary>${V.checks.map(c => `<div class="ck ${c.ok ? 'ok' : c.hart ? 'bad' : 'warn'}">${c.ok ? '✓' : c.hart ? '✕' : '!'} ${esc(c.text)}</div>`).join('')}</details>
   <div class="row pmini">${V.genImg ? `<button class="btn" data-act="roh">${ST.roh ? 'Teil ansehen' : 'KI-Bild ansehen'}</button>` : ''}<button class="btn" data-act="again">Nochmal entwerfen</button>${V.xfer && !V.objFit ? '<button class="btn" data-act="xferki">Von der KI neu zeichnen lassen</button>' : ''}<button class="btn red" data-act="drop">Verwerfen</button></div>
   ${V.raum ? '' : `<details class="adj"${ST.adjOffen ? ' open' : ''}><summary>Anpassen: Farbe, Lage, Rand, Deckkraft</summary>
    ${[['h', 'Farbton', -180, 180, '°'], ['s', 'Sättigung', 0, 200, ' %'], ['b', 'Helligkeit', 40, 160, ' %'], ['dx', 'Links/rechts', -40, 40, ' px'], ['dy', 'Hoch/runter', -40, 40, ' px'], ['sc', 'Größe', 50, 150, ' %'], ['rand', 'Rand', 0, 3, ' px'], ['op', 'Deckkraft', 5, 100, ' %']].map(([k, n, mn, mx, u]) => { const v = (V.adj || {})[k] ?? ADJ0[k]; return `<label class="f2">${n} <span data-adjv="${k}">${v}${u}</span><input type="range" min="${mn}" max="${mx}" value="${v}" data-adj="${k}"></label>`; }).join('')}
    <label class="f2">Umfärben <span></span><span class="row"><input type="color" data-adj="tint" value="${(V.adj || {}).tint || '#7a3fd1'}">${(V.adj || {}).tint ? '<button class="btn" data-tint-aus="1">Original</button>' : ''}</span></label>
    <button class="btn" data-adj-reset="1">Alles zurücksetzen</button>
   </details>`}
   ${nv ? `<h3>Gespeicherte Versionen</h3>${versRow}` : ''}${extra}
  </section>` : `<section class="pb pwork"><h3>${nv === 1 ? '1 Version' : nv + ' Versionen'} gespeichert</h3>
   <div class="row prim"><button class="go" data-act="editv">${ico(I.stift)} Weiter bearbeiten${nv > 1 ? ` <small>(Version ${(p.versions || []).findIndex(v => v.id === ST.showV) + 1 || nv})</small>` : ''}</button></div>
   ${versRow}<p class="note">Antippen zeigt eine Version, „Weiter bearbeiten“ öffnet sie mit allen Werkzeugen.</p>
   <div class="row pmini"><button class="btn" data-act="variante">${ico(I.var)} Als neue Variante</button></div>${extra}
  </section>`;
 const entw = `<section class="pb pentw"><details class="entw"${!arbeit || ST.entwOffen ? ' open' : ''}${arbeit ? '' : ' data-fest="1"'}><summary><h3>${ico(I.ki)} ${arbeit ? 'Neu entwerfen' : 'Entwerfen'}</h3>${arbeit ? '<small>KI, eigenes Bild oder Galerie</small>' : ''}</summary><div class="entwin">
   <label>Was soll die KI gestalten?<textarea id="e-prompt" maxlength="1500" placeholder="${fk ? (kat.pet === 'hat' ? 'z. B. kleiner schwarzer Hexenhut mit lila Band und einem Mond' : kat.pet === 'neck' ? 'z. B. schwarzes Lederhalsband mit silbernen Nieten und Herzanhänger' : p.k === 'objekt' ? 'z. B. kleine glänzende Silberkugel, wie bei einem Piercing' : p.k === 'avatar' ? 'z. B. schlanke Figur, große dunkle Manga-Augen, blasse Haut, weichere Gesichtszüge, kürzere Beine' : 'z. B. kleine lila Fledermaus aus Stoff mit Flicken und einem Knopfauge') : 'z. B. schwarzes Scene-Shirt mit Netzärmeln und kleinem Totenkopf-Print'}">${esc(p.prompt)}</textarea></label>
   <label>Referenzbilder (höchstens 3${fk ? '' : ', die Grundfigur geht immer mit'})</label>
   <div class="refs">${p.refs.map((r, i) => `<div class="ref"><img alt="" src="${thumbs[i]}"><button data-rmref="${r}" aria-label="Entfernen">×</button></div>`).join('')}${p.refs.length < 3 ? '<div class="ref add" data-act="addref">+</div>' : ''}</div>
   ${fk && !kat.pet && p.k !== 'objekt' ? `<label class="vlchk"><input type="checkbox" id="e-vorlage"${p.vorlage !== false ? ' checked' : ''}> ${p.k === 'avatar' ? 'Deine Grundfigur als Vorlage mitschicken (Pose und Maße bleiben ähnlich, dann passt die Kleidung später besser)' : 'Den Begleiter aus Noctibat als Vorlage mitschicken (bei Fledermaus, Katze, Hase, Rabe)'}</label>` : ''}
   ${!fk && objKann(p) ? `<label>So zeichnet die KI</label><div class="seg2 objw">${[['obj', 'Nur das Teil'], ['av', 'Auf dem Avatar']].map(([v, n]) => `<button class="chip${objWeg(p) === v ? ' on' : ''}" data-objw="${v}">${n}</button>`).join('')}</div><p class="note">${objWeg(p) === 'obj' ? 'Das Teil wird allein gemalt, ohne Avatar: sauberer Schnitt, Größe und Lage automatisch, die Form passt du selbst an.' : 'Das Teil wird direkt auf deinem Avatar gemalt und automatisch an den Körper angelegt.'}</p>` : ''}
   <label>KI</label><div class="seg3">${[['cloudflare|klein', 'Schnell'], ['cloudflare|klein9', 'Genauer'], ['mac|lokal', 'Mac (kostenlos)']].map(([v, n]) => `<button class="chip${KI.provider + '|' + KI.model === v ? ' on' : ''}" data-ki="${v}">${n}</button>`).join('')}</div>
   <button class="go" data-act="gen"${ST.busy ? ' disabled' : ''}>${ST.busy ? esc(ST.busy) : 'Mit KI entwerfen'}</button>
   ${kat.raum ? '' : '<button class="btn" data-act="upl">oder eigenes Bild hochladen und freistellen</button>'}
   ${p.k === 'gesicht' ? '<button class="btn smkgo" data-smk-start="1">Selbst schminken (Pinsel, ohne KI)</button>' : ''}
   ${kat.raum || fk ? '' : '<button class="btn" data-gal="1">Objekt aus der Galerie einfügen</button>'}
   <div class="kib" id="kib"></div></div></details></section>`;
 $('panel').innerHTML = `<div class="phd"><h2>${esc(where)}</h2><button class="btn" data-act="close">Zurück</button></div>
  ${helferVon ? `<p class="phelf">Von ${esc(helferVon)} · liegt im Ordner „Helfer“</p>` : ''}
  <label>Name<input type="text" id="e-name" maxlength="60" placeholder="${fk ? (p.k === 'objekt' ? 'z. B. Piercing-Kugel silbern' : p.k === 'avatar' ? 'z. B. Avatar mit großen Augen' : kat.pet === 'hat' ? 'z. B. Mini-Hexenhut mit Mond' : kat.pet === 'neck' ? 'z. B. Nietenhalsband mit Herz' : 'z. B. Plüsch-Fledermaus mit Flicken') : 'z. B. Band-Shirt mit Fledermaus'}" value="${esc(p.name)}"></label>
  ${ST.sicherung ? `<button class="btn psich" data-act="sicherung">Ungespeicherte Arbeit von ${new Date(ST.sicherung).toLocaleString('de-DE')} wiederherstellen</button>` : ''}
  ${work}
  ${!arbeit ? entw : ''}
  ${istHelfer() ? (arbeit ? '<p class="note phint">Veröffentlichen macht Inaya. Gespeichertes liegt im Ordner „Helfer“, dort kann sie es ansehen, bearbeiten und in den Shop stellen.</p>' : '') : shopOk(p) && arbeit ? shopHTML(p) : ''}
  ${arbeit ? entw : ''}
  ${!arbeit ? '<div class="row prim"><button class="go" data-act="save">Entwurf speichern</button></div>' : ''}
  <div class="pfoot"><button class="lnk red" data-act="del">Entwurf löschen</button></div>`;
}
/* Name und Beschreibung sofort übernehmen (Inaya 01.12.2026: beim Wechsel der KI war das Geschriebene weg) und kurz danach speichern */
let EINT = null;
document.addEventListener('input', e => { const p = ST.cur, id = e.target.id; if (!p || !['e-name', 'e-prompt', 'e-vorlage'].includes(id)) return;
 if (id === 'e-name') p.name = e.target.value; else if (id === 'e-prompt') p.prompt = e.target.value; else p.vorlage = e.target.checked;
 clearTimeout(EINT); EINT = setTimeout(() => saveCur(true), 1500); });
document.addEventListener('change', e => { if (e.target.id === 'e-vorlage' && ST.cur) { ST.cur.vorlage = e.target.checked; saveCur(true); } if (e.target.id === 'e-lt' && ST.cur) { ST.cur.lt = e.target.checked ? 1 : null; saveCur(true); toast('Gilt im Shop ab dem nächsten Veröffentlichen.'); } if (e.target.id === 'e-mk' && ST.cur) { ST.cur.mk = e.target.checked ? 1 : null; saveCur(true); toast('Gilt im Shop ab dem nächsten Veröffentlichen.'); } if (e.target.id === 'e-pr' && ST.cur) { ST.cur.pr = e.target.checked ? 1 : null; saveCur(true); toast(e.target.checked ? 'Nur für Premium. Gilt ab dem nächsten Veröffentlichen.' : 'Wieder für alle. Gilt ab dem nächsten Veröffentlichen.'); } if (e.target.id === 'e-ld' && ST.cur) { ST.cur.ld = e.target.checked ? 1 : null; saveCur(true); paintPanel(); toast(e.target.checked ? 'Leder-Farben an. Gilt im Shop ab dem nächsten Veröffentlichen.' : 'Leder-Farben aus. Gilt im Shop ab dem nächsten Veröffentlichen.'); } if (e.target.id === 'e-mt' && ST.cur) { ST.cur.mt = e.target.checked ? 1 : null; saveCur(true); toast(e.target.checked ? 'Metallfarben an. Gilt im Shop ab dem nächsten Veröffentlichen.' : 'Metallfarben aus. Gilt im Shop ab dem nächsten Veröffentlichen.'); } });
/* ---------- Shop-Übergabe ---------- */
const PREIS = {gesicht: 120, haare: 300, kopf: 200, oberteil: 250, kleid: 350, jacke: 350, unterteil: 250, schuhe: 220, acc: 150, tasche: 200, schmuck: 120, moebel: 300};
/* Veröffentlichen (Inaya 01.12.2026: „auf Veröffentlichen drücken und es landet automatisch im Shop“): offenes Teil wird erst als Version gespeichert,
   sonst gilt die angezeigte bzw. die neueste Version. Landet sofort in Noctibat (shopv2 + Preis in site/prices). Möbel gehen noch nicht. */
const shopOk = p => { const k = katOf(p.k); return !!k && !k.frei && !k.raum; };   /* seit 01.12.2026 auch Gesichtsteile (Augen, Augenbrauen, Lippen, Make-up, Bart) */
const pubVersion = p => (p.versions || []).find(x => x.id === ST.showV) || (p.versions || []).at(-1);
function shopHTML(p) {
 const sh = p.shop || {}, V = ST.vor, v = V ? {ok: !V.checks.some(c => c.hart && !c.ok)} : pubVersion(p), frei = sh.status === 'freigegeben';
 return `<div class="shopbox"><h2>Für den Shop</h2>
  <label>Preis in Nocti-Coins<input type="text" inputmode="numeric" id="e-preis" value="${esc(sh.preis ?? PREIS[p.k] ?? 200)}"></label>
  ${['schmuck', 'acc', 'kopf', 'tasche'].includes(p.k) ? `<label class="vlchk"><input type="checkbox" id="e-mt"${p.mt ? ' checked' : ''}> Metall: in allen Metallfarben einfärbbar (Silber, Schwarz, Gold, Roségold, Bronze, Rot, Pink, Lila, Blau, Grün). Glanz und Schatten bleiben. Am besten in Silber malen.</label>` : ''}
  ${p.k === 'gesicht' && p.sub !== 'augen' ? `<label class="vlchk"><input type="checkbox" id="e-lt"${p.lt ? ' checked' : ''}> Einfärbbar: nur der graue Teil bekommt die Farbe (alle Haarfarben), reines Schwarz und reines Weiß bleiben. Grau ist das Original.</label>` : ''}
  ${!['gesicht', 'haare', 'objekt', 'moebel', 'avatar', 'begleiter', 'bhut', 'bhals'].includes(p.k) ? `<label class="vlchk"><input type="checkbox" id="e-ld"${p.ld ? ' checked' : ''}> Leder: in allen Haarfarben einfärbbar. Das Leder bekommt die Farbe samt Glanz, Nieten, Ketten und Ringe bleiben silbern. Am besten in Schwarz malen.</label>${p.ld ? `<label class="vlchk"><input type="checkbox" id="e-mk"${p.mk ? ' checked' : ''}> Aufsatz passt sich an: auf hellen Farben schwarz, auf dunklen weiß (z. B. ein Logo). Den Aufsatz dafür weiß malen.</label>` : ''}` : ''}
  <label class="vlchk"><input type="checkbox" id="e-pr"${p.pr ? ' checked' : ''}> Nur für Premium: nicht in der Mall zu kaufen, liegt bei allen mit Premium-Abo in der Garderobe. Der Preis zählt dann nicht.</label>
  <p class="note">${frei ? `Im Shop seit ${new Date(sh.ts).toLocaleString('de-DE', {dateStyle: 'short', timeStyle: 'short'})} (Version ${(p.versions || []).findIndex(x => x.id === sh.version) + 1}, ${sh.preis} Coins). Mit „Neu veröffentlichen“ ersetzt du es durch ${V ? 'den jetzigen Stand' : 'die gezeigte Version'} und den Preis oben.` : `Noch nicht im Shop. „Im Shop veröffentlichen“ stellt ${V ? 'den jetzigen Stand' : 'die ' + (ST.showV ? 'gezeigte' : 'neueste') + ' Version'} sofort in die Mall.`}</p>
  ${v && v.ok === false ? '<p class="note" style="color:#ff9a9a">Diese Version hat Prüffehler und kann nicht freigegeben werden.</p>' : ''}
  <div class="row"><button class="go" data-act="publish"${!v || v.ok === false || !p.name.trim() ? ' disabled' : ''}>${frei ? 'Neu veröffentlichen' : 'Im Shop veröffentlichen'}</button>${frei ? '<button class="btn red" data-act="unpublish">Aus dem Shop nehmen</button>' : ''}</div>
  ${frei && typeof ffBtnHTML === 'function' && ffBtnHTML(p) ? `<div class="row">${ffBtnHTML(p)}</div>` : ''}
  ${!p.name.trim() ? '<p class="note">Zum Veröffentlichen braucht das Teil oben einen Namen.</p>' : ''}</div>`;
}
/* Shop-Platz: normalerweise die ID des Entwurfs; nach „Ersetzen“ übernimmt der neue Entwurf den Platz des alten (p.shop.sid), damit Gekauftes bleibt */
const shopId = p => (p.shop && p.shop.sid) || p.id;
/* Ebene (und Hinterteil) einer Version für den Shop */
async function pubLayer(p, v) { let layer = await STORE.loadImg(v.img), back = null, ml = null; const thumb = await versThumb({...v, g: p.g, k: p.k, sub: p.sub});
 if (v.unter || v.tu || v.auf) { const T = v.teil ? await loadImg(await STORE.loadImg(v.teil)).catch(() => null) : null, U = v.unter ? await loadImg(await STORE.loadImg(v.unter)).catch(() => null) : null, A = v.auf ? await loadImg(await STORE.loadImg(v.auf)).catch(() => null) : null;
  const cv = () => { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; return c; }, f = cv(), b = cv();
  if (U) b.getContext('2d').drawImage(U, 0, 0); if (T) (v.tu ? b : f).getContext('2d').drawImage(T, 0, 0);
  /* Aufsatz (06.12.2026, Inaya: Nieten auf eigener Ebene): bei Leder eigene Ebene im Shop, die nicht eingefärbt wird; sonst gehört er zum Vorderteil */
  if (A) { if (p.ld || p.mt) { const m = cv(); m.getContext('2d').drawImage(A, 0, 0); ml = m.toDataURL('image/png'); } else f.getContext('2d').drawImage(A, 0, 0); }
  if (T || U || A) { layer = f.toDataURL('image/png'); back = U || v.tu ? b.toDataURL('image/png') : null; } }
 return {layer, back, thumb, ml}; }
async function publishCur() {
 const p = ST.cur; p.name = $('e-name').value.trim(); if ($('e-mt')) p.mt = $('e-mt').checked ? 1 : null; if ($('e-ld')) p.ld = $('e-ld').checked ? 1 : null; if ($('e-mk')) p.mk = $('e-mk').checked ? 1 : null; if ($('e-pr')) p.pr = $('e-pr').checked ? 1 : null; if ($('e-lt')) p.lt = $('e-lt').checked ? 1 : null; /* v1224: Make-up, grauer Teil einfärbbar */ /* 06.12.2026: Leder */ /* 06.12.2026 (Inaya): Metallteile in allen Metallfarben */ const preis = Math.max(1, Math.min(100000, parseInt($('e-preis').value, 10) || 0));
 if (!p.name) return toast('Bitte zuerst oben einen Namen eintragen.');
 if (!confirm(`„${p.name}“ für ${preis} Nocti-Coins im Shop veröffentlichen?`)) return;
 if (ST.vor) { await keepVersion(true); if (ST.vor) return; } /* offenes Teil zuerst als Version speichern */
 const v = pubVersion(p); if (!v || v.ok === false) return toast('Diese Version hat Prüffehler und kann nicht veröffentlicht werden.');
 const {layer, back, thumb, ml} = await pubLayer(p, v);   /* Vorderteil und Hinterteil getrennt (Hinterteil liegt in Noctibat hinter der Figur), Aufsatz bei Leder eigene Ebene */
 /* Ist der eigene Shop-Platz inzwischen von einem anderen Teil übernommen (nach „Ersetzen“), bekommt dieses Teil einen neuen Platz, statt das andere zu überschreiben */
 if (!istFrei(p) && ST.projects.some(q => q.id !== p.id && istFrei(q) && shopId(q) === shopId(p))) p.shop = {...(p.shop || {}), sid: 's' + uid('p').slice(1), paar: null, t0: null};
 const sh0 = p.shop || {}, t0 = sh0.t0 || (sh0.status === 'freigegeben' && sh0.ts) || Date.now(); /* t0 = erstes Veröffentlichen: Neu veröffentlichen schiebt das Teil im Shop nicht nach vorn */
 try { await STORE.publish({id: shopId(p), name: p.name, k: p.k, sub: p.sub || null, g: p.g, paar: sh0.sid ? (sh0.paar || null) : (p.paar || null), fam: p.fam || null, cfam: p.cfam || null, cf: p.cf || null, cfn: p.cfn || null, lt: p.lt || null, mt: p.mt || null, ld: p.ld || null, mk: p.ld && p.mk ? 1 : null, pr: p.pr || null, t0, preis, thumb}, layer, back, ml);
  const altV = sh0.status === 'freigegeben' && sh0.version && sh0.version !== v.id ? sh0.version : (sh0.prev || null);   /* für „Form auf alle Farben übertragen“ (formfamilie.js) */
  p.shop = {preis, version: v.id, status: 'freigegeben', ts: Date.now(), t0, ...(altV ? {prev: altV} : {}), ...(sh0.sid ? {sid: sh0.sid, paar: sh0.paar || null} : {})}; p.status = 'freigegeben'; p.shopTs = Date.now(); meinOrdner(p, true); await saveCur(true); toast('Ist jetzt im Shop und liegt im Ordner „Veröffentlichen“'); 
  if (altV && altV !== v.id && typeof ffSiblings === 'function' && ffSiblings(p).length && confirm(`Die anderen Farben von „${p.name}“ auch an die neue Form anpassen? Du siehst vorher eine Vorschau.`)) setTimeout(() => ffOpen(p, altV, v.id), 50); }   /* Veröffentlichtes liegt nur im Ordner „Veröffentlichen“; nimmt Inaya es wieder heraus, liegt es in ihrem Ordner „Owner“ (Inaya 03.12.2026) */
 catch (e) { toast('Veröffentlichen hat nicht geklappt: ' + (e.message || e)); }
 paintPanel();
}
async function unpublishCur() { const p = ST.cur; if (!confirm('Aus dem Shop nehmen? Wer es schon gekauft hat, behält es im Inventar, sieht es aber nicht mehr.')) return; await STORE.unpublish(shopId(p)); p.shop = {...(p.shop || {}), status: null, sid: null}; p.status = 'entwurf'; if (p.von) delete p.von; p.inaya = true; p.shopTs = Date.now(); await saveCur(true); toast('Aus dem Shop genommen, liegt jetzt in deinem Ordner „Owner“'); paintPanel(); }

/* Frau ↔ Mann: aktuelle Ebene auf die andere Figur übertragen, als eigener Entwurf (gekoppelt über paar) */
/* Auf Mann/Frau übertragen (Inaya 30.11.2026: „1:1 übertragen, dann rücke ich es zurecht; neu generieren nur, wenn es nicht klappt“):
   Das fertige Teil wird unverändert kopiert, nur in der Höhe an das passende Körperteil der anderen Figur gerückt (Kopf, Schultern,
   Hosenbund, Füße). Danach mit Verschieben, Größe, Formen anpassen. Knopf „Von der KI neu zeichnen lassen“ macht das alte Nachzeichnen. */
const XFER_Y = {gesicht: 'augen', haare: 'augen', kopf: 'augen', schmuck: 'augen', oberteil: 'schulter', jacke: 'schulter', kleid: 'schulter', acc: 'schulter', tasche: 'schulter', unterteil: 'huefte', schuhe: 'sohle'};
async function xferCur() {
 if (typeof layNormal === 'function') layNormal();
 const p = ST.cur; let src = ST.vor ? ST.vor.ebene : ST.show, hinten = null, tu = false; if (!src) return;
 /* Objekt-Ablauf (seit 05.12.2026): dasselbe Objekt-Bild wird an die andere Figur angelegt, ohne neue KI und ohne Nachbessern */
 const oid0 = ST.vor ? ST.vor.objId : ((p.versions || []).find(x => x.id === ST.showV) || {}).obj;
 if (false && oid0 && typeof objOk === 'function' && objOk(p.k, p.sub)) {   /* aus seit v1212 (Inaya 06.12.2026: „nimmt nicht das Original, was ich genommen habe“): immer der bearbeitete Stand */   /* Haare nicht: dort wird der bearbeitete Stand übertragen (unten), nicht das rohe KI-Bild (Inaya 05.12.2026) */
  const od = await STORE.loadImg(oid0);
  if (od) { p.paar = p.paar || p.id; await saveCur(true);
   const zu = p.g === 'frau' ? 'mann' : 'frau', q = {...JSON.parse(JSON.stringify(p)), id: uid('p'), g: zu, versions: [], shop: null, status: 'entwurf', ts: Date.now(), name: p.name, paar: p.paar, kis: []};
   ST.g = zu; ST.cur = q; ST.showV = null; ST.view = null; ST.roh = null; ST.zone = false; if (typeof vlCheck === 'function') vlCheck(); WZ.tool = 'hand'; ST.lay = 'teil';
   await figur(zu); await objUebernehmen(od, {oid: oid0}); ST.vor.xfer = 1;
   await STORE.saveProject(q); ST.projects.push(q); paintKats(); draw(); await paintPanel(); paintTools();
   return toast(`Auf ${zu === 'mann' ? 'Mann' : 'Frau'} übertragen: dasselbe Teil, an die Figur angelegt.`); } }
 /* Ebenen mitnehmen (Inaya 01.12.2026): Vorderteil bleibt Vorderteil, Hinterhaare/Unterlage bleibt Unterlage, „unter dem Avatar“ bleibt unter dem Avatar */
 /* KI-Bild genau so mitnehmen, wie es unter dem Teil liegt (auch verschoben/vergrößert), damit Zurückholen und KI-Bild-Pinsel auf der anderen Figur gehen (Inaya 06.12.2026) */
 const genLage = (g, o) => { if (!g) return null; o = o || [0, 0]; const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d'), a = o[2] || 1; x.setTransform(a, 0, 0, a, o[0] || 0, o[1] || 0); x.drawImage(g, 0, 0, FIG.W, FIG.H); return c; };
 let gen0 = null, aufs = null, exs0 = []; if (ST.vor && typeof exListe === 'function') exs0 = exListe(ST.vor).filter(e => !cvLeer(e.cv)).map(e => ({n: e.n, t: e.t, h: e.h, src: e.cv})); else { const v1 = (p.versions || []).find(x => x.id === ST.showV) || (p.versions || []).slice(-1)[0]; for (const e of (v1 && v1.ex) || []) { const I = await loadImg(await STORE.loadImg(e.img)).catch(() => null); if (I) exs0.push({n: e.n, t: e.t, h: e.h, src: I}); } }   /* weitere Ebenen (mehrebenen.js) */
 if (ST.vor) { if (ST.vor.unter && typeof cvLeer === 'function' && !cvLeer(ST.vor.unter)) hinten = ST.vor.unter; if (ST.vor.auf && typeof cvLeer === 'function' && !cvLeer(ST.vor.auf)) aufs = ST.vor.auf; tu = !!ST.vor.teilUnten; if (ST.vor.genImg) gen0 = genLage(ST.vor.genImg, ST.vor.off); }
 else { const v = (p.versions || []).find(x => x.id === ST.showV) || (p.versions || []).slice(-1)[0]; if (v && v.auf) aufs = await loadImg(await STORE.loadImg(v.auf)).catch(() => null); if (v && (v.teil || v.unter)) {
  if (v.teil) { const T = await loadImg(await STORE.loadImg(v.teil)).catch(() => null); if (T) src = T; }
  if (v.unter) hinten = await loadImg(await STORE.loadImg(v.unter)).catch(() => null); tu = !!v.tu; }
  if (v && v.ki) gen0 = genLage(await loadImg(await STORE.loadImg(v.ki)).catch(() => null), v.off); }
 p.paar = p.paar || p.id; await saveCur(true);
 const zu = p.g === 'frau' ? 'mann' : 'frau', q = {...JSON.parse(JSON.stringify(p)), id: uid('p'), g: zu, versions: [], shop: null, status: 'entwurf', ts: Date.now(), name: p.name, paar: p.paar};
 await figur(zu); const key = XFER_Y[p.k] || 'schulter', dy = Math.round((BODY[zu][key] || 0) - (BODY[p.g][key] || 0)), dx = Math.round(BODY[zu].cx - BODY[p.g].cx);
 const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; c.getContext('2d').drawImage(src, dx, dy);
 /* Das Teil auf der alten Figur wird Referenzbild (für „Von der KI neu zeichnen lassen“) */
 { const z0 = zoneFor(p.g, p.k, p.sub), b = z0.box || {x0: 0, y0: 0, x1: FIG.W, y1: FIG.H}, sz = Math.max(b.x1 - b.x0, b.y1 - b.y0) + 40, rc = document.createElement('canvas'); rc.width = rc.height = 512;
  const rx = rc.getContext('2d'); rx.fillStyle = '#ebebeb'; rx.fillRect(0, 0, 512, 512); const sx = (b.x0 + b.x1 - sz) / 2, sy = (b.y0 + b.y1 - sz) / 2;
  rx.drawImage(ST.fig[p.g], sx, sy, sz, sz, 0, 0, 512, 512); rx.drawImage(src, sx, sy, sz, sz, 0, 0, 512, 512);
  const rd = rc.toDataURL('image/jpeg', 0.9), rid = await STORE.saveImg(rd); ST.refImgs[rid] = rd; q.refs = [rid]; }
 ST.g = zu; ST.cur = q; ST.showV = null; ST.view = null; ST.roh = null; ST.zone = false; if (typeof vlCheck === 'function') vlCheck();
 { const z = zoneFor(zu, p.k, p.sub); if (z.schutz) { const x = c.getContext('2d'), im = x.getImageData(0, 0, FIG.W, FIG.H); for (let i = 0; i < z.schutz.length; i++) if (z.schutz[i]) im.data[i * 4 + 3] = 0; x.putImageData(im, 0, 0); } }   /* Gesicht/Hände frei */
 /* KI-Bild um genauso viel verschoben mitnehmen (KI-Bild-Pinsel geht weiter), z. B. die ganze Frisur aus dem Haar-Ablauf */
 let gen2 = null; if (gen0) { gen2 = document.createElement('canvas'); gen2.width = FIG.W; gen2.height = FIG.H; gen2.getContext('2d').drawImage(gen0, dx, dy); }
 ST.vor = {ebene: c, genImg: gen2, checks: [], seed: 0, prompt: 'übertragen', xfer: 1, teilUnten: tu}; ST.show = c; WZ.tool = 'verschieben'; ST.lay = 'teil';
 if (hinten) unterCv().getContext('2d').drawImage(hinten, dx, dy);   /* Hinterhaare um genauso viel verschoben */
 if (aufs && typeof aufCv === 'function') aufCv().getContext('2d').drawImage(aufs, dx, dy);   /* Aufsatz (z. B. Nieten) genauso mitnehmen */
 if (exs0.length) { ST.vor.ex = exs0.map(e => { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; c.getContext('2d').drawImage(e.src, dx, dy); return {n: e.n, cv: c, t: e.t ? 1 : 0, h: e.h ? 1 : 0}; }); ST.vor.exM = -1; }   /* weitere Ebenen genauso */
 zoneMitwachsen(); ST.vor.checks = pruefe(ST.fig[zu], c, zoneFor(zu, p.k, p.sub), p.k);   /* Passform wächst mit, „Behalten“ bleibt frei */
 await STORE.saveProject(q); ST.projects.push(q); paintKats(); draw(); await paintPanel(); paintTools();
 /* Kein automatisches Neuzeichnen mehr (v1212, Inaya 06.12.2026): übertragen wird immer genau der bearbeitete Stand. Neu zeichnen nur über den Knopf „Von der KI neu zeichnen lassen“ (xferKi). */
 toast(`1:1 auf ${zu === 'mann' ? 'Mann' : 'Frau'} übertragen${hinten ? ', mit Hinterhaaren' : ''}${aufs ? ', mit Aufsatz' : ''}. Mit Verschieben, Größe und Formen zurechtrücken.`);
}
/* Referenzbild fürs Übertragen: nur das Teil auf hellgrauem Grund, auf seinen Umriss zugeschnitten (+30 px) */
function autoRefBild(src) {
 const d = src.getContext ? src.getContext('2d').getImageData(0, 0, FIG.W, FIG.H).data : imageDataOf(src).data; let x0 = FIG.W, y0 = FIG.H, x1 = 0, y1 = 0;
 for (let y = 0; y < FIG.H; y++) for (let x = 0; x < FIG.W; x++) if (d[(y * FIG.W + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
 if (x1 < x0) return eingabeBild(src); x0 = Math.max(0, x0 - 30); y0 = Math.max(0, y0 - 30); x1 = Math.min(FIG.W, x1 + 30); y1 = Math.min(FIG.H, y1 + 30);
 const c = document.createElement('canvas'); c.width = x1 - x0; c.height = y1 - y0; const x = c.getContext('2d'); x.fillStyle = '#ebebeb'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, -x0, -y0); return c.toDataURL('image/jpeg', 0.92);
}
/* wie früher: die KI zeichnet das übertragene Teil auf der neuen Figur sauber nach (gleiches Design, Referenzbild dabei) */
async function xferKi() {
 const V = ST.vor; if (!V) return; const zu = ST.g, basis = document.createElement('canvas'); basis.width = FIG.W; basis.height = FIG.H; const bx = basis.getContext('2d'); bx.drawImage(ST.fig[zu], 0, 0); bx.drawImage(V.ebene, 0, 0);
 await generate({basis, nachzeichnen: true});
 if (!(ST.vor && ST.vor.genImg) && KI.provider !== 'mac' && /Sicherheitsfilter/.test($('toast').textContent)) {
  const mac = LOCAL ? await fetch(MACHELFER + '/status').then(r => r.ok).catch(() => false) : true;
  if (mac) { const vorher = [KI.provider, KI.model]; [KI.provider, KI.model] = ['mac', 'lokal']; toast('Cloudflare hat blockiert, der Mac zeichnet nach (ein paar Minuten) …'); await generate({basis, nachzeichnen: true}); [KI.provider, KI.model] = vorher; }
 }
 if (ST.vor) ST.vor.xfer = 1; paintPanel();
}

/* kleines Vorschaubild einer gespeicherten Version (Ausschnitt um den Bereich) */
const VT = {}, VL = {};
async function versLayer(v) { if (VL[v.id]) return VL[v.id]; const d = await STORE.loadImg(v.img); return VL[v.id] = d ? await loadImg(d) : null; }
async function versThumb(v) {
 if (VT[v.id]) return VT[v.id];
 if (freiOf(v.k || ST.k)) { const f = freiOf(v.k || ST.k), L = await versLayer(v), c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d'); x.fillStyle = '#16151a'; x.fillRect(0, 0, 160, 160);
  const s2 = Math.min(150 / f.w, 150 / f.h), pk = katOf(v.k || ST.k).pet, pi = pk ? await petBild(v.sub || ST.sub) : null;
  if (pi) { const t = document.createElement('canvas'); t.width = FIG.W; t.height = FIG.H; const sub0 = ST.sub; ST.sub = v.sub || ST.sub; petMalen(t.getContext('2d'), ST.sub); ST.sub = sub0; x.drawImage(t, f.x, f.y, f.w, f.h, (160 - f.w * s2) / 2, (160 - f.h * s2) / 2, f.w * s2, f.h * s2); }
  if (L) x.drawImage(L, f.x, f.y, f.w, f.h, (160 - f.w * s2) / 2, (160 - f.h * s2) / 2, f.w * s2, f.h * s2); return VT[v.id] = c.toDataURL('image/jpeg', .8); } if (katOf(v.k || ST.k).raum) { const L = await versLayer(v), c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d'); x.fillStyle = '#2a2531'; x.fillRect(0, 0, 160, 160); if (L) x.drawImage(L, 0, 0, 160, 160); return VT[v.id] = c.toDataURL('image/jpeg', .8); }
 const L = await versLayer(v), fig = await figur(v.g || ST.g), z = zoneFor(v.g || ST.g, v.k || ST.k, v.sub || ST.sub), b = z.box || {x0: 0, y0: 0, x1: FIG.W, y1: FIG.H};
 const s = Math.max(b.x1 - b.x0, b.y1 - b.y0) + 40, c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d');
 x.fillStyle = '#16151a'; x.fillRect(0, 0, 160, 160); const sx = (b.x0 + b.x1 - s) / 2, sy = (b.y0 + b.y1 - s) / 2;
 x.drawImage(fig, sx, sy, s, s, 0, 0, 160, 160); if (L) x.drawImage(L, sx, sy, s, s, 0, 0, 160, 160); return VT[v.id] = c.toDataURL('image/jpeg', .8);
}

/* ---------- KI-Entwurf ---------- */
/* KI-Bild → Teil (gleiche Schritte wie nach dem Entwurf); auch zum Wiederladen früherer KI-Bilder */
function teilAusKi(genImg, fig, opt = {}) {
 if (freiOf(ST.k)) return freiAusKi(genImg);
 const z = zoneFor(ST.g, ST.k, ST.sub);
 if (ST.k === 'haare' && typeof haarSchnitt === 'function' && !(opt.alt && opt.maske)) {   /* Haare: eigener sauberer Ausschnitt (haare.js), symmetrisch und am Kopf angelegt */
  try { const r = haarSchnitt(genImg, ST.g, opt.haarM || {}); const checks = pruefe(fig, r.ebene, z, ST.k); return {H: {ebene: r.ebene, gen: r.seite ? haarKiSpiegel(genImg, r.seite, ST.g) : null}, checks}; } catch (e) { console.warn('haarSchnitt', e); } }
 const H = herausloesen(ST.figData[ST.g], imageDataOf(genImg), z, {haut: ['oberteil', 'kleid', 'jacke', 'unterteil', 'schuhe', 'haare', 'kopf', 'tasche', 'acc'].includes(ST.k), kat: ST.k, g: ST.g});
 const fremd = nurKategorie(H.ebene, ST.figData[ST.g], ST.k, ST.sub, ST.g);   /* Sperre: nur Stücke, die zur Ebene gehören */
 const formen = typeof AUTO_FORMEN === 'undefined' || AUTO_FORMEN;   /* seit 05.12.2026 aus: nur freistellen, nicht formen */
 if (formen) aermelRichten(H.ebene, ST.figData[ST.g], ST.k, ST.g);   /* Ärmel der KI auf den echten Arm, Lücke unter der Achsel frei */
 if (formen && ['oberteil', 'kleid', 'jacke', 'unterteil'].includes(ST.k)) anliegen(H.ebene, ST.figData[ST.g], z);
 aussenSauber(H.ebene, ST.figData[ST.g], ST.k, ST.sub, ST.g);
 if (formen) armUeberstand(H.ebene, ST.figData[ST.g], ST.k, ST.g);   /* Schnittmaske Oberkörper: kein Rumpf-Stoff auf dem Arm */
 if (formen) anschmiegen(H.ebene, ST.figData[ST.g], z, ST.k, ST.g);
 if (formen) altesTopWeg(H.ebene, ST.figData[ST.g], z, ST.k, ST.g);     /* erst nach den Schultern: sonst sperrt die Haut über dem Träger die Schulter-Füllung */
 if (formen && ['oberteil', 'kleid', 'jacke', 'unterteil', 'schuhe'].includes(ST.k)) glaetten(H.ebene, ST.figData[ST.g], z, ST.k, ST.sub, ST.g);
 if (opt.alt && opt.maske) {                                       /* nur die markierte Stelle übernehmen (weicher Rand), alles andere bleibt wie vorher */
  const mc = document.createElement('canvas'); mc.width = FIG.W; mc.height = FIG.H; const mx = mc.getContext('2d'); mx.filter = 'blur(3px)'; mx.drawImage(opt.maske, 0, 0);
  const m = mx.getImageData(0, 0, FIG.W, FIG.H).data, a = opt.alt.getContext('2d').getImageData(0, 0, FIG.W, FIG.H), ad = a.data, nd = H.ebene.getContext('2d').getImageData(0, 0, FIG.W, FIG.H).data;
  for (let i = 0; i < ad.length; i += 4) { const t = m[i + 3] / 255; if (!t) continue; const aa = ad[i + 3] * (1 - t), na = nd[i + 3] * t, A = aa + na;
   if (A > 0) for (let c = 0; c < 3; c++) ad[i + c] = (ad[i + c] * aa + nd[i + c] * na) / A; ad[i + 3] = A; }
  H.ebene.getContext('2d').putImageData(a, 0, 0);
 }
 if (!(opt.alt && opt.maske)) saumCanvas(H.ebene);   /* weißen Schleier am Rand gleich weg (Inaya 30.11.2026) */
 const checks = pruefe(fig, H.ebene, z, ST.k);
 if (fremd) checks.push({ok: true, text: `Nur ${katOf(ST.k).n}: ${fremd} Bildpunkte entfernt, die nicht dazugehören (lose Teile wie Schmuck oder Stoff)`});
 return {H, checks};
}
/* Ohne Formen (seit 05.12.2026) bleibt das Teil, wie die KI es gemalt hat: die Passform wächst mit, statt dass es zugeschnitten wird */
function teilWachsen(fig) { if ((typeof AUTO_FORMEN === 'undefined' || AUTO_FORMEN) || !ST.vor || freiOf(ST.k) || katOf(ST.k).raum) return; zoneMitwachsen(); ST.vor.checks = pruefe(fig, ST.vor.ebene, zoneFor(ST.g, ST.k, ST.sub), ST.k); }
async function generate(opt = {}) {
 const p = ST.cur; if ($('e-name')) { p.name = $('e-name').value; p.prompt = $('e-prompt').value; } if ($('e-vorlage')) p.vorlage = $('e-vorlage').checked;
 if (!p.prompt.trim() && !(p.refs || []).length && !opt.nachzeichnen && !opt.ausbessern && !opt.uebertrag) return toast('Schreib zuerst, was die KI gestalten soll, oder lade ein Foto als Vorlage hoch.');
 await saveCur(true); const vorher = {vor: ST.vor, show: ST.show}; if (typeof verlaufWechsel === 'function' && !opt.ausbessern) verlaufWechsel(ST.vor); ST.vor = null; ST.show = null; ST.roh = null; ST.showV = null;
 const setBusy = t => { ST.busy = t; const b = document.querySelector('[data-act=gen]'); if (b) { b.textContent = t; b.disabled = true; } };
 setBusy('KI zeichnet …'); draw();
 try {
  const refs = await Promise.all(p.refs.slice(0, 3).map(refThumb)), fig = opt.basis || await figur(ST.g);
  if (freiOf(ST.k)) {                                                 /* Avatar-/Begleiter-Design: ganzes Bild, freigestellt, alle Werkzeuge */
   const r = await freiRun(p, refs, setBusy), genImg = await freiGen(await loadImg(r.img)), {H, checks, off} = freiAusKi(genImg);
   ST.vor = {ebene: H.ebene, genImg, checks, seed: r.seed, prompt: r.prompt, off}; ST.show = H.ebene; ST.busy = null; kiMerken(p, ST.vor, genImg.src); sicherungBald(); draw(); return paintPanel();
  }
  /* Objekt-Ablauf (objfit.js): die KI malt nur das Teil allein, das Studio legt es an die Figur an. Seit 23.12.2026 je Entwurf wählbar (Schalter „Nur das Teil / Auf dem Avatar“, objWeg) */
  if (objWeg(p) === 'obj' && !opt.ausbessern && !opt.nachzeichnen && !opt.uebertrag && typeof objOk === 'function' && objOk(ST.k, ST.sub)) {
   const r = await objRun(p, refs, setBusy); setBusy('Teil wird freigestellt und gesetzt …');
   await objUebernehmen(r.img, {seed: r.seed, prompt: r.prompt}); toast('Fertig: Teil gezeichnet, freigestellt und in Größe und Position gesetzt. Anpassen machst du.');
   ST.busy = null; draw(); return paintPanel();
  }
  /* Haare als Objekt mit Rückansicht (haarobj.js, seit 05.12.2026): nur die Frisur zeichnen, dann von hinten, an den Kopf setzen, Sandwich */
  if (ST.k === 'haare' && typeof HAAR_OBJ !== 'undefined' && HAAR_OBJ && !opt.ausbessern && !opt.nachzeichnen && !opt.uebertrag && !opt.alt) {
   const r = await haarObjRun(p, refs, setBusy); setBusy('Haare werden gesetzt …');
   const a = await haarObjUebernehmen(r.img, {seed: r.seed, prompt: r.prompt, back: r.back}); toast('Fertig: ' + a.info + '. Hinterhaare liegen hinter dem Avatar.');
   ST.busy = null; draw(); return paintPanel();
  }
  if (katOf(ST.k).raum) {
   const r = await moebelRun(p, refs, setBusy), genImg = await loadImg(r.img), c = moebelFreistellen(genImg);
   ST.vor = {ebene: c, genImg, checks: pruefeMoebel(c), seed: r.seed, prompt: r.prompt, raum: 1}; ST.show = c; ST.busy = null; draw(); return paintPanel();
  }
  const skv = KI.provider !== 'mac' && typeof skVorlage === 'function' ? skVorlage() : null;   /* Skizze als Formvorlage */
  const r = await kiRun({...(opt.ausbessern ? {...p, ausbessern: true} : opt.uebertrag ? {...p, uebertrag: true} : opt.nachzeichnen ? {...p, nachzeichnen: true} : p), skizze: !!skv}, fig, opt.refs || (skv ? [...refs.slice(0, 2), skv] : refs), setBusy);
  /* Automatischer Ablauf (seit 05.12.2026, auto.js): zweiter KI-Durchgang markiert das Teil, dann sauber freistellen, ausrichten und anlegen.
     Klappt das nicht, gilt der alte Weg darunter. */
  if (!opt.ausbessern && !opt.alt && KI.provider !== 'mac' && typeof autoOk === 'function' && autoOk(ST.k)) {
   try {
    const A = await loadImg(r.img), D = await loadImg(await kiMark(r.img, p, setBusy)); setBusy('Teil wird freigestellt und gesetzt …');
    const au = await autoSchnitt(A, D, ST.g, ST.k, ST.sub);
    ST.vor = {ebene: au.ebene, genImg: au.gen, checks: [], seed: r.seed, prompt: r.prompt, kiId: null, ausr: au.info, auto: 1, ...(au.unter ? {unter: au.unter} : {})}; ST.show = au.ebene; ST.zone = false;
    if (au.unter && typeof LAYV === 'object') LAYV.unter = true;   /* Haare: Hinterhaare gleich als eigene Ebene */
    zoneMitwachsen(); ST.vor.checks = pruefe(fig, au.ebene, zoneFor(ST.g, ST.k, ST.sub), ST.k);
    paintKats(); kiMerken(p, ST.vor, r.img); sicherungBald(); toast(typeof AUTO_FORMEN !== 'undefined' && AUTO_FORMEN ? 'Fertig: Teil freigestellt und an deinen Avatar angelegt.' : 'Fertig: Teil freigestellt und in Größe und Position gesetzt. Anpassen machst du.');
    ST.busy = null; draw(); return paintPanel();
   } catch (e) { console.warn('auto', e); toast('Automatik hat nicht geklappt (' + (e.message || e) + '), alter Weg …'); }
  }
  setBusy('Teil wird angepasst …');
  let genImg = await loadImg(r.img), ausr = null;
  if (!opt.alt && typeof kiAusgerichtet === 'function') { setBusy('KI-Bild wird an deinen Avatar angepasst …'); const a = await kiAusgerichtet(genImg, ST.g, ST.k, ST.sub); genImg = a.img; ausr = a.info; }   /* Kopf/Körper der KI genau auf die Grundfigur (seit 01.12.2026) */
  if (ST.k === 'haare' && !opt.alt && typeof hgMaske === 'function') { setBusy('Haarkanten werden freigestellt …'); opt = {...opt, haarM: await hgMaske(genImg).catch(e => { console.warn('hgMaske', e); return null; })}; }   /* BiRefNet-Maske für die Außenkanten */
  const {H, checks} = teilAusKi(genImg, fig, opt); if (H.gen) genImg = H.gen;   /* Haare: KI-Bild wie die Haare gespiegelt */
  ST.vor = {ebene: H.ebene, genImg, checks, seed: r.seed, prompt: r.prompt, kiId: ausr || H.gen ? null : (r.ki || null), ausr, kiSym: H.gen ? 1 : 0}; ST.show = H.ebene; ST.zone = false; teilWachsen(fig); paintKats(); kiMerken(p, ST.vor, r.img); sicherungBald(); if (ausr) toast(ausr);   /* Teil ansehen und bearbeiten statt Passform */ if (opt.alt && typeof markWeg === 'function') markWeg();
 } catch (e) { toast('KI-Entwurf hat nicht geklappt: ' + (e.message || e)); if (opt.nachzeichnen || opt.ausbessern || opt.uebertrag) { ST.vor = vorher.vor; ST.show = vorher.show; } }
 ST.busy = null; draw(); paintPanel();
}
/* gespeicherte Version wieder in die Werkzeuge laden (als neue Version speicherbar); der Verlauf (Zurück) bleibt */
async function versionBearbeiten() {
 const v0 = ST.cur && ST.cur.versions.find(x => x.id === ST.showV); if (!v0) return;
 if (typeof verlaufWechsel === 'function') { verlaufWechsel(ST.vor); const o = WZ.undo[WZ.undo.length - 1]; if (o && o.sv && !ST.vor && v0 === ST.cur.versions.slice(-1)[0]) { WZ.undo.pop(); vlWeg(o); vlSichern(); } }   /* gerade gespeicherter Stand = diese Version: kein leerer Schritt */
  const v = ST.cur.versions.find(x => x.id === ST.showV), L = await versLayer(v), c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; c.getContext('2d').drawImage(L, 0, 0);
  const ki = v.ki ? await STORE.loadImg(v.ki) : null, genImg = ki ? (freiOf(ST.k) ? await freiGen(await loadImg(ki)) : await loadImg(ki)) : null;
  if (v.teil) { const T = await loadImg(await STORE.loadImg(v.teil)).catch(() => null); if (T) { c.getContext('2d').clearRect(0, 0, FIG.W, FIG.H); c.getContext('2d').drawImage(T, 0, 0); } }   /* Ebenen getrennt (ebenen.js) */
  ST.vor = {ebene: c, genImg, off: v.off || null, checks: pruefe(ST.fig[ST.g], c, zoneFor(ST.g, ST.k, ST.sub), ST.k), seed: v.seed, prompt: '', teilUnten: !!v.tu, ...(v.obj ? {objId: v.obj, objFit: 1} : {})}; ST.show = c; ST.zone = false;
  if (v.unter) { const U = await loadImg(await STORE.loadImg(v.unter)).catch(() => null); if (U) unterCv().getContext('2d').drawImage(U, 0, 0); }
  if (v.auf && typeof aufCv === 'function') { const A = await loadImg(await STORE.loadImg(v.auf)).catch(() => null); if (A) aufCv().getContext('2d').drawImage(A, 0, 0); }   /* Aufsatz */
  if (v.ex && typeof exLaden === 'function') await exLaden(v.ex);   /* weitere Ebenen (mehrebenen.js) */
  if (v.cut) { const C = await loadImg(await STORE.loadImg(v.cut)).catch(() => null); if (C) { const cc = document.createElement('canvas'); cc.width = FIG.W; cc.height = FIG.H; cc.getContext('2d').drawImage(C, 0, 0); ST.vor.cutSrc = cc; } }   /* „Zurückholen“ geht weiter */
  paintKats(); draw(); return paintPanel();
}
/* Entwurf aus dem Claude-Ordner, den Inaya bearbeitet und speichert, wandert in ihren Ordner (Inaya 01.12.2026: „damit ich weiß, das habe ich schon gemacht“) */
function meinOrdner(p, auchHelfer) { if (istHelfer() || !p || !(p.von === 'claude' || (auchHelfer && (p.von === 'helfer' || p.von === 'claudeki')))) return false; delete p.von; p.inaya = true; p.shopTs = Date.now(); return true; }   /* Helfer-Entwürfe nur beim Veröffentlichen und bei eigener Variante (Inaya 02.12.2026) */
async function keepVersion(still, mo) {
 if (typeof layNormal === 'function') layNormal();   /* gespeichert wird in der echten Reihenfolge */
 const p = ST.cur, V = ST.vor; if (!V) return; mo = meinOrdner(p) || mo; toast('Wird gespeichert …');
 const EB = typeof ebenenBild === 'function' && !V.raum && !freiOf(ST.k) ? ebenenBild(V, ST.g) : V.ebene, mehr = EB !== V.ebene;   /* Unterlage/Teil unter dem Avatar: zu einer Ebene zusammengesetzt */
 const id = await STORE.saveImg(EB.toDataURL('image/png')), tid = mehr ? await STORE.saveImg(V.ebene.toDataURL('image/png')) : null, uid2 = mehr && V.unter && !cvLeer(V.unter) ? await STORE.saveImg(V.unter.toDataURL('image/png')) : null, aid = mehr && V.auf && !cvLeer(V.auf) ? await STORE.saveImg(V.auf.toDataURL('image/png')) : null;   /* aid: Aufsatz */
 const exs = typeof exSpeichern === 'function' ? await exSpeichern(V) : null;   /* weitere Ebenen (mehrebenen.js) */
 const cutId = V.cutSrc ? await STORE.saveImg(V.cutSrc.toDataURL('image/png')) : null;   /* Stand vor der Schnittmaske, damit „Zurückholen“ immer geht (Inaya 02.12.2026) */
 let kid = null; if (V.genImg) { const kc = document.createElement('canvas'); kc.width = V.ebene.width; kc.height = V.ebene.height; kc.getContext('2d').drawImage(V.genImg, 0, 0, kc.width, kc.height); kid = await STORE.saveImg(V.upl || V.objFit ? kc.toDataURL('image/png') : kc.toDataURL('image/jpeg', 0.9)); }
 const v = {id: uid('v'), img: id, ki: kid, off: V.off && (V.off[0] || V.off[1] || (V.off[2] && V.off[2] !== 1)) ? V.off.slice() : null, ts: Date.now(), seed: V.seed, g: ST.g, k: ST.k, sub: ST.sub, ok: !V.checks.some(c => c.hart && !c.ok), ...(mehr ? {teil: tid, unter: uid2, tu: V.teilUnten ? 1 : 0, ...(aid ? {auf: aid} : {}), ...(exs ? {ex: exs} : {})} : {}), ...(cutId ? {cut: cutId} : {}), ...(V.objId ? {obj: V.objId} : {})};
 VL[v.id] = await loadImg(EB.toDataURL('image/png'));
 p.versions = [...(p.versions || []), v]; ST.showV = v.id; if (typeof verlaufWechsel === 'function') verlaufWechsel(V, 1); ST.vor = null; ST.roh = null; ST.show = VL[v.id]; await saveCur(true); sicherungWeg(p.id); toast(mo ? 'Gespeichert und in deinen Ordner „Owner“ verschoben' : 'Gespeichert: Teil und KI-Bild sind als Version im Entwurf'); draw(); paintPanel();
}
async function saveCur(quiet) {
 const p = ST.cur; if (!p) return; p.name = ($('e-name') || {}).value ?? p.name; p.prompt = ($('e-prompt') || {}).value ?? p.prompt; if ($('e-vorlage')) p.vorlage = $('e-vorlage').checked; p.ts = Date.now();
 try { await STORE.saveProject(p); const i = ST.projects.findIndex(x => x.id === p.id); if (i >= 0) ST.projects[i] = p; else ST.projects.push(p); if (!quiet) toast('Gespeichert'); }
 catch (e) { toast('Speichern hat nicht geklappt: ' + (e.message || e)); }
}
/* Referenzbild verkleinern (längste Seite 1024 px), damit es in Firestore passt */
async function shrink(file) {
 const url = URL.createObjectURL(file); try { const img = await loadImg(url), s = Math.min(1, 1024 / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/webp', 0.88); } finally { URL.revokeObjectURL(url); }
}

/* ---------- Bedienung ---------- */
document.addEventListener('click', async e => {
 const t = e.target.closest('[data-kiload],[data-k],[data-sub],[data-g],[data-act],[data-open],[data-rmref],[data-ki],[data-objw],[data-vers],#b-zone,#b-fit,#b-fig,#b-figed,#b-bg'); if (!t) return;
 if (ST.figEdit && !t.closest('#b-figed,#b-bg,#panel,#tools')) return toast('Erst die Grundfigur speichern oder abbrechen.');
 if (t.dataset.kiload) { if (ST.vor && !confirm('Das aktuelle, ungespeicherte Teil wird ersetzt. Weiter?')) return; return kiLaden(t.dataset.kiload); }
 if (t.dataset.ki) { [KI.provider, KI.model] = t.dataset.ki.split('|'); return paintPanel(); }
 if (t.dataset.objw && ST.cur) { ST.cur.objw = t.dataset.objw; try { localStorage.setItem('nf-studio-objw', t.dataset.objw); } catch (e) {} saveCur(true); return paintPanel(); }
 if (t.dataset.vers) { const v = ST.cur.versions.find(x => x.id === t.dataset.vers); ST.vor = null; ST.roh = null; ST.showV = v.id; ST.show = await versLayer(v); draw(); return paintPanel(); }
 if (t.id === 'b-zone') { ST.zone = !ST.zone; paintKats(); return draw(); }
 if (t.id === 'b-fig') { ST.figAus = !ST.figAus; paintKats(); return draw(); }
 if (t.id === 'b-bg') { BGW = BGW === 'd' ? 'w' : BGW === 'w' ? 'k' : 'd'; try { localStorage.setItem('nf-studio-bg', BGW); } catch (err) {} if (ST.figEdit) { ST.figEdit.bg = BGW; paintPanel(); } paintKats(); toast(BGW === 'w' ? 'Hintergrund hell' : BGW === 'k' ? 'Hintergrund Karo (durchsichtig)' : 'Hintergrund dunkel'); return draw(); }
 if (t.id === 'b-figed') return ST.figEdit ? figEditEnde(false) : figEditStart();
 if (t.id === 'b-fit') { ST.fit = ST.fit === 'zone' ? 'ganz' : 'zone'; ST.view = null; paintKats(); return draw(); }
 if (t.dataset.k || t.dataset.sub || t.dataset.g) {
  if (ST.cur) await saveCur(true);
  if (t.dataset.k) { ST.k = t.dataset.k; ST.sub = null; } if (t.dataset.sub) ST.sub = t.dataset.sub; if (t.dataset.g) ST.g = t.dataset.g;
  ST.cur = null; ST.vor = ST.show = ST.roh = ST.showV = null; ST.view = null; paintKats(); draw(); return paintPanel();
 }
 if (t.dataset.open) return oeffnen(t.dataset.open);
 if (t.dataset.rmref) { const id = t.dataset.rmref; ST.cur.refs = ST.cur.refs.filter(r => r !== id); await saveCur(true); STORE.deleteImg(id).catch(() => {}); return paintPanel(); }
 const a = t.dataset.act;
 if (a === 'gen' || a === 'again') return generate();
 if (a === 'keep') return keepVersion();
 if (a === 'sicherung') { ST.sicherung = 0; return sicherungLaden(); }
 if (a === 'publish') return publishCur();
 if (a === 'unpublish') return unpublishCur();
 if (a === 'xfer') return xferCur();
 if (a === 'xferki') return xferKi();
 if (a === 'editv') { if (!ST.showV && ST.cur && (ST.cur.versions || []).length) ST.showV = ST.cur.versions.slice(-1)[0].id; return versionBearbeiten(); }
 if (a === 'publish' && istHelfer()) return toast('Veröffentlichen macht Inaya.');
 if (a === 'drop') { if (typeof verlaufWechsel === 'function') verlaufWechsel(ST.vor); ST.vor = null; ST.show = null; ST.roh = null; draw(); return paintPanel(); }
 if (a === 'roh') { ST.roh = ST.roh ? null : ST.vor.genImg; draw(); return paintPanel(); }
 if (a === 'new') { ST.cur = newProject(); if (typeof markWeg === 'function') markWeg(); await zmLoad(ST.cur); draw(); return paintPanel(); }
 if (a === 'png') return hgPng();
 if (a === 'upl') { ST.cur.name = $('e-name').value; ST.cur.prompt = $('e-prompt').value; return $('f-upl').click(); }
 if (a === 'variante') return varianteSpeichern();
 if (a === 'save') { const mo = meinOrdner(ST.cur); if (ST.vor && !ST.vor.raum) return keepVersion(true, mo); await saveCur(true); toast(mo ? 'Gespeichert und in deinen Ordner „Owner“ verschoben' : 'Gespeichert'); return paintPanel(); }   /* Speichern sichert auch das aktuelle Teil mit KI-Bild */
 if (a === 'close') { await saveCur(true); ST.cur = null; await zmLoad(null); if (typeof markWeg === 'function') markWeg(); ST.vor = ST.show = ST.roh = ST.showV = null; draw(); return paintPanel(); }
 if (a === 'del') { if (!confirm('Diesen Entwurf in den Papierkorb legen? Dort bleibt er 30 Tage und lässt sich wiederherstellen.' + (ST.cur.shop && ST.cur.shop.status === 'freigegeben' ? ' Im Shop wird er sofort herausgenommen.' : ''))) return; await inPapierkorb(ST.cur); return; }
 if (a === 'addref') { ST.cur.name = $('e-name').value; ST.cur.prompt = $('e-prompt').value; return $('f-ref').click(); }
});
$('f-ref').addEventListener('change', async e => {
 const files = [...e.target.files].slice(0, 3 - ST.cur.refs.length); e.target.value = '';
 for (const f of files) { try { const d = await shrink(f), id = await STORE.saveImg(d); ST.refImgs[id] = d; ST.cur.refs.push(id); } catch (err) { toast('Bild ließ sich nicht laden'); } }
 await saveCur(true); paintPanel();
});

/* ---------- KI-Bilder eines Entwurfs merken und wiederladen ----------
   Online liegt jedes KI-Bild schon als Ergebnis des Auftrags in studio/data/i; lokal wird es dafür gespeichert. Der Entwurf merkt
   die letzten 30 (p.kis), ältere Entwürfe finden ihre KI-Bilder über die Aufträge (Feld p). */
async function kiMerken(p, V, dataUrl) {
 try { const id = V.kiId || await STORE.saveImg(String(dataUrl || '').startsWith('data:') ? dataUrl : (() => { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; c.getContext('2d').drawImage(V.genImg, 0, 0, FIG.W, FIG.H); return c.toDataURL('image/jpeg', .9); })());
  if (!V.ausr && !V.kiSym) V.kiId = id; p.kis = [{id, ts: Date.now()}, ...(p.kis || []).filter(k => k.id !== id)].slice(0, 30); await saveCur(true); } catch (e) { /* nicht schlimm */ }
}
async function kiBilder(p) {
 const l = [...(p.kis || [])]; try { for (const j of await STORE.jobsVon(p.id)) if (j.result && !l.some(k => k.id === j.result)) l.push({id: j.result, ts: j.ts}); } catch (e) { /* lokal oder offline */ }
 return l.sort((a, b) => b.ts - a.ts).slice(0, 30);
}
const KIT = {};
async function kiThumb(id) { if (KIT[id]) return KIT[id]; const d = await STORE.loadImg(id); if (!d) return ''; const im = await loadImg(d), c = document.createElement('canvas'); c.width = 120; c.height = 250; const kx = c.getContext('2d'), ks = Math.min(120 / im.width, 250 / im.height); kx.fillStyle = '#16151a'; kx.fillRect(0, 0, 120, 250); kx.drawImage(im, (120 - im.width * ks) / 2, (250 - im.height * ks) / 2, im.width * ks, im.height * ks); return KIT[id] = c.toDataURL('image/jpeg', .8); }
async function kiLaden(id) {
 const d = await STORE.loadImg(id); if (!d) return toast('Dieses KI-Bild ist nicht mehr da.');
 let genImg = await loadImg(d), ausr = null;
 if (ST.k === 'haare' && typeof haarObjUebernehmen === 'function' && objIstBild(genImg)) { if (typeof verlaufWechsel === 'function') verlaufWechsel(ST.vor); await figur(ST.g); const a = await haarObjUebernehmen(d, {oid: id}); draw(); paintPanel(); return toast('KI-Bild geladen: ' + a.info); }
 if (typeof objOk === 'function' && objOk(ST.k, ST.sub) && objIstBild(genImg)) { if (typeof verlaufWechsel === 'function') verlaufWechsel(ST.vor); await figur(ST.g); await objUebernehmen(d, {oid: id}); draw(); paintPanel(); return toast('KI-Bild geladen und an deinen Avatar angelegt.'); } if (freiOf(ST.k)) genImg = await freiGen(genImg); const fig = await figur(ST.g);
 if (!freiOf(ST.k) && typeof kiAusgerichtet === 'function') { const a = await kiAusgerichtet(genImg, ST.g, ST.k, ST.sub); genImg = a.img; ausr = a.info; }   /* auch ältere KI-Bilder sitzen danach genau */
 const haarM = ST.k === 'haare' && typeof hgMaske === 'function' ? (toast('Haarkanten werden freigestellt …'), await hgMaske(genImg).catch(() => null)) : null, {H, checks, off} = teilAusKi(genImg, fig, haarM ? {haarM} : {}); if (H.gen) genImg = H.gen;
 if (typeof verlaufWechsel === 'function') verlaufWechsel(ST.vor); ST.vor = {ebene: H.ebene, genImg, checks, seed: 0, prompt: '', kiId: ausr || H.gen ? null : id, off: off || null, ausr, kiSym: H.gen ? 1 : 0}; ST.show = H.ebene; ST.showV = null; ST.roh = null; ST.zone = false; teilWachsen(fig); paintKats(); draw(); paintPanel(); sicherungBald();
 toast(freiOf(ST.k) ? 'KI-Bild geladen und freigestellt.' : ausr ? 'KI-Bild geladen. ' + ausr : 'KI-Bild geladen. Mit „Objekt ausschneiden“ ganz freistellen, dann formen und speichern.');
}
/* ---------- Automatische Sicherung der ungespeicherten Arbeit (auf diesem Gerät, IndexedDB) ---------- */
let SICH_T = null;
function sicherungBald() { clearTimeout(SICH_T); SICH_T = setTimeout(sicherungSchreiben, 1500); }
async function sicherungSchreiben() {
 const p = ST.cur, V = ST.vor; if (!p || !V || V.raum) return;
 try { const g = V.kiId || !V.genImg ? null : (() => {   /* ohne KI-Bild (z. B. eingefügtes Objekt) scheiterte die Sicherung vorher still */ const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; c.getContext('2d').drawImage(V.genImg, 0, 0, FIG.W, FIG.H); return V.objFit ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', .9); })();
  const TE = typeof teilEb === 'function' ? teilEb(V) : V.ebene, UN = typeof unterEb === 'function' ? unterEb(V) : V.unter, AU = typeof exAuf === 'function' ? exAuf(V) : typeof aufEb === 'function' ? aufEb(V) : null, EXS = typeof exListe === 'function' ? exListe(V).filter(e => !cvLeer(e.cv)).map(e => ({n: e.n, t: e.t ? 1 : 0, h: e.h ? 1 : 0, img: e.cv.toDataURL('image/png')})) : [];
  await kvPut('arbeit:' + p.id, {ts: Date.now(), ex: EXS.length ? EXS : null, auf: AU && !cvLeer(AU) ? AU.toDataURL('image/png') : null, layer: TE.toDataURL('image/png'), kiId: V.kiId || null, ki: g, off: V.off || null, unter: UN && typeof cvLeer === 'function' && !cvLeer(UN) ? UN.toDataURL('image/png') : null, tu: V.teilUnten ? 1 : 0, cut: V.cutSrc ? V.cutSrc.toDataURL('image/png') : null, objId: V.objId || null}); } catch (e) { /* Speicher voll o. ä. */ }
}
function sicherungWeg(pid) { kvPut('arbeit:' + pid, undefined).catch(() => {}); }
async function sicherungLaden(still) {
 const p = ST.cur; if (!p) return; const s2 = await kvGet('arbeit:' + p.id); if (!s2) return toast('Keine Sicherung gefunden.');
 const ki = s2.kiId ? await STORE.loadImg(s2.kiId) : s2.ki, genImg = ki ? (freiOf(ST.k) ? await freiGen(await loadImg(ki)) : await loadImg(ki)) : null, L = await loadImg(s2.layer), c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; c.getContext('2d').drawImage(L, 0, 0);
 if (typeof verlaufWechsel === 'function') verlaufWechsel(ST.vor); ST.vor = {ebene: c, genImg, off: s2.off || null, checks: pruefe(ST.fig[ST.g], c, zoneFor(ST.g, ST.k, ST.sub), ST.k), seed: 0, prompt: '', kiId: s2.kiId || null, teilUnten: !!s2.tu, ...(s2.objId ? {objId: s2.objId, objFit: 1} : {})}; if (s2.unter) { const U = await loadImg(s2.unter); unterCv().getContext('2d').drawImage(U, 0, 0); } if (s2.auf && typeof aufCv === 'function') { const A = await loadImg(s2.auf).catch(() => null); if (A) aufCv().getContext('2d').drawImage(A, 0, 0); } if (s2.cut) { const C = await loadImg(s2.cut).catch(() => null); if (C) { const cc = document.createElement('canvas'); cc.width = FIG.W; cc.height = FIG.H; cc.getContext('2d').drawImage(C, 0, 0); ST.vor.cutSrc = cc; } } ST.show = c; ST.showV = null; ST.zone = false; paintKats(); draw(); paintPanel();
 if (!still) toast('Ungespeicherte Arbeit wiederhergestellt. Jetzt speichern.');
}

/* ---------- Entwurf öffnen (auch aus dem Ordner, über alle Kategorien) ---------- */
async function oeffnen(id) {
 const p0 = ST.projects.find(x => x.id === id); if (!p0) return; if (ST.cur && ST.cur.id !== id) await saveCur(true);
 if (p0.g !== 'alle') ST.g = p0.g; ST.k = p0.k; ST.sub = p0.sub || null; ST.view = null;
 ST.cur = JSON.parse(JSON.stringify(p0)); ST.vor = ST.roh = null; if (typeof markWeg === 'function') markWeg(); await zmLoad(ST.cur);
 const lv = (ST.cur.versions || []).slice(-1)[0]; ST.showV = lv ? lv.id : null; ST.show = lv ? await versLayer(lv) : null; if (lv) ST.zone = false;
 paintKats(); draw(); await paintPanel();
 const s2 = await kvGet('arbeit:' + id).catch(() => null), lt = lv ? lv.ts : 0; if (s2 && s2.ts > lt) { ST.sicherung = 0; await sicherungLaden(true); toast('Weitergemacht, wo du warst (Stand ' + new Date(s2.ts).toLocaleString('de-DE', {dateStyle: 'short', timeStyle: 'short'}) + ').'); } else ST.sicherung = 0;
}
/* ---------- Papierkorb (Inaya 01.12.2026: „Mülleimer mit zuletzt gelöschten Sachen, erst nach 30 Tagen richtig gelöscht, gelöschte Sachen auch aus dem Shop“) ----------
   Löschen setzt nur p.del (Zeit) und nimmt das Teil sofort aus dem Shop (p.ausShop merkt, dass es dort war). Gelöschte stehen in ST.trash, nicht in ST.projects.
   Nach TRASH_TAGE löscht das Studio beim Öffnen endgültig (Versionen, Ebenen, Referenzbilder, Verlauf). Wiederherstellen legt es zurück in den Ordner (Shop nicht automatisch). */
const TRASH_TAGE = 30, TAG = 864e5;
async function inPapierkorb(p) {
 if (p.shop && p.shop.status === 'freigegeben') { try { await STORE.unpublish(shopId(p)); p.shop = {...p.shop, status: null, sid: null}; p.status = 'entwurf'; p.shopTs = Date.now(); p.ausShop = 1; } catch (e) { toast('Aus dem Shop nehmen hat nicht geklappt: ' + (e.message || e)); } }
 p.del = Date.now(); try { await STORE.saveProject(p); } catch (e) { return toast('Löschen hat nicht geklappt: ' + (e.message || e)); }
 ST.projects = ST.projects.filter(x => x.id !== p.id); ST.trash = [p, ...(ST.trash || []).filter(x => x.id !== p.id)];
 if (ST.cur && ST.cur.id === p.id) { ST.cur = null; ST.vor = ST.show = ST.roh = ST.showV = null; draw(); paintPanel(); }
 toast(p.ausShop ? 'Im Papierkorb und aus dem Shop genommen (30 Tage wiederherstellbar)' : 'Im Papierkorb (30 Tage wiederherstellbar)');
}
async function wiederherstellen(p) { delete p.del; try { await STORE.saveProject(p); } catch (e) { return toast('Wiederherstellen hat nicht geklappt: ' + (e.message || e)); }
 ST.trash = (ST.trash || []).filter(x => x.id !== p.id); ST.projects.push(p); toast(p.ausShop ? 'Wiederhergestellt. Im Shop ist es erst wieder, wenn du es neu veröffentlichst.' : 'Wiederhergestellt'); }
async function endgueltigLoeschen(p) { for (const v of p.versions || []) for (const f of ['img', 'teil', 'unter', 'cut']) if (v[f]) STORE.deleteImg(v[f]).catch(() => {});
 await STORE.deleteProject(p).catch(() => {}); if (typeof verlaufLoeschen === 'function') verlaufLoeschen(p.id); sicherungWeg(p.id); ST.trash = (ST.trash || []).filter(x => x.id !== p.id); }
function papierkorbAufraeumen() { const alt = (ST.trash || []).filter(p => Date.now() - p.del > TRASH_TAGE * TAG); alt.forEach(p => endgueltigLoeschen(p)); }
const restTage = p => Math.max(0, Math.ceil((p.del + TRASH_TAGE * TAG - Date.now()) / TAG));
/* ---------- Ordner: alle gespeicherten Entwürfe, nach Kategorie, mit Vorschau; öffnen oder löschen ---------- */
const ORDNER = [['owner', 'Owner', 'deine Entwürfe'], ['claude', 'Claude', 'von Claude angelegt'], ['claudeki', 'Claude KI', 'Farben mit KI umgefärbt'], ['helfer', 'Helfer', 'von Helfern gespeichert'], ['veroeff', 'Veröffentlichen', 'alles, was im Shop ist'], ['alt', 'Alte Entwürfe', 'alles bis zum 5.12.2026']];
const istFrei = p => !!(p.shop && p.shop.status === 'freigegeben');
/* Veröffentlichtes liegt nur im Ordner „Veröffentlichen“, alles andere im Ordner, von wem es ist (Inaya 03.12.2026) */
/* Alte Entwürfe (Inaya 05.12.2026: „alle Entwürfe, egal ob veröffentlicht oder nicht, in einen externen Ordner, nichts mehr veröffentlicht“): Feld alt:true; wird eines davon neu veröffentlicht, steht es unter „Veröffentlichen“ */
const ordnerVon = p => istFrei(p) ? 'veroeff' : p.alt && !istHelfer() ? 'alt' : p.von === 'claude' ? 'claude' : p.von === 'claudeki' ? 'claudeki' : p.von === 'helfer' ? 'helfer' : 'owner';
/* Ordner „Claude KI“ (Inaya 02.12.2026): je Produkt eine Kachel mit der schwarzen Fassung als Vorschau, antippen zeigt alle Farben.
   Jede Farbe ist ein eigener Entwurf mit von:'claudeki', kfam = Produkt (Name|Figur), kfarbe/kname = Farbe, kord = Reihenfolge */
const KI_FARBE = ['schwarz', 'weiss', 'grau', 'pink', 'rot', 'orange', 'gelb', 'gruen', 'blau', 'lila', 'braun', 'beige', 'platinblond', 'dunkelblond', 'ginger'];
const kiOrd = p => { const i = KI_FARBE.indexOf(p.kfarbe); return i < 0 ? 99 : i; };
/* Gruppen nach Kategorie und Unterkategorie (Inaya: alle Röcke zusammen, alle Hosen zusammen …), darin nach Name und Figur */
function kGruppen(list, get = p => p) {
 const out = [], nm = x => (get(x).kprod || get(x).name || '').toLocaleLowerCase('de');
 for (const k of KATS) { const l = list.filter(x => get(x).k === k.k); if (!l.length) continue;
  const subs = k.subs || [], si = s0 => { const i = subs.findIndex(([a]) => a === s0); return i < 0 ? 99 : i; }, by = new Map();
  for (const x of l) { const s0 = get(x).sub || ''; if (!by.has(s0)) by.set(s0, []); by.get(s0).push(x); }
  [...by.entries()].sort((a, b) => si(a[0]) - si(b[0])).forEach(([s0, xs]) => { const sn = (subs.find(([a]) => a === s0) || [])[1];
   xs.sort((a, b) => nm(a).localeCompare(nm(b), 'de') || (get(a).g || '').localeCompare(get(b).g || '')); out.push([sn ? `${k.n} · ${sn}` : k.n, xs]); }); }
 return out; }
function kiProdukte(list) { const m = new Map(); for (const p of list) { const f = p.kfam || p.id; if (!m.has(f)) m.set(f, []); m.get(f).push(p); } for (const l of m.values()) l.sort((a, b) => kiOrd(a) - kiOrd(b)); return [...m.entries()]; }
const ordnerListe = () => istHelfer() ? ORDNER.filter(o => o[0] === 'helfer') : ORDNER;   /* Helfer sehen nur ihren Ordner (und den Papierkorb) */
async function ordnerAuf() {
 const el = $('ordner'); el.hidden = false; document.body.style.overflow = 'hidden';
 /* Unterordner (Inaya 30.11.2026): „Owner“ = ihre Entwürfe, „Claude“ = Entwürfe, die Claude angelegt hat (Feld von:'claude'); beide bearbeitbar, aber getrennt */
 const alle = ST.projects.slice().sort((a, b) => b.ts - a.ts), zu = '<button class="pill ico" data-ozu="1" aria-label="Schließen" title="Schließen"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
 if (!ST.oDir) {
  const n = d => d === 'veroeff' ? alle.filter(istFrei).length : alle.filter(p => ordnerVon(p) === d).length;
  el.innerHTML = `<div class="ohead"><h2>Ordner</h2><span class="note">${alle.length} Entwürfe</span>${zu}</div><div class="odirs">${ordnerListe().map(([d, name, info]) => `<button class="odir" data-odir="${d}">
   <svg viewBox="0 0 48 40" width="64" height="54" aria-hidden="true"><path d="M3 8a4 4 0 0 1 4-4h11l5 5h18a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" fill="currentColor" opacity=".16" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>
   <b>${name}</b><small>${n(d)} ${d === 'veroeff' ? 'im Shop' : n(d) === 1 ? 'Entwurf' : 'Entwürfe'} · ${info}</small></button>`).join('')}<button class="odir otrash" data-odir="papierkorb">
   <svg viewBox="0 0 48 40" width="64" height="54" aria-hidden="true"><path d="M14 10h20M20 10V7h8v3M16 10l2 24h12l2-24" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><path d="M21 16v13M27 16v13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
   <b>Zuletzt gelöscht</b><small>${(ST.trash || []).length} · nach ${TRASH_TAGE} Tagen endgültig weg</small></button></div>`;
  return;
 }
 if (ST.oDir === 'papierkorb') {
  const T = (ST.trash || []).slice().sort((a, b) => b.del - a.del);
  el.innerHTML = `<div class="ohead"><button class="pill ico" data-odir="" aria-label="Zurück zu den Ordnern" title="Zurück"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button><h2>Zuletzt gelöscht</h2><span class="note">${T.length} · nach ${TRASH_TAGE} Tagen endgültig gelöscht</span>${zu}</div>
   ${T.length ? `<div class="ogrid">${T.map(p => { const k = katOf(p.k) || {}, v = (p.versions || []).length, r = restTage(p);
    return `<div class="ocard otr"><div class="othumb"><span class="oph" data-oth="${p.id}"></span></div><b>${esc(p.name || 'Ohne Namen')}</b>
     <small>${esc(k.n || '')}${p.g === 'alle' ? '' : p.g === 'frau' ? ' · Frau' : ' · Mann'} · ${v} ${v === 1 ? 'Version' : 'Versionen'}</small>
     <small class="otage">Noch ${r} ${r === 1 ? 'Tag' : 'Tage'}${p.ausShop ? ' · war im Shop' : ''}</small>
     <div class="row"><button class="btn" data-orest="${p.id}">Wiederherstellen</button><button class="btn red" data-ofin="${p.id}">Endgültig löschen</button></div></div>`; }).join('')}</div>`
    : '<p class="note">Der Papierkorb ist leer. Gelöschte Entwürfe liegen hier 30 Tage, dann werden sie endgültig gelöscht.</p>'}`;
  for (const p of T) { const v = (p.versions || []).slice(-1)[0], ph = el.querySelector(`[data-oth="${p.id}"]`); if (!v || !ph) continue;
   try { const u = await versThumb({...v, g: v.g || (p.g === 'alle' ? ST.g : p.g), k: v.k || p.k, sub: v.sub || p.sub}); if (u && ph.isConnected) ph.style.backgroundImage = `url('${u}')`; } catch (e) { /* Vorschau fehlt */ } }
  return;
 }
 if (ST.oDir === 'veroeff') return veroeffMalen(el, alle, zu);
 const list = alle.filter(p => ordnerVon(p) === ST.oDir), dn = (ORDNER.find(o => o[0] === ST.oDir) || [])[1];
 const leer = ST.oDir === 'claude' ? 'Hier liegen Entwürfe, die Claude angelegt hat.' : ST.oDir === 'claudeki' ? 'Hier erscheinen Produkte, die Claude in allen Farben umgefärbt hat.' : ST.oDir === 'helfer' ? 'Hier liegen Entwürfe von Helfern. Inaya kann sie bearbeiten und veröffentlichen.' : ST.oDir === 'alt' ? 'Hier liegen alle Entwürfe bis zum 5.12.2026.' : 'Noch nichts gespeichert. Mit „Speichern“ landen Entwürfe hier.';
 const karte = p => { const v = (p.versions || []).length, c = oCol(p);
  return `<div class="ocard" data-oid="${p.id}"><button class="othumb" data-oopen="${p.id}" aria-label="Öffnen"><span class="oph" data-oth="${p.id}"></span></button>
   <b>${esc(p.name || 'Ohne Namen')}</b>${p.hn && ST.oDir === 'helfer' ? `<small class="ohelf">von @${esc(p.hn)}</small>` : ''}<small>${c ? `<i class="ocol" style="background:${oColCss(c)}"></i>` : ''}${fig2(p.g) ? fig2(p.g) + ' · ' : ''}${v} ${v === 1 ? 'Version' : 'Versionen'}</small>
   <div class="row"><button class="btn" data-oopen="${p.id}">Öffnen</button><button class="btn red" data-odel="${p.id}">Löschen</button></div></div>`; };
 return oStufen(el, list, dn, zu, karte, leer);
}
/* Ordner schlauer (Inaya 03.12.2026: „im Ordner erst Unterordner je Kategorie wie im Shop, darin die Teile; mehrfarbige Sachen nochmal antippen, dann alle Farben; in jedem Ordner“):
   Stufe 1 = Kategorien (Reiter wie im Shop, STABS, mit Symbol und Anzahl), Stufe 2 = Teile der Kategorie; ein Teil in mehreren Farben (gleicher Name ohne Farbwort,
   oStamm) ist eine Kachel, Stufe 3 = alle Farben davon (Frau und Mann). Zustand ST.oKat (Index in STABS, -1 = Sonstiges) und ST.oFam (Familie). */
const O_COL = ['schwarz', 'silber', 'gold', 'grau', 'weiss', 'braun', 'beige', 'pink', 'rot', 'orange', 'gelb', 'gruen', 'blau', 'lila', 'platinblond', 'dunkelblond', 'ginger'];
const O_CSS = {schwarz: '#151416', silber: 'linear-gradient(135deg,#fbfbfd,#9a9ca3)', gold: 'linear-gradient(135deg,#ffe9a3,#c8962e)', grau: '#8b8b91', weiss: '#f3f3f1', braun: '#6e4122', beige: '#e2cda4', pink: '#f2479f', rot: '#d4222a', orange: '#f57c1f', gelb: '#f3d02a', gruen: '#33a451', blau: '#3471dc', lila: '#8b45d2', platinblond: '#ece7da', dunkelblond: '#b38f5c', ginger: '#c4622d'};
const oCol = p => p.cf || p.kfarbe || (typeof frKey === 'function' ? frKey(p.name) : '') || '';
const oColCss = c => O_CSS[c] || (/^x[0-9a-f]{6}$/.test(c) ? '#' + c.slice(1) : O_CSS[O_COL.find(k => c.startsWith(k))] || '#777');
const oColRang = c => { const i = O_COL.indexOf(c); return i < 0 ? (c ? 50 : 99) : i; };
const oStamm = p => p.kprod || (typeof frStamm === 'function' ? frStamm(p.name) : p.name) || 'Ohne Namen';
const oTab = p => STABS.findIndex(t => t.k === p.k && (!t.sub || subGleich(t.sub, p.sub)));
const oFamK = p => oStamm(p).toLocaleLowerCase('de');
function oFamilien(l) { const m = new Map(); for (const p of l) { const k = oFamK(p); if (!m.has(k)) m.set(k, []); m.get(k).push(p); }
 for (const ps of m.values()) ps.sort((a, b) => oColRang(oCol(a)) - oColRang(oCol(b)) || (a.g || '').localeCompare(b.g || '') || (b.ts || 0) - (a.ts || 0));
 return [...m.entries()].sort((a, b) => oStamm(a[1][0]).localeCompare(oStamm(b[1][0]), 'de')); }
const oBasis = ps => ps.find(p => p.cfam === p.id) || ps.find(p => !oCol(p)) || ps.find(p => oCol(p) === 'schwarz') || ps[0];
const oVers = p => (p.shop && p.shop.status === 'freigegeben' && (p.versions || []).find(x => x.id === p.shop.version)) || (p.versions || []).slice(-1)[0];
async function oStufen(el, list, titel, zu, karte, leer) {
 const zur = (attr, t) => `<button class="pill ico" ${attr} aria-label="${t}" title="Zurück">${ZURUECK}</button>`, n = l => `${l.length} ${l.length === 1 ? 'Teil' : 'Teile'}`;
 if (ST.oKat == null || ST.oKat === '') {   /* Stufe 1: Kategorien */
  const T = STABS.map((t, i) => [t, i, list.filter(p => oTab(p) === i)]).filter(([, , l]) => l.length), rest = list.filter(p => oTab(p) < 0);
  el.innerHTML = `<div class="ohead">${zur('data-odir=""', 'Zurück zu den Ordnern')}<h2>${esc(titel)}</h2><span class="note">${n(list)}</span>${zu}</div>
   ${list.length ? `<div class="okats">${T.map(([t, i, l]) => `<button class="okat" data-okat="${i}"><svg viewBox="0 0 24 24" aria-hidden="true">${SYM[t.i] || ''}</svg><b>${esc(t.l)}</b><small>${n(l)}</small></button>`).join('')}
    ${rest.length ? `<button class="okat" data-okat="-1"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7"/></svg><b>Sonstiges</b><small>${n(rest)}</small></button>` : ''}</div>` : `<p class="note">${leer}</p>`}`;
  return; }
 const ki = +ST.oKat, tab = STABS[ki], inKat = list.filter(p => ki < 0 ? oTab(p) < 0 : oTab(p) === ki), F = oFamilien(inKat), kn = tab ? tab.l : 'Sonstiges';
 if (ST.oFam) {   /* Stufe 3: alle Farben eines Teils */
  const ps = (F.find(([k]) => k === ST.oFam) || [null, []])[1]; if (!ps.length) { ST.oFam = null; return oStufen(el, list, titel, zu, karte, leer); }
  const farben = new Set(ps.map(oCol)).size;
  el.innerHTML = `<div class="ohead">${zur('data-ofam=""', 'Zurück zu ' + esc(kn))}<h2>${esc(oStamm(ps[0]))}</h2><span class="note">${esc(titel)} · ${esc(kn)} · ${farben} ${farben === 1 ? 'Farbe' : 'Farben'} · ${n(ps)}</span>${zu}</div>
   <div class="ogrid">${ps.map(karte).join('')}</div>`;
  for (const p of ps) await kiThumb(el, p, oVers(p));
  return; }
 /* Stufe 2: Teile der Kategorie, mehrfarbige als eigene Kachel */
 const einzeln = [], fams = []; for (const [k, ps] of F) (new Set(ps.map(oCol)).size > 1 ? fams : einzeln).push([k, ps]);
 el.innerHTML = `<div class="ohead">${zur('data-okat=""', 'Zurück zu ' + esc(titel))}<h2>${esc(kn)}</h2><span class="note">${esc(titel)} · ${n(inKat)}</span>${zu}</div>
  ${inKat.length ? `<div class="ogrid">${fams.map(([k, ps]) => { const b = oBasis(ps), cols = [...new Set(ps.map(oCol))].sort((x, y) => oColRang(x) - oColRang(y)), gs = [...new Set(ps.map(p => fig2(p.g)).filter(Boolean))].join(' & ');
   return `<div class="ocard ofamc"><button class="othumb" data-ofam="${esc(k)}" aria-label="Alle Farben ansehen"><span class="oph" data-oth="${b.id}"></span><span class="ofamn">${cols.length}</span></button>
    <b>${esc(oStamm(b))}</b><small class="ocols">${cols.slice(0, 16).map(c => `<i class="ocol" style="background:${oColCss(c)}"></i>`).join('')}</small><small>${cols.length} Farben${gs ? ' · ' + gs : ''}</small>
    <div class="row"><button class="btn" data-ofam="${esc(k)}">Alle Farben</button></div></div>`; }).join('')}${einzeln.flatMap(([, ps]) => ps).map(karte).join('')}</div>` : `<p class="note">${leer}</p>`}`;
 for (const [, ps] of fams) { const b = oBasis(ps); await kiThumb(el, b, oVers(b)); }
 for (const [, ps] of einzeln) for (const p of ps) await kiThumb(el, p, oVers(p));
}
/* Ordner „Veröffentlichen“ (Inaya 02.12.2026): alles, was im Shop ist. „Ersetzen“: ein anderes Teil derselben Kategorie und Figur auswählen und bestätigen;
   das neue übernimmt den Shop-Platz (gleicher Artikel und Preis, Gekauftes bleibt), das alte ist nicht mehr veröffentlicht und liegt im Ordner „Owner“. */
const fig2 = g => g === 'frau' ? 'Frau' : g === 'mann' ? 'Mann' : '';
async function veroeffMalen(el, alle, zu) {
 const back = '<button class="pill ico" data-odir="" aria-label="Zurück zu den Ordnern" title="Zurück">' + ZURUECK + '</button>';
 if (ST.oErs) {   /* Auswahl, womit ersetzt wird */
  const alt = ST.projects.find(p => p.id === ST.oErs); if (!alt) { ST.oErs = null; return veroeffMalen(el, alle, zu); }
  const kand = alle.filter(p => p.id !== alt.id && !istFrei(p) && p.k === alt.k && (p.g === alt.g || p.g === 'alle') && (p.versions || []).length && !p.del);
  const neu = kand.find(p => p.id === ST.oNeu), grp = ORDNER.filter(o => o[0] !== 'veroeff').map(([d, name]) => [name, kGruppen(kand.filter(p => ordnerVon(p) === d)).flatMap(([, l]) => l)]).filter(([, l]) => l.length);
  el.innerHTML = `<div class="ohead"><button class="pill ico" data-oers="" aria-label="Zurück" title="Zurück">${ZURUECK}</button><h2>„${esc(alt.name || 'Ohne Namen')}“ ersetzen</h2><span class="note">${esc((katOf(alt.k) || {}).n || '')} · ${fig2(alt.g)} · wähle das neue Teil</span>${zu}</div>
   <div class="oersbar"><div class="oersalt"><span class="oph" data-oth="${alt.id}"></span><small>Jetzt im Shop</small><b>${esc(alt.name || '')}</b></div><span class="oerspf">→</span>
    <div class="oersalt">${neu ? `<span class="oph" data-oth="${neu.id}"></span><small>Neu</small><b>${esc(neu.name || '')}</b>` : '<span class="oph"></span><small>Neu</small><b>noch nichts gewählt</b>'}</div>
    <button class="go" data-oersok="1"${neu ? '' : ' disabled'}>Ersetzen bestätigen</button></div>
   ${grp.length ? grp.map(([name, l]) => `<h3>${esc(name)}</h3><div class="ogrid">${l.map(p => `<div class="ocard${p.id === ST.oNeu ? ' osel' : ''}"><button class="othumb" data-oneu="${p.id}" aria-label="Auswählen"><span class="oph" data-oth="${p.id}"></span></button>
    <b>${esc(p.name || 'Ohne Namen')}</b><small>${fig2(p.g)}${p.kname ? ' · ' + esc(p.kname) : ''}</small><div class="row"><button class="btn" data-oneu="${p.id}">${p.id === ST.oNeu ? 'Ausgewählt' : 'Auswählen'}</button></div></div>`).join('')}</div>`).join('')
    : '<p class="note">Es gibt noch kein anderes Teil in dieser Kategorie für diese Figur.</p>'}`;
  await kiThumb(el, alt); if (neu) await kiThumb(el, neu); for (const [, l] of grp) for (const p of l) await kiThumb(el, p);
  return;
 }
 if (ST.oHair && typeof hfsFamilieMalen === 'function') return hfsFamilieMalen(el, alle, zu);   /* Haare: eine Frisur mit allen Farben (Inaya 03.12.2026) */
 if (!istHelfer() && !ST.oAbgl) { el.innerHTML = `<div class="ohead">${back}<h2>Veröffentlichen</h2><span class="note">Abgleich mit dem Shop …</span>${zu}</div>`; await veroeffAbgleich(alle); ST.oAbgl = 1; }
 const list = alle.filter(istFrei), HF = typeof hfsFamilien === 'function' ? hfsFamilien(list) : [];
 const karte = p => `<div class="ocard"><button class="othumb" data-oopen="${p.id}" aria-label="Öffnen"><span class="oph" data-oth="${p.id}"></span></button>
   <b>${esc(p.name || 'Ohne Namen')}</b><small>${oCol(p) ? `<i class="ocol" style="background:${oColCss(oCol(p))}"></i>` : ''}${fig2(p.g)} · ${p.shop.preis} Coins</small>
   <div class="row"><button class="btn" data-oopen="${p.id}">Öffnen</button><button class="btn" data-oers="${p.id}">Ersetzen</button></div></div>`;
 /* Haare: je Frisur alle Farben der Shop-Palette (auch die automatisch umgefärbten), darum dort die Haar-Kacheln statt der Teile */
 if (HF.length && ST.oKat != null && ST.oKat !== '' && (STABS[+ST.oKat] || {}).k === 'haare') {
  el.innerHTML = `<div class="ohead"><button class="pill ico" data-okat="" aria-label="Zurück" title="Zurück">${ZURUECK}</button><h2>Haare</h2><span class="note">Veröffentlichen · ${HF.length} Frisuren, jede in allen Farben</span>${zu}</div>${hfsKachelnHTML(HF)}`;
  for (const f of HF) await kiThumb(el, f.basis, oVers(f.basis)); return; }
 return oStufen(el, list, 'Veröffentlichen', zu, karte, 'Noch nichts im Shop. Was du veröffentlichst, erscheint automatisch hier.');
}
/* Abgleich mit dem Shop (Inaya 02.12.2026: „im Ordner liegen Sachen, die gar nicht online sind“, „manche Sachen werden nicht angezeigt“):
   Der Shop ist die Wahrheit. Je Shop-Teil gilt der Entwurf, der den Platz übernommen hat (shop.sid), sonst der mit gleichem Namen, Figur und Kategorie,
   sonst der mit derselben ID; gibt es keinen, wird er aus dem Shop-Bild neu angelegt (Ordner „Owner“). Alles andere, was als veröffentlicht markiert ist, kommt in den Ordner „Owner“. */
async function veroeffAbgleich(alle) {
 let S; try { S = await STORE.shopList(); } catch (e) { return; }
 const sp = async p => { try { await STORE.saveProject(p); } catch (e) { /* nächstes Mal */ } if (ST.cur && ST.cur.id === p.id) ST.cur = JSON.parse(JSON.stringify(p)); }, gew = new Set();
 for (const s0 of S) { const c = alle.filter(p => !p.del && (p.versions || []).length);
  let p = c.filter(p => p.shop && p.shop.sid === s0.id).sort((a, b) => (b.shop.ts || 0) - (a.shop.ts || 0))[0]
   || c.filter(p => p.name === s0.name && p.g === s0.g && p.k === s0.k && !gew.has(p) && (p.id === s0.id || !istFrei(p) || shopId(p) === s0.id)).sort((a, b) => (b.id === s0.id) - (a.id === s0.id) || (b.ts || 0) - (a.ts || 0))[0]
   || c.find(p => p.id === s0.id);
  if (!p) { p = await ausShopHolen(s0); if (!p) continue; alle.push(p); }
  gew.add(p);
  if (!istFrei(p) || shopId(p) !== s0.id) { const v = (p.shop && p.versions.some(x => x.id === p.shop.version)) ? p.shop.version : (p.versions.at(-1) || {}).id;
   p.shop = {preis: s0.preis || (p.shop && p.shop.preis) || PREIS[p.k] || 200, version: v, status: 'freigegeben', ts: s0.ts || Date.now(), t0: s0.t0 || s0.ts || Date.now(), ...(p.id !== s0.id ? {sid: s0.id, paar: s0.paar || null} : {})};
   p.status = 'freigegeben'; p.shopTs = Date.now(); await sp(p); } }
 for (const p of alle) if (istFrei(p) && !gew.has(p)) { p.shop = {...p.shop, status: null, sid: null}; p.status = 'entwurf'; if (p.von) delete p.von; p.inaya = true; p.shopTs = Date.now(); await sp(p); }
}
/* Shop-Teil ohne Entwurf: aus dem Shop-Bild (und Hinterteil) einen Entwurf im Ordner „Owner“ anlegen */
async function ausShopHolen(s0) { try { const layer = await STORE.shopLayer(s0.id); if (!layer) return null; const img = await STORE.saveImg(layer), ts = Date.now();
  let back = null; if (s0.hb) { const b = await STORE.shopLayer(s0.hb).catch(() => null); if (b) back = await STORE.saveImg(b); }
  const v = {id: uid('v'), img, ki: null, off: null, ts, g: s0.g, k: s0.k, sub: s0.sub || null, ok: true, seed: 0, ...(back ? {teil: img, unter: back, tu: 0} : {})};
  const p = {id: uid('p'), name: s0.name || 'Aus dem Shop', k: s0.k, sub: s0.sub || null, g: s0.g, prompt: '', refs: [], status: 'freigegeben', ts, shopTs: ts, inaya: true, versions: [v],
   shop: {preis: s0.preis || 0, version: v.id, status: 'freigegeben', ts: s0.ts || ts, t0: s0.t0 || s0.ts || ts, sid: s0.id, paar: s0.paar || null}};
  await STORE.saveProject(p); ST.projects.push(p); return p; } catch (e) { return null; } }
async function ersetzen(alt, neu) {
 const v = (neu.versions || []).at(-1); if (!v || v.ok === false) return toast('Das neue Teil hat Prüffehler und kann nicht veröffentlicht werden.');
 const sh = alt.shop || {}, sid = shopId(alt), preis = sh.preis || PREIS[alt.k] || 200, t0 = sh.t0 || sh.ts || Date.now(), paar = sh.sid ? (sh.paar || null) : (alt.paar || null);
 if (!confirm(`„${alt.name || 'Ohne Namen'}“ im Shop durch „${neu.name || 'Ohne Namen'}“ ersetzen? Preis bleibt ${preis} Coins, wer es gekauft hat, sieht dann das neue Teil. „${alt.name || 'Ohne Namen'}“ kommt in deinen Ordner „Owner“.`)) return false;
 toast('Wird ersetzt …');
 try { const {layer, back, thumb, ml} = await pubLayer(neu, v);
  await STORE.publish({id: sid, name: neu.name, k: alt.k, sub: alt.sub || null, g: alt.g, paar, fam: alt.fam || null, pr: alt.pr || null, cfam: alt.cfam || neu.cfam || null, cf: neu.cf || alt.cf || null, cfn: neu.cfn || alt.cfn || null, t0, preis, thumb}, layer, back, ml);
  neu.shop = {preis, version: v.id, status: 'freigegeben', ts: Date.now(), t0, sid, paar}; neu.status = 'freigegeben'; neu.shopTs = Date.now(); await STORE.saveProject(neu);
  alt.shop = {...sh, status: null, sid: null}; alt.status = 'entwurf'; if (alt.von) delete alt.von; alt.inaya = true; alt.shopTs = Date.now() + 1; await STORE.saveProject(alt);
  for (const p of [alt, neu]) if (ST.cur && ST.cur.id === p.id) ST.cur = JSON.parse(JSON.stringify(p));   /* offener Entwurf ist eine Kopie: sonst speichert der Editor später den alten Stand zurück */
  toast(`Ersetzt: „${neu.name}“ ist im Shop, „${alt.name}“ liegt in deinem Ordner „Owner“.`); return true; }
 catch (e) { toast('Ersetzen hat nicht geklappt: ' + (e.message || e)); return false; }
}
const ZURUECK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
async function kiOrdnerMalen(el, alle, zu) {
 const list = alle.filter(p => p.von === 'claudeki' && !istFrei(p)), prod = kiProdukte(list), fig = g => g === 'frau' ? 'Frau' : g === 'mann' ? 'Mann' : '';
 if (ST.oFam) {   /* ein Produkt: alle Farben */
  const l = (prod.find(([f]) => f === ST.oFam) || [null, []])[1], p0 = l[0] || {};
  el.innerHTML = `<div class="ohead"><button class="pill ico" data-ofam="" aria-label="Zurück zu Claude KI" title="Zurück">${ZURUECK}</button><h2>${esc(p0.kprod || p0.name || '')}</h2><span class="note">${fig(p0.g)} · ${l.length} ${l.length === 1 ? 'Farbe' : 'Farben'} · ${p0.kohne ? 'ohne KI umgefärbt' : 'mit KI umgefärbt'}</span>${zu}</div>
   <div class="ogrid">${l.map(p => `<div class="ocard" data-oid="${p.id}"><button class="othumb" data-oopen="${p.id}" aria-label="Öffnen"><span class="oph" data-oth="${p.id}"></span></button>
    <b>${esc(p.kname || p.name || '')}</b><small>${esc(p.name || '')}</small>
    <div class="row"><button class="btn" data-oopen="${p.id}">Öffnen</button><button class="btn red" data-odel="${p.id}">Löschen</button></div></div>`).join('')}</div>`;
  for (const p of l) await kiThumb(el, p);
  return;
 }
 const gruppen = kGruppen(prod, ([, l]) => l[0]).map(([t, l]) => [{n: t}, l]);
 el.innerHTML = `<div class="ohead"><button class="pill ico" data-odir="" aria-label="Zurück zu den Ordnern" title="Zurück">${ZURUECK}</button><h2>Claude KI</h2><span class="note">${prod.length} Produkte · ${list.length} Farben</span>${zu}</div>
  ${prod.length ? gruppen.map(([k, l]) => `<h3>${esc(k.n)}</h3><div class="ogrid">${l.map(([f, ps]) => { const p = ps.find(x => x.kfarbe === 'schwarz') || ps[0];
   return `<div class="ocard"><button class="othumb" data-ofam="${esc(f)}" aria-label="Farben ansehen"><span class="oph" data-oth="${p.id}"></span></button>
    <b>${esc(p.kprod || p.name || '')}</b><small>${fig(p.g)} · ${ps.length} ${ps.length === 1 ? 'Farbe' : 'Farben'}${p.kohne ? ' · ohne KI' : ''}</small>
    <div class="row"><button class="btn" data-ofam="${esc(f)}">Alle Farben</button></div></div>`; }).join('')}</div>`).join('')
   : '<p class="note">Hier erscheinen die Produkte, die Claude mit KI in allen Farben umgefärbt hat.</p>'}`;
 for (const [, ps] of prod) await kiThumb(el, ps.find(x => x.kfarbe === 'schwarz') || ps[0]);
}
async function kiThumb(el, p, vv) { const v = vv || (p.versions || []).slice(-1)[0], phs = [...el.querySelectorAll(`[data-oth="${p.id}"]`)]; if (!v || !phs.length) return;
 try { const u = await versThumb({...v, g: v.g || p.g, k: v.k || p.k, sub: v.sub || p.sub}); if (u) phs.forEach(ph => { if (ph.isConnected) ph.style.backgroundImage = `url('${u}')`; }); } catch (e) { /* Vorschau fehlt */ } }
/* Als neue Variante speichern (Inaya 01.12.2026: „ein Kleid in mehreren Varianten speichern, wenn ich daran was ändere“): legt einen eigenen Entwurf an,
   mit dem jetzigen Stand (offenes Teil) bzw. der gezeigten Version als erster Version. Das Original bleibt, wie es zuletzt gespeichert war.
   Die Variante ist nicht im Shop und nicht mit Frau/Mann gekoppelt; sie bekommt eigene Kopien der Referenzbilder (die löscht „Löschen“ mit). */
async function varianteSpeichern() {
 if (typeof layNormal === 'function') layNormal();
 const p = ST.cur, V = ST.vor; if (!p) return; p.name = ($('e-name') || {}).value ?? p.name; p.prompt = ($('e-prompt') || {}).value ?? p.prompt;
 const basis = (p.name || 'Teil').trim().replace(/\s*\(Variante \d+\)$/, '') || 'Teil', schon = ST.projects.filter(x => (x.name || '').startsWith(basis + ' (Variante ')).length;
 const name = prompt('Name der neuen Variante', `${basis} (Variante ${schon + 2})`); if (name === null) return;
 toast('Variante wird gespeichert …'); let v;
 if (V && !V.raum) {
  /* Vorder- und Hinterteil getrennt mitnehmen (Inaya 01.12.2026: „Variante soll auch die Hintergrundhaare speichern“), wie in keepVersion */
  const EB = typeof ebenenBild === 'function' && !freiOf(ST.k) ? ebenenBild(V, ST.g) : V.ebene, mehr = EB !== V.ebene;
  const img = await STORE.saveImg(EB.toDataURL('image/png')), tid = mehr ? await STORE.saveImg(V.ebene.toDataURL('image/png')) : null, uid2 = mehr && V.unter && !cvLeer(V.unter) ? await STORE.saveImg(V.unter.toDataURL('image/png')) : null, aid = mehr && V.auf && !cvLeer(V.auf) ? await STORE.saveImg(V.auf.toDataURL('image/png')) : null; let ki = null;
  if (V.genImg) { const kc = document.createElement('canvas'); kc.width = V.ebene.width; kc.height = V.ebene.height; kc.getContext('2d').drawImage(V.genImg, 0, 0, kc.width, kc.height); ki = await STORE.saveImg(V.objFit ? kc.toDataURL('image/png') : kc.toDataURL('image/jpeg', 0.9)); }
  v = {id: uid('v'), img, ki, ...(V.objId ? {obj: V.objId} : {}), off: V.off && (V.off[0] || V.off[1] || (V.off[2] && V.off[2] !== 1)) ? V.off.slice() : null, ts: Date.now(), seed: V.seed, g: ST.g, k: ST.k, sub: ST.sub, ok: !V.checks.some(c => c.hart && !c.ok), ...(mehr ? {teil: tid, unter: uid2, tu: V.teilUnten ? 1 : 0, ...(aid ? {auf: aid} : {}), ...(typeof exSpeichern === 'function' && await exSpeichern(V) ? {ex: await exSpeichern(V)} : {})} : {}), ...(V.cutSrc ? {cut: await STORE.saveImg(V.cutSrc.toDataURL('image/png'))} : {})};
 } else { const sv = (p.versions || []).find(x => x.id === ST.showV) || (p.versions || []).slice(-1)[0]; if (!sv) return toast('Erst etwas entwerfen und behalten.'); v = {...sv, id: uid('v'), ts: Date.now()};
  for (const f of ['img', 'ki', 'teil', 'unter', 'cut', 'auf']) if (sv[f]) { try { const d = await STORE.loadImg(sv[f]); if (d) v[f] = await STORE.saveImg(d); } catch (e) { /* dann geteilt */ } }
  if (sv.ex) { v.ex = []; for (const e of sv.ex) { let img = e.img; try { const d = await STORE.loadImg(e.img); if (d) img = await STORE.saveImg(d); } catch (er) {} v.ex.push({...e, img}); } } }   /* weitere Ebenen eigene Kopien */   /* eigene Kopien aller Ebenen, auch der Hinterhaare */
 const refs = []; for (const r of p.refs || []) { try { const d = await STORE.loadImg(r); if (d) refs.push(await STORE.saveImg(d)); } catch (e) {} }
 const q = {...JSON.parse(JSON.stringify(p)), id: uid('p'), name: name.trim() || basis, refs, versions: [v], shop: null, status: 'entwurf', paar: null, fam: p.fam || p.id, ts: Date.now()}; delete q.cfam; delete q.cf; delete q.cfn; delete q.alt; meinOrdner(q, true);   /* eigene Variante gehört in ihren Ordner */ /* fam: Varianten stehen im Shop nebeneinander */
 try { await STORE.saveProject(q); ST.projects.push(q); } catch (e) { return toast('Speichern hat nicht geklappt: ' + (e.message || e)); }
 if (V) { ST.vor = null; ST.roh = null; }                                     /* der geänderte Stand gehört jetzt der Variante */
 await oeffnen(q.id); toast(`Als „${q.name}“ gespeichert. Das Original bleibt, wie es war.`);
}
function ordnerZu() { $('ordner').hidden = true; document.body.style.overflow = ''; }
document.addEventListener('click', async ev => {
 const t = ev.target.closest('#b-ordner,[data-ozu],[data-oopen],[data-odel],[data-odir],[data-orest],[data-ofin],[data-ofam],[data-okat],[data-oers],[data-oneu],[data-oersok],[data-ohair]'); if (!t) return;
 if (t.dataset.ohair !== undefined) { ST.oHair = t.dataset.ohair || null; ST.oErs = null; $('ordner').scrollTop = 0; return ordnerAuf(); }
 if (t.dataset.ofam !== undefined) { ST.oFam = t.dataset.ofam || null; $('ordner').scrollTop = 0; return ordnerAuf(); }
 if (t.dataset.okat !== undefined) { ST.oKat = t.dataset.okat; ST.oFam = null; ST.oHair = null; $('ordner').scrollTop = 0; return ordnerAuf(); }
 if (t.dataset.oers !== undefined) { ST.oErs = t.dataset.oers || null; ST.oNeu = null; $('ordner').scrollTop = 0; return ordnerAuf(); }
 if (t.dataset.oneu) { ST.oNeu = ST.oNeu === t.dataset.oneu ? null : t.dataset.oneu; const y = $('ordner').scrollTop; await ordnerAuf(); $('ordner').scrollTop = y; return; }
 if (t.dataset.oersok) { const alt = ST.projects.find(p => p.id === ST.oErs), neu = ST.projects.find(p => p.id === ST.oNeu); if (!alt || !neu) return; t.disabled = true;
  if (await ersetzen(alt, neu)) { ST.oErs = null; ST.oNeu = null; if (ST.cur && (ST.cur.id === alt.id || ST.cur.id === neu.id)) paintPanel(); } else t.disabled = false; return ordnerAuf(); }
 if (t.id === 'b-ordner') return ordnerAuf();
 if (t.dataset.odir !== undefined) { ST.oDir = t.dataset.odir || null; ST.oKat = null; ST.oAbgl = 0; ST.oFam = null; ST.oHair = null; ST.oErs = null; ST.oNeu = null; $('ordner').scrollTop = 0; return ordnerAuf(); }
 if (t.dataset.ozu) return ordnerZu();
 if (t.dataset.oopen) { ordnerZu(); return oeffnen(t.dataset.oopen); }
 if (t.dataset.odel) { const p = ST.projects.find(x => x.id === t.dataset.odel); if (!p || !confirm(`„${p.name || 'Ohne Namen'}“ in den Papierkorb legen? Dort bleibt es 30 Tage und lässt sich wiederherstellen.${p.shop && p.shop.status === 'freigegeben' ? ' Im Shop wird es sofort herausgenommen.' : ''}`)) return;
  await inPapierkorb(p); return ordnerAuf(); }
 if (t.dataset.orest) { const p = (ST.trash || []).find(x => x.id === t.dataset.orest); if (p) await wiederherstellen(p); return ordnerAuf(); }
 if (t.dataset.ofin) { const p = (ST.trash || []).find(x => x.id === t.dataset.ofin); if (!p || !confirm(`„${p.name || 'Ohne Namen'}“ jetzt endgültig löschen? Das lässt sich nicht rückgängig machen.`)) return; await endgueltigLoeschen(p); toast('Endgültig gelöscht'); return ordnerAuf(); }
});

/* ---------- Neue Version laden ----------
   Das iPad behält die Studio-Dateien gern im Zwischenspeicher (GitHub Pages: 10 Minuten, als App oft länger). Darum fragt das Studio
   beim Öffnen, beim Zurückkehren in die App und alle 5 Minuten die winzige build.txt ab; weicht sie ab, lädt es index.html unter einer
   neuen Adresse (?b=…) neu, und die Dateien kommen mit neuer Versionsnummer (?v=…) frisch vom Server. Beim Veröffentlichen STUDIO_BUILD,
   build.txt und die ?v= in index.html auf denselben neuen Wert setzen. */
const STUDIO_BUILD = 'a2a5e371ec';
async function buildCheck() {
 if (LOCAL) return;
 try { const b = (await (await fetch('build.txt?t=' + Date.now(), {cache: 'no-store'})).text()).trim();
  if (b && b !== STUDIO_BUILD && !ST.busy && sessionStorage.getItem('nf-studio-b') !== b) { sessionStorage.setItem('nf-studio-b', b); if (ST.cur) await saveCur(true); location.replace(location.pathname + '?b=' + b); } } catch (e) { /* offline: weiter mit dieser Version */ }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) buildCheck(); }); setInterval(buildCheck, 300000);

/* ---------- Start ---------- */
async function start() {
 const r = await stLogin().catch(e => ({ok: false, why: 'error', msg: e.message}));
 if (!r.ok) {
  const G = $('gate'), aus = '<button class="btn" id="g-out">Abmelden</button>'; G.hidden = false;
  const outWire = () => { const b = $('g-out'); if (b) b.onclick = async () => { try { await fbAuth.signOut(); } catch (e) {} location.reload(); }; };
  if (r.why === 'warten') {   /* Helfer-Anfrage liegt bei Inaya: hier warten, die Seite geht von selbst auf, sobald sie freischaltet */
   G.innerHTML = `<h2>Anfrage gesendet</h2><p class="note">Du hast dich als Helfer${r.h ? ` (@${esc(r.h)})` : ''} für das Fashion-Studio angemeldet. Inaya muss dich erst freischalten. Sobald sie das tut, geht das Studio hier von selbst auf.</p>${aus}`;
   outWire(); if (r.ref) r.ref.onSnapshot(s2 => { const d = s2.data() || {}; if (d.ok === true || d.x) location.reload(); }, () => {}); return;
  }
  if (r.why === 'abgelehnt') { G.innerHTML = `<h2>Keine Freigabe</h2><p class="note">Inaya hat dich nicht als Helfer freigeschaltet.</p>${aus}`; outWire(); return; }
  if (r.why === 'regeln') { G.innerHTML = `<h2>Fashion-Studio</h2><p class="note">Die Anmeldung als Helfer ist noch nicht freigeschaltet (Firestore-Regeln fehlen). Bitte Inaya Bescheid geben.</p>${aus}`; outWire(); return; }
  if (r.why === 'netz') { G.innerHTML = '<h2>Fashion-Studio</h2><p class="note">Keine Verbindung zu Firebase. Bitte später nochmal öffnen.</p>'; return; }
  G.innerHTML = `<h2>Fashion-Studio</h2><p class="note">Mit deinem Noctibat-Konto anmelden (E-Mail und Passwort). Wer nicht Inaya ist, meldet sich damit als Helfer an: Inaya bekommt eine Anfrage und muss dich erst freischalten.</p>
   <input type="email" id="g-mail" placeholder="E-Mail" autocomplete="username"><input type="password" id="g-pw" placeholder="Passwort" autocomplete="current-password">
   <button class="go" id="g-go">Anmelden</button><p class="note" id="g-err"></p>`;
  $('g-go').onclick = async () => { $('g-err').textContent = ''; try { await stEmailLogin($('g-mail').value.trim(), $('g-pw').value); location.reload(); } catch (e) { $('g-err').textContent = /wrong-password|invalid-credential|user-not-found|invalid-login/.test(e && e.code || '') ? 'E-Mail oder Passwort stimmt nicht.' : 'Anmeldung hat nicht geklappt.'; } };
  return;
 }
 rolleZeigen();
 $('app').hidden = false; requestAnimationFrame(() => { topH(); draw(); });
 try { ST.projects = await STORE.listProjects(); } catch (e) { toast('Entwürfe ließen sich nicht laden: ' + (e.message || e)); }
 { const alle = ST.projects || []; ST.trash = alle.filter(p => p.del); ST.projects = alle.filter(p => !p.del); papierkorbAufraeumen(); }   /* Papierkorb */
 if (ST.projects.some(p => /^fig_/.test(p.id))) { ST.fig = {}; ST.figData = {}; for (const k in ZC) delete ZC[k]; }   /* ausgebesserte Grundfiguren statt der Dateien */
 try { ST.pfs = await STORE.listPf(); } catch (e) { ST.pfs = []; }
 STORE.listObjekte().then(l => { ST.galExtra = l; }).catch(() => {});   /* Helfer: Objekte der Owner für die Galerie */
 if (!istHelfer()) helferWatch();
 await Promise.all([figur('frau'), figur('mann')]);
 paintKats(); await draw(); paintPanel();
 /* Weitermachen, wo du warst (Inaya 01.12.2026: nach Neuladen oder Absturz soll der Zwischenstand da sein) */
 try { const a = AUF0; if (a && a.id && ST.projects.some(p => p.id === a.id)) { await oeffnen(a.id); if (a.voll && typeof vbSetzen === 'function') vbSetzen(true); } } catch (e) { console.warn('weitermachen', e); }
}
/* vor dem ersten Zeichnen lesen: das erste paintPanel (noch ohne Entwurf) löscht den Merker sonst */
const AUF0 = (() => { try { return JSON.parse(localStorage.getItem('nf-studio-auf') || 'null'); } catch (e) { return null; } })();
start(); buildCheck();
/* Merken, welcher Entwurf offen ist (und ob groß), damit nach dem Neuladen genau dort weitergeht */
function aufMerken() { try { if (ST.cur && !ST.figEdit) localStorage.setItem('nf-studio-auf', JSON.stringify({id: ST.cur.id, voll: document.body.classList.contains('vollbild'), ts: Date.now()})); else if (!ST.cur) localStorage.removeItem('nf-studio-auf'); } catch (e) {} }
document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('adj')) ST.adjOffen = e.target.open; if (e.target.classList && e.target.classList.contains('entw') && !e.target.dataset.fest) ST.entwOffen = e.target.open; }, true);

/* ---------- Grundfigur bearbeiten (Inaya 30.11.2026: „nicht so ordentlich ausgeschnitten, zwischen den Händen ist noch weiß“) ----------
   Eigener Modus über den Knopf mit Figur + Stift im Bild. Radierer, Original-Pinsel (holt die Figur aus der Datei zurück), Zauberstab
   (Auswahl entfernen), Kanten säubern, „Weiße Reste entfernen“. Gespeichert als Bild im Entwurf fig_<g> (k '_fig'); figur() nimmt
   danach überall diese Fassung (Passformen, Prüfung, KI-Vorlage). „Original“ löscht die Fassung wieder. */
async function figEditStart() {
 if (ST.vor && !confirm('Das offene, ungespeicherte Teil wird dafür geschlossen. Weiter?')) return;
 const g = ST.g, cur = await figur(g), orig = await loadImg(`figuren/${g}.png?v=6`), c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; c.getContext('2d').drawImage(cur, 0, 0);
 if (typeof verlaufWechsel === 'function') verlaufWechsel(ST.vor); ST.figEdit = {g, cur: ST.cur, zone: ST.zone, bg: BGW, tool: WZ.tool, wz: {u: WZ.undo, r: WZ.redo}}; ST.cur = null; ST.zone = false; ST.roh = null; ST.showV = null; markWeg && markWeg();
 ST.vor = {ebene: c, genImg: orig, checks: [], seed: 0, prompt: '', figEdit: 1}; ST.show = c; WZ.undo = []; WZ.redo = []; WZ.sel = null; WZ.selMode = null; WZ.tool = 'radier';
 paintKats(); draw(); paintPanel(); paintTools();
}
function figEditEnde(ok) {
 if (!ST.figEdit) return; if (!ok && WZ.undo.length && !confirm('Änderungen an der Grundfigur verwerfen?')) return;
 const F = ST.figEdit; ST.figEdit = null; ST.cur = F.cur; ST.zone = F.zone; ST.vor = null; ST.show = null; WZ.undo = F.wz ? F.wz.u : []; WZ.redo = F.wz ? F.wz.r : []; WZ.sel = null; WZ.selMode = null; WZ.tool = F.tool === 'original' ? 'hand' : F.tool;
 if (ST.cur) { const lv = (ST.cur.versions || []).slice(-1)[0]; if (lv) { ST.showV = lv.id; versLayer(lv).then(L => { ST.show = L; draw(); }); } }
 paintKats(); draw(); paintPanel(); paintTools();
}
function figEditPanel() {
 const F = ST.figEdit, ov = (ST.projects || []).find(p => p.id === 'fig_' + F.g);
 $('panel').innerHTML = `<h2>Grundfigur bearbeiten · ${F.g === 'frau' ? 'Frau' : 'Mann'}</h2>
  <p class="note">Radiere weg, was nicht zur Figur gehört (z. B. Weiß zwischen den Fingern). Der Original-Pinsel holt die Figur an der Stelle zurück. Mit dem Zauberstab eine weiße Fläche antippen und „Auswahl entfernen“. „Kanten säubern“ glättet den Rand.</p>
  <label>Hintergrund zum Prüfen</label><div class="row">${[['d', 'Dunkel'], ['w', 'Weiß'], ['k', 'Karo']].map(([k, n]) => `<button class="chip${F.bg === k ? ' on' : ''}" data-fe="bg-${k}">${n}</button>`).join('')}</div>
  <button class="btn" data-fe="weiss">Weiße Reste automatisch entfernen</button>
  <div class="row"><button class="go" data-fe="save">Grundfigur speichern</button></div>
  <div class="row"><button class="btn" data-fe="cancel">Abbrechen</button>${ov ? '<button class="btn red" data-fe="reset">Zurück zur Original-Datei</button>' : ''}</div>
  <p class="note">Gespeichert gilt die Figur danach überall im Studio (Passformen, Prüfung, KI-Vorlage). Fertige Teile bleiben, wie sie sind.</p>`;
}
/* Weiße Reste: helle, ganz graue (unbunte) Punkte vom alten Karo-Hintergrund, außerhalb des Gesichts (dort sind die Lichtpunkte in den Augen weiß) */
function figWeissWeg() {
 const V = ST.vor; if (!V) return; adjFest(); snapshot(); const x = V.ebene.getContext('2d'), img = x.getImageData(0, 0, FIG.W, FIG.H), d = img.data, B = BODY[ST.figEdit.g], Fc = B.gesicht, W = FIG.W, N = W * FIG.H;
 const neu = i => { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; return d[i * 4 + 3] > 20 && Math.max(r, g, b) - Math.min(r, g, b) <= 8; }, lum = i => .2126 * d[i * 4] + .7152 * d[i * 4 + 1] + .0722 * d[i * 4 + 2];
 const imGes = i => { const xx = i % W, y = (i / W) | 0; return ((xx - Fc.cx) / (Fc.rx * 1.25)) ** 2 + ((y - Fc.cy) / (Fc.ry * 1.25)) ** 2 <= 1; };
 const weg = new Uint8Array(N); let n = 0;
 for (let i = 0; i < N; i++) if (neu(i) && lum(i) >= 185 && !imGes(i)) weg[i] = 1;
 /* angrenzende hellgraue Kantenpunkte (Übergang Karo → Linie) mitnehmen */
 for (let r = 0; r < 2; r++) { const w2 = weg.slice(); for (let i = 0; i < N; i++) { if (w2[i] || !neu(i) || lum(i) < 140 || imGes(i)) continue; const xx = i % W; if ((xx > 0 && w2[i - 1]) || (xx < W - 1 && w2[i + 1]) || w2[i - W] || w2[i + W]) weg[i] = 1; } }
 for (let i = 0; i < N; i++) if (weg[i]) { d[i * 4 + 3] = 0; n++; }
 x.putImageData(img, 0, 0); nachBearbeiten(); toast(n ? `${n} weiße Bildpunkte entfernt` : 'Keine weißen Reste gefunden');
}
async function figSpeichern() {
 const F = ST.figEdit, V = ST.vor; if (!F || !V) return; toast('Grundfigur wird gespeichert …');
 try { const url = V.ebene.toDataURL('image/png'), img = await STORE.saveImg(url), alt = (ST.projects || []).find(p => p.id === 'fig_' + F.g), p = {id: 'fig_' + F.g, k: '_fig', g: F.g, img, ts: Date.now(), name: 'Grundfigur ' + F.g, refs: [], versions: []};
  await STORE.saveProject(p); if (alt && alt.img) STORE.deleteImg(alt.img).catch(() => {}); ST.projects = [...(ST.projects || []).filter(x => x.id !== p.id), p];
  figNeu(F.g); WZ.undo = []; await figur(F.g); figEditEnde(true); toast('Grundfigur gespeichert'); } catch (e) { toast('Speichern hat nicht geklappt: ' + (e.message || e)); }
}
function figNeu(g) { delete ST.fig[g]; delete ST.figData[g]; for (const k in ZC) delete ZC[k]; }
async function figOriginal() {
 const F = ST.figEdit; if (!F || !confirm('Die ausgebesserte Fassung löschen und wieder die Original-Datei nehmen?')) return; const alt = (ST.projects || []).find(p => p.id === 'fig_' + F.g);
 if (alt) { await STORE.deleteProject(alt).catch(() => {}); if (alt.img) STORE.deleteImg(alt.img).catch(() => {}); ST.projects = ST.projects.filter(x => x.id !== alt.id); }
 figNeu(F.g); WZ.undo = []; await figur(F.g); figEditEnde(true); toast('Wieder die Original-Datei');
}
document.addEventListener('click', e => { const t = e.target.closest('[data-fe]'); if (!t || !ST.figEdit) return; const a = t.dataset.fe;
 if (a.startsWith('bg-')) { ST.figEdit.bg = BGW = a.slice(3); try { localStorage.setItem('nf-studio-bg', BGW); } catch (err) {} paintKats(); draw(); return paintPanel(); }
 if (a === 'weiss') return figWeissWeg(); if (a === 'save') return figSpeichern(); if (a === 'cancel') return figEditEnde(false); if (a === 'reset') return figOriginal(); });

/* ---------- Helfer (Inaya 02.12.2026) ----------
   Wer sich mit einem anderen Noctibat-Konto anmeldet, stellt eine Anfrage (store.js stLogin). Inaya sieht sie oben über das Personen-Symbol (Zahl = offene
   Anfragen, neue melden sich mit einem Hinweis) und schaltet frei oder lehnt ab. Helfer: Kopfzeile ohne Haut & Augen und ohne Grundfigur bearbeiten,
   Ordner nur „Helfer“, kein Shop. */
function rolleZeigen() {
 const h = istHelfer(); document.body.classList.toggle('helfer', h);
 const tag = document.querySelector('.top .tag'); if (tag) tag.textContent = h ? 'Helfer' + (HELFER && HELFER.h ? ' · @' + HELFER.h : '') : 'Owner';
 if ($('b-ha')) $('b-ha').hidden = h; if ($('b-helfer')) $('b-helfer').hidden = h;
}
const HW = {l: [], seen: (() => { try { return JSON.parse(localStorage.getItem('nf-studio-hseen') || '[]'); } catch (e) { return []; } })(), first: true};
function helferWatch() {
 const an = l => { HW.l = l; const offen = l.filter(x => !x.ok && !x.x), neu = offen.filter(x => !HW.seen.includes(x.id));
  const b = $('b-helfer'); if (b) { b.dataset.n = offen.length || ''; b.classList.toggle('neu', !!offen.length); }
  if (neu.length) { toast(neu.length === 1 ? `Neue Helfer-Anfrage von ${neu[0].h ? '@' + neu[0].h : 'einem Konto'}` : `${neu.length} neue Helfer-Anfragen`); HW.seen.push(...neu.map(x => x.id)); try { localStorage.setItem('nf-studio-hseen', JSON.stringify(HW.seen.slice(-200))); } catch (e) {} }
  if (!$('helferov').hidden) helferMalen(); };
 if (LOCAL) { kvGet('h:list').then(l => an(l || [])); return; }
 fbDb.collection('studio/data/h').onSnapshot(q => an(q.docs.map(d => ({...d.data(), id: d.id}))), () => {});
}
async function helferSetzen(id, d) {
 if (LOCAL) { const l = (await kvGet('h:list')) || [], x = l.find(y => y.id === id); if (d === null) await kvPut('h:list', l.filter(y => y.id !== id)); else { Object.assign(x, d); await kvPut('h:list', l); } return helferWatch(); }
 const ref = fbDb.doc('studio/data/h/' + id); return d === null ? ref.delete() : ref.set(d, {merge: true});
}
function helferMalen() {
 const el = $('helferov'), L = HW.l.slice().sort((a, b) => (b.ts || 0) - (a.ts || 0)), offen = L.filter(x => !x.ok && !x.x), frei = L.filter(x => x.ok), nein = L.filter(x => !x.ok && x.x);
 const nm = x => `<b>${x.h ? '@' + esc(x.h) : 'Ohne Nutzernamen'}</b><small>${x.n ? esc(x.n) + ' · ' : ''}${x.ts ? new Date(x.ts).toLocaleDateString('de-DE') : ''}</small>`;
 const zahl = p => ST.projects.filter(q => q.von === 'helfer' && q.hu === p).length;
 const karte = (x, knoepfe) => `<div class="hcard"><span class="hav">${esc((x.h || '?').slice(0, 1).toUpperCase())}</span><span class="hnm">${nm(x)}</span><div class="row">${knoepfe}</div></div>`;
 el.innerHTML = `<div class="ohead"><h2>Helfer</h2><span class="note">${frei.length} freigeschaltet</span><button class="pill ico" data-hzu="1" aria-label="Schließen" title="Schließen"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
  <p class="note">Helfer melden sich unter noctibat.com/owner/studio mit ihrem Noctibat-Konto an. Sie können entwerfen und speichern (Ordner „Helfer“), aber nichts veröffentlichen, keine Haut- und Augenfarben und nicht die Grundfigur ändern.</p>
  <h3>Anfragen</h3>${offen.length ? offen.map(x => karte(x, `<button class="go" data-hok="${x.id}">Freischalten</button><button class="btn red" data-hno="${x.id}">Ablehnen</button>`)).join('') : '<p class="note">Keine offenen Anfragen.</p>'}
  <h3>Freigeschaltet</h3>${frei.length ? frei.map(x => karte(x, `<span class="note">${zahl(x.id)} Entwürfe</span><button class="btn red" data-hno="${x.id}">Entfernen</button>`)).join('') : '<p class="note">Noch niemand.</p>'}
  ${nein.length ? `<h3>Abgelehnt</h3>${nein.map(x => karte(x, `<button class="btn" data-hok="${x.id}">Doch freischalten</button><button class="btn" data-hdel="${x.id}" title="Danach kann die Person erneut anfragen">Anfrage löschen</button>`)).join('')}` : ''}`;
}
document.addEventListener('click', async e => {
 const t = e.target.closest('#b-helfer,[data-hzu],[data-hok],[data-hno],[data-hdel]'); if (!t || istHelfer()) return;
 const el = $('helferov');
 if (t.id === 'b-helfer') { el.hidden = false; document.body.style.overflow = 'hidden'; return helferMalen(); }
 if (t.dataset.hzu) { el.hidden = true; document.body.style.overflow = ''; return; }
 const x = HW.l.find(y => y.id === (t.dataset.hok || t.dataset.hno || t.dataset.hdel)); if (!x) return; const wer = x.h ? '@' + x.h : 'dieses Konto';
 try {
  if (t.dataset.hok) { await helferSetzen(x.id, {ok: true, x: false, okTs: Date.now()}); toast(`${wer} ist jetzt Helfer`); }
  if (t.dataset.hno) { if (x.ok && !confirm(`${wer} als Helfer entfernen? Die gespeicherten Entwürfe bleiben im Ordner „Helfer“.`)) return; await helferSetzen(x.id, {ok: false, x: true}); toast(x.ok ? `${wer} ist kein Helfer mehr` : 'Abgelehnt'); }
  if (t.dataset.hdel) { await helferSetzen(x.id, null); toast('Anfrage gelöscht'); }
 } catch (err) { toast('Hat nicht geklappt: ' + (err.message || err)); }
});
