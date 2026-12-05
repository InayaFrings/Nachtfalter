/* Noctibat Fashion-Studio: KI-Aufträge.
   online: Auftrag in Firestore studio/data/j/<id>, die Cloud Function studioJob malt (Cloudflare oder Mac), Studio wartet live darauf.
   lokal (localhost): direkt über den Test-Worker von avatar-studio (http://localhost:8787/api/gen, Cloudflare Workers AI). */
const KI = {provider: 'cloudflare', model: 'klein'};
/* EIN Zeichenstil für alles, was die KI malt (Inaya 05.12.2026: „alle Sachen im selben Artstil, damit alles am Ende einheitlich ist“; so sah das Kleid aus, das ihr gefiel) */
const STIL = 'Semi-realistic manga illustration with soft shading and a clean dark outline.';
const STIL_MAC = 'semi realistic manga illustration, soft shading, clean dark outline';
const WORKER = 'http://localhost:8787', MACHELFER = 'http://127.0.0.1:8790';

/* Beschreibung für die KI: Inayas Text + feste Regeln je Kategorie (nur der Bereich ändert sich, Figur und Hintergrund bleiben) */
const BEREICH = {
 gesicht: {augen: 'the eyes (iris, eyelashes, eye shape)', brauen: 'the eyebrows', lippen: 'the lips', makeup: 'the face make-up', bart: 'facial hair (beard)'},
 haare: 'the hair: give the bald head a full hairstyle (bangs included if described)',
 kopf: 'headwear on top of the head',
 oberteil: 'the upper body clothing: replace the black top completely with the new top',
 kleid: 'the clothing: replace the black top and shorts completely with the new dress',
 jacke: 'outerwear: put the jacket over the existing clothes',
 unterteil: {beine: 'the legs: legwear such as tights, socks, over-knee socks or leg warmers (keep the black shorts)', hose: 'the lower body: replace the black shorts completely with the new pants', rock: 'the lower body: replace the black shorts completely with the new skirt',
  strumpf: 'the legs: add tights', socke: 'the feet and lower legs: add socks', ok: 'the legs: add over-knee socks', bstulpe: 'the lower legs: add leg warmers'},
 schuhe: 'the feet: put the new shoes on the bare feet',
 acc: 'an accessory', tasche: 'a bag carried by the character', schmuck: {schmuck: 'jewelry: necklaces, bracelets, earrings or arm warmers', piercing: 'piercings', guertel: 'a belt worn around the waist'},
};
/* Sperre je Ebene: die KI soll wirklich nur das eine Teil malen (Inaya 30.11.2026) */
const NUR = {                                                       /* kurz halten: lange Verbotslisten mit Körperwörtern lösen den Sicherheitsfilter aus */
 gesicht: 'Only this face detail. No hair, no hat, no jewelry.',
 haare: 'Only the hairstyle. No jewelry, no earrings, no hat, no hair accessories, no new clothing. Face unchanged. Hair color: neutral medium ash grey with clear dark shadows and light shine (the color is chosen later).',   /* Inaya 01.12.2026: alle Frisuren in derselben Grundfarbe, damit jede Farbe darüber gleich aussieht */
 kopf: 'Only the headwear. No jewelry, no earrings, no new clothing. Face unchanged.',
 oberteil: 'Only the top. No jewelry, no necklace, no bag, no gloves, no hat.',
 kleid: 'Only the dress. No jewelry, no necklace, no bag, no gloves, no shoes, no hat.',
 jacke: 'Only the jacket. No jewelry, no bag, no gloves, no hat.',
 unterteil: 'Only this item. No shoes, no jewelry, no bag.',
 schuhe: 'Only the shoes. No socks, no pants, no jewelry.',
 acc: 'Only this one accessory, nothing else.',
 tasche: 'Only the bag, nothing else.',
 schmuck: 'Only the jewelry described. No clothing, no hat, no make-up.',
};
const NEG_KAT = {
 haare: 'jewelry, earrings, piercing, hat, headwear, hair clip, clothing, makeup, face, eyes, skin',
 kopf: 'hair, jewelry, earrings, clothing, face, skin',
 oberteil: 'jewelry, necklace, bag, accessories, gloves, hat, hair, skin',
 kleid: 'jewelry, necklace, bag, accessories, gloves, shoes, hat, hair, skin',
 jacke: 'jewelry, bag, accessories, gloves, hat, hair, skin',
 unterteil: 'shoes, jewelry, bag, accessories, skin',
 schuhe: 'socks, pants, jewelry, skin',
 acc: 'clothing, hair, skin', tasche: 'clothing, hair, skin', schmuck: 'clothing, hair, hat, makeup',
};
const kiNeg = p => 'blurry, messy, deformed, extra limbs, text, watermark, logo, nude, low quality' + (NEG_KAT[p.k] ? ', ' + NEG_KAT[p.k] : '');
function kiPrompt(p) { return kiPrompt0(p) + ' ' + (NUR[p.k] || '') + (p.skizze ? ' The last reference image shows the wanted shape as a rough pink outline on the character: fill exactly that shape, no pink lines in the result.' : ''); }
function kiPrompt0(p) {
 const b = BEREICH[p.k], area = typeof b === 'object' ? b[p.sub] || Object.values(b)[0] : b;
 if (p.ausbessern) return `Edit this image. Some spots of ${area} are messy: rough or broken edges, smeared or unclean areas, parts not fitting the body. ` +
  `Redraw ${area} cleanly and neatly: keep exactly the same design, colors, print and material, clean edges, following the body shape. ${p.prompt.trim()}. ` +
  'Keep everything else exactly identical: same face, same head, same body shape and proportions, same skin, same pose, same arms and hands, same position and size in the frame, same plain light grey background. ' + STIL;
 if (p.nachzeichnen) return `Edit this image. The clothing on the character was roughly transferred from another body and has rough edges, gaps and seams. ` +
  `Redraw ONLY ${area} cleanly so it fits this body naturally: keep exactly the same design, colors, print and material, clean edges, clean neckline, sleeves following the arms, no gaps to the body. ${p.prompt.trim()}. ` +
  'Keep everything else exactly identical: same face, same head, same body shape and proportions, same skin, same pose, same arms and hands, same position and size in the frame, same plain light grey background. ' + STIL;
 if (p.uebertrag) return `Edit the first image. Change ONLY ${area}: exactly the same design, cut, length, width, colors, print, details and material as in the second image (an oversized item stays oversized), worn naturally on this body. ` +
  'Keep everything else exactly identical: same face, same head, same body shape and proportions, same skin, same pose, same arms and hands, same position and size in the frame, same plain light grey background. ' + STIL + ' Clean shapes, no text, no extra objects.';
 const hatRef = (p.refs || []).length && !p.uebertrag, txt = p.prompt.trim();
 if (hatRef) return `Edit the first image. Change ONLY ${area}. New design: exactly the item shown in the other image (photo reference): copy its design, cut, colors, print, details and material as closely as possible, drawn in this illustration style and worn naturally on this body${txt ? '. Notes: ' + txt : ''}. ` +
  'Keep everything else exactly identical: same face, same head, same body shape and proportions, same skin, same pose, same arms and hands, ' +
  'same position and size in the frame, same plain light grey background. ' + STIL + ' Clean shapes, no text, no extra objects.';
 return `Edit this image. Change ONLY ${area}. New design: ${p.prompt.trim()}. ` +
  'Keep everything else exactly identical: same face, same head, same body shape and proportions, same skin, same pose, same arms and hands, ' +
  'same position and size in the frame, same plain light grey background. ' + STIL + ' Clean shapes, no text, no extra objects.';
}

/* Mac (Stable Diffusion 1.5, malt nur in der Maske): kurze englische Stichworte statt Bearbeitungs-Anweisung */
const KURZ = {gesicht: {augen: 'beautiful detailed eyes', brauen: 'eyebrows', lippen: 'lips', makeup: 'face make-up', bart: 'beard'}, haare: 'hairstyle, detailed hair strands, neutral medium ash grey hair color', kopf: 'headwear, hat',
 oberteil: 'top, upper body clothing', kleid: 'dress', jacke: 'jacket', unterteil: {beine: 'legwear (tights, socks or leg warmers)', hose: 'pants', rock: 'skirt', strumpf: 'tights', socke: 'socks', ok: 'over-knee socks', bstulpe: 'leg warmers'},
 schuhe: 'shoes', acc: 'accessory', tasche: 'bag', schmuck: {schmuck: 'jewelry', piercing: 'piercings', guertel: 'belt'}};
function kiPromptMac(p) { const b = KURZ[p.k], k = typeof b === 'object' ? b[p.sub] || Object.values(b)[0] : b; return `${p.prompt.trim()}, ${k}, ${STIL_MAC}, detailed, high quality`; }
function maskeBild(z) { const c = maskToCanvas(z.zone, [255, 255, 255, 255]), o = document.createElement('canvas'); o.width = FIG.W; o.height = FIG.H; const x = o.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, FIG.W, FIG.H); x.drawImage(c, 0, 0); return o.toDataURL('image/png'); }

/* Zweiter Durchgang des automatischen Ablaufs (seit 05.12.2026, auto.js): die KI malt das fertige Teil flach magenta an.
   Daraus entsteht die Maske des Teils, Hintergrund und Figur bleiben dabei außen vor. Nur Cloudflare (lokal Test-Worker, online studioJob). */
async function kiAuftrag(prompt, inputs, onStatus, p, msg, model0) {
 const seed = Math.floor(Math.random() * 2e9), model = model0 || (KI.provider === 'mac' ? 'klein9' : KI.model);
 if (LOCAL) {
  let s2 = seed, j = {};
  for (let v = 0; v < 6; v++) {
   onStatus(v ? `${msg} (Versuch ${v + 1})` : msg);
   const r = await fetch(WORKER + '/api/gen', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({prompt, model, w: FIG.W, h: FIG.H, seed: s2, refs: inputs})});
   j = await r.json().catch(() => ({})); if (j.image) break;
   if (!/3030|flagged/i.test(j.detail || '')) break; s2 = Math.floor(Math.random() * 2e9);
  }
  if (!j.image) throw new Error(j.msg || 'Keine Antwort vom Test-Worker');
  return 'data:image/png;base64,' + j.image;
 }
 const ids = []; for (const d of inputs) ids.push(await STORE.saveImg(d));
 const jid = uid('j'), ref = fbDb.doc('studio/data/j/' + jid);
 await ref.set({...jobBy(), p: p.id, provider: 'cloudflare', model, prompt, inputs: ids, w: FIG.W, h: FIG.H, seed, status: 'wartet', ts: Date.now()});
 onStatus(msg);
 const res = await new Promise((resolve, reject) => {
  const stop = ref.onSnapshot(s => { const d = s.data() || {}; if (d.status === 'fertig') { stop(); resolve(d); } if (d.status === 'fehler') { stop(); reject(new Error(d.err || 'Fehler')); } }, e => reject(e));
  setTimeout(() => { stop(); reject(new Error('Keine Antwort nach 6 Minuten.')); }, 360000);
 });
 const img = await STORE.loadImg(res.result); ids.forEach(id => STORE.deleteImg(id).catch(() => {})); STORE.deleteImg(res.result).catch(() => {});
 return img;
}
function urlOf(img) { if (typeof img === 'string') return img; const c = document.createElement('canvas'); c.width = FIG.W; c.height = FIG.H; const x = c.getContext('2d'); x.fillStyle = `rgb(${BG})`; x.fillRect(0, 0, FIG.W, FIG.H); x.drawImage(img, 0, 0, FIG.W, FIG.H); return c.toDataURL('image/jpeg', 0.92); }
/* Markieren immer mit dem genaueren Modell (klein9): das schnelle färbte im Test den Hintergrund statt des Teils. Färbt die KI den Rand des Bildes
   (= Hintergrund) oder gar nichts, wird bis zu dreimal neu markiert. */
async function kiMark(aImg, p, onStatus) {
 const u = urlOf(aImg); let last = null;
 for (let v = 0; v < 3; v++) {
  const d = await kiAuftrag(autoMarkPrompt(p.k, p.sub), [u], onStatus, p, v ? `Teil wird erkannt … (Versuch ${v + 1})` : 'Teil wird erkannt …', 'klein9');
  const q = autoMarkCheck(await loadImg(d), AUTO_ZK.includes(p.k) ? autoZone(p.g || ST.g, p.k, p.sub, 100) : null); if (q.ok) return d; console.warn('Markierung unbrauchbar', q);
  if (q.rand < .08 && q.anteil > .004 && q.anteil < .45 && (!last || q.aussen < last.q.aussen)) last = {d, q};   /* brauchbar bis auf Umrisse außerhalb: die schneidet autoSchnitt weg */
 }
 if (last) return last.d;
 throw new Error('Die KI hat das Teil nicht sauber markiert.');
}

/* Auftrag ausführen; gibt das KI-Bild (data-URL) zurück */
async function kiRun(p, figImg, refUrls, onStatus) {
 const inputs = [eingabeBild(figImg), ...refUrls].slice(0, 4), seed = Math.floor(Math.random() * 2e9), mac = KI.provider === 'mac';
 const prompt = mac ? kiPromptMac(p) : kiPrompt(p), z = zoneFor(p.g, p.k, p.sub), maske = mac ? maskeBild(z) : null, box = z.box;
 if (LOCAL && mac) {
  onStatus('Mac malt nur im Bereich … (1–3 Minuten)');
  const r = await fetch(MACHELFER + '/gen', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({prompt, neg: kiNeg(p), images: inputs, maske, box, seed, w: FIG.W, h: FIG.H})}).catch(() => null);
  if (!r) throw new Error('Mac-Helfer läuft nicht.');
  const j = await r.json().catch(() => ({})); if (!j.image) throw new Error(j.msg || 'Keine Antwort vom Mac-Helfer');
  return {img: j.image, seed, prompt};
 }
 if (LOCAL) {
  /* Der Sicherheitsfilter des Anbieters blockiert manchmal fälschlich (Figur in Unterwäsche): dann mit neuer Zufallszahl nochmal, bis zu 6-mal */
  let s2 = seed, j = {};
  for (let v = 0; v < 6; v++) {
   onStatus(v ? `KI zeichnet … (Versuch ${v + 1})` : 'KI zeichnet … (lokaler Test-Worker)');
   const r = await fetch(WORKER + '/api/gen', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({prompt, model: KI.model, w: FIG.W, h: FIG.H, seed: s2, refs: inputs})});
   j = await r.json().catch(() => ({})); if (j.image) break;
   if (!/3030|flagged/i.test(j.detail || '')) break; s2 = Math.floor(Math.random() * 2e9);
  }
  if (!j.image) throw new Error(/3030|flagged/i.test(j.detail || '') ? 'Der Sicherheitsfilter von Cloudflare hat mehrmals blockiert. Bitte die Beschreibung etwas ändern.' : (j.msg || 'Keine Antwort vom Test-Worker'));
  return {img: 'data:image/png;base64,' + j.image, seed: s2, prompt};
 }
 onStatus('Bilder werden hochgeladen …');
 const ids = []; for (const d of inputs) ids.push(await STORE.saveImg(d));
 const mid = mac ? await STORE.saveImg(maske) : null;
 const jid = uid('j'), ref = fbDb.doc('studio/data/j/' + jid);
 await ref.set({...jobBy(), p: p.id, provider: KI.provider, model: KI.model, prompt, ...(mac ? {neg: kiNeg(p)} : {}), inputs: ids, w: FIG.W, h: FIG.H, seed, status: 'wartet', ts: Date.now(), ...(mac ? {maske: mid, box} : {})});
 onStatus('Auftrag wartet …');
 const res = await new Promise((resolve, reject) => {
  const stop = ref.onSnapshot(s => { const d = s.data() || {};
   if (d.status === 'laeuft') onStatus('KI zeichnet …');
   if (d.status === 'fertig') { stop(); resolve(d); }
   if (d.status === 'fehler') { stop(); reject(new Error(d.err || 'Fehler')); } }, e => reject(e));
  setTimeout(() => { stop(); reject(new Error(mac ? 'Der Mac hat nach 20 Minuten nicht geantwortet. Läuft der Mac-Helfer?' : 'Keine Antwort nach 6 Minuten. Der Auftrag bleibt gespeichert.')); }, mac ? 1200000 : 360000);
 });
 const img = await STORE.loadImg(res.result);
 [...ids, mid].filter(Boolean).forEach(id => STORE.deleteImg(id).catch(() => {}));          /* Eingaben werden nicht mehr gebraucht */
 return {img, seed, prompt, job: jid, ki: res.result};
}
