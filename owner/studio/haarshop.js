/* ---------- Haarfarben im Shop: Ordner „Veröffentlichen“ → Haare (Inaya 03.12.2026) ----------
   „Packe die Sachen mit den neuen Haarfarben auch alle in meinen Veröffentlichen-Ordner. Haare sind dort immer ein eigener Ordner, draufklicken zeigt alle Haare mit der Farbe.“
   Noctibat bietet jede Frisur in allen Farben der Palette an (index.html: HFP, HF_N, hfKeyOf, hfFamilies). Gibt es eine Farbe schon als eigenes veröffentlichtes Teil,
   ist es genau dieses Teil; alle anderen färbt Noctibat aus der schwarzen Fassung um. Diese Liste muss mit index.html gleich bleiben. */
const HFS_N = {schwarz:['#040305', '#0f0e12', '#25232c', '#4f4c5e'], grau:['#141416', '#3f3f45', '#7c7c84', '#c4c4ca'], weiss:['#8a8a8e', '#c9c9cd', '#ececef', '#ffffff'], platinblond:['#8d8779', '#cdc6b4', '#ece7da', '#fffdf7'],
  braun:['#110904', '#2b170b', '#4d2f1b', '#76543a'], blond:['#3c2a12', '#7a5a30', '#b38f5c', '#e0c592'],
  pink:['#3a0b24', '#8e2a5e', '#d65a98', '#ffb4d8'], rot:['#2a0806', '#6e1a12', '#b2382a', '#e88a6a'], orange:['#2e1204', '#7a3510', '#d86a1e', '#ffb070'],
  gelb:['#3a2c04', '#8a6a10', '#e0b62c', '#fff0a0'], gruen:['#071c0e', '#1c5230', '#3f9a5a', '#a6e0b4'], blau:['#07122a', '#163a74', '#3c72b8', '#9cc4ee'], lila:['#1c0b2e', '#4a2478', '#8058b8', '#c4a6ee'],
  neonpink:['#3d0026', '#b0006a', '#ff2fa8', '#ff9be0'], neonrot:['#3a0004', '#c4001a', '#ff2a3d', '#ff9ea6'], neonorange:['#3a1200', '#c24400', '#ff7a00', '#ffc27a'], neongelb:['#2e3300', '#8c9c00', '#e6ff1a', '#f8ffa8'], neongruen:['#002e0c', '#00a334', '#2bff6a', '#b0ffc8'], neonblau:['#001a3d', '#0060c9', '#00c8ff', '#a6f2ff'], neonlila:['#1e0040', '#7000d6', '#b23bff', '#e5b0ff']}; /* 06.12.2026 Neon, gleich mit HF_N in index.html */
const hfsMix = (pal, f) => pal.map((h, i) => '#' + [1, 3, 5].map(k => Math.round(Math.max(0, Math.min(255, f(parseInt(h.slice(k, k + 2), 16), i)))).toString(16).padStart(2, '0')).join(''));
const HFS_P = [['schwarz', 'Schwarz'], ['grau', 'Grau'], ['weiss', 'Weiß'], ['braun', 'Braun'], ['blond', 'Dunkelblond'], ['platinblond', 'Platinblond'],
  ...[['pink', 'Pink'], ['rot', 'Rot'], ['orange', 'Orange'], ['gelb', 'Gelb'], ['gruen', 'Grün'], ['blau', 'Blau'], ['lila', 'Lila']].flatMap(([k, n]) => [[k + 'h', k === 'gelb' ? 'Pastellgelb' : 'Hell' + n.toLowerCase()], [k, n], [k + 'd', 'Dunkel' + n.toLowerCase()], ['neon' + k, 'Neon' + n.toLowerCase()]])]; /* v1205: je Farbe Pastell, normal, dunkel, neon (wie HFP in index.html) */
const HFS_PAL = Object.fromEntries(HFS_P.map(([k]) => [k, HFS_N[k] || (k.endsWith('h') ? hfsMix(HFS_N[k.slice(0, -1)], (c, i) => c + (255 - c) * [.32, .38, .42, .45][i]) : hfsMix(HFS_N[k.slice(0, -1)], (c, i) => c * [.5, .52, .58, .66][i]))]));
function hfsKey(name) { const n = String(name || '').toLowerCase(); if (/neon/.test(n)) { for (const [rx, k] of [[/pink|rosa/, 'pink'], [/orange/, 'orange'], [/rot\b|red\b/, 'rot'], [/gelb|yellow/, 'gelb'], [/gr(ü|ue)n|green/, 'gruen'], [/blau|blue/, 'blau'], [/lila|purple|violett/, 'lila']]) if (rx.test(n)) return 'neon' + k; } if (/platin/.test(n)) return 'platinblond'; if (/blond|dunekl/.test(n)) return 'blond'; if (/braun|brown/.test(n)) return 'braun';
 if (/pink|rosa/.test(n)) return 'pink'; if (/blau|blue/.test(n)) return 'blau'; if (/gr(ü|ue)n|green/.test(n)) return 'gruen'; if (/grau|grey|gray|silber|silver/.test(n)) return 'grau';
 if (/lila|purple|violett/.test(n)) return 'lila'; if (/orange/.test(n)) return 'orange'; if (/\brot\b|\bred\b/.test(n)) return 'rot'; if (/gelb|yellow/.test(n)) return 'gelb'; if (/wei(ß|ss)|white/.test(n)) return 'weiss'; return 'schwarz'; }
const HFS_COL = /(?<![\p{L}\d])(pink|rosa|rose|lila|purple|violett|violet|lavendel|lavender|green|gr(ü|ue)n|mint|grey|gray|grau|silver|silber|blue|blau|black|schwarz|white|wei(ß|ss)|red|rot|yellow|gelb|orange|brown|braun|beige|t(ü|ue)rkis|turquoise|cyan|gold|neon|dark|dunkel|light|hell|bunt|colorful|creme|cream|navy|bordeaux|weinrot|\p{L}*blond|platin\p{L}*|duneklblond|neon\p{L}*)(?![\p{L}\d])/giu;
const hfsStamm = p => String(p.name || '').replace(/\(variante\s*\d+\)/gi, '').replace(HFS_COL, ' ').replace(/\s+/g, ' ').trim() || p.name || 'Frisur';
/* Familien der veröffentlichten Haare: je Frisur (Name ohne Farbwort) und Figur; Grundteil = Schwarz */
function hfsFamilien(list) { const F = new Map();
 for (const p of list) { if (p.k !== 'haare') continue; const k = hfsStamm(p).toLocaleLowerCase('de') + '|' + p.g; if (!F.has(k)) F.set(k, {key: k, name: hfsStamm(p), g: p.g, teile: []}); F.get(k).teile.push(p); }
 for (const f of F.values()) { const by = {}; f.teile.slice().sort((a, b) => (b.ts || 0) - (a.ts || 0)).forEach(p => { const k = hfsKey(p.name); if (!by[k]) by[k] = p; }); f.by = by; f.basis = by.schwarz || f.teile[0]; }
 return [...F.values()].sort((a, b) => a.name.localeCompare(b.name, 'de') || String(a.g).localeCompare(String(b.g))); }
const hfsVers = p => (p.versions || []).find(x => x.id === (p.shop || {}).version) || (p.versions || []).slice(-1)[0];
const HFS_VT = {};
/* Vorschau einer automatisch umgefärbten Farbe: schwarze Fassung mit der Palette umgefärbt (haarFaerben aus haare.js), sonst wie versThumb */
async function hfsThumb(basis, key) { const v = hfsVers(basis); if (!v) return null; const id = v.id + '|' + key; if (HFS_VT[id]) return HFS_VT[id];
 const L0 = await versLayer(v); if (!L0) return null; const L = haarFaerben(L0, HFS_PAL[key]), g = v.g || basis.g, fig = await figur(g), z = zoneFor(g, 'haare', v.sub || basis.sub), b = z.box || {x0: 0, y0: 0, x1: FIG.W, y1: FIG.H};
 const s = Math.max(b.x1 - b.x0, b.y1 - b.y0) + 40, c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d'); x.fillStyle = '#16151a'; x.fillRect(0, 0, 160, 160);
 const sx = (b.x0 + b.x1 - s) / 2, sy = (b.y0 + b.y1 - s) / 2; x.drawImage(fig, sx, sy, s, s, 0, 0, 160, 160); x.drawImage(L, sx, sy, s, s, 0, 0, 160, 160); return HFS_VT[id] = c.toDataURL('image/jpeg', .8); }
/* Kacheln „Haare“ im Ordner Veröffentlichen: je Frisur eine Kachel mit Anzahl der Farben */
function hfsKachelnHTML(F) { return `<div class="ogrid">${F.map(f => `<div class="ocard"><button class="othumb" data-ohair="${esc(f.key)}" aria-label="Alle Farben ansehen"><span class="oph" data-oth="${f.basis.id}"></span></button>
 <b>${esc(f.name)}</b><small>${fig2(f.g)} · ${HFS_P.length} Farben · ${Object.keys(f.by).filter(k => HFS_PAL[k]).length} eigene</small><div class="row"><button class="btn" data-ohair="${esc(f.key)}">Alle Farben</button></div></div>`).join('')}</div>`; }
/* eine Frisur: alle Farben der Palette (eigene Teile mit Öffnen und Ersetzen, die übrigen automatisch umgefärbt), dazu eigene Teile in Farben außerhalb der Palette */
async function hfsFamilieMalen(el, alle, zu) {
 const f = hfsFamilien(alle.filter(istFrei)).find(x => x.key === ST.oHair); if (!f) { ST.oHair = null; return veroeffMalen(el, alle, zu); }
 const preis = (f.basis.shop || {}).preis || 0, extra = f.teile.filter(p => !HFS_PAL[hfsKey(p.name)]);
 const echt = p => `<div class="ocard"><button class="othumb" data-oopen="${p.id}" aria-label="Öffnen"><span class="oph" data-oth="${p.id}"></span></button><b>${esc(p.name || '')}</b><small>${fig2(p.g)} · ${(p.shop || {}).preis || 0} Coins · eigenes Teil</small>
  <div class="row"><button class="btn" data-oopen="${p.id}">Öffnen</button><button class="btn" data-oers="${p.id}">Ersetzen</button></div></div>`;
 el.innerHTML = `<div class="ohead"><button class="pill ico" data-ohair="" aria-label="Zurück zu Veröffentlichen" title="Zurück">${ZURUECK}</button><h2>${esc(f.name)}</h2><span class="note">${fig2(f.g)} · ${HFS_P.length} Farben im Shop</span>${zu}</div>
  <p class="note">Eigene Teile kannst du öffnen und ersetzen. Die übrigen Farben färbt Noctibat automatisch aus „${esc(f.basis.name || '')}“ um, zum selben Preis (${preis} Coins).</p>
  <div class="ogrid">${HFS_P.map(([k, n]) => { const p = f.by[k]; if (p) return echt(p);
   return `<div class="ocard ovirt"><div class="othumb"><span class="oph" data-ovk="${k}"></span></div><b>${esc(f.name)} ${esc(n)}</b><small>${fig2(f.g)} · ${preis} Coins · automatisch umgefärbt</small></div>`; }).join('')}${extra.map(echt).join('')}</div>`;
 for (const p of [...Object.values(f.by), ...extra]) await kiThumb(el, p, hfsVers(p));
 for (const [k] of HFS_P) { if (f.by[k]) continue; const ph = el.querySelector(`[data-ovk="${k}"]`); if (!ph) continue; try { const u = await hfsThumb(f.basis, k); if (u && ph.isConnected) ph.style.backgroundImage = `url('${u}')`; } catch (e) { /* Vorschau fehlt */ } }
}
