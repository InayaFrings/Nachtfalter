/* Formgitter (seit 05.12.2026, wie „Formgitter“/Puppet Warp in Photoshop; Inaya: „dieselben Möglichkeiten wie mit Photoshop“):
   Pins aufs Teil setzen (antippen), an einem Pin ziehen: das Teil biegt sich mit, alle anderen Pins halten fest, Formen bleiben dabei starr
   (Kragen, Nähte, Aufdruck verbiegen sich nicht, Moving Least Squares wie in auto.js). Pin antippen ohne zu ziehen = Pin entfernen.
   Das KI-Bild wird genauso verformt (Pinsel „KI-Bild“ passt danach weiter). */
const GT = {pins: [], vor: null, drag: -1, p0: null, base: null, cur: null, raf: 0, moved: false};
function gtCheck() { if (GT.vor !== ST.vor) { GT.pins = []; GT.vor = ST.vor; } }
function gtFloat(img) { const d = img.data, o = new Float32Array(d.length); for (let i = 0; i < d.length; i++) o[i] = d[i]; return o; }
function gtPut(cv, F) { const x = cv.getContext('2d'), im = x.createImageData(FIG.W, FIG.H); for (let i = 0; i < F.length; i++) im.data[i] = F[i]; x.putImageData(im, 0, 0); }
function gtQ() { return GT.pins.map((q, i) => i === GT.drag ? GT.cur : q); }
function gtMalen() { if (!GT.base || GT.drag < 0) return; gtPut(teilEb(ST.vor), autoMlsWarp(GT.base, GT.p0, gtQ(), 8)); draw(); }
function gitterMalen(cx) {
 if (WZ.tool !== 'gitter' || !ST.vor) return; gtCheck(); const k = viewMatrix().a || 1, Q = GT.drag >= 0 ? gtQ() : GT.pins;
 cx.save(); cx.lineWidth = 1.4 / k; cx.strokeStyle = 'rgba(255,255,255,.35)';   /* feine Linien zwischen den Pins: man sieht, was zusammenhängt */
 for (let i = 0; i < Q.length; i++) for (let j = i + 1; j < Q.length; j++) if (Math.hypot(Q[i][0] - Q[j][0], Q[i][1] - Q[j][1]) < 260) { cx.beginPath(); cx.moveTo(Q[i][0], Q[i][1]); cx.lineTo(Q[j][0], Q[j][1]); cx.stroke(); }
 Q.forEach((q, i) => { const r = (i === GT.drag ? 9 : 7) / k; cx.beginPath(); cx.arc(q[0], q[1], r, 0, Math.PI * 2); cx.fillStyle = i === GT.drag ? '#fff' : '#f2d94e'; cx.fill(); cx.lineWidth = 2.2 / k; cx.strokeStyle = '#141016'; cx.stroke(); });
 cx.restore();
}
function gtTreffer(p) { const k = viewMatrix().a || 1; let bi = -1, bd = (24 / k) ** 2; GT.pins.forEach((q, i) => { const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; if (d < bd) { bd = d; bi = i; } }); return bi; }
function gtAufTeil(p) { const x = Math.round(p[0]), y = Math.round(p[1]); if (x < 0 || y < 0 || x >= FIG.W || y >= FIG.H) return false;
 const d = teilEb(ST.vor).getContext('2d').getImageData(Math.max(0, x - 6), Math.max(0, y - 6), 13, 13).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) return true; return false; }
$('stage').addEventListener('pointerdown', ev => {
 if (WZ.tool !== 'gitter' || !ST.vor || ST.roh || ST.zone || ST.figEdit || ev.target.closest('.tools,.stagebar,.raum,.lay,#stageL,#stageM,input,button,label,select')) return;
 if (WZ.ptr.size >= 1) return;                                     /* zweiter Finger: Zoomen macht werkzeug.js */
 gtCheck(); const p = toFig(ev), i = gtTreffer(p);
 if (i < 0) { if (!gtAufTeil(p)) return;                          /* daneben: Ansicht verschieben wie sonst */
  ev.stopImmediatePropagation(); GT.pins.push(p); draw(); paintTools(); if (GT.pins.length === 1) toast('Pin gesetzt. Setz weitere Pins (die halten fest) und zieh dann an einem Pin.'); return; }
 ev.stopImmediatePropagation(); try { $('stage').setPointerCapture(ev.pointerId); } catch (e) {} adjFest(); snapshot();
 GT.drag = i; GT.p0 = GT.pins.map(q => q.slice()); GT.cur = p.slice(); GT.d0 = [p[0] - GT.pins[i][0], p[1] - GT.pins[i][1]]; GT.moved = false;
 GT.base = gtFloat(teilEb(ST.vor).getContext('2d').getImageData(0, 0, FIG.W, FIG.H)); GT.id = ev.pointerId;
}, true);
$('stage').addEventListener('pointermove', ev => {
 if (GT.drag < 0 || ev.pointerId !== GT.id) return; ev.stopImmediatePropagation(); const p = toFig(ev);
 GT.cur = [p[0] - GT.d0[0], p[1] - GT.d0[1]]; if (Math.hypot(GT.cur[0] - GT.p0[GT.drag][0], GT.cur[1] - GT.p0[GT.drag][1]) > 2) GT.moved = true;
 if (GT.moved && !GT.raf) GT.raf = requestAnimationFrame(() => { GT.raf = 0; gtMalen(); });
}, true);
const gtEnde = ev => {
 if (GT.drag < 0 || ev.pointerId !== GT.id) return; ev.stopImmediatePropagation(); if (GT.raf) { cancelAnimationFrame(GT.raf); GT.raf = 0; }
 const i = GT.drag;
 if (!GT.moved) { GT.pins.splice(i, 1); WZ.undo.pop(); GT.drag = -1; GT.base = null; draw(); paintTools(); return; }   /* nur angetippt: Pin weg */
 const P = GT.p0, Q = gtQ(); gtPut(teilEb(ST.vor), autoMlsWarp(GT.base, P, Q, 6));
 if (ST.vor.genImg && !ST.vor.tausch && !ST.vor.tauschA) kiNeu(K => { const kx = K.getContext('2d'), im = kx.getImageData(0, 0, FIG.W, FIG.H), F = gtFloat(im); for (let j = 3; j < F.length; j += 4) F[j] = 255;
  const o = autoMlsWarp(F, P, Q, 6); for (let j = 0; j < o.length; j += 4) if (!o[j + 3]) { o[j] = im.data[j]; o[j + 1] = im.data[j + 1]; o[j + 2] = im.data[j + 2]; o[j + 3] = 255; } gtPut(K, o); });
 GT.pins = Q.map(q => q.slice()); GT.drag = -1; GT.base = null; zoneMitwachsen(); nachBearbeiten(); draw();
};
$('stage').addEventListener('pointerup', gtEnde, true); $('stage').addEventListener('pointercancel', gtEnde, true);
function gtLeeren() { GT.pins = []; draw(); paintTools(); }
document.addEventListener('click', ev => { if (ev.target.closest('[data-gt-weg]')) gtLeeren(); });
