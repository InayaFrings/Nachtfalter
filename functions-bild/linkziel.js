/* Kopie von functions/linkziel.js, nicht von Hand ändern (werkzeug/pruef/bau.mjs) */
/* Noctibat: wohin führt ein Link wirklich? (26.12.2026)
   Folgt Weiterleitungen Schritt für Schritt, prüft jede Station gegen unsere Regeln (pruef-regeln.js) und gegen die gepflegte Sperrliste
   von Cloudflare for Families (Porno, Schadsoftware, Betrug, Hass-Seiten; kostenlos, es geht nur der Seitenname dorthin, nie eine Person).
   Schutz vor Zugriffen ins eigene Netz (SSRF): nur http/https auf den üblichen Ports, jede IP-Adresse muss öffentlich sein, und verbunden wird
   genau mit der geprüften Adresse. Ergebnis: {ok:true} oder {ok:false, g:'porno'|'schad'|'regel'|'unklar'}. */
'use strict';
const http = require('http'), https = require('https'), dns = require('dns').promises, net = require('net');
const {linkBad} = require('./pruef-regeln');
const SICHER = /(^|\.)(noctibat\.com|youtube\.com|youtu\.be|tiktok\.com|instagram\.com|spotify\.com|spotify\.link|soundcloud\.com|apple\.com|deezer\.com|wikipedia\.org|vimeo\.com|twitch\.tv|snapchat\.com|pinterest\.(com|de)|steamcommunity\.com|giphy\.com|discord\.com|dailymotion\.com|bandcamp\.com)$/;
const KURZ = /^(www\.)?(bit\.ly|t\.co|tinyurl\.com|goo\.gl|is\.gd|v\.gd|ow\.ly|buff\.ly|cutt\.ly|rebrand\.ly|shorturl\.at|rb\.gy|t\.ly|s\.id|tiny\.cc|lnkd\.in|adf\.ly|bl\.ink|dub\.sh|shorter\.me|linktr\.ee|beacons\.ai|allmylinks\.com)$/;
const LANDE = /^(www\.)?(linktr\.ee|beacons\.ai|allmylinks\.com)$/; /* Sammelseiten: haben eine eigene Seite, dort zählen die Links darauf */
const ERW = /(^|\.)(onlyfans|fansly)\.com$/; /* Startseite nennen geht (linkBad entscheidet), einzelne Angebote nicht */
const DATEI = /\.(exe|msi|apk|scr|bat|cmd|com|vbs|jar|dmg|pkg|ps1|hta|iso)$/i;
const MAX = 5, ZEIT = 4000, BYTES = 98304;

/* nur öffentliche Adressen */
function privat(ip){
  if (net.isIPv4(ip)) { const [a, b, c] = ip.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && (b === 168 || (b === 0 && (c === 0 || c === 2)) || (b === 88 && c === 99))) || (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) || (a === 203 && b === 0 && c === 113); }
  if (!net.isIPv6(ip)) return true;
  const x = ip.toLowerCase(); const m = x.match(/^::(?:ffff:(?:0:)?)?(\d+\.\d+\.\d+\.\d+)$/); if (m) return privat(m[1]);
  return !/^[23]/.test(x) || /^2001:(0?:|0000:|db8:|10:|20:|2:)/.test(x) || /^2002:/.test(x); /* nur weltweit gültige Adressen, ohne Tunnel */
}
const DOH = new Map();
async function liste(host, holen = fetch){ /* 'ok' | 'porno' | 'schad' | 'unklar' */
  const k = host.replace(/\.$/, ''), a = DOH.get(k); if (a && Date.now() - a.t < 6 * 3600e3) return a.v; let v = 'unklar';
  try { const r = await holen('https://family.cloudflare-dns.com/dns-query?type=A&name=' + encodeURIComponent(k), {headers:{accept:'application/dns-json'}, signal:AbortSignal.timeout(ZEIT)}), d = await r.json();
    const c = String(d.Comment || ''), zu = (d.Answer || []).some(x => x.data === '0.0.0.0'); v = zu ? (/\(16\)/.test(c) ? 'schad' : 'porno') : d.Status === 0 ? 'ok' : 'unklar'; } catch {}
  if (v !== 'unklar') { if (DOH.size > 3000) DOH.clear(); DOH.set(k, {v, t:Date.now()}); } return v;
}
/* eine Station holen, ohne Weiterleitung zu folgen; verbunden wird mit der geprüften IP */
async function station(U, adr){
  const host = U.hostname.replace(/^\[|\]$/g, ''), ips = net.isIP(host) ? [{address:host, family:net.isIP(host)}] : await (adr || (h => dns.lookup(h, {all:true})))(host);
  if (!ips.length || ips.some(x => privat(x.address))) return {privat:true};
  const ip = ips[0];
  return new Promise((ok, no) => { let fertig = false; const ende = v => { if (!fertig) { fertig = true; clearTimeout(uhr); ok(v); r.destroy(); } }, uhr = setTimeout(() => { if (!fertig) { fertig = true; r.destroy(); no(new Error('zeit')); } }, ZEIT);
    const r = (U.protocol === 'https:' ? https : http).request({protocol:U.protocol, hostname:host, servername:net.isIP(host) ? undefined : host, path:U.pathname + U.search, method:'GET', agent:false, headers:{'user-agent':'Mozilla/5.0 (compatible; NoctibatLinkCheck/1.0; +https://www.noctibat.com)', accept:'text/html,*/*;q=.5', 'accept-language':'de,en;q=.8'},
      lookup:(h, o, cb) => o && o.all ? cb(null, [ip]) : cb(null, ip.address, ip.family)}, s => {
      if (s.statusCode >= 300 && s.statusCode < 400 && s.headers.location) return ende({nach:s.headers.location});
      const typ = String(s.headers['content-type'] || ''), dis = String(s.headers['content-disposition'] || '');
      if (!/html|xml|^$/.test(typ)) return ende({status:s.statusCode, typ, dis, html:''});
      let b = '', n = 0; s.setEncoding('utf8'); s.on('data', x => { b += x; n += x.length; if (n > BYTES) ende({status:s.statusCode, typ, dis, html:b}); }); s.on('end', () => ende({status:s.statusCode, typ, dis, html:b})); s.on('error', () => ende({status:s.statusCode, typ, dis, html:b})); });
    r.on('error', e => { if (!fertig) { fertig = true; clearTimeout(uhr); no(e); } }); r.end(); });
}
const RTA = /RTA-5042-1996-1400-1577-RTA|<meta[^>]+name=["']?rating["']?[^>]+content=["']?(adult|mature|restricted)|<meta[^>]+content=["']?(adult|mature)["']?[^>]+name=["']?rating/i;
function seite(html){ if (RTA.test(html)) return 'porno'; const kopf = ((html.match(/<title[^>]*>([^<]{0,300})/i) || [])[1] || '') + ' ' + [...html.matchAll(/<meta[^>]+(?:description|og:title|keywords)[^>]*>/gi)].map(m => m[0]).join(' ').slice(0, 1500);
  return (kopf.match(/\b(porn(o|os|hub|star|stars)?|xxx|sex ?(videos?|cams?|chat|treffen)|camgirls?|escorts?|hentai|nude ?(pics|videos?)|nudes)\b/gi) || []).length >= 2 ? 'porno' : ''; }
const meta = (html, U) => { const m = html.match(/<meta[^>]+http-equiv=["']?refresh["']?[^>]*content=["'][^"']*url=([^"'>\s]+)/i) || html.slice(0, 4000).match(/(?:window\.|document\.)?location(?:\.href)?\s*=\s*["'](https?:\/\/[^"']+)["']/i) || html.slice(0, 4000).match(/location\.replace\(["'](https?:\/\/[^"']+)["']\)/i); if (!m) return ''; try { return new URL(m[1].replace(/&amp;/g, '&'), U).href; } catch { return ''; } };

async function linkZiel(url, T = {}){ /* T: Ersatz fürs Testen (liste, adr) */
  let U; try { U = new URL(/^[a-z][a-z0-9+.-]*:/i.test(url) ? url : 'https://' + url); } catch { return {ok:false, g:'unklar'}; }
  const weg = new Set(), sperr = T.liste || liste; let kurz = false;
  for (let i = 0; i <= MAX; i++) {
    if (!/^https?:$/.test(U.protocol) || U.username || U.password || (U.port && !['80', '443'].includes(U.port))) return {ok:false, g:'unklar', i};
    if (linkBad(U.href)) return {ok:false, g:'regel', i};
    const h = U.hostname.toLowerCase(); if (net.isIP(h.replace(/^\[|\]$/g, '')) || !h.includes('.') || /\.(local|internal|localhost|home|lan|onion|test|invalid)$/.test(h)) return {ok:false, g:'unklar', i};
    if (DATEI.test(U.pathname)) return {ok:false, g:'schad', i};
    if (SICHER.test(h) && !KURZ.test(h)) return {ok:true, i};
    if (KURZ.test(h)) kurz = true;
    if (!ERW.test(h)) { const l = await sperr(h); if (l === 'porno' || l === 'schad') return {ok:false, g:l, i}; if (l === 'unklar') return {ok:false, g:'unklar', i}; } else return {ok:true, i};
    if (weg.has(U.href)) return {ok:false, g:'unklar', i}; weg.add(U.href);
    let s; try { s = await station(U, T.adr); } catch { return kurz ? {ok:false, g:'unklar', i} : {ok:true, leer:1, i}; } /* Seite antwortet nicht: der Name selbst ist sauber, nur Kurzlinks bleiben zu */
    if (s.privat) return {ok:false, g:'unklar', i};
    if (/attachment/i.test(s.dis || '') && DATEI.test((s.dis.match(/filename\*?=["']?(?:UTF-8'')?([^"';]+)/i) || [])[1] || '')) return {ok:false, g:'schad', i};
    const n = s.nach || (s.html ? meta(s.html, U) : ''); if (n) { try { U = new URL(n, U); } catch { return {ok:false, g:'unklar', i}; } continue; }
    if (seite(s.html || '')) return {ok:false, g:'porno', i};
    if (KURZ.test(h) && s.html) for (const m of [...new Set([...s.html.matchAll(/href=["'](https?:\/\/[^"']{4,300})["']/gi)].map(m => m[1].replace(/&amp;/g, '&')))].slice(0, 60)) if (linkBad(m)) return {ok:false, g:'regel', i}; /* Linktree & Co.: auch was dort verlinkt ist */
    if (KURZ.test(h) && !LANDE.test(h)) return {ok:false, g:'unklar', i}; /* Kurzlink verrät sein Ziel nicht */
    return {ok:true, i};
  }
  return {ok:false, g:'unklar', i:MAX};
}
module.exports = {linkZiel, privat, liste, seite, station, SICHER};
