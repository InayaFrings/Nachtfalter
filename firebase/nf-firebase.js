/* Nachtfalter auf eigener Webseite mit Firebase: bildet window.claude.use('db' | 'user' | 'room') auf
   Firebase Auth + Firestore ab, damit der Seiten-Code derselbe bleibt wie in der Claude-Version.
   Dazu NF_AUTH für Registrieren, Anmelden und „Passwort vergessen“ per E-Mail.
   Braucht window.NF_FIREBASE = {config, ownerEmail} und die Firebase-compat-Skripte (app, auth, firestore). */
(function(){
  const C = window.NF_FIREBASE;
  if (!C || !window.firebase) return;
  /* Mehrere Accounts wie bei Insta (Inaya, 2026-10-12): jeder gespeicherte Account hat einen eigenen Platz (eigene Firebase-App mit eigener Anmeldung).
     nf-acct = aktiver Platz ('' = Standard), nf-accts = Liste zum Anzeigen (keine Passwörter, die Anmeldung verwaltet Firebase selbst). */
  const LS = {get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} }};
  const SLOT = /^[a-z0-9]{1,16}$/.test(LS.get('nf-acct') || '') ? LS.get('nf-acct') : '';
  const appOf = sl => sl ? (firebase.apps.find(a => a.name === 'nf-' + sl) || firebase.initializeApp(C.config, 'nf-' + sl)) : (firebase.apps.find(a => a.name === '[DEFAULT]') || firebase.initializeApp(C.config));
  const app = appOf(SLOT);
  const auth = app.auth(), fs = app.firestore();
  const accts = () => { try { const l = JSON.parse(LS.get('nf-accts') || '[]'); return Array.isArray(l) ? l.filter(x => x && typeof x.slot === 'string' && x.uid) : []; } catch { return []; } };
  const saveAccts = l => LS.set('nf-accts', JSON.stringify(l.slice(0, 8)));
  const go = sl => { LS.set('nf-acct', sl || null); location.reload(); };
  async function dropSlot(sl){ // Anmeldung auf diesem Platz beenden und den zwischengespeicherten Stand löschen
    try { const a = appOf(sl); await a.auth().signOut(); if (sl) await a.delete(); } catch {}
    LS.set('nachtfalter-v2' + (sl ? ':' + sl : ''), null); }
  // iPhone/iPad (Inaya, 2026-10-14): Die Streaming-Verbindung verlor dort das Schreiben still (Lesen ging weiter). Long Polling ist robuster.
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  fs.settings({ignoreUndefinedProperties: true, merge: true, ...(IOS ? {experimentalForceLongPolling: true, experimentalAutoDetectLongPolling: false} : {})});
  // Zwischenspeicher im Browser (Inaya, 2026-10-15): Nach dem Neuladen kommen Chats, Freunde, Mitteilungen und Nachrichten sofort vom Gerät,
  // der Server gleicht im Hintergrund ab (spart auch Lesevorgänge). Mehrere Tabs teilen ihn. Beim Abmelden wird er gelöscht.
  const CACHE = fs.enablePersistence().then(() => true).catch(() => false); // nur ein Tab nutzt den Zwischenspeicher, weitere Tabs laufen ohne (die Mehr-Tab-Abstimmung der Bibliothek stürzte in Tests gelegentlich ab)
  auth.languageCode = (() => { try { const l = localStorage.getItem('nf-lang'); if (l === 'de' || l === 'en') return l; } catch (e) {} return /^de/i.test(navigator.language || '') ? 'de' : 'en'; })(); // Sprache der Firebase-E-Mails und der Passwort-Seite = Noctibat-Sprache (Inaya, 2026-10-18)
  let user = null;
  /* v1477: Die Datenbank lässt nur bestätigte E-Mail-Adressen herein und schaut dafür in den Anmelde-Schlüssel. Ist der älter als die Bestätigung, gleich einen neuen holen. */
  const frisch = async u => { if (!u || !u.emailVerified) return; try { const r = await u.getIdTokenResult(); if (!r.claims.email_verified) await Promise.race([u.getIdToken(true), new Promise(z => setTimeout(z, 6000))]); } catch (e) {} };
  const ready = new Promise(res => { const off = auth.onAuthStateChanged(async u => { user = u; off(); await frisch(u); res(); }); });
  auth.onAuthStateChanged(u => { user = u; });

  /* ---------- Datenbank: Firestore hat schon dieselbe Form (collection/doc/where/orderBy/onSnapshot) ---------- */
  const db = {collection: p => fs.collection(p), doc: p => fs.doc(p), batch: () => fs.batch(), runTransaction: f => fs.runTransaction(f),
    lp: IOS, // Verbindungsart (für den Selbsttest)
    reconnect: async () => { try { await fs.disableNetwork(); } catch {} try { await fs.enableNetwork(); } catch {} }, // hängende Verbindung neu aufbauen; wartende Schreibvorgänge gehen danach raus
    pending: ms => Promise.race([fs.waitForPendingWrites().then(() => true), new Promise(r => setTimeout(() => r(false), ms))])}; // Transaktionen: Plätze in Anrufen (Inaya, 2026-10-13)

  /* ---------- Wer ist angemeldet ---------- */
  const me = {
    async id(){ await ready; return user ? user.uid : null; },
    async isOwner(){ await ready; return !!(user && user.email && C.ownerEmail && user.email.toLowerCase() === C.ownerEmail.toLowerCase()); },
    async me(){ await ready; return user ? {id: user.uid} : null; },
    canEdit: () => false
  };

  /* ---------- Räume: Anwesenheit als kleine Dokumente mit Herzschlag ---------- */
  const STALE = 300000; // Online-Anzeige (Inaya, 2026-10-14): Herzschlag alle 2 Minuten statt alle 25 Sekunden, das Tageskontingent war aufgebraucht
  function mkRoom(name){
    const key = Math.random().toString(36).slice(2, 10);
    const coll = fs.collection('presence').doc(name.replace(/[\/]/g, '_')).collection('p');
    let state = {}, beat = null, unsub = null, peersCb = null, last = [];
    const write = () => user && coll.doc(key).set({...state, by: user.uid, t: Date.now()}).catch(() => {});
    function listen(){
      if (unsub) return;
      if (Math.random() < 0.2) coll.where('t', '<', Date.now() - 3600000).limit(30).get().then(q => q.docs.forEach(d => d.ref.delete().catch(() => {}))).catch(() => {}); // liegengebliebene Einträge abgestürzter Geräte wegräumen
      unsub = coll.where('t', '>', Date.now() - STALE).onSnapshot(snap => { // nur aktuelle, nicht jedes Mal alle alten Einträge lesen
        const now = Date.now();
        last = snap.docs.map(d => ({peer: d.id, by: d.data().by, presence: d.data()})).filter(p => now - (p.presence.t || 0) < STALE);
        peersCb && peersCb({peers: last, joined: [], left: [], updated: []});
      }, () => {});
    }
    const refresh = setInterval(() => { if (peersCb && last.length) { const now = Date.now(); const f = last.filter(p => now - (p.presence.t || 0) < STALE); if (f.length !== last.length) { last = f; peersCb({peers: f, joined: [], left: [], updated: []}); } } }, 15000);
    const bye = () => { if (beat) coll.doc(key).delete().catch(() => {}); };
    addEventListener('pagehide', bye);
    // App im Hintergrund (iPhone: App gewechselt, Bildschirm aus) = offline, sofort abmelden; beim Zurückkommen sofort wieder online (Inaya, 2026-10-13)
    const vis = () => { if (!beat) return; if (document.visibilityState === 'hidden') { clearInterval(beat); beat = 1; coll.doc(key).delete().catch(() => {}); } else { write(); clearInterval(beat); beat = setInterval(write, 120000); } };
    document.addEventListener('visibilitychange', vis);
    return {
      name,
      async presence(p){ state = {...state, ...p}; await write(); if (!beat || beat === 1) beat = setInterval(write, 120000); listen(); },
      onPeers(fn){ peersCb = fn; listen(); return () => { peersCb = null; }; },
      emit(){}, on(){ return () => {}; },
      async leave(){ clearInterval(beat); clearInterval(refresh); removeEventListener('pagehide', bye); document.removeEventListener('visibilitychange', vis); if (beat) { beat = null; await coll.doc(key).delete().catch(() => {}); } if (unsub) { unsub(); unsub = null; } },
      async join(n){ return mkRoom(n); }
    };
  }
  let lobby = null;

  window.claude = {use: async n => {
    await ready;
    if (!user) return null;
    if (n === 'db') return db;
    if (n === 'user') return me;
    if (n === 'room') return lobby || (lobby = mkRoom('lobby'));
    return null;
  }};

  /* ---------- Konto ---------- */
  const de = e => {
    const c = (e && e.code) || '';
    if (c.includes('email-already-in-use')) return 'Mit dieser E-Mail gibt es schon ein Konto. Melde dich stattdessen an.';
    if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found') || c.includes('invalid-login')) return 'E-Mail oder Passwort stimmen nicht.';
    if (c.includes('invalid-email')) return 'Das ist keine gültige E-Mail-Adresse.';
    if (c.includes('weak-password')) return 'Das Passwort ist zu kurz. Nimm mindestens 6 Zeichen.';
    if (c.includes('too-many-requests')) return 'Zu viele Versuche. Warte kurz und probier es dann nochmal.';
    if (c.includes('requires-recent-login')) return 'Bitte melde dich einmal neu an und versuch es dann nochmal.';
    if (c.includes('network')) return 'Keine Verbindung. Prüf dein Internet und probier es nochmal.';
    return 'Das hat gerade nicht geklappt. Probier es gleich nochmal.';
  };
  const back = () => location.origin + location.pathname;
  /* Links aus den Firebase-E-Mails (Inaya, 2026-10-18): Noctibat erledigt sie selbst auf noctibat.com statt auf der Firebase-Seite (firebaseapp.com).
     Sonst speichert das iPhone das neue Passwort unter der falschen Adresse. Braucht in der Firebase-Konsole: Vorlagen → Aktions-URL anpassen → https://www.noctibat.com/ */
  const ACT = (() => { try { const q = new URLSearchParams(location.search), mode = q.get('mode'), oob = q.get('oobCode'); if (!mode || !oob) return null;
    const u = new URL(location.href); ['mode', 'oobCode', 'apiKey', 'lang', 'continueUrl', 'tenantId'].forEach(k => u.searchParams.delete(k)); history.replaceState(history.state, '', u.pathname + u.search + u.hash); return {mode, oob}; } catch (e) { return null; } })();
  let RESET = null, recCb = null;
  const action = !ACT ? Promise.resolve(null) : ACT.mode === 'resetPassword'
    ? auth.verifyPasswordResetCode(ACT.oob).then(email => { RESET = {oob: ACT.oob, email}; if (recCb) recCb(); return {ok: true, mode: ACT.mode}; }, e => ({error: de(e), code: e && e.code, mode: ACT.mode}))
    : auth.applyActionCode(ACT.oob).then(() => ({ok: true, mode: ACT.mode}), e => ({error: de(e), code: e && e.code, mode: ACT.mode}));
  window.NF_AUTH = {
    ready,
    resetViaMail: true, // Link aus der E-Mail öffnet Noctibat selbst (?mode=resetPassword), sonst die Seite von Firebase
    action, // Ergebnis eines E-Mail-Links (Adresse bestätigt usw.)
    resetEmail: () => RESET ? RESET.email : null,
    email: () => user ? user.email : null,
    // v932: Cloud Functions aufrufen (aufrufbare Funktionen, z. B. aboCheckout), mit dem Anmelde-Schlüssel der Person
    async call(name, data){ await ready; if (!user) return {error: 'unauthenticated'}; try {
      const base = window.NF_FN_BASE || ('https://europe-west3-' + C.config.projectId + '.cloudfunctions.net/');
      const r = await fetch(base + name, {method: 'POST', headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + await user.getIdToken()}, body: JSON.stringify({data: data || {}})});
      const j = await r.json().catch(() => ({})); return j.error ? {error: String(j.error.status || 'error').toLowerCase().replace(/_/g, '-'), msg: j.error.message || ''} : {ok: true, result: j.result};
    } catch (e) { return {error: 'unavailable'}; } },
    async signUp(email, pw){ try { const r = await auth.createUserWithEmailAndPassword(email, pw); user = r.user; return {ok: true, needsConfirm: false}; } catch (e) { return {error: de(e)}; } },
    async signIn(email, pw){ try { const r = await auth.signInWithEmailAndPassword(email, pw); user = r.user; return {ok: true}; } catch (e) { return {error: de(e)}; } },
    async signOut(){ try { await auth.signOut(); } catch {} user = null; try { if (await CACHE) { await fs.terminate(); await fs.clearPersistence(); } } catch {} }, // Zwischenspeicher dieses Kontos vom Gerät löschen
    // 24.12.2026: erst der eigene Versand im Noctibat-Design (functions/mails.js), bei Problemen der Weg über Firebase
    async mail(name, data){ try { await ready; const base = window.NF_FN_BASE || ('https://europe-west3-' + C.config.projectId + '.cloudfunctions.net/'), h = {'Content-Type': 'application/json'}; if (user) h.Authorization = 'Bearer ' + await user.getIdToken();
      const r = await fetch(base + name, {method: 'POST', headers: h, body: JSON.stringify({data: {...data, lang: auth.languageCode === 'en' ? 'en' : 'de'}})}), j = await r.json().catch(() => ({})); return j.result && j.result.ok ? {ok: true} : {error: String(j.error && j.error.status || 'error').toLowerCase()}; } catch (e) { return {error: 'unavailable'}; } },
    async resetPw(email){ if ((await this.mail('mailReset', {email})).ok) return {ok: true}; try { await auth.sendPasswordResetEmail(email, {url: back()}); return {ok: true}; } catch (e) { return e && e.code && e.code.includes('user-not-found') ? {ok: true} : {error: de(e)}; } },
    async updatePw(pw){ try { if (RESET) { await auth.confirmPasswordReset(RESET.oob, pw); const r = await auth.signInWithEmailAndPassword(RESET.email, pw); user = r.user; RESET = null; return {ok: true}; } await auth.currentUser.updatePassword(pw); return {ok: true}; } catch (e) { return {error: de(e)}; } },
    async updateEmail(email){ if ((await this.mail('mailChange', {email})).ok) return {ok: true}; try { await auth.currentUser.verifyBeforeUpdateEmail(email, {url: back()}); return {ok: true}; } catch (e) { return {error: de(e)}; } },
    // v1017: E-Mail-Adresse bestätigen (Vorlage firebase/email-verify*.html in der Firebase-Konsole)
    verified: () => user ? !!user.emailVerified : null,
    async sendVerify(name){ await ready; if (!user) return {error: 'unauthenticated'}; try { if (name && user.displayName !== name) { try { await user.updateProfile({displayName: name}); } catch {} } const m = await this.mail('mailVerify', {}); if (m.ok) return {ok: true}; if (m.error === 'resource_exhausted') return {error: 'too-many-requests', code: 'auth/too-many-requests'}; await user.sendEmailVerification({url: back()}); return {ok: true}; } catch (e) { return {error: de(e), code: e && e.code}; } },
    async reloadUser(){ await ready; if (!user) return null; try { await user.reload(); user = auth.currentUser || user; await frisch(user); } catch {} return !!(user && user.emailVerified); },
    // v1477: sechsstelliger Code (functions/mails.js). email = Adresse ändern, braucht vorher reauth().
    async codeSend(email, name){ await ready; if (!user) return {error: 'unauthenticated'}; if (name && user.displayName !== name) { try { await user.updateProfile({displayName: name}); } catch (e) {} } if (email) { try { await user.getIdToken(true); } catch (e) {} } return this.call('codeSenden', {...(email ? {email} : {}), lang: auth.languageCode === 'en' ? 'en' : 'de'}); },
    async codeCheck(code){ const r = await this.call('codePruefen', {code, lang: auth.languageCode === 'en' ? 'en' : 'de'}); return r; },
    async reauth(pw){ try { await auth.currentUser.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(auth.currentUser.email, pw)); return {ok: true}; } catch (e) { return {error: de(e)}; } },
    async deleteUser(){ try { await auth.currentUser.delete(); user = null; return {ok: true}; } catch (e) { return {error: de(e)}; } },
    // Nutzername → E-Mail fürs Anmelden (geht auch ohne Anmeldung, aber nur einzeln)
    async lookup(h){ try { const d = await fs.doc('logins/' + h).get(); return {d: d.exists ? d.data() : null}; } catch (e) { return e && e.code === 'permission-denied' ? {old: true} : {error: true}; } }, // seit 2026-10-15 nur noch verschlüsselte Einträge (v:2), alte mit offener E-Mail sind gesperrt
    // Einmal-Einladungslinks: vor der Anmeldung prüfen, direkt nach dem Registrieren verbrauchen
    async checkInvite(t){ try { const d = await fs.doc('invites/' + t).get(); return {ok: d.exists && !d.data().usedBy}; } catch (e) { return {error: true}; } },
    async claimRef(r){ try { const uid = auth.currentUser.uid; if (!r || r === uid) return {ok: false}; const b = fs.batch(); b.set(fs.doc('refd/' + uid), {by: r, ts: Date.now()}); b.set(fs.doc('refc/' + r), {u: {[uid]: true}}, {merge: true}); await b.commit(); return {ok: true}; } catch (e) { return {error: true}; } }, // Einladen mit eigenem Link (Inaya, 2026-10-17)
    async claimInvite(t){ try { const uid = auth.currentUser.uid; await fs.doc('invites/' + t).update({usedBy: uid, usedTs: Date.now()}); await fs.doc('members/' + uid).set({inv: t, ts: Date.now()}); return {ok: true}; } catch (e) { return {error: true}; } },
    // Mehrere Accounts
    slot: SLOT,
    accounts: accts,
    remember(info){ // Anzeige-Daten des angemeldeten Accounts merken (Name, Bild, Farben)
      if (!user) return; const l0 = accts();
      l0.filter(x => x.uid === user.uid && x.slot !== SLOT).forEach(x => dropSlot(x.slot)); // derselbe Account doppelt: nur einmal behalten
      const l = l0.filter(x => x.uid !== user.uid || x.slot === SLOT), e = {...info, slot: SLOT, uid: user.uid, ts: Date.now()}, i = l.findIndex(x => x.slot === SLOT);
      if (i < 0) l.push(e); else l[i] = e; saveAccts(l); },
    switchTo(sl){ if (sl === SLOT || !accts().some(x => x.slot === sl)) return; go(sl); },
    addNew(){ if (accts().length >= 8) return false; let sl; do { sl = 'a' + Date.now().toString(36).slice(-6) + Math.random().toString(36).slice(2, 4); } while (accts().some(x => x.slot === sl)); LS.set('nf-prev', SLOT); go(sl); return true; },
    async remove(sl){ if (sl === SLOT) return; saveAccts(accts().filter(x => x.slot !== sl)); await dropSlot(sl); },
    forget(){ const l = accts().filter(x => x.slot !== SLOT); saveAccts(l); LS.set('nf-acct', l[0] ? l[0].slot || null : null); }, // nach Abmelden: zum nächsten gespeicherten Account
    back(){ const l = accts().filter(x => x.slot !== SLOT), p = LS.get('nf-prev'); return l.find(x => x.slot === p) || l[0] || null; }, // beim Hinzufügen: zurück zum vorherigen Account
    onRecovery(cb){ recCb = cb; if (RESET) cb(); },
    get recovering(){ return !!RESET; }
  };
})();
