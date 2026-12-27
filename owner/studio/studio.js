/* Noctibat Fashion-Studio, neu seit 27.12.2026 (Wunsch: „alles raus, nur noch Haare generieren wie bisher, die Klamotten zeichnet Claude, ich schaue
   nur, wie es aussieht, und schreibe ins Textfeld, was mich stört“). Zwei Bereiche:
   Nichts angetippt: „Neu erstellen“ (neues Teil zeichnen lassen) oder „Alle überarbeiten“ (gilt für alle Sachen). Teil angetippt: gilt nur dafür.
   Klamotten: je Kategorie alles aus dem Shop und das Neue von Claude, am Avatar ansehen, Textfeld für Wünsche.
   Haare: Frisur mit KI erzeugen (haare.js: vorne und hinten, automatisch ausgeschnitten), dann „Nachzeichnen lassen“.
   Claude liest und beantwortet alles mit werkzeug/studio/studio.mjs. */
const STUDIO_BUILD = 'a2b5743b3e';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
let toastT; function toast(t) { const el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, 3200); }
const merk = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('nf-st2-' + k) || 'null'); if (v === null || v === '') localStorage.removeItem('nf-st2-' + k); else localStorage.setItem('nf-st2-' + k, JSON.stringify(v)); } catch (e) { return null; } };

/* Bilder in alter Figurgröße (768 × 1600) unten ergänzen (haare.js braucht die ganze Arbeitsfläche) */
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => { if (i.naturalWidth === FIG.W && i.naturalHeight === FIG.FH) { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; c.getContext('2d').drawImage(i, 0, 0); return res(c); } res(i); }; i.onerror = () => rej(new Error('Bild fehlt')); i.src = src; });
const ST = {fig: {}, figData: {}};
async function figur(g) { if (ST.fig[g]) return ST.fig[g]; const img = await loadImg(`figuren/${g}.png?v=6`), c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d'); x.drawImage(img, 0, 0); ST.figData[g] = x.getImageData(0, 0, FIG.W, FIG.H); return ST.fig[g] = img; }

/* Reiter wie in der Mall. s = Unterkategorien aus dem Shop (leer = alle) */
const REITER = [{l: 'Kleider', i: 'kleid', k: 'kleid'}, {l: 'Oberteile', i: 'ober', k: 'oberteil'}, {l: 'Jacken', i: 'jacke', k: 'jacke'}, {l: 'Röcke', i: 'rock', k: 'unterteil', s: ['rock']}, {l: 'Hosen', i: 'hose', k: 'unterteil', s: ['hose']},
 {l: 'Strumpfhosen, Socken und Stulpen', i: 'beine', k: 'unterteil', s: ['beine', 'strumpf', 'socke', 'ok', 'bstulpe']}, {l: 'Schuhe', i: 'shoes', k: 'schuhe'}, {l: 'Kopfbedeckung', i: 'hacc', k: 'kopf'}, {l: 'Bart', i: 'beard', k: 'gesicht', s: ['bart']},
 {l: 'Linsen', i: 'linse', k: 'gesicht', s: ['augen']}, {l: 'Lippen', i: 'face', k: 'gesicht', s: ['lippen']}, {l: 'Augen-Make-up', i: 'mascara', k: 'gesicht', s: ['makeup']}, {l: 'Schmuck', i: 'kette', k: 'schmuck', s: ['schmuck']},
 {l: 'Piercings', i: 'pierc', k: 'schmuck', s: ['piercing']}, {l: 'Gürtel', i: 'guertel', k: 'schmuck', s: ['guertel']}, {l: 'Taschen', i: 'tasche', k: 'tasche'}, {l: 'Accessoires', i: 'zub', k: 'acc'}];
const HAARE = {l: 'Haare', i: 'back', k: 'haare'};
const passt = (r, x) => x.k === r.k && (!r.s || r.s.includes(x.sub || (r.k === 'schmuck' ? 'schmuck' : '')));
const sym = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${SYM[k] || ''}</svg>`;

/* D = Daten, M = was gerade zu sehen ist */
const D = {shop: null, teil: null, frisur: null, wunsch: null, kl: {}}, M = {modus: merk('modus') || 'kl', tab: merk('tab') || 0, tun: merk('tun') || 'neu', weit: 0, auf: null, g: merk('g') || 'frau', fass: null, zeig: 0, voll: 60};
const reiter = () => M.modus === 'ha' ? HAARE : REITER[M.tab] || REITER[0];
const paare = (() => { let von = null, erg = null; return () => { if (von === D.shop) return erg; von = D.shop; const G = {};
 for (const d of Object.values(D.shop || {})) { if (!d.k || d.k[0] === '_') continue; const w = d.paar && D.shop[d.paar] ? d.paar : d.id, p = G[w] ||= {id: w}; const g = d.g === 'mann' ? 'mann' : 'frau'; if (!p[g] || (d.ts || 0) > (p[g].ts || 0)) p[g] = d; }
 for (const p of Object.values(G)) { const h = p.frau || p.mann; Object.assign(p, {name: h.name || 'Ohne Namen', k: h.k, sub: h.sub, t0: h.t0 || h.ts || 0, aus: h.aus}); }
 return erg = G; }; })();
const teilListe = r => (D.teil || []).filter(t => t.st !== 'shop' && passt(r, t)).sort((a, b) => b.ts - a.ts);
const wuensche = ziel => (D.wunsch || []).filter(w => w.ziel === ziel).sort((a, b) => b.ts - a.ts);

/* ---------- Textfeld und Wünsche ---------- */
const zeit = t => new Date(t).toLocaleString('de-DE', {day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit'});
/* ziel = worum es geht: 'neu:<Kategorie>' (Neu erstellen), 'alle:<Kategorie>' oder 'alle:alles' (nichts angetippt = gilt für alle), sonst die ID des angetippten Teils (gilt nur dafür) */
const FOTO = {}, BILD = new Map(), schl = r => r.k + (r.s ? '-' + r.s[0] : '');
const refsHTML = (l, attr) => `<div class="refs">${l.map((r, i) => `<span class="ref"><img alt="Vorlage ${i + 1}" src="${r}"><button type="button" data-${attr}="${i}" aria-label="Foto entfernen">×</button></span>`).join('')}${l.length < 3 ? '<label class="ref add" for="f-ref"><b>+</b>Foto</label>' : ''}</div>`;
function feldHTML({ziel, titel, platz, knopf, info}) { return `<form class="wunsch" data-ziel="${esc(ziel)}"><label for="w-text">${titel}</label><textarea id="w-text" maxlength="2000" rows="4" placeholder="${esc(platz)}">${esc(merk('t-' + ziel) || '')}</textarea>${refsHTML(FOTO[ziel] || [], 'fotoweg')}<button class="go">${knopf}</button><p class="note">${info}</p></form><div class="verlauf" data-verlauf="${esc(ziel)}">${verlaufHTML(ziel)}</div>`; }
const WST = {offen: 'Wartet auf Claude', arbeit: 'Claude arbeitet daran', fertig: 'Erledigt'};   /* arbeit setzt Claude mit studio.mjs an <wunsch> */
const punkt = id => { const l = wuensche(id).filter(w => w.st !== 'fertig'); return l.length ? `<i class="punkt${l.some(w => w.st === 'arbeit') ? ' lauf' : ''}" title="${l.some(w => w.st === 'arbeit') ? WST.arbeit : WST.offen}"></i>` : ''; };
function verlaufHTML(ziel) { return wuensche(ziel).map(w => `<article class="wz ${{fertig: 'ok', arbeit: 'arb'}[w.st] || ''}"><header><b>${w.st === 'arbeit' ? '<i class="lauf"></i>' : ''}${WST[w.st] || WST.offen}</b><time>${zeit(w.ts)}</time>${w.st !== 'offen' ? '' : `<button type="button" class="x" data-wweg="${w.id}" aria-label="Wunsch zurücknehmen">×</button>`}</header>${w.text ? `<p>${esc(w.text)}</p>` : ''}${(w.refs || []).length ? `<div class="refs">${w.refs.map(i => `<span class="ref"><img alt="Vorlage" data-bild="${i}"></span>`).join('')}</div>` : ''}${(w.mal || []).length ? `<button type="button" class="btn" data-zeig="${w.id}">Markierung zeigen</button>` : ''}${w.antwort ? `<p class="antw"><b>Claude</b>${esc(w.antwort)}</p>` : ''}</article>`).join(''); }
const GESENDET = {neu: 'Gespeichert. Sag Claude im Chat Bescheid, dann wird es gezeichnet.', alle: 'Gespeichert, gilt für alle. Sag Claude im Chat kurz Bescheid.'};
async function wunschSenden(form) {
 const ta = form.querySelector('textarea'), text = ta.value.trim(), ziel = form.dataset.ziel, fotos = [...(FOTO[ziel] || [])], a = M.auf, r = reiter(), art = a ? a.art : ziel.split(':')[0], mal = a ? striche() : []; if (!text && !mal.length && !(art === 'neu' && fotos.length)) { ta.focus(); return toast('Schreib erst, was Claude machen soll.'); }
 const k = form.querySelector('.go'), alles = ziel === 'alle:alles'; k.disabled = true;
 try { const refs = await Promise.all(fotos.map(f => STORE.saveImg(f))); await STORE.setzen('wunsch', uid('w'), {art, ziel, titel: a ? titelVon(a) : alles ? 'Alle Klamotten' : r.l, k: alles ? null : r.k, sub: !alles && r.s ? r.s[0] : null, text, ...(refs.length ? {refs} : {}), ...(mal.length ? {mal, von: (fassungen(a)[M.fass] || {}).von || null} : {}), ts: Date.now(), st: 'offen'}); if (mal.length) stricheSetzen([]);
  merk('t-' + ziel, null); delete FOTO[ziel]; if (ta.isConnected) { ta.value = ''; form.querySelector('.refs').outerHTML = refsHTML([], 'fotoweg'); } toast(GESENDET[art] || 'Gespeichert. Sag Claude im Chat kurz Bescheid.'); }
 catch (e) { toast('Nicht gespeichert: ' + (e.message || e)); } k.disabled = false;
}
const fotosNach = () => document.querySelectorAll('img[data-bild]:not([src])').forEach(async i => { const id = i.dataset.bild; try { if (!BILD.has(id)) BILD.set(id, STORE.loadImg(id)); const u = await BILD.get(id); if (u) i.src = u; } catch (e) { BILD.delete(id); } });

/* ---------- Kacheln (Bilder aus pwa/kl, dieselben wie in der Mall) ---------- */
function klBild(pid, g, d) { const m = D.kl[pid]; if (!m) return ''; const n = d && d.sc && (m.s || []).length > 1 ? '.2' : (m.s || []).length ? '.1' : ''; return `<img loading="lazy" alt="" src="/pwa/kl/${pid}${n}.webp?t=${m.t}">`; }
function shopKachel(p) {
 const g = p[M.g] ? M.g : p.frau ? 'frau' : 'mann', d = p[g], m = D.kl[d.id]; let bilder = `<span class="kfehlt">${sym(reiter().i)}</span>`;
 if (m && m.b) { const [x, y, w, h] = m.b.split(' ').map(Number), fig = `<img class="kfig" loading="lazy" alt="" src="/pwa/av2/${g}.webp" style="width:${76800 / w}%;left:${-x / w * 100}%;top:${-y / h * 100}%">`, v = klBild(d.id, g, d) + klBild(d.ml, g, d), h2 = klBild(d.hb, g, d) + klBild(d.hm, g, d);
  bilder = `<span class="krahm" style="aspect-ratio:${w}/${h};${w > h ? 'width:100%' : 'height:100%'}">${d.hi ? v : ''}${h2}${fig}${d.hi ? '' : v}</span>`; }
 return `<button class="kach" data-auf="shop" data-id="${p.id}"><span class="kb">${bilder}</span><span class="kn">${esc(p.name)}</span>${punkt(p.id)}</button>`;
}
/* Eigene Bilder (Frisuren, Neues von Claude) werden mit ansicht() gezeichnet, sobald die Kachel zu sehen ist */
const eigenKachel = (art, x, txt) => `<button class="kach" data-auf="${art}" data-id="${x.id}"><span class="kb" data-mal="${art}:${x.id}"></span><span class="kn">${esc(x.name || 'Ohne Namen')}</span>${txt ? `<span class="ks">${txt}</span>` : ''}${punkt(x.id)}</button>`;
const MALIO = new IntersectionObserver(l => l.forEach(async e => { if (!e.isIntersecting) return; MALIO.unobserve(e.target); const [art, id] = e.target.dataset.mal.split(':'), F = fassungen({art, id}), f = F[F.length - 1]; if (!f) return;
 try { const s = await f.svg(M.g), v = (NAH[f.k] || [20, 60, 728, 1600]).join(' '); e.target.innerHTML = s.replace(/viewBox="[^"]+"/, `viewBox="${v}"`); } catch (x) { console.warn('Kachel', x); } }), {rootMargin: '200px'});

/* ---------- Fassungen eines Teils: [{l: Beschriftung, k, svg(g)}], die letzte ist die neueste ---------- */
const st = {neu: 'Neu', wunsch: 'Wartet auf Claude', arbeit: 'Claude arbeitet daran'};
function fassungen({art, id}) {
 const teilF = (t, l) => ({l, k: t.k, von: 'teil:' + t.id, g: ['frau', 'mann'].filter(g => t[g]), svg: g => { const e = t[g] || t.frau || t.mann, lad = q => e[q] ? () => STORE.loadImg(e[q]) : null; return ansicht(t[g] ? g : t.frau ? 'frau' : 'mann', {id: t.id, ts: t.ts, k: t.k, sub: t.sub, ...(t.m || {})}, {v: lad('v'), ml: lad('ml'), hb: lad('hb'), hm: lad('hm')}, e.dy || 0); }});
 if (art === 'teil') { const t = (D.teil || []).find(x => x.id === id); return t ? [teilF(t, 'Neu')] : []; }
 if (art === 'frisur') { const f = (D.frisur || []).find(x => x.id === id); if (!f) return [];
  const ki = {l: 'Von der KI', k: 'haare', von: 'frisur:' + f.id, g: ['frau', 'mann'], svg: g => ansicht(g, {id: f.id, ts: f.ts, k: 'haare', roh: 1}, {v: () => STORE.loadImg(f.vorn), hb: f.hinten ? () => STORE.loadImg(f.hinten) : null}, g === 'mann' ? BODY.mann.augen - BODY.frau.augen : 0)};
  return [ki, ...(D.teil || []).filter(t => t.von === id).sort((a, b) => a.ts - b.ts).slice(-1).map(t => teilF(t, 'Nachgezeichnet'))]; }
 const p = paare()[id]; if (!p) return [];
 const shop = {l: 'Im Shop', k: p.k, von: 'shop:' + p.id, g: ['frau', 'mann'].filter(g => p[g]), svg: g => { const d = p[g] || p.frau || p.mann, lad = q => q && D.shop[q] ? Object.assign(() => STORE.shopEbene(q), {cr: D.shop[q].cr}) : null; return ansicht(p[g] ? g : p.frau ? 'frau' : 'mann', d, {v: lad(d.id), ml: lad(d.ml), hb: lad(d.hb), hm: lad(d.hm)}); }};
 return [shop, ...(D.teil || []).filter(t => t.ersetzt === id && t.st !== 'shop').sort((a, b) => a.ts - b.ts).slice(-1).map(t => teilF(t, 'Neue Fassung'))];
}
const titelVon = a => a.art === 'shop' ? (paare()[a.id] || {}).name || '' : ((D[a.art] || []).find(x => x.id === a.id) || {}).name || 'Ohne Namen';

/* ---------- Seiten ---------- */
function kopf() { document.querySelectorAll('#modus button').forEach(b => b.classList.toggle('on', b.dataset.m === M.modus)); document.querySelectorAll('#gender button').forEach(b => b.classList.toggle('on', b.dataset.g === M.g));
 $('zurueck').hidden = !M.auf; $('reiter').hidden = M.modus !== 'kl' || !!M.auf; $('reiter').innerHTML = REITER.map((r, i) => `<button data-tab="${i}" class="${i === M.tab ? 'on' : ''}" aria-label="${r.l}" title="${r.l}">${sym(r.i)}</button>`).join(''); }
function zeichne() {
 kopf(); if (M.auf && !fassungen(M.auf).length && D.shop && D.teil && D.frisur) M.auf = null;
 $('seite').className = M.auf ? 'detail' : M.modus === 'ha' ? 'liste haare' : 'liste'; $('seite').innerHTML = M.auf ? detailHTML() : listeHTML(); if (M.auf) { kopf(); malen(); } beob(); fotosNach();
}
const beob = () => document.querySelectorAll('[data-mal]:empty').forEach(e => MALIO.observe(e));
function kachelnHTML() {
 const r = reiter(), neu = M.modus === 'ha' ? (D.frisur || []).slice().sort((a, b) => b.ts - a.ts) : teilListe(r), shop = D.shop ? Object.values(paare()).filter(p => passt(r, p) && !p.aus && p[M.g]).sort((a, b) => b.t0 - a.t0) : null;
 const l1 = neu.length ? `<h2>${M.modus === 'ha' ? 'Deine Frisuren' : 'Neu von Claude'}</h2><div class="kacheln">${neu.map(x => eigenKachel(M.modus === 'ha' ? 'frisur' : 'teil', x, M.modus === 'ha' ? (fassungen({art: 'frisur', id: x.id}).length > 1 ? 'Nachgezeichnet' : st[x.st] || '') : x.ersetzt ? 'Neue Fassung' : '')).join('')}</div>` : '';
 return l1 + `<h2>Im Shop${shop ? ` <small>${shop.length}</small>` : ''}</h2>${!shop ? '<p class="note">Lädt …</p>' : shop.length ? `<div class="kacheln">${shop.slice(0, M.voll).map(shopKachel).join('')}</div>${shop.length > M.voll ? '<button class="btn mehr" data-mehr>Mehr anzeigen</button>' : ''}` : '<p class="note">Hier gibt es noch nichts.</p>'}`;
}
/* Nichts angetippt: Neu erstellen oder alle Sachen überarbeiten. Bei den Haaren erzeugt „Neu erstellen“ mit der KI */
function kastenHTML() {
 const ha = M.modus === 'ha', r = reiter(), L = r.l, weit = !ha && M.weit, tun = `<div class="seg tun"><button data-tun="neu" class="${M.tun === 'neu' ? 'on' : ''}">Neu erstellen</button><button data-tun="alle" class="${M.tun === 'alle' ? 'on' : ''}">Alle überarbeiten</button></div>`;
 if (M.tun === 'alle') return tun + (ha ? '' : `<div class="seg weit"><button data-weit="0" class="${weit ? '' : 'on'}">${esc(L)}</button><button data-weit="1" class="${weit ? 'on' : ''}">Alle Klamotten</button></div>`)
  + feldHTML({ziel: 'alle:' + (weit ? 'alles' : schl(r)), titel: 'Was soll überall anders werden?', platz: 'Schreib einfach, was dir auffällt.', knopf: 'Abschicken', info: `Gilt für ${weit ? 'alle Klamotten im Shop' : ha ? 'alle Frisuren im Shop' : `alles unter „${esc(L)}“`}. Für ein einzelnes Teil tippe es an.`});
 return tun + (ha ? haarHTML() : `<h1>Neu: ${esc(L)}</h1>` + feldHTML({ziel: 'neu:' + schl(r), titel: 'Was soll Claude zeichnen?', platz: 'Beschreib es einfach: Schnitt, Länge, Stil, was drauf sein soll.', knopf: 'Erstellen lassen', info: 'Claude zeichnet es für Frau und Mann. Danach steht es hier unter „Neu von Claude“, noch nicht im Shop.'}));
}
const kastenNeu = () => { const k = document.querySelector('.liste .kasten'); if (k) { k.innerHTML = kastenHTML(); fotosNach(); } };
const listeHTML = () => `<aside class="kasten">${kastenHTML()}</aside><section id="kach">${kachelnHTML()}</section>`;
function detailHTML() {
 const a = M.auf, F = fassungen(a), i = Math.min(M.fass ?? F.length - 1, F.length - 1); M.fass = i;
 const f = a.art === 'frisur' ? (D.frisur || []).find(x => x.id === a.id) : null, gez = F.length > 1;
 return `<section class="buehne" id="buehne"><div id="bild"><p class="note">Lädt …</p></div><div class="stift"><label class="dicke" id="dicke" hidden><i></i><input type="range" min="1" max="44" step="1" value="${dicke()}" aria-label="Dicke vom Stift"></label><button id="b-stift" aria-label="Stift: Stelle markieren" title="Stelle markieren"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.2-4.6L16.4 4.2a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8z"/><path d="M14.4 6.2l3.4 3.4"/></svg></button><button id="b-stiftweg" aria-label="Markierung löschen" title="Markierung löschen" hidden>×</button></div>${F.length > 1 ? `<div class="seg fass">${F.map((x, n) => `<button data-fass="${n}" class="${n === i ? 'on' : ''}">${x.l}</button>`).join('')}</div>` : ''}</section>
 <aside class="kasten"><h1>${esc(titelVon(a))}</h1>${f && f.prompt && f.prompt !== f.name ? `<p class="note">${esc(f.prompt)}</p>` : ''}
 ${f && !gez ? f.st === 'wunsch' ? '<p class="stand">Wartet auf Claude. Sag im Chat kurz Bescheid.</p>' : f.st === 'arbeit' ? '<p class="stand"><i class="lauf"></i>Claude zeichnet sie gerade nach.</p>' : '<button class="go" data-nach>Von Claude nachzeichnen lassen</button>' : ''}
 ${feldHTML({ziel: a.id, titel: 'Was stört dich noch? Was soll besser werden?', platz: f ? 'Zum Beispiel: Der Pony soll länger sein.' : 'Schreib einfach, was dir auffällt.', knopf: 'Abschicken', info: 'Gilt nur für dieses Teil.'})}
 ${f ? '<button class="btn rot" data-fweg>Frisur löschen</button>' : ''}</aside>`;
}
let malN = 0;
async function malen() { const n = ++malN, F = fassungen(M.auf), f = F[M.fass]; if (!f) return; const el = $('bild');
 try { const s = await f.svg(M.g); if (n !== malN || !el.isConnected) return; el.innerHTML = s; stiftMalen(); if (M.nah) { M.nah = 0; nah(); } if (!f.g.includes(M.g)) toast(M.g === 'mann' ? 'Das Teil gibt es nur für die Frau.' : 'Das Teil gibt es nur für den Mann.'); sicht(); }
 catch (e) { if (n === malN && el) el.innerHTML = '<p class="note">Das Bild ließ sich nicht laden. Tippe auf Frau oder Mann, um es nochmal zu versuchen.</p>'; console.warn(e); } }
/* Neue Daten: nur nachzeichnen, was sich ändert, nie das Textfeld */
function frisch(col) {
 if (M.auf) { const F = fassungen(M.auf), da = document.querySelectorAll('[data-fass]').length || 1; if (!$('buehne') || (col !== 'wunsch' && (F.length !== da || col === 'frisur'))) { M.fass = null; const fokus = document.activeElement && document.activeElement.id === 'w-text'; if (!fokus) zeichne(); } }
 else if (!$('kach')) zeichne(); else if (!HAAR.los || col !== 'frisur') { $('kach').innerHTML = kachelnHTML(); beob(); }
 document.querySelectorAll('[data-verlauf]').forEach(e => { e.innerHTML = verlaufHTML(e.dataset.verlauf); }); fotosNach();
}

/* ---------- Haare erzeugen ---------- */
const HAAR = {refs: [], los: false, txt: ''}; KI.provider = merk('mac') ? 'mac' : 'cloudflare'; KI.model = merk('modell') === 'klein9' ? 'klein9' : 'klein';
const WEGE = [['klein', 'Schnell'], ['klein9', 'Genauer'], ['mac', 'Mac']], weg = () => KI.provider === 'mac' ? 'mac' : KI.model;
const WINFO = {klein: 'Gratis reicht das für etwa 20 bis 40 Frisuren am Tag.', klein9: 'Schöner, gratis aber nur etwa 2 bis 3 Frisuren am Tag.', mac: 'Unbegrenzt gratis. Dein Mac muss an sein, dauert einige Minuten.'};
function haarHTML() { return `<h1>Neue Frisur</h1><label for="h-text">Wie sollen die Haare aussehen?</label><textarea id="h-text" rows="4" maxlength="1200" placeholder="Zum Beispiel: Lange glatte Haare mit Pony und zwei hohen Zöpfen">${esc(merk('h-text') || '')}</textarea>
 ${refsHTML(HAAR.refs, 'refweg')}
 <div class="seg wege">${WEGE.map(([k, l]) => `<button data-weg="${k}" class="${weg() === k ? 'on' : ''}">${l}</button>`).join('')}</div><p class="note">${WINFO[weg()]}</p>
 <button class="go" data-haarlos ${HAAR.los ? 'disabled' : ''}>${HAAR.los ? esc(HAAR.txt) : 'Haare erzeugen'}</button><p class="note">Die KI malt sie von vorne und von hinten, ausgeschnitten wird automatisch.</p>`; }
const haarStand = t => { HAAR.txt = t; const b = document.querySelector('[data-haarlos]'); if (b) { b.textContent = t; b.disabled = true; } };
async function haareLos() {
 const prompt = ($('h-text') ? $('h-text').value : '').trim(); if (!prompt && !HAAR.refs.length) return toast('Schreib, wie die Haare aussehen sollen, oder nimm ein Foto als Vorlage.');
 HAAR.los = true; haarStand('KI zeichnet …'); const id = uid('f'), refs = [...HAAR.refs];
 try {
  const p = {id, prompt, refs}, r = await haarObjRun(p, refs, haarStand); haarStand('Haare werden ausgeschnitten …'); await new Promise(q => setTimeout(q, 30));
  const a = await haarObjAnlegen(r.img, 'frau', r.back), leer = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) return false; return true; };
  haarStand('Wird gespeichert …'); const s = d => STORE.saveImg(d), hl = !leer(a.unter), [vorn, hinten, roh, rohH, refI] = await Promise.all([s(a.ebene.toDataURL('image/png')), hl ? s(a.unter.toDataURL('image/png')) : null, s(r.img), r.back ? s(r.back) : null, Promise.all(refs.map(s))]);
  const kurz = prompt.replace(/\s+/g, ' '), name = !prompt ? 'Frisur nach Foto' : kurz.length <= 40 ? kurz : kurz.slice(0, 40).replace(/\s+\S*$/, '') + ' …'; await STORE.setzen('frisur', id, {name, prompt, refs: refI, vorn, hinten, roh, rohH, st: 'neu', ts: Date.now()});
  HAAR.los = false; HAAR.refs = []; merk('h-text', null); toast(a.haut > .06 ? 'Fertig, aber die KI hat Haut mitgemalt. Am besten nochmal erzeugen.' : hl ? 'Fertig: vorne und hinten.' : 'Fertig, aber ohne Hinterhaare. Am besten nochmal erzeugen.');
  if (M.modus === 'ha' && !M.auf) return oeffne({art: 'frisur', id}); zeichne();
 } catch (e) { HAAR.los = false; const m = String(e.message || e); toast(/neuron|allocation|quota/i.test(m) ? 'Für heute ist das Gratis-Kontingent aufgebraucht. Morgen geht es weiter, oder nimm „Mac“.' : 'Hat nicht geklappt: ' + m); if (M.modus === 'ha' && !M.auf) zeichne(); }
}
async function fotoKlein(f) { const im = await bild(URL.createObjectURL(f)), k = Math.min(1, 1024 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .9); }

/* ---------- Stift: Stellen am angetippten Teil anmalen. Ein Strich = 'frau|mann;Breite;x,y x,y …' in Figur-Koordinaten, geht mit dem Wunsch mit (Feld mal) ---------- */
const STIFT = {an: false, s: null, zeig: null}, dicke = () => Math.min(44, Math.max(1, +merk('dicke') || 6));   /* Dicke in Bildschirmpunkten, beim Zoomen also feiner am Teil */
const dickeZeig = () => { const d = $('dicke'); if (d) { d.hidden = !STIFT.an; d.style.setProperty('--d', dicke() + 'px'); } };
document.addEventListener('input', e => { if (e.target.closest('#dicke')) { merk('dicke', +e.target.value); dickeZeig(); } });
const striche = () => (M.auf && merk('m-' + M.auf.id)) || [], stricheSetzen = l => { if (M.auf) merk('m-' + M.auf.id, l.length ? l : null); stiftMalen(); };
const strichWeg = q => { const [, w, p] = q.split(';'), P = p.split(' '); return `<path d="M${P.length > 1 ? P.join('L') : P[0] + 'l.1 0'}" stroke-width="${w}"/>`; };
function stiftMalen() { const s = document.querySelector('#bild svg'), l = STIFT.zeig || [...striche(), ...(STIFT.s ? [STIFT.s] : [])]; dickeZeig(); $('b-stift')?.classList.toggle('on', STIFT.an); $('bild')?.classList.toggle('malt', STIFT.an); if ($('b-stiftweg')) $('b-stiftweg').hidden = !l.length; if (!s) return;
 let g = s.querySelector('#stift'); if (!g) { g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.id = 'stift'; s.append(g); } g.innerHTML = l.filter(q => q.startsWith(M.g + ';')).map(strichWeg).join(''); }
const stelle = e => { const s = document.querySelector('#bild svg'), r = s.getBoundingClientRect(), v = s.viewBox.baseVal; return `${(v.x + (e.clientX - r.left) / r.width * v.width).toFixed(1)},${(v.y + (e.clientY - r.top) / r.height * v.height).toFixed(1)}`; };
function strichAn(e) { const s = document.querySelector('#bild svg'); if (!s) return; STIFT.zeig = null; STIFT.s = `${M.g};${(s.viewBox.baseVal.width / s.clientWidth * dicke()).toFixed(2)};${stelle(e)}`; stiftMalen(); }
function strichZu(e) { if (!STIFT.s) return; for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) STIFT.s += ' ' + stelle(q); stiftMalen(); }
function strichFertig() { const s = STIFT.s; STIFT.s = null; if (!s) return; const l = striche(); if (JSON.stringify(l).length + s.length > 150000) return toast('Mehr passt nicht in eine Markierung.'), stiftMalen(); stricheSetzen([...l, s]); }

/* ---------- Bühne: zwei Finger oder Mausrad zoomen, ein Finger schiebt, doppelt tippen setzt zurück ---------- */
const Z = {k: 1, x: 0, y: 0, p: new Map(), tap: 0};
/* gezeichnet über den viewBox, damit es auch groß scharf bleibt */
function sicht(neu) { if (neu) Object.assign(Z, neu); const s = document.querySelector('#bild svg'), b = $('bild'); if (!s || !b) return; const w = b.clientWidth, h = b.clientHeight, s0 = Math.min(w / 768, (h - 20) / 1664), f = s0 * Z.k;
 s.setAttribute('viewBox', [384 - (Z.x + w / 2) / f, 832 - (Z.y + h / 2) / f, w / f, h / f].map(v => v.toFixed(2)).join(' ')); }
function zoom(f, cx, cy) { const r = $('buehne').getBoundingClientRect(), k = Math.max(1, Math.min(12, Z.k * f)), q = k / Z.k, x = cx - r.left - r.width / 2, y = cy - r.top - r.height / 2; sicht(k === 1 ? {k, x: 0, y: 0} : {k, x: x - (x - Z.x) * q, y: y - (y - Z.y) * q}); }
/* Kleines (Piercings, Schmuck, Schuhe, Haare …) gleich nah zeigen, Kleidung mit der ganzen Figur */
const NAH = {haare: [170, 60, 420, 420], kopf: [190, 40, 380, 380], schuhe: [180, 1230, 420, 420], gesicht: [280, 200, 190, 190], schmuck: [180, 60, 420, 420]};
function nah() { const a = M.auf, F = fassungen(a)[0], b = $('bild'); if (!F || !b) return; const p = a.art === 'shop' && paare()[a.id], d = p && (p[M.g] || p.frau || p.mann), m = d && D.kl[d.id], v = m && m.x ? [m.x[0], m.x[1], m.x[2] - m.x[0], m.x[3] - m.x[1]] : NAH[F.k]; if (!v) return;
 const w = b.clientWidth, h = b.clientHeight, s0 = Math.min(w / 768, (h - 20) / 1664), k = Math.min(9, Math.min(w / Math.max(230, v[2] * 1.7), h / Math.max(230, v[3] * 1.7)) / s0); if (k < 1.7) return sicht({k: 1, x: 0, y: 0}); sicht({k, x: -(v[0] + v[2] / 2 - 384) * s0 * k, y: -(v[1] + v[3] / 2 - 832) * s0 * k}); }
addEventListener('resize', () => sicht());
document.addEventListener('pointerdown', e => { if (!e.target.closest('#bild')) return; Z.p.set(e.pointerId, [e.clientX, e.clientY]); if (STIFT.an) { if (Z.p.size === 1 && e.button === 0) strichAn(e); else { STIFT.s = null; stiftMalen(); } return; } if (Z.p.size === 1) { if (e.timeStamp - Z.tap < 300) { Z.k > 1 ? sicht({k: 1, x: 0, y: 0}) : zoom(3, e.clientX, e.clientY); Z.tap = 0; } else Z.tap = e.timeStamp; } });
document.addEventListener('pointermove', e => { const a = Z.p.get(e.pointerId); if (!a) return; const n = [e.clientX, e.clientY];
 if (Z.p.size === 1) { if (STIFT.an) strichZu(e); else if (Z.k > 1) sicht({x: Z.x + n[0] - a[0], y: Z.y + n[1] - a[1]}); } else { const b = [...Z.p].find(([i]) => i !== e.pointerId)[1], d = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1]); sicht({x: Z.x + (n[0] - a[0]) / 2, y: Z.y + (n[1] - a[1]) / 2}); zoom(d(n, b) / Math.max(1, d(a, b)), (n[0] + b[0]) / 2, (n[1] + b[1]) / 2); }
 Z.p.set(e.pointerId, n); });
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, e => { if (Z.p.delete(e.pointerId)) strichFertig(); });
document.addEventListener('wheel', e => { if (!e.target.closest('#bild')) return; e.preventDefault(); zoom(Math.exp(-e.deltaY * .002), e.clientX, e.clientY); }, {passive: false});
for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, e => e.preventDefault());

/* ---------- Bedienung ---------- */
function oeffne(a) { Object.assign(STIFT, {an: false, s: null, zeig: null}); M.auf = a; M.fass = null; M.nah = 1; Object.assign(Z, {k: 1, x: 0, y: 0}); M.zeig = a ? scrollY : M.zeig; zeichne(); scrollTo(0, a ? 0 : M.zeig); }
document.addEventListener('click', async e => {
 const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
 if (d.m) { M.modus = d.m; merk('modus', d.m); M.auf = null; M.voll = 60; zeichne(); scrollTo(0, 0); }
 else if (d.g) { M.g = d.g; merk('g', d.g); kopf(); if (M.auf) malen(); else { $('kach').innerHTML = kachelnHTML(); beob(); } }
 else if (d.tab) { M.tab = +d.tab; merk('tab', M.tab); M.voll = 60; const l = $('reiter').scrollLeft; zeichne(); $('reiter').scrollLeft = l; }
 else if (b.id === 'zurueck') oeffne(null);
 else if (b.id === 'b-stift') { STIFT.an = !STIFT.an; STIFT.zeig = null; stiftMalen(); }
 else if (b.id === 'b-stiftweg') { if (STIFT.zeig) { STIFT.zeig = null; stiftMalen(); } else stricheSetzen([]); }
 else if (d.zeig) { const w = D.wunsch.find(x => x.id === d.zeig); if (!w) return; STIFT.an = false; STIFT.zeig = w.mal; const g = w.mal[0].split(';')[0]; if (g !== M.g) { M.g = g; merk('g', g); kopf(); malen(); } else stiftMalen(); $('buehne').scrollIntoView({block: 'nearest', behavior: 'smooth'}); }
 else if (d.auf) oeffne({art: d.auf, id: d.id});
 else if (d.fass) { M.fass = +d.fass; document.querySelectorAll('[data-fass]').forEach(x => x.classList.toggle('on', x === b)); malen(); }
 else if ('mehr' in d) { M.voll += 120; $('kach').innerHTML = kachelnHTML(); beob(); }
 else if (d.weg) { KI.provider = d.weg === 'mac' ? 'mac' : 'cloudflare'; if (d.weg !== 'mac') { KI.model = d.weg; merk('modell', d.weg); } merk('mac', d.weg === 'mac' ? 1 : null); kastenNeu(); }
 else if (d.refweg) { HAAR.refs.splice(+d.refweg, 1); kastenNeu(); }
 else if (d.fotoweg) { const z = b.closest('.wunsch').dataset.ziel; FOTO[z].splice(+d.fotoweg, 1); fotoNeu(z); }
 else if (d.tun) { M.tun = d.tun; merk('tun', d.tun); kastenNeu(); }
 else if (d.weit) { M.weit = +d.weit; kastenNeu(); }
 else if ('haarlos' in d) haareLos();
 else if ('nach' in d) { b.disabled = true; try { await STORE.setzen('frisur', M.auf.id, {st: 'wunsch', tw: Date.now()}); toast('Gespeichert. Sag Claude im Chat kurz Bescheid.'); zeichne(); } catch (x) { b.disabled = false; toast('Hat nicht geklappt: ' + (x.message || x)); } }
 else if ('fweg' in d) { const f = D.frisur.find(x => x.id === M.auf.id); if (!f || !confirm('Diese Frisur wirklich löschen?')) return; try { await STORE.loeschen('frisur', f.id); oeffne(null); [f.vorn, f.hinten, f.roh, f.rohH, ...(f.refs || [])].filter(Boolean).forEach(i => STORE.deleteImg(i).catch(() => {})); toast('Gelöscht.'); } catch (x) { toast('Hat nicht geklappt: ' + (x.message || x)); } }
 else if (d.wweg) { if (confirm('Diesen Wunsch zurücknehmen?')) { const w = D.wunsch.find(x => x.id === d.wweg); STORE.loeschen('wunsch', d.wweg).then(() => ((w && w.refs) || []).forEach(i => STORE.deleteImg(i).catch(() => {}))).catch(x => toast('Hat nicht geklappt: ' + (x.message || x))); } }
});
document.addEventListener('submit', e => { const f = e.target.closest('.wunsch'); if (f) { e.preventDefault(); wunschSenden(f); } });
document.addEventListener('input', e => { if (e.target.id === 'w-text') merk('t-' + e.target.form.dataset.ziel, e.target.value); if (e.target.id === 'h-text') merk('h-text', e.target.value); });
document.addEventListener('change', async e => { if (e.target.id !== 'f-ref') return; const fo = document.querySelector('.wunsch'), ziel = fo && fo.dataset.ziel, l = ziel ? FOTO[ziel] ||= [] : HAAR.refs, neu = [...e.target.files].slice(0, 3 - l.length); e.target.value = '';
 for (const f of neu) try { l.push(await fotoKlein(f)); } catch (x) { toast('Das Foto ließ sich nicht lesen.'); } if (ziel) fotoNeu(ziel); else kastenNeu(); });
const fotoNeu = z => { const f = document.querySelector('.wunsch'); if (f && f.dataset.ziel === z) f.querySelector('.refs').outerHTML = refsHTML(FOTO[z] || [], 'fotoweg'); };

document.addEventListener('keydown', e => { if (e.key === 'Escape' && M.auf && !/^(TEXTAREA|INPUT)$/.test(document.activeElement.tagName)) oeffne(null); });

/* ---------- Start ---------- */
async function buildCheck() { try { const b = (await (await fetch('build.txt?_=' + Date.now(), {cache: 'no-store'})).text()).trim(); if (b && b !== STUDIO_BUILD && !LOCAL && !HAAR.los && sessionStorage.getItem('nf-studio-b') !== b) { sessionStorage.setItem('nf-studio-b', b); location.replace('?b=' + b); } } catch (e) { /* ohne Netz */ } }
async function start() {
 const r = await stLogin().catch(() => ({ok: false, why: 'netz'}));
 if (!r.ok) { const G = $('gate'); G.hidden = false;
  if (r.why === 'login') { G.innerHTML = '<h1>Fashion-Studio</h1><p class="note">Mit deinem Noctibat-Konto anmelden.</p><form id="g-form"><input type="email" id="g-mail" placeholder="E-Mail" autocomplete="username" required><input type="password" id="g-pw" placeholder="Passwort" autocomplete="current-password" required><button class="go">Anmelden</button><p class="note" id="g-err" role="alert"></p></form>';
   $('g-form').onsubmit = async e => { e.preventDefault(); try { await fbAuth.signInWithEmailAndPassword($('g-mail').value.trim(), $('g-pw').value); location.reload(); } catch (x) { $('g-err').textContent = /password|credential|user-not-found|invalid-login/.test((x && x.code) || '') ? 'E-Mail oder Passwort stimmt nicht.' : 'Anmeldung hat nicht geklappt.'; } }; }
  else if (r.why === 'fremd') { G.innerHTML = '<h1>Fashion-Studio</h1><p class="note">Das Studio ist nur für die Owner von Noctibat.</p><button class="btn" id="g-aus">Abmelden</button>'; $('g-aus').onclick = async () => { await fbAuth.signOut().catch(() => {}); location.reload(); }; }
  else G.innerHTML = '<h1>Fashion-Studio</h1><p class="note">Gerade keine Verbindung. Bitte später nochmal öffnen.</p>'; return; }
 $('app').hidden = false; zeichne(); fetch('/pwa/kl/kl.json').then(x => x.json()).then(j => { D.kl = j.m || {}; if (!M.auf && $('kach')) { $('kach').innerHTML = kachelnHTML(); beob(); } }).catch(() => {});
 const fehl = () => toast('Ein Teil der Daten ließ sich nicht laden. Bitte neu öffnen.'); for (const c of ['teil', 'frisur', 'wunsch']) STORE.live(c, l => { D[c] = l; frisch(c); }, fehl); STORE.shop(s => { D.shop = s; frisch('shop'); }).catch(fehl);
 buildCheck(); setInterval(buildCheck, 3e5); document.addEventListener('visibilitychange', () => { if (!document.hidden) buildCheck(); });
}
start();
