/* Noctibat Fashion-Studio: Anmeldung und Speicher.
   noctibat.com: Firebase (gleiche Anmeldung wie Noctibat), Daten in Firestore studio/… – laut Regeln nur für die Owner.
   localhost: IndexedDB im Browser, damit sich das Studio ohne Konto testen lässt (es geht nichts ins echte Projekt). */
const FB = {config: {apiKey: 'AIzaSyBAN0OV756ln_ELGwTgcS6yvHYL3m_VeRQ', authDomain: 'nachtfalter-fe3d1.firebaseapp.com', projectId: 'nachtfalter-fe3d1',
 storageBucket: 'nachtfalter-fe3d1.firebasestorage.app', messagingSenderId: '276441792597', appId: '1:276441792597:web:aa561493db5fbfcd33d4dc'}};
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && !new URLSearchParams(location.search).has('fb');
let fbAuth = null, fbDb = null, fbUser = null;

/* ---------- IndexedDB (nur lokal) ---------- */
let idb = null;
function kvOpen() { return idb || (idb = new Promise((res, rej) => { const r = indexedDB.open('nf-studio', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); }
async function kvGet(k) { const d = await kvOpen(); return new Promise(res => { const t = d.transaction('kv').objectStore('kv').get(k); t.onsuccess = () => res(t.result); t.onerror = () => res(undefined); }); }
async function kvPut(k, v) { const d = await kvOpen(); return new Promise(res => { const t = d.transaction('kv', 'readwrite'); v === undefined ? t.objectStore('kv').delete(k) : t.objectStore('kv').put(v, k); t.oncomplete = () => res(); t.onerror = () => res(); }); }

/* Anmeldung abwarten; true = Owner */
async function stLogin() {
 if (LOCAL) return {ok: true, local: true};
 const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(FB.config); fbAuth = app.auth(); fbDb = app.firestore();
 fbUser = await new Promise(r => { const off = fbAuth.onAuthStateChanged(u => { off(); r(u); }); });
 if (!fbUser) return {ok: false, why: 'login'};
 /* Owner oder nicht entscheiden die Firestore-Regeln (studio/… nur isOwner()), die Adresse steht nicht im Code */
 try { await fbDb.collection('studio/data/p').limit(1).get(); return {ok: true}; }
 catch (e) { return {ok: false, why: e && e.code === 'permission-denied' ? 'owner' : 'netz'}; }
}
async function stEmailLogin(email, pw) { await fbAuth.signInWithEmailAndPassword(email, pw); return stLogin(); }

/* ---------- Speicher: Projekte (Entwürfe) und Bilder ---------- */
const CHUNK = 700000;                                                   /* Firestore-Dokumente höchstens 1 MB */
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const STORE = {
 async listProjects() {
  if (LOCAL) return (await kvGet('p:list')) || [];
  const q = await fbDb.collection('studio/data/p').get(); return q.docs.map(d => ({...d.data(), id: d.id}));
 },
 async saveProject(p) {
  if (LOCAL) { const l = (await kvGet('p:list')) || [], i = l.findIndex(x => x.id === p.id); if (i >= 0) l[i] = p; else l.push(p); return kvPut('p:list', l); }
  const {id, ...rest} = p; return fbDb.doc('studio/data/p/' + id).set(rest);
 },
 async deleteProject(p) {
  for (const r of p.refs || []) await STORE.deleteImg(r);
  if (LOCAL) { const l = ((await kvGet('p:list')) || []).filter(x => x.id !== p.id); return kvPut('p:list', l); }
  return fbDb.doc('studio/data/p/' + p.id).delete();
 },
 /* Bild (data-URL) in Stücken speichern; gibt die Bild-ID zurück */
 async saveImg(dataUrl, id = uid('i')) {
  if (LOCAL) { await kvPut('i:' + id, dataUrl); return id; }
  const ref = fbDb.doc('studio/data/i/' + id), parts = [];
  for (let i = 0; i < dataUrl.length; i += CHUNK) parts.push(dataUrl.slice(i, i + CHUNK));
  const b = fbDb.batch(); parts.forEach((d, i) => b.set(ref.collection('c').doc(String(i)), {d})); b.set(ref, {n: parts.length, ts: Date.now()}); await b.commit(); return id;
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
  const q = await fbDb.collection('studio/data/j').where('p', '==', pid).get();
  return q.docs.map(d => d.data()).filter(j => j.status === 'fertig' && j.result).map(j => ({result: j.result, ts: j.ts || 0}));
 },
 /* Eigene Passformen: {id, n: Name, g: Figur, img: Bild-ID der Maske, ts} */
 async listPf() {
  if (LOCAL) return (await kvGet('pf:list')) || [];
  const q = await fbDb.collection('studio/data/pf').get(); return q.docs.map(d => ({...d.data(), id: d.id}));
 },
 async savePf(f) {
  if (LOCAL) { const l = (await kvGet('pf:list')) || [], i = l.findIndex(x => x.id === f.id); if (i >= 0) l[i] = f; else l.push(f); return kvPut('pf:list', l); }
  const {id, ...rest} = f; return fbDb.doc('studio/data/pf/' + id).set(rest);
 },
 async deletePf(f) {
  if (LOCAL) { const l = ((await kvGet('pf:list')) || []).filter(x => x.id !== f.id); return kvPut('pf:list', l); }
  return fbDb.doc('studio/data/pf/' + f.id).delete();
 },
 /* Shop: freigegebene Teile liegen öffentlich lesbar in shopv2/<id> (Ebene in Stücken c/<i>); nur die Owner darf schreiben */
 async publish(item, layerDataUrl, backDataUrl) {
  /* Hinterteil (z. B. Hinterhaare, liegt in Noctibat hinter der Figur) als eigenes Dokument shopv2/_hb_<id>, im Artikel als hb */
  if (LOCAL) { await kvPut('shop:' + item.id, {item, layer: layerDataUrl, back: backDataUrl || null}); return; }
  { const hid = '_hb_' + item.id, href = fbDb.doc('shopv2/' + hid), old = await href.collection('c').get(), b2 = fbDb.batch(); old.docs.forEach(d => b2.delete(d.ref));
   if (backDataUrl) { const bp = []; for (let i = 0; i < backDataUrl.length; i += CHUNK) bp.push(backDataUrl.slice(i, i + CHUNK)); bp.forEach((d, i) => b2.set(href.collection('c').doc(String(i)), {d})); b2.set(href, {k: '_hb', n: bp.length, ts: Date.now()}); item = {...item, hb: hid}; }
   else b2.delete(href);
   await b2.commit(); }
  const ref = fbDb.doc('shopv2/' + item.id), parts = []; for (let i = 0; i < layerDataUrl.length; i += CHUNK) parts.push(layerDataUrl.slice(i, i + CHUNK));
  const old = await ref.collection('c').get(), b = fbDb.batch(); old.docs.forEach(d => b.delete(d.ref));
  parts.forEach((d, i) => b.set(ref.collection('c').doc(String(i)), {d})); b.set(ref, {...item, n: parts.length, ts: Date.now()});
  /* Noctibat kauft über site/prices: Artikel 'v2_<wurzel>' (Wurzel = Frau-Fassung bei Paaren), damit es sofort kaufbar ist */
  if (item.preis > 0) b.set(fbDb.doc('site/prices'), {p: {['v2_' + (item.paar && item.paar !== item.id ? item.paar : item.id)]: item.preis}}, {merge: true});
  await b.commit();
 },
 async unpublish(id) {
  if (LOCAL) return kvPut('shop:' + id, undefined);
  const ref = fbDb.doc('shopv2/' + id), c = await ref.collection('c').get(), b = fbDb.batch(); c.docs.forEach(d => b.delete(d.ref)); b.delete(ref);
  const href = fbDb.doc('shopv2/_hb_' + id), hc = await href.collection('c').get(); hc.docs.forEach(d => b.delete(d.ref)); b.delete(href); return b.commit();
 },
};
