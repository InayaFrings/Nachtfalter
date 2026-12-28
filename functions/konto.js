/* Konto löschen (24.12.2026, für App Store und Play Store)
   - accountDelete (aufrufbar aus der App): kündigt zuerst alle laufenden Stripe-Abos SOFORT (vorher lief ein Abo nach dem Löschen weiter und wurde weiter abgebucht),
     löscht dann alle Daten des Kontos und zuletzt die Anmeldung. Klappt das Kündigen nicht, wird nichts gelöscht und die App zeigt einen Fehler.
   - Mit {uid} darf nur die Owner aufrufen (Konto entfernen): dann werden nur die Abos beendet, den Rest macht die App wie bisher.
   - Es bleibt, was die Datenschutzerklärung nennt: Nachrichten und Kommentare bei anderen Personen, Nachweise zu Käufen (aboLog, coinBuy) und Meldungen.
   - aboCus/<uid> = {del: Zeit} bleibt als Merker, damit ein spätes Stripe-Ereignis das gelöschte Konto nicht wieder anlegt (writeSub in abo.js). */
const admin = require('firebase-admin');
const db = admin.firestore();
const {FieldPath, FieldValue: FV} = require('firebase-admin/firestore');

/* Alle Abos einer Person beenden und offene Bezahlseiten schließen. Wirft, wenn ein Abo nicht beendet werden konnte. */
const ENDED = ['canceled', 'incomplete_expired'];
async function stopBilling(S, cusIds, uid){ let n = 0;
  for (const cus of cusIds) {
    const open = await S.checkout.sessions.list({customer: cus, status: 'open', limit: 100});
    for (const s of open.data || []) await S.checkout.sessions.expire(s.id).catch(e => console.warn('KONTO session', e && e.message));
    const subs = await S.subscriptions.list({customer: cus, status: 'all', limit: 100});
    for (const s of subs.data || []) { if (ENDED.includes(s.status) || (s.metadata || {}).uid !== uid) continue; await S.subscriptions.cancel(s.id); n++; }
  }
  return n; }

/* IDs der eigenen Beiträge und Storys (für Likes, Kommentare, Aufrufe darunter) */
function ownIds(p){ const ids = l => (Array.isArray(l) ? l : []).map(x => x && x.id).filter(x => typeof x === 'string' && x && !x.includes('/'));
  return {posts: ids(p.posts), stories: [...ids(p.stories), ...(Array.isArray(p.hl) ? p.hl : []).flatMap(h => ids(h && h.items))]}; }

async function delQuery(q){ const r = await q.get(); let n = 0; for (let i = 0; i < r.docs.length; i += 400) { const b = db.batch(); r.docs.slice(i, i + 400).forEach(d => { b.delete(d.ref); n++; }); await b.commit(); } return n; }

async function wipe(uid){ const col = p => db.recursiveDelete(db.collection(p)), doc = p => db.recursiveDelete(db.doc(p));
  const [ps, hs] = await Promise.all([db.doc('profiles/' + uid).get(), db.doc('handles/' + uid).get()]);
  const own = ownIds(ps.data() || {}), h = (hs.data() || {}).h || (ps.data() || {}).handle || '';
  const jobs = [col('data/users/' + uid), doc('friends/' + uid), doc('wallet/' + uid), doc('pets/' + uid), doc('subs/' + uid), delQuery(db.collection('aboAs').where('uid', '==', uid)), delQuery(db.collection('mod').where('uid', '==', uid)), delQuery(db.collection('sperren').where('by', '==', uid)), delQuery(db.collection('sperren').where('an', '==', uid)), doc('auszeit/' + uid), doc('rings/' + uid),
    /* v1615: Geschenke, Trinkgeld und Paket-Käufe: alles an dieses Konto, vom Konto selbst nur schon Abgeholtes (Offenes gehört der anderen Person) */
    doc('members/' + uid), ...['gifts', 'tips', 'stksale'].flatMap(k => [delQuery(db.collection(k).where('to', '==', uid)), db.collection(k).where('from', '==', uid).get().then(q => Promise.all(q.docs.filter(d => d.data().st === 'taken').map(d => d.ref.delete())))]),
    doc('presence/lastseen/p/' + uid), delQuery(db.collection('presence/lobby/p').where('by', '==', uid)), doc('refd/' + uid), doc('refc/' + uid),
    ...['wall', 'zimmer', 'pimg', 'ment', 'pv', 'fan'].map(k => doc('chats/' + k + '_' + uid)),
    ...own.posts.flatMap(i => ['pi', 'pvw'].map(k => doc('chats/' + k + '_' + uid + '_' + i))),
    ...own.stories.flatMap(i => ['sl', 'ssh', 'sc', 'scl', 'sv', 'sq'].map(k => doc('chats/' + k + '_' + uid + '_' + i))),
    /* v1260: verschenktes Plus endet mit dem Konto, das es schenkt; war dieses Konto beschenkt, wird der Platz wieder frei */
    db.collection('subs').where('by', '==', uid).get().then(q => Promise.all(q.docs.filter(d => d.data().src === 'gift').map(d => Promise.all([d.ref.update({e: Date.now(), st: 'canceled'}), db.doc('handles/' + d.id).set({ab: 0, ap: ''}, {merge: true})])))),
    db.collection('subs').where('gf.u', '==', uid).get().then(q => Promise.all(q.docs.map(d => d.ref.update({gf: {u: '', ts: 0}})))),
    /* aus fremden Freundeslisten und Gruppen heraus */
    db.collection('friends').where('list', 'array-contains', uid).get().then(q => Promise.all(q.docs.map(d => d.ref.update(new FieldPath('list'), FV.arrayRemove(uid), new FieldPath('rq', uid), FV.delete())))),
    db.collection('chats').where('members', 'array-contains', uid).get().then(q => Promise.all(q.docs.filter(d => d.data().group).map(d => d.ref.update({members: FV.arrayRemove(uid), admins: FV.arrayRemove(uid)})))),
    /* eigene Sticker-Pakete aus dem Laden: gesperrt statt gelöscht, Käuferinnen und Käufer behalten ihre Sticker */
    db.collection('stkshop').where('by', '==', uid).get().then(q => Promise.all(q.docs.map(d => d.ref.update({off: true})))),
    db.doc('site/musicians').get().then(d => d.exists && d.data().v && d.data().v[uid] ? d.ref.update(new FieldPath('v', uid), FV.delete()) : null)];
  if (h && !String(h).includes('/')) jobs.push(db.doc('logins/' + h).get().then(d => d.exists && d.data().uid === uid ? d.ref.delete() : null));
  const r = await Promise.allSettled(jobs), bad = r.filter(x => x.status === 'rejected');
  bad.forEach(x => console.error('KONTO wipe', x.reason && x.reason.message));
  /* Profil und Name zuletzt: ein zweiter Versuch braucht daraus noch die IDs der Beiträge und den Nutzernamen */
  if (!bad.length) await Promise.all([doc('profiles/' + uid), doc('handles/' + uid)]);
  return bad.length; }

module.exports = {stopBilling, wipe, ownIds};
