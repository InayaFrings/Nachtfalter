/* Käufe in der iPhone-App über Apple (24.12.2026)
   - asStart (aufrufbar): gibt der Person ihre feste Kauf-Kennung (UUID). Die App gibt sie Apple beim Kauf mit (appAccountToken), damit jeder Kauf eindeutig zu einem Konto gehört. Gemerkt in aboAs/<kennung> = {uid}.
   - asClaim (aufrufbar): die App schickt die von Apple unterschriebenen Käufe. Der Server prüft Unterschrift, Zertifikatskette bis zu Apples Wurzelzertifikat, App-Kennung und Konto
     und schreibt dann das Abo nach subs/<uid> (src:'apple') bzw. die Coins ins Wallet (einmal je Kauf, coinBuy/apple_<id>).
   - asNotify (Apple ruft auf, App Store Server Notifications V2): Verlängerung, Kündigung, Ablauf, Erstattung.
     In App Store Connect eintragen: https://europe-west3-nachtfalter-fe3d1.cloudfunctions.net/asNotify (Produktion und Sandbox).
   Sandbox-Käufe (TestFlight, Prüfung durch Apple) gelten auch, bekommen aber lv:false. Es braucht keinen geheimen Schlüssel. */
const functions = require('firebase-functions/v1');
const admin = require('firebase-admin');
const crypto = require('crypto');
const db = admin.firestore();
const {monatVon, nachtrag} = require('./monat');
const EMU = !!process.env.FUNCTIONS_EMULATOR;
const fn = functions.region('europe-west3').runWith({maxInstances: 5, memory: '256MB', timeoutSeconds: 30});
const err = (c, m) => new functions.https.HttpsError(c, m);
const BUNDLE = 'com.noctibat.app';
/* Apple Root CA - G3 (https://www.apple.com/certificateauthority/), SHA-256 */
const ROOT = '63:34:3A:BF:B8:9A:6A:03:EB:B5:7E:9B:3F:5F:A7:BE:7C:4F:5C:75:6F:30:17:B3:A8:C4:88:C3:65:3E:91:79';
const rootOk = f => f === ROOT || (EMU && !!process.env.AS_TEST_ROOT && f === process.env.AS_TEST_ROOT);
/* Produkte wie in App Store Connect (gleich halten mit AS_ID in index.html und Store.swift) */
const SUBS = {}; for (const p of ['plus', 'premium']) for (const [y, cy] of [['month', 'm'], ['year', 'y']]) SUBS[`${BUNDLE}.${p}.${y}`] = {p, cy};
const COINS = {[BUNDLE + '.coins.1000']: {k: 'c1', n: 1000}, [BUNDLE + '.coins.3000']: {k: 'c3', n: 3000}, [BUNDLE + '.coins.6000']: {k: 'c6', n: 6000}};

/* DER-Kennungen von Apple: Endzertifikat zum Unterschreiben von Käufen, Zwischenzertifikat */
const OID_LEAF = Buffer.from('060a2a864886f7636406' + '0b01', 'hex'), OID_INT = Buffer.from('060a2a864886f7636406' + '0201', 'hex');
const b64 = s => Buffer.from(s, 'base64url');
/* Unterschriebene Daten von Apple prüfen und auspacken; wirft bei jedem Zweifel */
function verify(jws){ const P = String(jws || '').split('.'); if (P.length !== 3 || jws.length > 60000) throw new Error('Form');
  const h = JSON.parse(b64(P[0])); if (h.alg !== 'ES256' || !Array.isArray(h.x5c) || h.x5c.length !== 3) throw new Error('Kopf');
  const [leaf, mid, root] = h.x5c.map(c => new crypto.X509Certificate(Buffer.from(c, 'base64')));
  if (!rootOk(root.fingerprint256)) throw new Error('Wurzel');
  if (!mid.ca || leaf.ca || !leaf.checkIssued(mid) || !mid.checkIssued(root) || !leaf.verify(mid.publicKey) || !mid.verify(root.publicKey)) throw new Error('Kette');
  if (!leaf.raw.includes(OID_LEAF) || !mid.raw.includes(OID_INT)) throw new Error('Zweck');
  if (!crypto.verify('sha256', Buffer.from(P[0] + '.' + P[1]), {key: leaf.publicKey, dsaEncoding: 'ieee-p1363'}, b64(P[2]))) throw new Error('Unterschrift');
  const d = JSON.parse(b64(P[1])), t = +d.signedDate || Date.now(); if (t > Date.now() + 3e5) throw new Error('Zeit');
  for (const c of [leaf, mid]) if (t < Date.parse(c.validFrom) || t > Date.parse(c.validTo)) throw new Error('Zertifikat abgelaufen');
  return d; }

/* feste Kennung je Konto: aus der UID abgeleitet, also auf jedem Gerät gleich */
function tokenOf(uid){ const h = crypto.createHash('sha256').update('noctibat-apple:' + uid).digest('hex'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`; }
async function uidOf(tok){ tok = String(tok || '').toLowerCase(); if (!/^[0-9a-f-]{36}$/.test(tok)) return ''; const d = await db.doc('aboAs/' + tok).get(); return d.exists ? d.data().uid || '' : ''; }
const gone = async uid => !!((await db.doc('aboCus/' + uid).get()).data() || {}).del;

/* Abo-Stand schreiben. Ein laufendes Stripe-Abo mit späterem Ende bleibt; ein älterer Stand von Apple überschreibt nie einen neueren. */
async function applySub(uid, t, ri){ const P = SUBS[t.productId]; if (!P || !t.expiresDate) return 'Produkt';
  const grace = ri && +ri.gracePeriodExpiresDate || 0, e = t.revocationDate ? Math.min(+t.revocationDate, +t.expiresDate) : Math.max(+t.expiresDate, grace), on = e > Date.now();
  const ref = db.doc('subs/' + uid), sd = Math.max(+t.signedDate || 0, ri && +ri.signedDate || 0);
  const r = await db.runTransaction(async x => { const [q, w] = await Promise.all([x.get(ref), x.get(db.doc('wallet/' + uid))]), c = q.exists ? q.data() : null;
    if (c && c.src === 'stripe' && c.e > Date.now() && !(on && e > c.e)) return 'stripe';
    if (c && c.src === 'apple' && c.sid === t.originalTransactionId && (c.sd || 0) > sd) return 'alt';
    if (c && c.src === 'apple' && c.sid !== t.originalTransactionId && c.e > Date.now() && c.e >= e) return 'anderes';
    const ce = ri ? ri.autoRenewStatus === 0 : !!(c && c.sid === t.originalTransactionId && c.ce), tri = t.offerType === 1;
    const pb = Math.round(+t.purchaseDate || 0), ps = P.cy === 'y' && on && !tri ? monatVon(pb, +t.expiresDate) : pb; /* Jahresabo: Coins jeden Monat (monat.js) */
    const neu = {sv: 1, ...(c && c.gf ? {gf: c.gf} : {}), p: P.p, e: Math.round(e), ps, pb, src: 'apple', cy: P.cy, ce, st: !on ? 'canceled' : tri ? 'trialing' : grace && grace === e ? 'past_due' : 'active', sid: String(t.originalTransactionId), lv: t.environment === 'Production',
      tu: tri || !!(c && c.tu), te: tri ? Math.round(+t.expiresDate) : (c && c.te) || 0, cr: Math.round(+t.originalPurchaseDate || 0), sd}; if (!t.revocationDate) nachtrag(x, w, c, neu, neu.st !== 'past_due'); /* bei Erstattung nichts */ x.set(ref, neu);
    x.set(db.doc('handles/' + uid), {ab: on ? Math.round(e) : 0, ap: on ? P.p : ''}, {merge: true});
    if (tri) x.set(db.doc('aboCus/' + uid), {tr: Date.now()}, {merge: true}); /* Gratis-Monat gilt auch auf der Website als benutzt */
    return on ? 'neu' : 'aus'; });
  console.log('APPLE Abo', JSON.stringify({uid, p: P.p, env: t.environment, r, e: new Date(e).toISOString()}));
  if (r === 'neu' || r === 'aus') await require('./abo').geschenkSync(uid).catch(x => console.error('APPLE geschenk', x && x.message));
  if (r === 'neu') { try { await require('./abo').refBonus(uid); } catch (x) { console.error('APPLE refBonus', x && x.message); } }
  return r; }
/* Coins gutschreiben, einmal je Kauf; bei Erstattung wieder abziehen (nie unter 0) */
async function applyCoins(uid, t){ const C = COINS[t.productId]; if (!C) return 'Produkt'; const n = C.n * Math.max(1, Math.min(10, +t.quantity || 1));
  const mark = db.doc('coinBuy/apple_' + t.transactionId), wref = db.doc('wallet/' + uid);
  const r = await db.runTransaction(async x => { const [m, w] = await Promise.all([x.get(mark), x.get(wref)]);
    if (t.revocationDate) { if (!m.exists || m.data().rf) return 'schon'; if (w.exists) x.update(wref, {c: Math.max(0, (w.data().c || 0) - m.data().n), op: {t: 'coinrf', n: m.data().n}}); x.update(mark, {rf: Date.now()}); return 'erstattet'; }
    if (m.exists) return 'schon'; if (!w.exists) throw err('failed-precondition', 'Öffne einmal den Shop, dann kommen deine Coins an.');
    x.update(wref, {c: (w.data().c || 0) + n, op: {t: 'coinbuy', n, k: C.k}}); x.set(mark, {uid, k: C.k, n, src: 'apple', lv: t.environment === 'Production', pr: +t.price || 0, cu: t.currency || '', ts: Date.now()}); return 'neu'; });
  console.log('APPLE Coins', JSON.stringify({uid, n, env: t.environment, r})); return r; }

exports.asStart = fn.https.onCall(async (data, ctx) => { require('./bestaetigt')(ctx); const uid = ctx.auth && ctx.auth.uid; if (!uid) throw err('unauthenticated', 'Bitte melde dich an.');
  const s = await db.doc('subs/' + uid).get(), c = s.exists ? s.data() : null, tok = tokenOf(uid);
  await db.doc('aboAs/' + tok).set({uid}, {merge: true});
  return {token: tok, stripe: !!(c && c.src === 'stripe' && c.e > Date.now())}; });

exports.asClaim = fn.https.onCall(async (data, ctx) => { const uid = ctx.auth && ctx.auth.uid; if (!uid) throw err('unauthenticated', 'Bitte melde dich an.');
  const L = (Array.isArray(data && data.jws) ? data.jws : []).slice(0, 20), out = [];
  for (const j of L) { let t; try { t = verify(j); if (t.bundleId !== BUNDLE) throw new Error('App'); } catch (e) { console.warn('APPLE abgelehnt', uid, e.message); out.push({ok: false, why: 'ungueltig'}); continue; }
    const id = String(t.transactionId); let own = await uidOf(t.appAccountToken);
    const tk = String(t.appAccountToken || '').toLowerCase(); if ((!own || await gone(own)) && /^[0-9a-f-]{36}$/.test(tk) && SUBS[t.productId]) { await db.doc('aboAs/' + tk).set({uid}); own = uid; } /* altes Konto gelöscht: das Abo geht ans neue */
    if (own !== uid) { out.push({ok: false, id, why: 'konto'}); continue; }
    const r = SUBS[t.productId] ? await applySub(uid, t) : await applyCoins(uid, t); out.push({ok: r !== 'Produkt', id, r}); }
  return {out}; });

exports.asNotify = fn.https.onRequest(async (req, res) => { if (req.method !== 'POST') { res.status(405).send('POST'); return; }
  let n, t = null, ri = null; try { n = verify(req.body && req.body.signedPayload); const d = n.data || {}; if (d.bundleId && d.bundleId !== BUNDLE) throw new Error('App'); if (d.signedTransactionInfo) t = verify(d.signedTransactionInfo); if (d.signedRenewalInfo) ri = verify(d.signedRenewalInfo); if (t && t.bundleId !== BUNDLE) throw new Error('App'); }
  catch (e) { console.warn('APPLE Meldung abgelehnt', e.message); res.status(400).send('ungültig'); return; }
  try { const uid = t ? await uidOf(t.appAccountToken) : ''; console.log('APPLE Meldung', n.notificationType, n.subtype || '', uid || '-');
    if (uid && !(await gone(uid))) { if (SUBS[t.productId]) await applySub(uid, t, ri); else await applyCoins(uid, t); }
    res.json({ok: true}); }
  catch (e) { console.error('APPLE Meldung', e); res.status(500).send('Fehler'); } });
