/* Noctibat Fashion-Studio: Haare mit KI (seit 27.12.2026 der einzige Teil des Studios, der noch mit KI arbeitet).
   Ablauf unverändert aus dem alten Studio übernommen: Die KI malt nur die vordere Partie der Frisur (Gesicht leer), ein zweiter Durchgang malt dieselbe Frisur von
   hinten. Das Studio stellt beides frei, sucht Größe und Lage am Kopf und legt Vorder- und Hinterhaare als zwei Ebenen um den Avatar. Danach zeichnet Claude die
   Frisur im Stil der Shop-Haare nach (werkzeug/studio/studio.mjs).
   online: Auftrag studio/data/j/<id>, die Cloud Function studioJob malt (Cloudflare) bzw. der Mac-Helfer; lokal: Test-Worker von avatar-studio (8787) bzw. Mac-Helfer (8790). */
/* Arbeitsfläche seit 02.12.2026 (Inaya: unter den Füßen war zu wenig Platz, Schuhsohlen wurden abgeschnitten) 1664 hoch.
   Die Grundfigur bleibt 768 × 1600 und liegt oben (FIG.FH); ältere Bilder mit 1600 Höhe werden beim Laden unten mit leerem Platz ergänzt (loadImg). */
const FIG = {W: 768, H: 1664, FH: 1600};
/* Körpermaße je Figur (y-Werte, x-Mitte, halbe Rumpfbreite, Gesicht als Ellipse) */
const BODY = {   /* v5 (05.12.2026, Inayas neue Figuren, Frau mit Bandeau): Kopf oben und Sohle wie v3, Augen, Schritt, Knie, Schultern neu gemessen; v3 in figuren/v3/, v2 in figuren/v2/ */
 frau: {altesTop: true, cx: 381, kopfOben: 110, augen: 276, brauen: 241, kinn: 372, halsAnsatz: 426, schulter: 445, achsel: 582, brust: 520, taille: 670,
  huefte: 720, schritt: 872, ellbogen: 700, handgelenk: 840, finger: 962, knie: 1083, knoechel: 1400, sohle: 1591, rumpf: 90,
  gesicht: {cx: 375, cy: 290, rx: 98, ry: 90}},
 mann: {cx: 381, kopfOben: 91, augen: 251, brauen: 217, kinn: 352, halsAnsatz: 402, schulter: 426, achsel: 560, brust: 500, taille: 642,
  huefte: 710, schritt: 851, ellbogen: 690, handgelenk: 830, finger: 961, knie: 1077, knoechel: 1400, sohle: 1591, rumpf: 105,
  gesicht: {cx: 375, cy: 268, rx: 100, ry: 90}},
};
/* Noctibat Fashion-Studio: KI-Aufträge.
   online: Auftrag in Firestore studio/data/j/<id>, die Cloud Function studioJob malt (Cloudflare oder Mac), Studio wartet live darauf.
   lokal (localhost): direkt über den Test-Worker von avatar-studio (http://localhost:8787/api/gen, Cloudflare Workers AI). */
const KI = {provider: 'cloudflare', model: 'klein'};
/* EIN Zeichenstil für alles, was die KI malt (Inaya 05.12.2026: „alle Sachen im selben Artstil, damit alles am Ende einheitlich ist“; so sah das Kleid aus, das ihr gefiel) */
const STIL = 'Semi-realistic manga illustration with soft shading and a clean dark outline.';
const STIL_MAC = 'semi realistic manga illustration, soft shading, clean dark outline';
const WORKER = 'http://localhost:8787', MACHELFER = 'http://127.0.0.1:8790';
const jobBy = () => fbUser ? {by: fbUser.uid} : {};
/* Ein ganzes Bild ohne Maske malen lassen (Möbel, Avatar- und Begleiter-Designs), Größe {W, H} */
async function bildRun(p, refUrls, onStatus, prompt, RAUM) {
 const mac = KI.provider === 'mac', seed = Math.floor(Math.random() * 2e9);
 if (LOCAL) {
  if (mac) { onStatus('Mac malt … (1–3 Minuten)'); const r = await fetch(MACHELFER + '/gen', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({prompt, images: refUrls, seed, w: RAUM.W, h: RAUM.H})}).catch(() => null);
   if (!r) throw new Error('Mac-Helfer läuft nicht.'); const j = await r.json().catch(() => ({})); if (!j.image) throw new Error(j.msg || 'Keine Antwort vom Mac-Helfer'); return {img: j.image, seed, prompt}; }
  let j = {}, s2 = seed;
  for (let v = 0; v < 4; v++) { onStatus(v ? `KI zeichnet … (Versuch ${v + 1})` : 'KI zeichnet …');
   const r = await fetch(WORKER + '/api/gen', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({prompt, model: KI.model, w: RAUM.W, h: RAUM.H, seed: s2, refs: refUrls})});
   j = await r.json().catch(() => ({})); if (j.image || !/3030|flagged/i.test(j.detail || '')) break; s2 = Math.floor(Math.random() * 2e9); }
  if (!j.image) throw new Error(j.msg || 'Keine Antwort vom Test-Worker'); return {img: 'data:image/png;base64,' + j.image, seed: s2, prompt};
 }
 onStatus('Auftrag wartet …');
 const ids = []; for (const d of refUrls) ids.push(await STORE.saveImg(d));
 const jid = uid('j'), ref = fbDb.doc('studio/data/j/' + jid);
 await ref.set({...jobBy(), p: p.id, provider: KI.provider, model: KI.model, prompt, inputs: ids, w: RAUM.W, h: RAUM.H, seed, status: 'wartet', ts: Date.now(), raum: 1});
 const res = await new Promise((resolve, reject) => { const stop = ref.onSnapshot(s => { const d = s.data() || {}; if (d.status === 'laeuft') onStatus('KI zeichnet …'); if (d.status === 'fertig') { stop(); resolve(d); } if (d.status === 'fehler') { stop(); reject(new Error(d.err || 'Fehler')); } }, reject);
  setTimeout(() => { stop(); reject(new Error('Keine Antwort in der Zeit. Der Auftrag bleibt gespeichert.')); }, mac ? 1200000 : 360000); });
 const img = await STORE.loadImg(res.result); ids.forEach(id => STORE.deleteImg(id).catch(() => {})); return {img, seed, prompt};
}

/* ---------- Hilfen: Abstand, zusammenhängende Flächen, vom Rand erreichbar ---------- */
/* Abstand zum nächsten Pixel der Menge S (S[i] = 1), mit Index (Felzenszwalb & Huttenlocher) */
function autoEdt(S, W, H, idxOut) {
 const INF = 1e20, N = W * H, f = new Float64Array(Math.max(W, H)), d = new Float64Array(Math.max(W, H)), v = new Int32Array(Math.max(W, H)), z = new Float64Array(Math.max(W, H) + 1), ix = new Int32Array(Math.max(W, H));
 const D = new Float64Array(N), I = idxOut ? new Int32Array(N) : null, tmpI = idxOut ? new Int32Array(N) : null;
 const pass = (n, get, set, getI, setI) => {
  for (let q = 0; q < n; q++) f[q] = get(q);
  let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
  for (let q = 1; q < n; q++) { let s; while (true) { const r = v[k]; s = ((f[q] + q * q) - (f[r] + r * r)) / (2 * q - 2 * r); if (s <= z[k]) { k--; if (k < 0) { k = 0; break; } } else break; } k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
  k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; d[q] = (q - r) * (q - r) + f[r]; ix[q] = r; }
  for (let q = 0; q < n; q++) { set(q, d[q]); if (setI) setI(q, getI(ix[q])); }
 };
 for (let i = 0; i < N; i++) D[i] = S[i] ? 0 : INF;
 if (I) for (let i = 0; i < N; i++) tmpI[i] = i;
 for (let x = 0; x < W; x++) pass(H, q => D[q * W + x], (q, val) => { D[q * W + x] = val; }, I ? r => tmpI[r * W + x] : null, I ? (q, val) => { I[q * W + x] = val; } : null);
 if (I) tmpI.set(I);
 for (let y = 0; y < H; y++) { const o = y * W; pass(W, q => D[o + q], (q, val) => { D[o + q] = val; }, I ? r => tmpI[o + r] : null, I ? (q, val) => { I[o + q] = val; } : null); }
 const R = new Float32Array(N); for (let i = 0; i < N; i++) R[i] = Math.sqrt(D[i]); if (I) idxOut.set(I); return R;
}
function autoLabel(M, W, H) { const L = new Int32Array(W * H), sizes = [0], st = new Int32Array(W * H); let n = 0;
 for (let s = 0; s < M.length; s++) { if (!M[s] || L[s]) continue; n++; let sp = 0, c = 0; st[sp++] = s; L[s] = n;
  while (sp) { const j = st[--sp]; c++; const x = j % W; if (x > 0 && M[j - 1] && !L[j - 1]) { L[j - 1] = n; st[sp++] = j - 1; } if (x < W - 1 && M[j + 1] && !L[j + 1]) { L[j + 1] = n; st[sp++] = j + 1; }
   if (j >= W && M[j - W] && !L[j - W]) { L[j - W] = n; st[sp++] = j - W; } if (j < W * (H - 1) && M[j + W] && !L[j + W]) { L[j + W] = n; st[sp++] = j + W; } }
  sizes.push(c); } return {L, sizes, n}; }
function autoFloodBorder(M, W, H) { /* Menge M, die mit dem Bildrand verbunden ist */ const o = new Uint8Array(W * H), st = new Int32Array(W * H); let sp = 0;
 const push = j => { if (M[j] && !o[j]) { o[j] = 1; st[sp++] = j; } };
 for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); } for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
 while (sp) { const j = st[--sp], x = j % W; if (x > 0) push(j - 1); if (x < W - 1) push(j + 1); if (j >= W) push(j - W); if (j < W * (H - 1)) push(j + W); } return o; }

/* ---------- Freistellen und Setzen ---------- */
/* Objekt-Ablauf (seit 05.12.2026, Inaya: „Das soll Standard sein, es soll nicht mehr der ganze Avatar mit generiert werden, sondern nur noch das Objekt.“)
   Die KI malt nur das Kleidungsstück allein (von vorn, wie von einem unsichtbaren Körper getragen, auf hellgrauem Grund), im festen Stil STIL (ki.js).
   Das Studio stellt es frei (nur Hintergrund weg, Innenseite hinten im Halsausschnitt mit Etikett weg) und setzt es in der richtigen GRÖSSE an die
   richtige STELLE der Figur, ohne es zu verformen (Inaya: „nur von der Größe und Position angepasst, an die Form anpassen übernehme ich“):
   Oberteil/Kleid/Jacke: Rumpfbreite auf die Körperbreite, Oberkante auf die Schulter; Rock/Hose: Bund auf die Taille; Schuhe: jeder Schuh auf seinen Fuß.
   Bitte nicht wieder automatisch verbiegen (Ärmel drehen, an Arme ziehen usw.), das war ihr ausdrücklicher Wunsch. */
const OBJ_GR = {W: 768, H: 1024};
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
/* Ganzes Teil gleichmäßig skalieren und verschieben: Quellpunkt (qx, qy) landet auf (zx, zy) */
function objSetzen(G, s, qx, qy, zx, zy, sy = s) { const W = FIG.W, H = FIG.H, o = new Float32Array(W * H * 4), t = new Float32Array(4);
 const x0 = Math.max(0, Math.floor(zx - qx * s)), x1 = Math.min(W - 1, Math.ceil(zx + (G.W - qx) * s)), y0 = Math.max(0, Math.floor(zy - qy * sy)), y1 = Math.min(H - 1, Math.ceil(zy + (G.H - qy) * sy));
 for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { objSamp(G, qx + (x - zx) / s, qy + (y - zy) / sy, t, 0); if (!(t[3] > 0)) continue; const i = (y * W + x) * 4; o[i] = t[0]; o[i + 1] = t[1]; o[i + 2] = t[2]; o[i + 3] = t[3]; }
 return o; }

/* ---------- Haare ---------- */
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
