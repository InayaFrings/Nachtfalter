/* Nur Konten mit bestätigter E-Mail-Adresse (27.12.2026). Am Anfang jeder aufrufbaren Function für Mitglieder aufrufen, außer bei Kontoverwaltung
   (Code senden/prüfen, Passwort, Abo kündigen, Konto löschen, bereits bezahlte Käufe einlösen). functions-bild hat eine Kopie (werkzeug/pruef/bau.mjs). */
'use strict';
const {HttpsError} = require('firebase-functions/v1').https;
module.exports = ctx => { if (!ctx.auth || !ctx.auth.uid) throw new HttpsError('unauthenticated', 'Bitte melde dich an.'); if (ctx.auth.token.email_verified !== true) throw new HttpsError('permission-denied', 'Bitte bestätige zuerst deine E-Mail-Adresse.'); };
