/* ---------- In mehreren Farben speichern (Inaya 03.12.2026) ----------
   „Wenn ich einen Artikel eingefärbt habe, soll ein Knopf ihn automatisch in allen Farbvariationen speichern, die im Shop üblich sind. Oder ich wähle selbst,
   in welchen Farben es existieren soll, und das wird dann automatisch eine eigene Farbfamilie im Shop.“
   Gerechnet wird genau wie beim Umfärben im Farbfeld (haarFarbeWerkzeug): aus der Grundlage vor dem ersten Umfärben (V.haarBasis), jede eingefärbte Stelle
   (V.farbReg) mit ihrem eigenen Helligkeitsverlauf. Die Stellen in der zuletzt gewählten Farbe bekommen die neue Farbe, andere Stellen bleiben, wie sie sind.
   Ohne Einfärben vorher wird das ganze Teil umgefärbt. Jede Farbe wird ein eigener Entwurf (Name ohne Farbwort + Farbe) mit cfam = Familie (ID des Originals)
   und cf = Farbe; auf Wunsch gleich im Shop veröffentlicht. Noctibat bildet aus cfam/cf die Farbfamilie (eine Karte, Farbfeld im Spiegel). */
const FR_STD = [['schwarz', 'Schwarz'], ['weiss', 'Weiß'], ['grau', 'Grau'], ['braun', 'Braun'], ['beige', 'Beige'], ['pink', 'Pink'], ['rot', 'Rot'], ['orange', 'Orange'], ['gelb', 'Gelb'], ['gruen', 'Grün'], ['blau', 'Blau'], ['lila', 'Lila']];
/* Farben, die das Farbfeld bisher nicht hatte (für Kleidung üblich) */
for (const [k, n, hex] of [['grau', 'Grau', '#8b8b91'], ['orange', 'Orange', '#f57c1f'], ['beige', 'Beige', '#d9c29a']]) if (typeof HAARFARBEN !== 'undefined' && !HAARFARBEN[k]) HAARFARBEN[k] = {n, p: hfPalette(hex)};
const FR_RX = [[/schwarz|black/, 'schwarz'], [/silber|silver/, 'silber'], [/\bgold/, 'gold'], [/wei(ß|ss)|white/, 'weiss'], [/grau|grey|gray/, 'grau'], [/braun|brown/, 'braun'], [/beige/, 'beige'], [/pink|rosa/, 'pink'],
 [/\brot\b|\bred\b/, 'rot'], [/orange/, 'orange'], [/gelb|yellow/, 'gelb'], [/gr(ü|ue)n|green/, 'gruen'], [/blau|blue/, 'blau'], [/lila|purple|violett/, 'lila']];
function frKey(name) { const n = String(name || '').toLowerCase(), f = []; for (const [rx, k] of FR_RX) { const m = n.search(rx); if (m >= 0) f.push([m, k]); } f.sort((a, b) => a[0] - b[0]); return f.length ? f.map(x => x[1]).join('') : ''; }
const FR_WORT = /(?<![\p{L}\d])(pink|rosa|lila|purple|violett|green|gr(ü|ue)n|grey|gray|grau|silver|silber|blue|blau|black|schwarz|white|wei(ß|ss)|red|rot|yellow|gelb|orange|brown|braun|beige|gold|dunkel\p{L}*|hell\p{L}*|\p{L}*blond|platin\p{L}*)(?![\p{L}\d])/giu;
const frStamm = name => String(name || '').replace(/\(variante\s*\d+\)/gi, '').replace(FR_WORT, ' ').replace(/\s+/g, ' ').trim() || String(name || 'Teil');
const frName = k => (FR_STD.find(x => x[0] === k) || [])[1] || (HAARFARBEN[k] && HAARFARBEN[k].n) || k;
let FR = null;   /* offenes Fenster: {orig, sel:Set, eig:{k:name}, shop, preis} */

/* ein Teil in Farbe tk rechnen: {t: Teil, u: Unterlage oder null} */
function frRechnen(tk) { const V = ST.vor, W = FIG.W, H = FIG.H, pal = HAARFARBEN[tk].p;
 const grund = V.haarBasis || V.ebene, regs = V.farbReg && V.farbReg.length ? V.farbReg : [{sel: null, k: null}], last = (V.farbLetzt && V.farbLetzt.k) || (regs[regs.length - 1] || {}).k;
 const out = grund.getContext('2d').getImageData(0, 0, W, H), od = out.data, bd = new Uint8ClampedArray(od); let lut = null;
 for (const r of regs) { const k = !r.k || r.k === last ? tk : r.k; let src = grund;
  if (r.sel) { const c = document.createElement('canvas'); c.width = W; c.height = H; const im = new ImageData(new Uint8ClampedArray(bd), W, H); for (let i = 0; i < r.sel.length; i++) if (!r.sel[i]) im.data[i * 4 + 3] = 0; c.getContext('2d').putImageData(im, 0, 0); src = c; }
  const n = haarFaerben(src, (HAARFARBEN[k] || HAARFARBEN[tk]).p), nd = n.getContext('2d').getImageData(0, 0, W, H).data; if (!r.sel) lut = n.lohi;
  for (let i = 0; i < W * H; i++) { if (r.sel && !r.sel[i]) continue; if (!bd[i * 4 + 3]) continue; od[i * 4] = nd[i * 4]; od[i * 4 + 1] = nd[i * 4 + 1]; od[i * 4 + 2] = nd[i * 4 + 2]; } }
 const t = document.createElement('canvas'); t.width = W; t.height = H; t.getContext('2d').putImageData(out, 0, 0);
 let u = null; if (lut && V.unter && typeof cvLeer === 'function' && !cvLeer(V.unter)) u = haarFaerben(V.unterBasis || V.unter, pal, lut);   /* gemalte Unterlage nur beim Umfärben des ganzen Teils */
 else if (V.unter && typeof cvLeer === 'function' && !cvLeer(V.unter)) u = V.unter;
 return {t, u}; }

function frAuf() { if (typeof layNormal === 'function') layNormal(); const p = ST.cur, V = ST.vor; if (!p) return;
 if (!V) return toast('Erst „Diese Version bearbeiten“ antippen, dann die Stelle einfärben und hier speichern.');
 p.name = ($('e-name') || {}).value ?? p.name; adjFest();
 const last = V.farbLetzt && V.farbLetzt.k, orig = p.cf || (last && FR_STD.some(x => x[0] === last) ? last : '') || frKey(p.name) || 'schwarz';
 FR = {orig, sel: new Set(FR_STD.map(x => x[0]).filter(k => k !== orig)), eig: {}, shop: true, preis: (p.shop && p.shop.preis) || PREIS[p.k] || 200};
 if (istHelfer()) FR.shop = false; frMalen(); }
function frMalen() { let el = $('frov'); if (!el) { el = document.createElement('div'); el.id = 'frov'; el.className = 'frov'; document.body.appendChild(el); } el.hidden = false;
 const p = ST.cur, V = ST.vor, stamm = frStamm(p.name), eig = typeof HF_EIGEN !== 'undefined' ? HF_EIGEN.map(h => hfKey(h)).filter(k => HAARFARBEN[k]) : [], regs = (V && V.farbReg) || [];
 const dot = k => `background:linear-gradient(135deg,${HAARFARBEN[k].p[3]},${HAARFARBEN[k].p[1]} 55%,${HAARFARBEN[k].p[0]})`;
 const hinweis = !regs.length ? 'Du hast nichts eingefärbt: das ganze Teil wird umgefärbt. Für nur eine Stelle (z. B. nur den Stoff, nicht den Aufdruck) erst die Stelle mit dem Tropfen auswählen und im Farbfeld einfärben.'
  : `Umgefärbt werden die Stellen, die du zuletzt eingefärbt hast${regs.length > 1 ? ` (${regs.filter(r => r.k === V.farbLetzt?.k).length} von ${regs.length} Stellen)` : ''}, alles andere bleibt wie jetzt.`;
 el.innerHTML = `<div class="frbox"><div class="ohead"><h2>In mehreren Farben speichern</h2><button class="pill ico" data-fr="zu" aria-label="Schließen" title="Schließen">×</button></div>
  <p class="note">${esc(hinweis)}</p>
  <label class="frrow">Farbe von „${esc(p.name || stamm)}“ jetzt<select data-fr="orig">${FR_STD.map(([k, n]) => `<option value="${k}"${FR.orig === k ? ' selected' : ''}>${n}</option>`).join('')}${eig.map(k => `<option value="${k}"${FR.orig === k ? ' selected' : ''}>${esc(FR.eig[k] || 'Eigene Farbe ' + HAARFARBEN[k].n)}</option>`).join('')}</select></label>
  <div class="frhd">Diese Farben dazu <button class="lnk" data-fr="alle">alle</button> · <button class="lnk" data-fr="keine">keine</button></div>
  <div class="frgrid">${FR_STD.filter(([k]) => k !== FR.orig).map(([k, n]) => `<label class="frc${FR.sel.has(k) ? ' on' : ''}"><input type="checkbox" data-frk="${k}"${FR.sel.has(k) ? ' checked' : ''}><i style="${dot(k)}"></i>${n}</label>`).join('')}</div>
  ${eig.length ? `<div class="frhd">Deine eigenen Farben (aus dem Farbfeld-Ordner)</div><div class="frgrid">${eig.filter(k => k !== FR.orig).map(k => `<label class="frc${FR.sel.has(k) ? ' on' : ''}"><input type="checkbox" data-frk="${k}"${FR.sel.has(k) ? ' checked' : ''}><i style="${dot(k)}"></i><input class="frn" data-frn="${k}" placeholder="Name der Farbe" value="${esc(FR.eig[k] || '')}"></label>`).join('')}</div>` : ''}
  <p class="lnote">Weitere eigene Farben: im Farbfeld mit dem Plus wählen, dann stehen sie hier.</p>
  ${istHelfer() ? '' : `<label class="frrow frchk"><input type="checkbox" data-fr="shop"${FR.shop ? ' checked' : ''}> Gleich im Shop veröffentlichen, als eine Farbfamilie (eine Karte mit Farbfeld)</label>
  <label class="frrow">Preis je Farbe in Nocti-Coins<input type="text" inputmode="numeric" data-fr="preis" value="${esc(FR.preis)}"></label>`}
  <p class="note">Neue Entwürfe heißen „${esc(stamm)} &lt;Farbe&gt;“.${FR.shop && !istFrei(p) ? ` „${esc(p.name || stamm)}“ selbst wird dabei auch veröffentlicht.` : ''}</p>
  <div class="row"><button class="btn" data-fr="zu">Abbrechen</button><button class="go" data-fr="go"${FR.sel.size ? '' : ' disabled'}>${FR.sel.size} ${FR.sel.size === 1 ? 'Farbe' : 'Farben'} speichern</button></div></div>`; }
function frZu() { FR = null; const el = $('frov'); if (el) el.hidden = true; }
document.addEventListener('change', e => { if (!FR || !e.target.closest('#frov')) return; const t = e.target;
 if (t.dataset.frk) { t.checked ? FR.sel.add(t.dataset.frk) : FR.sel.delete(t.dataset.frk); return frMalen(); }
 if (t.dataset.fr === 'orig') { FR.orig = t.value; FR.sel.delete(t.value); return frMalen(); }
 if (t.dataset.fr === 'shop') { FR.shop = t.checked; return frMalen(); } });
document.addEventListener('input', e => { if (!FR || !e.target.closest('#frov')) return; const t = e.target;
 if (t.dataset.frn) FR.eig[t.dataset.frn] = t.value; if (t.dataset.fr === 'preis') FR.preis = Math.max(1, Math.min(100000, parseInt(t.value, 10) || 0)); });
document.addEventListener('click', async e => { const t = e.target.closest('[data-fr]'); if (!t || !FR) return; const a = t.dataset.fr; if (t.tagName === 'SELECT' || t.type === 'checkbox' || t.tagName === 'INPUT') return;
 if (a === 'zu') return frZu();
 if (a === 'alle') { FR_STD.forEach(([k]) => { if (k !== FR.orig) FR.sel.add(k); }); return frMalen(); }
 if (a === 'keine') { FR.sel.clear(); return frMalen(); }
 if (a === 'go') { t.disabled = true; await frLos(); } });

async function frLos() { const p = ST.cur, V = ST.vor, F = FR; if (!p || !V || !F) return;
 for (const k of F.sel) if (!FR_STD.some(x => x[0] === k) && !(F.eig[k] || '').trim()) return toast('Bitte jeder eigenen Farbe einen Namen geben (der steht dann im Shop).'), frMalen();
 const stamm = frStamm(p.name), root = p.cfam || p.id, keys = [...F.sel], shop = F.shop && !istHelfer(), preis = F.preis;
 frZu(); toast(`${keys.length} Farben werden gerechnet und gespeichert …`);
 /* das Original gehört zur Familie: Farbe und Familie merken, offenes Teil zuerst als Version sichern (wie beim Veröffentlichen) */
 p.cfam = root; p.cf = F.orig; if (!FR_STD.some(x => x[0] === F.orig)) p.cfn = F.eig[F.orig] || p.cfn || null;
 const neu = [], t0 = Date.now(), ub = !!(V.unter && typeof cvLeer === 'function' && !cvLeer(V.unter));
 for (const k of keys) { try {
   const {t, u} = frRechnen(k), mehr = !!u || V.teilUnten, eb = mehr ? ebenenBild({ebene: t, unter: u, teilUnten: V.teilUnten}, ST.g) : t;
   const img = await STORE.saveImg(eb.toDataURL('image/png')), tid = mehr ? await STORE.saveImg(t.toDataURL('image/png')) : null, uid2 = mehr && u ? await STORE.saveImg(u.toDataURL('image/png')) : null, now = Date.now();
   const v = {id: uid('v'), img, ki: null, off: null, ts: now, seed: V.seed || 0, g: ST.g, k: ST.k, sub: ST.sub, ok: true, ...(mehr ? {teil: tid, unter: uid2, tu: V.teilUnten ? 1 : 0} : {})};
   const n = FR_STD.some(x => x[0] === k) ? frName(k) : F.eig[k].trim();
   const q = {...JSON.parse(JSON.stringify(p)), id: uid('p'), name: `${stamm} ${n}`, refs: [], shop: null, status: 'entwurf', paar: null, fam: p.fam || p.id, cfam: root, cf: k, ts: now, versions: [v]};
   if (!FR_STD.some(x => x[0] === k)) q.cfn = n; else delete q.cfn; delete q.shopTs; meinOrdner(q, true);
   await STORE.saveProject(q); ST.projects.push(q); neu.push(q); } catch (e) { toast('Farbe ' + frName(k) + ' hat nicht geklappt: ' + (e.message || e)); } }
 if (!shop) { await saveCur(true); paintPanel(); return toast(`${neu.length} Farben gespeichert, im Ordner unter „${stamm}“.`); }
 /* Shop: das Original (falls nötig erst sichern und veröffentlichen) und alle neuen Farben als eine Familie */
 try { if (!istFrei(p)) { if (ST.vor) { await keepVersion(true); } const v = pubVersion(p); if (v && v.ok !== false) { const {layer, back, thumb, ml} = await pubLayer(p, v);
    await STORE.publish({id: shopId(p), name: p.name, k: p.k, sub: p.sub || null, g: p.g, paar: p.paar || null, fam: p.fam || null, pr: p.pr || null, cfam: root, cf: p.cf, ...(p.cfn ? {cfn: p.cfn} : {}), t0, preis, thumb}, layer, back, ml);
    p.shop = {preis, version: v.id, status: 'freigegeben', ts: Date.now(), t0}; p.status = 'freigegeben'; p.shopTs = Date.now(); meinOrdner(p, true); } else toast(`„${p.name}“ selbst hat Prüffehler und kommt nicht in den Shop, die neuen Farben schon.`); }
  else await STORE.shopMeta(shopId(p), {cfam: root, cf: p.cf, cfn: p.cfn || null});
  await saveCur(true); } catch (e) { toast('Original: ' + (e.message || e)); }
 let ok = 0; for (const q of neu) { try { const v = q.versions[0], {layer, back, thumb} = await pubLayer(q, v);
   await STORE.publish({id: q.id, name: q.name, k: q.k, sub: q.sub || null, g: q.g, paar: null, fam: q.fam || null, pr: q.pr || null, cfam: root, cf: q.cf, ...(q.cfn ? {cfn: q.cfn} : {}), t0: t0 + 1 + ok, preis, thumb}, layer, back, ml);
   q.shop = {preis, version: v.id, status: 'freigegeben', ts: Date.now(), t0}; q.status = 'freigegeben'; q.shopTs = Date.now(); meinOrdner(q, true); await STORE.saveProject(q); ok++; } catch (e) { toast('Veröffentlichen „' + q.name + '“: ' + (e.message || e)); } }
 paintPanel(); toast(`${ok} Farben im Shop, zusammen mit „${p.name}“ eine Farbfamilie. Alles liegt im Ordner „Veröffentlichen“ unter „${stamm}“.`); }
