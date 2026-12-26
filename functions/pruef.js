/* Noctibat: zentrale Inhalts-Prüfung auf dem Server (26.12.2026)
   Die App prüft schon vor dem Absenden mit denselben Regeln (pruef-regeln.js, erzeugt aus index.html). Hier wird noch einmal geprüft, was wirklich
   in der Datenbank ankommt, damit niemand die App umgehen kann. Neue Bereiche: Eintrag in pruefProfil/pruefNachricht bzw. eigener Auslöser mit pruefText.
   Stufen: 3 = Regelverstoß (Inhalt weg, Hinweis), 4 = schwer (dazu zählt er für eine Auszeit), 5 = extrem (sofort 3 Tage Auszeit, die Owner sieht es oben und entscheidet).
   Verschlüsselte Chats kommen hier nie im Klartext an und werden nicht geprüft.
   Protokoll mod/<id> = {uid, w (wo), k (genauer Ort), st, g (Grund), q (Auszug), ts, ab (wird danach gelöscht), s: offen|ok|bleibt}, liest nur die Owner.
   Hinweis an die Person: data/users/<uid>/nf-mod = {l:{<id>:{w, g, st, ts, s}}}. */
'use strict';
const crypto = require('crypto'), functions = require('firebase-functions/v1'), admin = require('firebase-admin');
const {wfNorm, wfBad, nmBad, linkBad, lnkIn, LNK_RX} = require('./pruef-regeln'), {linkZiel} = require('./linkziel');
const db = admin.firestore(), F = admin.firestore.FieldValue, REGION = 'europe-west3', TAG = 86400e3, AB = 180 * TAG;
const fn = functions.region(REGION).runWith({maxInstances: 10, memory: '256MB', timeoutSeconds: 60}), err = (c, m) => new functions.https.HttpsError(c, m);
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 40);

/* ---------- Text einordnen ---------- */
const KIND = /(kinder|child|kiddie|teen|baby)(porn|sex(?!ual)|fick|nacktbild|nudes)|lolicon/, NAH = /\b(kinder|child|kid|kids|minderjaehrig\w*|underage|loli\w*|paedo\w*|pedo\w*)\b.{0,30}\b(porn\w*|sex\w*|nudes?|nackt\w*)\b/; /* NAH: kann auch eine Warnung sein, darum nur wie jeder andere Verstoß */
const TERROR = /\b(heil hitler|sieg heil|white power|isis terror\w*|1488|gaskammer|judenraus)\b|\b(juden|auslaender|muslime|schwarze) (raus|vergasen|ins gas)\b|\b(kill|gas) (all )?(the )?(jews|muslims|blacks|gays)\b/;
const HASS = /(nigg(er|a)|neger|kanake|judensau|schwuchtel|faggot|tranny|untermensch|schlitzaug|kameltreiber|zigeuner|spast|retard|missgeburt|hurensohn|fotze|kike|chink|paki|hitler|nazi|nsdap|holocaust|auschwitz|kukluxklan|taliban)/;
const DROHUNG = /\b(kill (your ?self|urself)|bring dich um|(toete|erschiess|ritz|erhaeng) dich|geh sterben|kys)\b/;
function grund(t){ const x = wfNorm(t), j = x.replace(/ /g, ''); return KIND.test(x) || KIND.test(j) ? ['kind', 5] : NAH.test(x) ? ['kind', 3] : TERROR.test(x) || /1488|heilhitler|whitepower|judenraus/.test(j) ? ['hass', 4] : HASS.test(j) ? ['hass', 3] : DROHUNG.test(x) ? ['drohung', 3] : /phish|scam|freecoins|gratiscoins|coinhack/.test(j) ? ['betrug', 3] : ['sex', 3]; }
/* {st, g} oder null. art 1 = Name, 2 = Gruppe/Begleiter, 0 = Text */
function pruefText(t, art = 0){ t = String(t || '').slice(0, 20000); if (!t.trim()) return null; if (wfBad(t, art)) { const [g, st] = grund(t); return {st, g}; } if (lnkIn(t)) return {st:3, g:'link'}; return null; }

/* ---------- Links mit echtem Ziel, Ergebnis gemerkt in linkcheck/<hash> ---------- */
const LM = new Map();
async function pruefLink(url){ url = String(url || '').trim().slice(0, 2000); if (!url) return {ok:true}; const k = hash(url), m = LM.get(k); if (m && Date.now() - m.t < 3600e3) return m.v;
  const ref = db.doc('linkcheck/' + k); try { const d = await ref.get(); if (d.exists && Date.now() - d.data().ts < (d.data().g === 'unklar' ? 6e5 : d.data().ok ? 3 * TAG : 30 * TAG)) { const v = {ok:!!d.data().ok, ...(d.data().g ? {g:d.data().g} : {})}; LM.set(k, {v, t:Date.now()}); return v; } } catch {}
  const r = await linkZiel(url), v = {ok:!!r.ok, ...(r.g ? {g:r.g} : {})}; if (LM.size > 2000) LM.clear(); LM.set(k, {v, t:Date.now()}); ref.set({...v, ts:Date.now()}).catch(() => {}); return v; } /* gespeichert wird nur der Hash, nie die Adresse oder wer gefragt hat */
const linksAus = t => [...new Set((String(t || '').match(LNK_RX) || []).map(u => u.replace(/[).,;:!?]+$/, '')).map(u => /^https?:/i.test(u) ? u : 'https://' + u))].slice(0, 8);
async function schlechterLink(t){ for (const u of linksAus(t)) { const r = await pruefLink(u); if (!r.ok) return {st:r.g === 'schad' ? 4 : 3, g:r.g === 'schad' ? 'betrug' : r.g === 'unklar' ? 'linkunklar' : 'link'}; } return null; }
/* alles zusammen: Text, dann Linkziele */
async function pruefAlles(t, art = 0){ return pruefText(t, art) || (/\.[a-z]{2}|:\/\//i.test(t || '') ? await schlechterLink(t) : null); }

/* ---------- Verstoß festhalten, Hinweis, Wiederholung ---------- */
let OWN = null, OWNT = 0; async function ownerUid(){ if (!OWN || Date.now() - OWNT > 6e5) { try { OWN = (await db.doc('site/owner').get()).data()?.uid || null; OWNT = Date.now(); } catch {} } return OWN; }
const okHash = (w, t) => hash(w + '|' + wfNorm(t) + '|' + String(t).length);
async function erlaubt(w, t){ try { return (await db.doc('modok/' + okHash(w, t)).get()).exists; } catch { return false; } } /* von der Owner freigegeben */
const GRUND_AZ = {kind:'nackt', sex:'nackt', hass:'mobbing', drohung:'mobbing', betrug:'betrug', link:'link', linkunklar:'link'};
async function verstoss(uid, x){ const id = hash([uid, x.w, x.k || '', x.q].join('|')).slice(0, 24), ref = db.doc('mod/' + id), ts = Date.now();
  if ((await ref.get()).exists) return id; /* derselbe Inhalt nochmal (z. B. alter Stand vom Gerät) zählt nur einmal */
  await ref.set({uid, w:x.w, k:x.k || '', st:x.st, g:x.g, q:String(x.q || '').slice(0, 200), h:okHash(x.w, x.q), ts, ab:ts + AB, s:'offen'});
  await db.doc('data/users/' + uid + '/nf-mod').set({l:{[id]:{w:x.w, g:x.g, st:x.st, ts, s:'offen', ...(['profil', 'link'].includes(x.w) ? {f:x.k} : {})}}}, {merge:true});
  const n = (await db.collection('mod').where('uid', '==', uid).limit(100).get()).docs.map(d => d.data()).filter(d => d.s !== 'ok' && d.g !== 'linkunklar');
  const woche = n.filter(d => ts - d.ts < 7 * TAG), schwer = woche.filter(d => d.st >= 4).length, tage = x.st >= 5 || schwer >= 2 || woche.length >= 5 ? 3 : 0; /* mehr entscheidet nur ein Mensch (Owner-Bereich) */
  if (tage) { const a = db.doc('auszeit/' + uid), d = await a.get(); if (!d.exists || d.data().bis < ts + tage * TAG - 6e4) await a.set({bis:ts + tage * TAG, g:[...new Set(woche.map(y => GRUND_AZ[y.g] || 'anders'))].slice(0, 5), ts}); }
  const alt = await db.collection('mod').where('ab', '<', ts).limit(20).get(); await Promise.all(alt.docs.map(d => d.ref.delete())); /* Aufbewahrung: 180 Tage */
  console.log('PRUEF', x.w, x.g, x.st); return id; }

/* ---------- Auslöser ---------- */
const TXT = ['headline', 'about', 'mood', 'hobbies', 'music', 'films', 'games2'], gleich = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const texte = (v, d = 0, l = []) => { if (typeof v === 'string') { if (v.length < 4000 && !v.startsWith('data:')) l.push(v); } else if (v && typeof v === 'object' && d < 5) for (const k in v) if (!['img', 'src', 'art', 'pv', 'th', 'v', 'k', 'id', 'mu', 'c', 'pid', 'a', 'lk'].includes(k)) texte(v[k], d + 1, l); return l; };
exports.pruefProfil = fn.firestore.document('profiles/{uid}').onWrite(async (ch, ctx) => { const uid = ctx.params.uid; if (!ch.after.exists || uid === await ownerUid()) return null;
  const n = ch.after.data(), a = ch.before.exists ? ch.before.data() : {}, neu = {}, V = [];
  for (const f of TXT) if (n[f] && !gleich(n[f], a[f])) { const r = await pruefAlles(n[f]); if (r && !await erlaubt('profil', n[f])) { neu[f] = ''; V.push({w:'profil', k:f, q:n[f], ...r}); } }
  if (n.name && n.name !== a.name) { const r = pruefText(n.name, 1); if (r && !await erlaubt('name', n.name)) { neu.name = 'Mitglied'; V.push({w:'name', k:'n', q:n.name, ...r}); } }
  if (n.links && !gleich(n.links, a.links)) for (const [k, v] of Object.entries(n.links)) { if (!v || v === a.links?.[k]) continue; const r = /[/.]/.test(v) && (k === 'web' || /^https?:/i.test(v)) ? await schlechterLink(/^https?:/i.test(v) ? v : 'https://' + v) || (linkBad(v) ? {st:3, g:'link'} : null) : nmBad(v, true) ? {st:3, g:grund(v)[0]} : null;
    if (r && !await erlaubt('link', v)) { neu['links.' + k] = ''; V.push({w:'link', k, q:v, ...r}); } }
  const altP = new Map((a.posts || []).map(p => [p.id, JSON.stringify([p.text, p.url, p.lp, p.poll])])), weg = [];
  for (const p of n.posts || []) { const j = JSON.stringify([p.text, p.url, p.lp, p.poll]); if (altP.get(p.id) === j) continue; const t = [p.text, p.url, ...texte(p.poll)].filter(Boolean).join('\n'); if (!t) continue; const r = await pruefAlles(t); if (r && !await erlaubt('beitrag', t)) { weg.push(p.id); V.push({w:'beitrag', k:p.id, q:t, ...r}); } }
  if (weg.length) { neu.posts = n.posts.filter(p => !weg.includes(p.id)); if (n.lastPost && weg.includes(n.lastPost.id)) neu.lastPost = null; }
  const altS = new Map((a.stories || []).map(s => [s.id, JSON.stringify(texte(s))])), wegS = [];
  for (const s of n.stories || []) { const l = texte(s); if (!l.length || altS.get(s.id) === JSON.stringify(l)) continue; const t = l.join('\n'); const r = await pruefAlles(t); if (r && !await erlaubt('story', t)) { wegS.push(s.id); V.push({w:'story', k:s.id, q:t, ...r}); } }
  if (wegS.length) neu.stories = n.stories.filter(s => !wegS.includes(s.id));
  const hl = (n.hl || []).filter(h => h && typeof h.n === 'string' && wfBad(h.n)); if (hl.length && !gleich(n.hl, a.hl)) { neu.hl = n.hl.filter(h => !hl.includes(h)); V.push({w:'profil', k:'hl', q:hl[0].n, ...pruefText(hl[0].n)}); }
  if (!V.length) return null;
  await ch.after.ref.update(neu);
  if (weg.length) { const ts = Date.now(); await db.doc('data/users/' + uid + '/nf-seen').set({t:Object.fromEntries(weg.map(id => [id, ts]))}, {merge:true}); /* legt den Beitrag auf allen Geräten nach „Zuletzt gelöscht“ */
    await Promise.all(weg.map(id => db.doc(`chats/pi_${uid}_${id}/m/${uid}_weg`).set({kind:'weg', by:uid, ts}))); } /* auch aus Reposts */
  for (const v of V) await verstoss(uid, v); return null; });

exports.pruefName = fn.firestore.document('handles/{uid}').onWrite(async (ch, ctx) => { const uid = ctx.params.uid; if (!ch.after.exists || uid === await ownerUid()) return null; const n = ch.after.data(), a = ch.before.exists ? ch.before.data() : {}; if (n.h === a.h && n.n === a.n) return null;
  const h = n.h && n.h !== a.h && pruefText(n.h, 1), m = n.n && n.n !== a.n && pruefText(n.n, 1); const bh = h && !await erlaubt('name', n.h), bn = m && !await erlaubt('name', n.n); if (!bh && !bn) return null;
  const nh = bh ? 'mitglied.' + hash(uid).slice(0, 6) : n.h || '', nn = bn ? 'Mitglied' : n.n || '', t = Date.now(); /* ov: das Gerät der Person übernimmt den neuen Namen (v1465) */
  await ch.after.ref.update({h:nh, n:nn, ht:t, ov:{h:nh, n:nn, t}}); await db.doc('profiles/' + uid).update({...(nh ? {handle:nh} : {}), name:nn}).catch(() => {});
  if (bh) await verstoss(uid, {w:'name', k:'h', q:n.h, ...h}); if (bn) await verstoss(uid, {w:'name', k:'n', q:n.n, ...m}); return null; });

/* Kommentare, Gästebuch, öffentliche Gruppen, Raumchat, Story-Antworten … (chats/<id>/m). Verschlüsselte Nachrichten haben e2e und keinen Text. */
exports.pruefNachricht = fn.firestore.document('chats/{cid}/m/{mid}').onWrite(async (ch, ctx) => { if (!ch.after.exists) return null; const n = ch.after.data(), {cid, mid} = ctx.params; if (n.e2e || /^(dm|pimg|sv|pvw|pv|ment|snd|fan)_/.test(cid)) return null;
  const t = [n.text, n.url, n.t].filter(x => typeof x === 'string' && x).join('\n'); if (!t) return null; const a = ch.before.exists ? ch.before.data() : {}; if (t === [a.text, a.url, a.t].filter(x => typeof x === 'string' && x).join('\n')) return null;
  const r = await pruefAlles(t); if (!r) return null; const uid = String(n.from || n.by || ''); if (!uid || uid === await ownerUid() || await erlaubt('kommentar', t)) return null;
  const w = cid.startsWith('wall_') ? 'gaestebuch' : cid.startsWith('pi_') ? 'kommentar' : cid.startsWith('zimmer_') ? 'raum' : cid.startsWith('g') ? 'gruppe' : 'kommentar';
  await ch.after.ref.delete(); if (w === 'gruppe') await db.doc('chats/' + cid).update({lastText:''}).catch(() => {}); await verstoss(uid, {w, k:cid + '/' + mid, q:t, ...r}); return null; });

/* Gruppen: Name und Beschreibung (auch bei privaten Gruppen stehen beide offen in der Datenbank) */
exports.pruefGruppe = fn.firestore.document('chats/{cid}').onWrite(async (ch, ctx) => { if (!ch.after.exists) return null; const n = ch.after.data(), a = ch.before.exists ? ch.before.data() : {}, neu = {}, V = [];
  if (typeof n.name === 'string' && n.name !== a.name) { const r = pruefText(n.name, 2); if (r) { neu.name = 'Gruppe'; V.push({w:'gruppe', k:ctx.params.cid + '/name', q:n.name, ...r}); } }
  if (typeof n.desc === 'string' && n.desc !== a.desc) { const r = await pruefAlles(n.desc); if (r) { neu.desc = ''; V.push({w:'gruppe', k:ctx.params.cid + '/desc', q:n.desc, ...r}); } }
  if (!V.length) return null; const uid = n.createdBy; if (uid && uid === await ownerUid()) return null; await ch.after.ref.update(neu); if (uid && !ch.before.exists) for (const v of V) await verstoss(uid, v); return null; }); /* später geänderte Namen: wer es war, steht nicht dabei, darum nur zurücksetzen */

/* Musiker-Seiten und Sticker-Laden */
exports.pruefMusik = fn.firestore.document('profiles/{uid}/mus/info').onWrite(async (ch, ctx) => { if (!ch.after.exists) return null; const n = ch.after.data(), a = ch.before.exists ? ch.before.data() : {}, uid = ctx.params.uid, neu = {}, V = [];
  for (const [k, v] of Object.entries(n.ln || {})) if (v && v !== a.ln?.[k]) { const r = await schlechterLink(v); if (r) { neu['ln.' + k] = ''; V.push({w:'musik', k, q:v, ...r}); } }
  if (!gleich(n.rel, a.rel)) { const weg = []; for (const x of n.rel || []) { const r = pruefText(x.t) || await schlechterLink(x.u); if (r) { weg.push(x.id); V.push({w:'musik', k:x.id, q:[x.t, x.u].join('\n'), ...r}); } } if (weg.length) neu.rel = n.rel.filter(x => !weg.includes(x.id)); }
  if (V.length) { await ch.after.ref.update(neu); for (const v of V) await verstoss(uid, v); } return null; });

/* ---------- Aufrufe aus der App ---------- */
const TEMPO = new Map(); const zuViel = uid => { const t = Date.now(), l = (TEMPO.get(uid) || []).filter(x => t - x < 60000); l.push(t); if (TEMPO.size > 5000) TEMPO.clear(); TEMPO.set(uid, l); return l.length > 40; };
/* Vor dem Veröffentlichen: {t:Text, u:[Links]} → {ok} oder {ok:false, g}. Aus verschlüsselten Chats ruft die App das nicht auf. */
exports.pruefVorher = fn.https.onCall(async (d, ctx) => { const uid = ctx.auth && ctx.auth.uid; if (!uid) throw err('unauthenticated', 'Bitte melde dich an.'); if (d && d.warm) return {ok:true}; if (zuViel(uid)) throw err('resource-exhausted', 'Zu viele Anfragen.');
  const t = String(d && d.t || '').slice(0, 20000), u = (Array.isArray(d && d.u) ? d.u : []).filter(x => typeof x === 'string').slice(0, 8); const r = pruefText(t) || await schlechterLink([...linksAus(t), ...u].join('\n')); return r ? {ok:false, g:r.g} : {ok:true}; });
/* Entscheidung der Owner: {id, ok:true|false}. Freigegeben = derselbe Inhalt geht künftig durch, ein Beitrag kommt von selbst zurück. */
exports.pruefEntscheid = fn.https.onCall(async (d, ctx) => { const uid = ctx.auth && ctx.auth.uid; if (!uid || uid !== await ownerUid() || String(ctx.auth.token.email || '').toLowerCase() !== 'inayafrings@gmail.com') throw err('permission-denied', 'Nur die Owner.');
  const ref = db.doc('mod/' + String(d && d.id || '').replace(/[^a-f0-9]/g, '').slice(0, 24) || 'x'), m = await ref.get(); if (!m.exists) throw err('not-found', 'Gibt es nicht mehr.'); const x = m.data(), s = d.ok ? 'ok' : 'bleibt';
  await ref.update({s, st2:Date.now()}); await db.doc('data/users/' + x.uid + '/nf-mod').set({l:{[ref.id]:{s, ts2:Date.now()}}}, {merge:true});
  if (d.ok) { await db.doc('modok/' + x.h).set({ts:Date.now()}); if (x.w === 'beitrag') { await db.doc('data/users/' + x.uid + '/nf-seen').set({t:{[x.k]:-Date.now()}}, {merge:true}); await db.doc(`chats/pi_${x.uid}_${x.k}/m/${x.uid}_weg`).delete().catch(() => {}); } }
  const E = await db.collection('reports').where('k', '==', 'mod:' + ref.id).get(); await Promise.all(E.docs.map(q => q.ref.delete())); return {ok:true}; });
Object.assign(exports, {_test:{pruefText, grund, linksAus}});
