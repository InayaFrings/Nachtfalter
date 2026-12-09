/* Noctibat Fashion-Studio: Verlauf ohne Grenze (Inaya 01.12.2026: „so oft zurück, wie ich möchte, auch nachdem ich gespeichert und den Artikel
   wieder geöffnet habe“). Ersetzt snapshot/stand/standSetzen/wzUndo/wzRedo aus werkzeug.js.
   - Jeder Schritt ist ein Eintrag {lay, img, k, off, gi, gid}: lay = 'teil' | 'unter', img = ImageData (nur die letzten 8 im Speicher),
     k = Schlüssel der PNG/WebP-Kopie im Gerätespeicher (IndexedDB, kvPut), gi/gid = KI-Bild zu diesem Stand (seit „KI-Bild wandert mit“).
     Dazu 'zwei' (Teil + Unterlage auf einmal, „Hinter den Avatar“) und 'voll' (ganzer Stand vor einem neuen KI-Entwurf, Laden eines KI-Bilds,
     „Diese Version bearbeiten“, Hochladen, Wiederherstellen): Zurück holt dann den ganzen vorherigen Stand zurück.
   - Je Entwurf gespeichert unter 'verlauf:<entwurf>' (Liste) und 'vb:<entwurf>:<n>' (Bilder), 'vg:<entwurf>:<id>' (KI-Bilder). Bleibt nach
     Speichern, Schließen, Neuladen; liegt auf diesem Gerät. Höchstens VL_MAX Schritte je Entwurf (älteste fallen weg).
   - Rückgängig lädt ältere Schritte bei Bedarf aus dem Gerätespeicher (kurz „Lädt …“). */
const VL_MAX = 1000, VL_MEM = 8;
const VLV = {pid: null, seq: 0, giMap: new Map(), t: null, laden: null};
const vlCv = () => { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; return c; };
const vlPid = () => (ST.cur && !ST.figEdit) ? ST.cur.id : null;
function vlE(lay) { const V = ST.vor, c = layCv(lay); return {lay, img: c.getContext('2d').getImageData(0, 0, FIG.W, FIG.H), k: null, off: kiOff().slice(), gi: lay === 'teil' ? V.genImg : undefined, gid: null}; }
stand = function (lay = 'teil') { if (lay === 'zwei') { const V = ST.vor, A = V && (V.tauschA ? V.ebene : V.auf); return {lay, a: vlE('teil'), b: vlE('unter'), ...(A && typeof cvLeer === 'function' && !cvLeer(A) ? {c: vlE('auf')} : {})}; }   /* c = Aufsatz (wandert beim Verschieben/Größe mit, v1214) */ if (lay === 'voll') return vollStand(ST.vor); return vlE(lay); };
function vollStand(V) { if (!V || !V.ebene || V.raum) return null; if (V.tausch) V = {...V, ebene: V.unter || V.ebene, unter: V.unter ? V.ebene : null, tausch: false}; if (V.tauschA) V = {...V, ebene: V.auf || V.ebene, auf: V.auf ? V.ebene : null, tauschA: false};   /* echte Reihenfolge */
 const t = {lay: 'teil', img: V.ebene.getContext('2d').getImageData(0, 0, FIG.W, FIG.H), k: null, off: (V.off ? [V.off[0] || 0, V.off[1] || 0, V.off[2] || 1] : [0, 0, 1]), gi: V.genImg, gid: null};
 const u = V.unter && typeof cvLeer === 'function' && !cvLeer(V.unter) ? {lay: 'unter', img: V.unter.getContext('2d').getImageData(0, 0, FIG.W, FIG.H), k: null} : null;
 const au = V.auf && typeof cvLeer === 'function' && !cvLeer(V.auf) ? {lay: 'auf', img: V.auf.getContext('2d').getImageData(0, 0, FIG.W, FIG.H), k: null} : null;   /* Aufsatz */
 return {lay: 'voll', t, u, au, tu: V.teilUnten ? 1 : 0, kiId: V.kiId || null}; }
snapshot = function () { if (!ST.vor) return; const lay = ST.figEdit ? 'teil' : (ST.lay || 'teil'); vlPush(stand(lay)); };
/* Ganzen Stand merken, bevor er ersetzt wird (neuer KI-Entwurf, KI-Bild laden, Version bearbeiten, Hochladen, Verwerfen, Speichern) */
function verlaufWechsel(alt, sv) { if (ST.figEdit) return; vlCheck(); const s = vollStand(alt); if (s && vlPid()) { if (sv) s.sv = 1; vlPush(s); } }
function vlPush(e) { if (!e) return; vlCheck(); WZ.undo.push(e); vlRedoWeg(); vlKappen(); vlSichern(); }
function vlKappen() { while (WZ.undo.length > VL_MAX) vlWeg(WZ.undo.shift()); }
function vlRedoWeg() { for (const e of WZ.redo) vlWeg(e); WZ.redo = []; }
function vlTeile(e) { return e.lay === 'zwei' ? [e.a, e.b, e.c].filter(Boolean) : e.lay === 'voll' ? [e.t, e.u, e.au].filter(Boolean) : [e]; }
function vlWeg(e) { if (!e || ST.figEdit) return; for (const x of vlTeile(e)) if (x.k) kvPut(x.k, undefined).catch(() => {}); }
/* Entwurf gewechselt (öffnen, neu, schließen, übertragen): alten Verlauf speichern, neuen laden. Nicht beim Bearbeiten der Grundfigur. */
function vlCheck() {
 if (ST.figEdit) return; const pid = vlPid(); if (pid === VLV.pid) return;
 const alt = VLV.pid, U = WZ.undo, R = WZ.redo; clearTimeout(VLV.t); if (alt) vlSchreiben(alt, U, R, true);
 VLV.pid = pid; WZ.undo = []; WZ.redo = []; if (pid) vlLaden(pid);
}
/* Bilder in den Gerätespeicher, ältere aus dem Arbeitsspeicher nehmen, Liste speichern (nacheinander, nie zwei gleichzeitig) */
function vlSichern() { clearTimeout(VLV.t); VLV.t = setTimeout(() => vlSchreiben(), 400); }
async function vlBlob(img) { const c = vlCv(); c.getContext('2d').putImageData(img, 0, 0); return await new Promise(r => c.toBlob(r, 'image/png')); }
async function vlGiId(gi, pid) { if (!gi) return null; if (gi._gid) return gi._gid; const id = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); gi._gid = id;
 const c = vlCv(); c.getContext('2d').drawImage(gi, 0, 0, FIG.W, FIG.H); const b = await new Promise(r => c.toBlob(r, 'image/webp', .92));
 await kvPut('vg:' + pid + ':' + id, b); vlGiMerk(id, gi); return id; }
function vlGiMerk(id, gi) { VLV.giMap.delete(id); VLV.giMap.set(id, gi); while (VLV.giMap.size > 24) VLV.giMap.delete(VLV.giMap.keys().next().value); }
VLV.q = Promise.resolve();
function vlSchreiben(pid = VLV.pid, U = WZ.undo, R = WZ.redo, weg) { return VLV.q = VLV.q.then(() => vlSchreiben1(pid, U, R, weg)).catch(e => console.warn('Verlauf speichern', e)); }
async function vlSchreiben1(pid, U, R, weg) {
 if (!pid) return;
 for (const liste of [U, R]) for (const e of liste) { const g = e.lay === 'voll' ? e.t : e.lay === 'teil' ? e : null; if (g && g.gi && !g.gid) g.gid = await vlGiId(g.gi, pid);
  for (const x of vlTeile(e)) if (!x.k && x.img) { const k = 'vb:' + pid + ':' + (++VLV.seq) + Date.now().toString(36); await kvPut(k, await vlBlob(x.img)); x.k = k; } }
 /* nur die letzten VL_MEM Schritte (und Wiederholen) behalten ihre Bilder im Arbeitsspeicher; beim Wechsel des Entwurfs gar keine */
 U.forEach((e, i) => { if (weg || i < U.length - VL_MEM) for (const x of vlTeile(e)) if (x.k) { x.img = null; if (x.gid) x.gi = undefined; } });
 const m = e => e.lay === 'zwei' ? {lay: 'zwei', a: m(e.a), b: m(e.b), c: e.c ? m(e.c) : null} : e.lay === 'voll' ? {lay: 'voll', t: m(e.t), u: e.u ? m(e.u) : null, au: e.au ? m(e.au) : null, tu: e.tu, kiId: e.kiId, sv: e.sv || 0, x: e.x ? e.x.map(q => ({lay: 'ex', n: q.n, t: q.t, h: q.h, k: q.k})) : null} : {lay: e.lay, k: e.k, off: e.off, gid: e.gid || null, ...(e.x >= 0 ? {x: e.x} : {})};
 await kvPut('verlauf:' + pid, {u: U.map(m), r: R.map(m), ts: Date.now()});
}
/* Verlauf eines Entwurfs aus dem Gerätespeicher holen (was inzwischen schon dazukam, bleibt oben drauf) */
async function vlLaden(pid) {
 await VLV.q; const d = await kvGet('verlauf:' + pid).catch(() => null); if (VLV.pid !== pid) return; if (!d) return paintTools();
 const z = m => m.lay === 'zwei' ? {lay: 'zwei', a: z(m.a), b: z(m.b), ...(m.c ? {c: z(m.c)} : {})} : m.lay === 'voll' ? {lay: 'voll', t: z(m.t), u: m.u ? z(m.u) : null, au: m.au ? z(m.au) : null, tu: m.tu, kiId: m.kiId, sv: m.sv || 0, ...(m.x ? {x: m.x.map(q => ({lay: 'ex', n: q.n, t: q.t, h: q.h, k: q.k, img: null}))} : {})} : {lay: m.lay, k: m.k, img: null, off: m.off, gid: m.gid, gi: undefined, ...(m.x >= 0 ? {x: m.x} : {})};
 const neu = WZ.undo.length; WZ.undo = (d.u || []).map(z).concat(WZ.undo); if (!neu && !WZ.redo.length) WZ.redo = (d.r || []).map(z); vlKappen(); paintTools();
}
/* Bilder eines Schritts bei Bedarf aus dem Gerätespeicher holen */
async function vlBild(k) { const b = await kvGet(k); if (!b) throw new Error('Schritt nicht mehr gespeichert'); const bm = await createImageBitmap(b), c = vlCv(), x = c.getContext('2d'); x.drawImage(bm, 0, 0); return x.getImageData(0, 0, FIG.W, FIG.H); }
async function vlGi(gid) { if (VLV.giMap.has(gid)) return VLV.giMap.get(gid); const b = await kvGet('vg:' + VLV.pid + ':' + gid); if (!b) return null; const bm = await createImageBitmap(b), c = vlCv(); c.getContext('2d').drawImage(bm, 0, 0); c._gid = gid; vlGiMerk(gid, c); return c; }
async function vlBereit(e) { for (const x of vlTeile(e)) { if (!x.img && x.k) x.img = await vlBild(x.k); } const g = e.lay === 'voll' ? e.t : e; if (g && g.lay === 'teil' && g.gi === undefined && g.gid) g.gi = await vlGi(g.gid); return e; }
/* Stand setzen (Bilder müssen geladen sein). 'voll' baut den ganzen Arbeitsstand neu auf, auch wenn gerade keiner offen ist (nach Speichern/Verwerfen). */
standSetzen = function (s) {
 if (s.lay === 'zwei') { standSetzen(s.a); standSetzen(s.b); if (s.c) standSetzen(s.c); return; }
 if (s.lay === 'voll') { const c = vlCv(); c.getContext('2d').putImageData(s.t.img, 0, 0); const alt = ST.vor || {}, o = s.t.off;
  let checks = alt.checks; if (!checks) try { checks = pruefe(ST.fig[ST.g], c, zoneFor(ST.g, ST.k, ST.sub), ST.k); } catch (e) { checks = []; }
  ST.vor = {seed: 0, prompt: '', ...alt, ebene: c, genImg: s.t.gi !== undefined ? s.t.gi : alt.genImg || null, off: o && (o[0] || o[1] || o[2] !== 1) ? o.slice() : null, teilUnten: !!s.tu, unter: null, auf: null, tauschA: false,
   kiCv: null, geist: null, quelle: null, hgM: null, haarBasis: null, unterBasis: null, farbReg: null, kiAdj: null, kiId: s.kiId || null, checks, tausch: false};
  if (s.u) unterCv().getContext('2d').putImageData(s.u.img, 0, 0); if (s.au && typeof aufCv === 'function') aufCv().getContext('2d').putImageData(s.au.img, 0, 0); ST.show = c; ST.showV = null; ST.roh = null; if (ST.lay === 'unter' && typeof ebTausch === 'function' && typeof layOk === 'function' && layOk()) ebTausch(); if (ST.lay === 'auf' && typeof ebTauschA === 'function' && typeof layOk === 'function' && layOk()) ebTauschA(); return; }
 const V = ST.vor; layCv(s.lay || 'teil').getContext('2d').putImageData(s.img, 0, 0);
 if ((s.lay || 'teil') === 'teil') { if (s.gi !== undefined && s.gi !== V.genImg) { V.genImg = s.gi; V.kiCv = V.geist = V.quelle = null; } kiOffSetzen(s.off); }
};
const vlOben = () => WZ.undo[WZ.undo.length - 1];
async function vlHol(u) { if (vlTeile(u).some(x => !x.img)) { VLV.laden = 1; toast('Lädt …'); } try { await vlBereit(u); } finally { VLV.laden = null; } }
/* Zurück: geht immer weiter, auch über Speichern, neue KI-Entwürfe und erneutes Öffnen hinweg */
wzUndo = async function () {
 vlCheck(); if (!WZ.undo.length || VLV.laden) return;
 if (!ST.vor && vlOben().lay !== 'voll') { if (!ST.showV || typeof versionBearbeiten !== 'function') return; await versionBearbeiten(); if (!ST.vor || !WZ.undo.length) return; }   /* gespeicherte Version erst wieder bearbeitbar machen */
 let u = vlOben();
 try { await vlHol(u); } catch (e) { WZ.undo.pop(); toast('Dieser Schritt ist nicht mehr da.'); return paintTools(); }
 if (!ST.vor && u.sv) {   /* gerade gespeichert: erst den gespeicherten Stand wieder bearbeitbar machen, dann einen Schritt zurück */
  WZ.undo.pop(); standSetzen(u); vlWeg(u); if (!WZ.undo.length) { vlSichern(); nachBearbeiten(); if (typeof paintKats === 'function') paintKats(); paintPanel(); return paintTools(); }
  u = vlOben(); try { await vlHol(u); } catch (e) { WZ.undo.pop(); vlSichern(); nachBearbeiten(); paintPanel(); return paintTools(); }
 }
 const vorher = ST.vor ? (u.lay === 'voll' ? vollStand(ST.vor) : stand(u.lay)) : null;
 WZ.undo.pop(); if (vorher) WZ.redo.push(vorher); standSetzen(u); vlWeg(u); vlSichern(); nachBearbeiten();
 if (u.lay === 'voll') { if (typeof paintKats === 'function') paintKats(); paintPanel(); } paintTools(); if (typeof sicherungBald === 'function') sicherungBald();
};
wzRedo = async function () {
 vlCheck(); if (!WZ.redo.length || !ST.vor || VLV.laden) return; const u = WZ.redo[WZ.redo.length - 1];
 try { await vlHol(u); } catch (e) { WZ.redo.pop(); toast('Dieser Schritt ist nicht mehr da.'); return paintTools(); }
 WZ.redo.pop(); WZ.undo.push(u.lay === 'voll' ? vollStand(ST.vor) : stand(u.lay)); standSetzen(u); vlWeg(u); vlSichern(); nachBearbeiten();
 if (u.lay === 'voll') paintPanel(); paintTools(); if (typeof sicherungBald === 'function') sicherungBald();
};
/* Entwurf gelöscht: Verlauf mit löschen */
async function verlaufLoeschen(pid) { const d = await kvGet('verlauf:' + pid).catch(() => null); if (d) for (const m of [...(d.u || []), ...(d.r || [])]) for (const x of (m.lay === 'zwei' ? [m.a, m.b, m.c].filter(Boolean) : m.lay === 'voll' ? [m.t, m.u, m.au] : [m])) if (x && x.k) kvPut(x.k, undefined).catch(() => {}); kvPut('verlauf:' + pid, undefined).catch(() => {}); }
/* Wechsel des Entwurfs erkennen (nach jedem Zeichnen der Spalte); ohne offenes Teil (nach dem Speichern) Zurück trotzdem oben links zeigen */
{ const pp = paintPanel; paintPanel = async function () { const r = await pp.apply(this, arguments); vlCheck(); return r; }; }
{ const pt = paintTools; paintTools = function () { pt.apply(this, arguments); const L = $('stageL'); if (!L || ST.figEdit || ST.zone || !ST.cur || ST.vor || !WZ.undo.length || !$('tools').hidden) return;
  if (!ST.showV && vlOben().lay !== 'voll') return;
  L.innerHTML = `<button class="pill ico" data-tool-undo="1" title="Rückgängig: weiter zurück, auch vor das Speichern" aria-label="Rückgängig">${svgI('undo')}</button>`; L.hidden = false; }; }
addEventListener('pagehide', () => { vlSchreiben(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) vlSchreiben(); });
