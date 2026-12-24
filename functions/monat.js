/* Coins jeden Monat, auch beim Jahresabo (24.12.2026). Die Firestore-Regeln schreiben die Monats-Coins je Wert von subs/<uid>.ps genau einmal gut.
   Beim Monatsabo wechselt ps mit jeder Zahlung, beim Jahresabo aber nur einmal im Jahr. Darum ist ps beim Jahresabo der Beginn des laufenden Abo-Monats
   (Kalendermonate ab dem Beginn, am Monatsende gekappt: 31.01. → 28.02. → 31.03.). pb = echter Beginn des bezahlten Zeitraums. Im Gratis-Monat wird nicht geteilt.
   In index.html steht dieselbe Rechnung (aboMon), beide gleich halten. */
function plusMonate(s, n){ const d = new Date(s), t = d.getUTCDate(), r = new Date(s); r.setUTCDate(1); r.setUTCMonth(r.getUTCMonth() + n);
  r.setUTCDate(Math.min(t, new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0)).getUTCDate())); return r.getTime(); }
function monatVon(s, e, now = Date.now()){ let r = s; for (let i = 1; i < 12; i++) { const m = plusMonate(s, i); if (m > now || m >= e) break; r = m; } return r; }
module.exports = {monatVon};
