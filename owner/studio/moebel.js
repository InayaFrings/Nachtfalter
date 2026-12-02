/* Noctibat Fashion-Studio: Möbel. Statt auf die Figur malt die KI ein einzelnes Möbelstück schräg von oben (wie die Zimmer in Noctibat)
   auf hellgrauem Grund; das Studio stellt es frei (Hintergrund vom Rand aus weg, weiche Kante) und prüft es. Größe 768 × 768. */
const RAUM = {W: 768, H: 768};
function moebelPrompt(p, mac) {
 const sub = (katOf('moebel').subs.find(s => s[0] === p.sub) || [, 'furniture'])[1];
 return mac ? `${p.prompt.trim()}, single ${sub} furniture, isometric view from above, centered, isolated on plain light grey background, sticker style with dark outline, semi realistic illustration, high quality`
  : `A single piece of furniture (${sub}): ${p.prompt.trim()}. Isometric 3/4 view from above, centered, fully visible with space around it, isolated on a plain light grey background, no room, no floor, no text. Sticker style with a dark outline, semi-realistic manga illustration.`;
}
async function moebelRun(p, refUrls, onStatus) { return bildRun(p, refUrls, onStatus, moebelPrompt(p, KI.provider === 'mac'), RAUM); }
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
/* Freistellen: Hintergrundfarbe aus den Ecken, alles Hintergrund-Ähnliche, das mit dem Rand verbunden ist, wird durchsichtig */
function moebelFreistellen(genImg, W = RAUM.W, H = RAUM.H) {
 const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(genImg, 0, 0, W, H);
 const img = x.getImageData(0, 0, W, H), d = img.data, N = W * H, ecken = [];
 for (const [x0, y0] of [[2, 2], [W - 22, 2], [2, H - 22], [W - 22, H - 22]]) for (let y = y0; y < y0 + 20; y += 4) for (let xx = x0; xx < x0 + 20; xx += 4) { const i = (y * W + xx) * 4; ecken.push([d[i], d[i + 1], d[i + 2]]); }
 const med = k => ecken.map(e => e[k]).sort((a, b) => a - b)[ecken.length >> 1], KB = [med(0), med(1), med(2)];
 const bg = new Uint8Array(N), st = new Int32Array(N); let top = 0;
 const nah = i => Math.abs(d[i * 4] - KB[0]) < 26 && Math.abs(d[i * 4 + 1] - KB[1]) < 26 && Math.abs(d[i * 4 + 2] - KB[2]) < 26;
 const push = i => { if (!bg[i] && nah(i)) { bg[i] = 1; st[top++] = i; } };
 for (let xx = 0; xx < W; xx++) { push(xx); push((H - 1) * W + xx); } for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
 while (top) { const i = st[--top], xx = i % W, y = (i / W) | 0; if (xx > 0) push(i - 1); if (xx < W - 1) push(i + 1); if (y > 0) push(i - W); if (y < H - 1) push(i + W); }
 /* weiche Kante: Hintergrundpunkte direkt am Möbel halb durchsichtig */
 for (let i = 0; i < N; i++) { if (!bg[i]) continue; const xx = i % W, y = (i / W) | 0; let nb = 0; if (xx > 0 && !bg[i - 1]) nb++; if (xx < W - 1 && !bg[i + 1]) nb++; if (y > 0 && !bg[i - W]) nb++; if (y < H - 1 && !bg[i + W]) nb++;
  d[i * 4 + 3] = nb ? 90 : 0; }
 x.putImageData(img, 0, 0); return c;
}
function pruefeMoebel(c) {
 const L = [], add = (ok, text, hart = true) => L.push({ok, text, hart}), W = c.width, H = c.height, d = c.getContext('2d').getImageData(0, 0, W, H).data;
 add(W === RAUM.W && H === RAUM.H, `Größe ${W} × ${H} (soll ${RAUM.W} × ${RAUM.H})`);
 let deck = 0, rand = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = d[(y * W + x) * 4 + 3]; if (a > 200) { deck++; if (x < 3 || y < 3 || x > W - 4 || y > H - 4) rand++; } }
 add(deck > W * H * 0.03, deck > W * H * 0.03 ? 'Möbelstück freigestellt, Hintergrund durchsichtig' : 'Kaum etwas übrig: Freistellen hat nicht geklappt');
 add(rand < 20, rand < 20 ? 'Möbelstück liegt ganz im Bild' : 'Möbelstück ist am Bildrand abgeschnitten');
 return L;
}

/* ---------- Avatar- und Begleiter-Designs ---------- */
const BEGL_EN = {fled: 'bat', katze: 'cat', hase: 'rabbit', rabe: 'raven', neu: 'small fantasy creature'};
function freiPrompt(p, mac) {
 const t = p.prompt.trim(), vl = p.vorlage !== false;
 if (p.k === 'avatar') return mac ? `${t}, full body character, standing straight, front view, arms slightly away from body, plain black tank top and black shorts, whole body from head to feet, centered, plain light grey background, manga illustration, clean dark outline, high quality`
  : `Full-body base character for a goth dress-up avatar game: ${t}. ${vl ? 'Keep the same pose, body proportions, size and position as the first reference image. ' : ''}Standing straight, front view, arms slightly away from the body, the whole figure from head to feet, centered, wearing a plain black tank top and black shorts. Isolated on a plain light grey background, no text, no props. Semi-realistic manga illustration with clean dark outlines.`;
 if (p.k === 'objekt') return mac ? `${t}, single small object, isolated, front view, centered, fully visible, plain light grey background, no person, no text, clean dark outline, semi-realistic goth illustration, high quality`
  : `A single small object for a goth dress-up avatar game: ${t}. Only this one object, front view, centered, fully visible with space around it, isolated on a plain light grey background, no person, no body, no text. Semi-realistic illustration with soft shading and a clean dark outline.`;
 const en = BEGL_EN[p.sub] || BEGL_EN.neu;
 if (p.k === 'bhut') return mac ? `${t}, single small hat accessory for a plush toy ${en}, only the hat, no animal, no head, front view, centered, plain light grey background, stitched fabric plush accessory, visible stitches, clean dark outline, high quality`
  : `A single small piece of headwear for a plush toy ${en}: ${t}. Only the accessory itself, no animal, no head, no face, front view, centered, fully visible, isolated on a plain light grey background, no text. Made of stitched fabric like a goth plush toy accessory, visible stitches, soft shading, clean dark outline, no white sticker border.`;
 if (p.k === 'bhals') return mac ? `${t}, single small collar necklace accessory for a plush toy ${en}, only the front half of the collar, flat curved strip seen from the front, no ring, no inner opening, no animal, centered, plain light grey background, stitched fabric or leather plush accessory, visible stitches, clean dark outline, high quality`
  : `A single small collar or neck accessory for a plush toy ${en}: ${t}. Only the accessory itself, seen straight from the front: only the front half of the collar as a flat, gently curved strip (like a smile shape), no ring, no inner opening, no back side visible, no animal, no body, centered, fully visible, isolated on a plain light grey background, no text. Made of stitched fabric or leather like a goth plush toy accessory, visible stitches, soft shading, clean dark outline, no white sticker border.`;
 return mac ? `${t}, cute ${en} companion pet, full body, sitting, front view, centered, patchwork plush toy, flat colors, clean dark outline, sticker style, plain light grey background, high quality`
  : `A cute companion pet for a goth social app (${en}): ${t}. ${vl ? 'Same drawing style and character as the first reference image. ' : ''}Full body, sitting, front view, centered, fully visible with space around it, isolated on a plain light grey background, no text. Patchwork plush toy look, flat colors, clean dark outline, sticker style.`;
}
/* Vorlage: Avatar = die eigene Grundfigur, Begleiter = Inayas Zeichnung des gewählten Tiers (auf hellgrauem Grund) */
async function freiVorlage(p) {
 if (p.vorlage === false || katOf(p.k).pet) return null; const f = freiOf(p.k), c = document.createElement('canvas'); c.width = f.w; c.height = f.h; const x = c.getContext('2d'); x.fillStyle = '#e6e6e8'; x.fillRect(0, 0, f.w, f.h);
 try {
  if (p.k === 'avatar') x.drawImage(await figur(ST.g), 0, 0, f.w, f.h);
  else { if (!BEGL_EN[p.sub] || p.sub === 'neu') return null; const im = await loadImg(`/pwa/pets/${p.sub}.webp`), s = Math.min(f.w * .8 / im.width, f.h * .8 / im.height); x.drawImage(im, (f.w - im.width * s) / 2, (f.h - im.height * s) / 2, im.width * s, im.height * s); }
 } catch (e) { return null; }
 return c.toDataURL('image/jpeg', .9);
}
async function freiRun(p, refs, onStatus) {
 const f = freiOf(p.k), v = await freiVorlage(p), r = [...(v ? [v] : []), ...refs].slice(0, 4);
 return bildRun(p, r, onStatus, freiPrompt(p, KI.provider === 'mac'), {W: f.w, H: f.h});
}
/* KI-Bild auf Figurgröße bringen (in die Fläche gelegt, außen Hintergrundfarbe), damit alle Werkzeuge wie gewohnt damit arbeiten */
async function freiGen(img) {
 if (img.width === FIG.W && img.height === FIG.H) return img;
 const f = freiOf(ST.k), c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d');
 const t = document.createElement('canvas'); t.width = t.height = 8; const tx = t.getContext('2d'); tx.drawImage(img, 0, 0, 8, 8); const k = tx.getImageData(0, 0, 1, 1).data;
 x.fillStyle = `rgb(${k[0]},${k[1]},${k[2]})`; x.fillRect(0, 0, FIG.W, FIG.H); x.drawImage(img, f.x, f.y, f.w, f.h);
 return loadImg(c.toDataURL('image/png'));
}
function freiAusKi(genImg, roh) {
 const c = moebelFreistellen(genImg, FIG.W, FIG.H), f = freiOf(ST.k), x = c.getContext('2d'), img = x.getImageData(0, 0, FIG.W, FIG.H), d = img.data;
 for (let y = 0; y < FIG.H; y++) for (let xx = 0; xx < FIG.W; xx++) if (xx < f.x || y < f.y || xx >= f.x + f.w || y >= f.y + f.h) d[(y * FIG.W + xx) * 4 + 3] = 0;
 if (katOf(ST.k).pet) {                                            /* Zubehör: auch eingeschlossenen Hintergrund (z. B. Innenseite eines Rings) entfernen */
  const W = FIG.W, H = FIG.H, g = document.createElement('canvas'); g.width = W; g.height = H; const gx = g.getContext('2d'); gx.drawImage(genImg, 0, 0, W, H); const gd = gx.getImageData(0, 0, W, H).data, k = [gd[0], gd[1], gd[2]];
  const nah = i => d[i * 4 + 3] > 0 && Math.abs(gd[i * 4] - k[0]) < 22 && Math.abs(gd[i * 4 + 1] - k[1]) < 22 && Math.abs(gd[i * 4 + 2] - k[2]) < 22, seen = new Uint8Array(W * H), st = new Int32Array(W * H);
  for (let i = 0; i < W * H; i++) { if (seen[i] || !nah(i)) continue; let t = 0; st[t++] = i; seen[i] = 1; const comp = []; while (t) { const j = st[--t]; comp.push(j); const xx = j % W; for (const q of [xx > 0 ? j - 1 : -1, xx < W - 1 ? j + 1 : -1, j - W, j + W]) if (q >= 0 && q < W * H && !seen[q] && nah(q)) { seen[q] = 1; st[t++] = q; } }
   if (comp.length > 120) for (const j of comp) d[j * 4 + 3] = 0; }
 }
 x.putImageData(img, 0, 0); saumCanvas(c);   /* weißen Schleier am Rand gleich weg */
 const off = !roh && katOf(ST.k).pet ? petAccOff(c) : null, e = off ? petAccSetzen(c, off) : c;   /* Kopfbedeckung/Halsband gleich auf den Begleiter setzen */
 return {H: {ebene: e}, checks: pruefeFrei(e, f), off};
}
/* ---------- Begleiter-Zubehör: Lage aus Noctibat (PET_ANCH, PET_NK, 200er-Feld; Bild-Kasten 10/2/180/178) ---------- */
const PETA = {katze: {hat: [86, 30], hw: 60, nk: [[70, 86], [89, 90], [108, 84]]}, fled: {hat: [104, 43], hw: 62, nk: [[84, 91], [103, 95], [122, 90]]},
 hase: {hat: [101, 48], hw: 52, nk: [[84, 97], [101, 100], [118, 95]]}, rabe: {hat: [100, 24], hw: 50, nk: [[72, 74], [95, 78], [118, 70]]}};
const petF = (fx, fy) => { const f = freiOf(ST.k), s = f.w / 200; return [f.x + fx * s, f.y + fy * s]; };
const PETIMG = {};
async function petBild(k) { if (!PETA[k]) return null; return PETIMG[k] || (PETIMG[k] = await loadImg(`/pwa/pets/${k}.webp?v=1109`).catch(() => null)); }
function petMalen(cx, k) { const im = PETIMG[k]; if (!im) { petBild(k).then(() => draw()); return; } const [x0, y0] = petF(10, 2), [x1, y1] = petF(190, 180); cx.drawImage(im, x0, y0, x1 - x0, y1 - y0); }
/* Verschiebung/Größe (wie V.off), damit das freigestellte Teil auf Kopf bzw. Hals sitzt */
function petAccOff(c) {
 const A = PETA[ST.sub] || PETA.fled, d = c.getContext('2d').getImageData(0, 0, FIG.W, FIG.H).data; let x0 = FIG.W, y0 = FIG.H, x1 = -1, y1 = -1;
 for (let y = 0; y < FIG.H; y += 2) for (let x = 0; x < FIG.W; x += 2) if (d[(y * FIG.W + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
 if (x1 < 0) return null; const s200 = freiOf(ST.k).w / 200;
 if (katOf(ST.k).pet === 'hat') { const a = A.hw * s200 / (x1 - x0), [tx, ty] = petF(A.hat[0], A.hat[1] + 5); return [tx - a * (x0 + x1) / 2, ty - a * y1, a]; }
 const [L, C, Rr] = A.nk, a = (Rr[0] - L[0]) * 1.35 * s200 / (x1 - x0), [tx, ty] = petF(C[0], Math.min(L[1], Rr[1]) - 1); return [tx - a * (x0 + x1) / 2, ty - a * y0, a];   /* Oberkante des Bands an die Halslinie */
}
function petAccSetzen(c, [ex, ey, a]) { const v = document.createElement('canvas'); v.width = FIG.W; v.height = FIG.H; const x = v.getContext('2d'); x.imageSmoothingQuality = 'high'; x.setTransform(a, 0, 0, a, ex, ey); x.drawImage(c, 0, 0); return v; }
/* Herunterladen: Design ohne leeren Rand als PNG */
function freiPng(canvas, name) {
 const W = canvas.width, H = canvas.height, d = canvas.getContext('2d').getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
 for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
 if (x1 < 0) return toast('Das Design ist leer.'); const p = 8; x0 = Math.max(0, x0 - p); y0 = Math.max(0, y0 - p); x1 = Math.min(W - 1, x1 + p); y1 = Math.min(H - 1, y1 + p);
 const c = document.createElement('canvas'); c.width = x1 - x0 + 1; c.height = y1 - y0 + 1; c.getContext('2d').drawImage(canvas, -x0, -y0);
 const a = document.createElement('a'); a.download = (name || 'design').replace(/[^\wäöüÄÖÜß-]+/g, '_') + '.png'; a.href = c.toDataURL('image/png'); document.body.append(a); a.click(); a.remove();
}
