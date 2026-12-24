/* Coins jeden Monat, auch beim Jahresabo (24.12.2026). Die Firestore-Regeln schreiben die Monats-Coins je Wert von subs/<uid>.ps genau einmal gut.
   Beim Monatsabo wechselt ps mit jeder Zahlung, beim Jahresabo aber nur einmal im Jahr. Darum ist ps beim Jahresabo der Beginn des laufenden Abo-Monats
   (Kalendermonate ab dem Beginn, am Monatsende gekappt: 31.01. → 28.02. → 31.03.). pb = echter Beginn des bezahlten Zeitraums. Im Gratis-Monat wird nicht geteilt.
   In index.html steht dieselbe Rechnung (aboMon), beide gleich halten. */
function plusMonate(s, n){ const d = new Date(s), t = d.getUTCDate(), r = new Date(s); r.setUTCDate(1); r.setUTCMonth(r.getUTCMonth() + n);
  r.setUTCDate(Math.min(t, new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0)).getUTCDate())); return r.getTime(); }
function monatVon(s, e, now = Date.now()){ let r = s; for (let i = 1; i < 12; i++) { const m = plusMonate(s, i); if (m > now || m >= e) break; r = m; } return r; }
/* Verpasste Monats-Coins (24.12.2026, „man soll die Coins bekommen, für die man bezahlt hat“): Wer in einem bezahlten Monat nicht da war, bekommt sie nachträglich.
   c = bisheriger Stand aus subs/<uid>, ab = zuletzt geholter Monat aus dem Wallet, bleibt = ps des neuen Stands, wenn das Abo läuft (diesen Monat holt die App selbst), sonst 0.
   Jeder, der subs/<uid> neu schreibt, ruft vorher nachtrag() in derselben Transaktion auf; danach steht wallet.ab auf dem letzten gutgeschriebenen Monat, darum nie doppelt.
   Nur bezahlte Zeit: kein Gratis-Monat, nichts bei geplatzter Zahlung (past_due). */
const MON_C = {plus: 1200, premium: 2200};
function verpasst(c, ab, bleibt, now = Date.now()){ if (!c || !c.ps || c.st !== 'active' || !MON_C[c.p] || !['stripe', 'apple'].includes(c.src)) return [];
  const L = [c.ps]; if (c.cy === 'y') { const s = c.pb || c.ps; for (let i = 1; i < 12; i++) { const m = plusMonate(s, i); if (m > now || m >= c.e) break; if (m > c.ps) L.push(m); } }
  return L.filter(m => m !== bleibt && m > (ab || 0) && m <= now); }
/* w = gelesenes Wallet (Snapshot). Schreibt nur, wenn etwas fehlt; gibt die Zahl der Monate zurück. */
function nachtrag(t, w, c, bleibt){ if (!w.exists) return 0; const d = w.data(), L = verpasst(c, d.ab, bleibt); if (!L.length) return 0; const n = L.length * MON_C[c.p];
  t.update(w.ref, {c: (d.c || 0) + n, ab: L[L.length - 1], op: {t: 'grant', why: 'abonach', n, m: L.length, ts: Date.now()}}); return L.length; }
module.exports = {monatVon, verpasst, nachtrag};
