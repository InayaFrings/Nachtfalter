/* Fashion-Studio lokal ansehen:  node werkzeug/studio/probe.mjs [port]  → http://localhost:5210/owner/studio/
   Liefert den Projektordner aus und den echten Shop NUR ZUM LESEN (/probe/shop, /probe/ebene/<id>, braucht die gcloud-Anmeldung am Mac).
   Frisuren, Wünsche und neue Teile liegen dabei nur im Browser, im echten Projekt ändert sich nichts. */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import {lesen, tok, B} from './daten.mjs';
const W = path.resolve(import.meta.dirname, '../..'), P = +process.argv[2] || 5210, T = {html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2', svg: 'image/svg+xml', txt: 'text/plain'};
let shop = null; const EB = new Map();
const srv = http.createServer(async (q, r) => { try { const u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
 if (u === '/probe/shop') { shop ||= lesen('shopv2').then(l => Object.fromEntries(l.map(({thumb, ...d}) => [d.id, d]))); r.setHeader('content-type', T.json); return r.end(JSON.stringify(await shop)); }
 if (u.startsWith('/probe/ebene/')) { const id = u.slice(13); if (!/^[\w]+$/.test(id)) throw 0; if (!EB.has(id)) EB.set(id, lesen(`shopv2/${id}/c`).then(l => l.sort((a, b) => +a.id - +b.id).map(x => x.d).join(''))); return r.end(await EB.get(id)); }
 let f = path.join(W, u); if (!f.startsWith(W + path.sep) || u.includes('/.')) throw 0; if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
 r.setHeader('content-type', T[path.extname(f).slice(1)] || 'application/octet-stream'); r.setHeader('cache-control', 'no-store'); fs.createReadStream(f).pipe(r); } catch (e) { shop = shop && await shop.catch(() => null) ? shop : null; r.statusCode = 404; r.end('nicht da'); } });
srv.listen(P, '127.0.0.1', () => console.log(`http://localhost:${P}/owner/studio/`));
