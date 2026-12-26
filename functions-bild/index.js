/* Noctibat: Bilder und Videos prüfen, bevor andere sie sehen (27.12.2026)
   Das Ergebnis steht als Feld ok am Bild selbst: 1 unbedenklich, 2 sensibel (App zeigt eine Abdeckung), 0 gesperrt. Die Datenbank-Regeln geben ein Bild
   anderen erst heraus, wenn ok 1 oder 2 ist, und niemand kann das Feld selbst setzen. Die Person selbst sieht ihr Bild immer, die Owner auch.
   - bildDok:    chats/pimg_<uid>/m/<id> (Beiträge, Sticker, Tattoos) und Bilder in Kommentaren, Gästebuch, öffentlichen Gruppen
   - bildStory:  profiles/<uid>/story/<id>
   - bildProfil: Profilbild, Titelbild, Namens-Kasten, Highlight-Bilder (stehen im Profil, werden bei Verstoß entfernt)
   - bildGruppe: Gruppenbild
   - bildVideo:  ruft die App nach dem Hochladen auf (profiles/<uid>/pv_… oder sv_…/c0)
   - bildAlt:    Auftrag bildjob/<id> prüft einmal alles, was es vorher schon gab
   Verschlüsselte Chats: Der Server sieht dort nur unlesbare Daten und prüft nichts. */
'use strict';
const functions = require('firebase-functions/v1'), admin = require('firebase-admin'); admin.initializeApp();
const {FieldValue: FV} = require('firebase-admin/firestore'), db = admin.firestore(), fs = require('fs'), os = require('os'), path = require('path'), {spawn} = require('child_process'), crypto = require('crypto'), sharp = require('sharp');
const {verstoss, ownerUid} = require('./verstoss'), {urteil} = require('./urteil');
const fn = functions.region('europe-west3').runWith({maxInstances: 6, memory: '2GB', timeoutSeconds: 120}), lang = functions.region('europe-west3').runWith({maxInstances: 1, memory: '2GB', timeoutSeconds: 540}), err = (c, m) => new functions.https.HttpsError(c, m);
const DATA = /^data:(image\/(?:jpeg|png|webp|gif)|video\/(?:mp4|webm|quicktime))[^,]{0,60};base64,/i, h = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 40);

/* bewegte Bilder (GIF, WebP): bis zu 6 Einzelbilder, damit sich hinter dem ersten nichts versteckt */
async function rahmen(b){ try { const n = (await sharp(b).metadata()).pages || 1; if (n < 2) return [b]; return await Promise.all([...new Set([0, .2, .4, .6, .8, 1].map(x => Math.round(x * (n - 1))))].map(page => sharp(b, {page}).png().toBuffer())); } catch { return [b]; } }
/* ein Bild (Buffer), Ergebnis je Inhalt gemerkt: dasselbe Bild wird nur einmal gerechnet */
async function bild(b){ const k = h(b), ref = db.doc('bildok/' + k); try { const d = await ref.get(); if (d.exists) return {ok: d.data().ok, g: d.data().g, st: d.data().st, b: k}; } catch {}
  let u; try { u = await urteil(b); } catch (e) { if (/Modell|fetch/.test(e.message)) throw e; console.warn('BILD unlesbar', e.message); return {ok: 0, g: 'unklar', b: k}; } await ref.set({...u, ts: Date.now()}).catch(() => {}); return {...u, b: k}; }
const schlimm = l => l.reduce((a, x) => !x ? a : !a ? x : x.ok === 0 && a.ok !== 0 ? x : x.ok === 2 && a.ok === 1 ? x : a, null) || {ok: 1};
/* Standbilder aus einem Video: gleichmäßig verteilt, höchstens 12 */
async function standbilder(b){ const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'v')), f = path.join(dir, 'v'); fs.writeFileSync(f, b); const ff = process.env.NF_FFMPEG || require('ffmpeg-static');
  const lauf = a => new Promise((ok, no) => { const p = spawn(ff, a), z = []; let s = ''; const t = setTimeout(() => p.kill('SIGKILL'), 60000); p.stderr.on('data', x => s += x); p.on('error', no); p.on('close', c => { clearTimeout(t); ok({c, s}); }); });
  try { const i = await lauf(['-hide_banner', '-protocol_whitelist', 'file', '-i', f]), m = i.s.match(/Duration: (\d+):(\d+):([\d.]+)/), d = m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : 0, r = d > 12 ? 12 / d : 1;
    await lauf(['-hide_banner', '-loglevel', 'error', '-protocol_whitelist', 'file', '-i', f, '-vf', `fps=${r.toFixed(4)},scale='min(640,iw)':-2`, '-frames:v', '12', '-q:v', '4', path.join(dir, 'b%02d.jpg')]);
    let l = fs.readdirSync(dir).filter(x => x.endsWith('.jpg')).sort(); if (!l.length) { await lauf(['-hide_banner', '-loglevel', 'error', '-protocol_whitelist', 'file', '-i', f, '-frames:v', '1', path.join(dir, 'b00.jpg')]); l = fs.readdirSync(dir).filter(x => x.endsWith('.jpg')); }
    return l.map(x => fs.readFileSync(path.join(dir, x))); } finally { fs.rmSync(dir, {recursive: true, force: true}); } }
async function video(b){ const l = await standbilder(b); if (!l.length) return {ok: 0, g: 'unklar'}; const u = []; for (const x of l) { const r = await bild(x); u.push(r); if (r.ok === 0 && r.g !== 'unklar') break; } return schlimm(u.filter(x => x.g !== 'unklar').length ? u.filter(x => x.g !== 'unklar') : u); }
const daten = s => { const m = typeof s === 'string' && s.match(DATA); return m ? {v: /^video/i.test(m[1]), b: Buffer.from(s.slice(m[0].length), 'base64')} : null; };
const eins = async s => { const d = daten(s); if (!d) return null; if (d.v) return video(d.b); const l = []; for (const x of await rahmen(d.b)) l.push(await bild(x)); return schlimm(l); };
/* alle eingebetteten Bilder und Videos in einem Dokument */
function suche(v, t = 0, l = []){ if (typeof v === 'string') { if (DATA.test(v)) l.push(v); } else if (v && typeof v === 'object' && t < 6 && !Buffer.isBuffer(v)) for (const k in v) suche(v[k], t + 1, l); return l; }
async function alle(v){ const u = []; for (const s of suche(v).slice(0, 45)) u.push(await eins(s)); return schlimm(u); }
const abdruck = v => h(suche(v).map(s => s.length + s.slice(-200) + s.slice(200, 400)).join('|'));

async function dokPruefen(ref, n, alt){ const [, cid, , mid] = ref.path.split('/'), pimg = /^pimg_/.test(cid); if (!suche(n).length) return null;
  if (cid === 'pimg_vth') return n.ok === 1 ? null : ref.update({ok: 1}); /* Vorschaubilder von YouTube & Co. */
  const u = await alle(n), ist = await ref.get(); if (!ist.exists || abdruck(ist.data()) !== abdruck(n)) return null; /* inzwischen ausgetauscht: der nächste Aufruf prüft */
  const uid = String(n.by || n.from || (pimg ? cid.slice(5) : '')), own = uid && uid === await ownerUid(); const ok = u.ok === 0 && own ? 2 : u.ok;
  if (ok === 0 && !pimg) { await ref.delete(); if (uid && u.g !== 'unklar') await verstoss(uid, {w: 'bild', k: 'kommentar', q: 'Bild ' + (u.b || ''), st: u.st || 3, g: u.g, b: u.b || ''}); return ok; } /* Kommentar, Gästebuch, Gruppe: ganz weg */
  await ref.update({ok, ...(ok !== 1 ? {og: u.g || ''} : {og: FV.delete()})});
  if (ok === 0 && uid && u.g !== 'unklar') { if (!alt && pimg && !/^(ps_|tt_)/.test(mid)) { const pid = mid.replace(/_\d+$/, ''), ts = Date.now(); await db.doc('data/users/' + uid + '/nf-seen').set({t: {[pid]: ts}}, {merge: true}); await db.doc(`chats/pi_${uid}_${pid}/m/${uid}_weg`).set({kind: 'weg', by: uid, ts}); }
    await verstoss(uid, {w: 'bild', k: ref.path, q: 'Bild ' + (u.b || ''), st: alt ? 3 : u.st || 3, g: u.g, b: u.b || ''}); } return ok; }
exports.bildDok = fn.firestore.document('chats/{cid}/m/{mid}').onWrite(async (ch, ctx) => { const cid = ctx.params.cid; if (!ch.after.exists || /^(dm|ment|sv|sl|pvw|pv|snd|fan|ssh|sq)_/.test(cid)) return null; const n = ch.after.data(); if (n.e2e) return null; if (!suche(n).length) return null;
  if (n.ok !== undefined && ch.before.exists && abdruck(ch.before.data()) === abdruck(n)) return null; await dokPruefen(ch.after.ref, n); return null; });
exports.bildStory = fn.firestore.document('profiles/{uid}/{sub}/{id}').onWrite(async (ch, ctx) => { const {uid, sub, id} = ctx.params; if (!ch.after.exists || !(sub === 'story' || /^stph_/.test(sub))) return null; const n = ch.after.data(); if (n.ok !== undefined && ch.before.exists && abdruck(ch.before.data()) === abdruck(n)) return null; await storyPruefen(ch.after.ref, n, uid, sub === 'story' ? id : ''); return null; });
async function storyPruefen(ref, n, uid, id, alt){ const u = await alle(n), ok = u.ok === 0 && uid === await ownerUid() ? 2 : u.ok; await ref.update({ok, ...(ok !== 1 ? {og: u.g || ''} : {})}).catch(() => {}); if (ok === 0 && u.g !== 'unklar') await verstoss(uid, {w: 'bild', k: ref.path, q: 'Story ' + (id || ''), st: alt ? 3 : u.st || 3, g: u.g, b: u.b || ''}); return ok; }
/* Bilder, die direkt im Profil stehen: hier gibt es keine Abdeckung, Verstöße werden entfernt */
exports.bildProfil = fn.firestore.document('profiles/{uid}').onWrite(async (ch, ctx) => { const uid = ctx.params.uid; if (!ch.after.exists) return null; const n = ch.after.data(), a = ch.before.exists ? ch.before.data() : {}, neu = {}, V = []; if (uid === await ownerUid()) return null;
  for (const [k, w, x] of [['pic', n.pic, a.pic], ['cover', n.cover, a.cover], ['banner', n.banner && n.banner.img, a.banner && a.banner.img]]) if (w && w !== x) { const u = await eins(w); if (u && u.ok === 0 && u.g !== 'unklar') { neu[k === 'banner' ? 'banner.img' : k] = null; V.push({k, u}); } }
  const alt = new Set((a.hl || []).map(x => x && x.c)); if ((n.hl || []).some(x => x && x.c && !alt.has(x.c))) { const l = []; let ch2 = false; for (const x of n.hl) { const u = x && x.c && !alt.has(x.c) ? await eins(x.c) : null; if (u && u.ok === 0) { l.push({...x, c: ''}); ch2 = true; V.push({k: 'hl', u}); } else l.push(x); } if (ch2) neu.hl = l; }
  const altB = new Map((a.posts || []).map(p => [p.id, abdruck({i: p.img, g: p.gal, c: p.clip})])); const P = []; let chP = false; for (const p of n.posts || []) { const t = {i: p.img, g: p.gal, c: p.clip}; if (suche(t).length && altB.get(p.id) !== abdruck(t)) { const u = await alle(t); if (u.ok === 0 && u.g !== 'unklar') { chP = true; V.push({k: 'beitrag', u}); P.push({...p, img: '', gal: null, clip: null}); continue; } } P.push(p); } if (chP) neu.posts = P;
  if (V.length) { await ch.after.ref.update(neu); for (const x of V) await verstoss(uid, {w: 'bild', k: x.k, q: 'Profil ' + x.k + ' ' + (x.u.b || ''), st: x.u.st || 3, g: x.u.g, b: x.u.b || ''}); } return null; });
exports.bildGruppe = fn.firestore.document('chats/{cid}').onWrite(async ch => { if (!ch.after.exists) return null; const n = ch.after.data(), a = ch.before.exists ? ch.before.data() : {}; if (!n.pic || n.pic === a.pic) return null; const u = await eins(n.pic); if (u && u.ok === 0 && u.g !== 'unklar') { await ch.after.ref.update({pic: ''}); if (n.createdBy && !ch.before.exists) await verstoss(n.createdBy, {w: 'bild', k: ch.after.ref.path, q: 'Gruppenbild ' + (u.b || ''), st: u.st || 3, g: u.g, b: ''}); } return null; });

/* Beginn einer echten Videodatei? Sonst ist es ein verschlüsseltes Video aus einem privaten Chat, das ohne Schlüssel niemand abspielen kann */
const istVideo = b => b.length > 12 && (b.toString('latin1', 4, 8) === 'ftyp' || /^(moov|mdat|wide|free|skip)$/.test(b.toString('latin1', 4, 8)) || b.readUInt32BE(0) === 0x1a45dfa3 || b.toString('latin1', 0, 4) === 'RIFF' || b.toString('latin1', 0, 4) === 'OggS' || b.readUInt32BE(0) === 0x1ba || b.readUInt32BE(0) === 0x1b3 || b[0] === 0x47 && b[188] === 0x47 || b.toString('latin1', 0, 3) === 'FLV');
async function videoPruefen(uid, base, alt){ const col = db.collection(`profiles/${uid}/${base}`), c0 = await col.doc('c0').get(); if (!c0.exists) return {ok: 0, g: 'fehlt'}; const v = c0.data().v; if (c0.data().ok !== undefined && c0.data().okv === v) return {ok: c0.data().ok, g: c0.data().og};
  const T = [c0.data().d || '']; for (let i = 1; i < 400; i += 10) { const l = await Promise.all(Array.from({length: 10}, (_, j) => col.doc('c' + (i + j)).get())); let ende = false; for (const d of l) { if (!d.exists || d.data().v !== v) { ende = true; break; } T.push(d.data().d || ''); } if (ende) break; }
  const b = Buffer.from(T.join(''), 'base64'); if (!b.length) return {ok: 0, g: 'fehlt'}; const u = istVideo(b) ? await video(b) : {ok: 1}, ok = u.ok === 0 && uid === await ownerUid() ? 2 : u.ok;
  await c0.ref.update({ok, okv: v, ...(ok !== 1 ? {og: u.g || ''} : {})}); if (ok === 0 && u.g !== 'unklar') { const pid = (base.match(/^pv_([a-z0-9]+)/i) || [])[1]; if (pid && !alt) { const ts = Date.now(); await db.doc('data/users/' + uid + '/nf-seen').set({t: {[pid]: ts}}, {merge: true}); await db.doc(`chats/pi_${uid}_${pid}/m/${uid}_weg`).set({kind: 'weg', by: uid, ts}); } await verstoss(uid, {w: 'bild', k: c0.ref.path, q: 'Video ' + base, st: alt ? 3 : u.st || 3, g: u.g, b: ''}); } return {ok, g: u.g}; }
exports.bildVideo = fn.https.onCall(async (d, ctx) => { const uid = ctx.auth && ctx.auth.uid; if (!uid) throw err('unauthenticated', 'Bitte melde dich an.'); const base = String(d && d.base || ''); if (!/^(pv|sv)_[A-Za-z0-9_-]{1,80}$/.test(base)) throw err('invalid-argument', 'Unbekanntes Video.'); const wer = /^[A-Za-z0-9]{10,60}$/.test(String(d.u || '')) ? d.u : uid; /* auch wer ein Video ansehen will, darf die Prüfung anstoßen */ const r = await videoPruefen(wer, base); return {ok: r.ok, g: r.g || ''}; });

/* einmalig: alles von früher. Läuft höchstens 8 Minuten und legt dann den nächsten Auftrag an. */
exports.bildAlt = lang.firestore.document('bildjob/{id}').onCreate(async (snap, ctx) => { const t0 = Date.now(), J = snap.data() || {}, S = {n: 0, sens: 0, weg: 0, ...(J.S || {})}, zeit = () => Date.now() - t0 > 460000, U = (await db.collection('handles').select().get()).docs.map(d => d.id).sort(); let i = +J.i || 0;
  const zaehl = ok => { S.n++; if (ok === 2) S.sens++; if (ok === 0) S.weg++; };
  for (; i < U.length; i++) { const uid = U[i]; if (zeit()) break; let halb = false;
    for (const c of [`chats/pimg_${uid}/m`, `profiles/${uid}/story`]) for (const r of await db.collection(c).listDocuments()) { if (zeit()) { halb = true; break; } const d = await r.get(); if (!d.exists || d.data().ok !== undefined) continue; try { zaehl(c.startsWith('chats') ? suche(d.data()).length ? await dokPruefen(r, d.data(), 1) : (await r.update({ok: 1}), 1) : await storyPruefen(r, d.data(), uid, r.id, 1)); } catch (e) { console.warn('ALT', r.path, e.message); } }
    for (const c of await db.doc('profiles/' + uid).listCollections()) { if (halb || zeit()) { halb = true; break; } if (/^stph_/.test(c.id)) for (const r of await c.listDocuments()) { const d = await r.get(); if (d.exists && d.data().ok === undefined) zaehl(await storyPruefen(r, d.data(), uid, '', 1)); } if (/^(pv|sv)_/.test(c.id)) try { zaehl((await videoPruefen(uid, c.id, 1)).ok); } catch (e) { console.warn('ALT', c.path, e.message); } }
    if (halb) break; }
  const fertig = i >= U.length; await snap.ref.update({fertig: Date.now(), bis: i, S, ganz: fertig}); if (!fertig) await db.collection('bildjob').add({i, S, ts: Date.now()}); else { const r = db.doc('chats/pimg_vth'); for (const x of await r.collection('m').listDocuments()) await x.update({ok: 1}).catch(() => {}); } console.log('ALT', JSON.stringify(S), i, U.length); return null; });
