/* Noctibat Fashion-Studio: Möbel. Statt auf die Figur malt die KI ein einzelnes Möbelstück schräg von oben (wie die Zimmer in Noctibat)
   auf hellgrauem Grund; das Studio stellt es frei (Hintergrund vom Rand aus weg, weiche Kante) und prüft es. Größe 768 × 768. */
const RAUM = {W: 768, H: 768};
function moebelPrompt(p, mac) {
 const sub = (katOf('moebel').subs.find(s => s[0] === p.sub) || [, 'furniture'])[1];
 return mac ? `${p.prompt.trim()}, single ${sub} furniture, isometric view from above, centered, isolated on plain light grey background, sticker style with dark outline, semi realistic illustration, high quality`
  : `A single piece of furniture (${sub}): ${p.prompt.trim()}. Isometric 3/4 view from above, centered, fully visible with space around it, isolated on a plain light grey background, no room, no floor, no text. Sticker style with a dark outline, semi-realistic manga illustration.`;
}
async function moebelRun(p, refUrls, onStatus) {
 const mac = KI.provider === 'mac', prompt = moebelPrompt(p, mac), seed = Math.floor(Math.random() * 2e9);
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
 await ref.set({p: p.id, provider: KI.provider, model: KI.model, prompt, inputs: ids, w: RAUM.W, h: RAUM.H, seed, status: 'wartet', ts: Date.now(), raum: 1});
 const res = await new Promise((resolve, reject) => { const stop = ref.onSnapshot(s => { const d = s.data() || {}; if (d.status === 'laeuft') onStatus('KI zeichnet …'); if (d.status === 'fertig') { stop(); resolve(d); } if (d.status === 'fehler') { stop(); reject(new Error(d.err || 'Fehler')); } }, reject);
  setTimeout(() => { stop(); reject(new Error('Keine Antwort in der Zeit. Der Auftrag bleibt gespeichert.')); }, mac ? 1200000 : 360000); });
 const img = await STORE.loadImg(res.result); ids.forEach(id => STORE.deleteImg(id).catch(() => {})); return {img, seed, prompt};
}
/* Freistellen: Hintergrundfarbe aus den Ecken, alles Hintergrund-Ähnliche, das mit dem Rand verbunden ist, wird durchsichtig */
function moebelFreistellen(genImg) {
 const W = RAUM.W, H = RAUM.H, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(genImg, 0, 0, W, H);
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
