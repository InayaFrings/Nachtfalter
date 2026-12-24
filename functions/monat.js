/* Coins jeden Monat, auch beim Jahresabo (24.12.2026). Die Firestore-Regeln schreiben die Monats-Coins je Wert von subs/<uid>.ps genau einmal gut.
   Beim Monatsabo wechselt ps mit jeder Zahlung, beim Jahresabo aber nur einmal im Jahr. Darum ist ps beim Jahresabo der Beginn des laufenden Abo-Monats
   (Kalendermonate ab dem Beginn, am Monatsende gekappt: 31.01. → 28.02. → 31.03.). pb = echter Beginn des bezahlten Zeitraums. Im Gratis-Monat wird nicht geteilt.
   In index.html steht dieselbe Rechnung (aboMon), beide gleich halten. */
function plusMonate(s, n){ const d = new Date(s), t = d.getUTCDate(), r = new Date(s); r.setUTCDate(1); r.setUTCMonth(r.getUTCMonth() + n);
  r.setUTCDate(Math.min(t, new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0)).getUTCDate())); return r.getTime(); }
function monatVon(s, e, now = Date.now()){ let r = s; for (let i = 1; i < 12; i++) { const m = plusMonate(s, i); if (m > now || m >= e) break; r = m; } return r; }
/* Verpasste Monats-Coins (24.12.2026, „man soll die Coins bekommen, für die man bezahlt hat“): Wer in einem bezahlten Monat nicht da war, bekommt sie nachträglich.
   c = bisheriger Stand aus subs/<uid>, ab = zuletzt geholter Monat aus dem Wallet, bleibt = ps des neuen Stands, wenn das Abo läuft (über diesen Monat entscheidet nachtrag selbst), sonst 0.
   Jeder, der subs/<uid> neu schreibt, ruft vorher nachtrag() in derselben Transaktion auf; danach steht wallet.ab auf dem letzten gutgeschriebenen Monat, darum nie doppelt.
   Nur bezahlte Zeit: kein Gratis-Monat, nichts bei geplatzter Zahlung (past_due). */
const MON_C = {plus: 2000, premium: 6000}; /* v1260 (vorher 1.200 und 2.200), gleich halten mit ABO_P in index.html */
function verpasst(c, ab, bleibt, now = Date.now()){ if (!c || !c.ps || c.st !== 'active' || !MON_C[c.p] || !['stripe', 'apple'].includes(c.src)) return [];
  const L = [c.ps]; if (c.cy === 'y') { const s = c.pb || c.ps; for (let i = 1; i < 12; i++) { const m = plusMonate(s, i); if (m > now || m >= c.e) break; if (m > c.ps) L.push(m); } }
  return L.filter(m => m !== bleibt && m > (ab || 0) && m <= now); }
/* Schreibt die Coins gut: verpasste Monate und, wenn jetzt = true (bezahlt oder Gratis-Monat), auch den laufenden Monat des neuen Stands. w = gelesenes Wallet (Snapshot).
   Im Gratis-Monat gibt es bei beiden Paketen TRIAL_C. Gibt {v: verpasst, n: laufender Monat} in Coins zurück. */
const TRIAL_C = 2000;
function nachtrag(t, w, c, neu, jetzt){ const leer = {v: 0, n: 0}; if (!w.exists) return leer; const d = w.data(), an = neu && neu.e > Date.now() && ['active', 'trialing', 'past_due'].includes(neu.st);
  const L = verpasst(c, d.ab, an ? neu.ps : 0), v = L.length * (c ? MON_C[c.p] || 0 : 0), n = an && jetzt && neu.ps > (d.ab || 0) ? (neu.st === 'trialing' ? TRIAL_C : MON_C[neu.p] || 0) : 0; if (!v && !n) return leer;
  t.update(w.ref, {c: (d.c || 0) + v + n, ab: n ? neu.ps : L[L.length - 1], op: {t: 'grant', why: 'abomon', n, v, m: L.length, ts: Date.now()}}); return {v, n}; }
module.exports = {monatVon, verpasst, nachtrag, MON_C};
