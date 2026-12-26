/* Wächter: Die Datenbank darf nie ohne bestätigte E-Mail-Adresse erreichbar sein. node werkzeug/pruef/regeln.cjs (vor jedem Einspielen der Regeln) */
const fs = require('fs'), path = require('path'), W = path.resolve(__dirname, '../..'), lies = f => fs.readFileSync(path.join(W, f), 'utf8'); let f = 0; const z = (ok, n) => { if (!ok) f++; console.log(ok ? 'ok    ' : 'FEHLER', n); };
const r = lies('firebase/firestore.rules'), h = lies('index.html'), m = lies('functions/mails.js');
z(/function signedIn\(\) \{ return request\.auth != null && request\.auth\.token\.email_verified == true; \}/.test(r), 'signedIn() verlangt eine bestätigte E-Mail-Adresse');
const offen = r.split('\n').map((l, i) => [i + 1, l.trim()]).filter(([, l]) => /^allow [a-z, ]+: if /.test(l) && !/signedIn|invited\(|me\(|isOwner|stHelfer/.test(l) && !/^allow get: if (true;|resource == null \|\| resource\.data\.get\('v', 0\) == 2;)/.test(l));
z(!offen.length, 'keine Regel ohne Anmeldung ' + offen.map(x => x.join(': ')).join(' | '));
z(!/request\.auth != null(?! && request\.auth\.token\.email_verified)/.test(r.replace(/\/\/.*$/gm, '')), 'nirgends nur request.auth != null');
z(/if \(vcNeed\(\)\)[^\n]*vcodeView\(\)/.test(h), 'die App zeigt die Code-Ansicht vor allem anderen');
for (const [d, n] of [['abo.js', ['aboCheckout', 'coinCheckout', 'aboGift']], ['apple.js', ['asStart']], ['pruef.js', ['pruefVorher', 'pruefEntscheid']]]) for (const x of n) z(new RegExp('exports\\.' + x + ' = [^\\n]*bestaetigt').test(lies('functions/' + d)), x + ' nur für bestätigte Konten');
z(/exports\.bildVideo = [^\n]*bestaetigt/.test(lies('functions-bild/index.js')), 'bildVideo nur für bestätigte Konten');
z(!/console\.[a-z]+\([^)]*\bcode\b(?!\s*\|\|)[^)]*\)/.test(m.replace(/e\.code|responseCode|last\.code/g, '')), 'der Code steht in keinem Protokoll');
process.exit(f ? 1 : 0);
