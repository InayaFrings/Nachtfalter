/* Sechsstellige Codes per E-Mail: prüfen (27.12.2026). Gebraucht von mails.js (Adresse bestätigen) und abo.js (Konto löschen).
   mailCode/<uid> (nur Server) = {h: Prüfwert, s: Zufall, e: Adresse, art: 'verify'|'wechsel'|'loeschen', exp, n: falsche Versuche}. Ein Code gilt nur für das, wofür er verschickt wurde. */
const admin = require('firebase-admin'), crypto = require('crypto'), db = admin.firestore(), EMU = !!process.env.FUNCTIONS_EMULATOR;
const VERS = 5, sha = s => crypto.createHash('sha256').update('nf-mail:' + s).digest('hex').slice(0, 32);
const pepper = () => crypto.createHash('sha256').update('nf-code:' + (process.env.SMTP_PASS || (EMU ? 'emulator' : ''))).digest();
const siegel = (uid, e, s, code) => crypto.createHmac('sha256', pepper()).update([uid, e, s, code].join('|')).digest('hex');
/* lesen, vergleichen und verbrauchen in einem Schritt, damit gleichzeitige Versuche nicht mehr als VERS Tipps ergeben. Ergebnis {x: Eintrag} oder {f: falsch|abgelaufen|zuviele, rest} */
async function pruefen(uid, code, loeschen){ const ref = db.doc('mailCode/' + uid), tag = db.doc('mailCnt/' + sha('cf:' + uid)), now = Date.now(), day = Math.floor(now / 864e5); code = String(code || '').replace(/\D/g, ''); if (code.length !== 6) return {f: 'falsch'};
  return db.runTransaction(async t => { const [d, z] = await Promise.all([t.get(ref), t.get(tag)]), x = d.data(), f = z.data() || {}, n = f.day === day ? f.n || 0 : 0; if (n >= 40) return {f: 'zuviele'}; if (!x || (x.art === 'loeschen') !== !!loeschen) return {f: 'abgelaufen'}; if (now > x.exp) { t.delete(ref); return {f: 'abgelaufen'}; }
    const a = Buffer.from(siegel(uid, x.e, x.s, code), 'hex'), b = Buffer.from(String(x.h), 'hex'); if (a.length === b.length && crypto.timingSafeEqual(a, b)) { t.delete(ref); return {x}; }
    t.set(tag, {day, n: n + 1, ts: now}); if ((x.n || 0) + 1 >= VERS) { t.delete(ref); return {f: 'zuviele'}; } t.update(ref, {n: (x.n || 0) + 1}); return {f: 'falsch', rest: VERS - (x.n || 0) - 1}; }); }
const FEHLER = {zuviele: 'resource-exhausted', abgelaufen: 'deadline-exceeded', falsch: 'invalid-argument'};
module.exports = {siegel, pruefen, FEHLER};
