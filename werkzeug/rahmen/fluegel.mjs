/* Premium-Auren (v1532): gerechnete Pixel-Animationen in zwei Ebenen, h = hinter dem Avatar, v = davor. node aura.mjs [namen] → au/a-<name>-h.gif/-v.gif, -s.gif (Standbild hinten), Vorschau au/<name>.png */
import fs from 'fs'; import { createRequire } from 'module'; import { gif } from './gif.mjs'; const sharp = createRequire('/Users/swibblemacmini/noctibat/avatar-studio/')('sharp');
const W = 168, H = 236, CX = 84, F0 = 220 / 1700, TAU = Math.PI * 2, fxX = x => 29 + (x + 44) * F0, fxY = y => 10 + (y + 40) * F0;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const zuf = s => { let h = Math.imul(s | 0, 374761393) + 1274126177 | 0; h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], bay = (x, y) => (B4[(y & 3) * 4 + (x & 3)] + .5) / 16;
class Bild { constructor(){ this.b = Buffer.alloc(W * H * 4); }
  p(x, y, c){ x = Math.round(x); y = Math.round(y); if (!c || x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; this.b[i] = c[0]; this.b[i + 1] = c[1]; this.b[i + 2] = c[2]; this.b[i + 3] = 255; }
  an(x, y){ return x >= 0 && y >= 0 && x < W && y < H && this.b[(y * W + x) * 4 + 3] > 0; }
  kreis(x, y, r, c){ for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if ((i - x) ** 2 + (j - y) ** 2 <= r * r + .3) this.p(i, j, c); }
  linie(a, b, c, r = 0){ const n = Math.ceil(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]))) || 1; for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n; r ? this.kreis(x, y, r, c) : this.p(x, y, c); } }
  poly(P, c){ const y0 = Math.floor(Math.min(...P.map(p => p[1]))), y1 = Math.ceil(Math.max(...P.map(p => p[1]))); for (let y = y0; y <= y1; y++) { const Q = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length], Y = y + .01; if ((a[1] > Y) !== (b[1] > Y)) Q.push(a[0] + (b[0] - a[0]) * (Y - a[1]) / (b[1] - a[1])); }); Q.sort((a, b) => a - b); for (let i = 0; i + 1 < Q.length; i += 2) for (let x = Math.round(Q[i]); x < Math.round(Q[i + 1]) + 1; x++) this.p(x, y, typeof c === 'function' ? c(x, y) : c); } }
  bild(x, y, Z, F, f = 1){ const h = Z.length, w = Z[0].length; Z.forEach((z, j) => [...z].forEach((k, i) => { if (F[k]) this.p(x - w / 2 + (f < 0 ? w - 1 - i : i), y - h / 2 + j, F[k]); })); }
  rand(c){ const A = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!this.an(x, y) && (this.an(x - 1, y) || this.an(x + 1, y) || this.an(x, y - 1) || this.an(x, y + 1))) A[y * W + x] = 1; for (let i = 0; i < W * H; i++) if (A[i]) this.p(i % W, Math.floor(i / W), c); return this; }
  auf(o){ for (let i = 0; i < W * H; i++) if (o.b[i * 4 + 3]) o.b.copy(this.b, i * 4, i * 4, i * 4 + 4); return this; } }
const feder = (q, x, y, w, l, b, C, R) => { const f = new Bild(), c = Math.cos(w), s = Math.sin(w); for (let k = 0; k <= l; k += .5) { const u = k / l, br = b * Math.min(1, .45 + u * 2.2) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, u - .72) / .28, 2))), bg = u * u * l * .1; for (let j = -br; j <= br; j += .5) f.p(x + c * k - s * (j + bg), y + s * k + c * (j + bg), j < -br * .25 ? C[0] : j < br * .45 ? C[1] : C[2]); } for (let k = l * .2; k < l * .8; k += .7) { const u = k / l, bg = u * u * l * .1; f.p(x + c * k - s * bg, y + s * k + c * bg, C[2]); } f.rand(R); q.auf(f); };
/* Flügel der Engelsflügel-Aura (auraplus.mjs, pl_engel) in Rahmengröße: rk/o/engelw-<0-7>.png, Schulter bei (4, 118) */
const WS = hex('#ffffff'), ZZ = +(process.argv[2] || .72);
for (let t = 0; t < 8; t++) { const T = t / 8 * TAU, f = Math.sin(T), g = Math.sin(T - .9), R = hex('#4a4468'), W1 = ['#e4e1f2', '#cfcbe6', '#a8a3c8'].map(hex), W2 = ['#f6f4fc', '#e6e3f4', '#beb9d8'].map(hex), W3 = ['#ffffff', '#f7f5ff', '#d8d4ea'].map(hex);
  const q = new Bild(), H1 = -.62 - f * .3, H2 = -.42 - g * .3, S0x = 4, S0y = 118*1, E = [S0x + Math.cos(H1) * 36 * ZZ, S0y + Math.sin(H1) * 39 * ZZ];
  const P = []; /* rechter Flügel, links wird gespiegelt */
  for (let i = 0; i < 9; i++) { const u = i / 8; P.push([0, E[0] - 2 + u * -3 * ZZ, E[1] + u * 4, H2 + -.55 + u * 1.75, [30, 33, 35, 36, 38, 43, 50, 55, 55][i], 4.2]); }
  for (let i = 0; i < 7; i++) { const u = i / 6; P.push([0, E[0] - 5 * ZZ - u * 27 * ZZ, E[1] + 5 * ZZ + u * (S0y - E[1] - 1), 1.02 + u * .46 - g * .22 * (1 - u), 57 - u * 22, 4.8]); }
  for (let i = 0; i < 8; i++) { const u = i / 7; P.push([1, E[0] - 2, E[1] + u * 3, H2 - .5 + u * 1.7, 22 + 10 * u, 3.8]); }
  for (let i = 0; i < 6; i++) { const u = i / 5; P.push([1, E[0] - 5 * ZZ - u * 27 * ZZ, E[1] + 3 + u * (S0y - E[1]), 1 + u * .45 - g * .2 * (1 - u), 32 - u * 12, 4.4]); }
  for (let i = 0; i < 9; i++) { const u = i / 8; P.push([2, E[0] + 1 - u * 32 * ZZ, E[1] - 1 + u * (S0y - E[1]), .5 + u * .9 + f * -.05, 14 - u * 4, 3.4]); }
  for (const [a, x0, y0, w, l, b] of P) { const x = x0, y = y0; feder(q, x, y, w, l * ZZ, b * (ZZ * .55 + .45), [W1, W2, W3][a], R); }
  q.linie([S0x, S0y], E, hex('#4a4468'), 2.9); q.linie([S0x, S0y], E, hex('#e6e3f4'), 1.9); q.linie([S0x, S0y - 1], [E[0], E[1] - 1], WS, 1);
  await sharp(q.b, {raw:{width:W, height:H, channels:4}}).extract({left:0, top:40, width:80, height:130}).png().toFile(`rk/o/engelw-${t}.png`); }
