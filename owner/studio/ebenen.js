/* Noctibat Fashion-Studio: Ebenen, Stift, Pipette, Vollbild (Inaya 01.12.2026: „an den Seiten eine Ebenenskala: unten der Avatar, darüber die Haare,
   und unter den Avatar noch eine Ebene, auf die ich mit dem Stift malen kann, z. B. Lücken im Hintergrund in der Farbe der Haare zumalen; Pipette;
   den Arbeitsbereich groß machen, Werkzeuge links, Ebenen und Farben rechts“).
   Ebenen von oben nach unten: Teil (Haare, Oberteil …), Avatar (Grundfigur, nie veränderbar), Unterlage (liegt unter dem Avatar).
   Das Teil lässt sich auch unter den Avatar schieben. Beim Speichern wird alles zu EINER Ebene zusammengesetzt, damit Noctibat nichts Neues
   können muss: was unter dem Avatar liegt, zählt nur dort, wo der Avatar durchsichtig ist (genau das, was man im Studio sieht).
   Teil und Unterlage werden zusätzlich getrennt in der Version gemerkt (v.teil, v.unter), damit „Diese Version bearbeiten“ wieder Ebenen hat. */
const STIFT = {farbe: (() => { try { return localStorage.getItem('nf-studio-stift') || '#4a2c17'; } catch (e) { return '#4a2c17'; } })()};
const LAYV = {teil: true, unter: true, auf: true, ki: (() => { try { return localStorage.getItem('nf-studio-kiv') !== '0'; } catch (e) { return true; } })()};   /* sichtbar; ki = KI-Bild als unterste Ebene (Inaya 01.12.2026), gemerkt in localStorage */
const LAYO = {teil: 100, fig: 100, unter: 100, auf: 100, ki: 100};   /* Deckkraft je Ebene, nur zum Ansehen beim Arbeiten (Inaya 01.12.2026: Teil runterstellen, um die Linien des Körpers zu sehen); gespeichert wird immer voll */
ST.lay = 'teil';
Object.assign(ICO, {
 schnitt: '<circle cx="9" cy="5.5" r="2.5"/><path d="M5.5 21v-8.5a3.5 3.5 0 0 1 7 0V21" stroke-dasharray="2.2 1.8"/><circle cx="17" cy="17" r="2"/><circle cx="17" cy="10" r="2"/><path d="M18.6 15.8L22 9M18.6 11.2L22 18"/>',
 vorhol: '<path d="M12 20V8M7 12l5-5 5 5"/><rect x="4" y="3" width="16" height="3" rx="1" fill="currentColor" opacity=".35"/>',
 hinschieb: '<path d="M12 4v12M7 12l5 5 5-5"/><rect x="4" y="18" width="16" height="3" rx="1" fill="currentColor" opacity=".35"/>',
 holen: '<path d="M14.5 4.5l5 5L10 19H5v-5z"/><path d="M3 8a5 5 0 0 1 8-4"/><path d="M3 4v4h4"/>',
 stift: '<path d="M4 20l1.2-4.6L16.5 4.1a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8z"/><path d="M14.5 6l3.5 3.5"/>',
 pipette: '<path d="M14.5 4.5l5 5"/><path d="M17.5 2.8a2 2 0 0 1 2.8 2.8l-2.6 2.6-2.8-2.8z" fill="currentColor"/><path d="M13.2 7.4l3.4 3.4-8.4 8.4-3.2.8.8-3.2z"/>',
 voll: '<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>',
 klein: '<path d="M20 10h-6V4M4 14h6v6M14 10l7-7M10 14l-7 7"/>',
 auge: '<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 augeZu: '<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z" opacity=".45"/><path d="M4 4l16 16"/>',
 schloss: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
 runter: '<path d="M12 5v14M6 13l6 6 6-6"/>', hoch: '<path d="M12 19V5M6 11l6-6 6 6"/>',
 stueck: '<path d="M5 5h6v6H5z" stroke-dasharray="2 2"/><path d="M13 13l7 3-3 1-1 3z" fill="currentColor"/>',
 anordnen: '<rect x="5" y="5" width="14" height="14" stroke-dasharray="2.5 2"/><circle cx="5" cy="5" r="1.8" fill="currentColor"/><circle cx="19" cy="5" r="1.8" fill="currentColor"/><circle cx="5" cy="19" r="1.8" fill="currentColor"/><circle cx="19" cy="19" r="1.8" fill="currentColor"/><path d="M12 9v6M9 12h6"/>',
 farbbereich: '<path d="M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z"/><path d="M8.5 15a3.5 3.5 0 0 0 3.5 3.5" stroke-dasharray="1.5 1.5"/>',
});
const layOk = () => !!(ST.vor && !ST.vor.raum && !freiOf(ST.k) && !ST.figEdit);
/* Gewählte Ebene = V.ebene (Inaya 01.12.2026: „auf der Hintergrundebene alles machen wie auf der Vordergrundebene“): bei „Unterlage“ werden die Canvas
   getauscht (V.tausch), dann arbeiten alle Werkzeuge ohne Änderung auf der Unterlage. Gespeichert, gezeichnet und zurückgenommen wird über teilEb/unterEb/layCv,
   also immer mit der echten Reihenfolge. Vor Speichern, Übertragen, Varianten geht es zurück auf das Teil (layNormal). */
function ebTausch() { const V = ST.vor; if (!V || V.raum) return; unterCv(); const e = V.ebene; V.ebene = V.unter; V.unter = e; const hb = V.haarBasis || null; V.haarBasis = V.unterBasis || null; V.unterBasis = hb; V.farbReg = null;
 V.tausch = !V.tausch; if (ST.show === V.unter) ST.show = V.ebene; if (typeof WZ !== 'undefined') { WZ.sel = null; WZ.selMode = null; WZ.pts = null; } }
/* Aufsatz (06.12.2026, Inaya: „Nieten und Oberteil auf demselben Design-Objekt, nur verschiedene Ebenen“): Ebene über dem Teil (V.auf), z. B. Nieten, Ketten, Ringe.
   Wird beim Einfärben nicht mitgefärbt, im Shop als eigene Ebene über das (gefärbte) Teil gelegt. Bearbeiten wie bei der Unterlage über Canvas-Tausch (V.tauschA). */
function aufCv() { const V = ST.vor; if (!V.auf) { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; V.auf = c; } return V.auf; }
function ebTauschA() { const V = ST.vor; if (!V || V.raum) return; aufCv(); const e = V.ebene; V.ebene = V.auf; V.auf = e; V.haarBasis = null; V.farbReg = null;
 V.tauschA = !V.tauschA; if (ST.show === V.auf) ST.show = V.ebene; if (typeof WZ !== 'undefined') { WZ.sel = null; WZ.selMode = null; WZ.pts = null; } }
function laySync() { const V = ST.vor; if (!V || V.raum) return; const ok = layOk(), su = ST.lay === 'unter' && ok, sa = ST.lay === 'auf' && ok;
 if (V.tausch && !su) ebTausch(); if (V.tauschA && !sa) ebTauschA(); if (su && !V.tausch) ebTausch(); if (sa && !V.tauschA) ebTauschA(); if (!ok && (ST.lay === 'unter' || ST.lay === 'auf')) ST.lay = 'teil'; }
function layNormal() { const V = ST.vor; if (V && V.tausch) ebTausch(); if (V && V.tauschA) ebTauschA(); if (ST.lay === 'unter' || ST.lay === 'auf') { ST.lay = 'teil'; if (typeof paintLay === 'function') paintLay(); } }
const teilEb = V => V.tausch && V.unter ? V.unter : V.tauschA && V.auf ? V.auf : V.ebene, unterEb = V => V.tausch ? V.ebene : V.unter, aufEb = V => V.tauschA ? V.ebene : V.auf;
function unterCv() { const V = ST.vor; if (!V.unter) { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; V.unter = c; } return V.unter; }
function cvLeer(c) { if (!c) return true; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 16) if (d[i]) return false; return true; }
/* Alles, was unter dem Avatar liegt, nur dort, wo der Avatar durchsichtig ist (so sieht man es auch im Studio) */
function unterMaskiert(src, g) { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'destination-out'; x.drawImage(ST.fig[g], 0, 0); return c; }
/* Eine Ebene für Noctibat: Unterlage + (Teil oben oder unten) */
function ebenenBild(V, g, ohneAuf) {
 if (V.tausch || V.tauschA) V = {...V, ebene: teilEb(V), unter: unterEb(V), auf: aufEb(V), tausch: false, tauschA: false};
 const u = V.unter && !cvLeer(V.unter), a = !ohneAuf && V.auf && !cvLeer(V.auf); if (!u && !V.teilUnten && !a) return V.ebene;
 const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d');
 if (u) x.drawImage(unterMaskiert(V.unter, g), 0, 0);
 x.drawImage(V.teilUnten ? unterMaskiert(V.ebene, g) : V.ebene, 0, 0); if (a) x.drawImage(V.auf, 0, 0); return c;
}
function stiftFarbeHTML() { return `<label class="pill ico farbe" title="Farbe des Stifts (antippen = jede Farbe)" aria-label="Farbe des Stifts"><span class="fdot" style="background:${STIFT.farbe}"></span><input type="color" data-stiftfarbe="1" value="${STIFT.farbe}"></label>`; }
function stiftSetzen(c, still) { STIFT.farbe = c; try { localStorage.setItem('nf-studio-stift', c); } catch (e) {} document.querySelectorAll('.fdot').forEach(d => d.style.background = c); document.querySelectorAll('[data-stiftfarbe]').forEach(i => { if (i.value !== c) i.value = c; });
 if (!still && !['stift'].includes(WZ.tool)) { WZ.tool = 'stift'; paintTools(); paintLay(); } }
document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.stiftfarbe) stiftSetzen(e.target.value); });
/* Nach Malen/Radieren auf der Unterlage gilt sie als neue Grundlage zum Umfärben */
{ const nb = nachBearbeiten; nachBearbeiten = function () { if (ST.vor && !ST.farbJetzt && !['farbstift', 'farbradier'].includes(WZ.tool)) { ST.vor.haarBasis = null; ST.vor.farbReg = null; ST.vor.farbBasisAdj = null; } return nb.apply(this, arguments); }; }   /* bearbeitet wird immer V.ebene (bei Unterlage getauscht) */
/* Pipette: Farbe an dieser Stelle, wie man sie sieht (Teil, sonst Avatar, sonst Unterlage) */
function pipette(x, y) {
 x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= FIG.W || y >= FIG.H) return; const V = ST.vor, hex = d => '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join('');
 const px = c => c ? c.getContext('2d').getImageData(x, y, 1, 1).data : null, F = ST.figData[ST.g] ? ST.figData[ST.g].data : null, fi = (y * FIG.W + x) * 4;
 const reihe = [];
 const TE = V ? teilEb(V) : null, UN = V ? unterEb(V) : null, AU = V ? aufEb(V) : null;
 if (V && AU && LAYV.auf) reihe.push(px(AU));
 if (V && LAYV.teil && !V.teilUnten) reihe.push(px(TE));
 if (F && !ST.figAus && !freiOf(ST.k)) reihe.push([F[fi], F[fi + 1], F[fi + 2], F[fi + 3]]);
 if (V && LAYV.teil && V.teilUnten) reihe.push(px(TE));
 if (V && UN && LAYV.unter) reihe.push(px(UN));
 const d = reihe.find(q => q && q[3] > 40); if (!d) return toast('Hier ist nichts, nur Hintergrund.');
 stiftSetzen(hex(d), true); WZ.tool = 'stift'; toast('Farbe aufgenommen ' + hex(d) + ': jetzt mit dem Stift malen'); paintTools(); paintLay();
}
/* Haarfarben: feste Grundfarben (HAARFARBEN) + eigene über das Plus, als Verlauf dunkel → hell aus der gewählten Farbe */
function hfPalette(hex) { const n = parseInt(hex.slice(1), 16), [h, s, l] = rgb2hsl(n >> 16, n >> 8 & 255, n & 255), H = v => '#' + v.map(c => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, '0')).join('');
 return [H(hsl2rgb(h, Math.min(1, s * .9), Math.max(.04, l * .2))), H(hsl2rgb(h, s, Math.max(.1, l * .55))), hex, H(hsl2rgb(h, s * .65, Math.min(.96, l + (1 - l) * .6)))]; }
/* Farbfeld (Inaya 02.12.2026: „Haarfarbe soll nur Farbfeld heißen, Spektrum und Regler sollen sich erst schließen, wenn man daneben klickt, eigene Farben nicht
   als extra Farbe daneben, sondern in einem kleinen Ordner mit Paletten-Symbol“). Das Plus färbt schon beim Ziehen im Farbfenster live um (ein Schritt fürs Zurück),
   die Leiste wird währenddessen nicht neu gebaut (FARBPICK), sonst schließt das iPad das Farbfenster. Die gewählte Farbe landet erst danach im Ordner (HF_EIGEN). */
const HF_EIGEN = (() => { try { return JSON.parse(localStorage.getItem('nf-studio-hf') || '[]').map(h => String(h).toLowerCase()); } catch (e) { return []; } })();
const hfKey = hex => 'x' + hex.slice(1).toLowerCase();
const hfReg = hex => { const k = hfKey(hex); if (!HAARFARBEN[k]) HAARFARBEN[k] = {n: hex, p: hfPalette(hex), eigen: 1}; return k; };
HF_EIGEN.forEach(hfReg);
const hfMerk = () => { try { localStorage.setItem('nf-studio-hf', JSON.stringify(HF_EIGEN)); } catch (e) {} };
function hfNeu(hex) { hex = hex.toLowerCase(); hfReg(hex); const i = HF_EIGEN.indexOf(hex); if (i >= 0) HF_EIGEN.splice(i, 1); HF_EIGEN.unshift(hex); HF_EIGEN.splice(24); hfMerk(); }
let HFOPEN = false, FARBPICK = null, HFPICK = null;
const HF_PAL_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.3 0 2-.8 2-1.8 0-.6-.3-1-.6-1.4-.3-.4-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8h2.1A4.7 4.7 0 0 0 20.5 9.5C20.5 6 16.7 3.5 12 3.5z"/><circle cx="7.6" cy="11.2" r="1.2" fill="currentColor"/><circle cx="10" cy="7.4" r="1.2" fill="currentColor"/><circle cx="14.6" cy="7.4" r="1.2" fill="currentColor"/></svg>';
const hfDot = (k, f, x) => `<button class="hfdot${ST.vor && ST.vor.haarFarbe === k ? ' on' : ''}" data-hfarbe="${k}" title="${esc(f.n)}" aria-label="Farbe ${esc(f.n)}" style="background:linear-gradient(135deg,${f.p[3]},${f.p[1]} 55%,${f.p[0]})">${x ? `<span class="hfx" data-hfdel="${esc(f.n)}" role="button" aria-label="Aus dem Ordner entfernen">×</span>` : ''}</button>`;
function hfHTML() {
 const fest = Object.entries(HAARFARBEN).filter(([, f]) => !f.eigen), eig = HF_EIGEN.map(h => [hfKey(h), HAARFARBEN[hfKey(h)]]).filter(([, f]) => f);
 return `<div class="lhd">Farbfeld${WZ.sel ? ' · nur Auswahl' : ''}</div><div class="lhf"><button class="hfdot hforig${ST.vor && ST.vor.haarFarbe ? '' : ' on'}" data-hforig="1" title="Original: Farbe abwählen, zurück zu den Originalfarben" aria-label="Original, Farbe abwählen"></button>${fest.map(([k, f]) => hfDot(k, f)).join('')}
  <label class="hfdot hfplus" title="Weitere Farbe wählen (landet danach im Ordner)" aria-label="Weitere Farbe">+<input type="color" data-hfneu="1" value="#3c8a4a"></label>
  <button class="hfdot hfpal${HFOPEN ? ' on' : ''}" data-hfpal="1" title="Deine eigenen Farben" aria-label="Deine eigenen Farben">${HF_PAL_SVG}${eig.length ? `<span class="hfn">${eig.length}</span>` : ''}</button></div>
  ${HFOPEN ? `<div class="hfown"><div class="hfownh">Deine Farben</div>${eig.length ? `<div class="lhf">${eig.map(([k, f]) => hfDot(k, f, 1)).join('')}</div>` : '<p class="lnote">Noch keine. Mit dem Plus eine Farbe wählen, sie landet dann hier.</p>'}</div>` : ''}`;
}
/* Plus: live umfärben, solange das Farbfenster offen ist */
document.addEventListener('input', e => { if (!e.target.dataset || !e.target.dataset.hfneu || !ST.vor) return; const k = hfReg(e.target.value);
 HFPICK = HFPICK || {n: 0}; HFPICK.k = k; clearTimeout(HFPICK.t); HFPICK.t = setTimeout(() => { haarFarbeWerkzeug(k, HFPICK && HFPICK.n++ > 0); }, 80); });
document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.hfneu && ST.vor) { const k = hfReg(e.target.value); HFPICK = HFPICK || {n: 0}; if (HFPICK.k !== k) { HFPICK.k = k; haarFarbeWerkzeug(k, HFPICK.n++ > 0); } } });
/* Farbfenster offen: Leiste nicht neu bauen; erst Tippen daneben (bzw. Verlassen des Felds) beendet die Wahl */
document.addEventListener('pointerdown', e => { const c = e.target.closest && e.target.closest('#lay input[type=color], #lay label:has(> input[type=color]), #tools input[type=color], #tools label:has(> input[type=color])');
 if (c) { FARBPICK = c.matches('input') ? c : c.querySelector('input'); return; } if (FARBPICK) farbPickEnde(); }, true);
document.addEventListener('focusout', e => { if (FARBPICK && e.target === FARBPICK) setTimeout(() => { if (FARBPICK && document.activeElement !== FARBPICK) farbPickEnde(); }, 300); }, true);
function farbPickEnde() { FARBPICK = null; if (HFPICK && HFPICK.k) { hfNeu(HAARFARBEN[HFPICK.k].n); toast('Farbe ' + HAARFARBEN[HFPICK.k].n + ' liegt jetzt in deinem Ordner (Paletten-Symbol)'); } HFPICK = null; setTimeout(() => { LAYPEND = 0; paintLay(); }, 350); }
document.addEventListener('click', e => { const d = e.target.closest('[data-hfdel]'); if (d) { e.preventDefault(); e.stopPropagation(); const h = d.dataset.hfdel, i = HF_EIGEN.indexOf(h); if (i >= 0) { HF_EIGEN.splice(i, 1); hfMerk(); } return paintLay(); }
 if (e.target.closest('[data-hforig]')) { e.preventDefault(); return farbeOriginal(); }
 const t = e.target.closest('[data-hfpal]'); if (t) { HFOPEN = !HFOPEN; paintLay(); } }, true);

/* Ebenen-Leiste (rechts im Vollbild) */
/* Pfeil „nach hinten“ (Inaya 02.12.2026): das Teil wird am Umriss des Avatars geteilt. Was neben dem Avatar liegt (z. B. Haare neben Armen und Schultern), kommt auf die hintere
   Ebene (in Noctibat liegt Kleidung darüber), was über Gesicht und Körper liegt, bleibt vorn; Unerwünschtes radiert man weg. Weich nach der Deckkraft der Figur. Rückgängig geht. */
function teilAufteilen() { const V = ST.vor, fd = ST.figData && ST.figData[ST.g]; if (!V || !fd) return; if (typeof adjFest === 'function') adjFest(); layNormal();
 if (typeof verlaufWechsel === 'function') verlaufWechsel(V);
 const T = V.ebene, tx = T.getContext('2d'), D = tx.getImageData(0, 0, FIG.W, FIG.H), d = D.data, F = fd.data, U = unterCv(), ux = U.getContext('2d'), UD = ux.getImageData(0, 0, FIG.W, FIG.H), u = UD.data; let n = 0;
 for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; if (!a) continue; const f = F[i + 3] / 255, aus = Math.round(a * (1 - f)); if (!aus) continue; n++;
  const ua = u[i + 3] / 255, na = aus / 255, oa = na + ua * (1 - na); if (oa > 0) { for (let k = 0; k < 3; k++) u[i + k] = Math.round((d[i + k] * na + u[i + k] * ua * (1 - na)) / oa); u[i + 3] = Math.round(oa * 255); }   /* über die vorhandene Unterlage legen */
  d[i + 3] = a - aus; }
 tx.putImageData(D, 0, 0); ux.putImageData(UD, 0, 0); V.teilUnten = false; LAYV.unter = true; V.haarBasis = null; V.unterBasis = null; V.farbReg = null; if (typeof WZ !== 'undefined') { WZ.sel = null; WZ.selMode = null; }
 V.checks = pruefe(ST.fig[ST.g], V.ebene, zoneFor(ST.g, ST.k, ST.sub), ST.k); nachBearbeiten(); paintTools(); paintLay(); draw(); sicherungBald();
 toast(n ? 'Geteilt: was neben dem Avatar liegt, ist jetzt hinten; was über dem Avatar liegt, bleibt vorn.' : 'Hier liegt nichts neben dem Avatar.'); }
function paintLay() {
 const el = $('lay'); if (!el) return; const V = ST.vor, ok = layOk(), kat = katOf(ST.k);
 if (!ok && ST.lay !== 'teil') ST.lay = 'teil';
 const row = (id, name, sub, sel, eye, extra, ok2) => `<div class="lrow${sel ? ' on' : ''}"${id ? ` data-lsel="${id}"` : ''}>${eye}<span class="lname"><b>${name}</b><small>${sub}</small><label class="lop" title="Deckkraft beim Ansehen (gespeichert wird immer voll)"><input type="range" min="5" max="100" step="5" value="${LAYO[ok2]}" data-lop="${ok2}" aria-label="Deckkraft ${name}"><span data-lopn="${ok2}">${LAYO[ok2]} %</span></label></span>${extra || ''}</div>`;
 const eyeBtn = (k, on) => `<button class="pill ico lk" data-lv="${k}" title="${on ? 'Ausblenden' : 'Einblenden'}" aria-label="${on ? 'Ausblenden' : 'Einblenden'}">${svgI(on ? 'auge' : 'augeZu')}</button>`;
 const teilRow = row('teil', esc(kat.n || 'Teil'), V && V.teilUnten ? 'liegt unter dem Avatar' : 'liegt über dem Avatar', ST.lay === 'teil', eyeBtn('teil', LAYV.teil), ok ? `<button class="pill ico lk" data-lmove="1" title="${V.teilUnten ? 'Über den Avatar legen' : 'Aufteilen: was neben dem Avatar liegt, nach hinten; was über dem Avatar liegt, bleibt vorn'}" aria-label="Reihenfolge">${svgI(V.teilUnten ? 'hoch' : 'runter')}</button>` : '', 'teil');
 const figRow = row('', 'Avatar', 'Grundfigur, bleibt unverändert', false, eyeBtn('fig', !ST.figAus), `<span class="lk lock">${svgI('schloss')}</span>`, 'fig');
 const unterRow = ST.k === 'haare' ? row('unter', 'Hinterhaare', 'hinter dem Körper, in Noctibat liegt Kleidung davor', ST.lay === 'unter', eyeBtn('unter', LAYV.unter), '', 'unter') : row('unter', 'Unterlage', 'hinter dem Avatar, in Noctibat liegt Kleidung davor', ST.lay === 'unter', eyeBtn('unter', LAYV.unter), '', 'unter');
 const aufRow = row('auf', 'Aufsatz', 'über dem Teil, z. B. Nieten; wird nicht eingefärbt', ST.lay === 'auf' && !(ST.exSel >= 0), eyeBtn('auf', LAYV.auf), '', 'auf');
 const kiRow = V && V.genImg && !V.raum ? row('', 'KI-Bild', 'so hat die KI es gemalt, nur zum Ansehen', false, eyeBtn('ki', LAYV.ki), `<span class="lk lock">${svgI('schloss')}</span>`, 'ki') : '';
 const H = `<div class="lbar"><span class="lhd">Ebenen</span>${typeof exNeuHTML === 'function' ? exNeuHTML() : ''}${document.body.classList.contains('vollbild') ? `<button class="pill ico" data-voll="0" title="Arbeitsbereich verkleinern" aria-label="Verkleinern">${svgI('klein')}</button>` : `<button class="pill ico" data-voll="1" title="Arbeitsbereich groß: ganzer Bildschirm" aria-label="Arbeitsbereich groß">${svgI('voll')}</button>`}</div>
  ${!V ? '<p class="lnote">Erst einen Entwurf mit Teil öffnen, dann gibt es hier Ebenen.</p>' : ok ? (typeof exRowsHTML === 'function' ? exRowsHTML() : '') + aufRow + (V.teilUnten ? figRow + teilRow + unterRow : teilRow + (typeof exRowsHTML === 'function' ? exRowsHTML(true) : '') + figRow + unterRow) + kiRow : teilRow + kiRow}
  ${V ? `<div class="lhd">Stift</div><div class="lfarbe">${stiftFarbeHTML()}<button class="pill ico${WZ.tool === 'stift' ? ' on' : ''}" data-tool="stift" title="Stift" aria-label="Stift">${svgI('stift')}</button><button class="pill ico${WZ.tool === 'pipette' ? ' on' : ''}" data-tool="pipette" title="Pipette: Farbe im Bild antippen" aria-label="Pipette">${svgI('pipette')}</button>${typeof farbPinselHTML === 'function' ? farbPinselHTML() : ''}</div><div class="lpr">${pinselRegler()}</div>` : ''}
  ${V && typeof HAARFARBEN !== 'undefined' ? hfHTML() + `<p class="lnote">${WZ.sel ? 'Nur die Auswahl wird umgefärbt (z. B. nur das Grüne oder nur der Aufdruck).' : 'Nur einen Teil umfärben: erst mit „Farbbereich“, Zauberstab oder Lasso auswählen.'}</p>` : ''}
  ${V && !V.raum ? farbAnpHTML() : ''}`;
 if (LAYDRAG || FARBPICK) { LAYPEND = 1; return; }   /* Regler wird gezogen bzw. Farbfenster offen: nichts austauschen */   /* während ein Regler gezogen wird, nichts austauschen (sonst reißt der Finger ab) */
 if (el._h === H) return; el._h = H; const sc = el.scrollTop; el.innerHTML = H; el.scrollTop = sc;
 const tn = V && V.adj && V.adj.tint; el.querySelectorAll('input[data-adj="tint"]').forEach(i => { i.value = tn || '#7a3fd1'; });   /* Farbe nicht im HTML: sonst baut jede Wahl die Leiste neu und das Farbfenster geht zu */
}
/* Farbe anpassen in der Ebenen-Leiste (Inaya 02.12.2026: „der Regler außerhalb färbt sauberer ein, will das auch im Workspace als Extra-Kategorie unter dem
   anderen Farbfeld; mit dem Tropfen trotzdem nur bestimmte Stellen“). Dieselben Regler wie „Anpassen“ im Entwurf (adjAnwenden), mit Auswahl nur dort. */
function farbAnpHTML() {
 const A = {...ADJ0, ...((ST.vor && ST.vor.adj) || {})}, sl = (k, ico, n, mn, mx, u) => `<label class="pill sz pr fa" title="${n}"><span class="fan">${n}</span><input type="range" min="${mn}" max="${mx}" value="${A[k]}" data-adj="${k}" aria-label="${n}"><span class="szn" data-adjv="${k}">${A[k]}${u}</span></label>`;
 return `<div class="lhd">Farbe anpassen${WZ.sel ? ' · nur Auswahl' : ''}</div><div class="lpr">
  ${sl('h', '', 'Farbton', -180, 180, '°')}${sl('s', '', 'Sättigung', 0, 200, ' %')}${sl('b', '', 'Helligkeit', 40, 160, ' %')}
  <div class="farow"><label class="fatint" title="Umfärben: Licht und Schatten bleiben, die Farbe wird neu"><input type="color" data-adj="tint" value="#7a3fd1" aria-label="Umfärben auf eine Farbe"></label><span class="fan">Umfärben</span><button class="pill" data-tint-aus="1" title="Umfärben weg, Originalfarbe">Original</button><button class="pill" data-adj-reset="1" title="Farbton, Sättigung, Helligkeit und Umfärben zurück">Zurück</button></div></div>
  <p class="lnote">${WZ.sel ? 'Wirkt nur auf die Auswahl. Ein Pinselstrich oder eine neue Auswahl übernimmt das Ergebnis.' : 'Wirkt auf das ganze Teil. Nur bestimmte Stellen: erst mit dem Tropfen („Farbbereich“), Zauberstab oder Lasso auswählen.'}</p>`;
}
document.addEventListener('click', e => {
 if (e.target.closest('.lop')) return;   /* Deckkraft-Regler wählt die Ebene nicht */
 const t = e.target.closest('[data-lsel],[data-lv],[data-lmove],[data-voll],[data-unter-weg],#b-voll'); if (!t) return;
 if (t.id === 'b-voll') return vbSetzen(!document.body.classList.contains('vollbild'));
 if (t.dataset.voll) return vbSetzen(t.dataset.voll === '1');
 if (t.dataset.unterWeg) { if (!ST.vor || !layOk()) return; if (!confirm((ST.k === 'haare' ? 'Hinterhaare' : 'Unterlage') + ' ganz leeren?')) return; snapshot(); layCv('unter').getContext('2d').clearRect(0, 0, FIG.W, FIG.H); nachBearbeiten(); draw(); paintTools(); return toast('Geleert (Zurück holt es wieder)'); }
 if (t.dataset.lv) { e.stopPropagation(); const k = t.dataset.lv; if (k === 'fig') ST.figAus = !ST.figAus; else LAYV[k] = !LAYV[k]; if (k === 'ki') try { localStorage.setItem('nf-studio-kiv', LAYV.ki ? '1' : '0'); } catch (e) {} draw(); paintLay(); if (typeof paintKats === 'function') paintKats(); return; }
 if (t.dataset.lmove && !ST.vor.teilUnten && layOk()) { e.stopPropagation(); return teilAufteilen(); }   /* v02.12.2026: am Umriss des Avatars aufteilen */
 if (t.dataset.lmove) { e.stopPropagation(); ST.vor.teilUnten = !ST.vor.teilUnten; toast(ST.vor.teilUnten ? 'Teil liegt jetzt unter dem Avatar' : 'Teil liegt wieder über dem Avatar'); draw(); paintLay(); sicherungBald(); return; }
 if (t.dataset.lsel) { if (!layOk() && (t.dataset.lsel === 'unter' || t.dataset.lsel === 'auf')) return; if (typeof adjFest === 'function') adjFest(); ST.lay = t.dataset.lsel; laySync(); if (ST.lay === 'unter') { LAYV.unter = true; toast((ST.k === 'haare' ? 'Hinterhaare' : 'Unterlage') + ' gewählt: alle Werkzeuge wirken jetzt auf diese Ebene'); } if (ST.lay === 'auf') { LAYV.auf = true; const xe = ST.exSel >= 0 && ST.vor && ST.vor.ex && ST.vor.ex[ST.exSel]; toast((xe ? 'Ebene „' + xe.n + '“' : 'Aufsatz') + ' gewählt: alle Werkzeuge wirken jetzt auf diese Ebene'); } paintTools(); paintLay(); draw(); }
});
/* Vollbild: nur Arbeitsbereich, Werkzeuge links, Ebenen rechts */
function vbSetzen(on) {
 document.body.classList.toggle('vollbild', on);
 try { if (on && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); else if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) {}
 ST.view = null; paintLay(); paintTools(); draw(); if (typeof paintKats === 'function') paintKats();
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('vollbild')) { /* Esc am PC: Arbeitsbereich bleibt groß, nur ohne Browser-Vollbild */ } setTimeout(() => { ST.view = null; draw(); }, 60); });
addEventListener('resize', () => { ST.view = null; draw(); });
/* Leiste nach jedem Zeichnen der Werkzeuge mit aktualisieren */
{ const pt = paintTools; paintTools = function () { if (typeof laySync === 'function') laySync(); pt.apply(this, arguments); const el = $('tools'), L = $('stageL');   /* Zurück/Vor oben links im Bild (Inaya 01.12.2026), Größe im Vollbild oben mittig */
  if (L) { L.innerHTML = ''; if (!el.hidden) el.querySelectorAll('[data-tool-undo],[data-tool-redo],[data-zundo],[data-zredo]').forEach(b => L.append(b)); L.hidden = !L.children.length; }
  const M = $('stageM'); if (M) { M.innerHTML = ''; const g = !el.hidden && $('wz-size'); if (g) M.append(g.closest('label')); }   /* Pinselgröße oben mittig im Bild */
  paintLay(); }; }
/* Regler in der Ebenen-Leiste flüssig (Inaya 01.12.2026: „Deckkraftregler spinnt“): jedes Zeichnen baute die Leiste neu und nahm dem Finger den Regler weg.
   Jetzt: solange ein Regler gezogen wird, bleibt die Leiste stehen (LAYDRAG), neu gezeichnet wird höchstens einmal je Bild. */
var LAYDRAG = false, LAYPEND = 0, LAYRAF = 0;
document.addEventListener('pointerdown', e => { if (e.target.matches && e.target.matches('#lay input[type=range], #stageM input[type=range]')) LAYDRAG = true; }, true);
const layLos = () => { if (!LAYDRAG) return; LAYDRAG = false; if (LAYPEND) { LAYPEND = 0; paintLay(); } };
['pointerup', 'pointercancel', 'touchend', 'touchcancel'].forEach(t => document.addEventListener(t, layLos, true));
document.addEventListener('change', e => { if (e.target.matches && e.target.matches('#lay input[type=range]')) layLos(); }, true);
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.lop; if (!k) return; LAYO[k] = +e.target.value; document.querySelectorAll(`[data-lopn="${k}"]`).forEach(n => n.textContent = LAYO[k] + ' %');
 if (!LAYRAF) LAYRAF = requestAnimationFrame(() => { LAYRAF = 0; draw(); }); });
