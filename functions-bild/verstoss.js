/* Kopie von functions/verstoss.js, nicht von Hand ändern (werkzeug/pruef/bau.mjs) */
/* Noctibat: Verstoß festhalten, Hinweis an die Person, Auszeit bei Wiederholung (26.12.2026).
   Gehört zu pruef.js (Texte, Links) und functions-bild (Bilder, Videos). Dort liegt eine Kopie, geschrieben von werkzeug/pruef/bau.mjs. */
'use strict';
const crypto = require('crypto'), admin = require('firebase-admin'); const db = admin.firestore(), TAG = 86400e3, AB = 180 * TAG;
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 40);
/* ---------- Verstoß festhalten, Hinweis, Wiederholung ---------- */
let OWN = null, OWNT = 0; async function ownerUid(){ if (!OWN || Date.now() - OWNT > 6e5) { try { OWN = (await db.doc('site/owner').get()).data()?.uid || null; OWNT = Date.now(); } catch {} } return OWN; }
const okHash = (w, t) => hash(w + '|' + String(t).toLowerCase().replace(/\s+/g, ' ').trim());
async function erlaubt(w, t){ try { return (await db.doc('modok/' + okHash(w, t)).get()).exists; } catch { return false; } } /* von der Owner freigegeben */
const GRUND_AZ = {kind:'nackt', sex:'nackt', hass:'hass', drohung:'gewalt', betrug:'betrug', link:'link', linkunklar:'link', gewalt:'gewalt', selbst:'gewalt', waffe:'gewalt'};
async function verstoss(uid, x){ const id = hash([uid, x.w, x.k || '', x.q].join('|')).slice(0, 24), ref = db.doc('mod/' + id), ts = Date.now();
  if ((await ref.get()).exists) return id; /* derselbe Inhalt nochmal (z. B. alter Stand vom Gerät) zählt nur einmal */
  await ref.set({uid, w:x.w, k:x.k || '', st:x.st, g:x.g, q:String(x.q || '').slice(0, 200), h:okHash(x.w, x.q), ts, ab:ts + AB, s:'offen', ...(x.b ? {b:x.b} : {}), ...(x.alt ? {alt:1} : {})});
  if (x.alt) { await db.doc('data/users/' + uid + '/nf-mod').set({l:{[id]:{w:x.w, g:x.g, st:x.st, ts, s:'offen'}}}, {merge:true}); return id; } /* Inhalte von früher: Hinweis ja, aber nie eine Auszeit */
  await db.doc('data/users/' + uid + '/nf-mod').set({l:{[id]:{w:x.w, g:x.g, st:x.st, ts, s:'offen', ...(['profil', 'link'].includes(x.w) ? {f:x.k} : {})}}}, {merge:true});
  const n = (await db.collection('mod').where('uid', '==', uid).limit(100).get()).docs.map(d => d.data()).filter(d => d.s !== 'ok' && d.g !== 'linkunklar' && !d.alt);
  const woche = n.filter(d => ts - d.ts < 7 * TAG), schwer = woche.filter(d => d.st >= 4).length, tage = x.st >= 5 || schwer >= 2 || woche.length >= 5 ? 3 : 0; /* mehr entscheidet nur ein Mensch (Owner-Bereich) */
  if (tage) { const a = db.doc('auszeit/' + uid), d = await a.get(); if (!d.exists || d.data().bis < ts + tage * TAG - 6e4) await a.set({bis:ts + tage * TAG, g:[...new Set(woche.map(y => GRUND_AZ[y.g] || 'anders'))].slice(0, 5), ts}); }
  const alt = await db.collection('mod').where('ab', '<', ts).limit(20).get(); await Promise.all(alt.docs.map(d => d.ref.delete())); /* Aufbewahrung: 180 Tage */
  console.log('PRUEF', x.w, x.g, x.st); return id; }

module.exports = {verstoss, erlaubt, okHash, ownerUid, hash, TAG};
