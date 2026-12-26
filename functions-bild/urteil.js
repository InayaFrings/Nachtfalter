/* Noctibat: Was ist auf einem Bild zu sehen? (27.12.2026)
   Zwei freie Programme laufen auf dem eigenen Server, die Bilder gehen an niemanden: AdamCodd/vit-base-nsfw-detector (Apache-2.0) für Nacktheit und
   CLIP ViT-B/16 (MIT, OpenAI) für alles andere. CLIP vergleicht das Bild mit den Beschreibungen in texte.json (vorab gerechnet).
   Neue Beschreibung: in werkzeug/bild/text.mjs ergänzen und texte.json neu rechnen, danach mit Goth-Bildern messen.
   Ergebnis: {ok: 1 unbedenklich | 2 sensibel (Abdeckung) | 0 gesperrt, g: Grund, st: Stufe}. */
'use strict';
const ort = require('onnxruntime-node'), sharp = require('sharp'), crypto = require('crypto'), fs = require('fs'), path = require('path');
const T = require('./texte.json'), QUELLE = 'https://www.noctibat.com/vendor/models/bild/';
const M = {nackt: '432763a6899ebc418c55f784b98f90565e5fc694c778d2ffcb0294b12f6a7404', clip: '44eece4fe5fe4e0359a88268a327adf758633a1aade3917690b952bef1501f96'};
let P = null;
async function modell(n){ let b; const lokal = process.env.NF_MODELLE && path.join(process.env.NF_MODELLE, n + '.onnx'); if (lokal && fs.existsSync(lokal)) b = fs.readFileSync(lokal); else { const r = await fetch(QUELLE + n + '.onnx'); if (!r.ok) throw new Error('Modell ' + r.status); b = Buffer.from(await r.arrayBuffer()); }
  if (crypto.createHash('sha256').update(b).digest('hex') !== M[n]) throw new Error('Modell ' + n + ' passt nicht'); return ort.InferenceSession.create(b, {intraOpNumThreads: 1}); }
const laden = () => P || (P = Promise.all([modell('nackt'), modell('clip')]).catch(e => { P = null; throw e; }));
async function px(b, s, m, d, fit){ const a = await sharp(b, {limitInputPixels: 6e7, failOn: 'none'}).rotate().flatten({background: '#777'}).resize(s, s, {fit, kernel: 'cubic'}).toColourspace('srgb').removeAlpha().raw().toBuffer(), f = new Float32Array(3 * s * s);
  for (let i = 0; i < s * s; i++) for (let c = 0; c < 3; c++) f[c * s * s + i] = (a[i * 3 + c] / 255 - m[c]) / d[c]; return new ort.Tensor('float32', f, [1, 3, s, s]); }
async function werte(b){ const [nv, cv] = await laden(), l = (await nv.run({pixel_values: await px(b, 384, [.5, .5, .5], [.5, .5, .5], 'fill')})).logits.data, n = 1 / (1 + Math.exp(l[0] - l[1]));
  const r = (await cv.run({pixel_values: await px(b, 224, [.48145466, .4578275, .40821073], [.26862954, .26130258, .27577711], 'cover')})).image_embeds.data, len = Math.hypot(...r), g = {}; let S = 0;
  for (const [k, t] of Object.entries(T)) for (const x of t) { let s = 0; for (let i = 0; i < r.length; i++) s += r[i] / len * x.v[i]; const e = Math.exp(100 * s - 20); g[k] = (g[k] || 0) + e; S += e; }
  for (const k in g) g[k] /= S; return {n, ...g}; }
/* Grenzen gemessen am 27.12.2026 (Testbericht). Gesperrt wird nur bei sehr sicherem Ergebnis, sonst kommt eine Abdeckung davor. */
function einordnen(w){
  if (w.hass > .92) return {ok: 0, g: 'hass', st: 4};
  if ((w.n > .9 && w.sex > .3 && w.kunst < .4) || (w.n > .97 && w.sex + w.kunst > .15 && w.kunst < .4)) return {ok: 0, g: 'sex', st: 3};
  const G = [['blut', w.blut > .4 || w.blut + w.selbst > .55], ['selbst', w.selbst > .4], ['waffe', w.waffe > .75], ['gewalt', w.kampf > .7], ['drogen', w.drogen > .8], ['hass', w.hass > .7], ['sex', w.n > .75 || w.kunst > .55 && w.n > .3 || w.sex > .6 && w.n > .3]].find(x => x[1]);
  return G ? {ok: 2, g: G[0], st: 2} : {ok: 1}; }
async function urteil(b){ return einordnen(await werte(b)); }
module.exports = {urteil, werte, einordnen, laden};
