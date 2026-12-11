// Staging stand-in for firebase-firestore: reads find nothing, writes are recorded in this browser as test data.
const KEY = 'kv:test-submissions';
function record(op, path, data) {
  const rec = { op, path, data: JSON.parse(JSON.stringify(data ?? null, (k, v) => (v && v.__sentinel ? `<${v.__sentinel}>` : v))), isTest: true, at: new Date().toISOString() };
  try { const a = JSON.parse(sessionStorage.getItem(KEY) || '[]'); a.push(rec); sessionStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { /* storage unavailable */ }
  console.info('[knovay staging] Firestore', op, path, '(kept in this browser as test data; nothing sent)');
  return rec;
}
const ref = (db, segs) => ({ firestore: db, path: segs.join('/'), id: segs[segs.length - 1], type: segs.length % 2 ? 'collection' : 'document' });
const flat = (x, rest) => (x && x.path ? [...x.path.split('/'), ...rest] : rest);
const snapDoc = (r) => ({ id: r.id, ref: r, exists: () => false, data: () => undefined, get: () => undefined, metadata: { hasPendingWrites: false, fromCache: false } });
const snapQuery = () => ({ empty: true, size: 0, docs: [], forEach() {}, docChanges: () => [], metadata: { hasPendingWrites: false, fromCache: false } });
let n = 0;
export function getFirestore(app) { return { app, __staging: true }; }
export function initializeFirestore(app) { return getFirestore(app); }
export function collection(parent, ...segs) { return ref(parent.firestore || parent, flat(parent, segs)); }
export function doc(parent, ...segs) { if (parent && parent.type === 'collection' && !segs.length) segs = ['staging-' + (++n)]; return ref(parent.firestore || parent, flat(parent, segs)); }
export function query(r) { return r; }
export const where = () => ({}), orderBy = () => ({}), limit = () => ({}), startAfter = () => ({});
export const serverTimestamp = () => ({ __sentinel: 'serverTimestamp' }), deleteField = () => ({ __sentinel: 'deleteField' });
export const increment = (by) => ({ __sentinel: 'increment ' + by }), arrayUnion = (...v) => ({ __sentinel: 'arrayUnion ' + v.length }), arrayRemove = (...v) => ({ __sentinel: 'arrayRemove ' + v.length });
export function addDoc(col, data) { const r = doc(col); record('add', r.path, data); return new Promise((res) => setTimeout(() => res(r), 150)); }
export function setDoc(r, data, opts) { record(opts && opts.merge ? 'merge' : 'set', r.path, data); return Promise.resolve(); }
export function updateDoc(r, data) { record('update', r.path, data); return Promise.resolve(); }
export function deleteDoc(r) { record('delete', r.path, null); return Promise.resolve(); }
export function getDoc(r) { return Promise.resolve(snapDoc(r)); }
export function getDocs() { return Promise.resolve(snapQuery()); }
export function onSnapshot(r, next) { const cb = typeof next === 'function' ? next : next && next.next; setTimeout(() => { try { cb && cb(r.type === 'document' ? snapDoc(r) : snapQuery()); } catch (e) { console.error(e); } }, 0); return () => {}; }
export function runTransaction(db, fn) { const tx = { get: (r) => Promise.resolve(snapDoc(r)), set: (r, d) => { record('tx-set', r.path, d); return tx; }, update: (r, d) => { record('tx-update', r.path, d); return tx; }, delete: (r) => { record('tx-delete', r.path, null); return tx; } }; return Promise.resolve().then(() => fn(tx)); }
export class Timestamp { constructor(s, ns) { this.seconds = s; this.nanoseconds = ns; } static now() { return Timestamp.fromDate(new Date()); } static fromDate(d) { return new Timestamp(Math.floor(d.getTime() / 1000), 0); } toDate() { return new Date(this.seconds * 1000); } toMillis() { return this.seconds * 1000; } }
