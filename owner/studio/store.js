/* Noctibat Fashion-Studio: Anmeldung und Speicher.
   noctibat.com: Firebase (gleiche Anmeldung wie Noctibat), Daten in Firestore studio/… – laut Regeln nur für die Owner.
   localhost: IndexedDB im Browser, damit sich das Studio ohne Konto testen lässt (es geht nichts ins echte Projekt). */
const FB = {config: {apiKey: 'AIzaSyBAN0OV756ln_ELGwTgcS6yvHYL3m_VeRQ', authDomain: 'nachtfalter-fe3d1.firebaseapp.com', projectId: 'nachtfalter-fe3d1',
 storageBucket: 'nachtfalter-fe3d1.firebasestorage.app', messagingSenderId: '276441792597', appId: '1:276441792597:web:aa561493db5fbfcd33d4dc'}};
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && !new URLSearchParams(location.search).has('fb') && !new URLSearchParams(location.search).has('emu');
const EMU = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has('emu');   /* nur zum Testen: Firebase-Emulator (Projekt demo-noctibat) */
let fbAuth = null, fbDb = null, fbUser = null;

/* ---------- IndexedDB (nur lokal) ---------- */
let idb = null;
function kvOpen() { return idb || (idb = new Promise((res, rej) => { const r = indexedDB.open('nf-studio', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); }
async function kvGet(k) { const d = await kvOpen(); return new Promise(res => { const t = d.transaction('kv').objectStore('kv').get(k); t.onsuccess = () => res(t.result); t.onerror = () => res(undefined); }); }
async function kvPut(k, v) { const d = await kvOpen(); return new Promise(res => { const t = d.transaction('kv', 'readwrite'); v === undefined ? t.objectStore('kv').delete(k) : t.objectStore('kv').put(v, k); t.oncomplete = () => res(); t.onerror = () => res(); }); }

/* Rollen (Inaya 02.12.2026): 'owner' = Inaya (alles), 'helfer' = von ihr freigeschaltete Konten: entwerfen und speichern nur in den Ordner „Helfer“
   (Entwürfe mit von:'helfer'), nicht veröffentlichen, kein Haut & Augen, keine Grundfigur bearbeiten. Anfrage: studio/data/h/<uid> = {h, n, ts, ok:false},
   Inaya schaltet frei (ok:true) oder lehnt ab (x:true). Durchgesetzt in den Firestore-Regeln. Lokal: ?helfer zeigt die Helfer-Ansicht. */
let ROLLE = 'owner', HELFER = null;
const istHelfer = () => ROLLE === 'helfer';
async function meinName() { try { const d = (await fbDb.doc('handles/' + fbUser.uid).get()).data() || {}; return {h: d.h || '', n: d.n || ''}; } catch (e) { return {h: '', n: ''}; } }
/* Anmeldung abwarten; ok = Owner oder freigeschalteter Helfer */
async function stLogin() {
 if (LOCAL) { if (new URLSearchParams(location.search).has('helfer')) { ROLLE = 'helfer'; HELFER = {uid: 'lokal', h: 'testhelfer', n: 'Test-Helfer'}; } return {ok: true, local: true}; }
 const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(EMU ? {...FB.config, projectId: 'demo-noctibat'} : FB.config); fbAuth = app.auth(); fbDb = app.firestore();
 if (EMU && !fbDb._emu) { fbAuth.useEmulator('http://127.0.0.1:9098'); fbDb.useEmulator('127.0.0.1', 8085); fbDb._emu = 1; }
 fbUser = await new Promise(r => { const off = fbAuth.onAuthStateChanged(u => { off(); r(u); }); });
 if (!fbUser) return {ok: false, why: 'login'};
 /* Owner oder nicht entscheiden die Firestore-Regeln (studio/… nur isOwner()), die Adresse steht nicht im Code */
 try { await fbDb.collection('studio/data/p').limit(1).get(); ROLLE = 'owner'; return {ok: true}; }
 catch (e) { if (!e || e.code !== 'permission-denied') return {ok: false, why: 'netz'}; }
 /* kein Owner: Helfer? Sonst Anfrage stellen (einmal), dann warten, bis Inaya freischaltet */
 const ref = fbDb.doc('studio/data/h/' + fbUser.uid); let d = null;
 try { const s = await ref.get(); d = s.exists ? s.data() : null; } catch (e) { return {ok: false, why: e && e.code === 'permission-denied' ? 'regeln' : 'netz'}; }
 if (!d) { const nm = await meinName(); d = {h: nm.h, n: nm.n, ts: Date.now(), ok: false}; try { await ref.set(d); } catch (e) { return {ok: false, why: e && e.code === 'permission-denied' ? 'regeln' : 'netz'}; } }
 if (d.ok === true) { ROLLE = 'helfer'; HELFER = {uid: fbUser.uid, h: d.h || '', n: d.n || ''}; return {ok: true}; }
 return {ok: false, why: d.x ? 'abgelehnt' : 'warten', h: d.h || '', ref};
}
async function stEmailLogin(email, pw) { await fbAuth.signInWithEmailAndPassword(email, pw); return stLogin(); }

/* Kennung für Aufträge: wer ihn gestellt hat (Regeln: Helfer sehen nur ihre eigenen) */
const jobBy = () => fbUser ? {by: fbUser.uid} : {};
/* ---------- Speicher: Projekte (Entwürfe) und Bilder ---------- */
const CHUNK = 700000;                                                   /* Firestore-Dokumente höchstens 1 MB */
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const STORE = {
 async listProjects() {
  if (LOCAL) { const l = (await kvGet('p:list')) || []; return istHelfer() ? l.filter(p => p.von === 'helfer' || /^fig_/.test(p.id)) : l; }
  if (istHelfer()) {   /* Helfer lesen nur den Ordner „Helfer“ und die ausgebesserten Grundfiguren */
   const [q, f] = await Promise.all([fbDb.collection('studio/data/p').where('von', '==', 'helfer').get(), Promise.all(['fig_frau', 'fig_mann'].map(id => fbDb.doc('studio/data/p/' + id).get().catch(() => null)))]);
   return [...q.docs, ...f.filter(x => x && x.exists)].map(d => ({...d.data(), id: d.id}));
  }
  const q = await fbDb.collection('studio/data/p').get(); return q.docs.map(d => ({...d.data(), id: d.id}));
 },
 /* Objekte der Owner für die Galerie der Helfer (nur lesen) */
 async listObjekte() {
  if (!istHelfer()) return [];
  if (LOCAL) return ((await kvGet('p:list')) || []).filter(p => p.k === 'objekt' && p.von !== 'helfer' && !p.del);
  const q = await fbDb.collection('studio/data/p').where('k', '==', 'objekt').get(); return q.docs.map(d => ({...d.data(), id: d.id})).filter(p => p.von !== 'helfer' && !p.del);
 },
 async saveProject(p) {
  if (istHelfer()) { if (/^fig_/.test(p.id)) throw new Error('Die Grundfigur kann nur die Owner ändern.'); p.von = 'helfer'; if (!p.hu) { p.hu = HELFER.uid; p.hn = HELFER.h || HELFER.n || ''; } delete p.inaya; }   /* alles von Helfern landet im Ordner „Helfer“ */
  if (LOCAL) { const l = (await kvGet('p:list')) || [], i = l.findIndex(x => x.id === p.id); if (i >= 0) l[i] = p; else l.push(p); return kvPut('p:list', l); }
  /* Shop-Angaben ändern nur bewusste Aktionen (Veröffentlichen, Ersetzen, Abgleich …), die shopTs setzen. Ist der Stand auf dem Server neuer
     (z. B. anderes Gerät oder offener Editor mit alter Kopie), werden diese Felder nicht zurückgedreht (Inaya 02.12.2026: Ersetztes sprang zurück) */
  try { const s0 = await fbDb.doc('studio/data/p/' + p.id).get(), d = s0.exists ? s0.data() : null;
   if (d && (d.shopTs || 0) > (p.shopTs || 0)) for (const f of ['shop', 'status', 'von', 'inaya', 'shopTs']) { if (f in d) p[f] = d[f]; else delete p[f]; }
   /* Versionen werden nie gelöscht: Versionen, die inzwischen auf dem Server dazugekommen sind (anderes Gerät, Korrektur per Skript), bleiben erhalten (06.12.2026: Emo Mann sprang auf Pink zurück) */
   if (d && Array.isArray(d.versions)) { const have = new Set((p.versions || []).map(v => v.id)), neu = d.versions.filter(v => v && !have.has(v.id)); if (neu.length) p.versions = [...(p.versions || []), ...neu].sort((a, b) => (a.ts || 0) - (b.ts || 0)); } } catch (e) { /* ohne Prüfung speichern */ }
  const {id, ...rest} = p; return fbDb.doc('studio/data/p/' + id).set(rest);
 },
 async deleteProject(p) {
  for (const r of p.refs || []) await STORE.deleteImg(r).catch(() => {});
  if (LOCAL) { const l = ((await kvGet('p:list')) || []).filter(x => x.id !== p.id); return kvPut('p:list', l); }
  return fbDb.doc('studio/data/p/' + p.id).delete();
 },
 /* Bild (data-URL) in Stücken speichern; gibt die Bild-ID zurück */
 async saveImg(dataUrl, id = uid('i')) {
  if (LOCAL) { await kvPut('i:' + id, dataUrl); return id; }
  const ref = fbDb.doc('studio/data/i/' + id), parts = [];
  for (let i = 0; i < dataUrl.length; i += CHUNK) parts.push(dataUrl.slice(i, i + CHUNK));
  const b = fbDb.batch(); parts.forEach((d, i) => b.set(ref.collection('c').doc(String(i)), {d})); b.set(ref, {n: parts.length, ts: Date.now(), by: fbUser ? fbUser.uid : ''}); await b.commit(); return id;
 },
 async loadImg(id) {
  if (LOCAL) return kvGet('i:' + id);
  const q = await fbDb.collection(`studio/data/i/${id}/c`).get(); return q.docs.sort((a, b) => +a.id - +b.id).map(d => d.data().d).join('') || null;
 },
 async deleteImg(id) {
  if (LOCAL) return kvPut('i:' + id, undefined);
  const ref = fbDb.doc('studio/data/i/' + id), c = await ref.collection('c').get(), b = fbDb.batch(); c.docs.forEach(d => b.delete(d.ref)); b.delete(ref); return b.commit();
 },
 /* KI-Bilder aus den Aufträgen eines Entwurfs (online); lokal gibt es keine Aufträge */
 async jobsVon(pid) {
  if (LOCAL) return [];
  let r = fbDb.collection('studio/data/j').where('p', '==', pid); if (istHelfer()) r = r.where('by', '==', fbUser.uid); const q = await r.get();
  return q.docs.map(d => d.data()).filter(j => j.status === 'fertig' && j.result).map(j => ({result: j.result, ts: j.ts || 0}));
 },
 /* Eigene Passformen: {id, n: Name, g: Figur, img: Bild-ID der Maske, ts} */
 async listPf() {
  if (LOCAL) return (await kvGet('pf:list')) || [];
  const q = await fbDb.collection('studio/data/pf').get(); return q.docs.map(d => ({...d.data(), id: d.id}));
 },
 async savePf(f) {
  if (LOCAL) { const l = (await kvGet('pf:list')) || [], i = l.findIndex(x => x.id === f.id); if (i >= 0) l[i] = f; else l.push(f); return kvPut('pf:list', l); }
  const {id, ...rest} = f; return fbDb.doc('studio/data/pf/' + id).set({...rest, by: rest.by || (fbUser ? fbUser.uid : '')});
 },
 async deletePf(f) {
  if (LOCAL) { const l = ((await kvGet('pf:list')) || []).filter(x => x.id !== f.id); return kvPut('pf:list', l); }
  return fbDb.doc('studio/data/pf/' + f.id).delete();
 },
 /* Shop: freigegebene Teile liegen öffentlich lesbar in shopv2/<id> (Ebene in Stücken c/<i>); nur die Owner darf schreiben */
 async publish(item, layerDataUrl, backDataUrl, mlDataUrl) {
  STORE._sid = null;
  /* Hinterteil (z. B. Hinterhaare, liegt in Noctibat hinter der Figur) als eigenes Dokument shopv2/_hb_<id>, im Artikel als hb */
  if (istHelfer()) throw new Error('Veröffentlichen kann nur die Owner.');
  if (LOCAL) { await kvPut('shop:' + item.id, {item, layer: layerDataUrl, back: backDataUrl || null, ml: mlDataUrl || null}); return; }
  { const hid = '_hb_' + item.id, href = fbDb.doc('shopv2/' + hid), old = await href.collection('c').get(), b2 = fbDb.batch(); old.docs.forEach(d => b2.delete(d.ref));
   if (backDataUrl) { const bp = []; for (let i = 0; i < backDataUrl.length; i += CHUNK) bp.push(backDataUrl.slice(i, i + CHUNK)); bp.forEach((d, i) => b2.set(href.collection('c').doc(String(i)), {d})); b2.set(href, {k: '_hb', n: bp.length, ts: Date.now()}); item = {...item, hb: hid}; }
   else b2.delete(href);
   await b2.commit(); }
  /* Aufsatz (z. B. Nieten auf Leder) als eigenes Dokument shopv2/_ml_<id>, im Artikel als ml: Noctibat legt ihn ungefärbt über das eingefärbte Teil */
  { const mid = '_ml_' + item.id, mref = fbDb.doc('shopv2/' + mid), old = await mref.collection('c').get(), b3 = fbDb.batch(); old.docs.forEach(d => b3.delete(d.ref));
   if (mlDataUrl) { const mp = []; for (let i = 0; i < mlDataUrl.length; i += CHUNK) mp.push(mlDataUrl.slice(i, i + CHUNK)); mp.forEach((d, i) => b3.set(mref.collection('c').doc(String(i)), {d})); b3.set(mref, {k: '_ml', n: mp.length, ts: Date.now()}); item = {...item, ml: mid}; }
   else b3.delete(mref);
   await b3.commit(); }
  const ref = fbDb.doc('shopv2/' + item.id), parts = []; for (let i = 0; i < layerDataUrl.length; i += CHUNK) parts.push(layerDataUrl.slice(i, i + CHUNK));
  const old = await ref.collection('c').get(), b = fbDb.batch(); old.docs.forEach(d => b.delete(d.ref));
  parts.forEach((d, i) => b.set(ref.collection('c').doc(String(i)), {d})); b.set(ref, {...item, n: parts.length, ts: Date.now()});
  /* Noctibat kauft über site/prices: Artikel 'v2_<wurzel>' (Wurzel = Frau-Fassung bei Paaren), damit es sofort kaufbar ist */
  /* Nur für Premium (item.pr): kein Preis, also auch über die Regeln nicht zu kaufen */
  if (item.preis > 0) b.set(fbDb.doc('site/prices'), {p: {['v2_' + (item.paar && item.paar !== item.id ? item.paar : item.id)]: item.pr ? firebase.firestore.FieldValue.delete() : item.preis}}, {merge: true});
  await b.commit();
 },
 /* Farbfamilie eines Shop-Teils nachtragen (In mehreren Farben speichern), ohne die Ebene neu hochzuladen */
 async shopMeta(id, f) { if (LOCAL) { const e = await kvGet('shop:' + id); if (e && e.item) { Object.assign(e.item, f); await kvPut('shop:' + id, e); } return; } return fbDb.doc('shopv2/' + id).set(f, {merge: true}); },
 /* Alle Teile im Shop mit ihren Angaben (ohne Haut/Augen/Hinterteile) */
 async shopList() {
  if (LOCAL) { const out = [], seen = new Set(); for (const p of (await kvGet('p:list')) || []) { const id = (p.shop && p.shop.sid) || p.id; if (seen.has(id)) continue; seen.add(id); const e = await kvGet('shop:' + id); if (e && e.item) out.push({...e.item, id}); } return out; }
  return (await fbDb.collection('shopv2').get()).docs.filter(d => d.id[0] !== '_' && !(d.data().k || '').startsWith('_')).map(d => ({...d.data(), id: d.id})); },
 /* Ebene eines Shop-Teils (Data-URL) */
 async shopLayer(id) { if (LOCAL) { const e = await kvGet('shop:' + id); return e ? e.layer : null; }
  const q = await fbDb.collection(`shopv2/${id}/c`).get(); return q.docs.sort((a, b) => +a.id - +b.id).map(d => d.data().d).join('') || null; },
 /* IDs aller Teile, die wirklich im Shop liegen (für den Ordner „Veröffentlichen“), 2 Minuten gemerkt */
 async shopIds() { if (STORE._sid && Date.now() - STORE._sidT < 120000) return STORE._sid;
  let ids; if (LOCAL) { ids = new Set(); for (const p of (await kvGet('p:list')) || []) if (await kvGet('shop:' + ((p.shop && p.shop.sid) || p.id))) ids.add((p.shop && p.shop.sid) || p.id); }
  else ids = new Set((await fbDb.collection('shopv2').get()).docs.map(d => d.id));
  STORE._sid = ids; STORE._sidT = Date.now(); return ids; },
 async unpublish(id) {
  STORE._sid = null;
  if (istHelfer()) throw new Error('Aus dem Shop nehmen kann nur die Owner.');
  if (LOCAL) return kvPut('shop:' + id, undefined);
  const ref = fbDb.doc('shopv2/' + id), c = await ref.collection('c').get(), b = fbDb.batch(); c.docs.forEach(d => b.delete(d.ref)); b.delete(ref);
  const href = fbDb.doc('shopv2/_hb_' + id), hc = await href.collection('c').get(); hc.docs.forEach(d => b.delete(d.ref)); b.delete(href);
  const mref = fbDb.doc('shopv2/_ml_' + id), mc = await mref.collection('c').get(); mc.docs.forEach(d => b.delete(d.ref)); b.delete(mref); return b.commit();
 },
};
