/* Färbt Kleidungsbilder neben dem Hauptfaden (Safari, iPhone, iPad), siehe av2CvTint in index.html. Bei Änderungen dort FARB_V hochzählen.
   Auftrag {id, u, eng, M, L:[R, G, B, A], eins} → {id, b: PNG, box: [x, y, w, h] in Bildpunkten der Vorlage, W, H} oder {id, err}
   eng = nur das Stück mit Stoff rechnen und zurückgeben. Die letzten Vorlagen bleiben gelesen liegen: dasselbe Teil in der nächsten Farbe braucht nur noch die Tabelle. */
const Q = new Map();
/* Bilder gleich holen, wenn der Auftrag kommt, gerechnet wird der Reihe nach: vorher wartete jede Farbe erst auf das Netz der vorigen */
const HOL = new Map(), hol = u => { let p = HOL.get(u); if (!p) { HOL.set(u, p = fetch(u).then(r => { if (!r.ok) throw new Error('http ' + r.status); return r.blob(); })); p.catch(() => {}).finally(() => setTimeout(() => HOL.delete(u), 1500)); } return p; };
async function vorlage(u, eng){ const k = u + (eng ? '|e' : ''); let v = Q.get(k); if (v) { Q.delete(k); Q.set(k, v); return v; }
  const im = await createImageBitmap(await hol(u)), W = im.width, H = im.height, c = new OffscreenCanvas(W, H), x = c.getContext('2d', {willReadFrequently:true}); x.drawImage(im, 0, 0); im.close();
  let d = x.getImageData(0, 0, W, H), b = [0, 0, W, H];
  if (eng) { const a = new Uint32Array(d.data.buffer); let x0 = W, x1 = -1, y0 = -1, y1 = -1; for (let y = 0; y < H; y++) { const z = y * W; let l = 0; while (l < W && !(a[z + l] >>> 24)) l++; if (l === W) continue; let r = W - 1; while (!(a[z + r] >>> 24)) r--; if (y0 < 0) y0 = y; y1 = y; if (l < x0) x0 = l; if (r > x1) x1 = r; }
    if (x1 >= 0) { x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(W - 1, x1 + 2); y1 = Math.min(H - 1, y1 + 2); b = [x0, y0, x1 - x0 + 1, y1 - y0 + 1]; d = x.getImageData(...b); } }
  v = {W, H, b, d:d.data}; Q.set(k, v); let n = 0; for (const q of Q.values()) n += q.d.length; for (const [z, q] of Q) { if (n < 24e6 || Q.size < 2) break; n -= q.d.length; Q.delete(z); } return v; }
let P = Promise.resolve();
onmessage = e => { const {u, eng} = e.data; if (!Q.has(u + (eng ? '|e' : ''))) hol(u); P = P.then(() => machen(e.data)); };
/* gleich wie logoPx in index.html */
const logoPx = d => { for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; if (!a) continue; const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, n = Math.max(0, .2126 * r + .7152 * g + .0722 * b + a - 1), p = a * Math.max(0, Math.min(1, 5 * (Math.max(r, g, b) - Math.min(r, g, b)) - .4)), q = n * (1 - p), o = p + q; if (!o) { d[i + 3] = 0; continue; } d[i] = (r * p + .08 * q) / o * 255; d[i + 1] = (g * p + .063 * q) / o * 255; d[i + 2] = (b * p + .09 * q) / o * 255; d[i + 3] = o * 255; } };
const zweiPx = (d, T) => { for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const v = d[i + 1], q = Math.max(0, Math.min(6, (d[i + 2] - v) / 14)), s = Math.min(5, q | 0), f = q - s, z = s * 3; for (let n = 0; n < 3; n++) d[i + n] = T[z + n][v] + (T[z + 3 + n][v] - T[z + n][v]) * f; } };
async function machen({id, u, eng, M, L, eins, logo, zwei}){ try { const v = await vorlage(u, eng), d = new Uint8ClampedArray(v.d), [LR, LG, LB, LA] = L, [m0, m1, m2, m3, m4] = M, m5 = m4 * 255;
    if (zwei) zweiPx(d, zwei); else if (logo) logoPx(d); else if (eins) for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; if (!a) continue; const w = m0 * d[i] + m1 * d[i + 1] + m2 * d[i + 2] + m3 * a + m5, q = w < 0 ? 0 : w > 255 ? 255 : Math.round(w); d[i] = LR[q]; d[i + 1] = LG[q]; d[i + 2] = LB[q]; }
    else for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; if (!a) continue; const r = d[i], g = d[i + 1], b = d[i + 2], f = q => M[q] * r + M[q + 1] * g + M[q + 2] * b + M[q + 3] * a + M[q + 4] * 255, cl = w => w < 0 ? 0 : w > 255 ? 255 : Math.round(w); d[i] = LR[cl(f(0))]; d[i + 1] = LG[cl(f(5))]; d[i + 2] = LB[cl(f(10))]; d[i + 3] = LA[cl(f(15))]; }
    const c = new OffscreenCanvas(v.b[2], v.b[3]); c.getContext('2d').putImageData(new ImageData(d, v.b[2], v.b[3]), 0, 0); postMessage({id, b:await c.convertToBlob({type:'image/png'}), box:v.b, W:v.W, H:v.H}); } catch (x) { postMessage({id, err:String(x)}); } }
