/* Mitteilungen an die iPhone-App über Apple (APNs, 24.12.2026). Die App speichert ihren Schlüssel als „apns:<dev|prod>:<token>“ neben den Web-Push-Schlüsseln in nf-push.
   Der Schlüssel von Apple (AuthKey_….p8) liegt nur als Secret APNS_KEY auf dem Server:  firebase functions:secrets:set APNS_KEY --data-file <Datei>
   Die Kennung des Schlüssels (KEY_ID, steht im Dateinamen) ist nicht geheim. Fehlt eines von beiden, wird einfach nichts an iPhones geschickt. */
const http2 = require('http2'), crypto = require('crypto');
const TEAM = '74N3Q69UH6', TOPIC = 'com.noctibat.app', KEY_ID = process.env.APNS_KEY_ID || 'D2XVC3DTG9';
const HOST = {prod: 'https://api.push.apple.com', dev: 'https://api.sandbox.push.apple.com'};
const RX = /^apns:(dev|prod):([0-9a-fA-F]{64,200})$/;
const isApns = t => typeof t === 'string' && t.startsWith('apns:');
const ready = () => !!(KEY_ID && process.env.APNS_KEY);
let JT = null; // Ausweis für Apple, gilt höchstens 1 Stunde und darf nicht öfter als alle 20 Minuten neu sein
function jwt(){ const now = Math.floor(Date.now() / 1000); if (JT && now - JT.at < 2400) return JT.v;
  const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'), h = b({alg: 'ES256', kid: KEY_ID}) + '.' + b({iss: TEAM, iat: now});
  JT = {at: now, v: h + '.' + crypto.sign('sha256', Buffer.from(h), {key: process.env.APNS_KEY, dsaEncoding: 'ieee-p1363'}).toString('base64url')}; return JT.v; }
/* höchstens 64 Bytes, sonst lehnt Apple die Mitteilung ab */
const collapse = t => Buffer.byteLength(t) <= 64 ? t : crypto.createHash('sha256').update(t).digest('hex').slice(0, 40);
function post(ses, tok, head, body){ return new Promise(ok => { const q = ses.request({':method': 'POST', ':path': '/3/device/' + tok, ...head}); let st = 0, d = ''; const end = x => ok(x);
  q.setTimeout(9000, () => { q.close(http2.constants.NGHTTP2_CANCEL); end({st: 0, why: 'Zeit'}); }); q.on('response', h => { st = h[':status']; }); q.setEncoding('utf8'); q.on('data', c => { d += c; });
  q.on('end', () => { let why = ''; try { why = JSON.parse(d).reason || ''; } catch {} end({st, why}); }); q.on('error', e => end({st: 0, why: e.message})); q.end(body); }); }
/* toks: [[id, schlüssel]], data wie bei sendTo. Gibt die ids zurück, die Apple nicht mehr kennt. */
async function send(toks, data, ttl){ const dead = []; if (!ready()) { console.log('APNS nicht eingerichtet, übersprungen', toks.length); return dead; }
  const G = {}; for (const [id, t] of toks) { const m = RX.exec(t); if (m) (G[m[1]] = G[m[1]] || []).push([id, m[2].toLowerCase()]); else dead.push(id); }
  const body = JSON.stringify({aps: {alert: data.body ? {title: data.title, body: data.body} : {title: data.title}, sound: 'default', ...(data.tag ? {'thread-id': data.tag} : {})}, link: data.link, eid: data.eid});
  await Promise.all(Object.entries(G).map(async ([env, L]) => { const ses = http2.connect(process.env.APNS_TEST_HOST || HOST[env]); ses.on('error', e => console.error('APNS Verbindung', e.message));
    try { const head = {authorization: 'bearer ' + jwt(), 'apns-topic': TOPIC, 'apns-push-type': 'alert', 'apns-priority': '10', 'apns-expiration': String(Math.floor(Date.now() / 1000) + (ttl || 86400)), 'content-type': 'application/json', ...(data.tag ? {'apns-collapse-id': collapse(data.tag)} : {})};
      const R = await Promise.all(L.map(([, t]) => post(ses, t, head, body)));
      R.forEach((r, i) => { if (r.st === 410 || (r.st === 400 && /BadDeviceToken|DeviceTokenNotForTopic/.test(r.why))) dead.push(L[i][0]); else if (r.st !== 200) console.error('APNS', env, r.st, r.why); if (r.st === 403) JT = null; }); }
    finally { ses.close(); setTimeout(() => ses.destroy(), 500).unref(); } }));
  return dead; }
module.exports = {isApns, send, ready};
