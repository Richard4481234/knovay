// Explorer progress for labs after Linearia (Milestone 3A.0), kept only in this browser. Nothing is sent anywhere.
//
// Why a separate store: Knovay 2.x keeps lesson progress and Linearia's explorer records together in "kv-learn"
// (progress.js), which holds at most 20 explorer records. Rather than change that record, which every published
// page reads, each newer lab keeps its own entry, "kv-learn:lab:<lab>", with its own limits. Linearia keeps using
// progress.js exactly as before. Consequences, all tested (tests/unit/labstore.test.mjs):
//   - Linearia's saved progress is never rewritten by this code, so nothing it holds can be lost by an upgrade.
//   - Labs cannot overwrite each other: each has its own key, and a record for another lab is refused on load.
//   - Rolling back to code that does not know these entries leaves them untouched (it never reads them); they are
//     found again after the next upgrade.
//   - Download/load keeps one file format ("knovay-learning-progress", version 1): exportAll adds the lab entries
//     under "labStores", which older code ignores when it loads the file; importAll reads files written by either.
//
// Shape (version 1): { v: 1, lab, explorers: { <explorerId>: { visited, done: { <investigationId>: time } } } }
import { KEY as LEARN_KEY, memoryStorage, createProgress } from './progress.js';

// A newer lab's guided activities (Milestone 3A) keep the same lesson record format as kv-learn, but under their own
// key, "kv-learn:lessons:<lab>", so they never share a record with Linearia. progress.js is unchanged (it is the code
// released in Knovay 2.2): it is given a view of the storage in which its key "kv-learn" (and the ":unreadable" copy
// beside it) is renamed to the lab's key. Every other key passes through unchanged.
export const LESSON_PREFIX = 'kv-learn:lessons:';
// Import and erase can update several stores. Wait for their queued Web Lock
// writes before the Learn page reads them back through new store instances.
const pending = new Set();
export async function settleLabWrites() {
  await Promise.all([...pending]);
}
export function keyedStorage(storage, key) {
  if (!key.startsWith(LESSON_PREFIX) || !ID.test(key.slice(LESSON_PREFIX.length))) throw new Error('bad lesson store key ' + key);
  const map = (k) => (k === LEARN_KEY ? key : k === LEARN_KEY + ':unreadable' ? key + ':unreadable' : k);
  return { getItem: (k) => storage.getItem(map(k)), setItem: (k, v) => storage.setItem(map(k), v), removeItem: (k) => storage.removeItem(map(k)) };
}
// Rebase each operation on the latest saved bytes, even before the browser
// delivers a storage event. A reset or deletion is authoritative. Remember
// successful writes only, so a quota failure keeps the in-memory edits.
function liveStore(storage, key, build) {
  let last, store, operation, locks;
  try { if (storage === window.localStorage) locks = navigator.locks; }
  catch { /* non-browser or storage disabled */ }
  const listeners = new Set();
  const notify = data => listeners.forEach(f => f(data));
  // Reflect edits synchronously in this tab. Serialize persistence across
  // tabs and replay only the current operations if a competing save won.
  let batch = null;
  const recordAt = (api,[id,table,index]) => JSON.stringify(api.lesson(id)?.records[table]?.[index]);
  function commit(text) {
    if (text === null) storage.removeItem(key);
    else storage.setItem(key, text);
    last = text;
  }
  function flush(expected) {
    if (batch !== expected) return;
    batch = null;
    window.removeEventListener('pagehide', expected.leave);
    let changed = false;
    try {
      let text = storage.getItem(key);
      if (text === last) text = expected.text;
      else {
        const latest = build({
          getItem: k => k === key ? text : storage.getItem(k),
          setItem(k, v) { if (k === key) text = v; else storage.setItem(k, v); },
          removeItem(k) { if (k === key) text = null; else storage.removeItem(k); }
        });
        for (const {name,args,row} of expected.changes) {
          if (name === 'removeRecord' && row !== recordAt(latest,args)) continue;
          latest[name](...args);
        }
        changed = true;
      }
      commit(text);
    } catch {
      // Keep the working copy if the browser rejects persistence.
      locks = null;
      return;
    }
    if (changed) { load(); notify(store.data()); }
  }
  function write(text) {
    if (!locks || !operation) return commit(text);
    if (!batch) {
      const next = { changes: [] };
      batch = next;
      next.leave = () => flush(next);
      window.addEventListener('pagehide', next.leave, {once:true});
      const saved = locks.request(key, async () => {
        // A lock grant can reach a renderer before its localStorage mirror
        // catches up. Yield on both sides of the write, including while we
        // still own the lock. Input stays synchronous and edits coalesce.
        await new Promise(resolve => setTimeout(resolve, 16));
        flush(next);
        await new Promise(resolve => setTimeout(resolve, 16));
      }).catch(() => { locks = null; flush(next); });
      pending.add(saved);
      saved.then(() => pending.delete(saved), () => pending.delete(saved));
    }
    batch.changes.push(operation);
    batch.text = text;
  }
  const view = {
    getItem(k) {
      const text = storage.getItem(k);
      if (k === key) last = text;
      return text;
    },
    setItem(k, text) {
      if (k === key) write(text); else storage.setItem(k, text);
    },
    removeItem(k) {
      if (k === key) write(null); else storage.removeItem(k);
    }
  };
  function load() {
    store = build(view);
    store.onChange(notify);
  }
  function refresh() {
    if (batch) return false;
    try { if (storage.getItem(key) === last) return false; }
    catch { return false; }
    load();
    return true;
  }
  load();
  const api = { ...store };
  for (const name of Object.keys(store)) {
    if (typeof store[name] === 'function') api[name] = (...args) => {
      refresh();
      const parent = operation;
      operation = {name,args};
      if (name === 'removeRecord') operation.row = recordAt(store,args);
      try { return store[name](...args); }
      finally { operation = parent; }
    };
  }
  api.onChange = f => { listeners.add(f); return () => listeners.delete(f); };
  api.refresh = () => { if (refresh()) notify(store.data()); };
  return api;
}

export function lessonProgress(lab, storage) {
  const key = LESSON_PREFIX + lab;
  return liveStore(storage, key, view => lessonStoreView(keyedStorage(view,key)));
}
function lessonStoreView(storage) {
  const api = createProgress(storage);
  // Invalidate only provisional evidence, keeping mastery and attempt history.
  api.clearCompletion = (id, stages, tasks) => {
    const data = api.data(), l = data.lessons[id];
    if (!l || !(stages.some(s => l.stages[s]) || tasks.some(t => l.activities[t]))) return;
    for (const s of stages) delete l.stages[s];
    for (const t of tasks) delete l.activities[t];
    api.importText(JSON.stringify({ format: FORMAT, version: VERSION, progress: data }), 'replace');
  };
  return api;
}

export const VERSION = 1, PREFIX = 'kv-learn:lab:', FORMAT = 'knovay-learning-progress';
export const MAX = { explorers: 80, done: 50, textBytes: 500000, labs: 20 };
const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);
const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const empty = (lab) => ({ v: VERSION, lab, explorers: {} });

export function cleanLab(raw, lab) {
  if (!isObj(raw) || raw.v !== VERSION || raw.lab !== lab) return null;
  const out = empty(lab);
  for (const k of (isObj(raw.explorers) ? Object.keys(raw.explorers) : []).filter((k) => ID.test(k)).slice(0, MAX.explorers)) {
    const x = raw.explorers[k]; if (!isObj(x)) continue;
    const e = { visited: num(x.visited), done: {} };
    for (const d of (isObj(x.done) ? Object.keys(x.done) : []).filter((d) => ID.test(d)).slice(0, MAX.done)) { const t = num(x.done[d]); if (t != null) e.done[d] = t; }
    out.explorers[k] = e;
  }
  return out;
}

export function createLabStore(lab, storage = memoryStorage(), options = {}) {
  return liveStore(storage, PREFIX + lab, view => labStore(lab, view, options));
}
function labStore(lab, storage, { now = () => Date.now() }) {
  if (!ID.test(lab)) throw new Error('bad lab id ' + lab);
  if (lab === 'linear-algebra') throw new Error('Linearia keeps its explorer progress in kv-learn (progress.js)');
  const key = PREFIX + lab;
  let data, notice = null, status = 'saved';
  (function load() {
    let text = null; try { text = storage.getItem(key); } catch (e) { status = 'blocked'; }
    if (text == null) { data = empty(lab); return; }
    if (text.length > MAX.textBytes) { notice = 'damaged'; data = empty(lab); return; }
    let parsed; try { parsed = JSON.parse(text); } catch (e) { parsed = undefined; }
    const c = cleanLab(parsed, lab);
    if (c) { data = c; return; }
    // damaged, another lab's record, or written by a newer version: keep a copy, start fresh, and say so
    try { storage.setItem(key + ':unreadable', String(text).slice(0, 200000)); } catch (e) { /* ignore */ }
    data = empty(lab); notice = isObj(parsed) && parsed.v > VERSION ? 'newer' : 'damaged';
  })();
  const listeners = new Set();
  function save() {
    try { storage.setItem(key, JSON.stringify(data)); status = 'saved'; }
    catch (e) { status = 'not-saved'; }   // quota full or storage blocked: progress is kept in memory for this visit
    listeners.forEach((f) => f(data));
  }
  return {
    lab, key,
    status: () => status, notice: () => notice,
    data: () => JSON.parse(JSON.stringify(data)),
    onChange: (f) => { listeners.add(f); return () => listeners.delete(f); },
    visit(ex) { if (!ID.test(ex)) return; const x = data.explorers[ex]; if (x && x.visited) return; if (!x && Object.keys(data.explorers).length >= MAX.explorers) return; (data.explorers[ex] = x || { visited: null, done: {} }).visited = now(); save(); },
    complete(ex, id) {
      if (!ID.test(ex) || !ID.test(id)) return;
      if (!data.explorers[ex]) { if (Object.keys(data.explorers).length >= MAX.explorers) return; data.explorers[ex] = { visited: now(), done: {} }; }
      const x = data.explorers[ex]; if (!x.done[id] && Object.keys(x.done).length < MAX.done) { x.done[id] = now(); save(); }
    },
    done: (ex, id) => !!(data.explorers[ex] && data.explorers[ex].done[id]),
    state: (ex) => JSON.parse(JSON.stringify(data.explorers[ex] || { visited: null, done: {} })),
    reset() { data = empty(lab); try { storage.removeItem(key); } catch (e) { /* ignore */ } listeners.forEach((f) => f(data)); },
    replace(d) { const c = cleanLab(d, lab); if (!c) return false; data = c; save(); return true; },
    merge(d) {
      const c = cleanLab(d, lab); if (!c) return false;
      for (const [ex, x] of Object.entries(c.explorers)) {
        if (!data.explorers[ex] && Object.keys(data.explorers).length >= MAX.explorers) continue;
        const y = data.explorers[ex] || (data.explorers[ex] = { visited: null, done: {} });
        y.visited = [y.visited, x.visited].filter((t) => t != null).sort((p, q) => p - q)[0] ?? null;
        for (const [k, t] of Object.entries(x.done)) if (y.done[k] ? true : Object.keys(y.done).length < MAX.done) y.done[k] = y.done[k] ? Math.min(y.done[k], t) : t;
      }
      save(); return true;
    },
  };
}

// The lab entries present in this browser (the stores' keys), for download and erase.
export function labIds(storage) {
  const ids = [];
  try { for (let i = 0; i < storage.length; i++) { const k = storage.key(i); if (k && k.startsWith(PREFIX) && !k.endsWith(':unreadable') && ID.test(k.slice(PREFIX.length))) ids.push(k.slice(PREFIX.length)); } } catch (e) { /* storage blocked */ }
  return ids.sort().slice(0, MAX.labs);
}

// The labs whose activities have a lesson store in this browser.
export function lessonStoreIds(storage) {
  const ids = [];
  try { for (let i = 0; i < storage.length; i++) { const k = storage.key(i); if (k && k.startsWith(LESSON_PREFIX) && !k.endsWith(':unreadable') && ID.test(k.slice(LESSON_PREFIX.length))) ids.push(k.slice(LESSON_PREFIX.length)); } } catch (e) { /* storage blocked */ }
  return ids.sort().slice(0, MAX.labs);
}
const lessonStore = (id, storage) => lessonProgress(id, storage);

// One file for everything: progress.js's file, plus "labStores" when any lab has explorer progress and
// "lessonStores" when a newer lab's activities have progress. Older code loads the same file and ignores both.
export function exportAll(P, storage, when) {
  const file = JSON.parse(P.exportText(when));
  const labStores = {}, lessonStores = {};
  for (const id of labIds(storage)) { const d = createLabStore(id, storage).data(); if (Object.keys(d.explorers).length) labStores[id] = d; }
  for (const id of lessonStoreIds(storage)) { const d = lessonStore(id, storage).data(); if (Object.keys(d.lessons).length || d.bookmarks.length) lessonStores[id] = d; }
  if (Object.keys(labStores).length) file.labStores = labStores;
  if (Object.keys(lessonStores).length) file.lessonStores = lessonStores;
  return JSON.stringify(file, null, 1);
}
// Loads a file written by any version 1 code: lesson and Linearia progress through progress.js (unchanged), then the
// lab entries. Files larger than 500 KB are refused before they are read.
export function importAll(P, text, mode, storage) {
  if (typeof text !== 'string' || text.length > MAX.textBytes) return { ok: false, error: 'That file is too large to be a Knovay progress file.' };
  const r = P.importText(text, mode);
  if (!r.ok) return r;
  let f; try { f = JSON.parse(text); } catch (e) { return r; }
  let labs = 0;
  if (isObj(f.labStores)) {
    for (const id of Object.keys(f.labStores).filter((k) => ID.test(k) && k !== 'linear-algebra').slice(0, MAX.labs)) {
      const store = createLabStore(id, storage);
      if (mode === 'replace' ? store.replace(f.labStores[id]) : store.merge(f.labStores[id])) labs++;
    }
  }
  if (mode === 'replace') for (const id of labIds(storage)) if (!(isObj(f.labStores) && f.labStores[id])) createLabStore(id, storage).reset();
  let lessonLabs = 0;
  if (isObj(f.lessonStores)) {
    for (const id of Object.keys(f.lessonStores).filter((k) => ID.test(k)).slice(0, MAX.labs)) {
      const one = JSON.stringify({ format: FORMAT, version: VERSION, progress: f.lessonStores[id] });
      if (one.length <= MAX.textBytes && lessonStore(id, storage).importText(one, mode).ok) lessonLabs++;
    }
  }
  if (mode === 'replace') for (const id of lessonStoreIds(storage)) if (!(isObj(f.lessonStores) && f.lessonStores[id])) lessonStore(id, storage).reset();
  return { ...r, labStores: labs, lessonStores: lessonLabs };
}
export function eraseAll(P, storage) { P.reset(); for (const id of labIds(storage)) createLabStore(id, storage).reset(); for (const id of lessonStoreIds(storage)) lessonStore(id, storage).reset(); }
export const LEARN = LEARN_KEY;
