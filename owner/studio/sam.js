/* Noctibat Fashion-Studio: sauberes Ausschneiden mit Segment Anything (SlimSAM, Apache-2.0) über Transformers.js (Apache-2.0).
   Läuft komplett im Browser (WebAssembly), Modell und Bibliothek liegen in /vendor, es geht kein Bild an einen fremden Dienst.
   Das Studio gibt Punkte vor: „gehört dazu“ (auf dem Kleidungsstück) und „gehört nicht dazu“ (Gesicht, Haut, Hose, Hintergrund);
   das Modell liefert die genaue Form des Objekts. Die Bildeinbettung wird je KI-Bild einmal berechnet und gemerkt. */
import {SamModel, AutoProcessor, RawImage, Tensor, env} from '/vendor/transformers-3.7.6/transformers.min.js';

env.allowRemoteModels = false; env.allowLocalModels = true; env.localModelPath = '/vendor/models/';
env.backends.onnx.wasm.wasmPaths = '/vendor/transformers-3.7.6/'; env.backends.onnx.wasm.numThreads = 1;   /* GitHub Pages: kein SharedArrayBuffer */

const ID = 'Xenova/slimsam-77-uniform';
let laden = null, letztes = null;
async function modell() { return laden || (laden = Promise.all([SamModel.from_pretrained(ID, {dtype: 'q8'}), AutoProcessor.from_pretrained(ID)])); }

/* canvas: KI-Bild (768 × 1600). pos/neg: Punkte [[x, y], …] in Bildpunkten. Gibt Uint8Array (1 = Objekt) in Bildgröße zurück. */
async function maske(canvas, pos, neg, ref) {
 const [model, processor] = await modell(), W = canvas.width, H = canvas.height;
 if (!letztes || letztes.c !== canvas) {
  const d = canvas.getContext('2d').getImageData(0, 0, W, H).data, rgb = new Uint8ClampedArray(W * H * 3);
  for (let i = 0, j = 0; i < d.length; i += 4, j += 3) { rgb[j] = d[i]; rgb[j + 1] = d[i + 1]; rgb[j + 2] = d[i + 2]; }
  const bild = new RawImage(rgb, W, H, 3), inputs = await processor(bild), emb = await model.get_image_embeddings(inputs);
  letztes = {c: canvas, inputs, emb};
 }
 const {inputs, emb} = letztes, rs = inputs.reshaped_input_sizes[0], os = inputs.original_sizes[0];
 const sx = rs[1] / os[1], sy = rs[0] / os[0], pts = [...pos.map(p => [p[0] * sx, p[1] * sy]), ...neg.map(p => [p[0] * sx, p[1] * sy])];
 const labels = [...pos.map(() => 1n), ...neg.map(() => 0n)];
 const out = await model({...emb, input_points: new Tensor('float32', pts.flat(), [1, 1, pts.length, 2]), input_labels: new Tensor('int64', labels, [1, 1, labels.length])});
 const masks = await processor.post_process_masks(out.pred_masks, inputs.original_sizes, inputs.reshaped_input_sizes), m = masks[0], n = m.dims[1], data = m.data, N = W * H;
 /* von den drei Vorschlägen den nehmen, der am besten zur groben Erkennung des Studios passt (sonst den mit dem besten Wert des Modells) */
 const scores = out.iou_scores.data; let best = 0, bestV = -1;
 for (let k = 0; k < n; k++) { let v = scores[k];
  if (ref) { let inter = 0, uni = 0; for (let i = 0; i < N; i += 3) { const a = data[k * N + i] ? 1 : 0, b = ref[i]; inter += a & b; uni += a | b; } v = uni ? inter / uni : 0; }
  if (v > bestV) { bestV = v; best = k; } }
 const r = new Uint8Array(N); for (let i = 0; i < N; i++) r[i] = data[best * N + i] ? 1 : 0; return r;
}
window.SAM = {maske, bereit: () => !!laden};
