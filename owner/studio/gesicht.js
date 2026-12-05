/* Standard-Gesicht der Grundfiguren (Inaya 05.12.2026): Der Kopf der Grundfiguren ist seit heute leer (ohne Augen, Brauen, Nase, Mund,
   aus ihrem Bild mit den gesichtslosen Avataren, Körper unverändert, alte Figuren in figuren/v4/). Das Gesicht kommt als vier eigene Ebenen
   darüber, an derselben Stelle wie vorher. Inhalt fehlt noch: die Bilder figuren/gesicht/<figur>-<ebene>.png legt Claude erst an, wenn Inaya es sagt.
   Nase (haut: 1) soll später mit dem Hautton eingefärbt werden. In Noctibat ist davon noch nichts (erst nach Inayas Freigabe). */
const GESICHT_EB = [   /* von oben nach unten, wie in der Ebenen-Leiste */
 {k: 'brauen', n: 'Augenbrauen'},
 {k: 'augen', n: 'Augen'},
 {k: 'mund', n: 'Mund'},
 {k: 'nase', n: 'Nase', haut: 1}
];
/* Lage je Figur (x0, y0, x1, y1 in Figur-Koordinaten 768 × 1600), gemessen an den alten Figuren (figuren/v4/) */
const GESICHT_BOX = {
 frau: {brauen: [274, 220, 476, 258], augen: [270, 245, 486, 318], nase: [359, 282, 393, 330], mund: [349, 326, 403, 358]},
 mann: {brauen: [274, 197, 477, 235], augen: [272, 224, 480, 294], nase: [360, 262, 394, 310], mund: [351, 312, 403, 340]}
};
const GESICHT_V = 1;
const GSV = {};   /* sichtbar je Ebene */
GESICHT_EB.forEach(e => { GSV[e.k] = true; });
const GSI = {};   /* geladene Bilder: g-k → Image | null (gibt es noch nicht) */
let GSEL = null, GSELT = 0;   /* angetippte Gesichts-Ebene: ihre Stelle leuchtet kurz im Bild */
function gesichtBild(g, k) {
 const id = g + '-' + k; if (id in GSI) return GSI[id];
 GSI[id] = null; loadImg(`figuren/gesicht/${id}.png?v=${GESICHT_V}`).then(im => { GSI[id] = im; draw(); paintLay(); }).catch(() => {});
 return null;
}
const gesichtLeer = (g, k) => !gesichtBild(g, k);
/* Zeichnen: über der Grundfigur, unten Nase, dann Mund, Augen, Augenbrauen */
function gesichtMalen(x, g) {
 if (!GESICHT_BOX[g]) return;
 for (let i = GESICHT_EB.length - 1; i >= 0; i--) { const e = GESICHT_EB[i]; if (!GSV[e.k]) continue; const im = gesichtBild(g, e.k); if (im) x.drawImage(im, 0, 0); }
 if (GSEL && Date.now() - GSELT < 2600) { const b = GESICHT_BOX[g][GSEL]; if (b) { x.save(); x.strokeStyle = '#c9a7ff'; x.lineWidth = 2; x.setLineDash([6, 4]); x.fillStyle = 'rgba(170,110,255,.18)'; x.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); x.strokeRect(b[0] + .5, b[1] + .5, b[2] - b[0] - 1, b[3] - b[1] - 1); x.restore(); } }
}
function gesichtRows(row) {
 const g = ST.g; if (!GESICHT_BOX[g]) return '';
 return GESICHT_EB.map(e => row('', e.n, (gesichtLeer(g, e.k) ? 'Standard, noch leer' : 'Standard') + (e.haut ? ' · nimmt den Hautton an' : ''), GSEL === e.k && Date.now() - GSELT < 2600,
  `<button class="pill ico lk" data-gsv="${e.k}" title="${GSV[e.k] ? 'Ausblenden' : 'Einblenden'}" aria-label="${GSV[e.k] ? 'Ausblenden' : 'Einblenden'}">${svgI(GSV[e.k] ? 'auge' : 'augeZu')}</button>`,
  `<button class="pill ico lk" data-gsel="${e.k}" title="Zeigen, wo die Ebene sitzt" aria-label="Zeigen, wo ${e.n} sitzt">${svgI('markieren')}</button>`, null)).join('');
}
document.addEventListener('click', e => {
 const t = e.target.closest('[data-gsv],[data-gsel]'); if (!t) return; e.stopPropagation();
 if (t.dataset.gsv) { GSV[t.dataset.gsv] = !GSV[t.dataset.gsv]; draw(); paintLay(); return; }
 GSEL = t.dataset.gsel; GSELT = Date.now(); const b = GESICHT_BOX[ST.g] && GESICHT_BOX[ST.g][GSEL];
 if (b && !GSV[GSEL]) GSV[GSEL] = true;
 draw(); paintLay(); setTimeout(() => { draw(); paintLay(); }, 2700);
}, true);
