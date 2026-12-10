// Test double for https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js.
// Behaviour is set per test with window.__fsMock = { mode: 'ok' | 'reject' | 'hang' | 'delay', code, ms }.
const SENTINEL = { __serverTimestamp: true };
export function getFirestore(app) { return { app }; }
export function collection(db, name) { return { db, name }; }
export function serverTimestamp() { return SENTINEL; }
export function addDoc(col, data) {
  const m = window.__fsMock || { mode: 'ok' };
  (window.__fsCalls ||= []).push({ fn: 'addDoc', collection: col.name, data: JSON.parse(JSON.stringify(data)) });
  if (m.mode === 'reject') { const e = new Error(m.code || 'unavailable'); e.code = m.code || 'unavailable'; return Promise.reject(e); }
  if (m.mode === 'hang') return new Promise(() => {});
  if (m.mode === 'delay') return new Promise((r) => setTimeout(() => r({ id: 'mock-delayed' }), m.ms || 1000));
  return Promise.resolve({ id: 'mock-' + window.__fsCalls.length });
}
