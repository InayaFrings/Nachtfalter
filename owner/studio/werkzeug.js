/* Noctibat Fashion-Studio: Nacharbeiten mit Finger oder Apple Pencil.
   Radierer nimmt Teile der Ebene weg, Zurückholen malt den Stoff aus dem KI-Bild wieder hinein (ohne KI-Hintergrund und Haut, nur im Passform-Bereich),
   „Rand“ macht das Teil ringsum schmaler und weicher. Formen: an der Kante greifen und ziehen, das Teil verformt sich weich mit (wie bei Vektorgrafiken, nichts verschmiert),
   „Kante“ radiert nur, was über die Linie der Figur hinausragt, „Füllen“ deckt Stellen am Körper mit dem Stoff daneben zu,
   „An den Körper“ schneidet alles ab, was über die Figur hinausragt. Die Grundfigur wird dabei nie angefasst: bearbeitet wird nur die Ebene.
   Zwei Finger zoomen und verschieben die Ansicht, mit „Bewegen“ geht das auch mit einem Finger. */
/* Radiergummi (Inaya 01.12.2026): Stärke einstellbar (nicht ganz deckend radieren) und „Weicher Rand“ wie bei PicsArt (Mitte ganz weg,
   zum Rand hin blasser). Der ganze Strich wird als eine Maske gezeichnet (kein Aufaddieren beim Überlappen) und mit der Stärke abgezogen. */
/* Seit 01.12.2026 auch für den Stift (Inaya): Deckkraft st (10–100) und Weichheit w (0–100, vorher nur an/aus) gelten für Radierer und Stift */
const RAD = (() => { try { const v = JSON.parse(localStorage.getItem('nf-studio-rad') || 'null'); if (v) return {st: Math.max(10, Math.min(100, +v.st || 100)), w: v.w != null ? Math.max(0, Math.min(100, +v.w)) : (v.weich ? 60 : 0)}; } catch (e) {} return {st: 100, w: 0}; })();
const radSpeichern = () => { try { localStorage.setItem('nf-studio-rad', JSON.stringify(RAD)); } catch (e) {} };
const radSanft = () => RAD.st < 100 || RAD.w > 0;
function radMaske() { const P = WZ.rPts, r = WZ.size / 2; if (!P || !P.length) return;
 const m = WZ.rm || (WZ.rm = document.createElement('canvas')); if (m.width !== FIG.W || m.height !== FIG.H) { m.width = FIG.W; m.height = FIG.H; } const x = m.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, FIG.W, FIG.H);
 const pfad = dx => { x.beginPath(); x.moveTo(P[0][0] + dx, P[0][1]); if (P.length === 1) x.lineTo(P[0][0] + dx + .01, P[0][1]); else P.slice(1).forEach(p => x.lineTo(p[0] + dx, p[1])); };
 x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#fff';
 if (RAD.w > 0) { const O = FIG.W * 3, w = RAD.w / 100; x.lineWidth = Math.max(1, r * 2 * (1 - .55 * w)); x.shadowColor = '#fff'; x.shadowBlur = Math.max(1, r * .9 * w); x.shadowOffsetX = O; pfad(-O); x.stroke(); x.shadowColor = 'transparent'; }   /* nur der weiche Schatten landet im Bild */
 else { x.lineWidth = Math.max(1, r * 2); pfad(0); x.stroke(); }
 const e = aktivCv().getContext('2d'); e.save(); e.setTransform(1, 0, 0, 1, 0, 0); e.globalCompositeOperation = 'copy'; e.drawImage(WZ.rBase, 0, 0);
 if (WZ.tool === 'stift') {   /* Stift: Maske in der Farbe einfärben und mit der Deckkraft darüberlegen */
  const t = WZ.rt || (WZ.rt = document.createElement('canvas')); if (t.width !== FIG.W || t.height !== FIG.H) { t.width = FIG.W; t.height = FIG.H; } const tx = t.getContext('2d'); tx.globalCompositeOperation = 'copy'; tx.drawImage(m, 0, 0); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = STIFT.farbe; tx.fillRect(0, 0, FIG.W, FIG.H);
  e.globalCompositeOperation = 'source-over'; e.globalAlpha = RAD.st / 100; e.drawImage(t, 0, 0); }
 else { e.globalCompositeOperation = 'destination-out'; e.globalAlpha = RAD.st / 100; e.drawImage(m, 0, 0); }
 e.restore(); }
/* Regler für Radierer und Stift: Deckkraft und Weichheit (überall gleich, data-pr) */
function pinselRegler() { return `<label class="pill sz pr" title="Deckkraft: wie stark Stift bzw. Radierer wirken">${svgI('staerke')}<input type="range" min="10" max="100" step="5" value="${RAD.st}" data-pr="st" aria-label="Deckkraft"><span class="szn" data-prn="st">${RAD.st} %</span></label><label class="pill sz pr" title="Weicher Rand: Mitte voll, zum Rand hin weicher">${svgI('weich')}<input type="range" min="0" max="100" step="5" value="${RAD.w}" data-pr="w" aria-label="Weicher Rand"><span class="szn" data-prn="w">${RAD.w} %</span></label>`; }
const WZ = {tool: 'hand', size: 14, undo: [], redo: [], zundo: [], zredo: [], ptr: new Map(), pinch: null, stroke: false, last: null};

/* Ansicht: eigene Vergrößerung statt automatisch auf den Bereich */
function viewMatrix() { return new DOMMatrix(getComputedStyle(cv).transform); }
function toFig(ev) { const r = $('stage').getBoundingClientRect(), p = viewMatrix().inverse().transformPoint(new DOMPoint(ev.clientX - r.left, ev.clientY - r.top)); return [p.x, p.y]; }
function setView(k, ox, oy) { ST.view = {k: Math.max(0.2, Math.min(12, k)), ox, oy}; cv.style.transform = `translate(${ST.view.ox}px,${ST.view.oy}px) scale(${ST.view.k})`; }

/* Quelle fürs Zurückholen: das KI-Bild an jeder Stelle (auch über der Hose oder außerhalb der Passform), nur ohne KI-Hintergrund
   und ohne gemalte Haut, damit kein heller Schleier entsteht. Gesicht und Hände bleiben geschützt. Wo die Quelle leer ist, ändert der Pinsel nichts.
   Malt man außerhalb der Passform, wächst die Passform des Entwurfs dort mit (sonst würde die Prüfung das Teil sperren). */
function quelle() {
 const V = ST.vor; if (!V || !V.genImg) return null; if (V.quelle) return V.quelle;
 if (freiOf(ST.k)) return V.quelle = kiVersetzt(freiAusKi(V.genImg, true).H.ebene);   /* freie Designs: das freigestellte KI-Bild */
 const z = zoneFor(ST.g, ST.k, ST.sub), voll = {...z, zone: mAndNot(new Uint8Array(FIG.W * FIG.H).fill(1), z.schutz || mNew())};
 const g = imageDataOf(V.genImg), H = herausloesen(ST.figData[ST.g], g, voll, {kat: ST.k, g: ST.g}), bg = H.bg, d = g.data;
 const haut = ST.k !== 'gesicht' ? hautModell(ST.figData[ST.g]) : null, sch = z.schutz;
 for (let i = 0; i < bg.length; i++) if (bg[i] || (sch && sch[i]) || (haut && haut(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]))) d[i * 4 + 3] = 0; else d[i * 4 + 3] = 255;
 const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; c.getContext('2d').putImageData(g, 0, 0); return V.quelle = kiVersetzt(c);
}
/* Wurde das Teil verschoben, wandert das KI-Bild mit (Vorlage, Zurückholen, KI-Bild-Pinsel liegen dann genau unter dem verschobenen Teil).
   V.off = Verschiebung in Figur-Pixeln, wird mit Rückgängig, Versionen und Sicherung gemerkt. */
/* V.off = [ex, ey, a]: Punkt x im KI-Bild liegt jetzt bei a·x + ex (a = Größe, seit dem Werkzeug „Größe“; ohne a = 1) */
function kiOff() { const V = ST.vor, o = V && V.off ? V.off : [0, 0]; return [o[0] || 0, o[1] || 0, o[2] || 1]; }
function kiVersetzt(c) { const [dx, dy, a] = kiOff(); if (!dx && !dy && a === 1) return c; const v = document.createElement('canvas'); v.width = FIG.W; v.height = FIG.H; const x = v.getContext('2d'); x.setTransform(a, 0, 0, a, dx, dy); x.drawImage(c, 0, 0); return v; }
function kiOffSetzen(o) { const V = ST.vor; if (!V) return; const a = kiOff(); o = [(o || [])[0] || 0, (o || [])[1] || 0, (o || [])[2] || 1]; if (a[0] === o[0] && a[1] === o[1] && a[2] === o[2]) return; V.off = o[2] === 1 ? [o[0], o[1]] : o; V.kiCv = null; V.geist = null; V.quelle = null; }
/* KI-Bild in Figurgröße (für den KI-Bild-Pinsel) und als blasse, lila getönte Vorlage, die beim Zurückholen, beim KI-Bild-Pinsel
   und beim Radieren unter dem Teil zu sehen ist: so sieht man, was man zurückmalt oder wegnimmt */
function kiBild() { const V = ST.vor; if (!V || !V.genImg) return null; if (V.kiCv) return V.kiCv; const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const [dx, dy, a] = kiOff(), x = c.getContext('2d'); x.setTransform(a, 0, 0, a, dx, dy); x.drawImage(V.genImg, 0, 0, FIG.W, FIG.H); return V.kiCv = c; }
function geist() {
 const V = ST.vor, k = kiBild(); if (!k) return null; if (V.geist) return V.geist;
 const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d'); x.drawImage(k, 0, 0);
 x.globalCompositeOperation = 'color'; x.fillStyle = '#b99cff'; x.fillRect(0, 0, FIG.W, FIG.H); x.globalCompositeOperation = 'destination-in'; x.drawImage(k, 0, 0); x.globalCompositeOperation = 'source-over'; return V.geist = c;   /* durchsichtige Stellen bleiben durchsichtig */
}
const GEIST_TOOLS = ['zurueck', 'original', 'radier'];
/* Avatar als Schnittmaske (Inaya 02.12.2026: Objekt, z. B. Haare, auf den Avatar legen; wo der Avatar liegt, fällt es weg; Pony & Co. mit „Zurückholen“ wieder hervorholen).
   Der Stand vor dem Schnitt (V.cutSrc) ist die Quelle des Pinsels „Zurückholen“ (Werkzeug 'holen'), blass lila im Hintergrund zu sehen. */
function avatarSchnitt() { const V = ST.vor, fd = ST.figData && ST.figData[ST.g]; if (!V || !fd) return toast('Erst ein Teil öffnen oder ein Objekt einfügen.'); adjFest(); snapshot();
 const e = aktivCv(), x = e.getContext('2d'), c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; c.getContext('2d').drawImage(e, 0, 0); V.cutSrc = c; V.cutGeist = null;
 const D = x.getImageData(0, 0, FIG.W, FIG.H), d = D.data, F = fd.data; let n = 0;
 for (let i = 3; i < d.length; i += 4) if (d[i] && F[i]) { const a = Math.round(d[i] * (1 - F[i] / 255)); if (a !== d[i]) { d[i] = a; n++; } }
 x.putImageData(D, 0, 0); WZ.sel = null; WZ.selMode = null; WZ.tool = 'holen'; nachBearbeiten(); paintTools(); draw();
 toast(n ? 'Wo der Avatar liegt, ist es weg. Mit „Zurückholen“ malst du Stellen wie den Pony wieder hervor.' : 'Hier lag nichts über dem Avatar.'); }
/* Zurückholen malt immer auf die Ebene vor dem Avatar (Inaya 02.12.2026: Haare nach der Schnittmaske in den Hintergrund gelegt, Pony muss trotzdem nach vorn):
   Ist „Hinterhaare/Unterlage“ gewählt, geht es aufs Teil; liegt das ganze Teil unter dem Avatar, wandert es auf die Unterlage (sieht gleich aus) und das Teil ist wieder vorn. */
function holenVorn() { const V = ST.vor; if (!V) return; let msg = '';
 if (ST.lay === 'unter' && typeof layNormal === 'function') { layNormal(); msg = 'Zurückholen malt auf die vordere Ebene (vor dem Avatar).'; }
 if (V.teilUnten && typeof layOk === 'function' && layOk()) { if (typeof verlaufWechsel === 'function') verlaufWechsel(V);
  const u = unterCv(); u.getContext('2d').drawImage(V.ebene, 0, 0); V.ebene.getContext('2d').clearRect(0, 0, FIG.W, FIG.H); V.teilUnten = false; LAYV.unter = true; V.unterBasis = null;
  msg = 'Die Haare hinter dem Avatar liegen jetzt auf der hinteren Ebene, was du zurückholst, kommt nach vorn.'; }
 if (msg) { toast(msg); if (typeof paintLay === 'function') paintLay(); } }
function geistCut() { const V = ST.vor; if (!V || !V.cutSrc) return null; if (V.cutGeist) return V.cutGeist; const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d'); x.drawImage(V.cutSrc, 0, 0);
 x.globalCompositeOperation = 'color'; x.fillStyle = '#b99cff'; x.fillRect(0, 0, FIG.W, FIG.H); x.globalCompositeOperation = 'destination-in'; x.drawImage(V.cutSrc, 0, 0); return V.cutGeist = c; }
/* KI-Bild im Hintergrund beim Radieren & Co. ein- und ausblenden (Inaya: bei Feinheiten stört es). Gemerkt auf dem Gerät. */
let GEIST_AUS = false; try { GEIST_AUS = localStorage.getItem('nf-studio-geist') === '0'; } catch (e) {}
function geistSichtbar() { return !GEIST_AUS && GEIST_TOOLS.includes(WZ.tool); }
/* Nach einem Zurückholen-Strich: Stellen außerhalb der Passform kommen zur Passform des Entwurfs dazu */
function zoneMitwachsen() {
 const V = ST.vor, p = ST.cur; if (!V || !p) return; const z = zoneFor(ST.g, ST.k, ST.sub), d = V.ebene.getContext('2d').getImageData(0, 0, FIG.W, FIG.H).data; let neu = 0;
 for (let i = 0; i < z.zone.length; i++) if (d[i * 4 + 3] && !z.zone[i] && !(z.schutz && z.schutz[i])) neu++;
 if (!neu) return; zmStart();
 for (let i = 0; i < z.zone.length; i++) if (d[i * 4 + 3] && !(z.schutz && z.schutz[i])) ZM.m[i] = 1; ZM.v++; zmSave();
}
/* Ebenen (seit 01.12.2026, ebenen.js): Pinsel arbeiten auf der gewählten Ebene (Teil oder Unterlage unter dem Avatar); Rückgängig merkt, welche */
/* Hinterhaare/Unterlage mit allen Werkzeugen (Inaya 01.12.2026): Ist die Ebene „Unterlage“ gewählt, sind die beiden Canvas getauscht (V.tausch,
   ebTausch in ebenen.js): V.ebene ist dann die Unterlage, V.unter das Teil. Alle Werkzeuge arbeiten auf V.ebene; layCv liefert immer die echte Ebene. */
const layCv = lay => { const V = ST.vor; if (lay === 'unter' && typeof layOk === 'function' && layOk()) return V.tausch ? V.ebene : unterCv(); if (lay === 'auf' && typeof layOk === 'function' && layOk()) return V.tauschA ? V.ebene : aufCv(); return V.tausch && V.unter ? V.unter : V.tauschA && V.auf ? V.auf : V.ebene; };
const aktivCv = () => ST.vor.ebene;
function snapshot() { const lay = ST.figEdit ? 'teil' : (ST.lay || 'teil'), s = layCv(lay).getContext('2d').getImageData(0, 0, FIG.W, FIG.H); s.off = kiOff().slice(); s.lay = lay; s.gi = ST.vor.genImg; WZ.undo.push(s); if (WZ.undo.length > 20) WZ.undo.shift(); WZ.redo = []; }
function stand(lay = 'teil') { if (lay === 'zwei') return {lay, a: stand('teil'), b: stand('unter')}; const s = layCv(lay).getContext('2d').getImageData(0, 0, FIG.W, FIG.H); s.off = kiOff().slice(); s.lay = lay; if (lay === 'teil') s.gi = ST.vor.genImg; return s; }
function standSetzen(s) { if (s.lay === 'zwei') { standSetzen(s.a); standSetzen(s.b); if (s.c) standSetzen(s.c); return; } layCv(s.lay || 'teil').getContext('2d').putImageData(s, 0, 0); if ('gi' in s && s.gi !== ST.vor.genImg) { const V = ST.vor; V.genImg = s.gi; V.kiCv = V.geist = V.quelle = null; } if ((s.lay || 'teil') === 'teil') kiOffSetzen(s.off); }
/* Rückgängig / Wiederholen (Wiederholen holt einen versehentlich zurückgenommenen Schritt wieder) */
function wzUndo() { if (!WZ.undo.length || !ST.vor) return; const u = WZ.undo.pop(); WZ.redo.push(stand(u.lay)); standSetzen(u); nachBearbeiten(); }
function wzRedo() { if (!WZ.redo.length || !ST.vor) return; const u = WZ.redo.pop(); WZ.undo.push(stand(u.lay)); standSetzen(u); nachBearbeiten(); }
/* Rückgängig für Passform UND Schutzfläche: je Schritt beide Masken */
function zStand() { const id = ST.cur.id; return {m: ZM.m && ZM.pid === id ? ZM.m.slice() : null, s: ZS.m && ZS.pid === id ? ZS.m.slice() : null}; }
function zMerk() { WZ.zundo.push(zStand()); if (WZ.zundo.length > 20) WZ.zundo.shift(); WZ.zredo = []; }
function zSetzen(o) { const id = ST.cur.id, a = ZS.m; ZM.pid = ZS.pid = id; ZM.m = o.m; ZS.m = o.s; ZM.v++; ZS.v++; zmSave(); if (a !== o.s) zsSave(); draw(); paintTools(); }
function zUndo() { if (!WZ.zundo.length) return; WZ.zredo.push(zStand()); zSetzen(WZ.zundo.pop()); }
function zRedo() { if (!WZ.zredo.length) return; WZ.zundo.push(zStand()); zSetzen(WZ.zredo.pop()); }
/* Füllen: Stempel-Abstand je Strich. Gesucht wird die nächste Stelle, an der ein ganzer Pinsel voll Stoff liegt, zuerst links/rechts
   (hält waagerechte Streifen und Muster gerade), dann oben/unten und schräg. Der Abstand bleibt den ganzen Strich gleich wie beim Kopierstempel. */
function fuellAbstand(p) {
 const b = WZ.base.data, W = FIG.W, H = FIG.H, R = Math.max(4, WZ.size / 2), f = ST.figData[ST.g].data;
 const voll = (cx, cy) => { let n = 0, ok = 0; for (let dy = -R; dy <= R; dy += 2) for (let dx = -R; dx <= R; dx += 2) { if (dx * dx + dy * dy > R * R) continue; const x = Math.round(cx + dx), y = Math.round(cy + dy); if (x < 0 || y < 0 || x >= W || y >= H) return false; n++; if (b[(y * W + x) * 4 + 3] > 220) ok++; } return ok >= n * .95; };
 for (let r = R + 2; r <= 160; r += 4) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]) { const cx = p[0] + dx * r, cy = p[1] + dy * r; if (voll(cx, cy)) return [Math.round(dx * r), Math.round(dy * r)]; }
 return null;
}
const WZ_EDIT = ['holen', 'vorhol', 'hinschieb', 'stift', 'pipette', 'stueck', 'anordnen', 'farbbereich', 'verschieben', 'skalieren', 'radier', 'zurueck', 'original', 'formen', 'kante', 'fuellen', 'muster', 'markieren', 'zauber', 'lasso'];
/* Musterstift (ohne KI): malt den Stoff im selben Muster weiter. Quelle = Stelle, an der der Strich beginnt (liegt sie im Stoff),
   sonst der nächste Stoff daneben. Das Studio misst, nach wie vielen Punkten sich das Muster waagerecht und senkrecht wiederholt
   (Netz, Streifen, Karos), und setzt es lückenlos und im richtigen Takt fort. Ohne erkennbare Wiederholung kachelt es ein Stück von 32 px. */
function musterStart(p) {
 const W = FIG.W, H = FIG.H, b = WZ.base.data, R = 18, voll = (cx, cy) => { let n = 0, ok = 0; for (let dy = -R; dy <= R; dy += 3) for (let dx = -R; dx <= R; dx += 3) { const x = Math.round(cx + dx), y = Math.round(cy + dy); if (x < 0 || y < 0 || x >= W || y >= H) return false; n++; if (b[(y * W + x) * 4 + 3] > 220) ok++; } return ok >= n * .9; };
 let c = null; if (voll(p[0], p[1])) c = [Math.round(p[0]), Math.round(p[1])];
 for (let r = 6; !c && r <= 200; r += 4) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]) { const cx = p[0] + dx * r, cy = p[1] + dy * r; if (voll(cx, cy)) { c = [Math.round(cx), Math.round(cy)]; break; } }
 if (!c) return null;
 const L = (x, y) => { const k = (y * W + x) * 4; return b[k + 3] > 200 ? b[k] * .3 + b[k + 1] * .59 + b[k + 2] * .11 : null; };
 const takt = (ax) => { let best = 32, bd = 1e9, d1 = null, mx = 0;
  for (let d = 2; d <= 40; d++) { let s2 = 0, n = 0; for (let v = -20; v <= 20; v += 2) for (let u = -20; u <= 20; u += 2) { const x = c[0] + u, y = c[1] + v, x2 = x + (ax ? d : 0), y2 = y + (ax ? 0 : d); if (x2 >= W || y2 >= H || x < 0 || y < 0) continue; const a = L(x, y), q = L(x2, y2); if (a == null || q == null) continue; s2 += Math.abs(a - q); n++; }
   if (!n) continue; const m = s2 / n; if (d === 2) d1 = m; mx = Math.max(mx, m); if (d >= 3 && m < bd) { bd = m; best = d; } }
  return mx > 0 && bd < mx * .6 ? best : 32; };
 const gross = t => t >= 32 ? t : t * Math.max(1, Math.round(20 / t));   /* Vielfaches des Takts (≈ 20 px): bleibt nahtlos, bringt mehr Schattierung mit */
 return {c, px: gross(takt(1)), py: gross(takt(0))};
}
function musterDab(cx, cy) {
 const M = WZ.mu; if (!M) return; const e = ST.vor.ebene.getContext('2d'), W = FIG.W, H = FIG.H, r = WZ.size / 2, {z} = wzCtx(), b = WZ.base.data;
 const x0 = Math.max(0, Math.floor(cx - r)), y0 = Math.max(0, Math.floor(cy - r)), x1 = Math.min(W, Math.ceil(cx + r)), y1 = Math.min(H, Math.ceil(cy + r)); if (x1 <= x0 || y1 <= y0) return;
 const img = e.getImageData(x0, y0, x1 - x0, y1 - y0), d = img.data, wrap = (v, P) => ((v % P) + P) % P - (P >> 1);
 for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
  const dist = Math.hypot(x - cx, y - cy); if (dist > r) continue; const gi = y * W + x; if (!z.zone[gi] || (z.schutz && z.schutz[gi])) continue;
  const sx = M.c[0] + wrap(x - M.c[0], M.px), sy = M.c[1] + wrap(y - M.c[1], M.py); if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue; const k = (sy * W + sx) * 4; if (b[k + 3] < 200) continue;
  const li = ((y - y0) * (x1 - x0) + (x - x0)) * 4, t = Math.min(1, (r - dist) / 2.5), A = d[li + 3] / 255;
  for (let ch = 0; ch < 3; ch++) d[li + ch] = d[li + ch] * A * (1 - t) / Math.max(.001, A * (1 - t) + t) + b[k + ch] * t / Math.max(.001, A * (1 - t) + t);
  d[li + 3] = Math.max(d[li + 3], 255 * t);
 }
 e.putImageData(img, x0, y0);
}
/* Zauberstab wie in Illustrator: Antippen wählt die zusammenhängende Fläche ähnlicher Farbe im Teil (keine Linie ziehen),
   weiteres Antippen fügt Flächen hinzu. Toleranz über den Regler. Danach: Auswahl entfernen, nur Auswahl behalten, Auswahl aufheben. */
WZ.sel = null; WZ.tol = 60; WZ.selMode = null; let SELB = null;
/* Auswahl sperren (Inaya 30.11.2026): mit dem Zauberstab eine Fläche wählen, dann
   „Auswahl sperren“ (WZ.selMode = 'zu'): Pinsel (Radierer, Zurückholen, KI-Bild, Kante, Füllen, Muster, Formen) ändern sie nicht, nur das drum herum;
   „Nur in der Auswahl“ ('in'): genau andersherum. Nach jedem Pinselstrich-Stück werden gesperrte Pixel aus dem Stand beim Aufsetzen zurückgesetzt. */
function selLock(x0, y0, x1, y1, pad) {
 const m = WZ.sel, b = WZ.lockBase; if (!m || !WZ.selMode || !b || !ST.vor) return;
 const W = FIG.W, H = FIG.H, ax = Math.max(0, Math.floor(Math.min(x0, x1) - pad)), ay = Math.max(0, Math.floor(Math.min(y0, y1) - pad)),
  bx = Math.min(W, Math.ceil(Math.max(x0, x1) + pad)), by = Math.min(H, Math.ceil(Math.max(y0, y1) + pad)), bw = bx - ax, bh = by - ay; if (bw <= 0 || bh <= 0) return;
 const e = ST.vor.ebene.getContext('2d'), img = e.getImageData(ax, ay, bw, bh), d = img.data, bd = b.data, zu = WZ.selMode === 'zu'; let n = 0;
 for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const gi = (y + ay) * W + x + ax; if (zu ? !m[gi] : m[gi]) continue;
  const li = (y * bw + x) * 4, k = gi * 4; if (d[li] !== bd[k] || d[li + 1] !== bd[k + 1] || d[li + 2] !== bd[k + 2] || d[li + 3] !== bd[k + 3]) { d[li] = bd[k]; d[li + 1] = bd[k + 1]; d[li + 2] = bd[k + 2]; d[li + 3] = bd[k + 3]; n++; } }
 if (n) e.putImageData(img, ax, ay);
}
const lockPad = () => WZ.tool === 'formen' ? Math.max(42, WZ.size * 3) * 1.6 + 4 : WZ.size / 2 + (WZ.tool === 'kante' || WZ.tool === 'fuellen' ? 30 : 3);
function selBild() {
 const fl = !(ST.vor && ST.vor.basis && ST.vor.adjSel); if (SELB && SELB.v === WZ.selV && SELB.fl === fl) return SELB.c;   /* beim Umfärben der Auswahl nur der Rand, damit man die Farbe sieht */
 const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d'), d = x.createImageData(FIG.W, FIG.H), m = WZ.sel, W = FIG.W;
 for (let i = 0; i < m.length; i++) { if (!m[i]) continue; const rand = !m[i - 1] || !m[i + 1] || !m[i - W] || !m[i + W]; const k = i * 4;
  if (rand) { const y = (i / W) | 0, xx = i % W, an = ((xx + y) >> 2) & 1; d.data[k] = an ? 255 : 20; d.data[k + 1] = an ? 255 : 20; d.data[k + 2] = an ? 255 : 20; d.data[k + 3] = 255; }   /* gestrichelter Rand */
  else if (fl) { d.data[k] = 80; d.data[k + 1] = 200; d.data[k + 2] = 255; d.data[k + 3] = 70; } }
 x.putImageData(d, 0, 0); SELB = {v: WZ.selV, fl, c}; return c;
}
function zauber(px, py) {
 const W = FIG.W, H = FIG.H, x0 = Math.round(px), y0 = Math.round(py); if (x0 < 0 || y0 < 0 || x0 >= W || y0 >= H) return;
 const e = ST.vor.ebene.getContext('2d').getImageData(0, 0, W, H).data, i0 = y0 * W + x0; if (e[i0 * 4 + 3] < 30) return;
 const R = e[i0 * 4], G = e[i0 * 4 + 1], B = e[i0 * 4 + 2], t2 = (WZ.tol * 2.2) ** 2, m = WZ.sel || new Uint8Array(W * H), seen = new Uint8Array(W * H), st = [i0]; seen[i0] = 1;
 while (st.length) { const i = st.pop(); m[i] = 1; const x = i % W;
  for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) { if (j < 0 || j >= W * H || seen[j]) continue; seen[j] = 1; const k = j * 4;
   if (e[k + 3] < 30) continue; const dr = e[k] - R, dg = e[k + 1] - G, db = e[k + 2] - B; if (dr * dr + dg * dg + db * db <= t2) st.push(j); } }
 WZ.sel = m; WZ.selV = (WZ.selV || 0) + 1;
}
function selAnwenden(behalten) {
 const V = ST.vor; if (!V || !WZ.sel) return; adjFest(); snapshot(); const x = V.ebene.getContext('2d'), img = x.getImageData(0, 0, FIG.W, FIG.H), d = img.data, m = WZ.sel;
 for (let i = 0; i < m.length; i++) if (behalten ? !m[i] : m[i]) d[i * 4 + 3] = 0;
 x.putImageData(img, 0, 0); WZ.sel = null; nachBearbeiten(); paintTools();
}
const WZ_ZONE = ['zplus', 'zminus', 'splus', 'sminus', 'skizze'];
/* Skizze (Passform): grober Umriss genügt. Die Striche werden etwas breiter gemacht, was sie umschließen, wird gefüllt;
   umschließen sie nichts (nur ein Bogen), gilt die Hülle um alle Striche. Das Ergebnis ist die Passform: die KI malt nur dort. */
WZ.skCv = document.createElement('canvas'); WZ.skCv.width = FIG.W; WZ.skCv.height = FIG.H; WZ.skN = 0; WZ.skP = null;
function skWeg() { WZ.skCv.getContext('2d').clearRect(0, 0, FIG.W, FIG.H); WZ.skN = 0; WZ.skP = null; }
function skDab(x0, y0, x1, y1) { const k = WZ.skCv.getContext('2d'); k.strokeStyle = '#ff5fa2'; k.lineWidth = 5; k.lineCap = k.lineJoin = 'round'; k.beginPath(); k.moveTo(x0, y0); k.lineTo(x1 + .01, y1); k.stroke(); WZ.skN++; if (WZ.skP) WZ.skP.push([x1, y1]); }
function skFlaeche() {
 const a = WZ.skCv.getContext('2d').getImageData(0, 0, FIG.W, FIG.H).data, m = mNew(); let ns = 0;
 for (let i = 0; i < m.length; i++) if (a[i * 4 + 3] > 20) { m[i] = 1; ns++; } if (!ns) return null;
 const d = mDil(m, 14), f = mFill(d); let nd = 0, nf = 0; for (let i = 0; i < m.length; i++) { nd += d[i]; nf += f[i]; }
 if (nf - nd > nd * .5) return f;                                   /* Umriss umschließt eine Fläche */
 const pts = []; for (let y = 0; y < FIG.H; y += 3) for (let x = 0; x < FIG.W; x += 3) if (m[y * FIG.W + x]) pts.push([x, y]);
 pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]); const cr = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]), lo = [], hi = [];
 for (const p of pts) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
 for (const p of pts.slice().reverse()) { while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
 const hull = lo.slice(0, -1).concat(hi.slice(0, -1)), c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d');
 x.fillStyle = '#fff'; x.beginPath(); hull.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill();
 const h = x.getImageData(0, 0, FIG.W, FIG.H).data, o = d.slice(); for (let i = 0; i < o.length; i++) if (h[i * 4 + 3] > 127) o[i] = 1; return o;
}
function skUebernehmen() { const r = skFlaeche(); if (!r) return; ZM.pid = ST.cur.id; ZM.m = r; ZM.v++; zmSave(); }
/* Für die KI: Figur mit der Skizze als zusätzliches Vorlagebild (nur Cloudflare; der Mac malt ohnehin nur in der Fläche) */
function skVorlage() {
 if (!WZ.skN || !ST.cur || ZM.pid !== ST.cur.id) return null; const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d');
 x.fillStyle = '#ebebeb'; x.fillRect(0, 0, FIG.W, FIG.H); x.drawImage(ST.fig[ST.g], 0, 0); x.drawImage(WZ.skCv, 0, 0); return c.toDataURL('image/jpeg', .9);
}
/* Markierung für „Markiertes neu zeichnen“: deckend rot auf eigener Ebene, angezeigt halb durchsichtig */
WZ.markCv = document.createElement('canvas'); WZ.markCv.width = FIG.W; WZ.markCv.height = FIG.H; WZ.markN = 0;
function markWeg() { WZ.markCv.getContext("2d").clearRect(0, 0, FIG.W, FIG.H); WZ.markN = 0; WZ.sel = null; }
function markDab(x0, y0, x1, y1) { const m = WZ.markCv.getContext('2d'); m.strokeStyle = m.fillStyle = '#ff3c5a'; m.lineWidth = WZ.size; m.lineCap = 'round'; m.beginPath(); m.moveTo(x0, y0); m.lineTo(x1 + .01, y1); m.stroke(); WZ.markN++; }
/* Eigene Passform zeichnen: Bereich + / Bereich − auf der Maske des Entwurfs (Start = jetzige Passform) */
function zoneDab(x0, y0, x1, y1) {
 const S = WZ.tool === 'splus' || WZ.tool === 'sminus'; if (S) zsStart(); else zmStart(); const M = S ? ZS.m : ZM.m;
 const r = WZ.size / 2, v = WZ.tool === 'zplus' || WZ.tool === 'splus' ? 1 : 0, L = Math.hypot(x1 - x0, y1 - y0), steps = Math.max(1, Math.ceil(L / Math.max(1, r * .4)));
 for (let s2 = 0; s2 <= steps; s2++) { const cx0 = x0 + (x1 - x0) * s2 / steps, cy0 = y0 + (y1 - y0) * s2 / steps;
  for (let y = Math.max(0, Math.floor(cy0 - r)); y < Math.min(FIG.H, Math.ceil(cy0 + r)); y++) for (let x = Math.max(0, Math.floor(cx0 - r)); x < Math.min(FIG.W, Math.ceil(cx0 + r)); x++) if ((x - cx0) ** 2 + (y - cy0) ** 2 <= r * r) M[y * FIG.W + x] = v; }
 if (S) ZS.v++; else ZM.v++;
}
/* Schutzfläche ganz aus (nichts geschützt) bzw. zurück auf den Standard */
function schutzSetzen(art) { const p = ST.cur; if (!p) return; zMerk(); ZS.pid = p.id; ZS.m = art === 'aus' ? mNew() : null; ZS.v++; zsSave(); draw(); paintTools();
 toast(art === 'aus' ? 'Schutz aus: Gesicht und Hände sind nicht mehr geschützt.' : 'Standard-Schutz wieder an.'); }
async function zoneSpeichernUnter() {
 if (!ZM.m || ZM.pid !== ST.cur.id) { zmStart(); ZM.v++; }
 const n = (prompt('Name für diese Passform:', '') || '').trim(); if (!n) return;
 const img = await STORE.saveImg(zmBild(ZM.m)), zs = ZS.m && ZS.pid === ST.cur.id ? await STORE.saveImg(zmBild(ZS.m)) : null, f = {id: uid('f'), n, g: ST.g, k: ST.k, img, zs, ts: Date.now()};
 await STORE.savePf(f); ST.pfs = [...(ST.pfs || []), f]; ST.cur.zm = img; await saveCur(true); toast('Passform „' + n + '“ gespeichert'); paintTools();
}
async function zoneWaehlen(id) {
 const p = ST.cur; if (!p) return; zMerk();
 if (id === 'std') { p.zm = null; ZM.m = null; ZM.pid = p.id; ZM.v++; }
 else if (id === 'leer') { ZM.pid = p.id; ZM.m = mNew(); ZM.v++; }
 else { const f = (ST.pfs || []).find(x => x.id === id); if (!f) return; p.zm = f.img; if (f.zs) p.zs = f.zs; await zmLoad(p); }
 await zmSave(); draw(); paintPanel();
}
/* Bereich und Figur für den laufenden Strich (einmal je Strich berechnet) */
function wzCtx() { if (!WZ.ctx) WZ.ctx = {z: zoneFor(ST.g, ST.k, ST.sub), fig: ST.figData[ST.g].data}; return WZ.ctx; }
/* Pixel-Werkzeuge auf einem Ausschnitt um (cx, cy) */
function pxDab(cx, cy, r, ddx, ddy) {
 const e = ST.vor.ebene.getContext('2d'), W = FIG.W, H = FIG.H, pad = Math.ceil(r + Math.abs(ddx) + Math.abs(ddy) + 26);
 const x0 = Math.max(0, Math.floor(cx - pad)), y0 = Math.max(0, Math.floor(cy - pad)), x1 = Math.min(W, Math.ceil(cx + pad)), y1 = Math.min(H, Math.ceil(cy + pad)), bw = x1 - x0, bh = y1 - y0;
 if (bw <= 0 || bh <= 0) return; const img = e.getImageData(x0, y0, bw, bh), d = img.data, s = new Uint8ClampedArray(d), {z, fig} = wzCtx();
 const at = (x, y) => (y * bw + x) * 4;
 for (let y = Math.max(y0, Math.floor(cy - r)); y < Math.min(y1, Math.ceil(cy + r)); y++) for (let x = Math.max(x0, Math.floor(cx - r)); x < Math.min(x1, Math.ceil(cx + r)); x++) {
  const dist = Math.hypot(x - cx, y - cy); if (dist > r) continue; const gi = y * W + x, li = at(x - x0, y - y0), fa = fig[gi * 4 + 3];
  if (WZ.tool === 'formen') {
   const t = 1 - dist / r, w = t * t * (3 - 2 * t), sx = x - ddx * w - x0, sy = y - ddy * w - y0;   /* weich: in der Mitte voll, außen gar nicht */
   const ix = Math.floor(sx), iy = Math.floor(sy), fx = sx - ix, fy = sy - iy; let R = 0, G = 0, B = 0, A = 0;
   for (const [ox, oy, k] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
    const qx = Math.min(bw - 1, Math.max(0, ix + ox)), qy = Math.min(bh - 1, Math.max(0, iy + oy)), q = at(qx, qy), a = s[q + 3] * k; R += s[q] * a; G += s[q + 1] * a; B += s[q + 2] * a; A += a; }
   if (A > 0.5) { d[li] = R / A; d[li + 1] = G / A; d[li + 2] = B / A; } d[li + 3] = A;
  } else if (WZ.tool === 'kante') { if (fa < 250) d[li + 3] = Math.min(s[li + 3], fa < 40 ? 0 : fa); }
  else if (WZ.tool === 'fuellen') {
   if (s[li + 3] > 200 || fa < 128 || !z.zone[gi]) continue;
   /* 1. echter Stoff aus dem KI-Bild an genau dieser Stelle, 2. sonst Stempel von nebenan (gleicher Abstand für den ganzen Strich) */
   const Q = WZ.qd; let k = -1, src = null;
   if (Q && Q[gi * 4 + 3] > 200) { k = gi * 4; src = Q; }
   else if (WZ.off && WZ.base) { const sx = x + WZ.off[0], sy = y + WZ.off[1]; if (sx >= 0 && sy >= 0 && sx < W && sy < H && WZ.base.data[(sy * W + sx) * 4 + 3] > 200) { k = (sy * W + sx) * 4; src = WZ.base.data; } }
   if (k < 0) continue; const t = Math.min(1, (r - dist) / 2.5);           /* weicher Pinselrand */
   d[li] = src[k]; d[li + 1] = src[k + 1]; d[li + 2] = src[k + 2]; d[li + 3] = Math.max(s[li + 3], 255 * t);
  }
  if (!z.zone[gi] || (z.schutz && z.schutz[gi])) d[li + 3] = 0;   /* nie außerhalb des Passform-Bereichs */
 }
 e.putImageData(img, x0, y0);
}
/* Formen wie bei Vektorgrafiken: Punkt (z. B. an der Kante) greifen und ziehen. Jeder Zug rechnet vom Stand beim Aufsetzen neu (nichts verschmiert),
   die Verformung läuft weich nach außen aus (Radius = 3 × Größe) und ist auf 60 % des Radius begrenzt, damit sich nichts überschlägt. */
function ziehen(p, base0, ctx0) {   /* base0/ctx0: dieselbe Verformung auf ein anderes Bild (das KI-Bild wird mitverformt) */
 const W = FIG.W, H = FIG.H, R = WZ.zR || Math.max(42, WZ.size * 3),   /* Formen: mindestens wie früher (Pinsel 14), auch wenn der Pinsel für den Radierer ganz dünn steht */ s = WZ.start, base = (base0 || WZ.base).data, mx = R * .6; let dx = p[0] - s[0], dy = p[1] - s[1]; const m = Math.hypot(dx, dy); if (m > mx) { dx *= mx / m; dy *= mx / m; }
 const pad = Math.ceil(R + mx + 2), x0 = Math.max(0, Math.floor(s[0] - pad)), y0 = Math.max(0, Math.floor(s[1] - pad)), x1 = Math.min(W, Math.ceil(s[0] + pad)), y1 = Math.min(H, Math.ceil(s[1] + pad)), bw = x1 - x0, bh = y1 - y0;
 if (bw <= 0 || bh <= 0) return; const e = ctx0 || ST.vor.ebene.getContext('2d'), img = e.createImageData(bw, bh), d = img.data, z = ctx0 ? {} : wzCtx().z, tx = s[0] + dx, ty = s[1] + dy;
 for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
  const li = ((y - y0) * bw + (x - x0)) * 4, gi = y * W + x, q = Math.hypot(x - tx, y - ty) / R, w = q < 1 ? (1 - q * q) * (1 - q * q) : 0;
  let R0 = 0, G0 = 0, B0 = 0, A0 = 0;
  if (w === 0) { const k = gi * 4; R0 = base[k]; G0 = base[k + 1]; B0 = base[k + 2]; A0 = base[k + 3]; }
  else { const sx = x - dx * w, sy = y - dy * w, ix = Math.floor(sx), iy = Math.floor(sy), fx = sx - ix, fy = sy - iy; let r = 0, g = 0, b = 0, a = 0;
   for (const [ox, oy, k] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
    const qx = Math.min(W - 1, Math.max(0, ix + ox)), qy = Math.min(H - 1, Math.max(0, iy + oy)), j = (qy * W + qx) * 4, aa = base[j + 3] * k; r += base[j] * aa; g += base[j + 1] * aa; b += base[j + 2] * aa; a += aa; }
   if (a > .5) { R0 = r / a; G0 = g / a; B0 = b / a; } A0 = a; }
  d[li] = R0; d[li + 1] = G0; d[li + 2] = B0; d[li + 3] = (z.schutz && z.schutz[gi]) ? 0 : A0;   /* nur Gesicht/Hände bleiben frei; außerhalb der Passform wächst sie danach mit (sonst schnitt Formen ein verschobenes Teil ab) */
 }
 e.putImageData(img, x0, y0);
}
/* Glatte Kante: Deckkraft weichzeichnen und über eine weiche Schwelle neu setzen. Stufen und kleine Zacken verschwinden, die Kante
   wird gleichmäßig und leicht weich (wie eine nachgezogene Kontur). schrumpf > 0 macht das Teil ringsum etwas schmaler. Nie breiter als vorher. */
function glattKante(img, r, schrumpf = 0) {
 const W = img.width, H = img.height, d = img.data, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
 const a = x.createImageData(W, H); for (let i = 3; i < d.length; i += 4) { a.data[i - 3] = a.data[i - 2] = a.data[i - 1] = 255; a.data[i] = d[i]; } x.putImageData(a, 0, 0);
 const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; const x2 = c2.getContext('2d'); x2.filter = `blur(${r}px)`; x2.drawImage(c, 0, 0);
 const b = x2.getImageData(0, 0, W, H).data, t0 = .38 + schrumpf * .1, t1 = t0 + .24;
 for (let i = 3; i < d.length; i += 4) { if (!d[i]) continue; const v = b[i] / 255, k = v <= t0 ? 0 : v >= t1 ? 1 : ((v - t0) / (t1 - t0)) ** 2 * (3 - 2 * (v - t0) / (t1 - t0)); d[i] = Math.round(d[i] * k); }
 return img;
}
/* Weißen Schleier entfernen (Inaya 30.11.2026: „alles, was ich ausschneide, am Ende automatisch säubern, z. B. weißer Schleier“):
   Helle, unbunte Punkte nahe am Rand des Teils, die deutlich heller sind als der Stoff dahinter (Reste vom hellen KI-Hintergrund),
   werden in die Stofffarbe umgerechnet und entsprechend durchsichtig (wie beim Freistellen der Grundfiguren). Weiße Teile bleiben weiß:
   ist der Stoff dahinter selbst hell, ändert sich nichts. Läuft automatisch nach jedem Entwurf/Ausschneiden und als eigenes Werkzeug. */
function saumWeg(img) {
 const W = img.width, H = img.height, N = W * H, d = img.data, D = 9, dist = new Uint8Array(N).fill(255), q = new Int32Array(N); let h = 0, t = 0, n = 0;
 for (let i = 0; i < N; i++) if (d[i * 4 + 3] < 40) { dist[i] = 0; q[t++] = i; }
 while (h < t) { const i = q[h++], v = dist[i]; if (v >= D + 4) continue; const x = i % W; for (const k of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (k >= 0 && k < N && dist[k] > v + 1) { dist[k] = v + 1; q[t++] = k; } }
 const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]], src = new Uint8ClampedArray(d), cand = new Map();
 for (let i = 0; i < N; i++) { const v = dist[i]; if (v < 1 || v > D) continue;
  const r = src[i * 4], g = src[i * 4 + 1], b = src[i * 4 + 2], le = .2126 * r + .7152 * g + .0722 * b; if (le < 90) continue;
  const x = i % W, y = (i / W) | 0; let cr = 0, cg = 0, cb = 0, cn = 0;
  for (const [dx, dy] of DIRS) for (let s = 2; s <= 12; s++) { const X = Math.round(x + dx * s), Y = Math.round(y + dy * s); if (X < 0 || Y < 0 || X >= W || Y >= H) break; const k = Y * W + X; if (dist[k] >= v + 3 && src[k * 4 + 3] > 200) { const lk = .2126 * src[k * 4] + .7152 * src[k * 4 + 1] + .0722 * src[k * 4 + 2]; if (lk > le - 30) continue; cr += src[k * 4]; cg += src[k * 4 + 1]; cb += src[k * 4 + 2]; cn++; break; } }
  if (cn < 2) continue; cr /= cn; cg /= cn; cb /= cn; const li = .2126 * cr + .7152 * cg + .0722 * cb; if (li > 190 || le < li + 30) continue;
  const tt = Math.max(0, Math.min(1, (le - li) / (245 - li)));
  /* nur echte Mischung aus Stoff und Weiß: Farbe auf der Linie Stoff → Weiß */
  if (Math.abs(r - (cr + tt * (245 - cr))) > 28 || Math.abs(g - (cg + tt * (245 - cg))) > 28 || Math.abs(b - (cb + tt * (245 - cb))) > 28) continue;
  cand.set(i, [cr, cg, cb, tt]); }
 /* nur Helles, das zusammenhängend am Rand hängt (ein Schleier); weiße Punkte im Muster etwas weiter innen bleiben */
 const ok = new Uint8Array(N); h = 0; t = 0;
 for (const i of cand.keys()) if (dist[i] <= 1) { ok[i] = 1; q[t++] = i; }
 while (h < t) { const i = q[h++], x = i % W; for (const k of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (k >= 0 && k < N && !ok[k] && cand.has(k)) { ok[k] = 1; q[t++] = k; } }
 for (let i = 0; i < N; i++) { if (!ok[i]) continue; const [cr, cg, cb, tt] = cand.get(i); d[i * 4] = cr; d[i * 4 + 1] = cg; d[i * 4 + 2] = cb; d[i * 4 + 3] = tt > .85 ? 0 : Math.round(src[i * 4 + 3] * (1 - tt)); n++; }
 return n;
}
/* Rand abtragen (Inaya 30.11.2026: „die oberste Pixelschicht wegnehmen, bis es sauber aussieht, öfter drücken nimmt mehr weg“):
   je Tipp den äußersten Pixelring des Teils weg (alles, was an Durchsichtiges grenzt), kleine Krümel weg, dann die Kante weich glätten. */
/* Weicher Rand (Inaya 02.12.2026: „nicht nur die erste Pixelschicht weg, sondern auch soft, an den letzten Pixelstellen ein bisschen ausgeblendet, verwischt“):
   die äußersten Bildpunkte laufen nach außen aus. Seit dem Nachtrag (Inaya: „viel zu viel Rand weg, nur die ersten paar Pixel“) nur noch ganz außen:
   Abstand zum Durchsichtigen 1 → 55 %, 2 → 85 %, ab 3 voll (Stufen in stufen). Es wird nur begrenzt (min),
   nie multipliziert: mehrmals anwenden blendet nicht immer weiter aus. Nicht beim Bearbeiten der Grundfigur (deren Linie bliebe sonst dünn). */
function weichRand(img, stufen = [.55, .85]) {
 if (ST.figEdit) return img; const d = img.data, W = img.width, H = img.height, N = W * H, B = stufen.length + 1, dist = new Uint8Array(N).fill(B);
 for (let i = 0; i < N; i++) if (d[i * 4 + 3] < 16) dist[i] = 0;
 for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!dist[i]) continue; let v = dist[i];   /* zwei Durchgänge, 8 Nachbarn (Abstand in Pixeln) */
  if (x > 0) v = Math.min(v, dist[i - 1] + 1); if (y > 0) { v = Math.min(v, dist[i - W] + 1); if (x > 0) v = Math.min(v, dist[i - W - 1] + 1); if (x < W - 1) v = Math.min(v, dist[i - W + 1] + 1); } dist[i] = v; }
 for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (!dist[i]) continue; let v = dist[i];
  if (x < W - 1) v = Math.min(v, dist[i + 1] + 1); if (y < H - 1) { v = Math.min(v, dist[i + W] + 1); if (x < W - 1) v = Math.min(v, dist[i + W + 1] + 1); if (x > 0) v = Math.min(v, dist[i + W - 1] + 1); } dist[i] = v; }
 for (let i = 0; i < N; i++) { const v = dist[i]; if (v && v < B) d[i * 4 + 3] = Math.min(d[i * 4 + 3], Math.round(255 * stufen[v - 1])); }
 return img;
}
/* Rand weich ausblenden (Inaya 02.12.2026: „nicht die oberste Pixelschicht abtragen, sondern ein Verlauf am Ende, wie wenn man mit dem weichen Radiergummi
   an den Kanten drüberfährt, automatisch am ganzen Teil, nur an den Außenseiten, nicht im Innenbereich“): die Form wird weichgezeichnet (Gauß, sigma) und die
   Deckkraft damit multipliziert. Außen = Durchsichtiges, das mit dem Bildrand verbunden ist; Löcher innen (z. B. Lücke unter dem Arm) zählen als gefüllt und
   bekommen keinen Verlauf. Am geraden Rand: äußerster Pixel etwa 30 %, dann 80 %, 95 %, voll. Mehrmals anwenden = weicher. */
function randVerlauf(img, sigma = 1.2) {
 if (ST.figEdit) return img; const d = img.data, W = img.width, H = img.height, N = W * H, aus = new Uint8Array(N), q = new Int32Array(N); let h = 0, t = 0;
 const leer = i => d[i * 4 + 3] < 16, rein = i => { if (!aus[i] && leer(i)) { aus[i] = 1; q[t++] = i; } };
 for (let x = 0; x < W; x++) { rein(x); rein((H - 1) * W + x); } for (let y = 0; y < H; y++) { rein(y * W); rein(y * W + W - 1); }
 while (h < t) { const i = q[h++], x = i % W; if (x > 0) rein(i - 1); if (x < W - 1) rein(i + 1); if (i >= W) rein(i - W); if (i < N - W) rein(i + W); }
 const R = Math.ceil(sigma * 3), k = []; let ks = 0; for (let j = -R; j <= R; j++) { const v = Math.exp(-j * j / (2 * sigma * sigma)); k.push(v); ks += v; } for (let j = 0; j < k.length; j++) k[j] /= ks;
 const m = new Float32Array(N), m2 = new Float32Array(N); for (let i = 0; i < N; i++) m[i] = aus[i] ? 0 : 1;
 for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let j = -R; j <= R; j++) { const xx = Math.min(W - 1, Math.max(0, x + j)); v += m[y * W + xx] * k[j + R]; } m2[y * W + x] = v; }
 for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (aus[i] || !d[i * 4 + 3]) continue; let v = 0; for (let j = -R; j <= R; j++) { const yy = Math.min(H - 1, Math.max(0, y + j)); v += m2[yy * W + x] * k[j + R]; }
  const f = Math.max(0, Math.min(1, 2 * v - 1)); if (f < 1) d[i * 4 + 3] = Math.round(d[i * 4 + 3] * f); }
 return img;
}
function randVerlaufWerkzeug() { const V = ST.vor; if (!V) return; adjFest(); snapshot(); const x = V.ebene.getContext('2d'), img = x.getImageData(0, 0, FIG.W, FIG.H);
 x.putImageData(randVerlauf(img), 0, 0); nachBearbeiten(); toast('Rand weich ausgeblendet (nur außen). Nochmal tippen = noch weicher.'); }
/* Schärfer stellen (Inaya 02.12.2026: „mit einem Knopfdruck hochskalieren, nur ein bisschen schärfer, nicht übertrieben pixelig“).
   Die Ebene bleibt 768 × FIG.H (so groß zeigt Noctibat sie). Sanftes Nachschärfen nur der Helligkeit (keine Farbsäume), Unschärfe mit Deckkraft
   gewichtet (durchsichtige Nachbarn machen den Rand nicht dunkel), feines Rauschen unter einer Schwelle bleibt, jeder Punkt höchstens ±40 heller/dunkler.
   Zwei Stufen (fein und mittel) wie bei guten Hochskalierern. Mit Auswahl nur dort. Öfter tippen = schärfer, Zurück nimmt es weg. */
function schaerfen(img, sel) {
 const W = img.width, H = img.height, N = W * H, d = img.data, pr = new Float32Array(N * 3), al = new Float32Array(N);
 for (let i = 0; i < N; i++) { const a = d[i * 4 + 3] / 255; al[i] = a; pr[i * 3] = d[i * 4] * a; pr[i * 3 + 1] = d[i * 4 + 1] * a; pr[i * 3 + 2] = d[i * 4 + 2] * a; }
 const blur = sig => { const R = Math.ceil(sig * 3), k = []; let ks = 0; for (let j = -R; j <= R; j++) { const v = Math.exp(-j * j / (2 * sig * sig)); k.push(v); ks += v; } for (let j = 0; j < k.length; j++) k[j] /= ks;
  const L = new Float32Array(N), A = new Float32Array(N), t = new Float32Array(N), ta = new Float32Array(N);
  for (let i = 0; i < N; i++) L[i] = .299 * pr[i * 3] + .587 * pr[i * 3 + 1] + .114 * pr[i * 3 + 2];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0, va = 0; for (let j = -R; j <= R; j++) { const xx = Math.min(W - 1, Math.max(0, x + j)), q = y * W + xx; v += L[q] * k[j + R]; va += al[q] * k[j + R]; } t[y * W + x] = v; ta[y * W + x] = va; }
  const o = new Float32Array(N); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0, va = 0; for (let j = -R; j <= R; j++) { const q = Math.min(H - 1, Math.max(0, y + j)) * W + x; v += t[q] * k[j + R]; va += ta[q] * k[j + R]; } o[y * W + x] = va > .001 ? v / va : 0; }
  return o; };
 const b1 = blur(1), b2 = blur(2.2);
 for (let i = 0; i < N; i++) { if (d[i * 4 + 3] < 8 || (sel && !sel[i])) continue;
  const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], l = .299 * r + .587 * g + .114 * b, t1 = l - b1[i], t2 = l - b2[i];
  const f = x => Math.abs(x) < 1.5 ? 0 : x - Math.sign(x) * 1.5;   /* Schwelle: feines Rauschen nicht verstärken */
  let dl = .9 * f(t1) + .6 * f(t2); dl = Math.max(-40, Math.min(40, dl)); if (!dl) continue;
  d[i * 4] = Math.max(0, Math.min(255, r + dl)); d[i * 4 + 1] = Math.max(0, Math.min(255, g + dl)); d[i * 4 + 2] = Math.max(0, Math.min(255, b + dl)); }
 return img;
}
function schaerfenWerkzeug() { const V = ST.vor; if (!V) return toast('Erst ein Teil öffnen oder entwerfen.'); adjFest(); snapshot();
 const x = V.ebene.getContext('2d'), img = x.getImageData(0, 0, FIG.W, FIG.H); x.putImageData(schaerfen(img, WZ.sel), 0, 0); nachBearbeiten(); draw();
 toast(WZ.sel ? 'Auswahl etwas schärfer gestellt. Nochmal tippen = noch schärfer.' : 'Etwas schärfer gestellt. Nochmal tippen = noch schärfer, Zurück nimmt es weg.'); }
function randAbtragen() {
 if (!ST.figEdit) return randVerlaufWerkzeug();   /* beim Teil: weicher Verlauf statt Abtragen; bei der Grundfigur bleibt das Abtragen */
 const V = ST.vor; if (!V) return; adjFest(); snapshot(); const x = V.ebene.getContext('2d'), img = x.getImageData(0, 0, FIG.W, FIG.H), d = img.data, W = FIG.W, N = W * FIG.H, src = new Uint8ClampedArray(d);
 let m = new Uint8Array(N); for (let i = 0; i < N; i++) m[i] = d[i * 4 + 3] >= 60 ? 1 : 0; const m0 = m.slice();
 const ero = a => { const o = a.slice(); for (let i = 0; i < N; i++) { if (!a[i]) continue; const xx = i % W; if ((xx > 0 && !a[i - 1]) || (xx < W - 1 && !a[i + 1]) || (i >= W && !a[i - W]) || (i < N - W && !a[i + W])) o[i] = 0; } return o; };
 const dil = a => { const o = a.slice(); for (let i = 0; i < N; i++) { if (a[i]) continue; const xx = i % W; if ((xx > 0 && a[i - 1]) || (xx < W - 1 && a[i + 1]) || (i >= W && a[i - W]) || (i < N - W && a[i + W])) o[i] = 1; } return o; };
 m = ero(m); let n = 0;   /* genau eine Pixelschicht weg (Inaya); schmale Träger werden nur dünner, nicht gelöscht */
 for (let i = 0; i < N; i++) { if (m[i] && m0[i]) continue; if (m0[i] || d[i * 4 + 3]) { if (!m[i]) { d[i * 4 + 3] = 0; n++; } } }
 const mm = mNew(); for (let i = 0; i < N; i++) mm[i] = d[i * 4 + 3] > 40 ? 1 : 0; const {lab, sizes} = stuecke(mm); for (let i = 0; i < N; i++) if (mm[i] && sizes[lab[i]] < 20) d[i * 4 + 3] = 0;
 x.putImageData(glattKante(img, 1, -.2), 0, 0); nachBearbeiten(); toast(n ? `Rand abgetragen (${n} Bildpunkte). Nochmal tippen nimmt mehr weg.` : 'Nichts mehr abzutragen');
}
/* Umriss sauber ausschneiden (Inaya 30.11.2026: „schön um den Gegenstand herumfahren, nichts innen drin, wie bei Adobe“):
   wie „Motiv auswählen“ bei Adobe: es zählt nur der äußere Umriss des Teils. Kerben und Zacken am Rand werden geschlossen (Schließen mit 3 px),
   lose Stücke weg (nur das Hauptstück und große Teile davon), kleine Löcher innen gefüllt (mit dem KI-Bild an der Stelle, sonst der Stoff daneben),
   große Lücken (z. B. zwischen Arm und Körper) bleiben offen, die Kante wird weich geglättet, ein weißer Schleier entfernt. */
function umrissSchnitt() {
 const V = ST.vor; if (!V) return; adjFest(); snapshot(); const W = FIG.W, H = FIG.H, N = W * H, x = V.ebene.getContext('2d'), img = x.getImageData(0, 0, W, H), d = img.data, src = new Uint8ClampedArray(d);
 let m = mNew(); for (let i = 0; i < N; i++) m[i] = d[i * 4 + 3] > 40 ? 1 : 0;
 const ki = V.genImg ? kiBild() : null, kd = ki ? ki.getContext('2d').getImageData(0, 0, W, H).data : null;
 /* „gehört nie zum Teil“: Hintergrund der KI (vom Bildrand aus), gemalte Haut, bei dunklen Teilen heller grauer Hintergrund */
 let nie = null, zgIn = null, nahHaut = null, handZ = null;
 if (kd && ST.figData[ST.g]) {
  const bgk = new Uint8Array(N), st = new Int32Array(N); let tp = 0; const kb = [kd[0], kd[1], kd[2]], nahB = i => Math.abs(kd[i * 4] - kb[0]) < 26 && Math.abs(kd[i * 4 + 1] - kb[1]) < 26 && Math.abs(kd[i * 4 + 2] - kb[2]) < 26;
  const pb = i => { if (!bgk[i] && nahB(i)) { bgk[i] = 1; st[tp++] = i; } }; for (let xx = 0; xx < W; xx++) { pb(xx); pb((H - 1) * W + xx); } for (let y = 0; y < H; y++) { pb(y * W); pb(y * W + W - 1); }
  while (tp) { const i = st[--tp], xx = i % W; if (xx > 0) pb(i - 1); if (xx < W - 1) pb(i + 1); if (i >= W) pb(i - W); if (i < N - W) pb(i + W); }
  const haut = ST.k !== 'gesicht' ? hautModell(ST.figData[ST.g]) : null, lum = i => .2126 * kd[i * 4] + .7152 * kd[i * 4 + 1] + .0722 * kd[i * 4 + 2];
  const nahBg = mDil(bgk, 10), fastBg = i => Math.abs(kd[i * 4] - kb[0]) < 12 && Math.abs(kd[i * 4 + 1] - kb[1]) < 12 && Math.abs(kd[i * 4 + 2] - kb[2]) < 12;
  /* heller grauer Rest vom KI-Hintergrund: nur direkt am Hintergrund oder fast in seiner Farbe (weiße Streifen im Stoff bleiben) */
  const fdx = ST.figData[ST.g].data, figHell = i => fdx[i * 4 + 3] < 100 || .2126 * fdx[i * 4] + .7152 * fdx[i * 4 + 1] + .0722 * fdx[i * 4 + 2] > 100;
  const hellGrau = i => (nahBg[i] || (fastBg(i) && figHell(i))) && Math.max(kd[i * 4], kd[i * 4 + 1], kd[i * 4 + 2]) - Math.min(kd[i * 4], kd[i * 4 + 1], kd[i * 4 + 2]) < 14 && lum(i) > 165;
  /* was die KI anders als die Figur gemalt hat (Rüschen, weite Ärmel, Saum) gehört dazu */
  const blur = c => { const t = document.createElement('canvas'); t.width = W; t.height = H; const tx = t.getContext('2d'); tx.filter = 'blur(1.5px)'; tx.drawImage(c, 0, 0); return tx.getImageData(0, 0, W, H).data; };
  const fc = document.createElement('canvas'); fc.width = W; fc.height = H; const fx = fc.getContext('2d'); fx.fillStyle = `rgb(${kb[0]},${kb[1]},${kb[2]})`; fx.fillRect(0, 0, W, H); fx.drawImage(ST.fig[ST.g], 0, 0);
  const A = blur(ki), B = blur(fc), zb = zoneFor(ST.g, ST.k, ST.sub).zone, zg = mDil(zb, 30), zw = mDil(zb, 90), diff = mNew(), fd0 = ST.figData[ST.g].data;
  /* weiter draußen (bis 90 px, z. B. Spitze an Ärmeln oder Saum, die über die Passform hängt) nur dort, wo die Figur Haut oder Hintergrund hat, nie auf ihrer eigenen Hose oder ihren Haaren */
  zgIn = zg; const frei = i => fd0[i * 4 + 3] < 200 || (haut && haut(fd0[i * 4], fd0[i * 4 + 1], fd0[i * 4 + 2]));
  for (let i = 0; i < N; i++) { if (!(zg[i] || (zw[i] && frei(i))) || kd[i * 4 + 3] < 200 || bgk[i] || hellGrau(i) || (haut && haut(kd[i * 4], kd[i * 4 + 1], kd[i * 4 + 2]))) continue;
   if (Math.max(Math.abs(A[i * 4] - B[i * 4]), Math.abs(A[i * 4 + 1] - B[i * 4 + 1]), Math.abs(A[i * 4 + 2] - B[i * 4 + 2])) > 48) diff[i] = 1;
   /* grauer oder weißer Stoff auf warmer Haut: Helligkeit ähnlich, aber der warme Ton der Haut ist weg */
   else if (Math.abs((A[i * 4] - A[i * 4 + 2]) - (B[i * 4] - B[i * 4 + 2])) > 12 && Math.abs((A[i * 4] + A[i * 4 + 1] + A[i * 4 + 2]) - (B[i * 4] + B[i * 4 + 1] + B[i * 4 + 2])) > 54) diff[i] = 1; }
  const dm = mDil(mErode(diff, 1), 1); for (let i = 0; i < N; i++) if (dm[i]) m[i] = 1;
  const ls = []; for (let i = 0; i < N; i += 7) if (m[i] && kd[i * 4 + 3] > 200) ls.push(lum(i)); ls.sort((a, b) => a - b); const med = ls.length ? ls[ls.length >> 1] : 255, dunkel = med < 110;
  const fd = ST.figData[ST.g].data, hautF = haut ? i => fd[i * 4 + 3] > 200 && haut(fd[i * 4], fd[i * 4 + 1], fd[i * 4 + 2]) : () => false;
  /* wo die Figur Haut hat und die KI dort fast dasselbe oder deutlich Helleres als den dunklen Stoff gemalt hat (Hals im Schatten), ist es Haut, kein Stoff */
  const gleich = i => Math.max(Math.abs(A[i * 4] - B[i * 4]), Math.abs(A[i * 4 + 1] - B[i * 4 + 1]), Math.abs(A[i * 4 + 2] - B[i * 4 + 2])) < 60 && lum(i) > 90;
  /* Linien der Figur selbst (z. B. Halslinie neben dem Kragen): dunkle Figur-Linie, die KI hat sie unverändert gelassen, daneben sichtbare Haut */
  const kh = mNew(); if (haut) for (let i = 0; i < N; i++) if (kd[i * 4 + 3] > 200 && haut(kd[i * 4], kd[i * 4 + 1], kd[i * 4 + 2])) kh[i] = 1; const fL0 = i => .2126 * fd[i * 4] + .7152 * fd[i * 4 + 1] + .0722 * fd[i * 4 + 2]; for (let i = 0; i < N; i++) if (!kh[i] && hautF(i) && gleich(i) && Math.max(Math.abs(A[i * 4] - B[i * 4]), Math.abs(A[i * 4 + 1] - B[i * 4 + 1]), Math.abs(A[i * 4 + 2] - B[i * 4 + 2])) < 30 && lum(i) < fL0(i) + 8) kh[i] = 1; const khN = mDil(kh, 6);   /* unverändert gemalte Haut (nicht heller als die Haut der Figur, sonst wäre es weißer Stoff) */
  const fLum = i => .2126 * fd[i * 4] + .7152 * fd[i * 4 + 1] + .0722 * fd[i * 4 + 2];
  const eng = i => Math.max(Math.abs(A[i * 4] - B[i * 4]), Math.abs(A[i * 4 + 1] - B[i * 4 + 1]), Math.abs(A[i * 4 + 2] - B[i * 4 + 2])) < 30;
  const figLinie = i => khN[i] && fd[i * 4 + 3] > 200 && fLum(i) < 100 && eng(i);
  /* sichtbare Haut (auch im Schatten): daneben ist alles, was deutlich heller als der dunkle Stoff und fast grau ist, keine Stoffkante */
  const sat = i => Math.max(kd[i * 4], kd[i * 4 + 1], kd[i * 4 + 2]) - Math.min(kd[i * 4], kd[i * 4 + 1], kd[i * 4 + 2]);
  /* Haut im Schatten: über Haut der Figur, fast grau, mittelhell und dunkler als die Haut der Figur (Hals unter dem Kinn, Schatten auf den Beinen) */
  const warm = i => kd[i * 4] - kd[i * 4 + 2] >= 8;   /* Haut bleibt auch im Schatten warm, grauer Stoff ist neutral */
  const schatten = i => hautF(i) && warm(i) && sat(i) < 60 && lum(i) > 85 && lum(i) < 175 && lum(i) < fLum(i) - 15;
  const vh = mNew(); for (let i = 0; i < N; i++) if (kh[i] || schatten(i) || (hautF(i) && warm(i) && sat(i) < 70 && lum(i) > 110)) vh[i] = 1; nahHaut = mDil(vh, 8);
  /* Hände: die KI malt die Finger oft an anderer Stelle als die Figur. Im Bereich der Hände gilt eine lockere Haut-Erkennung (auch Finger im Schatten), dünne Reste fallen weg */
  const Bk = BODY[ST.g]; if (Bk && Bk.handgelenk && haut) { const hz0 = mArme(Bk, Bk.handgelenk - 30, (Bk.finger || Bk.handgelenk + 120) + 30); for (let i = 0; i < N; i++) if (hz0[i] && !hautF(i)) hz0[i] = 0; handZ = mDil(hz0, 16); }   /* nur die äußeren Stücke der Figur je Zeile = Hände, nicht die Oberschenkel */
  const haut2 = haut ? hautModell(ST.figData[ST.g], 1) : null;
  nie = mNew(); for (let i = 0; i < N; i++) if (kd[i * 4 + 3] > 200 && ((handZ && handZ[i] && ((warm(i) && sat(i) < 70 && haut2(kd[i * 4], kd[i * 4 + 1], kd[i * 4 + 2])) || (((i / W) | 0) > Bk.handgelenk + 10 && ((hautF(i) && sat(i) < 60 && lum(i) >= 90 && warm(i)) || (fd[i * 4 + 3] < 100 && sat(i) < 45 && lum(i) > 60 && lum(i) < 175))))) ||   /* unter dem Handgelenk liegt die Hand der Figur oben (außer unter buntem Stoff), daneben gemalte Finger im Schatten fallen weg */ (dunkel && nahHaut[i] && warm(i) && lum(i) > med + 55 && lum(i) < 175 && sat(i) < 45) || ((hautF(i) || fd[i * 4 + 3] < 100) && warm(i) && sat(i) < 70 && haut2 && haut2(kd[i * 4], kd[i * 4 + 1], kd[i * 4 + 2])) || bgk[i] || (haut && haut(kd[i * 4], kd[i * 4 + 1], kd[i * 4 + 2])) || (dunkel && hellGrau(i)) || (nahHaut[i] && schatten(i)) || figLinie(i))) nie[i] = 1;
  for (let i = 0; i < N; i++) if (nie[i]) m[i] = 0;
 }
 m = mErode(mDil(m, 3), 3);                                           /* Kerben und Zacken am Rand schließen */
 { const o2 = mDil(mErode(m, 2), 2), o4 = zgIn ? mDil(mErode(m, 4), 4) : o2;   /* dünne Fäden und Träger-Reste weg: in der Passform bis 4 px, draußen bis 8 px (Schnüre, Linien der Hand) */
  const o3 = nahHaut ? mDil(mErode(m, 3), 3) : o2, o4h = handZ ? mDil(mErode(m, 6), 6) : o2; for (let i = 0; i < N; i++) m[i] = (zgIn && !zgIn[i]) ? o4[i] : handZ && handZ[i] ? o4h[i] : nahHaut && nahHaut[i] ? o3[i] : o2[i]; }   /* neben Haut bis 6 px (Linien am Hals), an den Händen bis 12 px (Finger) */
 { const {lab, sizes} = stuecke(m); let big = 0, bk = 0; for (let k = 1; k < sizes.length; k++) if (sizes[k] > big) { big = sizes[k]; bk = k; }
  for (let i = 0; i < N; i++) if (m[i] && lab[i] !== bk && sizes[lab[i]] < big * .12) m[i] = 0; }   /* lose Stücke weg, nur das Hauptstück und große Teile */
 let area = 0; for (let i = 0; i < N; i++) area += m[i];
 { const inv = mNew(); for (let i = 0; i < N; i++) inv[i] = m[i] ? 0 : 1; const {lab, sizes} = stuecke(inv), rand = new Set(), hz = new Map();
  for (let xx = 0; xx < W; xx++) { rand.add(lab[xx]); rand.add(lab[(H - 1) * W + xx]); } for (let y = 0; y < H; y++) { rand.add(lab[y * W]); rand.add(lab[y * W + W - 1]); }
  const max = Math.max(1500, area * .05), loch = i => inv[i] && !rand.has(lab[i]) && sizes[lab[i]] < max;
  if (nie) for (let i = 0; i < N; i++) if (loch(i)) { const h = hz.get(lab[i]) || [0, 0]; h[1]++; if (nie[i]) h[0]++; hz.set(lab[i], h); }
  for (let i = 0; i < N; i++) if (loch(i)) { const h = hz.get(lab[i]); if (h && h[0] > h[1] * .4) continue; m[i] = 1; } }   /* Löcher innen füllen (nicht, wo Haut oder Hintergrund zu sehen ist), große Lücken bleiben */
 if (nie) for (let i = 0; i < N; i++) if (nie[i] && m[i] && !(src[i * 4 + 3] > 200 && !kd)) { /* nach dem Glätten keine Haut-/Hintergrund-Punkte am Rand */ const xx = i % W; let rand2 = false; for (const k of [xx > 0 ? i - 1 : -1, xx < W - 1 ? i + 1 : -1, i - W, i + W]) if (k >= 0 && k < N && !m[k]) { rand2 = true; break; } if (rand2) m[i] = 0; }
 /* Farbe: das KI-Bild (dort ist das Teil so, wie es gemalt wurde), sonst der Stoff daneben */
 for (let i = 0; i < N; i++) { if (!m[i]) { d[i * 4 + 3] = 0; continue; }
  if (kd && kd[i * 4 + 3] > 200 && !(nie && nie[i])) { d[i * 4] = kd[i * 4]; d[i * 4 + 1] = kd[i * 4 + 1]; d[i * 4 + 2] = kd[i * 4 + 2]; d[i * 4 + 3] = 255; continue; }
  if (src[i * 4 + 3] > 200 && !(nie && nie[i])) { d[i * 4 + 3] = 255; continue; }
  const px = i % W, py = (i / W) | 0; let best = -1; for (let r = 1; r < 12 && best < 0; r++) for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, r], [r, -r], [-r, -r]]) { const X = px + dx, Y = py + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const k = Y * W + X; if (m[k] && !(nie && nie[k]) && (kd ? kd[k * 4 + 3] > 200 : src[k * 4 + 3] > 200)) { best = k; break; } }
  if (best >= 0) { const S = kd || src; d[i * 4] = S[best * 4]; d[i * 4 + 1] = S[best * 4 + 1]; d[i * 4 + 2] = S[best * 4 + 2]; d[i * 4 + 3] = 255; } else d[i * 4 + 3] = 0; }
 glattKante(img, 1.4, 0); saumWeg(img); randVerlauf(img); x.putImageData(img, 0, 0);
 V.quelle = null; zoneMitwachsen(); nachBearbeiten(); toast('Umriss sauber ausgeschnitten (so, wie die KI das Teil gemalt hat)');
}
function saumCanvas(c) { const x = c.getContext('2d'), img = x.getImageData(0, 0, c.width, c.height), n = saumWeg(img); if (n) x.putImageData(img, 0, 0); return n; }
function saumWerkzeug() { const V = ST.vor; if (!V) return; adjFest(); snapshot(); const n = saumCanvas(V.ebene); if (!n) WZ.undo.pop(); nachBearbeiten(); toast(n ? `Weißer Schleier entfernt (${n} Bildpunkte)` : 'Kein weißer Schleier gefunden'); }
/* Kanten säubern (ein Tipp, z. B. nach dem Radieren): NUR die Ränder des Teils glätten (Treppen, Zacken) und winzige lose Krümel weg.
   Nichts wird an den Körper angepasst, beschnitten oder schmaler gemacht (Inaya 30.11.2026); feine Strähnen bleiben. */
function kantenSaeubern() {
 const V = ST.vor; if (!V) return; adjFest(); snapshot();
 const x = V.ebene.getContext('2d'), img = x.getImageData(0, 0, FIG.W, FIG.H), e = img.data, m = mNew();
 for (let i = 0; i < m.length; i++) m[i] = e[i * 4 + 3] > 40 ? 1 : 0;
 const {lab, sizes} = stuecke(m); for (let i = 0; i < m.length; i++) if (m[i] && sizes[lab[i]] < 25) e[i * 4 + 3] = 0;   /* nur winzige Krümel */
 x.putImageData(randVerlauf(glattKante(img, 2.4, -.4), .9), 0, 0);                    /* deutlich glätten (keine Pixelstufen), kaum schmaler, Rand weich ausgeblendet */
 nachBearbeiten(); toast('Kanten gesäubert');
}
/* Objekt ausschneiden (ein Tipp): das, was die KI gemalt hat, als Ganzes sauber aus dem KI-Bild freistellen, wie das automatische
   Freistellen in Bild-Apps. Unabhängig von der Passform (nur Gesicht und Hände bleiben geschützt), ohne KI-Hintergrund und Haut,
   nur das Hauptstück mit allem, was daran hängt. Danach anpassen (verschieben, formen, an den Körper); die Passform wächst mit. */
async function objektAusschneiden() {
 const V = ST.vor; if (!V || !V.genImg) return toast('Dafür braucht es ein KI-Bild.');
 adjFest(); snapshot(); const z = zoneFor(ST.g, ST.k, ST.sub), voll = {...z, zone: new Uint8Array(FIG.W * FIG.H).fill(1), schutz: mNew()};   /* beim Ausschneiden alles, auch Rüschen über Hals und Händen */
 const H = herausloesen(ST.figData[ST.g], imageDataOf(V.genImg), voll, {haut: ST.k !== 'gesicht', kat: ST.k, g: ST.g}), x = H.ebene.getContext('2d'), img = x.getImageData(0, 0, FIG.W, FIG.H), e = img.data;   /* Umriss erst ohne Haut finden */
 const m = mNew(); for (let i = 0; i < m.length; i++) m[i] = e[i * 4 + 3] > 60 ? 1 : 0;
 /* Außerhalb der normalen Fläche der Ebene (z. B. Hose bei Oberteilen) zählt nur, was die KI deutlich anders gemalt hat als die Figur
    (weich verglichen, damit leicht verschoben nachgemalte Hosen nicht als Teil gelten). Über die Figur hinaus (weite Ärmel) bleibt alles. */
 const std = zoneStd(ST.g, ST.k, ST.sub).zone, fo = ST.figData[ST.g].data, weich = src => { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const k = c.getContext('2d'); k.filter = 'blur(2px)'; k.drawImage(src, 0, 0); return k.getImageData(0, 0, FIG.W, FIG.H).data; };
 const gb = weich(V.genImg), fc = document.createElement('canvas'); fc.width = FIG.W; fc.height = FIG.H; const fk = fc.getContext('2d'); fk.fillStyle = '#ebebeb'; fk.fillRect(0, 0, FIG.W, FIG.H); fk.drawImage(ST.fig[ST.g], 0, 0); const ob = weich(fc);
 const anders = i => Math.abs(gb[i * 4] - ob[i * 4]) + Math.abs(gb[i * 4 + 1] - ob[i * 4 + 1]) + Math.abs(gb[i * 4 + 2] - ob[i * 4 + 2]) > 70;
 /* außerhalb der Fläche nur flächige Unterschiede: dünne Linien und Bögen (z. B. Umriss der nachgemalten Hose) fallen weg (Öffnen mit 6 px) */
 /* Oberteile/Jacken: unterhalb der Taille gilt die normale Fläche nicht (sie reicht neben den Händen bis über die Oberschenkel);
    dort zählt nur, was flächig anders als die Figur ist (Ärmel, Bündchen) */
 const yStd = ['oberteil', 'jacke'].includes(ST.k) ? Math.round(BODY[ST.g].huefte - 6) * FIG.W : FIG.W * FIG.H, inStd = i => i < yStd && std[i];
 const raus = mNew(); for (let i = 0; i < m.length; i++) raus[i] = !inStd(i) && m[i] && (fo[i * 4 + 3] < 128 || anders(i)) ? 1 : 0;   /* auch neben der Figur: nur Flächiges */
 const rausOk = mDil(mErode(raus, 6), 6);
 /* die eigene Hose der Figur gehört nie zu einem Oberteil/einer Jacke, auch wenn die KI sie anders nachmalt (was wirklich darüber liegt: Zurückholen) */
 let hoseAlt = null; if (['oberteil', 'jacke'].includes(ST.k)) { const hz = zoneStd(ST.g, 'unterteil', 'hose').zone, hm = hautModell(ST.figData[ST.g]); hoseAlt = mNew();
  for (let i = 0; i < hoseAlt.length; i++) if (hz[i] && !inStd(i) && fo[i * 4 + 3] >= 128 && !hm(fo[i * 4], fo[i * 4 + 1], fo[i * 4 + 2])) hoseAlt[i] = 1; hoseAlt = mDil(hoseAlt, 3); }
 /* nah am Arm (bis 28 px) kommt alles mit: Rüschen und Volants entlang der Ärmel, Bündchen. Arm je Zeile aus der Figur
    (wo Hand und Oberschenkel sich berühren, gilt die Lage der Zeile darüber) */
 const armNah = (() => { const fm = figMask(ST.g, ST.figData[ST.g]), a = mNew(), B2 = BODY[ST.g]; let L = null, Rr = null;
  for (let y = Math.round(B2.achsel - 20); y < Math.min(FIG.H, B2.finger + 20); y++) { const row = y * FIG.W, sg = []; let s0 = -1;
   for (let xx = 0; xx <= FIG.W; xx++) { const on = xx < FIG.W && fm[row + xx]; if (on && s0 < 0) s0 = xx; if (!on && s0 >= 0) { if (xx - s0 > 2) sg.push([s0, xx - 1]); s0 = -1; } }
   if (sg.length >= 3) { L = sg[0]; Rr = sg[sg.length - 1]; }
   if (L) for (let xx = L[0]; xx <= L[1]; xx++) a[row + xx] = 1; if (Rr) for (let xx = Rr[0]; xx <= Rr[1]; xx++) a[row + xx] = 1; }
  return mDil(a, 28); })();
 const erlaubt = i => inStd(i) || ((rausOk[i] || armNah[i]) && !(hoseAlt && hoseAlt[i]));
 for (let i = 0; i < m.length; i++) if (m[i] && !erlaubt(i)) { m[i] = 0; e[i * 4 + 3] = 0; }
 /* nur das Objekt: das größte Stück und alles, was bis 15 px daneben liegt (einzelne Rüschen, Schleifen, Knöpfe), dazu größere Teile */
 const {lab, sizes} = stuecke(m); let gi = 0; for (let k = 1; k < sizes.length; k++) if (sizes[k] > sizes[gi] || !gi) gi = k;
 const haupt = mNew(); for (let i = 0; i < m.length; i++) if (lab[i] === gi) haupt[i] = 1; const nah = mDil(haupt, 15), mit = new Uint8Array(sizes.length);
 const amArm = new Float32Array(sizes.length); for (let i = 0; i < m.length; i++) if (m[i] && (inStd(i) || armNah[i])) amArm[lab[i]]++;
 for (let i = 0; i < m.length; i++) if (m[i] && (lab[i] === gi || sizes[lab[i]] > sizes[gi] * .1 || (nah[i] && amArm[lab[i]] >= sizes[lab[i]] * .6))) mit[lab[i]] = 1;   /* Einzelteile nur, wenn sie überwiegend am Teil bzw. Arm liegen */
 for (let i = 0; i < m.length; i++) if (m[i] && !mit[lab[i]]) { e[i * 4 + 3] = 0; m[i] = 0; }
 /* Das ganze Objekt: Umriss schließen (kleine Lücken), alles darin gehört dazu, genau so, wie die KI es gemalt hat
    (auch Stoff, der aussieht wie die Figur darunter, z. B. Schwarz auf Schwarz). Nur KI-Hintergrund, Gesicht und Hände bleiben draußen. */
 const gd = imageDataOf(V.genImg).data, sch = z.schutz;
 /* Unterhalb der Fläche, am Rumpf: liegt das Teil links und rechts am Rumpf, ist alles dazwischen Teil (z. B. schwarze Bluse auf schwarzer Hose) */
 if (['oberteil', 'kleid', 'jacke'].includes(ST.k)) { const R = rumpfGrenzen(ST.g, ST.figData[ST.g]);
  for (let y = 0; y < FIG.H; y++) { if (R.TL[y] < 0) continue; const row = y * FIG.W; let a = -1, b = -1, inStdZ = false;
   for (let xx = R.TL[y] - 8; xx <= R.TR[y] + 8; xx++) { if (inStd(row + xx)) inStdZ = true; if (m[row + xx]) { if (a < 0) a = xx; b = xx; } }
   if (inStdZ || a < 0 || b - a < (R.TR[y] - R.TL[y]) * .6 || a > R.TL[y] + 25 || b < R.TR[y] - 25) continue;   /* nur, wo das Teil fast die ganze Rumpfbreite hat */
   for (let xx = a; xx <= b; xx++) { const i = row + xx; if (!m[i] && !H.bg[i] && fo[i * 4 + 3] >= 128 && erlaubt(i)) { m[i] = 1; e[i * 4] = gd[i * 4]; e[i * 4 + 1] = gd[i * 4 + 1]; e[i * 4 + 2] = gd[i * 4 + 2]; e[i * 4 + 3] = 255; } } } }
 const innen = mFill(mErode(mDil(m, 6), 6));
 for (let i = 0; i < m.length; i++) if (innen[i] && !m[i] && !H.bg[i] && erlaubt(i)) { e[i * 4] = gd[i * 4]; e[i * 4 + 1] = gd[i * 4 + 1]; e[i * 4 + 2] = gd[i * 4 + 2]; e[i * 4 + 3] = 255; }
 x.putImageData(img, 0, 0);
 /* KEIN aussenSauber hier: das schneidet eng anliegende Teile an der Linie der Figur ab (Rüschen außen am Ärmel fielen weg) */
 { const m2 = mNew(), d2 = x.getImageData(0, 0, FIG.W, FIG.H), e2 = d2.data;                     /* helle, fast farblose Streifen, die von außen hereinragen */
  for (let i = 0; i < m2.length; i++) { const r = e2[i * 4], g2 = e2[i * 4 + 1], b = e2[i * 4 + 2]; if (e2[i * 4 + 3] > 60 && Math.max(r, g2, b) - Math.min(r, g2, b) < 22 && (r + g2 + b) / 3 > 170) m2[i] = 1; }
  const {lab: l2, sizes: s2} = stuecke(m2), rand = new Uint8Array(s2.length);
  for (let i = 0; i < m2.length; i++) if (m2[i]) { const xx = i % FIG.W; for (const j of [xx > 0 ? i - 1 : -1, xx < FIG.W - 1 ? i + 1 : -1, i - FIG.W, i + FIG.W]) if (j >= 0 && j < m2.length && e2[j * 4 + 3] < 20) rand[l2[i]] = 1; }
  for (let i = 0; i < m2.length; i++) if (m2[i] && rand[l2[i]] && s2[l2[i]] > 15) e2[i * 4 + 3] = 0;
  const m3 = mNew(); for (let i = 0; i < m3.length; i++) m3[i] = e2[i * 4 + 3] > 40 ? 1 : 0; const {lab: l3, sizes: s3} = stuecke(m3);   /* Krümel weg */
  for (let i = 0; i < m3.length; i++) if (m3[i] && s3[l3[i]] < 80) e2[i * 4 + 3] = 0;
  x.putImageData(glattKante(d2, 1.4, -1), 0, 0); }                     /* automatisch gesäubert: glatte Kante, nichts schmaler */
 /* Feinschnitt mit Segment Anything (wie das Freistellen in Bild-Apps): die grobe Erkennung oben liefert die Punkte „gehört dazu“,
    Gesicht, Haut, die eigene Hose und der Hintergrund die Punkte „gehört nicht dazu“. Klappt das nicht, bleibt die grobe Erkennung. */
 try { if (window.SAM) { toast('KI schneidet das Objekt aus … (beim ersten Mal lädt das Modell, etwas Geduld)'); const sm = await samSchnitt(V, x, H.bg); if (sm) { x.clearRect(0, 0, FIG.W, FIG.H); x.drawImage(sm, 0, 0); } } }
 catch (err) { console.warn('SAM', err); toast('Feinschnitt nicht möglich, grob ausgeschnitten.'); }
 const ex = V.ebene.getContext('2d'); ex.clearRect(0, 0, FIG.W, FIG.H); ex.drawImage(H.ebene, 0, 0); saumCanvas(V.ebene); V.quelle = null; if (!V.tausch && !V.tauschA) kiOffSetzen([0, 0]);   /* frisch ausgeschnitten = wieder an der Stelle des KI-Bilds */
 zoneMitwachsen(); nachBearbeiten(); toast('Objekt aus dem KI-Bild ausgeschnitten. Jetzt verschieben, formen oder „An den Körper“.');
}
/* Punkte für Segment Anything aus der groben Erkennung bestimmen und das Objekt fein ausschneiden. Gibt ein Canvas mit dem Objekt zurück. */
async function samSchnitt(V, grobCtx, bg) {
 const W = FIG.W, H = FIG.H, N = W * H, B = BODY[ST.g], F = B.gesicht, gd = imageDataOf(V.genImg), g = gd.data;
 const grob = grobCtx.getImageData(0, 0, W, H).data, ref = mNew(); for (let i = 0; i < N; i++) ref[i] = grob[i * 4 + 3] > 40 ? 1 : 0;
 const kern = mErode(ref, 10), weit = mDil(ref, 25), fo = ST.figData[ST.g].data;
 const verteilt = (m, n, raster) => { const c = []; for (let y = raster / 2; y < H; y += raster) for (let x = raster / 2; x < W; x += raster) if (m[(y | 0) * W + (x | 0)]) c.push([x | 0, y | 0]);
  if (c.length <= n) return c; const r = []; for (let k = 0; k < n; k++) r.push(c[Math.floor(k * c.length / n)]); return r; };
 const pos = verteilt(kern, 10, 36); if (pos.length < 2) return null;
 /* „gehört nicht dazu“: Gesicht, Haut der Figur neben dem Teil, die eigene Hose (bei Oberteilen), Hintergrund */
 const neg = [], add = (x, y) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H && !ref[y * W + x]) neg.push([x, y]); };
 if (ST.k !== 'gesicht') add(F.cx, F.cy + F.ry * .2);
 if (['oberteil', 'jacke'].includes(ST.k)) { add(B.cx, (B.huefte + B.schritt) / 2 + 10); add(B.cx - 45, B.schritt + 40); add(B.cx + 45, B.schritt + 40); }
 if (ST.k === 'haare') { add(B.cx, B.halsAnsatz + 30); add(B.cx - 90, B.schulter + 20); add(B.cx + 90, B.schulter + 20); }
 const hm = hautModell(ST.figData[ST.g]), haut = mNew(); for (let i = 0; i < N; i++) if (!weit[i] && fo[i * 4 + 3] > 200 && hm(g[i * 4], g[i * 4 + 1], g[i * 4 + 2])) haut[i] = 1;
 neg.push(...verteilt(haut, 4, 48)); add(12, 12); add(W - 12, H - 12);
 const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(V.genImg, 0, 0, W, H);
 const sm = await window.SAM.maske(c, pos, neg, ref);
 /* Objekt = Maske des Modells (ohne reinen KI-Hintergrund), Krümel weg, glatte Kante */
 /* Modell nur zum Ergänzen: die grobe Erkennung bleibt ganz (das kleine Modell lässt sonst Streifen und Löcher), dazu Ränder und Rüschen,
    die das Modell bis 20 px daneben erkennt */
 const nahe = mDil(ref, 20), m = mNew(); for (let i = 0; i < N; i++) m[i] = ref[i] || (sm[i] && nahe[i] && !bg[i]) ? 1 : 0;
 /* Haut, die die KI gemalt hat (Ausschnitt, durch Netz), gehört nicht zum Teil: dort scheint die Figur durch */
 if (ST.k !== 'gesicht') { const hm2 = hautModell(ST.figData[ST.g]), hs = mNew(); for (let i = 0; i < N; i++) if (m[i] && hm2(g[i * 4], g[i * 4 + 1], g[i * 4 + 2])) hs[i] = 1;
  const {lab: hl, sizes: hz} = stuecke(hs); for (let i = 0; i < N; i++) if (hs[i] && hz[hl[i]] >= 60) m[i] = 0;   /* nur größere Hautflächen, helle Stoffe behalten ihre Lichter */
  const netz = mNew(); for (let i = 0; i < N; i++) if (hs[i] && hz[hl[i]] < 60) netz[i] = 1;   /* winzige Hautpunkte = Netz-Löcher: auch weg, wenn sie dicht stehen */
  const dicht = mDil(mErode(mDil(netz, 2), 4), 2); for (let i = 0; i < N; i++) if (netz[i] && dicht[i]) m[i] = 0; }
 const {lab, sizes} = stuecke(m), gross = Math.max(...sizes.slice(1), 0); for (let i = 0; i < N; i++) if (m[i] && sizes[lab[i]] < Math.max(80, gross * .01)) m[i] = 0;
 const out = document.createElement('canvas'); out.width = W; out.height = H; const ox = out.getContext('2d'), od = ox.createImageData(W, H);
 for (let i = 0; i < N; i++) if (m[i]) { const q = ref[i] ? grob : g; od.data[i * 4] = q[i * 4]; od.data[i * 4 + 1] = q[i * 4 + 1]; od.data[i * 4 + 2] = q[i * 4 + 2]; od.data[i * 4 + 3] = ref[i] ? Math.max(200, grob[i * 4 + 3]) : 255; }
 ox.putImageData(glattKante(od, 1.2, -1), 0, 0); return out;
}
/* Vektorpunkte: sichtbare Griffe auf dem Rand des Teils (etwa alle 45 px). Einen Griff greifen und ziehen verformt das Teil weich
   um diesen Punkt (gleiche Verformung wie „Formen“, Wirkungsbereich 70 px), danach werden die Griffe neu auf den Rand gesetzt. */
function punkteBerechnen() {
 const V = ST.vor; WZ.pts = []; if (!V) return; const W = FIG.W, H = FIG.H, d = V.ebene.getContext('2d').getImageData(0, 0, W, H).data, a = i => d[i * 4 + 3] > 128;
 const rand = []; for (let y = 1; y < H - 1; y += 2) for (let x = 1; x < W - 1; x += 2) { const i = y * W + x; if (a(i) && (!a(i - 1) || !a(i + 1) || !a(i - W) || !a(i + W))) rand.push([x, y]); }
 const D = 45 * 45; for (const q of rand) { if (WZ.pts.every(r => (r[0] - q[0]) ** 2 + (r[1] - q[1]) ** 2 >= D)) WZ.pts.push(q); if (WZ.pts.length >= 90) break; }
}
function punkteMalen(cx) {
 if (WZ.tool !== 'punkte' || !ST.vor || ST.zone) return; if (!WZ.pts) punkteBerechnen(); const k = viewMatrix().a || 1, r = 7 / k;
 cx.save(); cx.lineWidth = 2 / k; for (const [x, y] of WZ.pts) { cx.beginPath(); cx.arc(x, y, r, 0, Math.PI * 2); cx.fillStyle = '#fff'; cx.fill(); cx.strokeStyle = '#7a3fd1'; cx.stroke(); } cx.restore();
}
/* Ganzes Teil an den Körper: alles, was über die Linie der Figur hinausragt, fällt weg (weiche Kante wie die Figur) */
function anKoerper() {
 const V = ST.vor; if (!V) return; adjFest(); snapshot(); const x = V.ebene.getContext('2d'), img = x.getImageData(0, 0, FIG.W, FIG.H), d = img.data, f = ST.figData[ST.g].data;
 for (let i = 0; i < FIG.W * FIG.H; i++) { const fa = f[i * 4 + 3]; if (fa < 250) d[i * 4 + 3] = Math.min(d[i * 4 + 3], fa < 40 ? 0 : fa); }
 x.putImageData(img, 0, 0); nachBearbeiten(); paintTools();
}
function dab(x0, y0, x1, y1) {
 if (WZ.tool === 'schminke' && typeof smkDab === 'function') return smkDab(x0, y0, x1, y1);
 if (WZ.tool === 'farbstift' || WZ.tool === 'farbradier') return farbDab(x0, y0, x1, y1);
 if (WZ.tool === 'markieren') return markDab(x0, y0, x1, y1);
 if (WZ.tool === 'muster') { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(L / Math.max(1, WZ.size * .2))); for (let i = 0; i <= n; i++) musterDab(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); return; }
 if (WZ_ZONE.includes(WZ.tool)) return zoneDab(x0, y0, x1, y1);
 if (['kante', 'fuellen'].includes(WZ.tool)) {
  const r = WZ.size / 2, L = Math.hypot(x1 - x0, y1 - y0), steps = Math.max(1, Math.ceil(L / Math.max(1, r * 0.35)));
  for (let s = 1; s <= steps; s++) pxDab(x0 + (x1 - x0) * s / steps, y0 + (y1 - y0) * s / steps, r, 0, 0);
  return;
 }
 if ((WZ.tool === 'radier' || WZ.tool === 'stift') && WZ.rBase) { const P = WZ.rPts; if (!P.length || P[P.length - 1][0] !== x1 || P[P.length - 1][1] !== y1) P.push([x1, y1]); return radMaske(); }
 if (WZ.tool === 'vorhol' || WZ.tool === 'hinschieb') return ebenePinsel(x0, y0, x1, y1);
 const e = aktivCv().getContext('2d'), r = WZ.size / 2, steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (r * 0.35)));
 for (let s = 0; s <= steps; s++) {
  const x = x0 + (x1 - x0) * s / steps, y = y0 + (y1 - y0) * s / steps;
  e.save(); e.beginPath(); if (r < 2) { const q = Math.max(1, Math.round(2 * r)); e.rect(Math.round(x - q / 2), Math.round(y - q / 2), q, q); } else e.arc(x, y, r, 0, Math.PI * 2); e.clip();   /* kleine Pinsel pixelgenau, ohne halbdurchsichtigen Rand */
  if (WZ.tool === 'radier') { e.globalCompositeOperation = 'destination-out'; e.fillStyle = '#000'; e.fillRect(x - r, y - r, 2 * r, 2 * r); }
  else if (WZ.tool === 'stift') { e.fillStyle = STIFT.farbe; e.fillRect(x - r - 1, y - r - 1, 2 * r + 2, 2 * r + 2); }   /* Stift: deckend in der gewählten Farbe */
  else if (WZ.tool === 'zurueck') { const q = quelle(); if (q) e.drawImage(q, x - r, y - r, 2 * r, 2 * r, x - r, y - r, 2 * r, 2 * r); }
  else if (WZ.tool === 'holen') { const q = ST.vor.cutSrc; if (q) e.drawImage(q, x - r, y - r, 2 * r, 2 * r, x - r, y - r, 2 * r, 2 * r); }   /* Stand vor der Schnittmaske */
  else if (WZ.tool === 'original') { const q = kiPinselQuelle(); if (q) e.drawImage(q, x - r, y - r, 2 * r, 2 * r, x - r, y - r, 2 * r, 2 * r); }   /* alles genau wie im KI-Bild */   /* nur Stoff darüberlegen, nichts löschen */
  e.restore();
 }
}
/* Nach vorn holen / Nach hinten schieben (Inaya 03.12.2026: „das Werkzeug, um die hinteren Haare nach vorne zu holen, klappt nur oben, nicht an den Sachen, die schon hinten liegen“):
   der Pinsel nimmt genau das, was auf der hinteren Ebene (Hinterhaare/Unterlage) liegt, und legt es an derselben Stelle auf die vordere Ebene (Teil), bzw. umgekehrt.
   Nach vorn geholtes liegt unter dem, was vorn schon ist; nach hinten Geschobenes liegt über dem bisherigen Hinterhaar. Zurück nimmt beide Ebenen auf einmal zurück. */
function ebenePinsel(x0, y0, x1, y1) {
 /* Ein Strich = eine Maske (Inaya 03.12.2026: „warum bildet sich da so ein unordentlicher weißer Schleier?“: Stempel für Stempel blieben an jedem Stempelrand
    halbdurchsichtige Ringe vorn, durch die die Haut schien). Jetzt wird aus dem Stand beim Aufsetzen neu gerechnet: verschoben = alt × Maske, bleibt = alt × (1 − Maske). */
 const W = FIG.W, H = FIG.H, vorn = layCv('teil'), hint = layCv('unter'), hin = WZ.tool === 'hinschieb', von = hin ? vorn : hint, nach = hin ? hint : vorn;
 const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
 if (!WZ.ebB) { const bv = mk(), bn = mk(); bv.getContext('2d').drawImage(von, 0, 0); bn.getContext('2d').drawImage(nach, 0, 0); WZ.ebB = {bv, bn, m: mk()}; }
 const B = WZ.ebB, r = Math.max(1, WZ.size / 2), mx = B.m.getContext('2d');
 mx.save(); mx.strokeStyle = mx.fillStyle = '#000'; mx.lineWidth = 2 * r; mx.lineCap = 'round'; mx.beginPath(); mx.moveTo(x0, y0); mx.lineTo(x1 + (x0 === x1 && y0 === y1 ? .01 : 0), y1); mx.stroke(); mx.restore();
 const bx = Math.max(0, Math.floor(Math.min(x0, x1) - r - 2)), by = Math.max(0, Math.floor(Math.min(y0, y1) - r - 2)), bw = Math.min(W, Math.ceil(Math.max(x0, x1) + r + 2)) - bx, bh = Math.min(H, Math.ceil(Math.max(y0, y1) + r + 2)) - by; if (bw <= 0 || bh <= 0) return;
 /* je Pixel so geteilt, dass vorn über hinten wieder genau das Original ergibt (kein durchsichtiger Saum am Strichrand) */
 if (!B.dv) { B.dv = B.bv.getContext('2d').getImageData(0, 0, W, H).data; B.dn = B.bn.getContext('2d').getImageData(0, 0, W, H).data; }
 const md = mx.getImageData(bx, by, bw, bh).data, en = nach.getContext('2d'), ev = von.getContext('2d'), N = en.createImageData(bw, bh), V2 = ev.createImageData(bw, bh), nd = N.data, vd = V2.data;
 for (let yy = 0; yy < bh; yy++) for (let xx = 0; xx < bw; xx++) { const k = (yy * bw + xx) * 4, g = ((by + yy) * W + bx + xx) * 4, m = md[k + 3] / 255, a = B.dv[g + 3] / 255, b = B.dn[g + 3] / 255;
  for (let q = 0; q < 3; q++) { vd[k + q] = B.dv[g + q]; } if (!m || !a) { for (let q = 0; q < 4; q++) nd[k + q] = B.dn[g + q]; vd[k + 3] = B.dv[g + 3]; continue; }
  let rest, mov; if (!hin) { mov = a * m; rest = mov >= 1 ? 0 : (a - mov) / (1 - mov); } else { rest = a * (1 - m); mov = rest >= 1 ? 0 : (a - rest) / (1 - rest); }
  vd[k + 3] = Math.round(rest * 255);
  /* bewegter Teil zur bestehenden Ebene: nach vorn unter das, was vorn schon liegt; nach hinten über das bisherige Hinterhaar */
  const top = hin ? mov : b, bot = hin ? b : mov, oa = top + bot * (1 - top); if (oa <= 0) { nd[k + 3] = 0; continue; }
  for (let q = 0; q < 3; q++) { const ct = hin ? B.dv[g + q] : B.dn[g + q], cb = hin ? B.dn[g + q] : B.dv[g + q]; nd[k + q] = Math.round((ct * top + cb * bot * (1 - top)) / oa); } nd[k + 3] = Math.round(oa * 255); }
 en.putImageData(N, bx, by); ev.putImageData(V2, bx, by);
 if (typeof LAYV === 'object') { LAYV.teil = true; LAYV.unter = true; } }
function nachBearbeiten() { if (ST.figEdit) { draw(); paintTools(); return; } if (typeof sicherungBald === 'function') sicherungBald(); if (WZ.tool === 'punkte' && WZ.stroke !== 'punkt') WZ.pts = null;
 const z = zoneFor(ST.g, ST.k, ST.sub); ST.vor.basis = null; ST.vor.rand = 0;
 ST.vor.checks = pruefe(ST.fig[ST.g], typeof teilEb === 'function' ? teilEb(ST.vor) : ST.vor.ebene, z, ST.k); ST.show = ST.vor.ebene; draw(); paintPanel();
}

/* Anpassen: Farbe (Farbton, Sättigung, Helligkeit, Umfärben auf eine Farbe), Lage (verschieben, Größe) und Rand.
   Alles wird vom Stand vor dem Anpassen (basis) neu berechnet, also beliebig oft änderbar; ein Pinselstrich übernimmt den Stand fest.
   Am Ende wird immer auf den Passform-Bereich beschnitten. */
const ADJ0 = {h: 0, s: 100, b: 100, tint: '', dx: 0, dy: 0, sc: 100, rand: 0, op: 100};   /* op = Deckkraft des ganzen Teils (Inaya 01.12.2026) */
function rgb2hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
 if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h, s, l]; }
function hsl2rgb(h, s, l) { if (!s) return [l * 255, l * 255, l * 255]; const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255]; }
/* Farbe eines Bildpunkts nach „Anpassen“ (auch für den Farbstift) */
function adjPx(r0, g0, b0, A, th) { let [h, s2, l] = rgb2hsl(r0, g0, b0);
 if (th) { h = th[0]; s2 = th[1] * Math.min(1, 0.35 + s2); l = Math.min(1, l * (0.55 + th[2])); }      /* Umfärben: Licht und Schatten bleiben, Farbe neu */
 h = (h + A.h / 360 + 1) % 1; s2 = Math.min(1, s2 * A.s / 100); l = Math.min(1, l * A.b / 100); return hsl2rgb(h, s2, l); }
function adjAktiv(a) { return a && Object.keys(ADJ0).some(k => a[k] !== ADJ0[k]); }
function adjAnwenden() {
 const V = ST.vor; if (!V) return; const A = V.adj = {...ADJ0, ...(V.adj || {})}, x = V.ebene.getContext('2d');
 if (!V.basis) { snapshot(); V.basis = x.getImageData(0, 0, FIG.W, FIG.H); V.adjSel = WZ.sel ? WZ.sel.slice() : null; V.adjSig = adjSig(); V.kiAdj = V.genImg && !ST.figEdit && !V.tausch && !V.tauschA ? (() => { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; c.getContext('2d').drawImage(kiBild(), 0, 0); return c; })() : null; }
 const z = zoneFor(ST.g, ST.k, ST.sub), N = FIG.W * FIG.H;
 /* Lage: Basis verschoben und skaliert um die Mitte des Bereichs */
 /* Farbe (seit 02.12.2026 vor der Lage, auf dem Stand vor dem Anpassen: so passt die Auswahl genau; mit Auswahl nur dort, Inaya: „nur bestimmte Stellen einfärben“) */
 const bd = new ImageData(new Uint8ClampedArray(V.basis.data), FIG.W, FIG.H), d0 = bd.data, M = V.adjSel;
 const tint = A.tint ? [parseInt(A.tint.slice(1, 3), 16), parseInt(A.tint.slice(3, 5), 16), parseInt(A.tint.slice(5, 7), 16)] : null, th = tint ? rgb2hsl(...tint) : null;
 if (tint || A.h || A.s !== 100 || A.b !== 100) for (let i = 0; i < N; i++) { if (!d0[i * 4 + 3] || (M && !M[i])) continue;
  const [r, g, b] = adjPx(d0[i * 4], d0[i * 4 + 1], d0[i * 4 + 2], A, th); d0[i * 4] = r; d0[i * 4 + 1] = g; d0[i * 4 + 2] = b; }
 const bc = document.createElement('canvas'); bc.width = FIG.W; bc.height = FIG.H; bc.getContext('2d').putImageData(bd, 0, 0);
 const tc = document.createElement('canvas'); tc.width = FIG.W; tc.height = FIG.H; const t = tc.getContext('2d'), bx = z.box || {x0: 0, y0: 0, x1: FIG.W, y1: FIG.H}, mx = (bx.x0 + bx.x1) / 2, my = (bx.y0 + bx.y1) / 2, k = A.sc / 100;
 t.translate(mx + A.dx, my + A.dy); t.scale(k, k); t.translate(-mx, -my); t.drawImage(bc, 0, 0);
 if (V.kiAdj) {   /* KI-Bild wandert und wächst mit (Inaya 01.12.2026: „egal was ich bearbeite, der richtige Hintergrund soll da sein“) */
  let K = V.kiAdj; if (A.dx || A.dy || k !== 1) { K = document.createElement('canvas'); K.width = FIG.W; K.height = FIG.H; const kx = K.getContext('2d'); kx.fillStyle = '#e0e0e0'; kx.fillRect(0, 0, FIG.W, FIG.H); kx.imageSmoothingQuality = 'high'; kx.translate(mx + A.dx, my + A.dy); kx.scale(k, k); kx.translate(-mx, -my); kx.drawImage(V.kiAdj, 0, 0); }
  V.genImg = K; V.off = null; V.kiCv = K; V.geist = V.quelle = null; V.kiId = null; V.hgM = null; }
 const img = t.getImageData(0, 0, FIG.W, FIG.H), d = img.data;
 /* Rand und Bereich */
 if (A.rand) glattKante(img, 1.2 + A.rand * .9, A.rand);           /* Rand: glatt schmaler und weicher, ohne Stufen */
 if (A.op !== 100) for (let i = 0; i < N; i++) d[i * 4 + 3] = Math.round(d[i * 4 + 3] * A.op / 100);
 if (A.dx || A.dy || k !== 1) for (let i = 0; i < N; i++) if (!z.zone[i]) d[i * 4 + 3] = 0;   /* nur beim Verschieben/Größe beschneiden: Farbe ändern löscht nie Stoff außerhalb der Passform (02.12.2026) */
 x.putImageData(img, 0, 0);
 V.checks = pruefe(ST.fig[ST.g], V.ebene, z, ST.k); ST.show = V.ebene; draw();
}
/* Pinselstrich nach dem Anpassen: aktuellen Stand fest übernehmen */
function adjFest() { const V = ST.vor; if (V && V.basis) { const A = V.adj || {};
  if (A.tint || A.h || (A.s ?? 100) !== 100 || (A.b ?? 100) !== 100) { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; c.getContext('2d').putImageData(V.basis, 0, 0); V.farbBasisAdj = c; V.farbLetzt = {art: 'adj', A: {h: A.h || 0, s: A.s ?? 100, b: A.b ?? 100, tint: A.tint || ''}, sel: V.adjSel || null}; }   /* für Farbstift/Farbradierer */
  V.basis = null; V.kiAdj = null; V.adjSel = null; V.adj = {...ADJ0}; adjSync(); } }
/* Kennung der Auswahl: ändert sie sich während des Anpassens, wird der bisherige Stand übernommen und neu angefangen */
function adjSig() { return WZ.sel ? 'v' + (WZ.selV || 0) : '-'; }
/* alle Regler „Anpassen“ (rechts im Entwurf und in der Ebenen-Leiste) auf den jetzigen Stand */
function adjSync(skip) { const A = {...ADJ0, ...((ST.vor && ST.vor.adj) || {})}, U = {h: '°', rand: ' px', dx: ' px', dy: ' px'};
 document.querySelectorAll('input[data-adj]').forEach(i => { if (i === skip) return; const k = i.dataset.adj; if (k === 'tint') { if (A.tint) i.value = A.tint; } else i.value = A[k]; });
 document.querySelectorAll('[data-adjv]').forEach(n => { const k = n.dataset.adjv; n.textContent = A[k] + (U[k] || ' %'); }); }
function randSetzen(n) { const V = ST.vor; if (!V) return; V.adj = {...ADJ0, ...(V.adj || {}), rand: n}; adjAnwenden(); }

/* Teil verschieben (Inaya 30.11.2026: nach dem Verschieben und Formen verrutschte das Teil bzw. wurde abgeschnitten).
   Ohne Auswahl wandert das ganze Teil, das KI-Bild wandert mit (kiOffSetzen), sodass Vorlage, Zurückholen und KI-Bild-Pinsel genau
   darunter liegen. Mit Zauberstab-Auswahl wandert nur die ausgewählte Stelle, der Rest bleibt liegen, die Auswahl wandert mit.
   Nichts wird auf die alte Passform beschnitten (nur Gesicht/Hände bleiben frei), die Passform wächst stattdessen mit. */
function moveStart() {
 const e = ST.vor.ebene, mk = () => { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; return c; };
 WZ.moveBase = mk(); WZ.moveRest = null; WZ.moveSel = WZ.sel ? WZ.sel.slice() : null; WZ.unterBase = null; aufMitStart(WZ.moveSel);
 if (!WZ.moveSel) { WZ.moveBase.getContext('2d').drawImage(e, 0, 0);
  /* ganzes Teil: Hinterhaare/Unterlage wandern mit (Inaya 01.12.2026, nach dem Übertragen zurechtrücken); Rückgängig nimmt beide Ebenen zurück */
  const V = ST.vor; if (ST.lay !== 'unter' && ST.lay !== 'auf' && V.unter && typeof cvLeer === 'function' && !cvLeer(V.unter)) { WZ.unterBase = mk(); WZ.unterBase.getContext('2d').drawImage(V.unter, 0, 0);
   const t = WZ.undo[WZ.undo.length - 1]; if (t && (t.lay || 'teil') === 'teil') WZ.undo[WZ.undo.length - 1] = {lay: 'zwei', a: t, b: stand('unter')}; }
  return; }
 const src = e.getContext('2d').getImageData(0, 0, FIG.W, FIG.H), a = new ImageData(new Uint8ClampedArray(src.data), FIG.W, FIG.H), b = new ImageData(new Uint8ClampedArray(src.data), FIG.W, FIG.H), m = WZ.moveSel;
 for (let i = 0; i < m.length; i++) if (m[i]) b.data[i * 4 + 3] = 0; else a.data[i * 4 + 3] = 0;
 WZ.moveBase.getContext('2d').putImageData(a, 0, 0); WZ.moveRest = mk(); WZ.moveRest.getContext('2d').putImageData(b, 0, 0);
}
/* Aufsatz (z. B. Nieten, Färbe-Markierung) wandert mit, wenn das Teil verschoben, vergrößert oder gedreht wird (v1214, Inaya: „dass sich die Auflage mit den Markierungen perfekt mit verschiebt“).
   Ganzes Teil: der ganze Aufsatz; mit Auswahl nur der Aufsatz an dieser Stelle (Auswahl + 12 px). Rückgängig nimmt Teil, Unterlage und Aufsatz zusammen zurück. */
function aufMitStart(sel) { WZ.aufP = WZ.aufR = null; const V = ST.vor; if (!V || V.tausch || V.tauschA || ST.lay === 'unter' || ST.lay === 'auf' || !V.auf || typeof cvLeer !== 'function' || cvLeer(V.auf)) return;
 const mk = () => { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; return c; }; WZ.aufP = mk(); WZ.aufP.getContext('2d').drawImage(V.auf, 0, 0);
 if (sel) { const r = typeof haarMorph === 'function' ? haarMorph(sel, 12, 'dil') : sel, px = WZ.aufP.getContext('2d'), a = px.getImageData(0, 0, FIG.W, FIG.H), b = new ImageData(new Uint8ClampedArray(a.data), FIG.W, FIG.H);
  for (let i = 0; i < r.length; i++) if (r[i]) b.data[i * 4 + 3] = 0; else a.data[i * 4 + 3] = 0; px.putImageData(a, 0, 0); WZ.aufR = mk(); WZ.aufR.getContext('2d').putImageData(b, 0, 0); }
 const t = WZ.undo[WZ.undo.length - 1]; if (t && (t.lay || 'teil') === 'teil') WZ.undo[WZ.undo.length - 1] = {lay: 'zwei', a: t, b: stand('unter'), c: stand('auf')}; }
function aufMit(M) { if (!WZ.aufP || !ST.vor || !ST.vor.auf) return; const x = ST.vor.auf.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, FIG.W, FIG.H); if (WZ.aufR) x.drawImage(WZ.aufR, 0, 0);
 x.imageSmoothingQuality = 'high'; x.setTransform(...M); x.drawImage(WZ.aufP, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0); }
function moveD() { return [Math.round(WZ.last[0] - WZ.start[0]), Math.round(WZ.last[1] - WZ.start[1])]; }
function moveMalen() { const x = ST.vor.ebene.getContext('2d'), [dx, dy] = moveD(); aufMit([1, 0, 0, 1, dx, dy]); x.clearRect(0, 0, FIG.W, FIG.H); if (WZ.moveRest) x.drawImage(WZ.moveRest, 0, 0); x.drawImage(WZ.moveBase, dx, dy);
 if (WZ.unterBase && ST.vor.unter) { const u = ST.vor.unter.getContext('2d'); u.clearRect(0, 0, FIG.W, FIG.H); u.drawImage(WZ.unterBase, dx, dy); } }
function moveEnde() {
 moveMalen(); const [dx, dy] = moveD(), x = ST.vor.ebene.getContext('2d'), z = zoneFor(ST.g, ST.k, ST.sub);
 if (z.schutz) { const img = x.getImageData(0, 0, FIG.W, FIG.H); let n = 0; for (let i = 0; i < z.schutz.length; i++) if (z.schutz[i] && img.data[i * 4 + 3]) { img.data[i * 4 + 3] = 0; n++; } if (n) x.putImageData(img, 0, 0); }
 if (WZ.moveSel) {                                                 /* Auswahl wandert mit */
  if (dx || dy) kiStueck(WZ.moveSel, x2 => x2.translate(dx, dy));   /* das KI-Bild an dieser Stelle wandert mit */
  WZ.sel = selAusBild(x2 => x2.drawImage(WZ.moveBase, dx, dy)); WZ.selV = (WZ.selV || 0) + 1;   /* genau das verschobene Stück, auch der weiche Rand */
 } else if ((dx || dy) && !ST.vor.tausch && !ST.vor.tauschA) { const o = kiOff(); kiOffSetzen([o[0] + dx, o[1] + dy, o[2]]); }
 WZ.moveBase = null; WZ.moveRest = null; WZ.moveSel = null; WZ.aufP = WZ.aufR = null; if (ST.vor) ST.vor.quelle = null; zoneMitwachsen();
}
/* Größe (Inaya 30.11.2026: „das Objekt, z. B. einen Rock, größer oder kleiner machen“): Werkzeug „Größe“ wählen und im Bild ziehen,
   nach rechts oder oben = größer, nach links oder unten = kleiner (25 % bis 400 %), um die Mitte des Teils. Mit Zauberstab-Auswahl nur die
   ausgewählte Stelle (Auswahl wächst mit). Ganzes Teil: das KI-Bild wächst mit (V.off[2]), damit Zurückholen & Co. passen. */
function scaleStart(ev) {
 moveStart(); const W = FIG.W, H = FIG.H, d = WZ.moveBase.getContext('2d').getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
 for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
 if (x1 < 0) return false; WZ.scC = [(x0 + x1) / 2, (y0 + y1) / 2]; WZ.scBox = [x0, y0, x1, y1]; WZ.sc0 = [ev.clientX, ev.clientY]; WZ.scS = 1; return true;
}
function scaleMalen() { const x = ST.vor.ebene.getContext('2d'), s = WZ.scS, [cx, cy] = WZ.scC; aufMit([s, 0, 0, s, cx * (1 - s), cy * (1 - s)]); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, FIG.W, FIG.H); if (WZ.moveRest) x.drawImage(WZ.moveRest, 0, 0);
 x.imageSmoothingQuality = 'high'; x.setTransform(s, 0, 0, s, cx * (1 - s), cy * (1 - s)); x.drawImage(WZ.moveBase, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0);
 if (WZ.unterBase && ST.vor.unter) { const u = ST.vor.unter.getContext('2d'); u.setTransform(1, 0, 0, 1, 0, 0); u.clearRect(0, 0, FIG.W, FIG.H); u.imageSmoothingQuality = 'high'; u.setTransform(s, 0, 0, s, cx * (1 - s), cy * (1 - s)); u.drawImage(WZ.unterBase, 0, 0); u.setTransform(1, 0, 0, 1, 0, 0); } }
function scaleEnde() {
 scaleMalen(); const s = WZ.scS, [cx, cy] = WZ.scC, x = ST.vor.ebene.getContext('2d'), z = zoneFor(ST.g, ST.k, ST.sub);
 if (z.schutz) { const img = x.getImageData(0, 0, FIG.W, FIG.H); let n = 0; for (let i = 0; i < z.schutz.length; i++) if (z.schutz[i] && img.data[i * 4 + 3]) { img.data[i * 4 + 3] = 0; n++; } if (n) x.putImageData(img, 0, 0); }
 if (WZ.moveSel) {                                                 /* Auswahl wächst mit */
  if (s !== 1) kiStueck(WZ.moveSel, x2 => x2.setTransform(s, 0, 0, s, cx * (1 - s), cy * (1 - s)));
  WZ.sel = selAusBild(x2 => { x2.imageSmoothingQuality = 'high'; x2.setTransform(s, 0, 0, s, cx * (1 - s), cy * (1 - s)); x2.drawImage(WZ.moveBase, 0, 0); }); WZ.selV = (WZ.selV || 0) + 1;
 } else if (s !== 1 && !ST.vor.tausch && !ST.vor.tauschA) { const o = kiOff(); kiOffSetzen([s * o[0] + cx * (1 - s), s * o[1] + cy * (1 - s), s * o[2]]); }
 WZ.moveBase = null; WZ.moveRest = null; WZ.moveSel = null; WZ.aufP = WZ.aufR = null; if (ST.vor) ST.vor.quelle = null; zoneMitwachsen(); toast(`Größe ${Math.round(s * 100)} %`);
}

/* Lasso, Duplizieren, Spiegeln (Inaya 01.12.2026: „Artikel auswählen, duplizieren und spiegeln, damit ich z. B. nur ein Auge ausschneiden muss
   und es dann auf das andere Auge anpassen kann“).
   Lasso: Umriss ziehen, das Eingekreiste (nur, wo das Teil etwas hat) wird ausgewählt; weiteres Lasso bzw. Zauberstab fügt hinzu.
   Alles auswählen: das ganze Teil. Duplizieren: Kopie der Auswahl daneben, die Kopie ist danach ausgewählt (mit Verschieben/Größe anpassen).
   Spiegeln: Auswahl (ohne Auswahl das ganze Teil) an Ort und Stelle waagerecht spiegeln.
   Auf die andere Seite: gespiegelte Kopie auf die andere Körper- bzw. Gesichtshälfte (Mitte aus BODY), ideal für Augen, Ohrringe, Ärmel-Details. */
const SEITE_GESICHT = ['gesicht', 'haare', 'kopf', 'schmuck'];
function selBox(m) { const W = FIG.W; let x0 = W, y0 = FIG.H, x1 = -1, y1 = -1; for (let i = 0; i < m.length; i++) if (m[i]) { const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return x1 < 0 ? null : [x0, y0, x1, y1]; }
function lassoEnde() {
 const P = WZ.lasP; WZ.lasP = null; if (!P || P.length < 3 || !ST.vor) { draw(); return; }
 const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d'); x.beginPath(); x.moveTo(P[0][0], P[0][1]); P.slice(1).forEach(p => x.lineTo(p[0], p[1])); x.closePath(); x.fill();
 const L = x.getImageData(0, 0, FIG.W, FIG.H).data, e = ST.vor.ebene.getContext('2d').getImageData(0, 0, FIG.W, FIG.H).data, m = WZ.sel || new Uint8Array(FIG.W * FIG.H); let n = 0;
 for (let i = 0; i < m.length; i++) if (L[i * 4 + 3] > 127 && e[i * 4 + 3] > 10) { m[i] = 1; n++; }
 if (!n && !WZ.sel) { toast('Im eingekreisten Bereich ist nichts vom Teil.'); draw(); return; }
 WZ.sel = m; WZ.selV = (WZ.selV || 0) + 1; draw(); paintTools(); toast('Ausgewählt. Jetzt duplizieren, spiegeln, verschieben oder auf die andere Seite.');
}
function selAlles() { const V = ST.vor; if (!V) return; const e = V.ebene.getContext('2d').getImageData(0, 0, FIG.W, FIG.H).data, m = new Uint8Array(FIG.W * FIG.H); let n = 0;
 for (let i = 0; i < m.length; i++) if (e[i * 4 + 3] > 10) { m[i] = 1; n++; } if (!n) return toast('Das Teil ist leer.'); WZ.sel = m; WZ.selV = (WZ.selV || 0) + 1; draw(); paintTools(); }
/* Pixel der Maske m aus dem Bild d holen, mit f(x, y) → [x', y'] an die neue Stelle setzen; weg = an der alten Stelle löschen */
function selUmsetzen(m, f, weg) {
 const W = FIG.W, H = FIG.H, x = ST.vor.ebene.getContext('2d'), img = x.getImageData(0, 0, W, H), d = img.data, src = new Uint8ClampedArray(d), n2 = new Uint8Array(W * H);
 if (weg) for (let i = 0; i < m.length; i++) if (m[i]) d[i * 4 + 3] = 0;
 for (let i = 0; i < m.length; i++) { if (!m[i]) continue; const [X, Y] = f(i % W, (i / W) | 0); if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X, a = src[i * 4 + 3] / 255, b = 1 - a, k = j * 4, s = i * 4;
  const ao = a + d[k + 3] / 255 * b; if (ao > 0) for (let c = 0; c < 3; c++) d[k + c] = (src[s + c] * a + d[k + c] * (d[k + 3] / 255) * b) / ao; d[k + 3] = ao * 255; n2[j] = 1; }
 x.putImageData(img, 0, 0); WZ.sel = n2; WZ.selV = (WZ.selV || 0) + 1; ST.vor.quelle = null;
 kiStueckPx(m, f, weg);   /* KI-Bild an dieser Stelle genauso umsetzen */
}
function selDuplizieren() {
 const V = ST.vor; if (!V || !WZ.sel) return toast('Erst etwas auswählen: Lasso, Zauberstab oder „Alles auswählen“.'); const b = selBox(WZ.sel); if (!b) return;
 adjFest(); snapshot(); const w = b[2] - b[0] + 1; let dx = w + 12; if (b[2] + dx >= FIG.W) dx = -dx; if (b[0] + dx < 0) dx = 24;
 selUmsetzen(WZ.sel, (x, y) => [x + dx, y], false); zoneMitwachsen(); WZ.tool = 'verschieben'; nachBearbeiten(); paintTools(); toast('Dupliziert. Die Kopie ist ausgewählt und lässt sich verschieben.');
}
function selSpiegeln() {
 const V = ST.vor; if (!V) return; const ganz = !WZ.sel; if (ganz) { selAlles(); if (!WZ.sel) return; }
 const b = selBox(WZ.sel); if (!b) return; adjFest(); snapshot(); const s = b[0] + b[2];
 selUmsetzen(WZ.sel, (x, y) => [s - x, y], true); if (ganz) { WZ.sel = null; WZ.selMode = null; } zoneMitwachsen(); nachBearbeiten(); paintTools(); toast('Gespiegelt');
}
function selAndereSeite() {
 const V = ST.vor; if (!V || !WZ.sel) return toast('Erst etwas auswählen, z. B. ein Auge mit dem Lasso einkreisen.');
 const B = BODY[ST.g], mitte = SEITE_GESICHT.includes(ST.k) ? B.gesicht.cx : B.cx, s = Math.round(mitte * 2);
 adjFest(); snapshot(); selUmsetzen(WZ.sel, (x, y) => [s - x, y], false); zoneMitwachsen(); WZ.tool = 'verschieben'; nachBearbeiten(); paintTools();
 toast('Gespiegelte Kopie auf der anderen Seite. Sie ist ausgewählt: mit Verschieben und Größe genau anpassen.');
}
function lassoMalen(cx) { const P = WZ.lasP; if (!P || P.length < 2) return; const k = viewMatrix().a || 1; cx.save(); cx.lineWidth = 2.2 / k; cx.setLineDash([7 / k, 5 / k]);
 cx.beginPath(); cx.moveTo(P[0][0], P[0][1]); P.slice(1).forEach(p => cx.lineTo(p[0], p[1])); cx.strokeStyle = '#ffffff'; cx.stroke(); cx.lineDashOffset = 6 / k; cx.strokeStyle = '#141218'; cx.stroke(); cx.restore(); }

/* ---------- Zeiger ---------- */
const stage = $('stage');
stage.addEventListener('pointerdown', ev => {
 if (ev.target.closest('.tools,.stagebar,.raum,.lay,#stageL,#stageM,input,button,label,select')) return;   /* Knöpfe und Regler im Bild (auch Pinselgröße oben mittig, Zurück/Vor) nicht als Malstrich werten */
 WZ.ptr.set(ev.pointerId, {x: ev.clientX, y: ev.clientY}); stage.setPointerCapture(ev.pointerId);
 if (WZ.ptr.size === 2) {                                         /* zwei Finger: zoomen und verschieben */
  if (WZ.stroke === 'lasso') { WZ.stroke = false; WZ.lasP = null; } WZ.rBase = null; WZ.rPts = null;
  if (WZ.stroke && WZ.undo.length) { standSetzen(WZ.undo.pop()); WZ.stroke = false; WZ.moveBase = WZ.moveRest = WZ.moveSel = null; draw(); }
  const [a, b] = [...WZ.ptr.values()], m = viewMatrix(); WZ.pinch = {d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, k: m.a, ox: m.e, oy: m.f}; return;
 }
 if (WZ.ptr.size > 1) return;
 if (ST.zone && ST.cur && WZ.tool === 'skizze' && !ST.roh) { zMerk(); WZ.stroke = 'skizze'; const p = toFig(ev); WZ.last = p; WZ.skP = [p]; skDab(p[0], p[1], p[0], p[1]); draw(); return; }
 if (ST.zone && ST.cur && WZ_ZONE.includes(WZ.tool) && !ST.roh) { zMerk(); WZ.stroke = 'zone'; const p = toFig(ev); WZ.last = p; zoneDab(p[0], p[1], p[0], p[1]); draw(); return; }
 const edit = ST.vor && !ST.roh && !ST.zone && WZ_EDIT.includes(WZ.tool);
 if (edit && WZ.tool === 'punkte') { const p = toFig(ev), k = viewMatrix().a || 1; if (!WZ.pts) punkteBerechnen(); let bi = -1, bd = (22 / k) ** 2;
  WZ.pts.forEach((q, i) => { const dd = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; if (dd < bd) { bd = dd; bi = i; } });
  if (bi >= 0) { adjFest(); snapshot(); WZ.stroke = 'punkt'; WZ.pIdx = bi; WZ.start = WZ.pts[bi].slice(); WZ.last = p; WZ.zR = 70; WZ.base = ST.vor.ebene.getContext('2d').getImageData(0, 0, FIG.W, FIG.H); return; }
  const m = viewMatrix(); WZ.pan = {x: ev.clientX, y: ev.clientY, ox: m.e, oy: m.f, k: m.a}; WZ.panPunkte = true; return; }
 if (edit && WZ.tool === 'skalieren') { adjFest(); snapshot(); if (!scaleStart(ev)) { WZ.undo.pop(); WZ.moveBase = WZ.moveRest = WZ.moveSel = null; return toast('Hier ist nichts zum Vergrößern.'); } WZ.stroke = 'scale'; return; }
 if (edit && WZ.tool === 'verschieben') { adjFest(); snapshot(); WZ.stroke = 'move'; const p = toFig(ev); WZ.start = p; WZ.last = p; moveStart(); return; }
 if (edit && WZ.tool === 'pipette') { const p = toFig(ev); pipette(p[0], p[1]); return; }
 if (edit && WZ.tool === 'stueck') { const p = toFig(ev); if (stueck(p[0], p[1])) { WZ.tool = 'anordnen'; rahmenKurz(); toast('Stück ausgewählt: jetzt ziehen = verschieben, Ecke = größer/kleiner, Seitenmitte = verzerren. Weitere Stücke: nochmal „Stück wählen“.'); } draw(); paintTools(); return; }
 if (edit && WZ.tool === 'farbbereich') { const p = toFig(ev); if (farbbereich(p[0], p[1])) toast('Alle Stellen in dieser Farbe sind ausgewählt. Jetzt einen Farbpunkt antippen: nur diese Stellen werden umgefärbt.'); draw(); paintTools(); return; }
 if (edit && WZ.tool === 'anordnen') { const p = toFig(ev), ecke = WZ.sel && rahmenAn() && anordnenEcke(p);
  const seite = !ecke && WZ.sel && rahmenAn() ? anordnenSeite(p) : null;
  if (seite) { adjFest(); snapshot(); moveStart(); WZ.stB = selBox(WZ.sel); WZ.stS = seite; WZ.scM = [1, 0, 0, 1, 0, 0]; WZ.stroke = 'stretch'; return; }
  if (!ecke && WZ.sel && rahmenAn() && drehTreffer(p)) { adjFest(); snapshot(); moveStart(); const b = selBox(WZ.sel); WZ.roC = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; WZ.roA0 = Math.atan2(p[1] - WZ.roC[1], p[0] - WZ.roC[0]); WZ.roA = 0; WZ.stroke = 'rot2'; return; }
  if (!ecke && !(WZ.sel && selTreffer(p))) { if (!stueckAn(p)) { WZ.sel = null; WZ.selMode = null; draw(); paintTools(); const m = viewMatrix(); WZ.pan = {x: ev.clientX, y: ev.clientY, ox: m.e, oy: m.f, k: m.a}; WZ.panPunkte = true; return; } rahmenKurz(); paintTools(); }   /* anderes Stück antippen = dieses wählen, ins Leere = Auswahl weg (Inaya 01.12.2026) */
  adjFest(); snapshot(); WZ.start = p; WZ.last = p;
  if (ecke && eckFrei()) { moveStart(); const b = selBox(WZ.sel); WZ.qB = b; WZ.qI = anordnenEckeI(p); WZ.qQ = [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]]; WZ.stroke = 'quad'; return; }
  if (ecke) { moveStart(); const b = selBox(WZ.sel); WZ.scC = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; WZ.scD0 = Math.max(8, Math.hypot(p[0] - WZ.scC[0], p[1] - WZ.scC[1])); WZ.scS = 1; WZ.stroke = 'scale2'; return; }
  WZ.stroke = 'move'; moveStart(); return; }
 if (edit && WZ.tool === 'zauber') { const p = toFig(ev); zauber(p[0], p[1]); draw(); paintTools(); return; }
 if (edit && WZ.tool === 'lasso') { WZ.stroke = 'lasso'; WZ.lasP = [toFig(ev)]; draw(); return; }
 if (edit && WZ.tool === 'markieren') { WZ.stroke = 'mark'; const p = toFig(ev); WZ.last = p; markDab(p[0], p[1], p[0], p[1]); draw(); return; }
 if (edit && WZ.tool === 'holen') holenVorn();
 if (edit) { adjFest(); if ((WZ.tool === 'vorhol' || WZ.tool === 'hinschieb') && typeof vlPush === 'function') { vlPush(stand('zwei')); WZ.ebB = null; } else snapshot(); WZ.lockBase = WZ.sel && WZ.selMode ? (WZ.undo[WZ.undo.length - 1] || {}).img : null; WZ.stroke = true; WZ.ctx = null; const p = toFig(ev); WZ.last = p;
  WZ.rBase = null; WZ.rPts = null; if ((WZ.tool === 'radier' || WZ.tool === 'stift') && radSanft()) { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; c.getContext('2d').drawImage(aktivCv(), 0, 0); WZ.rBase = c; WZ.rPts = []; }
  if (WZ.tool === 'formen') { WZ.start = p; WZ.base = ST.vor.ebene.getContext('2d').getImageData(0, 0, FIG.W, FIG.H); }
  else { if ((WZ.tool === 'farbstift' || WZ.tool === 'farbradier') && !farbStart()) { WZ.stroke = false; WZ.undo.pop(); draw(); return; }
   if (WZ.tool === 'muster') { WZ.base = ST.vor.ebene.getContext('2d').getImageData(0, 0, FIG.W, FIG.H); WZ.mu = musterStart(p); if (!WZ.mu) toast('Kein Stoff in der Nähe: beginne den Strich im Teil.'); }
   if (WZ.tool === 'fuellen') { WZ.base = ST.vor.ebene.getContext('2d').getImageData(0, 0, FIG.W, FIG.H); WZ.off = fuellAbstand(p); const q = quelle(); WZ.qd = q ? q.getContext('2d').getImageData(0, 0, FIG.W, FIG.H).data : null; } dab(p[0], p[1], p[0], p[1]); selLock(p[0], p[1], p[0], p[1], lockPad()); } draw(); }
 else { const m = viewMatrix(); WZ.pan = {x: ev.clientX, y: ev.clientY, ox: m.e, oy: m.f, k: m.a}; WZ.tap = WZ.tool === 'hand' ? {x: ev.clientX, y: ev.clientY, t: Date.now(), p: toFig(ev)} : null; }
});
stage.addEventListener('pointermove', ev => {
 if (!WZ.ptr.has(ev.pointerId)) return; WZ.ptr.set(ev.pointerId, {x: ev.clientX, y: ev.clientY});
 if (WZ.pinch && WZ.ptr.size === 2) {
  const [a, b] = [...WZ.ptr.values()], P = WZ.pinch, r = stage.getBoundingClientRect(), d = Math.hypot(a.x - b.x, a.y - b.y), k = P.k * d / P.d;
  const cx0 = P.cx - r.left, cy0 = P.cy - r.top, cx1 = (a.x + b.x) / 2 - r.left, cy1 = (a.y + b.y) / 2 - r.top;
  setView(k, cx1 - (cx0 - P.ox) * (k / P.k), cy1 - (cy0 - P.oy) * (k / P.k)); return;
 }
 if (WZ.stroke === 'punkt') { WZ.last = toFig(ev); if (!WZ.raf) WZ.raf = requestAnimationFrame(() => { WZ.raf = 0; ziehen(WZ.last); const s0 = WZ.start, R = WZ.zR * .6; let dx = WZ.last[0] - s0[0], dy = WZ.last[1] - s0[1]; const m = Math.hypot(dx, dy); if (m > R) { dx *= R / m; dy *= R / m; } WZ.pts[WZ.pIdx] = [s0[0] + dx, s0[1] + dy]; draw(); }); return; }
 if (WZ.pan && WZ.panPunkte && !WZ.nachPinch) { setView(WZ.pan.k, WZ.pan.ox + ev.clientX - WZ.pan.x, WZ.pan.oy + ev.clientY - WZ.pan.y); return; }
 if (WZ.stroke === 'rot2') { const p = toFig(ev); let a = Math.atan2(p[1] - WZ.roC[1], p[0] - WZ.roC[0]) - WZ.roA0; const q = Math.PI / 2, n = Math.round(a / q); if (Math.abs(a - n * q) < .05) a = n * q; WZ.roA = a; if (!WZ.raf) WZ.raf = requestAnimationFrame(() => { WZ.raf = 0; rotMalen(); draw(); }); return; }
 if (WZ.stroke === 'quad') { WZ.qQ[WZ.qI] = toFig(ev); if (!WZ.raf) WZ.raf = requestAnimationFrame(() => { WZ.raf = 0; quadMalen(); draw(); }); return; }
 if (WZ.stroke === 'stretch') { WZ.scM = streckM(toFig(ev)); if (!WZ.raf) WZ.raf = requestAnimationFrame(() => { WZ.raf = 0; trMalen(WZ.scM); draw(); }); return; }
 if (WZ.stroke === 'scale2') { const p = toFig(ev); WZ.scS = Math.max(.15, Math.min(6, Math.hypot(p[0] - WZ.scC[0], p[1] - WZ.scC[1]) / WZ.scD0)); if (!WZ.raf) WZ.raf = requestAnimationFrame(() => { WZ.raf = 0; scaleMalen(); draw(); }); return; }
 if (WZ.stroke === 'scale') { WZ.scS = Math.max(.25, Math.min(4, Math.exp(((ev.clientX - WZ.sc0[0]) - (ev.clientY - WZ.sc0[1])) / 260))); if (!WZ.raf) WZ.raf = requestAnimationFrame(() => { WZ.raf = 0; scaleMalen(); draw(); $('zinfo').textContent = `Größe ${Math.round(WZ.scS * 100)} % (nach rechts/oben größer, nach links/unten kleiner)`; }); return; }
 if (WZ.stroke === 'lasso') { const p = toFig(ev), q = WZ.lasP[WZ.lasP.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 2) WZ.lasP.push(p); if (!WZ.raf) WZ.raf = requestAnimationFrame(() => { WZ.raf = 0; draw(); }); return; }
 if (WZ.stroke === 'move') { WZ.last = toFig(ev); if (!WZ.raf) WZ.raf = requestAnimationFrame(() => { WZ.raf = 0; moveMalen(); draw(); }); return; }
 if (WZ.stroke === 'skizze') { const p = toFig(ev); skDab(WZ.last[0], WZ.last[1], p[0], p[1]); WZ.last = p; if (!WZ.raf) WZ.raf = requestAnimationFrame(() => { WZ.raf = 0; draw(); }); return; }
 if (WZ.stroke === 'zone' || WZ.stroke === 'mark') { const p = toFig(ev); dab(WZ.last[0], WZ.last[1], p[0], p[1]); WZ.last = p; if (!WZ.raf) WZ.raf = requestAnimationFrame(() => { WZ.raf = 0; draw(); }); return; }
 if (WZ.stroke) { const p = toFig(ev); if (WZ.tool === 'formen') { if (!WZ.raf) WZ.raf = requestAnimationFrame(() => { WZ.raf = 0; ziehen(WZ.last); selLock(WZ.start[0], WZ.start[1], WZ.start[0], WZ.start[1], lockPad()); draw(); }); } else { dab(WZ.last[0], WZ.last[1], p[0], p[1]); selLock(WZ.last[0], WZ.last[1], p[0], p[1], lockPad()); draw(); } WZ.last = p; return; }
 if (WZ.pan && WZ.tool === 'hand' && !WZ.nachPinch) { setView(WZ.pan.k, WZ.pan.ox + ev.clientX - WZ.pan.x, WZ.pan.oy + ev.clientY - WZ.pan.y); }
});
const ende = ev => {
 WZ.ptr.delete(ev.pointerId); if (WZ.ptr.size < 2 && WZ.pinch) { WZ.pinch = null; WZ.pan = null; WZ.nachPinch = true; }   /* der übrige Finger verschiebt nicht mehr (sonst sprang die Ansicht zurück) */
 if (WZ.ptr.size) return; WZ.nachPinch = false;
 { const t = WZ.tap; WZ.tap = null; if (t && WZ.tool === 'hand' && !WZ.pinch && Math.hypot(ev.clientX - t.x, ev.clientY - t.y) < 8 && Date.now() - t.t < 500) objektTipp(t.p); }   /* Ansicht: ein Objekt kurz antippen = auswählen und bearbeiten */
 WZ.pan = null; WZ.rBase = null; WZ.rPts = null; WZ.ebB = null; if (WZ.tool === 'fuellen' || WZ.tool === 'muster') { WZ.base = null; WZ.qd = null; WZ.off = null; WZ.mu = null; }
 WZ.panPunkte = false;
 if (WZ.stroke === 'punkt') { if (WZ.raf) { cancelAnimationFrame(WZ.raf); WZ.raf = 0; } ziehen(WZ.last); WZ.base = null; WZ.zR = 0; WZ.stroke = false; if (ST.vor) ST.vor.quelle = null; punkteBerechnen(); nachBearbeiten(); return; }
 if (WZ.stroke === 'lasso') { if (WZ.raf) { cancelAnimationFrame(WZ.raf); WZ.raf = 0; } WZ.stroke = false; lassoEnde(); return; }
 if (WZ.tool === 'anordnen' && (WZ.stroke === 'move' || WZ.stroke === 'scale2' || WZ.stroke === 'rot2' || WZ.stroke === 'stretch' || WZ.stroke === 'quad')) rahmenKurz();
 if (WZ.stroke === 'quad') { if (WZ.raf) { cancelAnimationFrame(WZ.raf); WZ.raf = 0; } quadEnde(); WZ.stroke = false; nachBearbeiten(); return; }
 if (WZ.stroke === 'stretch') { if (WZ.raf) { cancelAnimationFrame(WZ.raf); WZ.raf = 0; } trEnde(WZ.scM); WZ.stroke = false; nachBearbeiten(); return; }
 if (WZ.stroke === 'rot2') { if (WZ.raf) { cancelAnimationFrame(WZ.raf); WZ.raf = 0; } rotEnde(); WZ.stroke = false; nachBearbeiten(); return; }
 if (WZ.stroke === 'scale' || WZ.stroke === 'scale2') { if (WZ.raf) { cancelAnimationFrame(WZ.raf); WZ.raf = 0; } scaleEnde(); WZ.stroke = false; nachBearbeiten(); return; }
 if (WZ.stroke === 'move') {                                      /* am Ende auf die Passform beschneiden */
  if (WZ.raf) { cancelAnimationFrame(WZ.raf); WZ.raf = 0; } moveEnde(); WZ.stroke = false; nachBearbeiten(); return; }
 if (WZ.stroke === 'skizze') { WZ.stroke = false; skUebernehmen(); draw(); paintTools(); return; }
 if (WZ.stroke === 'zone') { WZ.stroke = false; draw(); if (WZ.tool === 'splus' || WZ.tool === 'sminus') zsSave(); else zmSave(); paintTools(); return; } if (WZ.stroke === 'mark') { WZ.stroke = false; draw(); paintTools(); return; }
 if (WZ.stroke && (WZ.tool === 'zurueck' || WZ.tool === 'original' || WZ.tool === 'holen' || WZ.tool === 'formen' || WZ.tool === 'schminke')) { if (WZ.tool === 'schminke') WZ.smk = null; zoneMitwachsen(); }
 if (WZ.stroke) { if (WZ.tool === 'formen' && WZ.base) { if (WZ.raf) { cancelAnimationFrame(WZ.raf); WZ.raf = 0; } ziehen(WZ.last); selLock(WZ.start[0], WZ.start[1], WZ.start[0], WZ.start[1], lockPad()); WZ.base = null; if (ST.vor.genImg && !ST.figEdit) kiNeu(K => { const kx = K.getContext('2d'); ziehen(WZ.last, kx.getImageData(0, 0, FIG.W, FIG.H), kx); }); } WZ.lockBase = null; WZ.stroke = false; nachBearbeiten(); }   /* KI-Bild genauso verformen */
};
stage.addEventListener('pointerup', ende); stage.addEventListener('pointercancel', ende);
stage.addEventListener('wheel', ev => { ev.preventDefault(); const m = viewMatrix(), r = stage.getBoundingClientRect();
 if (!ev.ctrlKey) return setView(m.a, m.e - ev.deltaX, m.f - ev.deltaY);   /* Trackpad wischen = verschieben, nicht zoomen */
 const k = m.a * Math.exp(-ev.deltaY * 0.01), px = ev.clientX - r.left, py = ev.clientY - r.top; setView(k, px - (px - m.e) * k / m.a, py - (py - m.f) * k / m.a); }, {passive: false});
/* Safari: Zusammenziehen auf der Seite soll nicht die ganze Seite zoomen */
['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, ev => ev.preventDefault(), {passive: false}));

/* Werkzeugleiste im Bild (nur bei einem neuen Entwurf mit KI-Bild) */
/* Symbole statt Text (Inaya 30.11.2026). Beim Antippen steht kurz unten, was das Werkzeug macht. */
const ICO = {
 haar: '<path d="M4 20c0-9 3-16 8-16s8 7 8 16"/><path d="M8 20c0-7 1.5-11 4-11s4 4 4 11M12 4v5"/>',
 hinterhaar: '<path d="M5 21V8c0-3 3-5 7-5s7 2 7 5v13"/><path d="M9 21v-6M12 21v-8M15 21v-6" opacity=".55"/><circle cx="12" cy="9" r="2.6"/>',
 symL: '<path d="M12 3v18" stroke-dasharray="2 2"/><path d="M10 6H4v12h6z" fill="currentColor" opacity=".35"/><path d="M14 6h6v12h-6"/><path d="M6 12h12M15 9l3 3-3 3"/>',
 symR: '<path d="M12 3v18" stroke-dasharray="2 2"/><path d="M14 6h6v12h-6z" fill="currentColor" opacity=".35"/><path d="M10 6H4v12h6"/><path d="M18 12H6M9 9l-3 3 3 3"/>',
 farbreihe: '<circle cx="7" cy="7" r="3.2" fill="currentColor" opacity=".9"/><circle cx="17" cy="7" r="3.2" fill="currentColor" opacity=".55"/><circle cx="7" cy="17" r="3.2" fill="currentColor" opacity=".35"/><circle cx="17" cy="17" r="3.2"/><path d="M12 4v16M4 12h16" opacity=".0"/>',
 varianten: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5" fill="currentColor" opacity=".35"/><rect x="3" y="13" width="8" height="8" rx="1.5" fill="currentColor" opacity=".65"/><rect x="13" y="13" width="8" height="8" rx="1.5" fill="currentColor"/>',
 hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10.5V4a1.5 1.5 0 0 1 3 0v7M14 6a1.5 1.5 0 0 1 3 0v6M8 12.5a1.5 1.5 0 0 0-3 0V14a7 7 0 0 0 7 7h1a6 6 0 0 0 6-6V9a1.5 1.5 0 0 0-3 0"/>',
 punkte: '<path d="M4 18C7 6 17 6 20 18"/><rect x="2.5" y="16.5" width="3" height="3" fill="currentColor"/><rect x="18.5" y="16.5" width="3" height="3" fill="currentColor"/><rect x="10.5" y="7" width="3" height="3" fill="currentColor"/>',
 skalieren: '<rect x="3" y="9" width="12" height="12" rx="1.5"/><path d="M11 13l10-10M14 3h7v7"/>',
 verschieben: '<path d="M12 2v20M2 12h20"/><path d="M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3"/>',
 radier: '<path d="M15 4l5 5-10 10H6l-3-3z"/><path d="M9 10l5 5M6 19h14"/>',
 zurueck: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/><path d="M12 9l.9 2.1L15 12l-2.1.9L12 15l-.9-2.1L9 12l2.1-.9z"/>',
 original: '<rect x="3" y="3" width="12" height="12" rx="2"/><path d="M3 12l3.5-3.5L10 12M10 7.5h.01"/><path d="M21 13l-7 7-3 .8.8-3 7-7z"/>',
 kantev: '<path d="M4 19c3-1 4-4 5-7s3-6 7-7" stroke-dasharray="2.2 2.2"/><path d="M4 19c3-1 4-4 5-7s3-6 7-7" transform="translate(2.5 2.5)"/><path d="M18 3l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="currentColor" stroke="none"/>',
 eckfrei: '<path d="M5 6l13 -2l1 15l-15 -2z" opacity=".55"/><rect x="2.6" y="3.6" width="4.8" height="4.8" fill="currentColor"/><rect x="15.6" y="1.6" width="4.8" height="4.8" fill="currentColor"/><rect x="16.6" y="16.6" width="4.8" height="4.8" fill="currentColor"/><rect x="1.6" y="14.6" width="4.8" height="4.8" fill="currentColor"/>',
 gitter: '<path d="M4 6h16M4 12h16M4 18h16M6 4v16M12 4v16M18 4v16" opacity=".45"/><circle cx="6" cy="18" r="2.2" fill="currentColor"/><circle cx="12" cy="6" r="2.2" fill="currentColor"/><circle cx="18" cy="12" r="2.2" fill="currentColor"/>',
 formen: '<path d="M3 18C6 8 18 8 21 18"/><circle cx="12" cy="10.5" r="2.2"/><path d="M12 8.3V4M10 6l2-2 2 2"/>',
 kante: '<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8 7.5L20 18M8 16.5L20 6"/><path d="M14 12h.01" stroke-dasharray="1 3"/>',
 fuellen: '<path d="M18 11l-7-7-8 8a2 2 0 0 0 0 2.8l4.2 4.2a2 2 0 0 0 2.8 0z"/><path d="M3.5 12.5h14"/><path d="M20 13.5c1.3 1.9 1.8 3 1.8 3.8a1.8 1.8 0 0 1-3.6 0c0-.8.5-1.9 1.8-3.8z"/>',
 muster: '<path d="M3 21l3.5-1 9-9-2.5-2.5-9 9z"/><path d="M14 7l2.5 2.5"/><path d="M15 15h6v6h-6zM18 15v6M15 18h6"/>',
 markieren: '<path d="M14 4l6 6-6.5 6.5-6-6z"/><path d="M7.5 10.5L4 14v4h4l3.5-3.5"/><path d="M19 15.5l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z"/>',
 zauber: '<path d="M4 20L15 9"/><path d="M13 7l4 4"/><path d="M18 2.5v3M16.5 4h3M20.5 8.5v2M19.5 9.5h2M10 3v2M9 4h2"/>',
 undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
 redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>',
 koerper: '<circle cx="12" cy="4.5" r="2"/><path d="M9 21v-9.5L7 14M15 21v-9.5L17 14M9 9h6"/><path d="M2 12h3M22 12h-3M3.5 10.5L5 12l-1.5 1.5M20.5 10.5L19 12l1.5 1.5"/>',
 groesse: '<circle cx="7" cy="12" r="2" fill="currentColor"/><circle cx="16" cy="12" r="5"/>',
 toleranz: '<path d="M3 12h18"/><path d="M7 8l-4 4 4 4M17 8l4 4-4 4"/>',
 skizze: '<path d="M4 20l3.5-1 11-11-2.5-2.5-11 11z"/><path d="M14.5 6.5L17 9"/><path d="M3 15c3-2 4 2 7 0" stroke-dasharray="2 2"/>',
 zplus: '<circle cx="12" cy="12" r="8.5" stroke-dasharray="3 2.5"/><path d="M12 8v8M8 12h8"/>',
 zminus: '<circle cx="12" cy="12" r="8.5" stroke-dasharray="3 2.5"/><path d="M8 12h8"/>',
 splus: '<path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z" fill="rgba(255,90,90,.35)"/><path d="M12 9v6M9 12h6"/>',
 sminus: '<path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z" fill="rgba(255,90,90,.35)"/><path d="M9 12h6"/>',
 saus: '<path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z"/><path d="M3 3l18 18"/>',
 sstd: '<path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
 speichern: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3M8 14h8v7H8z"/>',
 weg: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
 nur: '<path d="M6 2v16h16"/><path d="M2 6h16v16"/>',
 aufheben: '<path d="M6 6l12 12M18 6L6 18"/>',
 saeubern: '<path d="M3 21l7-7"/><path d="M14 4l6 6-6 6-6-6z"/><path d="M5 6l.6 1.4L7 8l-1.4.6L5 10l-.6-1.4L3 8l1.4-.6zM18 17l.6 1.4L20 19l-1.4.6L18 21l-.6-1.4L16 19l1.4-.6z"/>',
 ausschneiden: '<rect x="3" y="3" width="18" height="18" rx="2" stroke-dasharray="3 2.5"/><path d="M12 7c2.5 0 4 1.6 4 3.5S14 15 12 17c-2-2-4-4.6-4-6.5S9.5 7 12 7z"/>',
 vorlage: '<rect x="3" y="3" width="18" height="18" rx="2" stroke-dasharray="3 2"/><path d="M7 15l3-3 2 2 3-4 3 5"/>',
 vorlageAus: '<rect x="3" y="3" width="18" height="18" rx="2" stroke-dasharray="3 2"/><path d="M7 15l3-3 2 2 3-4 3 5"/><path d="M3 21L21 3"/>',
 sperren: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
 innen: '<rect x="3" y="3" width="18" height="18" rx="2" stroke-dasharray="3 2.5"/><path d="M9 15l6-6M10.5 9H15v4.5"/>',
 schleier: '<path d="M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z"/><path d="M3 3l18 18"/>',
 scharf: '<rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M6.5 9v6M6.5 12h3.6M10.1 9v6M13.6 9v6h1.6a2.6 3 0 0 0 0-6z"/>',
 abtragen: '<path d="M5 19c-1.5-5 1-11 7-13 5-1.6 8 1 8 4"/><path d="M8.5 19c-.8-3.6 1-7.6 5-8.8 3-.9 4.8.6 4.8 2.3" stroke-dasharray="2 2.2"/><path d="M3 21h18"/>',
 hg: '<path d="M4 4h4v4H4zM12 4h4v4h-4zM8 8h4v4H8zM4 12h4v4H4z" fill="currentColor" stroke="none" opacity=".45"/><path d="M14.5 21c-2.6 0-3.5-1.6-3.5-3.4 0-2.3 1.4-3.6 1.4-5.6a2.6 2.6 0 0 1 5.2 0c0 2 1.4 3.3 1.4 5.6 0 1.8-.9 3.4-3.5 3.4z" fill="currentColor"/>',
 hgorig: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/><path d="M9 15.5c0-2.5 1.5-4.5 3-4.5s3 2 3 4.5" stroke-width="1.6"/>',
 png: '<path d="M12 4v11"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M4.5 19.5h15"/>',
 umriss: '<path d="M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z" stroke-dasharray="2.6 2.2"/><path d="M9 15.5c-1-2.5.4-6 3-6.5 2.6.5 4 4 3 6.5z"/>',
 staerke: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/>',
 weich: '<circle cx="12" cy="12" r="4" fill="currentColor"/><circle cx="12" cy="12" r="7" stroke-dasharray="1.5 2" opacity=".7"/><circle cx="12" cy="12" r="9.5" stroke-dasharray="1 3" opacity=".4"/>',
 lasso: '<path d="M12 4c5 0 8.5 2.3 8.5 5.5S17 15 12 15 3.5 12.7 3.5 9.5 7 4 12 4z" stroke-dasharray="3 2.4"/><path d="M6 13.5c-1.6 1.5-1.4 4 .8 4.6 1.6.4 2.2-1.4 1-2.2-1.3-.9-3 .6-2.4 3.1"/>',
 alle: '<rect x="3" y="3" width="18" height="18" rx="2" stroke-dasharray="3 2.5"/><path d="M8 12l3 3 5-6"/>',
 dup: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/><path d="M14 11v6M11 14h6"/>',
 spiegeln: '<path d="M12 3v18" stroke-dasharray="2 2"/><path d="M9 7L3 17h6z"/><path d="M15 7l6 10h-6z" fill="currentColor"/>',
 seite: '<circle cx="7" cy="12" r="3"/><circle cx="17" cy="12" r="3" stroke-dasharray="2 1.6"/><path d="M12 4v16" stroke-dasharray="2 2"/><path d="M8 5.5c2-2 6-2 8 0M14.5 3.8L16 5.5l-2 .8"/>',
 ki: '<path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8z"/><path d="M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z"/>',
};
/* Pinselgröße 1 bis 80 px, der Regler ist unten fein abgestuft (für enge Spalten), oben grob */
const reglerZuGroesse = v => Math.max(1, Math.round(Math.exp(v / 100 * Math.log(80))));
const groesseZuRegler = g => Math.round(Math.log(Math.max(1, g)) / Math.log(80) * 100);
const svgI = k => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k]}</svg>`;
const TOOLINFO = {
 vorhol: ['Nach vorn holen', 'malt über Hinterhaar bzw. die Unterlage: genau das, was dort hinten liegt, kommt an derselben Stelle nach vorn (vor den Avatar)'],
 hinschieb: ['Nach hinten schieben', 'malt über das Teil: genau das, was dort vorn liegt, wandert an derselben Stelle nach hinten (hinter den Avatar)'],
 holen: ['Zurückholen', 'malt den Stand vor „Avatar als Schnittmaske“ wieder hervor, z. B. den Pony über der Stirn (blass lila im Hintergrund zu sehen)'],
 hand: ['Ansicht', 'Bild verschieben (zwei Finger zoomen)'], stift: ['Stift', 'in der gewählten Farbe malen (auf der gewählten Ebene, z. B. Lücken in der Unterlage unter dem Avatar zumalen)'], pipette: ['Pipette', 'Farbe im Bild antippen: wird die Farbe des Stifts'], stueck: ['Stück wählen', 'ein loses Stück antippen (z. B. eine Haarsträhne): wird ganz ausgewählt, dann verschieben und an den Ecken größer/kleiner ziehen'], anordnen: ['Anordnen', 'Auswahl ziehen = verschieben, an einer Ecke ziehen = größer/kleiner, an einem Griff in der Seitenmitte ziehen = schmaler/breiter bzw. kürzer/länger (verzerren), mit „Ecken frei verzerren“ jede Ecke einzeln ziehen, runder Griff oben = drehen (wie ein Baukasten)'], farbbereich: ['Farbbereich', 'eine Farbe antippen (z. B. das Rote im Rock): alle Stellen in diesem Farbton werden ausgewählt, dunkle und helle, Schwarz und Weiß nicht; dann einen Farbpunkt antippen, dunkle Stellen werden dunkel, helle hell'], punkte: ['Vektorpunkte', 'Punkte am Rand greifen und ziehen: das Teil schmiegt sich weich an, wie in Illustrator'], skalieren: ['Größe', 'im Bild ziehen: nach rechts/oben größer, nach links/unten kleiner (mit Zauberstab-Auswahl nur die Auswahl)'], verschieben: ['Teil verschieben', 'das Teil frei mit dem Finger verschieben (mit Zauberstab-Auswahl nur die ausgewählte Stelle); das KI-Bild wandert mit'], radier: ['Radierer', 'Teil wegradieren'], zurueck: ['Zurückholen', 'Stoff aus dem KI-Bild wieder hineinmalen, überall'],
 original: ['KI-Bild-Pinsel', 'malt das KI-Bild genau so zurück, wie es ist (blass lila im Hintergrund zu sehen)'], formen: ['Formen', 'an der Kante greifen und ziehen: das Teil verformt sich weich'], gitter: ['Formgitter', 'wie in Photoshop: Pins aufs Teil tippen, an einem Pin ziehen, die anderen halten fest; Kragen, Nähte und Aufdruck bleiben in Form (Pin antippen = entfernen)'], kante: ['Kante', 'radiert nur, was über die Linie der Figur hinausragt'],
 fuellen: ['Füllen', 'Lücken am Körper schließen: Stoff aus dem KI-Bild, sonst von nebenan'], muster: ['Musterstift', 'im Stoff anfangen und weiterziehen: malt das Muster weiter (ohne KI)'],
 markieren: ['Markieren', 'Stelle markieren, dann zeichnet die KI nur dort neu'], zauber: ['Zauberstab', 'Fläche antippen: wählt alles Zusammenhängende in ähnlicher Farbe'],
 lasso: ['Lasso', 'einen Teil einkreisen (z. B. ein Auge): wird ausgewählt, dann duplizieren, spiegeln oder auf die andere Seite'],
 skizze: ['Skizze', 'groben Umriss ziehen (nicht ausmalen): dort malt die KI'], zplus: ['Fläche dazu', 'Passform dazumalen'], zminus: ['Fläche weg', 'Passform wegnehmen'],
 splus: ['Schutz dazu', 'rote Schutzfläche dazumalen: dort kommt nie etwas vom Teil hin'], sminus: ['Schutz weg', 'rote Schutzfläche wegradieren: dort darf das Teil dann auch hin'],
};
function paintTools() {
 const el = $('tools'), kat = katOf(ST.k);
 const btn = k => `<button class="pill ico${WZ.tool === k ? ' on' : ''}" data-tool="${k}" title="${TOOLINFO[k][0]}: ${TOOLINFO[k][1]}" aria-label="${TOOLINFO[k][0]}">${svgI(k)}</button>`;
 const ib = (ico, attr, name, on, dis) => `<button class="pill ico${on ? ' on' : ''}" ${attr}${dis ? ' disabled' : ''} title="${name}" aria-label="${name}">${svgI(ico)}</button>`;
 const gr = `<label class="pill sz" title="Pinselgröße">${svgI('groesse')}<input type="range" min="0" max="100" value="${groesseZuRegler(WZ.size)}" id="wz-size" aria-label="Pinselgröße"><span class="szn" id="wz-szn">${WZ.size}</span></label>`;
 /* Passform bearbeiten: eigene Fläche zeichnen, speichern, gespeicherte wählen */
 if (ST.zone && ST.cur && !kat.raum && !ST.roh) {
  if (!WZ_ZONE.includes(WZ.tool) && WZ.tool !== 'hand') WZ.tool = 'skizze';
  const eig = (ST.pfs || []).filter(f => f.g === ST.g);
  el.hidden = false; el.innerHTML = `${btn('hand')}${btn('skizze')}${btn('zplus')}${btn('zminus')}${gr}
   ${ib('undo', 'data-zundo="1"', 'Rückgängig', 0, !WZ.zundo.length)}${ib('redo', 'data-zredo="1"', 'Wiederholen', 0, !WZ.zredo.length)}
   ${WZ.skN ? ib('weg', 'data-skweg="1"', 'Skizze löschen') : ''}${ib('speichern', 'data-zsave="1"', 'Passform speichern')}
   <select class="pill" data-zpick="1" aria-label="Passform wählen"><option value="">Passform …</option><option value="std">Standard</option><option value="leer">Leer anfangen</option>${eig.map(f => `<option value="${f.id}">${esc(f.n)}</option>`).join('')}</select>`;
  return;
 }
 if (ST.figEdit) {                                                 /* Grundfigur bearbeiten: nur Radieren, Zurückholen, Zauberstab, Kanten */
  if (!['hand', 'radier', 'original', 'zauber'].includes(WZ.tool)) WZ.tool = 'radier';
  el.hidden = false; el.innerHTML = `${['hand', 'radier', 'original', 'zauber'].map(btn).join('')}${gr}
   ${ib('undo', 'data-tool-undo="1"', 'Rückgängig', 0, !WZ.undo.length)}${ib('redo', 'data-tool-redo="1"', 'Wiederholen', 0, !WZ.redo.length)}${ib('saeubern', 'data-tool-clean="1"', 'Kanten säubern: Rand der Figur glätten')}${ib('abtragen', 'data-tool-abtr="1"', 'Rand abtragen: äußerste Pixelschicht weg und glätten (öfter tippen = mehr)')}${ib('schleier', 'data-tool-saum="1"', 'Weißen Schleier am Rand entfernen')}
   ${WZ.tool === 'original' ? ib(GEIST_AUS ? 'vorlageAus' : 'vorlage', 'data-geist="1"', GEIST_AUS ? 'Original im Hintergrund einblenden' : 'Original im Hintergrund ausblenden', !GEIST_AUS) : ''}
   ${WZ.tool === 'radier' || WZ.tool === 'stift' ? pinselRegler() : ''}
   ${WZ.tool === 'zauber' ? `<label class="pill sz" title="Toleranz">${svgI('toleranz')}<input type="range" min="5" max="120" value="${WZ.tol}" id="wz-tol" aria-label="Toleranz"></label>` : ''}
   ${WZ.sel ? ib('weg', 'data-sel="weg"', 'Auswahl entfernen', 1) + ib('aufheben', 'data-sel="auf"', 'Auswahl aufheben') : ''}`;
  return;
 }
 const on = !!(ST.vor && !ST.roh && !ST.vor.raum);
 el.hidden = !on; if (!on) return;
 if (WZ_ZONE.includes(WZ.tool)) WZ.tool = 'hand';
 const kleid = ['oberteil', 'kleid', 'jacke', 'unterteil', 'schuhe'].includes(ST.k);
 const fk = !!freiOf(ST.k);
 /* Nach Funktion geordnet (Inaya 01.12.2026): Malen · Auswählen · Bewegen und Form · Ausschneiden und Säubern · Farbe · Speichern.
    Zurück/Vor stehen nicht hier, sondern oben links im Bild (#stageL, ebenen.js). */
 const grp = n => `<span class="tgrp" role="separator" aria-label="${n}"><b>${n}</b></span>`, sel = WZ.sel;
 el.innerHTML = grp('Malen') + ['hand', ...(ST.k === 'gesicht' && ST.vor && ICO.schminke ? ['schminke'] : []), 'stift', 'pipette', 'radier', ...(ST.vor && ST.vor.genImg ? ['zurueck'] : []), 'original', ...(ST.vor && ST.vor.cutSrc ? ['holen'] : []), ...(typeof layOk === 'function' && layOk() ? ['vorhol', 'hinschieb'] : [])].map(btn).join('')
  + (ST.vor && ST.vor.genImg && GEIST_TOOLS.includes(WZ.tool) ? ib(GEIST_AUS ? 'vorlageAus' : 'vorlage', 'data-geist="1"', GEIST_AUS ? 'KI-Bild im Hintergrund einblenden' : 'KI-Bild im Hintergrund ausblenden', !GEIST_AUS) : '')
  /* Alle Werkzeuge wieder da (Inaya 05.12.2026 abends: „hol alle Werkzeuge zurück“), nach dem kurzen Aufräumen am Nachmittag; Zurückholen (KI-Bild) ebenfalls wieder. */
  + (fk ? ['muster'] : ['muster', 'fuellen', 'kante', 'markieren']).map(btn).join('')
  + (WZ.markN ? ib('ki', 'data-mark-go="1"', 'Markiertes von der KI neu zeichnen lassen', 1) + ib('aufheben', 'data-mark-weg="1"', 'Markierung weg') : '')
  + (WZ.tool === 'stift' || WZ.tool === 'pipette' ? stiftFarbeHTML() : '') + gr + (WZ.tool === 'radier' || WZ.tool === 'stift' ? pinselRegler() : '')
  + ib('undo', 'data-tool-undo="1"', 'Rückgängig', 0, !WZ.undo.length) + ib('redo', 'data-tool-redo="1"', 'Wiederholen', 0, !WZ.redo.length)
  + grp('Auswählen') + ['zauber', 'lasso', 'farbbereich', 'stueck'].map(btn).join('') + ib('alle', 'data-sel="alle"', 'Alles auswählen: das ganze Teil')
  + (WZ.tool === 'zauber' || WZ.tool === 'farbbereich' ? `<label class="pill sz" title="Toleranz: wie ähnlich die Farbe sein muss">${svgI('toleranz')}<input type="range" min="5" max="120" value="${WZ.tol}" id="wz-tol" aria-label="Toleranz"></label>` : '')
  + (sel ? ib('dup', 'data-sel="dup"', 'Duplizieren: Kopie der Auswahl daneben') + ib('seite', 'data-sel="seite"', 'Auf die andere Seite: gespiegelte Kopie auf der anderen Körper- bzw. Gesichtshälfte')
   + ib('sperren', 'data-sel="zu"', 'Auswahl sperren: Pinsel ändern die Auswahl nicht, nur das drum herum', WZ.selMode === 'zu') + ib('innen', 'data-sel="in"', 'Nur in der Auswahl: Pinsel ändern nur die Auswahl, drum herum bleibt', WZ.selMode === 'in')
   + ib('weg', 'data-sel="weg"', 'Auswahl entfernen', 1) + ib('nur', 'data-sel="nur"', 'Nur Auswahl behalten')
   + (typeof layOk === 'function' && layOk() && !(ST.vor && ST.vor.tauschA) ? (ST.vor && ST.vor.tausch ? ib('hoch', 'data-sel="hinten"', 'Vor den Avatar: Auswahl auf die vordere Ebene legen') : ib('runter', 'data-sel="hinten"', 'Hinter den Avatar: Auswahl auf die hintere Ebene legen (z. B. Haare zwischen Arm und Körper)')) : '') + ib('aufheben', 'data-sel="auf"', 'Auswahl aufheben') : '')
  + grp('Bewegen und Form') + ['verschieben', 'anordnen', 'skalieren', 'formen', 'gitter'].map(btn).join('') + (WZ.tool === 'anordnen' ? ib('eckfrei', 'data-eckfrei="1"', eckFrei() ? 'Ecken frei verzerren ist an: jede Ecke einzeln ziehen (antippen = Ecken wieder gleichmäßig größer/kleiner)' : 'Ecken frei verzerren: jede Ecke einzeln ziehen (jetzt: Ecken = gleichmäßig größer/kleiner)', eckFrei()) : '') + (WZ.tool === 'gitter' && typeof GT !== 'undefined' && GT.pins.length ? ib('aufheben', 'data-gt-weg="1"', 'Alle Pins entfernen') : '') + ib('spiegeln', 'data-sel="flip"', sel ? 'Auswahl spiegeln' : 'Ganzes Teil spiegeln')
  + ib('symL', 'data-tool-sym="l"', 'Symmetrisch: linke Hälfte auf die rechte spiegeln') + ib('symR', 'data-tool-sym="r"', 'Symmetrisch: rechte Hälfte auf die linke spiegeln')
  + grp('Ausschneiden und Säubern') + ib('hg', 'data-tool-hg="1"', 'Hintergrund entfernen: KI-Freistellung (BiRefNet), das Objekt bleibt Pixel für Pixel wie im Bild, weicher Rand ohne Saum')
  + (ST.vor && ST.vor.hgOrig ? ib('hgorig', 'data-tool-hgo="1"', 'Original wiederherstellen: Stand vor dem Freistellen') : '')
  + (ST.k === 'haare' && ST.vor && ST.vor.genImg ? ib('haar', 'data-tool-haar="1"', 'Haare sauber ausschneiden: nur die Haare aus dem KI-Bild, Gesicht frei, Haare im Nacken bleiben, Glatze ganz bedeckt (spiegeln nur über „Symmetrisch“)') : '')
  + (ST.k === 'haare' && ST.vor ? ib('hinterhaar', 'data-tool-hinter="1"', 'Hinterhaare ergänzen: die Strähnen links und rechts laufen hinter dem Körper durch (z. B. zwischen den Beinen), etwas dunkler, auf der Ebene Hinterhaare') : '')
  + (ST.vor && ST.vor.genImg && !fk ? ib('ausschneiden', 'data-tool-cut="1"', 'Objekt ausschneiden: das Gemalte sauber aus dem KI-Bild freistellen') : '')
  + (fk ? '' : ib('schnitt', 'data-tool-schnitt="1"', 'Avatar als Schnittmaske: wo der Avatar liegt, fällt das Teil weg (z. B. Haare-Objekt auflegen), danach mit „Zurückholen“ Pony & Co. wieder hervormalen'))
  + (kleid ? ib('koerper', 'data-tool-body="1"', 'An den Körper: alles abschneiden, was über die Figur hinausragt') : '')
  + ib('umriss', 'data-tool-umriss="1"', 'Umriss sauber ausschneiden: wie „Motiv auswählen“, nur der äußere Umriss, Zacken und Krümel weg, kleine Löcher gefüllt')
  + ib('kantev', 'data-tool-kv="1"', 'Kante verbessern: wie in Photoshop, mit Reglern für Glätten, Weiche Kante, Kontrast, Kante verschieben und Farben dekontaminieren (Live-Vorschau)', typeof KV !== 'undefined' && KV.open)
  + ib('saeubern', 'data-tool-clean="1"', 'Kanten säubern: nur die Ränder glätten, nichts wird abgeschnitten') + ib('abtragen', 'data-tool-abtr="1"', 'Rand weich ausblenden: weicher Verlauf an den Außenkanten, wie mit dem weichen Radierer (öfter tippen = weicher)')
  + ib('scharf', 'data-tool-scharf="1"', 'Schärfer stellen: das Teil wird etwas schärfer (Details klarer, nicht pixelig), öfter tippen = schärfer, mit Auswahl nur dort') + ib('schleier', 'data-tool-saum="1"', 'Weißen Schleier entfernen: helle Reste vom KI-Hintergrund am Rand weg (weiße Teile bleiben weiß)')
  + (false && typeof HAARFARBEN !== 'undefined' ? grp(ST.k === 'haare' ? 'Haarfarbe' : 'Farbe') + `<span class="hfrow" role="group" aria-label="Farbe">${Object.entries(HAARFARBEN).map(([k, f]) => `<button class="hfdot${ST.vor && ST.vor.haarFarbe === k ? ' on' : ''}" data-hfarbe="${k}" title="${f.n}" aria-label="Farbe ${f.n}" style="background:linear-gradient(135deg,${f.p[3]},${f.p[1]} 55%,${f.p[0]})"></button>`).join('')}</span>` : '')
  + (ST.lay === 'unter' ? ib('weg', 'data-unter-weg="1"', (ST.k === 'haare' ? 'Hinterhaare' : 'Unterlage') + ' ganz leeren') : '')
  + grp('Speichern') + ib('png', 'data-tool-png="1"', 'Als PNG mit durchsichtigem Hintergrund herunterladen') + (ST.k === 'haare' ? ib('varianten', 'data-tool-hvar="1"', 'Als vier Entwürfe speichern: Schwarz, Platinblond, Dunkelblond, Braun') : '')
  + (typeof frAuf === 'function' && ST.k !== 'haare' && ST.k !== 'moebel' && !fk && ST.cur ? ib('farbreihe', 'data-tool-freihe="1"', 'In mehreren Farben speichern: das eingefärbte Teil in allen Shop-Farben (oder in deinen gewählten) als eigene Entwürfe, auf Wunsch gleich als Farbfamilie im Shop') : '');
}
document.addEventListener('click', ev => {
 const t = ev.target.closest('[data-tool-schnitt],[data-tool-hg],[data-tool-hgo],[data-tool-png],[data-tool-haar],[data-tool-hinter],[data-tool-sym],[data-hfarbe],[data-tool-hvar],[data-tool-freihe],[data-rweich],[data-tool-umriss],[data-tool-abtr],[data-tool-scharf],[data-tool-saum],[data-zs],[data-geist],[data-tool-clean],[data-tool-cut],[data-skweg],[data-sel],[data-tool],[data-tool-undo],[data-tool-redo],[data-tool-body],[data-zundo],[data-zredo],[data-zsave],[data-mark-go],[data-mark-weg]'); if (!t) return;
 if (t.dataset.rweich) { RAD.weich = !RAD.weich; radSpeichern(); toast(RAD.weich ? 'Weicher Rand an: Mitte radiert ganz, zum Rand hin blasser' : 'Weicher Rand aus'); return paintTools(); }
 if (t.dataset.zs) return schutzSetzen(t.dataset.zs);
 if (t.dataset.geist) { GEIST_AUS = !GEIST_AUS; try { localStorage.setItem('nf-studio-geist', GEIST_AUS ? '0' : '1'); } catch (e) {} toast(GEIST_AUS ? 'KI-Bild im Hintergrund aus' : 'KI-Bild im Hintergrund an'); draw(); return paintTools(); }
 if (t.dataset.toolSchnitt) return avatarSchnitt();
 if (t.dataset.toolHg) return hgEntfernen();
 if (t.dataset.toolHgo) return hgOriginal();
 if (t.dataset.toolPng) return hgPng();
 if (t.dataset.toolHaar) return haarWerkzeug();
 if (t.dataset.toolHinter) return hinterhaarWerkzeug();
 if (t.dataset.toolSym) return symWerkzeug(t.dataset.toolSym);
 if (t.dataset.hfarbe) return haarFarbeWerkzeug(t.dataset.hfarbe);
 if (t.dataset.toolHvar) return haarVarianten();
 if (t.dataset.toolFreihe) return frAuf();
 if (t.dataset.toolUmriss) return umrissSchnitt();
 if (t.dataset.toolAbtr) return randAbtragen();
 if (t.dataset.toolScharf) return schaerfenWerkzeug();
 if (t.dataset.toolSaum) return saumWerkzeug();
 if (t.dataset.toolClean) return kantenSaeubern();
 if (t.dataset.toolCut) return objektAusschneiden();
 if (t.dataset.skweg) { skWeg(); draw(); return paintTools(); }
 if (t.dataset.sel) { const a = t.dataset.sel;
  if (a === 'zu' || a === 'in') { WZ.selMode = WZ.selMode === a ? null : a; if (WZ.selMode && WZ.tool === 'zauber') WZ.tool = 'radier';
   toast(!WZ.selMode ? 'Auswahl nicht mehr gesperrt' : a === 'zu' ? 'Auswahl gesperrt: jetzt drum herum radieren oder malen, die Auswahl bleibt' : 'Nur in der Auswahl: jetzt radieren oder malen, drum herum bleibt'); draw(); return paintTools(); }
  if (a === 'auf') { WZ.sel = null; WZ.selMode = null; draw(); return paintTools(); }
  if (a === 'alle') { selAlles(); return toast('Ganzes Teil ausgewählt'); } if (a === 'dup') return selDuplizieren(); if (a === 'flip') return selSpiegeln(); if (a === 'seite') return selAndereSeite(); if (a === 'hinten') return selHinten();
  return selAnwenden(a === 'nur'); }
 if (t.dataset.toolRedo) return wzRedo();
 if (t.dataset.zredo) return zRedo();
 if (t.dataset.toolBody) return anKoerper();
 if (t.dataset.zsave) return zoneSpeichernUnter();
 if (t.dataset.zundo) return zUndo();
 if (t.dataset.markWeg) { markWeg(); draw(); return paintTools(); }
 if (t.dataset.markGo) {                                           /* KI zeichnet neu, übernommen wird nur die markierte Stelle */
  const V = ST.vor; if (!V) return; const alt = document.createElement('canvas'); alt.width = FIG.W; alt.height = FIG.H; alt.getContext('2d').drawImage(V.ebene, 0, 0);
  const basis = document.createElement('canvas'); basis.width = FIG.W; basis.height = FIG.H; const bx = basis.getContext('2d'); bx.drawImage(ST.fig[ST.g], 0, 0); bx.drawImage(V.ebene, 0, 0);
  const maske = document.createElement('canvas'); maske.width = FIG.W; maske.height = FIG.H; maske.getContext('2d').drawImage(WZ.markCv, 0, 0);
  return generate({basis, ausbessern: true, alt, maske});
 }
 if (t.dataset.tool) { WZ.tool = t.dataset.tool; const i = ST.figEdit && WZ.tool === 'original' ? ['Original-Pinsel', 'holt die Figur aus der Original-Datei an dieser Stelle zurück'] : TOOLINFO[WZ.tool]; if (i) toast(i[0] + ': ' + i[1]); draw(); return paintTools(); }
 wzUndo();
});
let adjT = null;
document.addEventListener('input', ev => {
 const t = ev.target; if (t.id === 'wz-size') { WZ.size = reglerZuGroesse(+t.value); const n = $('wz-szn'); if (n) n.textContent = WZ.size; return; } if (t.id === 'wz-tol') return WZ.tol = +t.value; if (t.dataset && t.dataset.pr) { const k = t.dataset.pr; RAD[k] = +t.value; radSpeichern(); document.querySelectorAll(`[data-pr="${k}"]`).forEach(i => { if (i !== t) i.value = t.value; }); document.querySelectorAll(`[data-prn="${k}"]`).forEach(n => n.textContent = RAD[k] + ' %'); return; }
 if (!t.dataset.adj || !ST.vor) return;
 const k = t.dataset.adj, v = t.type === 'color' ? t.value : +t.value;
 if (ST.vor.basis && ST.vor.adjSig !== adjSig()) { clearTimeout(adjT); adjFest(); if (t.type !== 'color') t.value = v; }   /* neue Auswahl = neues Anpassen, das Bisherige bleibt */
 ST.vor.adj = {...ADJ0, ...(ST.vor.adj || {}), [k]: v}; adjSync(t);
 clearTimeout(adjT); adjT = setTimeout(adjAnwenden, 60);
});
document.addEventListener('click', ev => {
 const t = ev.target.closest('[data-adj-reset],[data-tint-aus]'); if (!t || !ST.vor) return;
 if (t.dataset.adjReset) { ST.vor.adj = {...ADJ0}; adjAnwenden(); adjSync(); paintPanel(); }
 if (t.dataset.tintAus) { ST.vor.adj = {...ADJ0, ...(ST.vor.adj || {}), tint: ''}; adjAnwenden(); adjSync(); paintPanel(); }
});
document.addEventListener('change', ev => { const t = ev.target; if (t.dataset && t.dataset.zpick && t.value) zoneWaehlen(t.value); });
/* Safari: langes Drücken im Bild startet keine Textauswahl und kein Kontextmenü */
['selectstart', 'contextmenu'].forEach(t => stage.addEventListener(t, ev => ev.preventDefault()));
document.addEventListener('selectstart', ev => { if (!ev.target.closest || !ev.target.closest('input,textarea')) { const el = ev.target.nodeType === 1 ? ev.target : ev.target.parentElement; if (el && !el.closest('input,textarea')) ev.preventDefault(); } });

/* Baukasten (Inaya 01.12.2026: „lose Teile der Haare auswählen, verschieben, größer/kleiner machen, grob ansetzen, wo was liegt“):
   „Stück wählen“ = alles, was mit der angetippten Stelle zusammenhängt (8 Nachbarn, Deckkraft > 20; daneben getippt: nächstes Stück bis 14 px);
   „Anordnen“ = Auswahl ziehen bzw. an einer Ecke größer/kleiner ziehen (um die Mitte); „Hinter den Avatar“ = Auswahl wandert auf die Unterlage.
   „Farbbereich“ = alle Stellen in ähnlicher Farbe (nicht nur zusammenhängende), z. B. nur das Grüne im Kleid, dann nur diese umfärben. */
function stueck(px, py) {
 const W = FIG.W, H = FIG.H, x0 = Math.round(px), y0 = Math.round(py); if (x0 < 0 || y0 < 0 || x0 >= W || y0 >= H) return false;
 const e = ST.vor.ebene.getContext('2d').getImageData(0, 0, W, H).data; let i0 = y0 * W + x0;
 if (e[i0 * 4 + 3] <= 20) { let best = -1, bd = 1e9; for (let dy = -14; dy <= 14; dy++) for (let dx = -14; dx <= 14; dx++) { const X = x0 + dx, Y = y0 + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (e[j * 4 + 3] > 20 && dx * dx + dy * dy < bd) { bd = dx * dx + dy * dy; best = j; } } if (best < 0) { toast('Hier ist kein Stück: genau auf das Teil tippen.'); return false; } i0 = best; }
 const m = WZ.sel || new Uint8Array(W * H), st = [i0]; m[i0] = 1;
 while (st.length) { const i = st.pop(), x = i % W; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const X = x + dx, j = i + dy * W + dx; if (X < 0 || X >= W || j < 0 || j >= W * H || m[j] || e[j * 4 + 3] <= 20) continue; m[j] = 1; st.push(j); } }
 for (let pass = 0; pass < 2; pass++) { const a = m.slice(); for (let i = W; i < W * H - W; i++) if (!a[i] && e[i * 4 + 3] && (a[i - 1] || a[i + 1] || a[i - W] || a[i + W])) m[i] = 1; }   /* weicher Rand gehört dazu */
 WZ.sel = m; WZ.selV = (WZ.selV || 0) + 1; return true;
}
function farbbereich(px, py) {
 const W = FIG.W, H = FIG.H, x0 = Math.round(px), y0 = Math.round(py); if (x0 < 0 || y0 < 0 || x0 >= W || y0 >= H) return false;
 const e = (ST.vor.haarBasis || ST.vor.ebene).getContext('2d').getImageData(0, 0, W, H).data, i0 = (y0 * W + x0) * 4; if (e[i0 + 3] < 30) { toast('Hier ist nichts vom Teil.'); return false; }   /* nach dem Umfärben nach den ursprünglichen Farben (dunkle Töne jeder Farbe sind sonst fast schwarz) */
 /* Nach dem Farbton (Inaya 06.12.2026: „alle Rottöne erkennen, dunkle und helle, und nur die“): angetippt eine bunte Farbe → alle Stellen mit
    ähnlichem Farbton, egal wie hell oder dunkel (dunkles Weinrot bis helles Rosa-Rot), aber nur, wo wirklich Farbe ist (Schwarz, Grau, Weiß nie,
    auch nicht mit leichtem Farbstich). Angetippt Schwarz/Grau/Weiß → alle unbunten Stellen ähnlicher Helligkeit. Toleranz = Breite des Farbtons. */
 const lch = (r, g, b) => { const [l, a2, b2] = lab(r, g, b); return [l, Math.hypot(a2, b2), Math.atan2(b2, a2) * 180 / Math.PI]; };
 const [L0, C0, h0] = lch(e[i0], e[i0 + 1], e[i0 + 2]), bunt0 = C0 >= 10 && C0 / (L0 + 12) >= .3, hT = 6 + WZ.tol * .4, m = WZ.sel || new Uint8Array(W * H), C = new Map(); let n = 0;
 for (let i = 0; i < W * H; i++) { const k = i * 4; if (e[k + 3] < 30) continue; const key = e[k] << 16 | e[k + 1] << 8 | e[k + 2]; let ok = C.get(key);
  if (ok === undefined) { const [l, c, h] = lch(e[k], e[k + 1], e[k + 2]), s2 = c / (l + 12);
   if (bunt0) { const dh = Math.abs(((h - h0) % 360 + 540) % 360 - 180); ok = c >= 7 && s2 >= .26 && dh <= hT; }
   else ok = (c < 9 || s2 < .2) && Math.abs(l - L0) <= WZ.tol * .55;
   C.set(key, ok); }
  if (ok) { m[i] = 1; n++; } }
 WZ.sel = m; WZ.selV = (WZ.selV || 0) + 1; return n > 0;
}
/* Antippen eines Objekts (Inaya 01.12.2026: „wenn man die Kugel antippt, soll man sie wieder bewegen und bearbeiten können“) */
function selTreffer(p) { const W = FIG.W, H = FIG.H, x0 = Math.round(p[0]), y0 = Math.round(p[1]), r = Math.max(4, Math.round(10 / (viewMatrix().a || 1)));
 for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const X = x0 + dx, Y = y0 + dy; if (X >= 0 && Y >= 0 && X < W && Y < H && WZ.sel[Y * W + X]) return true; } return false; }
function stueckAn(p, cv) { const W = FIG.W, H = FIG.H, x0 = Math.round(p[0]), y0 = Math.round(p[1]), r = Math.max(4, Math.round(12 / (viewMatrix().a || 1))), c0 = cv || (ST.vor && ST.vor.ebene); if (!c0) return false; let c = c0; if (!c.getContext) { c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; c.getContext('2d').drawImage(c0, 0, 0, FIG.W, FIG.H); }   /* gespeicherte Version ist ein Bild */
 const ax = Math.max(0, x0 - r), ay = Math.max(0, y0 - r), w = Math.min(W, x0 + r + 1) - ax, h = Math.min(H, y0 + r + 1) - ay; if (w <= 0 || h <= 0) return false;
 const d = c.getContext('2d').getImageData(ax, ay, w, h).data; let best = null, bd = 1e9;
 for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 20) { const dd = (ax + x - x0) ** 2 + (ay + y - y0) ** 2; if (dd < bd) { bd = dd; best = [ax + x, ay + y]; } }
 if (!best || cv) return !!best; WZ.sel = null; WZ.selMode = null; return stueck(best[0], best[1]); }
async function objektTipp(p) {
 if (ST.zone || ST.roh || ST.figEdit || !ST.cur || katOf(ST.k).raum) return;
 if (!ST.vor) { if (!ST.show || !stueckAn(p, ST.show)) return; await versionBearbeiten(); if (!ST.vor) return; }
 if (!stueckAn(p)) return; WZ.tool = 'anordnen'; rahmenKurz(); draw(); paintTools();
 toast('Ausgewählt: ziehen = verschieben, Ecke = größer/kleiner, Seitenmitte = verzerren');
}
/* Drehen beim Anordnen: Griff über dem Rahmen ziehen, rastet bei 0/90/180/270 Grad ein */
function drehGriff(b) { const k = viewMatrix().a || 1; return [(b[0] + b[2]) / 2, b[1] - 34 / k]; }
function drehTreffer(p) { const b = selBox(WZ.sel); if (!b) return false; const k = viewMatrix().a || 1, [hx, hy] = drehGriff(b); return Math.hypot(p[0] - hx, p[1] - hy) < 22 / k; }
const drehM = (a, cx, cy) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c, cx - c * cx + s * cy, cy - s * cx - c * cy]; };
function rotMalen() { const x = ST.vor.ebene.getContext('2d'), [cx, cy] = WZ.roC; aufMit(drehM(WZ.roA, cx, cy)); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, FIG.W, FIG.H); if (WZ.moveRest) x.drawImage(WZ.moveRest, 0, 0);
 x.imageSmoothingQuality = 'high'; x.setTransform(...drehM(WZ.roA, cx, cy)); x.drawImage(WZ.moveBase, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0); }
function rotEnde() { rotMalen(); const a = WZ.roA, [cx, cy] = WZ.roC, M = drehM(a, cx, cy);
 if (a) kiStueck(WZ.moveSel, x2 => x2.setTransform(...M));
 WZ.sel = selAusBild(x2 => { x2.imageSmoothingQuality = 'high'; x2.setTransform(...M); x2.drawImage(WZ.moveBase, 0, 0); }); WZ.selV = (WZ.selV || 0) + 1;
 WZ.moveBase = null; WZ.moveRest = null; WZ.moveSel = null; WZ.aufP = WZ.aufR = null; if (ST.vor) ST.vor.quelle = null; zoneMitwachsen(); toast(`Gedreht: ${Math.round(((a * 180 / Math.PI) % 360 + 360) % 360)}°`); }
/* Verzerren beim Anordnen (Inaya 23.12.2026: „nicht nur die Größe, auch verzerren, unten ein Punkt zum Hochziehen, schmaler oder breiter, Passform komplett individuell“):
   Griffe in der Mitte jeder Seite. Ziehen verschiebt nur diese Seite, die gegenüberliegende bleibt stehen; das KI-Bild an der Stelle wird genauso verzerrt. */
const seitenPunkte = b => [['t', (b[0] + b[2]) / 2, b[1]], ['b', (b[0] + b[2]) / 2, b[3]], ['l', b[0], (b[1] + b[3]) / 2], ['r', b[2], (b[1] + b[3]) / 2]];
function anordnenSeite(p) { const b = selBox(WZ.sel); if (!b) return null; const k = viewMatrix().a || 1; let best = null, bd = 24 / k;
 for (const [s0, x, y] of seitenPunkte(b)) { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = s0; } }
 if (best === 't') { const [hx, hy] = drehGriff(b); if (Math.hypot(p[0] - hx, p[1] - hy) < bd) return null; }   /* näher am Dreh-Griff: drehen */
 return best; }
function streckM(p) { const b = WZ.stB, s0 = WZ.stS, w0 = Math.max(1, b[2] - b[0]), h0 = Math.max(1, b[3] - b[1]), cl = v => Math.max(.1, Math.min(8, v));
 if (s0 === 'r') { const f = cl(Math.max(2, p[0] - b[0]) / w0); return [f, 0, 0, 1, b[0] * (1 - f), 0]; }
 if (s0 === 'l') { const f = cl(Math.max(2, b[2] - p[0]) / w0); return [f, 0, 0, 1, b[2] * (1 - f), 0]; }
 if (s0 === 'b') { const f = cl(Math.max(2, p[1] - b[1]) / h0); return [1, 0, 0, f, 0, b[1] * (1 - f)]; }
 const f = cl(Math.max(2, b[3] - p[1]) / h0); return [1, 0, 0, f, 0, b[3] * (1 - f)]; }
function trMalen(M) { const x = ST.vor.ebene.getContext('2d'); aufMit(M); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, FIG.W, FIG.H); if (WZ.moveRest) x.drawImage(WZ.moveRest, 0, 0);
 x.imageSmoothingQuality = 'high'; x.setTransform(...M); x.drawImage(WZ.moveBase, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0);
 if (WZ.unterBase && ST.vor.unter) { const u = ST.vor.unter.getContext('2d'); u.setTransform(1, 0, 0, 1, 0, 0); u.clearRect(0, 0, FIG.W, FIG.H); u.imageSmoothingQuality = 'high'; u.setTransform(...M); u.drawImage(WZ.unterBase, 0, 0); u.setTransform(1, 0, 0, 1, 0, 0); } }
function trEnde(M) {
 trMalen(M); const x = ST.vor.ebene.getContext('2d'), z = zoneFor(ST.g, ST.k, ST.sub), gleich = M[0] === 1 && M[3] === 1;
 if (z.schutz) { const img = x.getImageData(0, 0, FIG.W, FIG.H); let n = 0; for (let i = 0; i < z.schutz.length; i++) if (z.schutz[i] && img.data[i * 4 + 3]) { img.data[i * 4 + 3] = 0; n++; } if (n) x.putImageData(img, 0, 0); }
 if (WZ.moveSel) {
  if (!gleich) kiStueck(WZ.moveSel, x2 => x2.setTransform(...M));
  WZ.sel = selAusBild(x2 => { x2.imageSmoothingQuality = 'high'; x2.setTransform(...M); x2.drawImage(WZ.moveBase, 0, 0); }); WZ.selV = (WZ.selV || 0) + 1;
 } else if (!gleich) kiNeu(K => { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; c.getContext('2d').drawImage(K, 0, 0); const k2 = K.getContext('2d'); k2.clearRect(0, 0, FIG.W, FIG.H); k2.imageSmoothingQuality = 'high'; k2.setTransform(...M); k2.drawImage(c, 0, 0); k2.setTransform(1, 0, 0, 1, 0, 0); });
 WZ.moveBase = null; WZ.moveRest = null; WZ.moveSel = null; WZ.aufP = WZ.aufR = null; WZ.stB = null; if (ST.vor) ST.vor.quelle = null; zoneMitwachsen();
 toast(M[0] !== 1 ? `Breite ${Math.round(M[0] * 100)} %` : `Höhe ${Math.round(M[3] * 100)} %`); }
/* Ecken frei verzerren (Inaya 23.12.2026: „die Ecken auch verzerren, z. B. beim Rock die Ecken einzeln anpassen“): Umschalter neben „Anordnen“ (eckFrei,
   localStorage nf-studio-eck). An: jede Ecke einzeln ziehen, das Rechteck wird ein beliebiges Viereck (bilinear, gezeichnet als Dreiecksnetz quadNetz), eckige Griffe.
   Aus: Ecken vergrößern gleichmäßig wie bisher. KI-Bild, Aufsatz und Hinterhaare werden genauso verzerrt. */
function eckFrei() { if (WZ.eckF === undefined) { try { WZ.eckF = localStorage.getItem('nf-studio-eck') === '1'; } catch (e) { WZ.eckF = false; } } return WZ.eckF; }
function anordnenEckeI(p) { const b = selBox(WZ.sel); if (!b) return -1; let bi = -1, bd = 1e9; [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].forEach(([x, y], i) => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; bi = i; } }); return bi; }
function quadMap(b, Q) { const w = Math.max(1, b[2] - b[0]), h = Math.max(1, b[3] - b[1]);
 return (x, y) => { const u = (x - b[0]) / w, v = (y - b[1]) / h, a = (1 - u) * (1 - v), c = u * (1 - v), d = (1 - u) * v, e = u * v; return [a * Q[0][0] + c * Q[1][0] + d * Q[2][0] + e * Q[3][0], a * Q[0][1] + c * Q[1][1] + d * Q[2][1] + e * Q[3][1]]; }; }
/* Bild aus dem Rechteck r (Quelle, Figur-Koordinaten) über die Abbildung f ins Ziel zeichnen: Netz aus Dreiecken, je Dreieck affin, leicht überlappend gegen Nähte */
function quadNetz(cx, img, r, f, N = 14) {
 const W = r[2] - r[0], H = r[3] - r[1]; if (W <= 0 || H <= 0) return; const P = [], D = [];
 for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = r[0] + W * i / N, y = r[1] + H * j / N; P.push([x, y]); D.push(f(x, y)); }
 const tri = (a, b2, c) => { const s0 = P[a], s1 = P[b2], s2 = P[c], d0 = D[a], d1 = D[b2], d2 = D[c];
  const ux = s1[0] - s0[0], uy = s1[1] - s0[1], vx = s2[0] - s0[0], vy = s2[1] - s0[1], det = ux * vy - vx * uy; if (!det) return;
  const px = d1[0] - d0[0], py = d1[1] - d0[1], qx = d2[0] - d0[0], qy = d2[1] - d0[1];
  const A = (px * vy - qx * uy) / det, C = (-px * vx + qx * ux) / det, B = (py * vy - qy * uy) / det, Dd = (-py * vx + qy * ux) / det;
  const mx = (d0[0] + d1[0] + d2[0]) / 3, my = (d0[1] + d1[1] + d2[1]) / 3, gr = q => { const dx = q[0] - mx, dy = q[1] - my, l = Math.hypot(dx, dy) || 1; return [q[0] + dx / l * .7, q[1] + dy / l * .7]; };
  const g0 = gr(d0), g1 = gr(d1), g2 = gr(d2); cx.save(); cx.beginPath(); cx.moveTo(g0[0], g0[1]); cx.lineTo(g1[0], g1[1]); cx.lineTo(g2[0], g2[1]); cx.closePath(); cx.clip();
  cx.setTransform(A, B, C, Dd, d0[0] - A * s0[0] - C * s0[1], d0[1] - B * s0[0] - Dd * s0[1]); cx.drawImage(img, 0, 0); cx.restore(); };
 cx.imageSmoothingQuality = 'high'; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; tri(a, a + 1, a + N + 1); tri(a + 1, a + N + 2, a + N + 1); }
}
const quadR = (b, pad) => [Math.max(0, b[0] - pad), Math.max(0, b[1] - pad), Math.min(FIG.W, b[2] + 1 + pad), Math.min(FIG.H, b[3] + 1 + pad)];
function quadMalen() { const V = ST.vor, f = quadMap(WZ.qB, WZ.qQ), x = V.ebene.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, FIG.W, FIG.H); if (WZ.moveRest) x.drawImage(WZ.moveRest, 0, 0);
 quadNetz(x, WZ.moveBase, quadR(WZ.qB, 2), f);
 if (WZ.unterBase && V.unter) { const u = V.unter.getContext('2d'); u.setTransform(1, 0, 0, 1, 0, 0); u.clearRect(0, 0, FIG.W, FIG.H); quadNetz(u, WZ.unterBase, [0, 0, FIG.W, FIG.H], f); }
 if (WZ.aufP && V.auf) { const a = V.auf.getContext('2d'); a.setTransform(1, 0, 0, 1, 0, 0); a.clearRect(0, 0, FIG.W, FIG.H); if (WZ.aufR) a.drawImage(WZ.aufR, 0, 0); quadNetz(a, WZ.aufP, WZ.aufR ? quadR(WZ.qB, 14) : [0, 0, FIG.W, FIG.H], f); } }
function quadEnde() {
 quadMalen(); const V = ST.vor, f = quadMap(WZ.qB, WZ.qQ), b = WZ.qB, x = V.ebene.getContext('2d'), z = zoneFor(ST.g, ST.k, ST.sub);
 const gleich = WZ.qQ.every((q, i) => Math.hypot(q[0] - [b[0], b[2], b[0], b[2]][i], q[1] - [b[1], b[1], b[3], b[3]][i]) < .5);
 if (z.schutz) { const img = x.getImageData(0, 0, FIG.W, FIG.H); let n = 0; for (let i = 0; i < z.schutz.length; i++) if (z.schutz[i] && img.data[i * 4 + 3]) { img.data[i * 4 + 3] = 0; n++; } if (n) x.putImageData(img, 0, 0); }
 if (!gleich && V.genImg) { if (WZ.moveSel) { const P = kiStueckMaske(WZ.moveSel); kiNeu(K => quadNetz(K.getContext('2d'), P, quadR(b, 14), f)); }
  else kiNeu(K => { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; c.getContext('2d').drawImage(K, 0, 0); const k2 = K.getContext('2d'); k2.clearRect(0, 0, FIG.W, FIG.H); quadNetz(k2, c, [0, 0, FIG.W, FIG.H], f); }); }
 if (WZ.moveSel) { WZ.sel = selAusBild(x2 => quadNetz(x2, WZ.moveBase, quadR(b, 2), f)); WZ.selV = (WZ.selV || 0) + 1; }
 WZ.moveBase = null; WZ.moveRest = null; WZ.moveSel = null; WZ.aufP = WZ.aufR = null; WZ.qB = WZ.qQ = null; if (ST.vor) ST.vor.quelle = null; zoneMitwachsen(); if (!gleich) toast('Ecke verzerrt'); }
function anordnenEcke(p) { const b = selBox(WZ.sel); if (!b) return false; const k = viewMatrix().a || 1, r = 30 / k; return [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].some(([x, y]) => Math.hypot(p[0] - x, p[1] - y) < r); }
/* Rahmen beim Anordnen nur beim Berühren und kurz danach (Inaya 01.12.2026: „nervt, um zu sehen, ob es richtig liegt“); die Auswahl bleibt, ziehen verschiebt weiter */
const rahmenAn = () => !['anordnen', 'stueck'].includes(WZ.tool) || !!WZ.stroke || Date.now() < (WZ.rahmenBis || 0);
function rahmenKurz(ms = 2500) { WZ.rahmenBis = Date.now() + ms; clearTimeout(WZ.rahT); WZ.rahT = setTimeout(() => { if (typeof draw === 'function') draw(); }, ms + 60); }
function anordnenMalen(cx) {
 if (!ST.vor || !WZ.sel || !['anordnen', 'stueck'].includes(WZ.tool) || WZ.stroke === 'move' || WZ.stroke === 'scale2' || WZ.stroke === 'rot2' || WZ.stroke === 'stretch' || WZ.stroke === 'quad' || !rahmenAn()) return; const b = selBox(WZ.sel); if (!b) return; const k = viewMatrix().a || 1;
 cx.save(); cx.lineWidth = 2 / k; cx.setLineDash([8 / k, 6 / k]); cx.strokeStyle = '#ffffff'; cx.strokeRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); cx.setLineDash([]);
 { const [hx, hy] = drehGriff(b); cx.beginPath(); cx.moveTo((b[0] + b[2]) / 2, b[1]); cx.lineTo(hx, hy); cx.lineWidth = 2 / k; cx.strokeStyle = '#ffffff'; cx.stroke();   /* Dreh-Griff über dem Rahmen (Inaya 02.12.2026) */
  cx.beginPath(); cx.arc(hx, hy, 13 / k, 0, Math.PI * 2); cx.fillStyle = '#ffffff'; cx.fill(); cx.lineWidth = 2.5 / k; cx.strokeStyle = '#141218'; cx.stroke();
  cx.beginPath(); cx.arc(hx, hy, 6.5 / k, -Math.PI * .9, Math.PI * .55); cx.lineWidth = 2 / k; cx.stroke(); const ea = Math.PI * .55, ex = hx + Math.cos(ea) * 6.5 / k, ey = hy + Math.sin(ea) * 6.5 / k;
  cx.beginPath(); cx.moveTo(ex + 3.5 / k, ey - 1 / k); cx.lineTo(ex, ey); cx.lineTo(ex - .5 / k, ey - 4 / k); cx.stroke(); }
 for (const [x, y] of [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]]) { cx.beginPath(); if (eckFrei()) cx.rect(x - 10 / k, y - 10 / k, 20 / k, 20 / k); else cx.arc(x, y, 11 / k, 0, Math.PI * 2); cx.fillStyle = '#ffffff'; cx.fill(); cx.lineWidth = 2.5 / k; cx.strokeStyle = '#141218'; cx.stroke(); }
 for (const [s0, x, y] of seitenPunkte(b)) { const q = s0 === 't' || s0 === 'b', w = (q ? 26 : 10) / k, h = (q ? 10 : 26) / k;   /* Seitengriffe: Pillen, quer bzw. hochkant */
  cx.beginPath(); if (cx.roundRect) cx.roundRect(x - w / 2, y - h / 2, w, h, 5 / k); else cx.rect(x - w / 2, y - h / 2, w, h); cx.fillStyle = '#ffffff'; cx.fill(); cx.lineWidth = 2.5 / k; cx.strokeStyle = '#141218'; cx.stroke(); }
 cx.restore();
}
function selHinten() {
 const V = ST.vor; if (!V || !WZ.sel || typeof layOk !== 'function' || !layOk()) return; adjFest();
 vlPush(stand('zwei'));
 const W = FIG.W, H = FIG.H, m = WZ.sel, ex = V.ebene.getContext('2d'), img = ex.getImageData(0, 0, W, H), d = img.data, c = document.createElement('canvas'); c.width = W; c.height = H; const cx = c.getContext('2d'), sd = cx.createImageData(W, H);
 for (let i = 0; i < m.length; i++) if (m[i]) { for (let q = 0; q < 4; q++) sd.data[i * 4 + q] = d[i * 4 + q]; d[i * 4 + 3] = 0; }
 cx.putImageData(sd, 0, 0); ex.putImageData(img, 0, 0); unterCv().getContext('2d').drawImage(c, 0, 0); LAYV.unter = true; WZ.sel = null; WZ.selMode = null;
 toast(V.tausch ? 'Liegt jetzt vor dem Avatar (Ebene „' + (ST.k === 'haare' ? 'Haare' : 'Teil') + '“).' : 'Liegt jetzt hinter dem Avatar (Ebene „' + (ST.k === 'haare' ? 'Hinterhaare' : 'Unterlage') + '“).'); nachBearbeiten();   /* auf der getauschten Unterlage: nach vorn */ paintTools(); if (typeof paintLay === 'function') paintLay();
}

/* Auswahl = alles, was ein gezeichnetes Stück im Bild bedeckt (auch halbdurchsichtiger Rand), damit nichts davon an der alten Stelle bleibt */
function selAusBild(malen) { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d'); malen(x); const d = x.getImageData(0, 0, FIG.W, FIG.H).data, m = new Uint8Array(FIG.W * FIG.H); for (let i = 0; i < m.length; i++) if (d[i * 4 + 3]) m[i] = 1; return m; }
function lab(r, g, b) { const f = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, R = f(r), G = f(g), B = f(b);
 const X = (R * .4124 + G * .3576 + B * .1805) / .95047, Y = R * .2126 + G * .7152 + B * .0722, Z = (R * .0193 + G * .1192 + B * .9505) / 1.08883, h = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
 const fx = h(X), fy = h(Y), fz = h(Z); return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]; }

/* KI-Bild wandert mit (Inaya 01.12.2026: „wenn ich etwas verschiebe, soll sich das KI-Bild mitverschieben, damit ich immer an der richtigen Stelle zurückhole“):
   Wird nur eine Auswahl verschoben, vergrößert, gespiegelt oder kopiert, passiert dasselbe mit dem KI-Bild an dieser Stelle (Auswahl + 12 px Rand,
   damit Strähnenspitzen und Kanten mitkommen). Das Ergebnis wird das neue KI-Bild des Entwurfs (V.genImg, Verschiebung V.off wieder 0),
   Rückgängig stellt das alte wieder her (s.gi in snapshot). Wird das ganze Teil verschoben, wandert wie bisher das ganze KI-Bild (V.off). */
/* KI-Bild-Pinsel nach dem Umfärben (Inaya 01.12.2026): wurde das ganze Teil umgefärbt, malt der Pinsel das KI-Bild in derselben Farbe zurück
   (gleiche Zuordnung Helligkeit → Farbe, V.haarLut). Haut (warm) und heller Hintergrund des KI-Bilds bleiben, wie sie sind. */
function kiPinselQuelle() {
 const V = ST.vor, b = kiBild(); if (!b || !V.haarFarbe || !V.haarLut || typeof haarFaerben !== 'function' || !HAARFARBEN[V.haarFarbe]) return b;
 if (V.kiFarbCv && V.kiFarbCv._b === b && V.kiFarbCv._f === V.haarFarbe && V.kiFarbCv._l === V.haarLut) return V.kiFarbCv;
 const c = haarFaerben(b, HAARFARBEN[V.haarFarbe].p, V.haarLut), x = c.getContext('2d'), D = x.getImageData(0, 0, FIG.W, FIG.H), d = D.data, o = b.getContext('2d').getImageData(0, 0, FIG.W, FIG.H).data;
 const F = ST.figData && ST.figData[ST.g] ? ST.figData[ST.g].data : null;   /* wo das KI-Bild noch die Figur zeigt (Haut, Shorts) oder hellen Hintergrund: Originalfarbe */
 for (let i = 0; i < d.length; i += 4) { const r = o[i], g = o[i + 1], bl = o[i + 2], l = .299 * r + .587 * g + .114 * bl;
  const figGleich = F && F[i + 3] > 200 && Math.abs(F[i] - r) + Math.abs(F[i + 1] - g) + Math.abs(F[i + 2] - bl) < 42, hg = (!F || F[i + 3] < 30) && l > 225 && Math.max(r, g, bl) - Math.min(r, g, bl) < 16;
  if (figGleich || hg) { d[i] = r; d[i + 1] = g; d[i + 2] = bl; } }
 x.putImageData(D, 0, 0); c._b = b; c._f = V.haarFarbe; c._l = V.haarLut; return V.kiFarbCv = c;
}
function kiNeu(f) { const V = ST.vor, k = kiBild(); if (!k || V.tausch || V.tauschA) return;   /* auf der Unterlage bleibt das KI-Bild, wie es ist (gehört zum Teil) */ const K = document.createElement('canvas'); K.width = FIG.W; K.height = FIG.H; K.getContext('2d').drawImage(k, 0, 0); f(K);
 V.genImg = K; V.off = null; V.kiCv = K; V.geist = V.quelle = null; V.kiId = null; V.hgM = null; }
function kiStueckMaske(m) { const r = typeof haarMorph === 'function' ? haarMorph(m, 12, 'dil') : m, k = kiBild(), P = document.createElement('canvas'); P.width = FIG.W; P.height = FIG.H; const px = P.getContext('2d'); px.drawImage(k, 0, 0);
 const im = px.getImageData(0, 0, FIG.W, FIG.H); for (let i = 0; i < r.length; i++) if (!r[i]) im.data[i * 4 + 3] = 0; px.putImageData(im, 0, 0); return P; }
function kiStueck(m, transform) { if (!ST.vor || !ST.vor.genImg || !m) return; const P = kiStueckMaske(m); kiNeu(K => { const x = K.getContext('2d'); x.save(); x.imageSmoothingQuality = 'high'; transform(x); x.drawImage(P, 0, 0); x.restore(); }); }
function kiStueckPx(m, f, weg) { if (!ST.vor || !ST.vor.genImg || !m) return; const r = typeof haarMorph === 'function' ? haarMorph(m, 12, 'dil') : m;
 kiNeu(K => { const x = K.getContext('2d'), img = x.getImageData(0, 0, FIG.W, FIG.H), d = img.data, src = new Uint8ClampedArray(d), W = FIG.W, H = FIG.H;
  for (let i = 0; i < r.length; i++) { if (!r[i]) continue; const [X, Y] = f(i % W, (i / W) | 0); if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = (Y * W + X) * 4; for (let c = 0; c < 4; c++) d[j + c] = src[i * 4 + c]; }
  x.putImageData(img, 0, 0); }); }

/* Umschalter „Ecken frei verzerren“ (23.12.2026) */
document.addEventListener('click', ev => { if (!ev.target.closest('[data-eckfrei]')) return; WZ.eckF = !eckFrei(); try { localStorage.setItem('nf-studio-eck', WZ.eckF ? '1' : '0'); } catch (e) {}
 rahmenKurz(); paintTools(); draw(); toast(WZ.eckF ? 'Ecken frei verzerren: jede Ecke einzeln ziehen' : 'Ecken: gleichmäßig größer/kleiner'); });
