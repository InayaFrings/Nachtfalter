/* Firestore über die gcloud-Anmeldung am Mac (für probe.mjs und studio.mjs). Zum Testen gegen den Emulator: EMU=127.0.0.1:8085 */
import {execSync} from 'node:child_process';
const EMU = process.env.EMU, PROJ = EMU ? 'demo-noctibat' : 'nachtfalter-fe3d1';
export const N = `projects/${PROJ}/databases/(default)/documents`, B = (EMU ? `http://${EMU}` : 'https://firestore.googleapis.com') + '/v1/';
let T = '', tt = 0; export const tok = () => { if (EMU) return 'owner'; if (Date.now() - tt > 20 * 6e4) { T = execSync('gcloud auth print-access-token').toString().trim(); tt = Date.now(); } return T; };
export async function rq(p, body) {
 for (let k = 0; ; k++) { const r = await fetch(B + N + p, {method: body ? 'POST' : 'GET', headers: {Authorization: 'Bearer ' + tok(), 'Content-Type': 'application/json'}, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(60000)}).catch(e => ({status: 599, text: async () => String(e)}));
  if (r.status === 404) return null; const t = await r.text(); if (r.status < 300) return JSON.parse(t); if (k < 3 && [409, 429, 500, 503, 599].includes(r.status) && !body?.writes?.some(w => w.currentDocument)) { await new Promise(q => setTimeout(q, 1500 * (k + 1))); continue; } throw new Error(`${p} ${r.status} ${t.slice(0, 300)}`); } }
export const aus = v => { const [k, x] = Object.entries(v)[0]; return k === 'integerValue' ? +x : k === 'nullValue' ? null : k === 'arrayValue' ? (x.values || []).map(aus) : k === 'mapValue' ? Object.fromEntries(Object.entries(x.fields || {}).map(([a, b]) => [a, aus(b)])) : x; };
export const ein = v => v === null || v === undefined ? {nullValue: null} : typeof v === 'boolean' ? {booleanValue: v} : typeof v === 'number' ? Number.isInteger(v) ? {integerValue: String(v)} : {doubleValue: v} : typeof v === 'string' ? {stringValue: v} : Array.isArray(v) ? {arrayValue: {values: v.map(ein)}} : {mapValue: {fields: Object.fromEntries(Object.entries(v).map(([a, b]) => [a, ein(b)]))}};
export const dok = d => ({...Object.fromEntries(Object.entries(d.fields || {}).map(([a, b]) => [a, aus(b)])), id: d.name.split('/').pop()});
export async function lesen(col) { const o = []; let pt = ''; do { const j = await rq(`/${col}?pageSize=300${pt ? '&pageToken=' + pt : ''}`) || {}; o.push(...(j.documents || []).map(dok)); pt = j.nextPageToken; } while (pt); return o; }
export const setz = (pfad, felder, maske) => ({update: {name: `${N}/${pfad}`, fields: Object.fromEntries(Object.entries(felder).map(([a, b]) => [a, ein(b)]))}, ...(maske ? {updateMask: {fieldPaths: Object.keys(felder)}} : {})});
export const schreib = writes => rq(':commit', {writes});
