/* Objekt-Ablauf (seit 05.12.2026, Inaya: „Das soll Standard sein, es soll nicht mehr der ganze Avatar mit generiert werden, sondern nur noch das Objekt.“)
   Die KI malt nur das Kleidungsstück allein (von vorn, wie von einem unsichtbaren Körper getragen, auf hellgrauem Grund), im festen Stil STIL (ki.js).
   Das Studio stellt es frei (nur Hintergrund weg, Innenseite hinten im Halsausschnitt mit Etikett weg) und setzt es in der richtigen GRÖSSE an die
   richtige STELLE der Figur, ohne es zu verformen (Inaya: „nur von der Größe und Position angepasst, an die Form anpassen übernehme ich“):
   Oberteil/Kleid/Jacke: Rumpfbreite auf die Körperbreite, Oberkante auf die Schulter; Rock/Hose: Bund auf die Taille; Schuhe: jeder Schuh auf seinen Fuß.
   Bitte nicht wieder automatisch verbiegen (Ärmel drehen, an Arme ziehen usw.), das war ihr ausdrücklicher Wunsch. */
const OBJ_GR = {W: 768, H: 1024};
function objArt(k, sub) { if (['oberteil', 'kleid', 'jacke'].includes(k)) return 'rumpf'; if (k === 'unterteil' && (sub === 'rock' || sub === 'hose')) return sub; if (k === 'schuhe') return 'schuhe'; return null; }
/* Objekt-Ablauf nur noch auf Wunsch: seit 05.12.2026 abends zeichnet die KI wieder auf dem Avatar (Inaya), alte Objekt-Bilder laden weiter */
const OBJ_STD = false;
const objOk = (k, sub) => !!objArt(k, sub);
/* Oberkante des Tops der Frau (seit 05.12.2026 Bandeau, gemessen an figuren/frau.png v5): darunter liegt die Breite des alten Tops (top_breite) */
const OBJ_TR = {frau: {y0: 517, y1: 520}};

function objPrompt(p, mac) {
 const t = (p.prompt || '').trim(), a = objArt(p.k, p.sub), ref = (p.refs || []).length;
 const was = ref ? `exactly the item shown in the reference image (copy its design, cut, colors, print, details and material as closely as possible, redrawn in this style)${t ? '. Notes: ' + t : ''}` : t;
 if (mac) return `${t}, single ${a === 'schuhe' ? 'pair of shoes, front view, side by side' : 'garment, ghost mannequin, front view, symmetric'}, no person, isolated, plain light grey background, ${STIL_MAC}, high quality`;
 if (a === 'schuhe') return `A pair of shoes for a goth dress-up avatar game: ${was}. Seen straight from the front, standing side by side with a small gap between them, toes pointing to the viewer, both the same size, symmetric, no feet, no legs, no person. Centered, fully visible with space around them, isolated on a plain flat light grey background, no shadow, no text. ${STIL}`;
 const form = a === 'hose' ? 'slim proportions with long legs, both legs straight and slightly apart, waistband at the top' : a === 'rock' ? 'only the skirt, waistband at the top' :
  'sleeves (if any) hanging down at the sides, slightly away from the body, neck opening and armholes empty';
 return `Product illustration of a single garment for a goth dress-up avatar game: ${was}. Ghost mannequin style: the garment is shown from the front, perfectly straight and symmetric, as if worn by an invisible slim body, ${form}, no person, no mannequin, no hanger, no body parts. Centered, the whole garment fully visible with space around it, isolated on a plain flat light grey background, no shadow, no text. ${STIL}`;
}
async function objRun(p, refs, onStatus) { return bildRun(p, refs, onStatus, objPrompt(p, KI.provider === 'mac'), OBJ_GR); }

/* ---------- Freistellen (Hintergrund als glatte Fläche aus dem Rand, Verlauf/Vignette erlaubt) ---------- */
function objFrei(img, opt) {
 /* opt.haar (06.12.2026, Inaya: Lücken in den Haaren, die sich nicht zurückholen ließen): umschlossene Flächen sind bei Haaren nur Hintergrund, wenn sie wirklich in der Farbe des Grunds sind
    (Lücken zwischen Locken: höchstens 5 Stufen Abweichung). Glanzlichter und helle Haarflächen weichen mehr ab und bleiben Teil der Frisur. */
 const eng = !!(opt && opt.haar);
 const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, N = W * H, c = document.createElement('canvas'); c.width = W; c.height = H;
 const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, W, H).data;
 const f = (xx, yy) => { const u = xx / W - .5, v = yy / H - .5; return [1, u, v, u * u, v * v, u * v]; };
 const A = Array.from({length: 6}, () => new Float64Array(6)), Bv = [0, 1, 2].map(() => new Float64Array(6));
 for (let yy = 0; yy < H; yy += 2) for (let xx = 0; xx < W; xx += 2) { if (!(xx < 12 || yy < 12 || xx >= W - 12 || yy >= H - 12)) continue;
  const q = f(xx, yy), i = (yy * W + xx) * 4; for (let r = 0; r < 6; r++) { for (let s = 0; s < 6; s++) A[r][s] += q[r] * q[s]; for (let ch = 0; ch < 3; ch++) Bv[ch][r] += q[r] * d[i + ch]; } }
 const loes = b => { const M = A.map((r, i) => [...r, b[i]]); for (let i = 0; i < 6; i++) { let p = i; for (let j = i + 1; j < 6; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; [M[i], M[p]] = [M[p], M[i]];
   for (let j = 0; j < 6; j++) if (j !== i) { const k = M[j][i] / (M[i][i] || 1e-9); for (let s = i; s < 7; s++) M[j][s] -= k * M[i][s]; } } return M.map((r, i) => r[6] / (r[i] || 1e-9)); };
 const K = Bv.map(loes), bg = new Float32Array(N * 3), dd = new Float32Array(N);
 for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) { const q = f(xx, yy), j = yy * W + xx; let m = 0;
  for (let ch = 0; ch < 3; ch++) { let v = 0; for (let r = 0; r < 6; r++) v += K[ch][r] * q[r]; bg[j * 3 + ch] = v; m = Math.max(m, Math.abs(d[j * 4 + ch] - v)); } dd[j] = m; }
 const nahe = new Uint8Array(N); for (let j = 0; j < N; j++) nahe[j] = dd[j] < 16 ? 1 : 0;
 const bgm = autoFloodBorder(nahe, W, H);
 /* Eingeschlossener Hintergrund (Lücke zwischen den Beinen, Schatten unter dem Saum zwischen den Ärmeln): nur große, gleichmäßige, graue Flächen nahe am Grund */
 { const cand = new Uint8Array(N); for (let j = 0; j < N; j++) { if (bgm[j]) continue; const r = d[j * 4], g = d[j * 4 + 1], b = d[j * 4 + 2]; cand[j] = dd[j] < 30 && Math.max(r, g, b) - Math.min(r, g, b) < 14 ? 1 : 0; }
  const {L: CL, sizes: CS} = autoLabel(cand, W, H), nC = CS.length, sl = new Float64Array(nC), sl2 = new Float64Array(nC), sb = new Float64Array(nC);
  for (let j = 0; j < N; j++) { const c = CL[j]; if (!c) continue; const l = (d[j * 4] + d[j * 4 + 1] + d[j * 4 + 2]) / 3; sl[c] += l; sl2[c] += l * l; sb[c] += l - (bg[j * 3] + bg[j * 3 + 1] + bg[j * 3 + 2]) / 3; }
  const weg = new Uint8Array(nC); for (let c = 1; c < nC; c++) { const n = CS[c]; if (n < 300) continue; const ml = sl[c] / n, std = Math.sqrt(Math.max(0, sl2[c] / n - ml * ml)); weg[c] = std < (n > 5000 ? 14 : 10) && (!eng || Math.abs(sb[c] / n) < 5) ? 1 : 0; if (window.OBJDBG) OBJDBG.push({n, ml: Math.round(ml), std: +std.toFixed(1), db: +(sb[c] / n).toFixed(1), weg: weg[c]}); }
  for (let j = 0; j < N; j++) if (weg[CL[j]]) bgm[j] = 1; }
 const ob = new Uint8Array(N); for (let j = 0; j < N; j++) ob[j] = bgm[j] ? 0 : 1;
 const {L, sizes} = autoLabel(ob, W, H); let best = 1; for (let k = 2; k < sizes.length; k++) if (sizes[k] > sizes[best]) best = k;
 const obj = new Uint8Array(N); for (let j = 0; j < N; j++) obj[j] = L[j] === best ? 1 : 0;
 const aus = new Uint8Array(N); for (let j = 0; j < N; j++) aus[j] = obj[j] ? 0 : 1; const drau = autoFloodBorder(aus, W, H);
 /* Eingeschlossene Flächen (Inaya 05.12.2026: „nichts im Inneren wegschneiden, nur das Äußere“): bleiben Teil des Objekts, außer sie sind
    eindeutig glatter Hintergrund (groß, gleichmäßig, in der Farbe des Grunds), z. B. die Lücke zwischen den Beinen oder unter dem Saum zwischen den Ärmeln */
 { const enc = new Uint8Array(N); for (let j = 0; j < N; j++) enc[j] = !obj[j] && !drau[j] ? 1 : 0; const {L: EL, sizes: ES} = autoLabel(enc, W, H), nC = ES.length;
  const sd = new Float64Array(nC), sl = new Float64Array(nC), sl2 = new Float64Array(nC);
  for (let j = 0; j < N; j++) { const c = EL[j]; if (!c) continue; const l = (d[j * 4] + d[j * 4 + 1] + d[j * 4 + 2]) / 3; sd[c] += dd[j]; sl[c] += l; sl2[c] += l * l; }
  const frei = new Uint8Array(nC); for (let c = 1; c < nC; c++) { const n = ES[c]; if (!n) continue; const md = sd[c] / n, ml = sl[c] / n, std = Math.sqrt(Math.max(0, sl2[c] / n - ml * ml)); frei[c] = n >= 300 && md < (eng ? 8 : 24) && std < 8 ? 1 : 0; }
  for (let j = 0; j < N; j++) { const c = EL[j]; if (c && !frei[c]) obj[j] = 1; } }
 const nicht = new Uint8Array(N); for (let j = 0; j < N; j++) nicht[j] = obj[j] ? 0 : 1; const din = autoEdt(nicht, W, H);
 const kern = new Uint8Array(N); for (let j = 0; j < N; j++) kern[j] = din[j] > 3 ? 1 : 0; const ni = new Int32Array(N); autoEdt(kern, W, H, ni);
 const o = new Float32Array(N * 4);
 for (let j = 0; j < N; j++) { if (!obj[j]) continue; let r = d[j * 4], g = d[j * 4 + 1], b = d[j * 4 + 2], a = 1;
  if (din[j] <= 2.5) { const q = ni[j]; let m = 0; for (let ch = 0; ch < 3; ch++) m = Math.max(m, Math.abs(d[q * 4 + ch] - bg[j * 3 + ch])); a = Math.min(1, dd[j] / Math.max(m, 1)); r = d[q * 4]; g = d[q * 4 + 1]; b = d[q * 4 + 2]; }
  o[j * 4] = r; o[j * 4 + 1] = g; o[j * 4 + 2] = b; o[j * 4 + 3] = a * 255; }
 return {d: o, W, H};
}
/* Bildpunkt holen (vormultipliziert, bilinear): kein heller Saum vom Hintergrund an den Kanten */
function objSamp(G, xx, yy, out, k) {
 const {d, W, H} = G; if (xx < 0 || yy < 0 || xx > W - 1 || yy > H - 1) { out[k + 3] = 0; return; }
 const x0 = Math.floor(xx), y0 = Math.floor(yy), x1 = Math.min(W - 1, x0 + 1), y1 = Math.min(H - 1, y0 + 1), fx = xx - x0, fy = yy - y0;
 const w = [(1 - fx) * (1 - fy), fx * (1 - fy), (1 - fx) * fy, fx * fy], ix = [(y0 * W + x0) * 4, (y0 * W + x1) * 4, (y1 * W + x0) * 4, (y1 * W + x1) * 4];
 let a = 0, r = 0, g = 0, b = 0; for (let n = 0; n < 4; n++) { const i = ix[n], aa = d[i + 3] * w[n]; a += aa; r += d[i] * aa; g += d[i + 1] * aa; b += d[i + 2] * aa; }
 if (a < .5) { out[k + 3] = 0; return; } out[k] = r / a; out[k + 1] = g / a; out[k + 2] = b / a; out[k + 3] = a;
}
/* Zeilen des Teils: links, rechts, Anzahl, Stücke */
function objZeilen(G) { const {d, W, H} = G, L = new Int32Array(H).fill(-1), R = new Int32Array(H).fill(-1), C = new Int32Array(H);
 for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 128) { if (L[y] < 0) L[y] = x; R[y] = x; C[y]++; } return {L, R, C}; }
function objSegs(G, y) { const {d, W} = G, s = []; let st = -1; for (let x = 0; x <= W; x++) { const on = x < W && d[(y * W + x) * 4 + 3] > 128; if (on && st < 0) st = x; if (!on && st >= 0) { if (x - st > 2) s.push([st, x - 1]); st = -1; } } return s; }

/* ---------- Figur: Rumpf-Korridor ohne Arme, Breite des alten Tops (einmal je Figur) ---------- */
const OBJF = {};
function objFig(g) {
 if (OBJF[g]) return OBJF[g];
 const W = FIG.W, H = FIG.H, N = W * H, B = BODY[g], fd = ST.figData[g].data, fa = new Uint8Array(N), lum = new Float32Array(N);
 for (let i = 0; i < N; i++) { fa[i] = fd[i * 4 + 3] > 128 ? 1 : 0; lum[i] = (fd[i * 4] + fd[i * 4 + 1] + fd[i * 4 + 2]) / 3; }
 const segs = y => { const s = []; let st = -1; for (let x = 0; x <= W; x++) { const on = x < W && fa[y * W + x]; if (on && st < 0) st = x; if (!on && st >= 0) { if (x - st > 2) s.push([st, x - 1]); st = -1; } } return s; };
 const bl = new Float32Array(H), br = new Float32Array(H), ok = [];
 for (let y = B.achsel; y < H; y++) { const q = segs(y); if (q.length === 3) { bl[y] = q[1][0]; br[y] = q[1][1]; ok.push(y); } else if (q.length === 4 && y > B.finger - 300) { bl[y] = q[1][0]; br[y] = q[2][1]; ok.push(y); } }
 const ya = ok[0], yb = ok.filter(y => y < B.finger + 40);
 const interp = (arr) => { const v = Float32Array.from(arr); let k = 0; for (let y = ya; y < H; y++) { while (k < yb.length - 1 && yb[k + 1] <= y) k++; const y0 = yb[k], y1 = yb[Math.min(k + 1, yb.length - 1)];
   v[y] = y >= yb[yb.length - 1] ? arr[yb[yb.length - 1]] : y1 === y0 ? arr[y0] : arr[y0] + (arr[y1] - arr[y0]) * (y - y0) / (y1 - y0); } return v; };
 const BL = interp(bl), BR = interp(br);
 const aussen = new Uint8Array(N); for (let i = 0; i < N; i++) aussen[i] = fa[i] ? 0 : 1; const ed = autoEdt(aussen, W, H);
 const tb = {}; if (OBJ_TR[g]) for (let y = OBJ_TR[g].y1; y < B.taille; y++) {   /* altes Top: dunkel, nicht der Umriss */
  const dk = x => { const i = y * W + x; return fa[i] && lum[i] < 80 && ed[i] > 3; }; let a = -1, b = -1;
  for (let x = B.cx - 130; x < B.cx + 126; x++) if (dk(x) && dk(x + 1) && dk(x + 2) && dk(x + 3)) { a = x; break; }
  for (let x = B.cx + 130; x > B.cx - 126; x--) if (dk(x) && dk(x - 1) && dk(x - 2) && dk(x - 3)) { b = x; break; }
  if (a > 0 && b - a > 40) tb[y] = [a, b]; }
 const mitte = (y, s) => { const q = segs(y); if (!q.length) return B.cx; const t = s < 0 ? q[0] : q[q.length - 1]; return (t[0] + t[1]) / 2; };
 const arm = s => ({o: [mitte(ya + 15, s), ya + 15], e: [mitte(B.ellbogen, s), B.ellbogen], h: [mitte(B.handgelenk, s), B.handgelenk]});
 return OBJF[g] = {W, H, B, fd, fa, lum, ed, segs, BL, BR, ya, tb, armL: arm(-1), armR: arm(1)};
}
/* Innenseite hinten im Halsausschnitt (heller Futterstoff, Etikett) samt Rückenkante darüber entfernen */
function objInnenWeg(G, gcx, y0, yU, maxAnteil) {
 const {d, W, H} = G, N = W * H, x = Math.round(gcx), lum = j => (d[j * 4] + d[j * 4 + 1] + d[j * 4 + 2]) / 3, sat = j => Math.max(d[j * 4], d[j * 4 + 1], d[j * 4 + 2]) - Math.min(d[j * 4], d[j * 4 + 1], d[j * 4 + 2]);
 const vals = []; for (let j = 0; j < N; j += 37) if (d[j * 4 + 3] > 128) vals.push(lum(j)); vals.sort((a, b) => a - b); const fab = vals[vals.length >> 1] || 0;
 const cand = new Uint8Array(N); for (let j = 0; j < yU * W; j++) if (d[j * 4 + 3] > 128) { const l = lum(j); cand[j] = l > fab + 35 && l < 228 && sat(j) < 35 ? 1 : 0; }
 let best = null, run = 0, st = 0; for (let y = y0; y <= yU; y++) { if (y < yU && cand[y * W + x]) { if (!run) st = y; run++; } else { if (run && (!best || run > best[1])) best = [st, run]; run = 0; } }
 if (!best || best[1] < 8) return 0; const seed = (best[0] + (best[1] >> 1)) * W + x;
 const {L} = autoLabel(cand, W, H), lab = L[seed]; const R = new Uint8Array(N); let n = 0; for (let j = 0; j < N; j++) if (L[j] === lab) { R[j] = 1; n++; }
 const aus = new Uint8Array(N); for (let j = 0; j < N; j++) aus[j] = R[j] ? 0 : 1; const drau = autoFloodBorder(aus, W, H);
 let M = 0; for (let j = 0; j < N; j++) { if (!R[j] && !drau[j] && d[j * 4 + 3] > 0) { R[j] = 1; n++; } if (d[j * 4 + 3] > 128) M++; }   /* Löcher (Etikett) dazu */
 if (n > maxAnteil * M) return 0;
 const R2 = Uint8Array.from(R);
 for (let xx = 0; xx < W; xx++) { let yb = -1; for (let y = H - 1; y >= 0; y--) if (R[y * W + xx]) { yb = y; break; } if (yb < 0) continue;
  let yt = -1; for (let y = 0; y < H; y++) if (R[y * W + xx]) { yt = y; break; }
  for (let y = Math.max(0, y0 - 3); y < yt; y++) { const j = y * W + xx; if (d[j * 4 + 3] > 0) R2[j] = 1; } }   /* Rückenkante darüber (Etikett steckt schon als Loch in R) */
 const {L: L2} = autoLabel(R2, W, H), l2 = L2[seed]; let k = 0; for (let j = 0; j < N; j++) if (L2[j] === l2) { d[j * 4 + 3] = 0; k++; } return k;
}

/* Ganzes Teil gleichmäßig skalieren und verschieben: Quellpunkt (qx, qy) landet auf (zx, zy) */
function objSetzen(G, s, qx, qy, zx, zy, sy = s) { const W = FIG.W, H = FIG.H, o = new Float32Array(W * H * 4), t = new Float32Array(4);
 const x0 = Math.max(0, Math.floor(zx - qx * s)), x1 = Math.min(W - 1, Math.ceil(zx + (G.W - qx) * s)), y0 = Math.max(0, Math.floor(zy - qy * sy)), y1 = Math.min(H - 1, Math.ceil(zy + (G.H - qy) * sy));
 for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { objSamp(G, qx + (x - zx) / s, qy + (y - zy) / sy, t, 0); if (!(t[3] > 0)) continue; const i = (y * W + x) * 4; o[i] = t[0]; o[i + 1] = t[1]; o[i + 2] = t[2]; o[i + 3] = t[3]; }
 return o; }
const objMitte = (G, Z, y) => { const q = objSegs(G, y); return q.length ? (q[0][0] + q[q.length - 1][1]) / 2 : (Z.L[y] + Z.R[y]) / 2; };
/* ---------- Oberteil, Kleid, Jacke: Rumpf so breit wie der Körper, Oberkante auf die Schulter ---------- */
function objRumpf(G, g, k) {
 const F = objFig(g), {B, BL, BR, ya, tb} = F; let Z = objZeilen(G); const ys = []; for (let y = 0; y < G.H; y++) if (Z.C[y]) ys.push(y);
 const y0 = ys[0], y1 = ys[ys.length - 1]; let mx = 0; for (const y of ys) mx = Math.max(mx, Z.R[y] - Z.L[y] + 1);
 const gcx = (() => { const v = []; for (let y = Math.round(y0 + (y1 - y0) * .35); y < y0 + (y1 - y0) * .5; y++) if (Z.L[y] >= 0) v.push((Z.L[y] + Z.R[y]) / 2); v.sort((a, b) => a - b); return v[v.length >> 1]; })();
 /* Ärmel frei neben dem Rumpf? Dann gilt die Breite des Rumpf-Stücks unter der Achsel */
 const drei = [], sb = s2 => s2[1] - s2[0] >= .03 * mx; for (let y = y0 + 5; y < y0 + (y1 - y0) * .55; y++) { const q = objSegs(G, y), m = q.find(s2 => s2[0] <= gcx && gcx <= s2[1]); if (m && q.some(s2 => s2[1] < m[0] && sb(s2)) && q.some(s2 => s2[0] > m[1] && sb(s2))) drei.push([y, m[1] - m[0] + 1]); }   /* nur oben, Spitzenlöcher am Saum zählen nicht */
 let yA = null, wA = 0; for (let n = 0; n + 5 < drei.length; n++) if (drei[n + 5][0] - drei[n][0] === 5) { yA = drei[n][0]; wA = drei.slice(n + 4, n + 12).reduce((a, v) => a + v[1], 0) / Math.min(8, drei.length - n - 4); break; }
 /* objInnenWeg (Futter im Halsausschnitt) ist aus (Inaya 05.12.2026: „es wird immer ein Streifen vorne weggeschnitten, nur das Äußere ausschneiden“): es schnitt helle Flächen in der Mitte samt allem darüber weg */
 const kw = r => { const q = Math.max(r, ya); let w = BR[q] > 0 ? BR[q] - BL[q] + 1 : 2 * B.rumpf; if (tb[r]) w = Math.max(w, tb[r][1] - tb[r][0] + 5); return w; };
 let s, qy, zy;
 if (yA != null) { s = (kw(ya + 10) + 14) / Math.max(1, wA); qy = y0; zy = B.schulter - 8; }   /* mit Ärmeln: Rumpf unter der Achsel = Körper unter der Achsel */
 else { const yT = ys.find(y => Z.C[y] > .2 * mx && Z.C[y] > .75 * (Z.R[y] - Z.L[y] + 1)) ?? y0;
  let tr = 0; for (let y = y0; y < yT; y++) { const q = objSegs(G, y); if (q.length === 2 && q.every(s2 => s2[1] - s2[0] < .04 * mx)) tr++; }
  if (tr >= 20) { let yB = yT; for (let y = yT; y < yT + (y1 - yT) * .22; y++) if (Z.C[y] > Z.C[yB]) yB = y;   /* Träger: Brust = Brust, Oberkante des Oberteils an die Brust */
   const t = B.achsel - 95 + (yB - yT) * .9; s = (kw(Math.round(t)) + 14) / Math.max(1, Z.C[yB]); qy = yT; zy = B.achsel - 95; }
  else { const yS = Math.round(B.schulter + 15); let a0 = -1, a1 = -1; for (let x = 0; x < F.W; x++) if (F.fa[yS * F.W + x]) { if (a0 < 0) a0 = x; a1 = x; }   /* Ärmel am Körper (keine Lücke): Schulterbreite = Schulterbreite */
   const sp = y => Z.L[y] >= 0 ? Z.R[y] - Z.L[y] + 1 : 0, ziel = .8 * sp(Math.round(y0 + (y1 - y0) * .35));   /* Schulterlinie: erste Zeile mit 80 % der Breite auf 35 % Höhe (über Hals bzw. Kapuze hinweg) */
   let yJ = y0; while (yJ < y1 && sp(yJ) < ziel) yJ++;
   s = (a1 - a0 + 10) / Math.max(1, sp(Math.min(G.H - 1, yJ + 14))); qy = yJ + 4; zy = B.schulter - 4; } }
 const o = objSetzen(G, s, gcx, qy, B.cx, zy); return {o, voll: o, info: {aermel: yA != null, s: +s.toFixed(3)}};
}
/* ---------- Rock, Hose: Bund so breit wie die Taille (Hüfte), Bund auf die Taille ---------- */
function objUnten(G, g, a) {
 const F = objFig(g), {B, BL, BR} = F, Z = objZeilen(G); let y0 = 0; while (y0 < G.H && !Z.C[y0]) y0++; let y1 = G.H - 1; while (y1 > 0 && !Z.C[y1]) y1--;
 const yb = Math.min(G.H - 1, y0 + 8), w = Z.R[yb] - Z.L[yb] + 1, r = Math.round(B.taille + 10), kw = BR[r] > 0 ? BR[r] - BL[r] + 1 : 2 * B.rumpf;
 const s = (kw + 14) / Math.max(1, w), lang = a === 'hose' && (y1 - y0) > 1.8 * w;   /* lange Hose: Länge bis zum Knöchel (KI malt Hosen oft zu kurz und breit) */
 const sy = lang ? (B.knoechel + 25 - (B.taille - 6)) / Math.max(1, y1 - y0) : s;
 const o = objSetzen(G, s, (Z.L[yb] + Z.R[yb]) / 2, y0, BR[r] > 0 ? (BL[r] + BR[r]) / 2 : B.cx, B.taille - 6, sy); return {o, voll: o, info: {s: +s.toFixed(3), sy: +sy.toFixed(3)}};
}
/* ---------- Schuhe: jeder Schuh auf seinen Fuß ---------- */
function objSchuhe(G, g) {
 const F = objFig(g), {W, H, B} = F, N = G.W * G.H, m = new Uint8Array(N); for (let j = 0; j < N; j++) m[j] = G.d[j * 4 + 3] > 128 ? 1 : 0;
 const {L, sizes} = autoLabel(m, G.W, G.H), ord = sizes.map((s, i) => [s, i]).slice(1).sort((a, b) => b[0] - a[0]).slice(0, 2).map(v => v[1]);
 if (ord.length < 2 || sizes[ord[1]] < sizes[ord[0]] * .3) {   /* Schuhe berühren sich: an der schmalsten Spalte in der Mitte teilen */
  const lab = ord[0]; let x0 = G.W, x1 = 0; const col = new Int32Array(G.W); for (let j = 0; j < N; j++) if (L[j] === lab) { const x = j % G.W; col[x]++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  let xm = Math.round((x0 + x1) / 2); for (let x = Math.round(x0 + (x1 - x0) * .3); x < x0 + (x1 - x0) * .7; x++) if (col[x] < col[xm]) xm = x;
  const nl = sizes.length; for (let j = 0; j < N; j++) if (L[j] === lab && j % G.W > xm) L[j] = nl; sizes.push(0); ord.length = 0; ord.push(lab, nl); }
 const box = lab => { let x0 = 1e9, x1 = 0, yy0 = 1e9, yy1 = 0; for (let j = 0; j < N; j++) if (L[j] === lab) { const x = j % G.W, y = (j / G.W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); yy0 = Math.min(yy0, y); yy1 = Math.max(yy1, y); } return {x0, x1, y0: yy0, y1: yy1, lab}; };
 const bx = ord.map(box).sort((a, b) => a.x0 - b.x0), fuss = s => { let x0 = 1e9, x1 = 0; for (let y = B.sohle - 70; y <= B.sohle; y++) for (const q of F.segs(y)) if (s < 0 ? (q[0] + q[1]) / 2 < B.cx : (q[0] + q[1]) / 2 >= B.cx) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[1]); } return [x0, x1]; };
 const o = new Float32Array(W * H * 4), t = new Float32Array(4);
 bx.forEach((b, n) => { const [f0, f1] = fuss(n ? 1 : -1); let sw = 0; for (let y = Math.round(b.y1 - (b.y1 - b.y0) * .35); y <= b.y1; y++) { let a = -1, e = -1; for (let x = b.x0; x <= b.x1; x++) if (L[y * G.W + x] === b.lab) { if (a < 0) a = x; e = x; } sw = Math.max(sw, e - a + 1); }
  const s = (f1 - f0 + 10) / Math.max(1, sw), cxS = (b.x0 + b.x1) / 2, cxT = (f0 + f1) / 2, yb = B.sohle + 3;
  for (let r = Math.floor(yb - (b.y1 - b.y0 + 4) * s); r <= Math.min(H - 1, yb + 4); r++) for (let x = Math.floor(cxT - (b.x1 - b.x0) * s / 2 - 4); x <= cxT + (b.x1 - b.x0) * s / 2 + 4; x++) {
   if (x < 0 || x >= W || r < 0) continue; const xs = cxS + (x - cxT) / s, ys = b.y1 + (r - yb) / s; if (xs < b.x0 - 2 || xs > b.x1 + 2) continue; objSamp(G, xs, ys, t, 0); if (!(t[3] > 0)) continue;
   const i = (r * W + x) * 4; o[i] = t[0]; o[i + 1] = t[1]; o[i + 2] = t[2]; o[i + 3] = t[3]; } });
 return {o, voll: Float32Array.from(o), info: {}};
}
/* Objekt-Bild (data-URL) → fertige Ebene auf der Figur g. Gibt {ebene, gen, info} zurück; gen = Teil vollständig (für den KI-Bild-Pinsel). */
async function objAnlegen(src, g, k, sub) {
 await figur(g); const img = await loadImg(src), G = objFrei(img), a = objArt(k, sub);
 const r = a === 'rumpf' ? objRumpf(G, g, k) : a === 'schuhe' ? objSchuhe(G, g) : objUnten(G, g, a);
 const toCv = F32 => { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d'), im = x.createImageData(FIG.W, FIG.H); for (let i = 0; i < F32.length; i++) im.data[i] = F32[i]; x.putImageData(im, 0, 0); return c; };
 return {ebene: toCv(r.o), gen: toCv(r.voll), info: r.info};   /* zwei Leinwände: das KI-Bild bleibt, auch wenn am Teil radiert wird */
}
const objIstBild = img => !!img && (img.naturalWidth || img.width) === OBJ_GR.W && (img.naturalHeight || img.height) === OBJ_GR.H;   /* ein Objekt-Bild (nicht die ganze Figur) */
/* Objekt-Bild übernehmen: anlegen, als offenes Teil setzen, Objekt-Bild in den KI-Bildern des Entwurfs merken (zum Wiederladen und Übertragen) */
async function objUebernehmen(src, meta = {}) {
 const p = ST.cur, a = await objAnlegen(src, ST.g, ST.k, ST.sub), oid = meta.oid || await STORE.saveImg(src);
 ST.vor = {ebene: a.ebene, genImg: a.gen, checks: [], seed: meta.seed || 0, prompt: meta.prompt || '', kiId: null, kiSym: 1, objId: oid, objFit: 1, objInfo: a.info};
 ST.show = a.ebene; ST.zone = false; ST.showV = null; ST.roh = null;
 zoneMitwachsen(); ST.vor.checks = pruefe(ST.fig[ST.g], a.ebene, zoneFor(ST.g, ST.k, ST.sub), ST.k);
 if (p) { p.kis = [{id: oid, ts: Date.now()}, ...(p.kis || []).filter(k => k.id !== oid)].slice(0, 30); saveCur(true); }
 if (typeof paintKats === 'function') paintKats(); sicherungBald(); return a;
}
