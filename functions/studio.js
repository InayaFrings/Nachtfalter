/* Noctibat: KI für das Fashion-Studio der Owner (/owner/studio/, Inaya 2026-11-30)
   Auftrag = Dokument studio/data/j/<id> (schreiben darf laut Regeln nur die Owner). Diese Function holt die Bilder des Auftrags
   (studio/data/i/<id>, in Stücken), lässt die KI malen und legt das Ergebnis wieder als Bild ab. Das Studio wartet auf den Auftrag
   und setzt danach selbst nur das Teil auf die unveränderte Grundfigur (Passform-System im Browser).
   So geht nichts verloren, wenn das iPad zwischendurch gesperrt wird: der Auftrag läuft weiter, das Ergebnis liegt bereit.
   Anbieter-Schlüssel stehen nie im Browser, sondern im Secret STUDIO_KEYS (JSON):
     firebase functions:secrets:set STUDIO_KEYS
     {"cloudflare": {"account": "<Account-ID>", "token": "<API-Token mit Workers AI>"}, "mac": {"url": "https://<tunnel>", "key": "<geheim>"}}
   Anbieter: cloudflare (FLUX.2 über die Workers-AI-REST-API), mac (ComfyUI auf Inayas Mac über eine Tunnel-Adresse). */
const functions = require('firebase-functions/v1');
const admin = require('firebase-admin');
const db = admin.firestore();
const REGION = 'europe-west3';
const EMU = !!process.env.FUNCTIONS_EMULATOR;
const CHUNK = 700000;
const fn = functions.region(REGION).runWith({maxInstances: 3, memory: '1GB', timeoutSeconds: 300, secrets: EMU ? [] : ['STUDIO_KEYS']});

const CF_ACCOUNT = 'fd612642f65e715ea32d10f6893f1939';                     /* Cloudflare-Konto der Owner (keine geheime Angabe) */
/* Secret als JSON (siehe oben) oder nur der Cloudflare-Token (auch mehrfach hintereinander eingefügt) */
function keys() {
 const raw = String(process.env.STUDIO_KEYS || '').trim();
 try { return JSON.parse(raw || '{}'); } catch { /* kein JSON */ }
 const t = raw.startsWith('cfut_') ? 'cfut_' + raw.split('cfut_').filter(Boolean)[0] : raw.split(/\s+/)[0];
 return t ? {cloudflare: {account: CF_ACCOUNT, token: t}} : {};
}
const b64 = s => String(s || '').replace(/^data:image\/[a-z]+;base64,/, '');
const mimeOf = s => s.startsWith('iVBOR') ? 'image/png' : s.startsWith('UklG') ? 'image/webp' : 'image/jpeg';
const sleep = ms => new Promise(r => setTimeout(r, ms));
class Fehler extends Error { constructor(msg, endgueltig) { super(msg); this.endgueltig = !!endgueltig; } }

async function bildLaden(id) {
 const q = await db.collection(`studio/data/i/${id}/c`).get();
 const s = q.docs.sort((a, b) => +a.id - +b.id).map(d => d.data().d).join(''); if (!s) throw new Fehler('Bild ' + id + ' fehlt', true); return s;
}
async function bildSpeichern(dataUrl) {
 const id = 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ref = db.doc('studio/data/i/' + id), parts = [];
 for (let i = 0; i < dataUrl.length; i += CHUNK) parts.push(dataUrl.slice(i, i + CHUNK));
 const b = db.batch(); parts.forEach((d, i) => b.set(ref.collection('c').doc(String(i)), {d})); b.set(ref, {n: parts.length, ts: Date.now(), ki: 1}); await b.commit(); return id;
}

const ANBIETER = {
 cloudflare: {
  modelle: {'klein': '@cf/black-forest-labs/flux-2-klein-4b', 'klein9': '@cf/black-forest-labs/flux-2-klein-9b', 'dev': '@cf/black-forest-labs/flux-2-dev'},
  async run(k, {model, prompt, images, w, h, seed}) {
   if (!k.account || !k.token) throw new Fehler('Cloudflare ist noch nicht eingerichtet (Secret STUDIO_KEYS).', true);
   const form = new FormData(); form.append('prompt', prompt); form.append('width', String(w)); form.append('height', String(h)); if (Number.isInteger(seed)) form.append('seed', String(seed));
   images.forEach((im, i) => form.append('input_image_' + i, new Blob([Buffer.from(b64(im), 'base64')], {type: mimeOf(b64(im))}), 'ref' + i));
   const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${k.account}/ai/run/${this.modelle[model] || this.modelle.klein}`, {method: 'POST', headers: {Authorization: 'Bearer ' + k.token}, body: form});
   const j = await r.json().catch(() => ({}));
   if (!j.success) { const m = (j.errors || []).map(e => e.message).join('; ') || ('HTTP ' + r.status);
    if (/3030|flagged/i.test(m)) throw Object.assign(new Fehler('Vom Sicherheitsfilter des Anbieters blockiert. Bitte die Beschreibung etwas ändern.'), {filter: true});
    if (r.status === 401 || r.status === 403) throw new Fehler('Cloudflare lehnt den Schlüssel ab.', true);
    throw new Fehler('Cloudflare: ' + m.slice(0, 300)); }
   return 'data:image/png;base64,' + b64(j.result.image);
  }},
 mac: {
  modelle: {'lokal': 'lokal'},
  async run(k, {prompt, images, w, h, seed, maske}) {
   if (!k.url || !k.key) throw new Fehler('Der Mac ist noch nicht eingerichtet (Secret STUDIO_KEYS.mac).', true);
   const r = await fetch(k.url.replace(/\/$/, '') + '/gen', {method: 'POST', headers: {'Content-Type': 'application/json', 'x-studio-key': k.key}, body: JSON.stringify({prompt, images, w, h, seed, maske})});
   if (r.status === 401) throw new Fehler('Der Mac lehnt den Schlüssel ab.', true);
   if (!r.ok) throw new Fehler('Mac nicht erreichbar (' + r.status + '). Läuft der Mac und die Verbindung?');
   const j = await r.json(); if (!j.image) throw new Fehler('Mac: kein Bild zurück.'); return j.image;
  }},
};

exports.studioJob = fn.firestore.document('studio/data/j/{id}').onCreate(async (snap) => {
 const j = snap.data() || {}, t0 = Date.now(), K = keys(), a = ANBIETER[j.provider];
 if (j.provider === 'mac') return null;                             /* holt der Mac-Helfer selbst ab (avatar-studio/mac-helfer) */
 const upd = d => snap.ref.update(d).catch(() => {});
 if (!a) return upd({status: 'fehler', err: 'Unbekannter Anbieter.', te: Date.now()});
 await upd({status: 'laeuft', tl: Date.now()});
 try {
  const prompt = String(j.prompt || '').slice(0, 3000).trim(); if (!prompt) throw new Fehler('Keine Beschreibung.', true);
  const images = await Promise.all((j.inputs || []).slice(0, 4).map(bildLaden));
  const maske = j.maske ? await bildLaden(j.maske) : null;
  const w = Math.min(2048, Math.max(256, (j.w | 0) || 768)), h = Math.min(2048, Math.max(256, (j.h | 0) || 1600));
  let img, err;
  for (let v = 0; v < 6; v++) {                                   /* bis zu sechs Versuche bei Störungen oder Fehlalarm des Filters */
   const seed = v && Number.isInteger(j.seed) ? (j.seed + v * 7919) % 2147483647 : (Number.isInteger(j.seed) ? j.seed : undefined);   /* nach Filter/Störung neue Zufallszahl */
   try { img = await a.run(K[j.provider] || {}, {model: j.model, prompt, images, w, h, seed, maske}); err = null; break; }
   catch (e) { err = e; if (e.endgueltig) break; await sleep(e.filter ? 200 : 1500 * (v + 1)); }
  }
  if (err) throw err;
  const res = await bildSpeichern(img);
  await upd({status: 'fertig', result: res, ms: Date.now() - t0, te: Date.now()});
 } catch (e) {
  await upd({status: 'fehler', err: String(e.message || e).slice(0, 300), ms: Date.now() - t0, te: Date.now()});
 }
});
