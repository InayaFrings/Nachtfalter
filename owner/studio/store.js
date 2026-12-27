/* Noctibat Fashion-Studio (neu seit 27.12.2026): Anmeldung und Speicher.
   noctibat.com: Firebase, gleiche Anmeldung wie Noctibat, alles unter studio/… (laut Regeln nur die Owner).
   localhost: eigene Daten in IndexedDB, der Shop kommt nur zum Lesen über werkzeug/studio/probe.mjs. Es geht nie etwas ins echte Projekt.

   studio/data/frisur/<id> = von der KI erzeugte Frisur: {name, prompt, refs:[bild], vorn, hinten (Ebenen), roh, rohH (KI-Bilder), st:'neu'|'wunsch', ts}
   studio/data/teil/<id>   = von Claude gezeichnet, noch nicht im Shop: {name, k, sub, ts, frau:{v, ml, hb, hm}, mann:{…}, m:{ld, mt, mk …}, von: Frisur, ersetzt: Shop-Teil}
   studio/data/wunsch/<id> = Text aus dem Textfeld: {art:'neu'|'alle'|'shop'|'teil'|'frisur', ziel, titel, k, sub, text, refs:[bild]?, mal:[Strich]? + von:'shop:<id>' (Stift, siehe studio.js), ts, st:'offen'|'arbeit'|'fertig', antwort, ta}
   studio/data/i/<id> + c/<n> = Bilder in Stücken, studio/data/j/<id> = KI-Aufträge (functions/studio.js) */
const FB = {apiKey: 'AIzaSyBAN0OV756ln_ELGwTgcS6yvHYL3m_VeRQ', authDomain: 'nachtfalter-fe3d1.firebaseapp.com', projectId: 'nachtfalter-fe3d1',
 storageBucket: 'nachtfalter-fe3d1.firebasestorage.app', messagingSenderId: '276441792597', appId: '1:276441792597:web:aa561493db5fbfcd33d4dc'};
const HIER = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname), EMU = HIER && new URLSearchParams(location.search).has('emu'), LOCAL = HIER && !EMU;
let fbAuth = null, fbDb = null, fbUser = null;
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const CHUNK = 700000;                                                   /* Firestore-Dokumente höchstens 1 MB */

/* ---------- IndexedDB (nur lokal) ---------- */
let idb = null;
function kvOpen() { return idb || (idb = new Promise((res, rej) => { const r = indexedDB.open('nf-studio2', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); }
async function kvGet(k) { const d = await kvOpen(); return new Promise(res => { const t = d.transaction('kv').objectStore('kv').get(k); t.onsuccess = () => res(t.result); t.onerror = () => res(undefined); }); }
async function kvPut(k, v) { const d = await kvOpen(); return new Promise(res => { const t = d.transaction('kv', 'readwrite'); v === undefined ? t.objectStore('kv').delete(k) : t.objectStore('kv').put(v, k); t.oncomplete = () => res(); t.onerror = () => res(); }); }

/* Owner oder nicht entscheiden die Firestore-Regeln, die Adresse steht nicht im Code */
async function stLogin() {
 if (LOCAL) return {ok: true};
 const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(EMU ? {...FB, projectId: 'demo-noctibat'} : FB); fbAuth = app.auth(); fbDb = app.firestore();
 if (EMU && !fbDb._emu) { fbAuth.useEmulator('http://127.0.0.1:9098'); fbDb.useEmulator('127.0.0.1', 8085); fbDb._emu = 1; }
 fbUser = await new Promise(r => { const off = fbAuth.onAuthStateChanged(u => { off(); r(u); }); });
 if (!fbUser) return {ok: false, why: 'login'};
 try { await fbDb.collection('studio/data/wunsch').limit(1).get(); return {ok: true}; } catch (e) { return {ok: false, why: e && e.code === 'permission-denied' ? 'fremd' : 'netz'}; }
}

const stueckeLesen = async pfad => { const q = await fbDb.collection(pfad).get(); return q.docs.sort((a, b) => +a.id - +b.id).map(d => d.data().d).join('') || null; };
const HOERER = {};
const STORE = {
 /* Sammlung live: ruft cb(liste) sofort und bei jeder Änderung */
 live(col, cb, err) {
  if (LOCAL) { HOERER[col] = cb; kvGet('col:' + col).then(l => cb(l || [])); return; }
  fbDb.collection('studio/data/' + col).onSnapshot(q => cb(q.docs.map(d => ({...d.data(), id: d.id}))), err);
 },
 async setzen(col, id, felder) {
  if (LOCAL) { const l = (await kvGet('col:' + col)) || [], i = l.findIndex(x => x.id === id); if (i >= 0) l[i] = {...l[i], ...felder}; else l.push({...felder, id}); await kvPut('col:' + col, l); if (HOERER[col]) HOERER[col]([...l]); return; }
  return fbDb.doc(`studio/data/${col}/${id}`).set(felder, {merge: true});
 },
 async loeschen(col, id) {
  if (LOCAL) { const l = ((await kvGet('col:' + col)) || []).filter(x => x.id !== id); await kvPut('col:' + col, l); if (HOERER[col]) HOERER[col]([...l]); return; }
  return fbDb.doc(`studio/data/${col}/${id}`).delete();
 },
 async saveImg(dataUrl, id = uid('i')) {
  if (LOCAL) { await kvPut('i:' + id, dataUrl); return id; }
  const ref = fbDb.doc('studio/data/i/' + id), b = fbDb.batch(); let n = 0;
  for (let i = 0; i < dataUrl.length; i += CHUNK) b.set(ref.collection('c').doc(String(n++)), {d: dataUrl.slice(i, i + CHUNK)});
  b.set(ref, {n, ts: Date.now(), by: fbUser ? fbUser.uid : ''}); await b.commit(); return id;
 },
 async loadImg(id) { return LOCAL ? kvGet('i:' + id) : stueckeLesen(`studio/data/i/${id}/c`); },
 async deleteImg(id) {
  if (LOCAL) return kvPut('i:' + id, undefined);
  const ref = fbDb.doc('studio/data/i/' + id), c = await ref.collection('c').get(), b = fbDb.batch(); c.docs.forEach(d => b.delete(d.ref)); b.delete(ref); return b.commit();
 },
 /* Shop nur lesen: {id: Angaben ohne Vorschaubild}. Zuerst der Stand, den Noctibat auf diesem Gerät gemerkt hat (nf-sv2), dann der vom Server */
 async shop(cb) {
  if (LOCAL) return cb(await (await fetch('/probe/shop')).json());
  try { const a = JSON.parse(localStorage.getItem('nf-sv2') || 'null'); if (a) cb(a); } catch (e) { /* ohne Zwischenstand */ }
  fbDb.collection('shopv2').onSnapshot(q => { const o = {}; q.docs.forEach(d => { const {thumb, ...x} = d.data(); o[d.id] = {...x, id: d.id}; }); cb(o); }, () => {});
 },
 async shopEbene(id) { return LOCAL ? (await fetch('/probe/ebene/' + id)).text() : stueckeLesen(`shopv2/${id}/c`); },
};
