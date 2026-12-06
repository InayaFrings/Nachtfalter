/* Haare als Objekt (seit 05.12.2026, Inaya: „bei den Haaren mach es so, dass es nicht direkt am Avatar generiert wird, sondern wie bei den Objekten nur die
   Haare generiert werden und du dann den Avatar anhand des Avatars zuschneidest. Da, wo der Avatar liegt, soll automatisch Hinterhaar sein, vorne musst du
   nur noch gucken, welche Haare vorne liegen sollen.“)
   Ablauf: Die KI malt nur die Frisur, wie von einem unsichtbaren Kopf getragen (Gesicht leer). Das Studio stellt sie frei (objFrei), sucht Größe und Lage,
   bei der die Haare den Schädel samt Ohren bedecken und das Gesicht frei lassen (haarObjSuchen), entfernt einen mitgemalten Gesichtsumriss und teilt:
   über der Halslinie (Schädel, Pony, Strähnen am Gesicht) vorne, darunter (über Hals, Schultern, Körper und daneben) Hinterhaar (haarTeilen).
   Sandwich (Inaya 05.12.2026: „bei Haaren müssen auch die Hinterhaare generiert werden, z. B. im Nacken bei Kurzhaarfrisuren … Sandwich-Methode: hinten die
   hinteren Haare, dann der Avatar, vorne die Vordergrundhaare“): ein zweiter KI-Durchgang zeichnet DIESELBE Frisur von hinten (Rückansicht, Vorderbild als
   Vorlage). Die Rückansicht wird auf das Vorderbild ausgerichtet (haarObjRueck) und liegt als unterste Ebene hinter dem Avatar: Nacken, Innenseite, alles
   hinter Kopf und Hals. Über der Halslinie nur innerhalb des Umrisses der Frisur, damit nichts über den Kopf hinaus absteht. */
const HAAR_OBJ = true;

/* Vorderbild = nur die vordere Partie (Inaya 05.12.2026: „Frontfrisuren sollen nur die Ponypartie und die Vorderkopfpartie sein, die Hintergrundpartie soll gar
   nicht mitgeneriert werden“): Oberkopf, Pony, Strähnen am Gesicht und Zöpfe/Pferdeschwänze, die seitlich hängen. Lose Haare hinten macht die Rückansicht. */
/* Deutsche Haar-Wörter für die KI ins Englische (das Modell verstand „kurze Haare“ nicht und malte lange) */
const HAAR_EN = [[/schulterlang\w*/gi, 'shoulder-length'], [/kinnlang\w*/gi, 'chin-length'], [/sehr kurz\w*/gi, 'very short'], [/kurz\w*/gi, 'short'], [/lang\w*/gi, 'long'], [/glatt\w*/gi, 'straight'], [/lockig\w*|locken/gi, 'curly'], [/wellig\w*|wellen/gi, 'wavy'],
 [/zerzaust\w*|strubbelig\w*|verwuschelt\w*/gi, 'messy'], [/zöpfe|zoepfe/gi, 'pigtails'], [/flechtzopf|geflochten\w*/gi, 'braid'], [/pferdeschwanz/gi, 'ponytail'], [/dutt/gi, 'bun'], [/irokese|iro\b/gi, 'mohawk'],
 [/mittelscheitel/gi, 'middle part'], [/seitenscheitel/gi, 'side part'], [/ponys?\b|stirnfransen/gi, 'fringe (bangs)'], [/haare?\b/gi, 'hair'], [/jungen?|männer\w*|mann\b/gi, 'boy'], [/mädchen|frauen?\b/gi, 'girl'], [/für|fuer/gi, 'for'], [/mit\b/gi, 'with'], [/und\b/gi, 'and']];
function haarEn(t) { if (!/[äöüß]|haar|kurz|lang|glatt|lock|zopf|zöpf|dutt|pony|scheitel/i.test(t)) return t; let e = t; for (const [r, w] of HAAR_EN) e = e.replace(r, w); return e.replace(/\s+/g, ' ').trim(); }
function haarObjPrompt(p, mac) {
 const t = haarEn((p.prompt || '').trim()), ref = (p.refs || []).length;
 const was = ref ? `the hairstyle shown in the reference image (copy its cut, fringe, volume, color and details as closely as possible, redrawn in this style)${t ? '. Notes: ' + t : ''}` : t;
 /* Pony nur, wenn er gewünscht ist (Inaya 06.12.2026: „ich will nicht immer ein Pony haben“): sonst freie Stirn mit sichtbarem Haaransatz */
 const pony = /pony|ponys|fransen|fringe|bangs|stirnhaar/i.test(t), pf = pony ? 'the fringe (bangs), ' : ref ? 'a fringe only if the reference has one, ' : '';
 const kp = pony ? '' : ref ? ' If the reference has no fringe, draw no fringe: the forehead stays free and the hairline is visible.' : ' The forehead is open: the hair is parted and swept back and to the sides.';
 if (mac) return `${t}, front part of a wig only, top of the head${pony ? ', fringe' : ', middle part, hair swept back, open forehead'}, face-framing strands, empty face area, no long hair at the back, no face, no person, isolated, plain light grey background, ${STIL_MAC}`;
 const kurz = /\bshort\b/i.test(t) && !/shoulder|chin|bob/i.test(t) ? ' The hair is short like a boy cut: it ends above the ears, nothing hangs down beside the face.' : '';
 return `Product illustration of the FRONT PART of a wig for a dress-up avatar game, hairstyle: ${was}${pony || ref ? '' : ' (styled away from the face: middle or side part, all hair swept back and to the sides, open forehead)'}.${kurz} Draw only the hair that lies in front of and on top of the head: the top of the head, ${pf}${kurz ? 'the short hair at the temples above the ears,' : 'the strands framing the face (only as long as this hairstyle is),'} and pigtails, braids or ponytails if the hairstyle has them. Do NOT draw any loose hair that hangs down behind the head, neck, shoulders or back (that part is drawn separately). Seen straight from the front, as if worn by an invisible head: the face area is completely empty and shows the plain background, no face, no face outline, no chin line, no head, no skin, no neck, no ears, no body, no person, no mannequin.${kp} Centered, fully visible with space around it, isolated on a plain flat light grey background, no shadow, no text. Hair color: very dark charcoal black with soft grey shine (the real color is chosen later). ${STIL}`;
}
/* Rückansicht = nur die hinteren Haare derselben Frisur (Vorderbild als Vorlage für Farbe und Stil, Länge aus der Beschreibung) */
function haarObjRueckPrompt(p, mac) {
 const t = haarEn((p.prompt || '').trim());
 if (mac) return `${t}, back view of the same wig as reference, only the back hair, same color, symmetric, no head, no person, isolated, plain light grey background, ${STIL_MAC}`;
 return `The back part of the hairstyle "${t || 'as in the reference'}", seen from behind (back view), matching the reference image exactly in color, highlights, strand style and outline: the hair covering the back of the head and the loose hair hanging down at the back to the length of this hairstyle. If the hair is tied up (pigtails, buns, ponytails), there is almost no loose hair at the back: show only the back of the head with the hair pulled to the ties, and the nape stays free. Straight back view, centered, the head part at the same size and position as the hair in the reference, no head, no neck, no person, no mannequin, isolated on a plain flat light grey background, no shadow, no text. Hair color: very dark charcoal black with soft grey shine (the real color is chosen later). ${STIL}`;
}
/* Pony erkennen: wie weit reicht das Haar in der Mitte vom Scheitel nach unten, bevor das leere Gesicht beginnt (im Verhältnis zur Breite der Frisur).
   gemessen: offene Stirn .22–.37, Pony .44–.67 */
function haarObjPony(G) { const {d, W, H} = G, a = (x, y) => d[(y * W + x) * 4 + 3] > 128;
 let top = -1, x0 = W, x1 = -1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (a(x, y)) { if (top < 0) top = y; if (x < x0) x0 = x; if (x > x1) x1 = x; } if (top < 0) return 0;
 const br = x1 - x0 + 1, cx = (x0 + x1) >> 1, hw = Math.max(2, Math.round(br * .06)); let sum = 0, n = 0;
 for (let x = cx - hw; x <= cx + hw; x++) { let y = 0; while (y < H && !a(x, y)) y++; const y0 = y; while (y < H && a(x, y)) y++; if (y0 < H) { sum += y - y0; n++; } }
 return n ? sum / n / br : 0; }
async function haarObjRun(p, refs, onStatus) {
 const ohnePony = !/pony|ponys|fransen|fringe|bangs|stirnhaar/i.test(p.prompt || '') && !(refs || []).length; let r, best = null, warum = '';
 for (let v = 0; v < 3; v++) { r = await bildRun(p, refs, t => onStatus(v ? `${t} (Versuch ${v + 1}, ${warum})` : t), haarObjPrompt(p, KI.provider === 'mac'), OBJ_GR);
  let G; try { G = objFrei(await loadImg(r.img), {haar: 1}); } catch (e) { break; }
  if (haarObjHaut(G.d, false, G.W, G.H).anteil > .06) { warum = 'vorher war ein Gesicht dabei'; continue; }   /* gemaltes Gesicht oder Hals: neu zeichnen */
  const pf = ohnePony ? haarObjPony(G) : 0; if (!best || pf < best.pf) best = {r, pf};   /* Pony, obwohl keiner gewünscht ist (Inaya 06.12.2026): nochmal, sonst der mit dem kleinsten */
  if (pf < .42) break; warum = 'vorher war ein Pony dabei'; }
 if (best) r = best.r;
 let back = null; try { const b = await bildRun(p, [r.img, ...refs.slice(0, 2)], t => onStatus('Hinterhaare: ' + t), haarObjRueckPrompt(p, KI.provider === 'mac'), OBJ_GR); back = b.img; } catch (e) { console.warn('Hinterhaare', e); }
 return {...r, back};
}
/* Rückansicht GR auf das Vorderbild GF ausrichten (Größe, Lage, gespiegelt oder nicht), verglichen wird der obere Teil der Frisur (Oberkopf) */
function haarObjRueck(GF, GR) {
 const W = GF.W, H = GF.H, q = 4, w = W / q | 0, h = H / q | 0, klein = G => { const a = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) a[y * w + x] = G.d[((y * q + 1) * W + x * q + 1) * 4 + 3] > 128 ? 1 : 0; return a; };
 const AF = klein(GF), AR = klein(GR), box = A => { let t = -1, b = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (A[y * w + x]) { if (t < 0) t = y; b = y; } return {t, b}; };
 const bF = box(AF), bR = box(AR); if (bF.t < 0 || bR.t < 0) return null;
 const breite = (A, y) => { let l = -1, r = -1; for (let x = 0; x < w; x++) if (A[y * w + x]) { if (l < 0) l = x; r = x; } return l < 0 ? null : [l, r]; };
 const yF = Math.round(bF.t + (bF.b - bF.t) * .18), yR = Math.round(bR.t + (bR.b - bR.t) * .18), wF = breite(AF, yF), wR = breite(AR, yR); if (!wF || !wR) return null;
 const s0 = (wF[1] - wF[0] + 1) / (wR[1] - wR[0] + 1), y1 = Math.round(bF.t + (bF.b - bF.t) * .35);
 const wert = (s, dx, dy, m) => { let i = 0, u = 0; const cxR = (wR[0] + wR[1]) / 2, cxF = (wF[0] + wF[1]) / 2;
  for (let y = bF.t; y <= y1; y++) for (let x = 0; x < w; x++) { let xr = cxR + (x - cxF - dx) / s; if (m) xr = 2 * cxR - xr; const yr = Math.round(bR.t + (y - bF.t - dy) / s), xi = Math.round(xr);
   const r = xi >= 0 && xi < w && yr >= 0 && yr < h ? AR[yr * w + xi] : 0, f = AF[y * w + x]; i += r * f; u += r || f ? 1 : 0; } return u ? i / u : 0; };
 let best = {v: -1}; for (let m = 0; m < 2; m++) for (let s = s0 * .94; s <= s0 * 1.06; s += .01) for (let dx = -5; dx <= 5; dx++) for (let dy = -5; dy <= 5; dy++) { const v = wert(s, dx, dy, m); if (v > best.v) best = {v, s, dx, dy, m}; }
 const cxR = ((wR[0] + wR[1]) / 2 + .5) * q, cxF = ((wF[0] + wF[1]) / 2 + .5) * q, tR = bR.t * q, tF = bF.t * q, o = new Float32Array(W * H * 4), t = new Float32Array(4);
 for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let xr = cxR + (x - cxF - best.dx * q) / best.s; if (best.m) xr = 2 * cxR - xr; objSamp(GR, xr, tR + (y - tF - best.dy * q) / best.s, t, 0); if (!(t[3] > 0)) continue;
  const i = (y * W + x) * 4; o[i] = t[0]; o[i + 1] = t[1]; o[i + 2] = t[2]; o[i + 3] = t[3]; }
 return {d: o, W, H, v: best.v, m: best.m};
}

/* Figur: was die Haare bedecken sollen (Schädel, Stirn oben, Kopfseiten mit Ohren) und was frei bleiben muss (Augen, Nase, Mund), in 1/4 Auflösung */
const HOBJF = {};
function haarObjFig(g) {
 if (HOBJF[g]) return HOBJF[g];
 const W = FIG.W, H = FIG.H, B = BODY[g], E = B.gesicht, fd = ST.figData[g].data, q = 4, K = [], F = [];
 for (let y = 0; y < B.kinn; y += q) for (let x = 0; x < W; x += q) { if (fd[(y * W + x) * 4 + 3] < 128) continue;
  const e = ((x - E.cx) / E.rx) ** 2 + ((y - E.cy) / E.ry) ** 2, c = ((x - E.cx) / (E.rx * .7)) ** 2 + ((y - E.cy - 12) / (E.ry * .72)) ** 2;
  if (c < 1) F.push(x, y); else if (e > 1 && y < B.augen + 30) K.push(x, y); }
 return HOBJF[g] = {K: Int16Array.from(K), F: Int16Array.from(F), B};
}
/* Größe s und Lage: Haar-Oberkante Mitte (qx, qy) kommt auf (zx, zy). Bewertung: Schädel bedeckt (doppelt), Gesicht frei, bei Gleichstand kleiner. */
function haarObjSuchen(G, g) {
 const {d, W, H} = G, Z = haarObjFig(g), B = Z.B;
 let top = -1; for (let y = 0; y < H && top < 0; y++) { let n = 0; for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 128) n++; if (n >= 3) top = y; }
 let bot = top; for (let y = H - 1; y > top; y--) { let n = 0; for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 128) n++; if (n >= 3) { bot = y; break; } }
 let sx = 0, sn = 0; const y2 = top + Math.max(8, (bot - top) * .15); for (let y = top; y < y2; y++) for (let x = 0; x < W; x++) { const a = d[(y * W + x) * 4 + 3]; sx += x * a; sn += a; }
 const qx = sn ? sx / sn : W / 2, qy = top;
 const al = (xx, yy) => { const x = Math.round(xx), y = Math.round(yy); return x < 0 || y < 0 || x >= W || y >= H ? 0 : d[(y * W + x) * 4 + 3] / 255; };
 const wert = (s, zx, zy, st) => { let c = 0, b = 0, nk = 0, nf = 0;
  for (let i = 0; i < Z.K.length; i += 2 * st) { c += al(qx + (Z.K[i] - zx) / s, qy + (Z.K[i + 1] - zy) / s); nk++; }
  for (let i = 0; i < Z.F.length; i += 2 * st) { b += al(qx + (Z.F[i] - zx) / s, qy + (Z.F[i + 1] - zy) / s); nf++; }
  return 2 * c / nk - b / nf - s * .01; };
 let best = {v: -9}; const zx0 = B.gesicht.cx;
 for (let s = .45; s <= 1.9; s += .025) for (let zy = B.kopfOben - 170; zy <= B.kopfOben + 50; zy += 3) { const v = wert(s, zx0, zy, 2); if (v > best.v) best = {v, s, zx: zx0, zy}; }
 const b0 = best; for (let s = b0.s - .03; s <= b0.s + .03; s += .005) for (let zy = b0.zy - 4; zy <= b0.zy + 4; zy++) for (let zx = b0.zx - 8; zx <= b0.zx + 8; zx += 2) { const v = wert(s, zx, zy, 1); if (v > best.v) best = {v, s, zx, zy}; }
 return {...best, qx, qy};
}
/* Mitgemalter Gesichtsumriss (dünne lange Linie über Gesicht, Kinn oder Hals) weg; kurze dünne Haarspitzen bleiben */
function haarObjLinien(o, g) {
 const W = FIG.W, H = FIG.H, N = W * H, B = BODY[g], E = B.gesicht, ob = new Uint8Array(N); for (let i = 0; i < N; i++) ob[i] = o[i * 4 + 3] > 40 ? 0 : 1;
 const din = autoEdt(ob, W, H), dick = new Uint8Array(N); for (let i = 0; i < N; i++) dick[i] = din[i] > 3.6 ? 1 : 0;   /* Umrisslinie bis etwa 7 px breit */
 const dd = autoEdt(dick, W, H), duenn = new Uint8Array(N); for (let i = 0; i < N; i++) duenn[i] = !ob[i] && dd[i] > 4.2 ? 1 : 0;
 const {L, sizes} = autoLabel(duenn, W, H), drin = new Int32Array(sizes.length);
 for (let i = 0; i < N; i++) { const c = L[i]; if (!c) continue; const x = i % W, y = (i / W) | 0; if (y > B.brauen - 5 && y < B.halsAnsatz + 40 && Math.abs(x - E.cx) < E.rx * 1.15 && (ST.figData[g].data[i * 4 + 3] > 100 || ((x - E.cx) / (E.rx * 1.08)) ** 2 + ((y - E.cy) / (E.ry * 1.25)) ** 2 < 1)) drin[c]++; }
 /* Haarspitzen nicht (Inaya 06.12.2026: Lücken im Haar): eine Spitze wird vom dicken Haar weg immer dünner und ist kurz, die Umrisslinie bleibt gleich dick und ist lang */
 const nS = new Float64Array(sizes.length), sN = new Float64Array(sizes.length), nF = new Float64Array(sizes.length), sF = new Float64Array(sizes.length), x0 = new Int32Array(sizes.length).fill(W), x1 = new Int32Array(sizes.length).fill(-1), y0 = new Int32Array(sizes.length).fill(H), y1 = new Int32Array(sizes.length).fill(-1);
 for (let i = 0; i < N; i++) { const c = L[i]; if (!c) continue; const x = i % W, y = (i / W) | 0; if (x < x0[c]) x0[c] = x; if (x > x1[c]) x1[c] = x; if (y < y0[c]) y0[c] = y; if (y > y1[c]) y1[c] = y;
  if (dd[i] < 8) { nS[c]++; sN[c] += din[i]; } else if (dd[i] > 14) { nF[c]++; sF[c] += din[i]; } }
 const spitze = c => { const len = Math.hypot(x1[c] - x0[c], y1[c] - y0[c]); if (len < 40) return true; return nS[c] > 5 && nF[c] > 5 && (sF[c] / nF[c]) < (sN[c] / nS[c]) * .62; };
 const sp = Uint8Array.from(sizes, (_, c) => c && spitze(c) ? 1 : 0); const weg = new Uint8Array(N); let n = 0; for (let i = 0; i < N; i++) { const c = L[i]; if (c && sizes[c] >= 30 && drin[c] > sizes[c] * .6 && !sp[c]) { weg[i] = 1; n++; } }
 if (!n) return 0; const nw = new Uint8Array(N); for (let i = 0; i < N; i++) nw[i] = weg[i] ? 1 : 0; const dw = autoEdt(nw, W, H);
 for (let i = 0; i < N; i++) if (dw[i] <= 2.5 && dd[i] > 4.2) o[i * 4 + 3] = 0;   /* samt weichem Rand, aber nichts am dicken Haar */
 return n;
}
/* Graue Flächen in Hintergrundnähe (angedeuteter Hals mit Schatten, Kragen): nicht freigestellt, weil leicht schattiert. Nur wenn sich das Haar klar
   vom grauen Grund abhebt (dunkel oder farbig), sonst würden helle/weiße Haare mitgehen. */
function haarObjGrau(G, img) {
 const {d, W, H} = G, N = W * H, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(img, 0, 0);
 const R = x.getImageData(0, 0, W, H).data; let br = 0, bg = 0, bb = 0, nb = 0; for (let yy = 0; yy < H; yy += 4) for (const xx of [2, W - 3]) { const i = (yy * W + xx) * 4; br += R[i]; bg += R[i + 1]; bb += R[i + 2]; nb++; } br /= nb; bg /= nb; bb /= nb;
 let hl = 0, hs = 0, n = 0; for (let i = 0; i < N; i++) if (d[i * 4 + 3] > 200) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b); hl += (r + g + b) / 3; hs += mx ? (mx - mn) / mx : 0; n++; }
 if (!n) return 0; hl /= n; hs /= n; if (hl > 150 && hs < .25) return 0;   /* helles, wenig farbiges Haar: nicht anfassen */
 const k = new Uint8Array(N); for (let i = 0; i < N; i++) { if (d[i * 4 + 3] < 40) continue; const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  if (mx - mn < 22 && Math.hypot(r - br, g - bg, b - bb) < 60 && (r + g + b) / 3 > hl + 50) k[i] = 1; }
 /* nur Flächen, die am freien Hintergrund liegen (Hals, Kragen); helle Strähnen mitten im Haar bleiben */
 const tr = new Uint8Array(N); for (let i = 0; i < N; i++) tr[i] = d[i * 4 + 3] < 40 ? 1 : 0; const aus = autoFloodBorder(tr, W, H), dA = autoEdt(aus, W, H);
 const {L, sizes} = autoLabel(k, W, H), am = new Int32Array(sizes.length); for (let i = 0; i < N; i++) if (L[i] && dA[i] <= 3) am[L[i]]++;
 /* Glanzlichter im Haar grenzen fast nur an Haar, Hals/Kragen grenzen viel an den freien Grund (Inaya 06.12.2026: Lücken im Pony) */
 const rT = new Int32Array(sizes.length), rH = new Int32Array(sizes.length); for (let i = 0; i < N; i++) { const c = L[i]; if (!c) continue; const x = i % W;
  for (const j of [i - 1, i + 1, i - W, i + W]) { if (j < 0 || j >= N || (j === i - 1 && x === 0) || (j === i + 1 && x === W - 1) || L[j] === c) continue; if (d[j * 4 + 3] < 40) rT[c]++; else rH[c]++; } }
 let w = 0; for (let i = 0; i < N; i++) { const c = L[i]; if (c && sizes[c] >= 300 && am[c] >= sizes[c] * .05 && rT[c] >= (rT[c] + rH[c]) * .35) { d[i * 4 + 3] = 0; w++; } }
 return w;
}
/* Angedeuteter Gesichtsumriss im Original-Bild (vor dem Verkleinern, dort ist die Linie noch 3–6 px breit): dünne, lange Linie am Rand des leeren
   Gesichts (Fläche ohne Haar, die nicht von oben, links oder rechts erreichbar ist, nach unten darf sie offen sein) */
function haarObjUmriss(G, P, g) {
 const {d, W, H} = G, N = W * H, ob = new Uint8Array(N); for (let i = 0; i < N; i++) ob[i] = d[i * 4 + 3] > 40 ? 1 : 0;
 const aus = new Uint8Array(N), st = new Int32Array(N); let sp = 0; const push = j => { if (!ob[j] && !aus[j]) { aus[j] = 1; st[sp++] = j; } };
 for (let x = 0; x < W; x++) push(x); for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
 while (sp) { const j = st[--sp], x = j % W; if (x > 0) push(j - 1); if (x < W - 1) push(j + 1); if (j >= W) push(j - W); if (j < N - W) push(j + W); }
 const loch = new Uint8Array(N); let nl = 0; for (let i = 0; i < N; i++) if (!ob[i] && !aus[i]) { loch[i] = 1; nl++; } if (nl < 2000) return 0;
 const dL = autoEdt(loch, W, H);
 const nob = new Uint8Array(N); for (let i = 0; i < N; i++) nob[i] = ob[i] ? 0 : 1; const din = autoEdt(nob, W, H);
 const dick = new Uint8Array(N); for (let i = 0; i < N; i++) dick[i] = din[i] > 4.5 ? 1 : 0; const dd = autoEdt(dick, W, H);
 const duenn = new Uint8Array(N); for (let i = 0; i < N; i++) duenn[i] = ob[i] && dd[i] > 5 ? 1 : 0;
 const {L, sizes} = autoLabel(duenn, W, H), am = new Int32Array(sizes.length), fz = new Int32Array(sizes.length); for (let i = 0; i < N; i++) if (L[i] && dL[i] <= 3) am[L[i]]++;
 /* nur im Gesicht der Figur (Wangen, Kinn, Hals); dünne Strähnen neben dem Gesicht und auf den Schultern bleiben (Inaya 06.12.2026: Lücken im Haar) */
 if (P && g) { const B = BODY[g], E = B.gesicht; for (let i = 0; i < N; i++) { const c = L[i]; if (!c) continue; const fx = P.zx + (i % W - P.qx) * P.s, fy = P.zy + (((i / W) | 0) - P.qy) * P.s;
  if (fy > B.brauen - 10 && fy < B.halsAnsatz + 70 && Math.abs(fx - E.cx) < E.rx * 1.12) fz[c]++; } } else fz.fill(1 << 30);
 let n = 0; for (let i = 0; i < N; i++) { const c = L[i]; if (c && sizes[c] >= 40 && am[c] >= sizes[c] * .3 && fz[c] >= sizes[c] * .7) { d[i * 4 + 3] = 0; n++; } }
 return n;
}
/* (seit dem Nachtrag am 05.12.2026 ungenutzt: Vorderpartie wird nicht mehr geteilt) Teilung am Kiefer (Inaya 05.12.2026: „bei den Vordergrundhaaren gibt es auch einen Teil, der eigentlich vom Hintergrund kommt“): vorne bleibt nur, was
   über dem Kiefer der Figur liegt (Gesichtsbreite: Kieferbogen bis zum Kinn, daneben ab Höhe Ohrläppchen). Strähnen unter dem Kiefer und neben dem Hals
   sind Nackenhaare und kommen zu den Hinterhaaren. Harte Kante wie bei haarTeilen. */
function haarKiefer(g, x) { const E = BODY[g].gesicht, dx = (x - E.cx) / E.rx, ohr = E.cy + 22; return Math.abs(dx) < 1 ? Math.max(ohr, E.cy + E.ry * Math.sqrt(1 - dx * dx) - 4) : ohr; }
function haarTeilenKiefer(cv, g) {
 const W = cv.width, H = cv.height, x = cv.getContext('2d'), im = x.getImageData(0, 0, W, H), u = document.createElement('canvas'); u.width = W; u.height = H;
 const ux = u.getContext('2d'), ui = ux.createImageData(W, H), d = im.data, e = ui.data, gy = new Int32Array(W); for (let xx = 0; xx < W; xx++) gy[xx] = Math.round(haarKiefer(g, xx));
 for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { if (y < gy[xx]) continue; const i = (y * W + xx) * 4; if (!d[i + 3]) continue; e[i] = d[i]; e[i + 1] = d[i + 1]; e[i + 2] = d[i + 2]; e[i + 3] = d[i + 3]; d[i + 3] = 0; }
 x.putImageData(im, 0, 0); ux.putImageData(ui, 0, 0); return u;
}
/* Mitgemalte Ohren (Haut neben dem Gesicht) aus der Haar-Ebene: hautfarben und deutlich anders als das Haar → durchsichtig, das Ohr der Figur bleibt */
function haarObjOhren(o, g) {
 const W = FIG.W, H = FIG.H, N = W * H, B = BODY[g], E = B.gesicht; let sr = 0, sg = 0, sb = 0, n = 0;
 for (let i = 0; i < N; i++) if (o[i * 4 + 3] > 200) { sr += o[i * 4]; sg += o[i * 4 + 1]; sb += o[i * 4 + 2]; n++; } if (!n) return 0; sr /= n; sg /= n; sb /= n;
 const kand = new Uint8Array(N);
 for (let y = Math.max(0, B.brauen - 20); y < B.kinn + 15; y++) for (let x = 0; x < W; x++) { const dx = Math.abs(x - E.cx) / E.rx; if (dx < .72 || dx > 1.7) continue; const i = y * W + x; if (o[i * 4 + 3] < 40) continue;
  const r = o[i * 4], gg = o[i * 4 + 1], b = o[i * 4 + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), sat = mx ? (mx - mn) / mx : 0;
  if (!(r >= gg && gg >= b - 6 && r - b > 12 && sat > .08 && sat < .5 && mx > 160)) continue;
  const hue = 60 * (gg - b) / (mx - mn || 1); if (hue > 32) continue;   /* Haut ist röter als Blond/Hellbraun */
  if (Math.hypot(r - sr, gg - sg, b - sb) < 55) continue; kand[i] = 1; }
 const {L, sizes} = autoLabel(kand, W, H); let w = 0;
 const tr = new Uint8Array(N); for (let i = 0; i < N; i++) tr[i] = o[i * 4 + 3] < 40 ? 1 : 0; const dT = autoEdt(tr, W, H), rand = new Int32Array(sizes.length);
 for (let i = 0; i < N; i++) if (L[i] && dT[i] <= 8) rand[L[i]]++;   /* Ohren stehen am Rand ab (nur ihr Umriss liegt dazwischen), Glanzlichter liegen mitten im Haar */
 const ohr = new Uint8Array(N); for (let i = 0; i < N; i++) { const c = L[i]; if (c && sizes[c] >= 25 && rand[c] >= sizes[c] * .1) ohr[i] = 1; }
 const dO = autoEdt(ohr, W, H); for (let i = 0; i < N; i++) if (kand[i] && dO[i] <= 12) ohr[i] = 1;   /* Innenseite des Ohrs (eigenes Stück hinter der Ohrlinie) */
 const dO2 = autoEdt(ohr, W, H);
 for (let i = 0; i < N; i++) if (ohr[i] || (dO2[i] <= 4 && dT[i] <= 4)) { if (o[i * 4 + 3]) { o[i * 4 + 3] = 0; w++; } }   /* samt Ohrumriss */
 return w;
}
function haarObjDunkel(o) { let l = 0, n = 0; for (let i = 0; i < o.length; i += 4) if (o[i + 3] > 200) { l += (o[i] + o[i + 1] + o[i + 2]) / 3; n++; } return n && l / n < 90; }
/* Haut in der Rückansicht (manchmal malt die KI Hals oder Nacken mit): hautfarbene Flächen, die deutlich anders als das Haar sind, fallen weg.
   Gibt außerdem den Hautanteil zurück (für die Prüfung des Vorderbilds: gemaltes Gesicht = neu zeichnen). */
function haarObjHaut(o, weg = true, W = FIG.W, H = FIG.H) {
 const N = W * H; let sr = 0, sg = 0, sb = 0, n = 0;
 for (let i = 0; i < N; i++) if (o[i * 4 + 3] > 200) { sr += o[i * 4]; sg += o[i * 4 + 1]; sb += o[i * 4 + 2]; n++; } if (!n) return {n: 0, anteil: 0}; sr /= n; sg /= n; sb /= n;
 const kand = new Uint8Array(N);
 for (let i = 0; i < N; i++) { if (o[i * 4 + 3] < 40) continue; const r = o[i * 4], g = o[i * 4 + 1], b = o[i * 4 + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0;
  if (!(r >= g && g >= b - 6 && r - b > 12 && sat > .08 && sat < .5 && mx > 160)) continue; if (60 * (g - b) / (mx - mn || 1) > 32) continue; if (Math.hypot(r - sr, g - sg, b - sb) < 55) continue; kand[i] = 1; }
 const {L, sizes} = autoLabel(kand, W, H); let w = 0; const raus = new Uint8Array(N);
 for (let i = 0; i < N; i++) { const c = L[i]; if (c && sizes[c] >= 80) { raus[i] = 1; w++; } }
 if (weg && w) { const dR = autoEdt(raus, W, H); for (let i = 0; i < N; i++) if (dR[i] <= 2) o[i * 4 + 3] = 0;   /* samt Rand */
  /* Umrisslinien des gemalten Halses (dünn, hängen an der entfernten Haut) */
  const nob = new Uint8Array(N); for (let i = 0; i < N; i++) nob[i] = o[i * 4 + 3] < 40 ? 1 : 0; const din = autoEdt(nob, W, H), dick = new Uint8Array(N); for (let i = 0; i < N; i++) dick[i] = din[i] > 3 ? 1 : 0;
  const dd = autoEdt(dick, W, H), du = new Uint8Array(N); for (let i = 0; i < N; i++) du[i] = !nob[i] && dd[i] > 3.5 ? 1 : 0; const {L: L2, sizes: S2} = autoLabel(du, W, H), nah = new Uint8Array(S2.length);
  for (let i = 0; i < N; i++) if (L2[i] && dR[i] <= 6) nah[L2[i]] = 1; for (let i = 0; i < N; i++) if (nah[L2[i]]) o[i * 4 + 3] = 0; }
 return {n: w, anteil: w / n};
}
/* Objekt-Bild (data-URL) → {ebene (vorne), unter (Hinterhaar), gen (ganze Frisur für den KI-Bild-Pinsel), info} auf Figur g; backSrc = Rückansicht */
async function haarObjAnlegen(src, g, backSrc) {
 await figur(g); const img = await loadImg(src), G = objFrei(img, {haar: 1}), G0 = {...G, d: new Uint8ClampedArray(G.d)}, grau = haarObjGrau(G, img), P1 = haarObjSuchen(G, g), um = haarObjUmriss(G, P1, g), P = haarObjSuchen(G, g), o = objSetzen(G, P.s, P.qx, P.qy, P.zx, P.zy);
 /* KI-Bild = die ganze freigestellte Frisur ohne jede Reinigung (Inaya 06.12.2026: was weggeschnitten wurde, muss sich mit dem KI-Bild-Pinsel zurückholen lassen) */
 const o0 = objSetzen(G0, P.s, P.qx, P.qy, P.zx, P.zy);
 const lin = haarObjLinien(o, g) + um, ohr = haarObjOhren(o, g), haut = haarObjHaut(o, false);
 if (haarObjDunkel(o)) haarObjHaut(o);   /* schwarze Haare (Grundlage für die Shop-Farben): auch Hautstreifen am Haaransatz weg */
 const toCv = F32 => { const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d'), im = x.createImageData(FIG.W, FIG.H); for (let i = 0; i < F32.length; i++) im.data[i] = F32[i]; x.putImageData(im, 0, 0); return c; };
 const gen = toCv(o0), ebene = toCv(o), unter = document.createElement('canvas'); unter.width = FIG.W; unter.height = FIG.H; let rueck = null;   /* Vorderpartie bleibt ganz vorne (Inaya 05.12.2026: „Vordergrundhaare sollen nur im Vordergrund sein, nicht gesplittet“) */
 if (backSrc) { const bimg = await loadImg(backSrc), GR0 = objFrei(bimg, {haar: 1}); haarObjGrau(GR0, bimg); const GR = haarObjRueck(G, GR0);
  if (GR && GR.v > .4) { haarObjUmriss(GR, P, g); const r = objSetzen(GR, P.s, P.qx, P.qy, P.zx, P.zy); haarObjOhren(r, g); haarObjHaut(r);
   { const NN = FIG.W * FIG.H, m = new Uint8Array(NN); for (let i = 0; i < NN; i++) m[i] = r[i * 4 + 3] > 60 ? 1 : 0; const {L, sizes} = autoLabel(m, FIG.W, FIG.H); let mx = 0; for (let c = 1; c < sizes.length; c++) mx = Math.max(mx, sizes[c]);
    const nm = new Uint8Array(NN); for (let i = 0; i < NN; i++) nm[i] = L[i] && sizes[L[i]] >= mx * .15 ? 1 : 0; const dK = autoEdt(nm, FIG.W, FIG.H); for (let i = 0; i < NN; i++) if (dK[i] > 1.5) r[i * 4 + 3] = 0; }   /* lose Stücke (z. B. gemalter Kragen) weg */ const W = FIG.W, H = FIG.H, N = W * H, y0 = Math.round(haarKiefer(g, BODY[g].gesicht.cx));
   /* über der Halslinie: nichts über dem Oberkopf der vorderen Partie (je Spalte unter ihrer Oberkante), wo vorne nichts ist erst ab den Augen */
   const top = new Int32Array(W).fill(-1); for (let x = 0; x < W; x++) for (let y = 0; y < y0; y++) if (o[(y * W + x) * 4 + 3] > 100) { top[x] = y; break; }
   const B = BODY[g]; for (let y = 0; y < y0; y++) for (let x = 0; x < W; x++) { const tt = top[x]; if (tt >= 0 ? y < tt + 3 : y < B.augen) r[(y * W + x) * 4 + 3] = 0; }
   rueck = toCv(r); unter.getContext('2d').drawImage(rueck, 0, 0);
   { const gx = gen.getContext('2d'); gx.globalCompositeOperation = 'destination-over'; gx.drawImage(rueck, 0, 0); gx.globalCompositeOperation = 'source-over'; } } }   /* Hinterhaare (gesäubert, die rohe Rückansicht hat Hinterkopf über dem Gesicht und gemalten Hals) unter die Vorderpartie ins KI-Bild */
 return {ebene, unter, gen, haut: haut.anteil, info: `${haut.anteil > .06 ? 'Achtung: die KI hat Haut gemalt, besser nochmal entwerfen. ' : ''}Haare gesetzt (Größe ${Math.round(P.s * 100)} %${rueck ? ', Hinterhaare aus der Rückansicht' : backSrc ? ', Rückansicht passte nicht' : ''}${lin ? ', Gesichtslinie entfernt' : ''}${ohr ? ', Ohr entfernt' : ''})`, P};
}
/* Haar-Objektbild übernehmen: anlegen, als offenes Teil mit Hinterhaar setzen, Objektbild merken (Wiederladen, Übertragen) */
async function haarObjUebernehmen(src, meta = {}) {
 const p = ST.cur, oid = meta.oid || await STORE.saveImg(src), bid = meta.bid || (meta.back ? await STORE.saveImg(meta.back) : (p && p.hob && p.hob[oid]) || null);
 const back = meta.back || (bid ? await STORE.loadImg(bid).catch(() => null) : null), a = await haarObjAnlegen(src, ST.g, back);
 if (p && bid) { p.hob = {...(p.hob || {}), [oid]: bid}; const ks = Object.keys(p.hob); if (ks.length > 30) delete p.hob[ks[0]]; }   /* Vorderbild → Rückansicht (Wiederladen, Übertragen) */
 ST.vor = {ebene: a.ebene, unter: a.unter, genImg: a.gen, checks: [], seed: meta.seed || 0, prompt: meta.prompt || '', kiId: null, kiSym: 1, objId: oid, objFit: 1, objInfo: a.info};
 ST.show = a.ebene; ST.zone = false; ST.showV = null; ST.roh = null; if (typeof LAYV === 'object') LAYV.unter = true;
 zoneMitwachsen(); ST.vor.checks = pruefe(ST.fig[ST.g], a.ebene, zoneFor(ST.g, ST.k, ST.sub), ST.k);
 if (p) { p.kis = [{id: oid, ts: Date.now()}, ...(p.kis || []).filter(k => k.id !== oid)].slice(0, 30); saveCur(true); }
 if (typeof paintKats === 'function') paintKats(); sicherungBald(); return a;
}
