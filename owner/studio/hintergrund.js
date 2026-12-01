/* Noctibat Fashion-Studio: „Hintergrund entfernen“, eigenes Bild hochladen, Original wiederherstellen, PNG in Originalgröße (Inaya 01.12.2026).
   Das Freistellen selbst macht freistellen.js (BiRefNet auf dem Mac, sonst ormbg im Browser). Hier nur die Bedienung im Studio:
   - KI-Bild oder hochgeladenes Bild: nur der Hintergrund geht weg, jeder Bildpunkt des Objekts bleibt wie im Original, weicher Rand ohne Saum.
   - Kleidung auf der Figur: die vorhandene Ebene bleibt, nur wo sie an den KI-Hintergrund grenzt, gilt die weiche Maske.
   - Haare: der Haar-Schnitt (haare.js) läuft neu, mit der Maske an den Außenkanten.
   - „Original wiederherstellen“ holt den Stand vor dem ersten Freistellen zurück (außerdem geht Rückgängig). */
const HG = {busy: false};
const HG_MAX = 2560;   /* längste Seite beim Export in Originalgröße (darüber wird es für das iPad zu viel Speicher) */

/* Maske + Randfarben für ein Bild in Figurgröße; je Bild einmal gerechnet */
async function hgMaske(src) {
 if (!window.FREI) throw new Error('Freistellen lädt noch, bitte gleich nochmal.');
 const V = ST.vor; if (V && V.hgM && V.hgM.src === src) return V.hgM;
 FREI.onStatus = t => { if (t) { HG.t = t; toast(t); hgKnopf(); } };
 const A = await FREI.matte(src, FIG.W, FIG.H), c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(src, 0, 0, FIG.W, FIG.H);
 const D = x.getImageData(0, 0, FIG.W, FIG.H); FREI.dekon(D.data, A, FIG.W, FIG.H);
 const r = {src, matte: A, mfarbe: D.data, weg: FREI.status.weg}; if (V) V.hgM = r; return r;
}
function hgKnopf() { const b = document.querySelector('[data-tool-hg]'); if (b) b.classList.toggle('busy', HG.busy); }
function hgKopie(c) { const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0); return k; }

async function hgEntfernen() {
 const V = ST.vor; if (!V) return toast('Erst ein Bild: mit KI entwerfen oder „Eigenes Bild hochladen“.');
 if (HG.busy) return toast(HG.t || 'Freistellen läuft …'); adjFest();
 const src = (V.genImg && kiBild()) || V.genImg || null; if (!src) return toast('Dafür braucht es ein KI-Bild oder ein hochgeladenes Bild.');
 HG.busy = true; HG.t = 'Freistellen läuft …'; hgKnopf(); toast(HG.t);
 try {
  const m = await hgMaske(src); snapshot(); if (!V.hgOrig) V.hgOrig = hgKopie(V.ebene);
  const ex = V.ebene.getContext('2d'), f = freiOf(ST.k);
  if (ST.k === 'haare' && !V.upl) {
   const r = haarSchnitt(src, ST.g, m); ex.clearRect(0, 0, FIG.W, FIG.H); ex.drawImage(r.ebene, 0, 0); V.haarBasis = null; if (r.seite && typeof kiNeu === 'function') kiNeu(K => haarSymmetrieAchse(K, r.seite, symAchse(ST.g) || HAAR_CX));
  } else if (V.upl || f) {                                                /* hochgeladenes Bild bzw. freies Design: ganzes Bild freistellen */
   const D = ex.createImageData(FIG.W, FIG.H), d = D.data, A = m.matte, C = m.mfarbe;
   const s = document.createElement('canvas'); s.width = FIG.W; s.height = FIG.H; const sx = s.getContext('2d'); sx.drawImage(src, 0, 0, FIG.W, FIG.H); const O = sx.getImageData(0, 0, FIG.W, FIG.H).data;
   for (let i = 0; i < FIG.W * FIG.H; i++) { const a = A[i]; if (!a) continue; const y = i / FIG.W | 0, x = i % FIG.W;
    if (f && !katOf(ST.k).pet && (x < f.x || y < f.y || x >= f.x + f.w || y >= f.y + f.h)) continue;
    const q = a >= 1 ? O : C; d[i * 4] = q[i * 4]; d[i * 4 + 1] = q[i * 4 + 1]; d[i * 4 + 2] = q[i * 4 + 2]; d[i * 4 + 3] = Math.round(Math.min(O[i * 4 + 3], a * 255)); }
   ex.putImageData(D, 0, 0); if (V.upl) V.upl.A = {a: m.matte.roh || m.matte, w: FIG.W, h: FIG.H, off: kiOff().slice()};
  } else {                                                                /* Kleidung auf der Figur: Ebene bleibt, nur Kanten zum Hintergrund werden weich und sauber */
   const D = ex.getImageData(0, 0, FIG.W, FIG.H), d = D.data, A = m.matte, C = m.mfarbe, FD = ST.figData[ST.g].data; let n = 0;
   for (let i = 0; i < FIG.W * FIG.H; i++) { if (!d[i * 4 + 3] || FD[i * 4 + 3] > 90) continue; const a = A[i]; if (a >= 1) continue;
    const na = Math.min(d[i * 4 + 3], Math.round(a * 255)); if (na !== d[i * 4 + 3]) n++; d[i * 4 + 3] = na; if (na) { d[i * 4] = C[i * 4]; d[i * 4 + 1] = C[i * 4 + 1]; d[i * 4 + 2] = C[i * 4 + 2]; } }
   ex.putImageData(D, 0, 0); if (!n) toast('Am Rand war kein Hintergrund mehr. Für das ganze Objekt: „Objekt ausschneiden“ oder „Umriss sauber ausschneiden“.');
  }
  if (f) V.checks = pruefeFrei(V.ebene, f); else { zoneMitwachsen(); V.checks = pruefe(ST.fig[ST.g], V.ebene, zoneFor(ST.g, ST.k, ST.sub), ST.k); }
  BGW = 'k'; try { localStorage.setItem('nf-studio-bg', BGW); } catch (e) {} paintKats();
  toast(`Hintergrund entfernt (${m.weg}). Auf Karo prüfen; „Original wiederherstellen“ holt den Stand davor zurück.`);
 } catch (e) { toast('Freistellen ging nicht: ' + (e.message || e)); }
 HG.busy = false; HG.t = ''; ST.show = V.ebene; draw(); paintTools(); paintPanel(); sicherungBald();
}
function hgOriginal() { const V = ST.vor; if (!V || !V.hgOrig) return; snapshot(); const x = V.ebene.getContext('2d'); x.clearRect(0, 0, FIG.W, FIG.H); x.drawImage(V.hgOrig, 0, 0); V.hgOrig = null; if (V.upl) V.upl.A = null;
 const f = freiOf(ST.k); V.checks = f ? pruefeFrei(V.ebene, f) : pruefe(ST.fig[ST.g], V.ebene, zoneFor(ST.g, ST.k, ST.sub), ST.k);
 toast('Original wiederhergestellt'); draw(); paintTools(); paintPanel(); sicherungBald(); }

/* Eigenes Bild hochladen: liegt in voller Auflösung im Speicher, im Studio passend in den Bereich der Kategorie gesetzt */
async function hgHochladen(file) {
 if (!ST.cur) return; const kat = katOf(ST.k); if (kat.raum) return toast('Bei Möbeln geht das noch nicht.');
 if (ST.vor && !confirm('Das aktuelle, ungespeicherte Teil wird ersetzt. Weiter?')) return;
 const url = URL.createObjectURL(file); let img; try { img = await loadImg(url); } catch (e) { URL.revokeObjectURL(url); return toast('Das Bild ließ sich nicht laden.'); }
 const f = freiOf(ST.k), b = f ? {x0: f.x, y0: f.y, x1: f.x + f.w, y1: f.y + f.h} : (zoneFor(ST.g, ST.k, ST.sub).box || {x0: 0, y0: 0, x1: FIG.W, y1: FIG.H});
 const s = Math.min((b.x1 - b.x0) / img.width, (b.y1 - b.y0) / img.height), w = img.width * s, h = img.height * s, x = (b.x0 + b.x1 - w) / 2, y = (b.y0 + b.y1 - h) / 2;
 const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const cx = c.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(img, x, y, w, h);
 const genImg = await loadImg(c.toDataURL('image/png')), fig = await figur(ST.g);
 if (typeof verlaufWechsel === 'function') verlaufWechsel(ST.vor); ST.vor = {ebene: hgKopie(c), genImg, checks: [], seed: 0, prompt: '', kiId: null, off: null, upl: {img, url, x, y, w, h, name: file.name}};
 ST.show = ST.vor.ebene; ST.showV = null; ST.roh = null; ST.zone = false; WZ.tool = 'hand';
 if (f) ST.vor.checks = pruefeFrei(ST.vor.ebene, f); else { zoneMitwachsen(); ST.vor.checks = pruefe(fig, ST.vor.ebene, zoneFor(ST.g, ST.k, ST.sub), ST.k); }
 paintKats(); draw(); paintPanel(); paintTools(); sicherungBald();
 toast(`Bild hochgeladen (${img.width} × ${img.height}). Jetzt „Hintergrund entfernen“ antippen.`);
}

/* Als PNG herunterladen: ohne leeren Rand. Hochgeladene Bilder, die nur freigestellt wurden, in Originalgröße (bis HG_MAX). */
async function hgPng() {
 const V = ST.vor, name = (ST.cur && (ST.cur.name || ST.cur.k)) || 'teil';
 const o0 = V && V.upl && V.upl.A ? V.upl.A.off : null, still = o0 && !o0[0] && !o0[1] && (o0[2] == null || o0[2] === 1);   /* Bild seit dem Hochladen nicht verschoben */
 if (still && V.hgOrig) {
  const u = V.upl, sc = Math.min(1, HG_MAX / Math.max(u.img.width, u.img.height)), W = Math.round(u.img.width * sc), H = Math.round(u.img.height * sc);
  try { toast('PNG in Originalgröße wird erstellt …');
   /* Maske aus dem Studio-Ausschnitt auf das Original übertragen (dort liegt das Bild bei x, y, w, h) */
   const bx = Math.max(0, Math.floor(u.x)), by = Math.max(0, Math.floor(u.y)), bw = Math.min(FIG.W, Math.ceil(u.x + u.w)) - bx, bh = Math.min(FIG.H, Math.ceil(u.y + u.h)) - by, sub = new Float32Array(bw * bh);
   for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) sub[y * bw + x] = u.A.a[(by + y) * u.A.w + bx + x];
   const A = await FREI.matte(u.img, W, H, {basis: {a: sub, w: bw, h: bh}}), c = await FREI.freistellen(u.img, A, W, H);
   return freiPng(c, name);
  } catch (e) { toast('Originalgröße ging nicht (' + (e.message || e) + '), es kommt die Studio-Größe.'); }
 }
 const c0 = V ? V.ebene : ST.show; if (!c0) return; let c = c0; if (!(c0 instanceof HTMLCanvasElement)) { c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; c.getContext('2d').drawImage(c0, 0, 0); }
 freiPng(c, name);
}
document.addEventListener('change', e => { if (e.target.id === 'f-upl') { const f = e.target.files[0]; e.target.value = ''; if (f) hgHochladen(f); } });
