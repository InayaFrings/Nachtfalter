/* Claudes Seite des Fashion-Studios (seit 27.12.2026). Braucht die gcloud-Anmeldung am Mac, zum Testen EMU=127.0.0.1:8085.
   node werkzeug/studio/studio.mjs liste                      offene Wünsche und Frisuren, die nachgezeichnet werden sollen
   … hole <frisur> <ordner>                                   Bilder einer Frisur: vorn.png, hinten.png (gesetzt, 768 × 1664), roh/rohH (KI-Bilder), Vorlagen
   … neu <teil.json>                                          neues Teil zum Ansehen ins Studio (noch nicht im Shop)
       {"name", "k", "sub", "m": {"ld":1,"mk":1,…}, "von": <frisur>?, "ersetzt": <shop-id der Frau>?, "frau": {"v":"datei.png","ml","hb","hm"}, "mann": {…}}
       v = Teil (färbt sich), ml = Aufsatz (bleibt), hb = Hinterteil, hm = fester Aufsatz hinten. Dateien 768 × 1664, PNG oder WebP, Pfade neben der JSON-Datei
   … hole <wunsch> <ordner>                                   Fotos an einem Wunsch und die Stift-Markierung über dem Teil (markierung-frau.png / -mann.png)
   … an <wunsch|frisur> …                                     IMMER ZUERST: im Studio steht dann „Claude arbeitet daran“
   … antwort <wunsch> "Text"                                  Wunsch als erledigt melden, mit Antwort
   … weg <teil>                                               neues Teil wieder herausnehmen
   … shop <teil> [preis]                                      NUR NACH AUSDRÜCKLICHEM JA: in den Shop (mit "ersetzt" auf denselben Shop-Platz, Gekauftes bleibt)
   Nach „shop“: node werkzeug/kacheln/bau.mjs, pwa/kl committen. */
import fs from 'node:fs'; import path from 'node:path'; import {execFileSync} from 'node:child_process'; import {rq, lesen, dok, setz, schreib, N} from './daten.mjs';
const [was, a, b] = process.argv.slice(2), CH = 700000, uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const eins = async p => { const d = await rq('/' + p); return d ? dok(d) : null; }, zeit = t => new Date(t).toLocaleString('de-DE');
const url = f => `data:image/${path.extname(f).slice(1).replace('jpg', 'jpeg')};base64,` + fs.readFileSync(f).toString('base64');
const teile = u => Array.from({length: Math.ceil(u.length / CH)}, (_, i) => u.slice(i * CH, i * CH + CH));
const bildLaden = async id => (await lesen(`studio/data/i/${id}/c`)).sort((x, y) => +x.id - +y.id).map(x => x.d).join('');
async function bildSpeichern(u) { const id = uid('i'), S = teile(u); await schreib([...S.map((d, i) => setz(`studio/data/i/${id}/c/${i}`, {d})), setz('studio/data/i/' + id, {n: S.length, ts: Date.now(), by: 'claude'})]); return id; }
async function bildWeg(id) { if (!id) return; const c = await lesen(`studio/data/i/${id}/c`); await schreib([...c.map(x => ({delete: `${N}/studio/data/i/${id}/c/${x.id}`})), {delete: `${N}/studio/data/i/${id}`}]); }
const LAGEN = ['v', 'ml', 'hb', 'hm'];
/* Stift-Striche über Figur und Teil (Teil ungefärbt, wie es gespeichert ist) als Bild */
async function markierung(w, ordner) {
 const [art, id] = String(w.von || '').split(':'), t = art === 'teil' ? await eins('studio/data/teil/' + id) : art === 'frisur' ? await eins('studio/data/frisur/' + id) : null, shop = art === 'shop' ? (await lesen('shopv2')).filter(d => d.k && d.k[0] !== '_' && (d.id === id || d.paar === id)) : [];
 for (const g of ['frau', 'mann']) { const s = w.mal.filter(x => x.startsWith(g + ';')).map(x => x.split(';')); if (!s.length) continue; const L = {}, hi = art === 'shop' ? (shop.find(d => d.g === g) || shop[0] || {}).hi : t?.m?.hi;
  if (art === 'shop') { const d = shop.find(q => q.g === g) || shop[0]; if (d) for (const [q, p] of [['v', d.id], ['ml', d.ml], ['hb', d.hb], ['hm', d.hm]]) if (p) { const e = q === 'v' ? d : await eins('shopv2/' + p); L[q] = [(await lesen(`shopv2/${p}/c`)).sort((x, y) => +x.id - +y.id).map(x => x.d).join(''), e?.cr]; } }
  else if (t) { const e = art === 'frisur' ? {v: t.vorn, hb: t.hinten} : t[g] || t.frau || t.mann; for (const q of LAGEN) if (e[q]) L[q] = [await bildLaden(e[q])]; }
  const wurzel = path.resolve(import.meta.dirname, '../..'), im = q => { if (!L[q]) return ''; const [x, y, b2, h] = (L[q][1] || '0 0 768 0').split(' '); return `<image href="${L[q][0]}" x="${x}" y="${y}" width="${b2}"${+h ? ` height="${h}"` : ''} preserveAspectRatio="none"/>`; };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 768 1664" width="768" height="1664"><rect width="768" height="1664" fill="#77747d"/>${hi ? im('v') : ''}${im('hb')}${im('hm')}<image href="${url(path.join(wurzel, `owner/studio/figuren/${g}.png`))}" width="768" height="1600"/>${hi ? '' : im('v')}${im('ml')}<g fill="none" stroke="#ff3d74" stroke-linecap="round" stroke-linejoin="round">${s.map(([, d, p]) => { const P = p.split(' '); return `<path stroke-width="${d}" d="M${P.length > 1 ? P.join('L') : P[0] + 'l.1 0'}"/>`; }).join('')}</g></svg>`;
  const n = path.resolve(ordner, 'markierung-' + g), P = s.flatMap(x => x[2].split(' ').map(q => q.split(',').map(Number))), X = P.map(q => q[0]), Y = P.map(q => q[1]); fs.writeFileSync(n + '.html', `<body style="margin:0">${svg}`);
  const C = process.env.HOME + '/Library/Caches/ms-playwright/', c = fs.existsSync(C) && fs.readdirSync(C).filter(x => x.startsWith('chromium_headless_shell')).flatMap(x => fs.readdirSync(C + x).map(y => `${C}${x}/${y}/chrome-headless-shell`)).find(x => fs.existsSync(x));
  if (c) execFileSync(c, ['--screenshot=' + n + '.png', '--window-size=768,1664', '--hide-scrollbars', 'file://' + n + '.html'], {stdio: 'ignore'});
  console.log(c ? n + '.png' : n + '.html', '| angemalt bei x', Math.min(...X), 'bis', Math.max(...X), 'y', Math.min(...Y), 'bis', Math.max(...Y)); }
}

if (was === 'liste') {
 const [w, f, t] = await Promise.all(['wunsch', 'frisur', 'teil'].map(c => lesen('studio/data/' + c))), offen = w.filter(x => x.st !== 'fertig').sort((x, y) => x.ts - y.ts), nach = f.filter(x => ['wunsch', 'arbeit'].includes(x.st) && !t.some(q => q.von === x.id));
 console.log(`${offen.length} offene Wünsche`); for (const x of offen) console.log(`\n${x.id}  ${zeit(x.ts)}  ${x.st === 'arbeit' ? 'IN ARBEIT  ' : ''}${x.art === 'neu' ? 'NEUES TEIL' : x.art === 'alle' ? 'GILT FÜR ALLE' : `NUR ${x.art} ${x.ziel}`}  ${x.titel || ''}${x.k ? ` (${x.k}${x.sub ? '/' + x.sub : ''})` : ''}${(x.refs || []).length ? `  ${x.refs.length} Foto(s): hole ${x.id} <ordner>` : ''}${(x.mal || []).length ? `  MARKIERUNG: hole ${x.id} <ordner>` : ''}\n  ${(x.text || '(ohne Text)').replace(/\n/g, '\n  ')}`);
 console.log(`\n${nach.length} Frisuren nachzuzeichnen`); for (const x of nach) console.log(`${x.id}  ${x.name}  „${x.prompt || ''}“`);
 console.log(`\n${t.filter(x => x.st !== 'shop').length} neue Teile zum Ansehen`); for (const x of t) if (x.st !== 'shop') console.log(`${x.id}  ${x.name}  ${x.k}${x.sub ? '/' + x.sub : ''}${x.ersetzt ? '  ersetzt ' + x.ersetzt : ''}${x.von ? '  nach Frisur ' + x.von : ''}`);
} else if (was === 'hole') {
 const f = await eins('studio/data/frisur/' + a) || await eins('studio/data/wunsch/' + a); if (!f) throw new Error('Frisur oder Wunsch gibt es nicht'); fs.mkdirSync(b, {recursive: true});
 for (const [n, id] of [['vorn', f.vorn], ['hinten', f.hinten], ['roh', f.roh], ['rohH', f.rohH], ...(f.refs || []).map((x, i) => ['vorlage' + (i + 1), x])]) { if (!id) continue; const u = await bildLaden(id), buf = Buffer.from(u.slice(u.indexOf(',') + 1), 'base64'), e = buf[0] === 0x89 ? 'png' : buf[0] === 0xff ? 'jpg' : 'webp'; fs.writeFileSync(path.join(b, `${n}.${e}`), buf); console.log(path.join(b, `${n}.${e}`)); }
 if (f.mal) await markierung(f, b);
 console.log(f.name || f.titel, '|', f.prompt || f.text);
} else if (was === 'neu') {
 const J = JSON.parse(fs.readFileSync(a, 'utf8')), D = path.dirname(path.resolve(a)); if (!J.name || !J.k || !(J.frau || J.mann)) throw new Error('name, k und frau/mann fehlen');
 if (J.ersetzt && !await eins('shopv2/' + J.ersetzt)) throw new Error('Shop-Teil gibt es nicht'); if (J.von && !await eins('studio/data/frisur/' + J.von)) throw new Error('Frisur gibt es nicht');
 const t = {name: J.name, k: J.k, sub: J.sub || null, m: J.m || {}, ts: Date.now(), st: 'neu', ...(J.von ? {von: J.von} : {}), ...(J.ersetzt ? {ersetzt: J.ersetzt} : {}), ...(J.preis ? {preis: J.preis} : {})};
 for (const g of ['frau', 'mann']) if (J[g]) { if (!J[g].v) throw new Error(g + ': v fehlt'); t[g] = {}; for (const q of LAGEN) if (J[g][q]) t[g][q] = await bildSpeichern(url(path.join(D, J[g][q]))); }
 const id = uid('t'); await schreib([setz('studio/data/teil/' + id, t)]); console.log(id, t.name, 'liegt im Studio');
} else if (was === 'an') {
 for (const id of process.argv.slice(3)) { const c = await eins('studio/data/wunsch/' + id) ? 'wunsch' : await eins('studio/data/frisur/' + id) ? 'frisur' : null; if (!c) throw new Error(id + ' gibt es nicht'); await schreib([setz(`studio/data/${c}/${id}`, {st: 'arbeit', tb: Date.now()}, 1)]); console.log(id, 'steht auf „Claude arbeitet daran“'); }
} else if (was === 'antwort') {
 if (!await eins('studio/data/wunsch/' + a) || !b) throw new Error('Wunsch oder Text fehlt'); await schreib([setz('studio/data/wunsch/' + a, {st: 'fertig', antwort: b, ta: Date.now()}, 1)]); console.log('beantwortet');
} else if (was === 'weg') {
 const t = await eins('studio/data/teil/' + a); if (!t) throw new Error('Teil gibt es nicht'); await schreib([{delete: `${N}/studio/data/teil/${a}`}]); for (const g of ['frau', 'mann']) for (const q of LAGEN) await bildWeg(t[g]?.[q]); console.log('herausgenommen');
} else if (was === 'shop') {
 const t = await eins('studio/data/teil/' + a); if (!t) throw new Error('Teil gibt es nicht'); if (t.st === 'shop') throw new Error('liegt schon im Shop');
 const alt = {}; if (t.ersetzt) for (const d of await lesen('shopv2')) if (d.id === t.ersetzt || (d.paar === t.ersetzt && d.k[0] !== '_')) alt[d.g] = d;
 const preis = +b || t.preis || (alt.frau || alt.mann || {}).preis; if (!preis) throw new Error('Preis fehlt'); const G = ['frau', 'mann'].filter(g => t[g]), ids = Object.fromEntries(G.map(g => [g, alt[g]?.id || uid('p')])), wurzel = t.ersetzt || ids.frau || ids.mann, now = Date.now(), M = t.m || {};
 for (const g of G) { const i = ids[g], W = [], o = alt[g] || {}, {n: _n, cr: _c, thumb: _t, ...rest} = o;
  const item = {...rest, id: i, name: t.name, k: t.k, sub: t.sub || null, g, paar: wurzel, fam: o.fam || null, cfam: null, cf: null, cfn: null, ld: M.ld || null, mt: M.mt || null, lt: M.lt || null, mk: M.mk || null, hn: M.hn || null, t0: o.t0 || now, preis, ...(t.k === 'haare' ? {hl: M.hl || null} : {}), ...(M.hi ? {hi: 1} : {}), ...(M.sc ? {sc: M.sc} : {})};
  for (const [q, vor] of [['ml', '_ml_'], ['hb', '_hb_'], ['hm', '_hm_'], ['v', '']]) { const pid = vor + i, bid = t[g][q], da = await lesen(`shopv2/${pid}/c`); if (!bid) { item[q] = null; W.push(...da.map(x => ({delete: `${N}/shopv2/${pid}/c/${x.id}`})), ...(da.length ? [{delete: `${N}/shopv2/${pid}`}] : [])); continue; }
   const S = teile(await bildLaden(bid)); if (!S.length) throw new Error('Bild fehlt: ' + g + ' ' + q); if (q !== 'v') item[q] = pid; W.push(...S.map((d, n) => setz(`shopv2/${pid}/c/${n}`, {d})), ...da.filter(x => +x.id >= S.length).map(x => ({delete: `${N}/shopv2/${pid}/c/${x.id}`})), setz('shopv2/' + pid, q === 'v' ? {...item, n: S.length, ts: now} : {k: vor.slice(0, 3), n: S.length, ts: now})); }
  await schreib(W); const z = await eins('shopv2/' + i); console.log(g, i, z.name, z.preis, 'steht im Shop'); }
 await schreib([{...setz('site/prices', {p: {['v2_' + wurzel]: preis}}), updateMask: {fieldPaths: [`p.v2_${wurzel}`]}}, setz('studio/data/teil/' + a, {st: 'shop', shop: wurzel}, 1)]);
 console.log('Jetzt: node werkzeug/kacheln/bau.mjs, dann pwa/kl committen. Farben sind kaufbar, sobald Inaya Noctibat einmal öffnet.');
} else console.log(fs.readFileSync(import.meta.filename, 'utf8').split('*/')[0]);
