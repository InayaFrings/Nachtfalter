/* Noctibat: Mitteilungen im Hintergrund (Inaya, 2026-10-14)
   Zeigt Push-Mitteilungen an, auch wenn die App geschlossen ist, und öffnet beim Antippen den passenden Chat.
   Bewusst ohne Firebase-Bibliothek. Unsere Bilder liegen auf dem Gerät (seit v1294), seit v1476 auch Bibliotheken, Schriften und die Seite selbst (unten; eine alte Fassung kommt nie, solange der Server erreichbar ist). */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(Promise.all([self.clients.claim(), aufraeumen().catch(() => {})])));

const SEEN = new Set();
self.addEventListener('push', e => {
  let p = {}; try { p = e.data ? e.data.json() : {}; } catch { p = {}; }
  const d = p.data || p.notification || p || {};
  const call = d.kind === 'call', eid = d.eid || '';
  // v1078: Kommt dieselbe Sache doppelt an (z. B. über zwei Geräte-Schlüssel auf demselben Gerät), ersetzt sie still die schon gezeigte statt einer zweiten Mitteilung.
  // iPhone verlangt zu jedem Push eine sichtbare Mitteilung, darum immer anzeigen
  e.waitUntil((async () => {
    let dup = !!eid && SEEN.has(eid);
    if (eid) { SEEN.add(eid); if (SEEN.size > 200) SEEN.delete(SEEN.values().next().value); }
    if (eid && !dup) { try { dup = (await self.registration.getNotifications()).some(n => n.data && n.data.eid === eid); } catch {} }
    const tag = d.tag || eid || undefined;
    return self.registration.showNotification(d.title || 'Noctibat', {
      body: d.body || '',
      icon: '/pwa/icon-192.png',
      badge: '/pwa/icon-192.png',
      tag,
      renotify: !!tag && !dup,
      silent: dup || undefined,
      requireInteraction: call,
      vibrate: dup ? undefined : call ? [400, 200, 400, 200, 400] : [120],
      data: {link: d.link || '/', eid}
    });
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const link = new URL(e.notification.data?.link || '/', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({type:'window', includeUncontrolled:true}).then(list => {
    const w = list.find(c => c.url.startsWith(self.location.origin));
    if (w) { w.postMessage({nfOpen: link}); return w.focus(); }
    return self.clients.openWindow(link);
  }));
});

/* Bilder (v1294, Inaya: „schnell laden“): Dateien aus /pwa/ mit Versionsnummer (?v=…) ändern sich nie, darum einmal geladen und danach sofort vom Gerät.
   Kommt eine neue Version, fliegt die alte derselben Datei raus. Höchstens MAX Dateien, die ältesten zuerst weg. */
const IMG = 'nf-bilder-1', MAX = 700;
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || r.headers.has('range')) return;
  const u = new URL(r.url); if (u.origin !== self.location.origin) return;
  if (r.mode === 'navigate') { if (/[?&]neu=\d/.test(u.search)) return; /* zweiter Versuch nach einem hängenden Start: ganz ohne Zwischenspeicher */ if (u.pathname === '/' || u.pathname === '/index.html') e.respondWith(seite(e)); return; }
  if (FEST.test(u.pathname)) { e.respondWith(fest(e)); return; }
  if (/^\/pwa\/(kl|moebel\/k)\//.test(u.pathname) && !r.destination) return; /* v1476: Vorgeladenes liegt schon in IndexedDB (nf-mb), sonst verdrängt es hier alle anderen Bilder */
  if (!/[?&]v=/.test(u.search) || !/^\/pwa\/.+\.(webp|png|jpg)$/.test(u.pathname)) return;
  e.respondWith((async () => {
    let c = null; try { c = await caches.open(IMG); const hit = await c.match(r.url); if (hit) return hit; } catch {}
    const res = await fetch(r);
    if (c && res.ok && res.status === 200 && res.type === 'basic') { const kopie = res.clone(); e.waitUntil((async () => { try {
      const alt = await c.keys(r.url, {ignoreSearch:true}); await Promise.all(alt.filter(k => k.url !== r.url).map(k => c.delete(k)));
      await c.put(r.url, kopie); if (Math.random() < .03) { const K = await c.keys(); await Promise.all(K.slice(0, Math.max(0, K.length - MAX)).map(k => c.delete(k))); } } catch {} })()); }
    return res; })());
});

/* v1476 (Inaya: „jederzeit schnell, keine wiederholten Downloads“)
   fest: Bibliotheken mit Versionsnummer im Pfad und Schriften, einmal geladen und danach sofort vom Gerät. Neue Schriften brauchen einen neuen Dateinamen; fonts.css wird im Hintergrund aufgefrischt.
   seite: Die Startseite (etwa 1,8 MB) liegt mit ihrer Fassung (NF_BUILD) da. Bei jedem Öffnen wird zuerst die winzige build.txt gefragt: gleiche Fassung = sofort vom Gerät, neue Fassung = vom Server. Ohne Netz (oder antwortet der Server 2,5 s nicht) kommt die gemerkte Seite, sie prüft danach selbst weiter (chk in index.html). */
const FEST = /^\/vendor\/(firebase-[\d.]+\/[\w-]+\.js|[\w-]+-\d[\w.]*\.js)$|^\/fonts\/[\w./-]+\.(css|woff2)$|^\/t\/(e-)?[0-9a-f]{16}\.js$/, DATEI = 'nf-fest-1', SEITE = 'nf-seite-1';
/* Kein Schritt darf endlos warten (28.12.2026: die App hing beim Start). frist: nach ms gilt der Ersatz. ganz: lädt eine Datei vollständig; kommt so lange gar nichts mehr an, wird abgebrochen und einmal neu geholt, danach gibt es einen echten Fehler, den die Seite behandelt */
const frist = (p, ms, sonst = null) => Promise.race([Promise.resolve(p).catch(() => sonst), new Promise(ok => setTimeout(ok, ms, sonst))]);
async function ganz(u, opt = {}, still = 10000, mal = 2){ for (let i = 1; ; i++) { const a = new AbortController(); let t = 0; const w = () => { clearTimeout(t); t = setTimeout(() => a.abort(), still); }; try { w(); const x = await fetch(u, {...opt, signal:a.signal}); if (!x.body?.getReader) { const b = await x.blob(); clearTimeout(t); return new Response(b, {status:x.status, statusText:x.statusText, headers:x.headers}); }
  const l = [], r = x.body.getReader(); for (;;) { w(); const {done, value} = await r.read(); if (done) break; l.push(value); } clearTimeout(t); return new Response(new Blob(l), {status:x.status, statusText:x.statusText, headers:x.headers}); } catch (f) { clearTimeout(t); if (i >= mal) throw f; } } }
async function fest(e){ const r = e.request, c = await frist(caches.open(DATEI), 1500), hit = c && await frist(c.match(r.url), 1500);
  const netz = () => ganz(r.url).then(x => { if (c && x.status === 200) { const k = x.clone(); e.waitUntil(c.put(r.url, k).catch(() => {})); } return x; });
  if (hit) { if (/\.css$/.test(r.url)) e.waitUntil(netz().catch(() => {})); return hit; } return netz(); }
async function seite(e){ const c = await frist(caches.open(SEITE), 1500), hit = c && await frist(c.match('/'), 1500);
  const fassung = () => Promise.race([fetch('/build.txt?v=' + Date.now(), {cache:'no-store'}).then(x => x.ok ? x.text() : '').catch(() => ''), new Promise(ok => setTimeout(ok, 2500, ''))]).then(t => t.trim());
  if (hit && /[?&]teilen=1\b/.test(new URL(e.request.url).search)) return hit; /* v1547: Zum Verschicken aus dem Teilen-Menü zählt jede Zehntelsekunde: sofort vom Gerät; eine neue Fassung holt die Seite danach selbst */
  if (hit) { const b = await fassung(); if (!b || b === hit.headers.get('x-nf-build')) { if (Math.random() < .1) e.waitUntil(hit.clone().text().then(stuecke).catch(() => {})); return hit; } }
  /* Liegt eine Fassung da, bekommt die neue 6 s; sonst startet die alte und holt die neue danach selbst */
  let res; try { res = hit ? await frist(ganz(e.request.url, {}, 5000, 1), 6000) : await ganz(e.request.url); if (!res) return hit; } catch (x) { if (hit) return hit; throw x; }
  if (c && res.status === 200) { const k = res.clone(); e.waitUntil((async () => { try { const t = await k.text(), m = /NF_BUILD='([0-9a-f]{12})'/.exec(t.slice(0, 20000)); if (m) await c.put('/', new Response(t, {headers:{'content-type':'text/html; charset=utf-8', 'x-nf-build':m[1]}})); await stuecke(t); } catch {} })()); }

  return res.ok || !hit ? res : hit; }
/* v1477: Die Seite besteht aus Stücken /t/<prüfsumme>.js (werkzeug/bau/bauen.mjs). Nach einer neuen Fassung fehlende holen und alte wegwerfen; das englische Wörterbuch bleibt, wenn es noch dazugehört */
async function stuecke(t){ const soll = new Set((t.match(/\/t\/[0-9a-f]{16}\.js/g) || [])), en = new Set((t.match(/e-[0-9a-f]{16}\.js/g) || []).map(x => '/t/' + x)); if (!soll.size) return; const c = await caches.open(DATEI), da = new Set();
  for (const k of await c.keys()) { const p = new URL(k.url).pathname; if (!p.startsWith('/t/')) continue; if (soll.has(p) || en.has(p)) da.add(p); else await c.delete(k); }
  for (const p of soll) if (!da.has(p)) await c.add(new URL(p, self.location.origin).href).catch(() => {}); }
async function aufraeumen(){ const c = await caches.open(IMG); for (const k of await c.keys()) if (/\/pwa\/(kl|moebel\/k)\//.test(k.url)) await c.delete(k); }
