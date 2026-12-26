/* E-Mails im Noctibat-Design selbst verschicken (24.12.2026). Grund: Firebase sperrt für dieses Projekt das Ändern der Vorlagen (EMAIL_TEMPLATE_UPDATE_NOT_ALLOWED).
   Die Links erzeugt weiter Firebase, verschickt wird über das Postfach info@noctibat.com bei netcup. Vorlagen: firebase/build-mails.py → functions/mail-vorlagen.json.
   - mailReset (ohne Anmeldung): neues Passwort. Antwortet immer gleich, egal ob es das Konto gibt. - mailVerify: E-Mail bestätigen. - mailChange: neue Adresse bestätigen (nur kurz nach der Anmeldung).
   - codeSenden / codePruefen (27.12.2026): sechsstelliger Code zum Bestätigen der E-Mail-Adresse, Pflicht für jedes Konto (siehe unten).
   Klappt der Versand nicht, nimmt die App den Weg über Firebase (nf-firebase.js).
   Einrichten: firebase functions:secrets:set SMTP_PASS (Passwort des Postfachs, trägt nur Inaya bzw. Fynn selbst ein). */
const functions = require('firebase-functions/v1');
const admin = require('firebase-admin');
const crypto = require('crypto');
const db = admin.firestore();
const EMU = !!process.env.FUNCTIONS_EMULATOR;
const fn = functions.region('europe-west3').runWith({maxInstances: 5, memory: '256MB', timeoutSeconds: 40, secrets: EMU ? [] : ['SMTP_PASS']});
const err = (c, m) => new functions.https.HttpsError(c, m);
const V = require('./mail-vorlagen.json');
const HOST = 'mxe86c.netcup.net', USER = 'info@noctibat.com', FROM = ['noreply@noctibat.com', USER], SITE = 'https://www.noctibat.com/';
const RX = /^[^\s@<>"',;]{1,64}@[^\s@<>"',;]{1,190}\.[a-z]{2,24}$/i;
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const sha = s => crypto.createHash('sha256').update('nf-mail:' + s).digest('hex').slice(0, 32);
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* Bremse: höchstens eine E-Mail je Minute und `max` am Tag je Schlüssel. mailCnt liest und schreibt nur der Server. */
async function brake(key, max, gap = 55e3){ const ref = db.doc('mailCnt/' + sha(key)), now = Date.now();
  return db.runTransaction(async t => { const d = (await t.get(ref)).data() || {}, day = Math.floor(now / 864e5), n = d.day === day ? d.n || 0 : 0; if (n >= max || now - (d.ts || 0) < gap) return false; t.set(ref, {day, n: n + 1, ts: now}); return true; }); }

let TR = null;
function transport(){ if (TR) return TR; const pass = process.env.SMTP_PASS; if (!pass && !EMU) return null;
  const nm = require('nodemailer'); return TR = EMU ? nm.createTransport({streamTransport: true, buffer: true}) : nm.createTransport({host: HOST, port: 587, secure: false, requireTLS: true, auth: {user: USER, pass}, connectionTimeout: 12e3, greetingTimeout: 12e3, socketTimeout: 2e4}); }
function build(kind, lang, name, email, link, code){ const m = V[kind][lang === 'en' ? 'en' : 'de'], w = {DISPLAY_NAME: name || (lang === 'en' ? 'there' : 'du'), EMAIL: email, LINK: link || '', CODE: code || ''};
  const put = (s, f) => s.replace(/%(DISPLAY_NAME|EMAIL|LINK|CODE)%/g, (_, k) => f(w[k])); return {subject: put(m.subj, String).replace(/[\r\n]+/g, ' '), html: put(m.html, esc), text: put(m.text, String)}; }
async function send(kind, lang, name, email, link, code){ const t = transport(); if (!t) throw err('unavailable', 'smtp');
  const m = build(kind, lang, name, email, link, code); let last;
  for (const from of FROM) try { const r = await t.sendMail({from: {name: 'Noctibat', address: from}, replyTo: USER, to: email, ...m, headers: {'Auto-Submitted': 'auto-generated'}}); console.log('MAIL', kind, from, r.messageId); return r; }
    catch (e) { last = e; console.error('MAIL Fehler', kind, from, e.code || '', e.responseCode || '', String(e.message).slice(0, 160)); if (!(e.responseCode >= 500 && e.code === 'EENVELOPE')) break; } /* nur bei abgelehntem Absender die zweite Adresse probieren */
  throw err('unavailable', (last && last.code) || 'smtp'); }
/* Firebase-Link auf noctibat.com umschreiben, die App erledigt ihn selbst (ACT in nf-firebase.js) */
function ours(l){ const u = new URL(l), o = new URL(SITE); for (const k of ['mode', 'oobCode']) { const v = u.searchParams.get(k); if (!v) throw new Error('Link'); o.searchParams.set(k, v); } return o.href; }

exports.mailReset = fn.https.onCall(async (data, ctx) => { const email = String(data && data.email || '').trim().toLowerCase(); if (!RX.test(email)) throw err('invalid-argument', 'E-Mail');
  if (!EMU && !process.env.SMTP_PASS) throw err('unavailable', 'smtp');
  const ip = String(ctx.rawRequest && ctx.rawRequest.ip || '');
  const work = (async () => { if (ip && !await brake('ip:' + ip, 40, 0)) return; if (!await brake('r:' + email, 6)) return;
    let u; try { u = await admin.auth().getUserByEmail(email); } catch (e) { if (e.code === 'auth/user-not-found') return; throw e; } if (u.disabled) return;
    await send('passwort', data.lang, u.displayName, email, ours(await admin.auth().generatePasswordResetLink(email))); })();
  const [r] = await Promise.allSettled([work, sleep(EMU ? 50 : 2500)]); if (r.status === 'rejected') { console.error('MAIL reset', r.reason && r.reason.message); throw err('unavailable', 'smtp'); }
  return {ok: true}; });

exports.mailVerify = fn.https.onCall(async (data, ctx) => { const uid = ctx.auth && ctx.auth.uid; if (!uid) throw err('unauthenticated', 'Bitte melde dich an.');
  if (!EMU && !process.env.SMTP_PASS) throw err('unavailable', 'smtp'); const u = await admin.auth().getUser(uid); if (!u.email) throw err('failed-precondition', 'E-Mail');
  if (!await brake('v:' + uid, 10)) throw err('resource-exhausted', 'too-many-requests');
  await send('verify', data && data.lang, u.displayName, u.email, ours(await admin.auth().generateEmailVerificationLink(u.email))); return {ok: true}; });

exports.mailChange = fn.https.onCall(async (data, ctx) => { const uid = ctx.auth && ctx.auth.uid, email = String(data && data.email || '').trim().toLowerCase(); if (!uid) throw err('unauthenticated', 'Bitte melde dich an.');
  if (!RX.test(email)) throw err('invalid-argument', 'E-Mail'); if (Date.now() / 1000 - (ctx.auth.token.auth_time || 0) > 300) throw err('failed-precondition', 'requires-recent-login');
  if (!EMU && !process.env.SMTP_PASS) throw err('unavailable', 'smtp'); const u = await admin.auth().getUser(uid); if (!u.email) throw err('failed-precondition', 'E-Mail');
  if (!await brake('c:' + uid, 6)) throw err('resource-exhausted', 'too-many-requests');
  let l; try { l = await admin.auth().generateVerifyAndChangeEmailLink(u.email, email); } catch (e) { console.warn('MAIL change', e.code); throw err('unavailable', 'link'); } /* z. B. Adresse schon vergeben: die App fragt dann Firebase, das den genauen Grund nennt */
  await send('wechsel', data.lang, u.displayName, email, ours(l)); return {ok: true}; });

/* ---------- Pflicht: E-Mail-Adresse mit einem sechsstelligen Code bestätigen (27.12.2026) ----------
   Maßgeblich ist allein emailVerified bei Firebase Authentication. Die Datenbank-Regeln (signedIn) lassen nur bestätigte Konten herein, eine App ohne diese Ansicht nützt also nichts.
   mailCode/<uid> (nur Server) = {h: Prüfwert, s: Zufall, e: Adresse, art: 'verify'|'wechsel', exp, n: falsche Versuche}. Der Code selbst wird nirgends gespeichert oder protokolliert,
   der Prüfwert hängt zusätzlich an einem Geheimnis, das nicht in der Datenbank steht. 10 Minuten gültig, 5 Versuche je Code, 40 falsche Versuche am Tag, ein neuer Code macht den alten ungültig.
   codeSenden {lang, email?}: ohne email für die eingetragene Adresse, mit email = Adresse ändern (nur kurz nach Eingabe des Passworts). Die alte Adresse bleibt, bis der Code stimmt.
   codePruefen {code}: {ok} oder Fehler falsch|abgelaufen|zuviele. */
const GUELTIG = 10 * 60e3, VERS = 5, PAUSE = 60;
const pepper = () => crypto.createHash('sha256').update('nf-code:' + (process.env.SMTP_PASS || (EMU ? 'emulator' : ''))).digest();
const siegel = (uid, e, s, code) => crypto.createHmac('sha256', pepper()).update([uid, e, s, code].join('|')).digest('hex');
exports.codeSenden = fn.https.onCall(async (data, ctx) => { const uid = ctx.auth && ctx.auth.uid; if (!uid) throw err('unauthenticated', 'anmelden'); if (!EMU && !process.env.SMTP_PASS) throw err('unavailable', 'smtp');
  const u = await admin.auth().getUser(uid), neu = String(data && data.email || '').trim().toLowerCase(), alt = String(u.email || '').toLowerCase(); if (u.disabled) throw err('permission-denied', 'gesperrt');
  const art = neu && neu !== alt ? 'wechsel' : 'verify', ziel = art === 'wechsel' ? neu : alt; if (!RX.test(ziel)) throw err('invalid-argument', 'adresse');
  if (art === 'verify' && u.emailVerified) return {ok: true, schon: true};
  if (art === 'wechsel') { if (Date.now() / 1000 - (ctx.auth.token.auth_time || 0) > 600) throw err('failed-precondition', 'passwort'); let da = null; try { da = await admin.auth().getUserByEmail(ziel); } catch (e) { if (e.code !== 'auth/user-not-found') throw e; } if (da && da.uid !== uid) throw err('already-exists', 'vergeben'); }
  const ip = String(ctx.rawRequest && ctx.rawRequest.ip || ''); if (ip && !await brake('ci:' + ip, 60, 0)) throw err('resource-exhausted', 'tag');
  const ref = db.doc('mailCode/' + uid), da = (await ref.get()).data(); if (da && Date.now() - (da.ts || 0) < 55e3) throw err('resource-exhausted', 'warten');
  if (!await brake('cu:' + uid, 10, 0) || !await brake('ce:' + ziel, 10, 0)) throw err('resource-exhausted', 'tag');
  const code = String(crypto.randomInt(0, 1e6)).padStart(6, '0'), s = crypto.randomBytes(16).toString('hex'), ts = Date.now();
  await ref.set({h: siegel(uid, ziel, s, code), s, e: ziel, art, exp: ts + GUELTIG, n: 0, ts});
  try { await send('code', data && data.lang, u.displayName, ziel, '', code); } catch (e) { await ref.delete().catch(() => {}); throw e; }
  if (EMU) await db.doc('mailTest/' + uid).set({code}); /* nur im Test-Emulator, damit der Test den Code lesen kann */
  return {ok: true, an: ziel, pause: PAUSE, minuten: GUELTIG / 60e3}; });
exports.codePruefen = fn.https.onCall(async (data, ctx) => { const uid = ctx.auth && ctx.auth.uid; if (!uid) throw err('unauthenticated', 'anmelden'); const code = String(data && data.code || '').replace(/\D/g, ''); if (code.length !== 6) throw err('invalid-argument', 'falsch');
  const ref = db.doc('mailCode/' + uid), tag = db.doc('mailCnt/' + sha('cf:' + uid)), now = Date.now(), day = Math.floor(now / 864e5);
  /* lesen, vergleichen und verbrauchen in einem Schritt, damit gleichzeitige Versuche nicht mehr als VERS Tipps ergeben */
  const r = await db.runTransaction(async t => { const [d, z] = await Promise.all([t.get(ref), t.get(tag)]), x = d.data(), f = z.data() || {}, n = f.day === day ? f.n || 0 : 0; if (n >= 40) return {f: 'zuviele'}; if (!x) return {f: 'abgelaufen'}; if (now > x.exp) { t.delete(ref); return {f: 'abgelaufen'}; }
    const a = Buffer.from(siegel(uid, x.e, x.s, code), 'hex'), b = Buffer.from(String(x.h), 'hex'); if (a.length === b.length && crypto.timingSafeEqual(a, b)) { t.delete(ref); return {x}; }
    t.set(tag, {day, n: n + 1, ts: now}); if ((x.n || 0) + 1 >= VERS) { t.delete(ref); return {f: 'zuviele'}; } t.update(ref, {n: (x.n || 0) + 1}); return {f: 'falsch', rest: VERS - (x.n || 0) - 1}; });
  if (r.f) throw new functions.https.HttpsError(r.f === 'zuviele' ? 'resource-exhausted' : r.f === 'abgelaufen' ? 'deadline-exceeded' : 'invalid-argument', r.f, {rest: r.rest || 0});
  const u = await admin.auth().getUser(uid), alt = String(u.email || '').toLowerCase();
  if (r.x.art === 'verify') { if (alt !== r.x.e) throw err('deadline-exceeded', 'abgelaufen'); if (!u.emailVerified) await admin.auth().updateUser(uid, {emailVerified: true}); }
  else { try { await admin.auth().updateUser(uid, {email: r.x.e, emailVerified: true}); } catch (e) { throw err(e.code === 'auth/email-already-exists' ? 'already-exists' : 'internal', e.code === 'auth/email-already-exists' ? 'vergeben' : 'fehler'); }
    if (u.emailVerified && RX.test(alt)) await send('hinweis', data.lang, u.displayName, alt, '').catch(() => {}); /* die alte, bestätigte Adresse erfährt davon */ }
  console.log('CODE ok', r.x.art); return {ok: true, art: r.x.art, email: r.x.e}; });
