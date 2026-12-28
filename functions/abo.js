/* Noctibat-Abo über Stripe (v932)
   - aboCheckout (aufrufbar aus der App): startet eine Stripe-Bezahlseite für Plus oder Premium, monatlich oder jährlich.
     Unter 18 nur mit E-Mail-Adresse und Zustimmung eines Elternteils (die Eltern bezahlen, die Rechnung geht an sie).
     Ohne ausdrückliche Zustimmung zum sofortigen Start (Widerrufsrecht erlischt) geht nichts los. Jede Zustimmung wird in aboLog protokolliert.
   - aboWebhook (Stripe ruft auf): schreibt den Abo-Status nach subs/<uid> = {p, e, ps, src:'stripe', cy, ce, st, sid, cus}.
     Nur dieser Weg (Admin-SDK) darf subs schreiben, die Firestore-Regeln lassen sonst nur Inayas Test-Abo zu.
   - aboCancel / aboResume (aufrufbar): kündigt zum Ende des bezahlten Zeitraums bzw. nimmt die Kündigung zurück.
   - v1010: Erster Monat gratis (TRIAL_DAYS), einmal je Person: nicht, wenn es schon ein Live-Abo gab (subs/<uid> mit lv) oder aboCus/<uid>.tr gesetzt ist.
     Stripe verlangt trotzdem eine Zahlungsart; ohne Kündigung startet danach automatisch das bezahlte Abo. handles/<uid>.ab/ap schreibt der Webhook mit,
     damit andere Abo-Gestaltung sofort richtig sehen (auch bei Verlängerung oder Ablauf, wenn die App der Person zu ist).
   - v936: Abo-Werbebonus (refBonus, 500 Coins) und Sound-Bonus (sndBonus, 5 Coins je Benutzung, höchstens 300 am Tag), beides nur für Abonnenten.
   Einrichten (einmal, braucht ein Stripe-Konto eines Erwachsenen):
     firebase functions:secrets:set STRIPE_SECRET   (Geheimschlüssel sk_live_… bzw. zum Testen sk_test_…)
     firebase functions:secrets:set STRIPE_WHSEC    (Signatur-Geheimnis des Webhooks whsec_…)
     Webhook in Stripe: https://europe-west3-<projekt>.cloudfunctions.net/aboWebhook, Ereignisse customer.subscription.created/updated/deleted
   - v1018: Nocti-Coins kaufen (coinCheckout, einmalige Zahlung, COINS). Der Webhook schreibt die Coins bei checkout.session.completed bzw.
     checkout.session.async_payment_succeeded gut (einmal je Bezahlung, gemerkt in coinBuy/<session>). Diese zwei Ereignisse im Stripe-Webhook zusätzlich auswählen.
     Schneller zur Bezahlseite: {warm:1} weckt die Funktion schon beim Öffnen der Abo-Karte (kein Kaltstart beim Antippen), Abfragen laufen parallel.
   Lokal im Emulator ohne STRIPE_SECRET: aboCheckout gibt nur eine Test-Adresse zurück (DRY). */
const functions = require('firebase-functions/v1');
const admin = require('firebase-admin');
const db = admin.firestore();
const REGION = 'europe-west3';
const SITE = 'https://www.noctibat.com/';
const EMU = !!process.env.FUNCTIONS_EMULATOR;
const SECRETS = EMU ? [] : ['STRIPE_SECRET', 'STRIPE_WHSEC'];
const fn = functions.region(REGION).runWith({maxInstances: 5, memory: '256MB', timeoutSeconds: 30, secrets: SECRETS});

/* Preise in Cent, wie in der App (ABO_P). Bei Änderung beide Stellen anpassen. */
const PLANS = {plus: {n: 'Noctibat Plus', m: 99, y: 999}, premium: {n: 'Noctibat Premium', m: 399, y: 3999}};
const TRIAL_DAYS = 30;
/* v1018: Coin-Pakete (wie COIN_P in der App) */
const COINS = {c1: {n: 1000, ct: 99}, c3: {n: 3000, ct: 199}, c6: {n: 6000, ct: 299}};
const MAIL_RX = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i;

let STRIPE = null;
function stripe(){ const k = process.env.STRIPE_SECRET; if (!k) return null; if (!STRIPE) STRIPE = require('stripe')(k, {httpAgent: new (require('https').Agent)({keepAlive: true}), timeout: 20000, maxNetworkRetries: 1}); return STRIPE; } /* v1021: Verbindung offen halten */
/* v1021 (Inaya: Bezahlseite lädt ewig): Aufwecken öffnet schon die Verbindungen zu Firestore und Stripe (vorher dauerte der erste echte Aufruf trotzdem über 5 s) */
async function warmUp(uid){ const S = stripe(), t = Date.now(); await Promise.all([uid ? db.doc('aboCus/' + uid).get().catch(() => null) : db.doc('site/owner').get().catch(() => null), S ? S.customers.list({limit: 1}).catch(() => null) : null]); console.log('WARM', Date.now() - t, 'ms'); return {ok: true}; }
const err = (code, msg) => new functions.https.HttpsError(code, msg);
/* Live- oder Testschlüssel? Kunden und Abos aus der Sandbox gelten im Live-Betrieb nicht (und umgekehrt). Alte Einträge ohne lv stammen aus der Sandbox. */
const LIVE = () => /^(sk|rk)_live_/.test(process.env.STRIPE_SECRET || '');
const sameMode = d => !!(d && d.lv) === LIVE();

/* Alter aus dem Geburtsdatum im Profil (bd = JJJJ-MM-TT); ohne Datum gilt die Person als minderjährig */
function ageOf(bd){ const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(bd || '')); if (!m) return 0;
  const now = new Date(), a = now.getFullYear() - +m[1]; return now.getMonth() + 1 < +m[2] || (now.getMonth() + 1 === +m[2] && now.getDate() < +m[3]) ? a - 1 : a; }
const {monatVon, nachtrag} = require('./monat');
async function birthOf(uid){ try { const q = await db.collection('profiles').where(admin.firestore.FieldPath.documentId(), '==', uid).select('bd').get(); return q.empty ? '' : q.docs[0].get('bd') || ''; } catch { return ''; } } /* v1018: nur bd lesen, Profile sind bis 240 KB groß */

/* Laufzeit aus dem Stripe-Abo (neuere API-Versionen haben sie an den Positionen) */
function periodOf(sub){ const it = sub.items && sub.items.data && sub.items.data[0] || {};
  return {s: (it.current_period_start || sub.current_period_start || 0) * 1000, e: (it.current_period_end || sub.current_period_end || 0) * 1000,
    cy: (it.price && it.price.recurring && it.price.recurring.interval) === 'year' ? 'y' : 'm'}; }

/* Status nach subs/<uid>. Nur aktive bzw. zahlende Abos haben ein Ablaufdatum in der Zukunft. */
/* v1034: Bestes Abo einer Person. Stripe-Ereignisse kommen nicht immer der Reihe nach, und eine Person kann mehrere Abos haben (z. B. abgebrochene Bezahlseite = incomplete,
   altes gekündigtes Abo). Vorher schrieb jedes Ereignis blind sein eigenes Abo nach subs/<uid>, ein spätes oder fremdes Ereignis setzte ein laufendes Abo auf abgelaufen (Abzeichen und Funktionen weg).
   Jetzt fragt der Server Stripe nach allen Abos des Kunden mit dieser uid: ein laufendes (active, trialing, past_due) mit dem spätesten Ende gewinnt, sonst das neueste. */
const LIVE_ST = ['active', 'trialing', 'past_due'];
async function bestSub(S, cus, uid, fb){ if (!S || !cus) return fb; try { const r = await S.subscriptions.list({customer: cus, status: 'all', limit: 20});
    const all = (r.data || []).filter(x => (x.metadata || {}).uid === uid && PLANS[(x.metadata || {}).p]); if (!all.length) return fb;
    const lv = all.filter(x => LIVE_ST.includes(x.status)).sort((a, b) => periodOf(b).e - periodOf(a).e);
    return lv[0] || all.sort((a, b) => (b.created || 0) - (a.created || 0))[0]; } catch (e) { console.error('ABO bestSub', e && e.message); return fb; } }
/* v1260: Die Monats-Coins schreibt der Server gut, und zwar erst, wenn die Rechnung wirklich bezahlt ist. Bei einer Verlängerung (und am Ende des Gratis-Monats) steht das Abo schon auf active,
   die Zahlung kommt aber erst etwa eine Stunde später. Ist sie noch offen, holt die App die Coins beim nächsten Öffnen über aboRefresh {m: 1} (neuerMonat). */
async function bezahlt(sub){ if (!sub) return false; if (sub.status === 'trialing') return true; if (sub.status !== 'active') return false; let inv = sub.latest_invoice; if (!inv) return false;
  try { if (typeof inv === 'string') { const S = stripe(); if (!S) return false; inv = await S.invoices.retrieve(inv); } return inv.status === 'paid'; } catch (e) { console.error('ABO Rechnung', e && e.message); return false; } }
async function writeSub(sub0, best = true){ const md0 = sub0.metadata || {}; if (!md0.uid || !PLANS[md0.p]) { console.warn('Abo ohne uid/p', sub0.id); return; }
  if (((await db.doc('aboCus/' + md0.uid).get()).data() || {}).del) { console.log('ABO Konto gelöscht', md0.uid, sub0.id); return; } /* 24.12.2026: spätes Ereignis nach dem Löschen legt nichts wieder an */
  const sub = best ? await bestSub(stripe(), String(sub0.customer || ''), md0.uid, sub0) : sub0;
  if (sub.id !== sub0.id) console.log('ABO best', JSON.stringify({ev: sub0.id, st: sub0.status, best: sub.id, bst: sub.status}));
  const md = sub.metadata || {}, uid = md.uid, p = md.p;
  const per = periodOf(sub), live = ['active', 'trialing', 'past_due'].includes(sub.status);
  const e = live ? per.e : Math.min(per.e || Date.now(), (sub.ended_at || sub.canceled_at || Date.now() / 1000) * 1000);
  const tri = sub.status === 'trialing' || !!sub.trial_end;
  /* Gratis-Monat nur einmal je Konto: hat schon ein anderes Abo den Gratis-Monat bekommen (z. B. zwei Bezahlseiten gleichzeitig geöffnet), startet dieses sofort bezahlt */
  if (sub.status === 'trialing') { const kref = db.doc('aboCus/' + uid), kd = (await kref.get()).data() || {};
    if (kd.tr && kd.trs && kd.trs !== sub.id) { const S = stripe(); if (S) { console.warn('ABO zweiter Gratis-Monat', uid, sub.id); return writeSub(await S.subscriptions.update(sub.id, {trial_end: 'now'}), false); } }
    if (!kd.trs) await kref.set({tr: Date.now(), trs: sub.id}, {merge: true}); }
  { const c = (await db.doc('subs/' + uid).get()).data(); if (c && c.src === 'apple' && c.e > Date.now() && !(live && e > c.e)) { console.log('ABO bleibt bei Apple', uid, sub.id); return; } } /* 24.12.2026: ein laufendes Apple-Abo nicht mit einem alten Stripe-Stand überschreiben */
  const pb = Math.round(per.s), ps = per.cy === 'y' && live && sub.status !== 'trialing' ? monatVon(pb, per.e) : pb; /* Jahresabo: Coins jeden Monat (monat.js) */
  const neu = {sv: 1, p, e: Math.round(e), ps, pb, src: 'stripe', cy: per.cy, ce: !!sub.cancel_at_period_end, st: sub.status, sid: sub.id, cus: String(sub.customer || ''), lv: !!sub.livemode, tu: tri, te: sub.trial_end ? sub.trial_end * 1000 : 0, cr: (sub.created || 0) * 1000};
  const bz = await bezahlt(sub), sref = db.doc('subs/' + uid), nm = await db.runTransaction(async t => { const [c, w] = await Promise.all([t.get(sref), t.get(db.doc('wallet/' + uid))]); const alt = c.exists ? c.data() : null, n = nachtrag(t, w, alt, neu, bz); t.set(sref, alt && alt.gf ? {...neu, gf: alt.gf} : neu); return n; });
  if (nm.v || nm.n) console.log('ABO Coins', uid, JSON.stringify(nm));
  await geschenkSync(uid).catch(err => console.error('ABO geschenk', err));
  await db.doc('handles/' + uid).set({ab: live ? Math.round(e) : 0, ap: live ? p : ''}, {merge: true}).catch(err => console.error('ABO handles', err));
  console.log('ABO', JSON.stringify({uid, p, st: sub.status, e: new Date(e).toISOString(), ce: !!sub.cancel_at_period_end}));
  if (live) await refBonus(uid).catch(err => console.error('ABO refBonus', err)); }

/* v1260: Premium schenkt einer Person Plus. Gemerkt in subs/<premium>.gf = {u: Person, ts: ausgesucht}. Die Person bekommt subs/<person> = {src: 'gift', by, p: 'plus'} mit derselben Laufzeit;
   geschenkSync läuft nach jeder Änderung am Premium-Abo und stellt beide gleich. Ein eigenes laufendes Abo der Person wird nie überschrieben. Coins (Plus) gibt es, sobald der Monat des Premium-Abos bezahlt ist. */
const eigenes = c => !!(c && ['stripe', 'apple', 'test'].includes(c.src) && c.e > Date.now());
async function geschenkSync(uid, ende = ''){ const gr = db.doc('subs/' + uid);
  const aus = async to => { const r = db.doc('subs/' + to), ok = await db.runTransaction(async t => { const q = await t.get(r), c = q.exists ? q.data() : null; if (!c || c.src !== 'gift' || c.by !== uid || !(c.e > Date.now())) return false; t.update(r, {e: Date.now(), st: 'canceled'}); return true; });
    if (ok) await db.doc('handles/' + to).set({ab: 0, ap: ''}, {merge: true}); };
  if (ende) await aus(ende); const g0 = await gr.get(), a0 = g0.exists ? g0.data() : null, to = a0 && a0.gf && a0.gf.u; if (!to) return;
  if (!(a0.p === 'premium' && a0.src !== 'gift' && ['active', 'past_due'].includes(a0.st) && a0.e > Date.now()) || ((await db.doc('aboCus/' + to).get()).data() || {}).del) return aus(to);
  const e = await db.runTransaction(async t => { const r = db.doc('subs/' + to), [g, w0, q, w] = await Promise.all([t.get(gr), t.get(db.doc('wallet/' + uid)), t.get(r), t.get(db.doc('wallet/' + to))]);
    const a = g.data(), c = q.exists ? q.data() : null; if (!a || !a.gf || a.gf.u !== to || eigenes(c)) return 0;
    const neu = {sv: 1, p: 'plus', e: a.e, ps: a.ps, pb: a.pb || a.ps, src: 'gift', by: uid, cy: 'm', ce: false, st: a.st, lv: !!a.lv, tu: !!(c && c.tu), te: (c && c.te) || 0};
    nachtrag(t, w, c, neu, a.st === 'active' && w0.exists && (w0.data().ab || 0) >= a.ps); t.set(r, neu); return a.e; });
  if (e) await db.doc('handles/' + to).set({ab: Math.round(e), ap: 'plus'}, {merge: true}); }
exports.geschenkSync = geschenkSync; /* auch für Apple (apple.js) und beim Löschen (konto.js), wird in index.js nicht als Function ausgegeben */
const GF_TAGE = 30;
exports.aboGift = fn.https.onCall(async (data, ctx) => { require('./bestaetigt')(ctx); const uid = ctx.auth && ctx.auth.uid; if (!uid) throw err('unauthenticated', 'Bitte melde dich an.');
  const to = String((data && data.to) || ''); if (to === uid || (to && !/^[A-Za-z0-9_-]{6,128}$/.test(to))) throw err('invalid-argument', 'Diese Person geht nicht.');
  if (to) { const [f1, f2, c] = await Promise.all([db.doc('friends/' + uid).get(), db.doc('friends/' + to).get(), db.doc('subs/' + to).get()]);
    if (!((f1.data() || {}).list || []).includes(to) || !((f2.data() || {}).list || []).includes(uid)) throw err('failed-precondition', 'Ihr müsst befreundet sein.');
    if (c.exists && c.data().e > Date.now() && !(c.data().src === 'gift' && c.data().by === uid)) throw err('already-exists', 'Diese Person hat schon ein Abo.'); }
  const alt = await db.runTransaction(async t => { const r = db.doc('subs/' + uid), q = await t.get(r), a = q.exists ? q.data() : null;
    if (!a || a.p !== 'premium' || !['stripe', 'apple'].includes(a.src) || !(a.e > Date.now())) throw err('failed-precondition', 'Das geht nur mit Premium.');
    if (a.st !== 'active') throw err('failed-precondition', 'Das geht, sobald dein Gratis-Monat vorbei und Premium bezahlt ist.');
    const g = a.gf || {}, vor = g.u || ''; if (to === vor) return ''; if (!to) { t.update(r, {gf: {...g, u: ''}}); return vor; }
    if (g.ts && g.last !== to && Date.now() - g.ts < GF_TAGE * 864e5) throw err('resource-exhausted', 'Du kannst alle 30 Tage eine andere Person aussuchen.');
    t.update(r, {gf: {u: to, last: to, ts: g.last === to ? g.ts : Date.now()}}); return vor; });
  await geschenkSync(uid, alt); console.log('ABO geschenk', JSON.stringify({uid, to, alt})); return {ok: true}; });

/* v936: Abo-Werbebonus. Wer über den eigenen Link eingeladen hat (refd/<neu>.by) und selbst ein Abo hat, bekommt einmal je Freund 500 Coins,
   sobald der Freund ein Abo abschließt. Gemerkt in aboRef/<freund> (nur Server). */
const live = s => s.exists && s.data().e > Date.now();
async function earns(uid){ if (live(await db.doc('subs/' + uid).get())) return true; try { const o = await db.doc('site/owner').get(); return o.exists && o.data().uid === uid; } catch { return false; } } /* Owner verdient auch ohne Abo */
exports.refBonus = uid => refBonus(uid); /* auch für Käufe über Apple (apple.js) */
async function refBonus(uid){ const r = await db.doc('refd/' + uid).get(); const by = r.exists ? r.data().by : ''; if (!by || by === uid) return;
  if (!await earns(by)) return;
  const mark = db.doc('aboRef/' + uid), wref = db.doc('wallet/' + by);
  await db.runTransaction(async t => { const [m, w] = await Promise.all([t.get(mark), t.get(wref)]); if (m.exists || !w.exists) return;
    t.update(wref, {c: (w.data().c || 0) + 500, op: {t: 'refabo', n: 500, from: uid}}); t.set(mark, {by, ts: Date.now()}); });
  console.log('ABO refBonus', JSON.stringify({by, uid})); }

/* v936: Sound-Bonus. Wird ein Noctibat-Sound in einem Beitrag oder einer Story benutzt (chats/snd_<musiker>_<k>/m/<autor>_<id>), bekommt die Musikerin
   bzw. der Musiker 5 Coins, höchstens 300 am Tag (deutsche Zeit, Feld sb = {d, n}), nur mit Abo und nicht für eigene Beiträge. */
const BTZ = new Intl.DateTimeFormat('en-US', {timeZone: 'Europe/Berlin', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric'});
function berlinDay(ms = Date.now()){ const p = Object.fromEntries(BTZ.formatToParts(new Date(ms)).map(x => [x.type, x.value])), o = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - (ms - ms % 1000); return Math.floor((ms + o) / 864e5); }
exports.sndBonus = fn.firestore.document('chats/{cid}/m/{mid}').onCreate(async (snap, ctx) => { const cid = ctx.params.cid; if (!cid.startsWith('snd_')) return;
  const mu = cid.split('_')[1], by = (snap.data() || {}).by; if (!mu || !by || by === mu || !ctx.params.mid.startsWith(by + '_')) return;
  if (!await earns(mu)) return;
  const day = berlinDay(), wref = db.doc('wallet/' + mu);
  await db.runTransaction(async t => { const w = await t.get(wref); if (!w.exists) return; const sb = w.data().sb && w.data().sb.d === day ? w.data().sb.n || 0 : 0; if (sb + 5 > 300) return;
    t.update(wref, {c: (w.data().c || 0) + 5, sb: {d: day, n: sb + 5}, op: {t: 'snd', n: 5}}); }); });

/* Kunde je Person (server-intern, die Regeln lassen niemanden lesen) */
async function customerOf(S, uid, mail, k){ const kref = db.doc('aboCus/' + uid); let cus = k.exists && sameMode(k.data()) ? k.data().id : '';
  if (cus && mail && k.data().mail !== mail) { await S.customers.update(cus, {email: mail}); await kref.set({mail}, {merge: true}); }
  if (!cus) { const c = await S.customers.create({email: mail || undefined, metadata: {uid}}); cus = c.id; await kref.set({id: cus, mail, lv: LIVE()}); }
  return cus; }
exports.aboCheckout = fn.https.onCall(async (data, ctx) => { if (!(data && data.warm)) require('./bestaetigt')(ctx);
  if (data && data.warm) return warmUp(ctx.auth && ctx.auth.uid); /* v1018: nur aufwecken */
  const T0 = Date.now();
  const uid = ctx.auth && ctx.auth.uid; if (!uid) throw err('unauthenticated', 'Bitte melde dich an.');
  const p = data && data.p, y = !!(data && data.y), en = data && data.lang === 'en';
  if (!PLANS[p]) throw err('invalid-argument', 'Unbekanntes Abo.');
  if (!(data && data.wv === true)) throw err('failed-precondition', 'Bitte bestätige den sofortigen Start.');
  const [cur, bd, k] = await Promise.all([db.doc('subs/' + uid).get(), birthOf(uid), db.doc('aboCus/' + uid).get()]); /* v1018: parallel */
  if (cur.exists && cur.data().src === 'apple' && cur.data().e > Date.now()) throw err('already-exists', 'Du hast schon ein Abo über Apple.');
  if (cur.exists && cur.data().src === 'stripe' && cur.data().e > Date.now() && sameMode(cur.data())) throw err('already-exists', 'Du hast schon ein Abo.');
  const adult = ageOf(bd) >= 18, pe = String(data && data.pe || '').trim().toLowerCase();
  if (!adult && !(data.pc === true && MAIL_RX.test(pe))) throw err('failed-precondition', 'Unter 18 braucht es die Zustimmung und E-Mail-Adresse eines Elternteils.');
  const mail = adult ? (ctx.auth.token.email || '') : pe, P = PLANS[p];
  const log = db.collection('aboLog').add({uid, p, y, wv: true, tw: data.tw === true, adult, pe: adult ? '' : pe, pc: adult ? false : true, ts: Date.now()});
  const S = stripe();
  if (!S) { await log; if (EMU) { console.log('ABO DRY checkout', JSON.stringify({uid, p, y, adult, mail})); return {url: SITE + '?abo=dry'}; } throw err('unavailable', 'Die Bezahlung ist noch nicht eingerichtet.'); }
  const cus = await customerOf(S, uid, mail, k);
  /* v1010: erster Monat gratis, nur wer noch nie ein Live-Abo hatte und noch keinen Gratis-Monat */
  const trial = !(k.exists && k.data().tr) && !(cur.exists && cur.data().src === 'stripe' && sameMode(cur.data()));
  const s = await S.checkout.sessions.create({mode: 'subscription', customer: cus, client_reference_id: uid, locale: en ? 'en' : 'de', payment_method_collection: 'always',
    line_items: [{quantity: 1, price_data: {currency: 'eur', unit_amount: y ? P.y : P.m, recurring: {interval: y ? 'year' : 'month'}, product_data: {name: P.n}}}],
    subscription_data: {metadata: {uid, p}, ...(trial ? {trial_period_days: TRIAL_DAYS, trial_settings: {end_behavior: {missing_payment_method: 'cancel'}}} : {})}, metadata: {uid, p, tr: trial ? '1' : ''},
    success_url: SITE + '?abo=ok', cancel_url: SITE + '?abo=x'});
  await log; console.log('ABO checkout', Date.now() - T0, 'ms');
  return {url: s.url, trial};
});

/* v1018: Nocti-Coins kaufen (einmalige Zahlung). Gleiche Regeln wie beim Abo: unter 18 nur mit Elternteil, Zustimmung zur sofortigen Lieferung (Widerrufsrecht erlischt). */
exports.coinCheckout = fn.https.onCall(async (data, ctx) => { if (!(data && data.warm)) require('./bestaetigt')(ctx);
  if (data && data.warm) return warmUp(ctx.auth && ctx.auth.uid);
  const T0 = Date.now();
  const uid = ctx.auth && ctx.auth.uid; if (!uid) throw err('unauthenticated', 'Bitte melde dich an.');
  const ck = data && data.k, C = COINS[ck], en = data && data.lang === 'en'; if (!C) throw err('invalid-argument', 'Unbekanntes Paket.');
  if (!(data && data.wv === true)) throw err('failed-precondition', 'Bitte bestätige die sofortige Lieferung.');
  const [bd, k, w] = await Promise.all([birthOf(uid), db.doc('aboCus/' + uid).get(), db.doc('wallet/' + uid).get()]);
  if (!w.exists) throw err('failed-precondition', 'Öffne einmal den Shop, dann geht es.');
  const adult = ageOf(bd) >= 18, pe = String(data && data.pe || '').trim().toLowerCase();
  if (!adult && !(data.pc === true && MAIL_RX.test(pe))) throw err('failed-precondition', 'Unter 18 braucht es die Zustimmung und E-Mail-Adresse eines Elternteils.');
  const mail = adult ? (ctx.auth.token.email || '') : pe;
  const log = db.collection('aboLog').add({uid, coins: ck, wv: true, adult, pe: adult ? '' : pe, pc: adult ? false : true, ts: Date.now()});
  const S = stripe();
  if (!S) { await log; if (EMU) { console.log('COIN DRY checkout', JSON.stringify({uid, ck, adult})); return {url: SITE + '?coins=dry'}; } throw err('unavailable', 'Die Bezahlung ist noch nicht eingerichtet.'); }
  const cus = await customerOf(S, uid, mail, k);
  const s = await S.checkout.sessions.create({mode: 'payment', customer: cus, client_reference_id: uid, locale: en ? 'en' : 'de',
    line_items: [{quantity: 1, price_data: {currency: 'eur', unit_amount: C.ct, product_data: {name: C.n.toLocaleString('de-DE') + ' Nocti-Coins'}}}],
    metadata: {uid, coins: ck}, payment_intent_data: {metadata: {uid, coins: ck}},
    success_url: SITE + '?coins=ok', cancel_url: SITE + '?coins=x'});
  await log; console.log('COIN checkout', Date.now() - T0, 'ms');
  return {url: s.url};
});
/* Coins gutschreiben, einmal je Bezahlung */
async function coinCredit(cs){ const md = cs.metadata || {}, uid = md.uid, C = COINS[md.coins]; if (!uid || !C || cs.payment_status !== 'paid') return;
  const mark = db.doc('coinBuy/' + cs.id), wref = db.doc('wallet/' + uid);
  await db.runTransaction(async t => { const [m, w] = await Promise.all([t.get(mark), t.get(wref)]); if (m.exists) return; if (!w.exists) throw new Error('kein Wallet ' + uid);
    t.update(wref, {c: (w.data().c || 0) + C.n, op: {t: 'coinbuy', n: C.n, k: md.coins}}); t.set(mark, {uid, k: md.coins, n: C.n, ct: cs.amount_total || C.ct, lv: LIVE(), ts: Date.now()}); });
  console.log('COIN credit', JSON.stringify({uid, k: md.coins, s: cs.id})); }

exports.aboWebhook = fn.https.onRequest(async (req, res) => {
  if (req.method !== 'POST') { res.status(405).send('POST'); return; }
  const wh = process.env.STRIPE_WHSEC, S = stripe() || (EMU ? require('stripe')('sk_test_emulator') : null);
  if (!wh || !S) { res.status(503).send('nicht eingerichtet'); return; }
  let ev; try { ev = S.webhooks.constructEvent(req.rawBody, req.get('stripe-signature'), wh); } catch (e) { res.status(400).send('Signatur'); return; }
  try { if (/^customer\.subscription\.(created|updated|deleted)$/.test(ev.type)) await writeSub(ev.data.object);
    else if (/^checkout\.session\.(completed|async_payment_succeeded)$/.test(ev.type) && ev.data.object.mode === 'payment') await coinCredit(ev.data.object);
    res.json({ok: true}); }
  catch (e) { console.error('ABO webhook', e); res.status(500).send('Fehler'); }
});

/* 28.12.2026: Preise gesenkt. Laufende Stripe-Abos behalten sonst ihren alten Preis. Auftrag abojob/<id> = {trocken: 1 nur zählen} (anlegen geht nur mit Verwaltungszugang, die Regeln kennen
   die Sammlung nicht): stellt jedes laufende Abo ab der nächsten Zahlung auf den Preis aus PLANS, nur wenn der niedriger ist. Keine Zwischenrechnung, Laufzeit und Gratis-Monat bleiben. Mehrfach aufrufbar. */
exports.aboPreise = functions.region(REGION).runWith({maxInstances: 1, memory: '256MB', timeoutSeconds: 300, secrets: SECRETS}).firestore.document('abojob/{id}').onCreate(async snap => {
  const J = snap.data() || {}, S = stripe(), PR = {}, R = {laufend: 0, passt: 0, um: 0, fehler: 0, live: LIVE(), arten: {}}; if (!S) { await snap.ref.update({fertig: Date.now(), grund: 'kein Stripe'}); return; }
  for (const status of LIVE_ST) for await (const sub of S.subscriptions.list({status, limit: 100})) { const p = (sub.metadata || {}).p, it = sub.items && sub.items.data[0], pr = it && it.price; if (!PLANS[p] || !pr || !pr.recurring || pr.currency !== 'eur') continue;
    const soll = pr.recurring.interval === 'year' ? PLANS[p].y : PLANS[p].m, art = p + '.' + pr.recurring.interval + '.' + pr.unit_amount + '.' + status; R.laufend++; R.arten[art] = (R.arten[art] || 0) + 1;
    if (!(pr.unit_amount > soll)) { R.passt++; continue; } if (J.trocken) { R.um++; continue; }
    const setz = product => S.subscriptions.update(sub.id, {items: [{id: it.id, price_data: {currency: 'eur', unit_amount: soll, recurring: {interval: pr.recurring.interval}, product}}], proration_behavior: 'none'});
    try { try { await setz(String(pr.product)); } catch (e) { if (!/active|archived/i.test(e && e.message || '')) throw e; await setz(PR[p] = PR[p] || (await S.products.create({name: PLANS[p].n})).id); } R.um++; } /* von der Bezahlseite angelegte Produkte können stillgelegt sein */
    catch (e) { R.fehler++; console.error('ABO preis', sub.id, e && e.message); } }
  await snap.ref.update({fertig: Date.now(), ...R}); console.log('ABO Preise', JSON.stringify(R)); });

async function mySub(ctx){ const uid = ctx.auth && ctx.auth.uid; if (!uid) throw err('unauthenticated', 'Bitte melde dich an.');
  const d = await db.doc('subs/' + uid).get(); if (!d.exists || d.data().src !== 'stripe' || !d.data().sid || !sameMode(d.data())) throw err('not-found', 'Kein Abo gefunden.');
  const S = stripe(); if (!S) throw err('unavailable', 'Die Bezahlung ist noch nicht eingerichtet.'); const b = await bestSub(S, d.data().cus, uid, null); return {S, sid: b && LIVE_ST.includes(b.status) ? b.id : d.data().sid}; } /* v1034: das laufende Abo kündigen, nicht ein altes */
/* v1034: Abo-Stand neu von Stripe holen (die App ruft das einmal je Sitzung, wenn ein Stripe-Abo abgelaufen aussieht oder nach der Rückkehr von der Bezahlseite) */
/* v1035: Kunden einer Person: aboCus, subs und zur Sicherheit die Stripe-Suche nach metadata.uid (falls aboCus/subs fehlen oder auf einen anderen Kunden zeigen) */
async function cusOf(S, uid, k, d){ const set = new Set(); if (k && k.exists && sameMode(k.data()) && k.data().id) set.add(k.data().id);
  if (d && d.exists && d.data().src === 'stripe' && sameMode(d.data()) && d.data().cus) set.add(d.data().cus);
  try { const r = await S.customers.search({query: `metadata['uid']:'${String(uid).replace(/'/g, '')}'`, limit: 10}); (r.data || []).forEach(c => set.add(c.id)); } catch (e) { console.error('ABO cus search', e && e.message); }
  return [...set]; }
/* v1035 (Inaya: Abo von @fynn.frings war weg): Abo frisch aus Stripe holen. Die Owner darf das für jedes Konto (data.uid) und bekommt den Stand zurück. */
/* Die App fragt nach, wenn für den laufenden Abo-Monat noch keine Coins da sind (aboRefresh {m: 1}): beim Jahresabo den Monat weiterstellen (nie zurück, nie über das Ende hinaus),
   bei Stripe die Rechnung prüfen, dann gutschreiben. */
async function neuerMonat(uid){ const ref = db.doc('subs/' + uid), q0 = await ref.get(), c0 = q0.exists ? q0.data() : null;
  if (!c0 || !c0.sv || !['stripe', 'apple', 'gift'].includes(c0.src) || !(c0.e > Date.now()) || !c0.ps) return {n: 0, v: 0};
  if (c0.src === 'gift') { await geschenkSync(c0.by); return {n: 0, v: 0}; }
  let bz = c0.st === 'trialing' || (c0.src === 'apple' && c0.st === 'active'); if (!bz && c0.src === 'stripe' && c0.st === 'active') { const S = stripe(); bz = !!S && await bezahlt(await S.subscriptions.retrieve(c0.sid, {expand: ['latest_invoice']}).catch(() => null)); }
  const r = await db.runTransaction(async t => { const [q, w] = await Promise.all([t.get(ref), t.get(db.doc('wallet/' + uid))]), c = q.exists ? q.data() : null; if (!c || c.sid !== c0.sid || !(c.e > Date.now())) return {n: 0, v: 0};
    const pb = c.pb || c.ps, ps = c.cy === 'y' && c.st !== 'trialing' ? Math.max(c.ps, monatVon(pb, c.e)) : c.ps, neu = {...c, ps, pb}, g = nachtrag(t, w, c, neu, bz); if (ps !== c.ps) t.update(ref, {ps, pb}); return g; });
  await geschenkSync(uid).catch(e => console.error('ABO geschenk', e)); return r; }
exports.aboRefresh = fn.https.onCall(async (data, ctx) => { const me = ctx.auth && ctx.auth.uid; if (!me) throw err('unauthenticated', 'Bitte melde dich an.');
  if (data && data.m) { const r = await neuerMonat(me); if (r.n || r.v) console.log('ABO Coins', me, JSON.stringify(r)); return {ok: true, ...r}; }
  let uid = me, own = false; if (data && data.uid && data.uid !== me) { const o = await db.doc('site/owner').get(); if (!(o.exists && o.data().uid === me)) throw err('permission-denied', 'Nur die Owner.'); uid = String(data.uid); own = true; }
  const S = stripe(); if (!S) return {ok: false, why: 'stripe'};
  const [k, d] = await Promise.all([db.doc('aboCus/' + uid).get(), db.doc('subs/' + uid).get()]);
  const cus = await cusOf(S, uid, k, d); if (!cus.length) { console.log('ABO refresh', JSON.stringify({uid, own, none: 'cus'})); return {ok: true, none: true, why: 'cus'}; }
  let best = null, n = 0; for (const c of cus) { const b = await bestSub(S, c, uid, null); if (!b) continue; n++;
    const bl = LIVE_ST.includes(b.status), cl = best && LIVE_ST.includes(best.status);
    if (!best || (bl && !cl) || (bl === cl && (bl ? periodOf(b).e > periodOf(best).e : (b.created || 0) > (best.created || 0)))) best = b; }
  if (!best) { console.log('ABO refresh', JSON.stringify({uid, own, cus, none: 'sub'})); return {ok: true, none: true, why: 'sub', cus: cus.length}; }
  if (!(k.exists && sameMode(k.data()) && k.data().id)) await db.doc('aboCus/' + uid).set({id: String(best.customer), lv: LIVE()}, {merge: true});
  await writeSub(best, false); const per = periodOf(best);
  console.log('ABO refresh', JSON.stringify({uid, own, st: best.status, sub: best.id}));
  return {ok: true, st: best.status, p: (best.metadata || {}).p, e: per.e, ce: !!best.cancel_at_period_end, tr: best.trial_end ? best.trial_end * 1000 : 0, n}; });

exports.aboCancel = fn.https.onCall(async (data, ctx) => { const {S, sid} = await mySub(ctx); await writeSub(await S.subscriptions.update(sid, {cancel_at_period_end: true})); return {ok: true}; });
exports.aboResume = fn.https.onCall(async (data, ctx) => { const {S, sid} = await mySub(ctx); await writeSub(await S.subscriptions.update(sid, {cancel_at_period_end: false})); return {ok: true}; });

/* 24.12.2026: Konto löschen, siehe konto.js. Das Passwort hat die App direkt vorher geprüft (frische Anmeldung, höchstens 10 Minuten alt).
   27.12.2026: dazu der Code aus der E-Mail (codeSenden mit art 'loeschen', code.js). Nur ohne bestätigte Adresse reicht das Passwort. Klappt danach das Beenden des Abos nicht, gilt der Code weiter. */
exports.accountDelete = functions.region(REGION).runWith({maxInstances: 5, memory: '512MB', timeoutSeconds: 300, secrets: EMU ? [] : [...SECRETS, 'SMTP_PASS']}).https.onCall(async (data, ctx) => {
  const me = ctx.auth && ctx.auth.uid; if (!me) throw err('unauthenticated', 'Bitte melde dich an.');
  const K = require('./konto'); let uid = me, own = false;
  if (data && data.uid && data.uid !== me) { const o = await db.doc('site/owner').get(); if (!(o.exists && o.data().uid === me)) throw err('permission-denied', 'Nur die Owner.'); uid = String(data.uid); own = true; }
  else if (Date.now() / 1000 - (ctx.auth.token.auth_time || 0) > 600) throw err('failed-precondition', 'Bitte gib dein Passwort noch einmal ein.');
  let zurueck = async () => {}; if (!own && (await admin.auth().getUser(uid)).emailVerified) { const C = require('./code'), r = await C.pruefen(uid, data && data.code, true); if (r.f) throw new functions.https.HttpsError(C.FEHLER[r.f], r.f, {rest: r.rest || 0}); zurueck = () => db.doc('mailCode/' + uid).set(r.x).catch(() => {}); }
  const [k, d] = await Promise.all([db.doc('aboCus/' + uid).get(), db.doc('subs/' + uid).get()]), S = stripe();
  const paid = d.exists && d.data().src === 'stripe' && d.data().e > Date.now();
  if (!S && paid && !EMU) { await zurueck(); throw err('unavailable', 'Dein Abo konnte gerade nicht beendet werden.'); }
  let n = 0;
  try { if (S) n = await K.stopBilling(S, await cusOf(S, uid, k, d), uid); } catch (e) { console.error('KONTO Abo', uid, e && e.message); await zurueck(); throw err('unavailable', 'Dein Abo konnte gerade nicht beendet werden.'); }
  if (own) { console.log('KONTO Owner', JSON.stringify({uid, abos: n})); return {ok: true, abos: n}; }
  await db.doc('aboCus/' + uid).set({del: Date.now()});
  const bad = await K.wipe(uid);
  if (bad) await zurueck(); if (bad) throw err('internal', 'Es konnte nicht alles gelöscht werden. Bitte versuch es noch einmal.');
  await admin.auth().deleteUser(uid);
  console.log('KONTO gelöscht', JSON.stringify({uid, abos: n}));
  return {ok: true, abos: n};
});
