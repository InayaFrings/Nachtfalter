/* Noctibat Fashion-Studio: zeigt ein Teil am Avatar, genau wie in Noctibat.
   Palette (HFPAL), Hüftschnitt (AV2_HIP, av2Hip) und av2Haut stehen unverändert in index.html; ändert sich dort etwas, hier gleich halten. */
const HF_PST = {pink:['#3a0b24', '#8e2a5e', '#d65a98', '#ffb4d8'], rot:['#2a0806', '#6e1a12', '#b2382a', '#e88a6a'], orange:['#2e1204', '#7a3510', '#d86a1e', '#ffb070'],
  gelb:['#3a2c04', '#8a6a10', '#e0b62c', '#fff0a0'], gruen:['#071c0e', '#1c5230', '#3f9a5a', '#a6e0b4'], blau:['#07122a', '#163a74', '#3c72b8', '#9cc4ee'], lila:['#1c0b2e', '#4a2478', '#8058b8', '#c4a6ee']};
const HF_D = {pink:['#1e0414', '#4e0c32', '#86195a', '#c0508c'], rot:['#170204', '#3e060c', '#70101a', '#a83a40'], orange:['#1c0a02', '#4a1d06', '#86380e', '#c06a32'],
  gelb:['#1e1602', '#4c3806', '#86620e', '#c09a3a'], gruen:['#020f06', '#073018', '#11542c', '#3f8a5a'], blau:['#020818', '#0a1c46', '#163478', '#4a6aae'], lila:['#0e041c', '#2a0d4a', '#4a1c7c', '#8256b4']};
const HF_N = {schwarz:['#030303', '#0b0b0c', '#1b1b1d', '#3c3b3f'], /* v1251 (Inaya): tieferes Schwarz, nicht bläulich */ anthrazit:['#08080a', '#1f1f24', '#40404a', '#7a7a86'], dunkelbraun:['#0a0503', '#1c0f07', '#331e12', '#553826'], /* v1207: Anthrazit dunkler, Dunkelbraun statt Hellbraun */ grau:['#26262a', '#5c5c64', '#9c9ca4', '#dcdce2'], /* v1207: heller */ weiss:['#8a8a8e', '#c9c9cd', '#ececef', '#ffffff'], platinblond:['#8d8779', '#cdc6b4', '#ece7da', '#fffdf7'],
  braun:['#110904', '#2b170b', '#4d2f1b', '#76543a'], blond:['#3c2a12', '#7a5a30', '#b38f5c', '#e0c592'],
  pink:['#380a26', '#8a1c58', '#cc3a82', '#f8a0cc'], rot:['#2a0306', '#6e0a14', '#b81a28', '#f07a76'], orange:['#2e1002', '#7a3206', '#d8621a', '#f8b07a'],
  gelb:['#3a2c02', '#9a7408', '#f2c418', '#fff2a0'], gruen:['#04210d', '#135c2a', '#2fae52', '#a8ecba'], blau:['#05143a', '#164aa0', '#2f7fe0', '#a8d0ff'], lila:['#1a0834', '#46208a', '#7a48cc', '#c8acf6'],
  neonpink:['#3d0026', '#b0006a', '#ff2fa8', '#ff9be0'], neonrot:['#3a0004', '#c4001a', '#ff2a3d', '#ff9ea6'], neonorange:['#3a1200', '#c24400', '#ff7a00', '#ffc27a'], neongelb:['#2e3300', '#8c9c00', '#e6ff1a', '#f8ffa8'], neongruen:['#002e0c', '#00a334', '#2bff6a', '#b0ffc8'], neonblau:['#001a3d', '#0060c9', '#00c8ff', '#a6f2ff'], neonlila:['#1e0040', '#7000d6', '#b23bff', '#e5b0ff']}; /* 06.12.2026 (Inaya): Neonfarben */
const hfMix = (pal, f) => pal.map((h, i) => '#' + [1, 3, 5].map(k => Math.round(Math.max(0, Math.min(255, f(parseInt(h.slice(k, k + 2), 16), i)))).toString(16).padStart(2, '0')).join(''));
const hfHell = p => hfMix(p, (c, i) => c + (255 - c) * [.32, .38, .42, .45][i]), hfDunkel = p => hfMix(p, (c, i) => c * [.5, .52, .58, .66][i]);
const HFP = [['schwarz', 'Schwarz'], ['anthrazit', 'Anthrazit'], ['grau', 'Grau'], ['weiss', 'Weiß'], ['dunkelbraun', 'Dunkelbraun'], ['braun', 'Braun'], ['blond', 'Dunkelblond'], ['platinblond', 'Platinblond'], /* v1206: Zwischentöne Anthrazit und Hellbraun */ /* v1179 (Inaya): oben Schwarz, Grau, Weiß, darunter Braun, Dunkelblond, Platinblond */
  ...[['pink', 'Pink'], ['rot', 'Rot'], ['orange', 'Orange'], ['gelb', 'Gelb'], ['gruen', 'Grün'], ['blau', 'Blau'], ['lila', 'Lila']].flatMap(([k, n]) => [[k + 'h', k === 'gelb' ? 'Pastellgelb' : 'Hell' + n.toLowerCase()], [k, n], [k + 'd', 'Dunkel' + n.toLowerCase()], ['neon' + k, 'Neon' + n.toLowerCase()]])]; /* v1205 (Inaya): je Farbe eine Reihe Pastell, normal, dunkel, neon; null = Lücke im Farbfeld (4 Spalten) */
const HFPAL = Object.fromEntries(HFP.filter(Boolean).map(([k]) => [k, HF_N[k] || (k.endsWith('h') ? hfHell(HF_PST[k.slice(0, -1)]) : HF_D[k.slice(0, -1)])]));

const AV2_HIP = {w:{n:[[706,304.5,468.5],[718,297.5,475.5],[730,291,482],[750,282,491],[770,275,498],[790,270,503],[810,266,507],[830,264,509],[848,262.5,510]], a:[[848,247,526],[830,247,527],[806,252,521],[785,258,516],[765,264,509],[750,270,502],[735,278,494],[718,283,489],[706,296,481]]},
  m:{n:[[698,297,467],[710,291,473],[730,282,482],[750,275,489],[770,269,495],[790,265,499],[810,262,502],[836,259.5,505]], a:[[836,246,518],[820,246,518],[803,251,513],[785,256,509],[765,262,502],[745,268,496],[728,275,491],[708,279,484],[698,289,476]]}};
function av2Hip(g){ const H = AV2_HIP[g], id = 'ai' + (++avN) + 'hp', pt = (L, i) => L.map(p => p[i] + ' ' + p[0]).join('L'), ln = i => 'M' + H.n.slice(1).map(p => (p[i] + (i === 1 ? 1.3 : -1.3)) + ' ' + p[0]).join('L');
  return {id, def:`<clipPath id="${id}"><path clip-rule="evenodd" d="M-900 -900H1700V2700H-900Z${[1, 2].map(i => `M${pt(H.n, i)}L${pt(H.a, i)}Z`).join('')}"/></clipPath>`, line:`<path d="${ln(1)}${ln(2)}" fill="none" stroke="#0e0b0f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`}; }
function av2Haut(fig, img, H){ const id = 'ai' + (++avN) + 'hp', all = H.map(h => h[2]).join('');
  return `<clipPath id="${id}"><path clip-rule="evenodd" d="M-900 -900H1700V2700H-900Z${all}"/></clipPath><g clip-path="url(#${id})">${fig}</g>` + H.map((h, i) => `<clipPath id="${id}c${i}"><path clip-rule="evenodd" d="${h[0]}${h[2]}"/></clipPath><mask id="${id}m${i}" maskUnits="userSpaceOnUse" x="100" y="80" width="570" height="410" style="mask-type:alpha">${[7, 6.2, 5.4, 4.6, 3.8, 3, 2.2, 1.4].map(w => `<path d="${h[3]}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linejoin="round" stroke-opacity=".2"/>`).join('')}<path d="${h[3]}" fill="#fff"/></mask><g clip-path="url(#${id}c${i})"><g mask="url(#${id}m${i})"><g transform="matrix(${h[1]})">${img}</g></g></g>`).join(''); }

/* ---------- Farben wie in Noctibat (av2LeatherFilter, av2HairLut/-Filter, av2LensFilter, av2FellFilter, av2RandFilter), hier als Tabelle Helligkeit → Farbe ---------- */
const hx = h => [1, 3, 5].map(q => parseInt(h.slice(q, q + 2), 16)), mixF = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t);
const lumF = c => (.299 * c[0] + .587 * c[1] + .114 * c[2]) / 255;
/* Verteilung der Helligkeit der deckenden Punkte */
function helle(d) { const h = new Float64Array(256); let n = 0; for (let i = 0; i < d.length; i += 16) if (d[i + 3] > 128) { h[Math.round(.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2])]++; n++; } return {h, n}; }
const quant = ({h, n}, f) => { let a = 0, m = 0; for (let q = 0; q < 256; q++) { a += h[q]; if (a / n < f) m = q + 1; } return m; };
function lederTab(key, V) { const pal = HFPAL[key].map(hx), p50 = quant(V, .5), p75 = quant(V, .75), gn = !V.n || p50 >= 10 ? 1 : [22, Math.max(1, Math.min(4, 20 / Math.max(4, p75)))];
 const G = v0 => gn === 1 ? v0 : Math.min(255, Math.max(v0, gn[0] + v0 * gn[1])), m = Math.max(4, Math.min(230, G(Math.max(4, Math.min(200, p50 || 30))))), lt = lumF(pal[2]);
 const C = lt > .55 ? mixF(pal[2], pal[3], .55) : pal[2], D = C.map(v => v * (lt > .55 ? .5 : lt > .3 ? .34 : .25)), HI = mixF(C, [255, 255, 255], lt > .55 ? .7 : .45);
 return Array.from({length: 256}, (_, v0) => { const v = G(v0); if (v > m) return mixF(C, HI, Math.pow(Math.min(1, (v - m) / Math.max(45, 150 - m)), .8)); const c = mixF(D, C, Math.pow(v / m, .85)); return v < 5 && m > 12 ? mixF([18, 15, 21], c, v / 5) : c; }); }
function haarTab(key, V, fest) { const P = HFPAL[key].map(hx), st = [0, .38, .72, 1], lut = new Float32Array(256);
 if (fest) for (let v = 0; v < 256; v++) lut[v] = Math.min(1, v / 120);
 else { let a = 0, lo = 0, hi = 255, s0 = 0; const cu = []; for (let q = 0; q < 256; q++) { cu[q] = (a + V.h[q] / 2) / V.n; a += V.h[q]; s0 += V.h[q]; if (s0 / V.n <= .02) lo = q; if (s0 / V.n <= .985) hi = q; }
  for (let q = 0; q < 256; q++) lut[q] = .8 * cu[q] + .2 * Math.max(0, Math.min(1, (q - lo) / Math.max(1, hi - lo))); }
 return Array.from(lut, t => { let s = 0; while (s < 2 && t > st[s + 1]) s++; return mixF(P[s], P[s + 1], (t - st[s]) / (st[s + 1] - st[s])); }); }
function linsenTab(key, mk) { const P = (key === 'schwarz' && mk === 3 ? ['#09090a', '#1e1e21', '#38383e', '#66666f'] : HFPAL[key]).map(hx), B = [6, 5, 8], W = [255, 255, 255], st = [0, .38, .72, 1];
 return Array.from({length: 256}, (_, v) => { if (v <= 20) return B; if (v < 40) return mixF(B, P[0], (v - 20) / 20); if (v >= 236) return W; if (v > 216) return mixF(P[3], W, (v - 216) / 20); const t = (v - 40) / 176; let s = 0; while (s < 2 && t > st[s + 1]) s++; return mixF(P[s], P[s + 1], (t - st[s]) / (st[s + 1] - st[s])); }); }
const stufen = T => Array.from({length: 256}, (_, v) => { const c = v / 255 * (T.length - 1), k = Math.min(T.length - 2, Math.floor(c)); return mixF(T[k], T[k + 1], c - k); });
function fellTab(key) { if (key === 'braun' || key === 'dunkelbraun') return null; const c = hx(HFPAL[key][2]), l = (.2126 * c[0] + .7152 * c[1] + .0722 * c[2]) / 255, W = [255, 255, 255], m = l > .8 ? mixF(c, [150, 138, 126], .42) : l > .5 ? mixF(c, W, .4) : mixF(c, [206, 198, 193], .47);
 return stufen([mixF(m, [8, 7, 9], .93), mixF(m, [10, 9, 12], .62), mixF(m, [10, 9, 12], .16), mixF(m, W, .34), mixF(m, W, .8)]); }
function randTab(key) { const c = hx(HFPAL[key][2]), l = (.2126 * c[0] + .7152 * c[1] + .0722 * c[2]) / 255, k = l > .55 ? 1.18 : 1, d = f => c.map(v => Math.min(255, v * f * k)), W = f => c.map(v => v + (255 - v) * f);
 return stufen([d(.09), d(.18), d(.32), d(.44), d(.62), d(.82), W(.08), W(.3), W(.6), W(.86), [255, 255, 255]]); }

/* ---------- Bilder ---------- */
const bild = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Bild fehlt')); i.src = src; });
/* Shop-Ebenen mit Feld cr sind auf ihren Inhalt zugeschnitten und feiner aufgelöst: cr = "x y breite höhe" auf der ganzen Fläche (768 × 1664) */
async function flaeche(src) { const im = await bild(src), c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d', {willReadFrequently: true}).drawImage(im, 0, 0); return c; }
const EB = new Map();                                                   /* gefärbte Ebenen als Blob-Adresse, höchstens 40 */
/* Ebene laden und einfärben: tab(verteilung) gibt die Tabelle oder null (so lassen) */
function ebene(key, laden, tab) {
 if (EB.has(key)) return EB.get(key);
 const p = (async () => { const src = await laden(); if (!src) return null; const c = await flaeche(src), W = c.width, H = c.height, x = c.getContext('2d', {willReadFrequently: true});
  if (tab) { const D = x.getImageData(0, 0, W, H), d = D.data, T = tab(helle(d));
   if (T) { const L = new Uint8ClampedArray(768); T.forEach((q, v) => { L[v * 3] = q[0]; L[v * 3 + 1] = q[1]; L[v * 3 + 2] = q[2]; }); for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const v = Math.round(.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]) * 3; d[i] = L[v]; d[i + 1] = L[v + 1]; d[i + 2] = L[v + 2]; } x.putImageData(D, 0, 0); } }
  const b = await new Promise(r => c.toBlob(r, 'image/png')); return {u: URL.createObjectURL(b), r: laden.cr ? String(laden.cr).split(' ').map(Number) : [0, 0, 768, H * 768 / W]}; })();
 EB.set(key, p); p.catch(() => EB.delete(key));
 if (EB.size > 40) { const k = EB.keys().next().value, alt = EB.get(k); EB.delete(k); alt.then(e => e && setTimeout(() => URL.revokeObjectURL(e.u), 20000)).catch(() => {}); }
 return p;
}

/* Ein Teil an der nackten Figur, wie es in Noctibat aussieht (Startfarbe wie in der Mall, meist Schwarz).
   d = {id, ts, k, sub, ld, mt, lt, mk, hn, hl, hi, hp, sc, cf}, teile = {v, ml, hb, hm} → Funktionen, die das Bild (Data-URL) laden; dy = Versatz in Bildpunkten */
let avN = 0;
async function ansicht(g, d, teile, dy = 0) {
 const G = g === 'mann' ? 'm' : 'w', IM = 'width="768" height="1664" preserveAspectRatio="xMinYMin meet"', haar = d.k === 'haare' && !d.roh;
 const farbe = HFPAL[d.sc] ? d.sc : 'schwarz';
 const tab = haar ? V => haarTab(farbe, V, d.hl) : d.ld ? V => lederTab(farbe, V) : d.lt ? () => linsenTab(farbe, d.mk) : null;
 const mlTab = tab && d.mk === 2 ? () => fellTab(farbe) : tab && d.mk === 4 ? () => randTab(farbe) : null, key = t => `${d.id}@${d.ts || 0}|${g}|${t}`;
 const L = async (t, f) => teile[t] ? ebene(key(t), teile[t], f) : null;
 /* Hinterteil in der Farbe des Vorderteils: die Tabelle hängt bei Haaren und Leder an der Helligkeit des Vorderteils */
 let VT = null; const vTab = tab && (V => (VT = tab(V))), v = await L('v', vTab); if (tab && !VT && teile.hb && !d.hn) { const c = await flaeche(await teile.v()); VT = tab(helle(c.getContext('2d').getImageData(0, 0, c.width, c.height).data)); }
 const [ml, hb, hm] = await Promise.all([L('ml', mlTab), L('hb', d.hn || !VT ? null : () => VT), L('hm', null)]);
 const I = e => e ? `<image href="${e.u}" x="${e.r[0]}" y="${e.r[1]}" width="${e.r[2]}" height="${e.r[3]}" preserveAspectRatio="none"/>` : '', T = s => dy && s ? `<g transform="translate(0 ${dy})">${s}</g>` : s, roh = `<image href="/pwa/av2/${g}.webp" ${IM}/>`;
 const H = d.k === 'kleid' || (d.k === 'unterteil' && ['hose', 'rock'].includes(d.sub)) ? av2Hip(G) : null, hp = d.hp ? String(d.hp).split('|') : [];
 let fig = H ? `<g clip-path="url(#${H.id})">${roh}</g>${H.line}` : roh; if (hp.length > 3) fig = av2Haut(fig, roh, [hp]);
 await bild(`/pwa/av2/${g}.webp`); await Promise.all([v, ml, hb, hm].map(e => e && bild(e.u)));   /* erst zeigen, wenn alles da ist */
 const vorn = I(v) + I(ml), hinten = I(hb) + I(hm);
 return `<svg viewBox="0 0 768 1664" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Avatar">${H ? `<defs>${H.def}</defs>` : ''}${d.hi ? T(vorn) : ''}${T(hinten)}${fig}${d.hi ? '' : T(vorn)}</svg>`;
}
