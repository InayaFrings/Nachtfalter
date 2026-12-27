/* Übernimmt die Prüf-Regeln (Wörter, Namen, Links) aus index.html nach functions/pruef-regeln.js.
   Nach jeder Änderung an den Blöcken PRUEF1/PRUEF2 laufen lassen: node werkzeug/pruef/bau.mjs (mit „test“ nur vergleichen) */
import fs from 'node:fs';
const w = new URL('../../', import.meta.url), t = fs.readFileSync(new URL('index.html', w), 'utf8');
const teil = n => { const a = t.indexOf(`/* PRUEF${n}_START`), b = t.indexOf(`/* PRUEF${n}_END */`); if (a < 0 || b < a) throw new Error('Block ' + n + ' fehlt'); return t.slice(a, b); };
const aus = `/* Automatisch aus index.html erzeugt (werkzeug/pruef/bau.mjs), nicht von Hand ändern */\n'use strict';\nconst tr = s => s, amOwner = false, me = () => null;\n${teil(1)}\n${teil(2)}\nmodule.exports = {wfNorm, wfBad, nmBad, linkBad, lnkIn, LNK_RX, SEN_TXT};\n`;
const z = new URL('functions/pruef-regeln.js', w);
if (process.argv[2] === 'test') { const ok = fs.existsSync(z) && fs.readFileSync(z, 'utf8') === aus; console.log(ok ? 'gleich' : 'VERALTET'); process.exit(ok ? 0 : 1); }
fs.writeFileSync(z, aus); console.log('geschrieben', aus.length);
{ const v = fs.readFileSync(new URL('functions/verstoss.js', w), 'utf8'); fs.writeFileSync(new URL('functions-bild/verstoss.js', w), '/* Kopie von functions/verstoss.js, nicht von Hand ändern (werkzeug/pruef/bau.mjs) */\n' + v); }
for (const f of ['linkziel.js', 'pruef-regeln.js']) fs.writeFileSync(new URL('functions-bild/' + f, w), '/* Kopie von functions/' + f + ', nicht von Hand ändern (werkzeug/pruef/bau.mjs) */\n' + fs.readFileSync(new URL('functions/' + f, w), 'utf8'));
fs.writeFileSync(new URL('functions-bild/bestaetigt.js', w), fs.readFileSync(new URL('functions/bestaetigt.js', w), 'utf8'));
