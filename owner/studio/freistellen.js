/* Noctibat Fashion-Studio: Hintergrund entfernen (Inaya 01.12.2026: „wie bei ChatGPT: ausschneiden, ohne das Objekt zu verändern“).
   Zwei kostenlose, selbst betriebene Wege, nichts geht an einen fremden Dienst:
   1. BiRefNet lite (MIT) auf Inayas Mac über den Mac-Helfer (avatar-studio/mac-helfer/freistellen.py): beste Kanten, ca. 20 s.
      Braucht bis 3 GB Speicher, darum nicht im Browser. Vom iPad über einen Auftrag in Firestore (art 'frei'), lokal über http://127.0.0.1:8790/frei.
   2. Ist der Mac aus (antwortet nicht in 15 s), rechnet der Browser selbst mit ormbg (Apache-2.0, IS-Net, 44 MB, /vendor/models) über Transformers.js.
   Danach immer gleich: weiche Maske (Alpha Matting des Modells) auf Originalgröße → nur am weichen Rand Farben vom Hintergrund befreit
   (F = (I − (1 − α)·B) / α, heller KI-Lichtschein am Umriss bekommt die Farbe des Objekts daneben, kein heller Saum). Innen bleibt jeder Bildpunkt genau wie im Original. */
import {AutoModel, Tensor, env} from '/vendor/transformers-3.7.6/transformers.min.js';

env.allowRemoteModels = false; env.allowLocalModels = true; env.localModelPath = '/vendor/models/';
env.backends.onnx.wasm.wasmPaths = '/vendor/transformers-3.7.6/'; env.backends.onnx.wasm.numThreads = 1;   /* GitHub Pages: kein SharedArrayBuffer */

const S = 1024, status = {t: '', weg: ''}; let onStatus = null; const melde = t => { status.t = t; if (onStatus) try { onStatus(t); } catch (e) {} };
let MAC_AUS = 0;   /* Zeit, bis zu der der Mac als aus gilt (dann gleich im Browser) */

/* ---------- Weg 1: BiRefNet auf dem Mac ---------- */
async function macMaske(src, W, H) {
 if (Date.now() < MAC_AUS) throw new Error('Mac aus');
 const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(src, 0, 0, W, H);
 const png = c.toDataURL('image/png');
 let url;
 if (LOCAL) { melde('Mac stellt frei (BiRefNet) …');
  const r = await fetch(MACHELFER + '/frei', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({image: png})}).catch(() => null);
  if (!r) { MAC_AUS = Date.now() + 600000; throw new Error('Mac-Helfer läuft nicht'); }
  const j = await r.json().catch(() => ({})); if (!j.maske) throw new Error(j.msg || 'Keine Maske vom Mac'); url = j.maske;
 } else {
  melde('Auftrag an den Mac …'); const id = await STORE.saveImg(png), jid = uid('j'), ref = fbDb.doc('studio/data/j/' + jid);
  await ref.set({...jobBy(), provider: 'mac', art: 'frei', inputs: [id], status: 'wartet', ts: Date.now()});
  const res = await new Promise((ok, no) => { let lief = false;
   const stop = ref.onSnapshot(s => { const d = s.data() || {};
    if (d.status === 'laeuft') { lief = true; melde('Mac stellt frei (BiRefNet) …'); }
    if (d.status === 'fertig') { stop(); ok(d); } if (d.status === 'fehler') { stop(); no(new Error(d.err || 'Fehler auf dem Mac')); } }, no);
   setTimeout(() => { if (!lief) { stop(); MAC_AUS = Date.now() + 600000; ref.delete().catch(() => {}); no(new Error('Mac antwortet nicht')); } }, 15000);
   setTimeout(() => { stop(); no(new Error('Mac braucht zu lange')); }, 120000); });
  url = await STORE.loadImg(res.result); STORE.deleteImg(id).catch(() => {}); STORE.deleteImg(res.result).catch(() => {}); ref.delete().catch(() => {});
 }
 const im = new Image(); im.src = url; await im.decode();
 const m = document.createElement('canvas'); m.width = W; m.height = H; const x = m.getContext('2d', {willReadFrequently: true}); x.drawImage(im, 0, 0, W, H);
 const d = x.getImageData(0, 0, W, H).data, a = new Float32Array(W * H); for (let i = 0; i < a.length; i++) a[i] = d[i * 4] / 255;
 status.weg = 'BiRefNet (Mac)'; return a;
}
/* ---------- Weg 2: ormbg im Browser ---------- */
const ID = 'onnx-community/ormbg-ONNX'; let laden = null;
async function modell() { return laden || (laden = AutoModel.from_pretrained(ID, {dtype: 'q8', device: 'wasm'}).catch(e => { laden = null; throw e; })); }
async function browserMaske(src, W, H) {
 melde('Browser stellt frei (ormbg) … beim ersten Mal wird das Modell geladen'); const model = await modell();
 const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', {willReadFrequently: true});
 x.fillStyle = '#ffffff'; x.fillRect(0, 0, S, S); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, S, S);
 const d = x.getImageData(0, 0, S, S).data, N = S * S, inp = new Float32Array(3 * N);
 for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) inp[k * N + i] = d[i * 4 + k] / 255;
 melde('Browser stellt frei (ormbg) …');
 const out = await model({pixel_values: new Tensor('float32', inp, [1, 3, S, S])}), a = hoch((out.alphas || Object.values(out)[0]).data, S, S, W, H);
 status.weg = 'ormbg (Browser)'; return a;
}
/* bilinear von sw × sh auf W × H */
function hoch(r, sw, sh, W, H) { const a = new Float32Array(W * H);
 for (let y = 0; y < H; y++) { const fy = Math.min(sh - 1, Math.max(0, (y + .5) * sh / H - .5)), y0 = fy | 0, y1 = Math.min(sh - 1, y0 + 1), ty = fy - y0;
  for (let xx = 0; xx < W; xx++) { const fx = Math.min(sw - 1, Math.max(0, (xx + .5) * sw / W - .5)), x0 = fx | 0, x1 = Math.min(sw - 1, x0 + 1), tx = fx - x0;
   a[y * W + xx] = Math.min(1, Math.max(0, (r[y0 * sw + x0] * (1 - tx) + r[y0 * sw + x1] * tx) * (1 - ty) + (r[y1 * sw + x0] * (1 - tx) + r[y1 * sw + x1] * tx) * ty)); } }
 return a; }
/* Kastenfilter (Mittelwert, Radius r) über Spalten und Zeilen, O(N) */
function box(A, W, H, r, out) {
 const T = new Float32Array(W * H); out = out || new Float32Array(W * H);
 for (let y = 0; y < H; y++) { const o = y * W; let s = 0; for (let x = 0; x <= Math.min(W - 1, r); x++) s += A[o + x];
  for (let x = 0; x < W; x++) { T[o + x] = s; if (x + r + 1 < W) s += A[o + x + r + 1]; if (x - r >= 0) s -= A[o + x - r]; } }
 for (let x = 0; x < W; x++) { let s = 0; for (let y = 0; y <= Math.min(H - 1, r); y++) s += T[y * W + x];
  for (let y = 0; y < H; y++) { out[y * W + x] = s; if (y + r + 1 < H) s += T[(y + r + 1) * W + x]; if (y - r >= 0) s -= T[(y - r) * W + x]; } }
 return out;
}
/* Mittelwert mit richtiger Zählung am Bildrand */
function mean(A, W, H, r, ONE) { const s = box(A, W, H, r), n = ONE || box(new Float32Array(W * H).fill(1), W, H, r); for (let i = 0; i < s.length; i++) s[i] /= n[i]; return s; }

/* Maske in Originalgröße, an den echten Kanten ausgerichtet. src: Canvas/Bild, W/H: Zielgröße. Rückgabe Float32Array (0 … 1). */
async function matte(src, W, H, opt = {}) {
 W = W || src.width; H = H || src.height; let a;
 if (opt.basis) a = hoch(opt.basis.a, opt.basis.w, opt.basis.h, W, H);   /* schon berechnete Maske (z. B. für den Export in Originalgröße) */
 else if (opt.weg !== 'browser') try { a = await macMaske(src, W, H); } catch (e) { console.info('Freistellen: Mac', e.message); if (opt.weg === 'mac') throw e; }
 if (!a) a = await browserMaske(src, W, H);
 const roh = a;
 /* Guided Filter (Helligkeit als Führung) nur auf Wunsch (opt.gf): bei Zeichnungen mit dunklen Umrisslinien macht er die Kante streifig
    (Hintergrund hell, Linie dunkel, Stoff mittel passt nicht zu seinem Modell). Ohne ihn gilt die weiche Maske des Modells, nur ganz Schwaches/fast Volles wird gerundet. */
 const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(src, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data;
 const N = W * H, o = new Float32Array(N);
 if (opt.gf) { melde('Kanten werden verfeinert …');
  const I = new Float32Array(N); for (let i = 0; i < N; i++) I[i] = (.299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]) / 255;
  const r = Math.max(2, Math.round(Math.max(W, H) / 400)), eps = 2e-3, ONE = box(new Float32Array(N).fill(1), W, H, r);
  const mI = mean(I, W, H, r, ONE), mP = mean(a, W, H, r, ONE), t1 = new Float32Array(N), t2 = new Float32Array(N);
  for (let i = 0; i < N; i++) { t1[i] = I[i] * a[i]; t2[i] = I[i] * I[i]; }
  const cIP = mean(t1, W, H, r, ONE), cII = mean(t2, W, H, r, ONE);
  for (let i = 0; i < N; i++) { const va = cII[i] - mI[i] * mI[i], A = (cIP[i] - mI[i] * mP[i]) / (va + eps); t1[i] = A; t2[i] = mP[i] - A * mI[i]; }
  const mA = mean(t1, W, H, r, ONE), mB = mean(t2, W, H, r, ONE), band = new Float32Array(N); for (let i = 0; i < N; i++) band[i] = a[i] > .02 && a[i] < .98 ? 1 : 0; const bm = box(band, W, H, r * 2);
  for (let i = 0; i < N; i++) o[i] = bm[i] > 0 ? Math.min(1, Math.max(0, mA[i] * I[i] + mB[i])) : a[i]; }   /* nur im Übergangsband */
 else o.set(a);
 for (let i = 0; i < N; i++) { const v = Math.min(o[i], d[i * 4 + 3] / 255); o[i] = v < .03 ? 0 : v > .97 ? 1 : v; }   /* durchsichtige Stellen im Original bleiben durchsichtig */
 melde(''); o.roh = roh; return o;
}
/* Freistellen: Original mit Maske, am weichen Rand Farben vom Hintergrund befreit (F = (I − (1 − α)·B) / α), innen unverändert.
   src: Canvas/Bild, A: Maske (aus matte) oder null. Gibt Canvas (W × H, RGBA) zurück. */
async function freistellen(src, A, W, H) {
 W = W || src.width; H = H || src.height; A = A || await matte(src, W, H);
 const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(src, 0, 0, W, H);
 const D = x.getImageData(0, 0, W, H), d = D.data, N = W * H; dekon(d, A, W, H);
 for (let i = 0; i < N; i++) d[i * 4 + 3] = Math.round(Math.min(d[i * 4 + 3], A[i] * 255));
 x.putImageData(D, 0, 0); return c;
}
/* Farben am Rand vom Hintergrund befreien (d: RGBA, wird geändert; Alpha bleibt) */
function dekon(d, A, W, H) {
 const N = W * H, R = Math.max(8, Math.round(Math.max(W, H) / 60)), wb = new Float32Array(N), wf = new Float32Array(N), ch = [0, 1, 2].map(() => [new Float32Array(N), new Float32Array(N)]);
 for (let i = 0; i < N; i++) { const a = A[i], b = a < .05 ? 1 : 0, f = a > .95 ? 1 : 0; wb[i] = b; wf[i] = f; for (let k = 0; k < 3; k++) { ch[k][0][i] = d[i * 4 + k] * b; ch[k][1][i] = d[i * 4 + k] * f; } }
 const Bw = box(wb, W, H, R), Bc = ch.map(q => box(q[0], W, H, R));
 /* Objektfarbe daneben: erst im kleinen Umkreis (3 px, z. B. die dunkle Umrisslinie), sonst weiter weg */
 const r2 = 3, Fw = box(wf, W, H, r2), Fc = ch.map(q => box(q[1], W, H, r2)), FwW = box(wf, W, H, R), FcW = ch.map(q => box(q[1], W, H, R));
 for (let i = 0; i < N; i++) { const a = A[i]; if (a <= 0 || a >= 1) continue;
  const tF = Math.min(1, Math.max(0, (a - .1) / .3));
  const F = [0, 0, 0], FA = [0, 0, 0];
  for (let k = 0; k < 3; k++) { const I = d[i * 4 + k], B = Bw[i] > .5 ? Bc[k][i] / Bw[i] : I, Fa = Fw[i] > .5 ? Fc[k][i] / Fw[i] : FwW[i] > .5 ? FcW[k][i] / FwW[i] : I;
   const Fd = Math.min(255, Math.max(0, (I - (1 - a) * B) / Math.max(a, .05))); F[k] = Fd * tF + Fa * (1 - tF); FA[k] = Fa; }
  /* heller Lichtschein der KI außen am Umriss (Rest vom Hintergrund): heller als das Objekt direkt daneben → dessen Farbe */
  const L = .299 * F[0] + .587 * F[1] + .114 * F[2], La = .299 * FA[0] + .587 * FA[1] + .114 * FA[2];
  if (L > La + 22) { const t = Math.min(1, (L - La - 22) / 40); for (let k = 0; k < 3; k++) F[k] = F[k] * (1 - t) + FA[k] * t; }
  for (let k = 0; k < 3; k++) d[i * 4 + k] = Math.round(F[k]); }
}
window.FREI = {matte, freistellen, dekon, status, set onStatus(f) { onStatus = f; }, macAus: () => Date.now() < MAC_AUS};
