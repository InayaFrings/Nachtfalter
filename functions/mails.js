/* E-Mails im Noctibat-Design selbst verschicken (24.12.2026). Grund: Firebase sperrt für dieses Projekt das Ändern der Vorlagen (EMAIL_TEMPLATE_UPDATE_NOT_ALLOWED).
   Die Links erzeugt weiter Firebase, verschickt wird über das Postfach info@noctibat.com bei netcup. Vorlagen: firebase/build-mails.py → functions/mail-vorlagen.json.
   - mailReset (ohne Anmeldung): neues Passwort. Antwortet immer gleich, egal ob es das Konto gibt. - mailVerify: E-Mail bestätigen. - mailChange: neue Adresse bestätigen (nur kurz nach der Anmeldung).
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
function build(kind, lang, name, email, link){ const m = V[kind][lang === 'en' ? 'en' : 'de'], w = {DISPLAY_NAME: name || 'du', EMAIL: email, LINK: link};
  const put = (s, f) => s.replace(/%(DISPLAY_NAME|EMAIL|LINK)%/g, (_, k) => f(w[k])); return {subject: m.subj, html: put(m.html, esc), text: put(m.text, String)}; }
async function send(kind, lang, name, email, link){ const t = transport(); if (!t) throw err('unavailable', 'smtp');
  const m = build(kind, lang, name, email, link); let last;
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
