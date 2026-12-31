/* Noctibat: Push-Mitteilungen (Inaya, 2026-10-14)
   Läuft als Firebase Cloud Functions (braucht den Blaze-Tarif). Verschickt Mitteilungen über Firebase Cloud Messaging an die Geräte,
   deren Schlüssel unter data/users/<uid>/nf-push gespeichert sind (nur die Person selbst kann dort schreiben).
   - Anrufe: rings/<uid>/r/<id> neu → „Anna ruft an“
   - Nachrichten: chats/<cid>/m/<id> neu → an alle anderen Mitglieder, außer wer gerade online ist. Verschlüsselte Chats: nur „Neue Nachricht“, nie Inhalt.
   - Gästebuch: chats/wall_<uid>/m/<id> neu → an die Person, der das Gästebuch gehört
   - Freundschaftsanfragen: friends/<uid> geändert → an neu hinzugefügte Personen */
const functions = require('firebase-functions/v1');
const admin = require('firebase-admin');
admin.initializeApp();
const db = admin.firestore();
const apns = require('./apns'); // iPhone-App (24.12.2026)
const REGION = 'europe-west3'; // Frankfurt
const SITE = 'https://www.noctibat.com/';
const DRY = process.env.NF_PUSH_DRY === '1' || !!process.env.FUNCTIONS_EMULATOR; // lokal testen: nur protokollieren, nichts verschicken
const fn = functions.region(REGION).runWith({maxInstances: 5, memory: '256MB', timeoutSeconds: 30, secrets: ['APNS_KEY']});

/* Blockiert (v1511): sperren/<wer>_<wen>. Wer jemanden blockiert hat, bekommt von dieser Person keine Mitteilung. In Gruppen gilt das nicht (v1512). */
async function sperrt(wer, wen){ if (!wer || !wen || /\//.test(wer + wen)) return false; try { const s = await db.doc('sperren/' + wer + '_' + wen).get(); if (!s.exists) return false; const o = await db.doc('site/owner').get(); /* v1723: wer Noctibat betreibt, lässt sich nicht blockieren */ return !(o.exists && o.data().uid === wen); } catch (e) { console.error('sperren', e.message); return false; } }

async function nameOf(uid){
  try { const h = await db.doc('handles/' + uid).get(); if (h.exists && h.data().n) return h.data().n; } catch {}
  try { const p = await db.doc('profiles/' + uid).get(); if (p.exists && p.data().name) return p.data().name; } catch {}
  return 'Jemand';
}
// Wer die App gerade offen hat, bekommt keine Mitteilung (sieht es ja schon)
async function onlineOf(uids){
  const on = new Set(); if (!uids.length) return on; const now = Date.now();
  for (let i = 0; i < uids.length; i += 30) {
    try { const q = await db.collection('presence/lobby/p').where('by', 'in', uids.slice(i, i + 30)).get();
      q.docs.forEach(d => { const x = d.data(); if (now - (+x.t || 0) < 300000) on.add(x.by); }); } catch {}
  }
  return on;
}
// Texte in der Sprache der Person (lang aus nf-push, von der App gesetzt; Inaya 2026-10-15). msg darf eine Funktion t => {...} sein.
const TXT = {
  de: {calls: w => `${w} ruft an`, video: 'Videoanruf', call: 'Anruf', inGrp: n => ` in „${n}“`, tapAnswer: ' · tippen zum Annehmen', group: 'Gruppe', gb: w => `${w} hat dir ins Gästebuch geschrieben`,
    newMsg: 'Neue Nachricht', voice: '🎤 Sprachnachricht', music: '🎵 Musik', photo: '📷 Foto', clip: '🎬 Video', sticker: 'Sticker', gif: 'GIF', post: '🖼 Beitrag', story: '📖 Story',
    accepted: w => `${w} hat deine Freundschaftsanfrage angenommen`, request: w => `${w} möchte mit dir befreundet sein`, someone: 'Jemand'},
  en: {calls: w => `${w} is calling`, video: 'Video call', call: 'Call', inGrp: n => ` in “${n}”`, tapAnswer: ' · tap to answer', group: 'Group', gb: w => `${w} wrote in your guestbook`,
    newMsg: 'New message', voice: '🎤 Voice message', music: '🎵 Music', photo: '📷 Photo', clip: '🎬 Video', sticker: 'Sticker', gif: 'GIF', post: '🖼 Post', story: '📖 Story',
    accepted: w => `${w} accepted your friend request`, request: w => `${w} wants to be friends with you`, someone: 'Someone'}};
/* v1078 (Inaya: ein Gästebuch-Eintrag kam 4-mal): jede Sache nur EINMAL je Person melden.
   1) Merker pushSent/<sache>~<uid> (create schlägt fehl, wenn es ihn schon gibt): hilft gegen Wiederholungen der Function und doppelt eingespielte Functions.
   2) Geräte-Schlüssel entdoppeln: gleicher Schlüssel nur einmal, je Gerät (d = Geräte-Kennung aus der App) nur der neueste,
      Schlüssel, deren Gerät seit 30 Tagen nicht mehr in Noctibat war (s bzw. ts), bekommen nichts mehr. */
const STALE = 30 * 86400000;
async function onceFor(key, uid){ if (!key) return true;
  const id = (String(key) + '~' + uid).replace(/[\/]/g, '_').slice(0, 900);
  try { await db.doc('pushSent/' + id).create({ts: Date.now()}); } catch (e) { if (e.code === 6 || /already exists/i.test(e.message || '')) return false; }
  if (Math.random() < 0.02) db.collection('pushSent').where('ts', '<', Date.now() - 3 * 86400000).limit(200).get().then(q => Promise.all(q.docs.map(x => x.ref.delete()))).catch(() => {}); // aufräumen
  return true; }
function pickToks(tokens){ const now = Date.now(), byT = new Map();
  for (const [id, v] of Object.entries(tokens || {})) { if (!v || !v.t) continue; const seen = +v.s || +v.ts || 0; if (seen && now - seen > STALE) continue;
    const o = byT.get(v.t); if (!o || seen > o.seen) byT.set(v.t, {id, v, seen}); }
  const byD = new Map(), out = [];
  for (const e of byT.values()) { if (!e.v.d) { out.push(e); continue; } const o = byD.get(e.v.d); if (!o || e.seen > o.seen) byD.set(e.v.d, e); }
  return out.concat([...byD.values()]).map(e => [e.id, e.v]); }
async function sendTo(uid, pref, msg, key){
  const ref = db.doc(`data/users/${uid}/nf-push`), d = await ref.get(); if (!d.exists) return;
  const x = d.data() || {}, prefs = x.prefs || {}; if (prefs[pref] === false) return;
  if (typeof msg === 'function') msg = msg(TXT[x.lang] || TXT.de);
  const toks = pickToks(x.tokens); if (!toks.length) return;
  if (!(await onceFor(key, uid))) { console.log('PUSH doppelt, übersprungen', key, uid); return; }
  const data = {title: String(msg.title || 'Noctibat').slice(0, 120), body: String(msg.body || '').slice(0, 240), link: msg.link || SITE, tag: msg.tag || '', kind: msg.kind || '', eid: String(key || '').slice(0, 200)};
  if (DRY) { console.log('PUSH', JSON.stringify({to: uid, pref, n: toks.length, ...data})); return; }
  /* iPhone-App über Apple (apns.js), alles andere wie bisher über Firebase */
  const ap = toks.filter(([, v]) => apns.isApns(v.t)), web = toks.filter(([, v]) => !apns.isApns(v.t)), dead = {}, weg = id => { dead['tokens.' + id] = admin.firestore.FieldValue.delete(); };
  await Promise.all([ap.length && apns.send(ap.map(([id, v]) => [id, v.t]), data, msg.ttl).then(L => L.forEach(weg)).catch(e => console.error('APNS', e.message)), web.length && webSend()]);
  if (Object.keys(dead).length) await ref.update(dead).catch(() => {});
  async function webSend(){ const r = await admin.messaging().sendEachForMulticast({tokens: web.map(([, v]) => v.t), data,
    webpush: {headers: {Urgency: msg.kind === 'call' ? 'high' : 'normal', TTL: String(msg.ttl || 86400)}, fcmOptions: {link: data.link}}});
  // abgelaufene Geräte-Schlüssel entfernen
  r.responses.forEach((s, i) => { const c = s.error?.code || ''; if (!s.success && /registration-token-not-registered|invalid-registration-token|invalid-argument/.test(c)) weg(web[i][0]); }); }
}

exports.pushCall = fn.firestore.document('rings/{uid}/r/{rid}').onCreate(async (snap, ctx) => {
  const r = snap.data() || {}; if (!r.from || !r.cid) return;
  if (/^dm_/.test(r.cid) && await sperrt(ctx.params.uid, r.from)) return;
  const [who, chat] = await Promise.all([nameOf(r.from), db.doc('chats/' + r.cid).get()]);
  const c = chat.exists ? chat.data() : {};
  await sendTo(ctx.params.uid, 'calls', T => ({kind: 'call', ttl: 45, tag: 'call-' + ctx.params.rid,
    title: T.calls(who), body: (r.kind === 'video' ? T.video : T.call) + (c.group ? T.inGrp(c.name || T.group) : '') + T.tapAnswer,
    link: SITE + '?c=' + encodeURIComponent(r.cid)}), 'r_' + ctx.params.uid + '_' + ctx.params.rid);
});

exports.pushMsg = fn.firestore.document('chats/{cid}/m/{mid}').onCreate(async (snap, ctx) => {
  const m = snap.data() || {}, cid = ctx.params.cid, mid = ctx.params.mid;
  if (!m.from || mid.startsWith('r_') || m.kind === 'react' || /^(zimmer_|pimg_)/.test(cid)) return; // Reaktionen, Zimmer, Bilder: keine Mitteilung
  if (Date.now() - (+m.ts || Date.now()) > 600000) return; // alte Nachrichten (z. B. Verlauf übertragen) nicht melden
  const who = await nameOf(m.from);
  if (cid.startsWith('wall_')) { const owner = cid.slice(5); if (owner === m.from || await sperrt(owner, m.from)) return;
    if ((await onlineOf([owner])).has(owner)) return; // App offen: steht schon in der Glocke (v1078)
    return sendTo(owner, 'gb', T => ({tag: 'gb-' + owner, title: T.gb(who), body: String(m.text || '').slice(0, 140), link: SITE + '?p=' + encodeURIComponent(owner) + '&gb=' + encodeURIComponent(mid)}), 'm_' + cid + '_' + mid); }
  const chat = await db.doc('chats/' + cid).get(); if (!chat.exists) return;
  const c = chat.data(), to = (c.members || []).filter(u => u && u !== m.from); if (!to.length) return;
  const on = await onlineOf(to);
  const what = T => m.e2e ? T.newMsg // verschlüsselt: der Server kennt den Inhalt nicht
    : m.text ? String(m.text).slice(0, 140) : m.audio?.voice ? T.voice : m.audio ? T.music : m.img ? T.photo : m.clip ? T.clip : m.stk ? T.sticker : m.gif ? T.gif : m.post ? T.post : m.story ? T.story : T.newMsg;
  const title = T => c.group ? who + T.inGrp(c.name || T.group) : who;
  await Promise.all(to.filter(u => !on.has(u)).map(async u => !c.group && await sperrt(u, m.from) ? null : sendTo(u, 'msgs', T => ({tag: 'chat-' + cid, title: title(T), body: what(T), link: SITE + '?c=' + encodeURIComponent(cid) + '&m=' + encodeURIComponent(mid)}), 'm_' + cid + '_' + mid).catch(e => console.error('push', u, e.message))));
});

exports.pushFriend = fn.firestore.document('friends/{uid}').onWrite(async (ch, ctx) => {
  const before = new Set((ch.before.exists && ch.before.data().list) || []), after = (ch.after.exists && ch.after.data().list) || [];
  const added = after.filter(u => !before.has(u) && u !== ctx.params.uid); if (!added.length) return;
  const who = await nameOf(ctx.params.uid);
  for (const u of added.slice(0, 10)) { if (await sperrt(u, ctx.params.uid)) continue;
    const theirs = await db.doc('friends/' + u).get(); const mutual = theirs.exists && (theirs.data().list || []).includes(ctx.params.uid);
    await sendTo(u, 'friends', T => ({tag: 'fr-' + ctx.params.uid, title: mutual ? T.accepted(who) : T.request(who), body: '', link: SITE + '?p=' + encodeURIComponent(ctx.params.uid) + (mutual ? '' : '&fr=1')}), 'f_' + ctx.params.uid + '_' + u + '_' + (mutual ? 'a' : 'q') + '_' + new Date().toISOString().slice(0, 10)).catch(() => {});
  }
});

/* v932: Abo über Stripe (aboCheckout, aboWebhook, aboCancel, aboResume) */
{ const {refBonus, geschenkSync, ...abo} = require("./abo"); Object.assign(exports, abo); }
Object.assign(exports, require("./apple")); // Käufe in der iPhone-App (24.12.2026)
Object.assign(exports, require("./mails")); // E-Mails im Noctibat-Design (24.12.2026)

/* 2026-12-26: zentrale Inhalts-Prüfung (Texte, Namen, Links) */
{ const {_test, ...pr} = require("./pruef"); Object.assign(exports, pr); }
