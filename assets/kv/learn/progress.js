// Lesson progress, kept only in this browser (localStorage key "kv-learn"). Nothing here is sent anywhere.
//
// Shape (version 1):
//   { v: 1, lessons: { <lessonId>: LessonState }, bookmarks: [lessonId], last: { lesson, stage } | null }
//   LessonState: { stage, started, updated, stages: { id: true }, activities: { id: time },
//                  predictions: { id: value }, attempts: { qid: { n, correct, last } },
//                  records: { tableId: [ { key: value } ] }, mastery: { passed, best, tries, at } }
//   labs (optional): { <explorerId>: { visited, done: { investigationId: time } } }  — the linear algebra lab's
//                  explorers record which investigations a learner finished, nothing more
// Everything read back is checked and trimmed (see clean()): damaged or hand-edited data never breaks a page;
// what cannot be read is set aside under "kv-learn:unreadable" and the learner starts fresh, with a notice.

export const KEY = 'kv-learn', VERSION = 1, FORMAT = 'knovay-learning-progress';
const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const MAX = { lessons: 50, bookmarks: 50, activities: 100, attempts: 100, records: 10, rows: 40, cols: 8, text: 120, labs: 20, labDone: 50 };

export function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}
export function browserStorage() {
  try { const s = window.localStorage, t = KEY + ':test'; s.setItem(t, '1'); s.removeItem(t); return { storage: s, persistent: true }; }
  catch (e) { return { storage: memoryStorage(), persistent: false }; }
}

const empty = () => ({ v: VERSION, lessons: {}, bookmarks: [], last: null, labs: {} });
const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);
const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const str = (x) => (typeof x === 'string' ? x.slice(0, MAX.text) : null);
const idKeys = (o, max) => (isObj(o) ? Object.keys(o).filter((k) => ID.test(k)).slice(0, max) : []);

export function cleanLesson(l) {
  if (!isObj(l)) return null;
  const out = { stage: ID.test(l.stage || '') ? l.stage : null, started: num(l.started), updated: num(l.updated), stages: {}, activities: {}, predictions: {}, attempts: {}, records: {}, mastery: null };
  for (const k of idKeys(l.stages, MAX.activities)) if (l.stages[k] === true) out.stages[k] = true;
  for (const k of idKeys(l.activities, MAX.activities)) { const t = num(l.activities[k]); if (t != null) out.activities[k] = t; }
  for (const k of idKeys(l.predictions, MAX.activities)) { const v = l.predictions[k]; if (num(v) != null || str(v) != null) out.predictions[k] = num(v) != null ? v : str(v); }
  for (const k of idKeys(l.attempts, MAX.attempts)) {
    const a = l.attempts[k]; if (!isObj(a)) continue;
    const n = Math.max(0, Math.min(1e6, Math.floor(num(a.n) || 0))), c = Math.max(0, Math.min(n, Math.floor(num(a.correct) || 0)));
    out.attempts[k] = { n, correct: c, last: num(a.last) };
  }
  for (const k of idKeys(l.records, MAX.records)) {
    if (!Array.isArray(l.records[k])) continue;
    out.records[k] = l.records[k].filter(isObj).slice(-MAX.rows).map((row) => {
      const r = {}; for (const c of idKeys(row, MAX.cols)) { const v = row[c]; if (num(v) != null) r[c] = v; else if (str(v) != null) r[c] = str(v); } return r;
    });
  }
  if (isObj(l.mastery)) {
    const m = l.mastery;
    out.mastery = { passed: m.passed === true, best: Math.max(0, Math.min(100, num(m.best) || 0)), tries: Math.max(0, Math.floor(num(m.tries) || 0)), at: num(m.at) };
  }
  return out;
}
export function clean(raw) {
  if (!isObj(raw) || raw.v !== VERSION) return null;
  const out = empty();
  for (const k of idKeys(raw.lessons, MAX.lessons)) { const l = cleanLesson(raw.lessons[k]); if (l) out.lessons[k] = l; }
  if (Array.isArray(raw.bookmarks)) out.bookmarks = [...new Set(raw.bookmarks.filter((b) => typeof b === 'string' && ID.test(b)))].slice(0, MAX.bookmarks);
  if (isObj(raw.last) && ID.test(raw.last.lesson || '')) out.last = { lesson: raw.last.lesson, stage: ID.test(raw.last.stage || '') ? raw.last.stage : null };
  for (const k of idKeys(raw.labs, MAX.labs)) {
    const x = raw.labs[k]; if (!isObj(x)) continue;
    const lab = { visited: num(x.visited), done: {} };
    for (const d of idKeys(x.done, MAX.labDone)) { const t = num(x.done[d]); if (t != null) lab.done[d] = t; }
    out.labs[k] = lab;
  }
  return out;
}

export function createProgress(storage = memoryStorage(), { now = () => Date.now() } = {}) {
  let data, notice = null;
  (function load() {
    let text = null;
    try { text = storage.getItem(KEY); } catch (e) { text = null; }
    if (text == null) { data = empty(); return; }
    let parsed; try { parsed = JSON.parse(text); } catch (e) { parsed = undefined; }
    const c = clean(parsed);
    if (c) { data = c; return; }
    // unreadable (damaged, or written by a newer version of Knovay): keep a copy, start fresh, tell the learner
    try { storage.setItem(KEY + ':unreadable', String(text).slice(0, 200000)); } catch (e) { /* ignore */ }
    data = empty();
    notice = parsed && parsed.v > VERSION ? 'newer' : 'damaged';
  })();
  const listeners = new Set();
  function save() {
    try { storage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* storage full or blocked: keep working in memory */ }
    listeners.forEach((f) => f(data));
  }
  function lesson(id, create = true) {
    if (!ID.test(id)) throw new Error('bad lesson id ' + id);
    if (!data.lessons[id] && create) { data.lessons[id] = cleanLesson({ started: now(), updated: now() }); }
    return data.lessons[id] || null;
  }
  const touch = (id, stage) => { const l = lesson(id); l.updated = now(); data.last = { lesson: id, stage: stage || l.stage || null }; return l; };

  return {
    notice: () => notice,
    data: () => JSON.parse(JSON.stringify(data)),
    lesson: (id) => { const l = lesson(id, false); return l ? JSON.parse(JSON.stringify(l)) : null; },
    onChange: (f) => { listeners.add(f); return () => listeners.delete(f); },
    setStage(id, stage) { const l = touch(id, stage); l.stage = stage; save(); },
    completeStage(id, stage) { const l = touch(id, stage); l.stages[stage] = true; save(); },
    activity(id, act) { const l = touch(id); if (!l.activities[act]) { l.activities[act] = now(); save(); } },
    predict(id, pid, value) { const l = touch(id); l.predictions[pid] = typeof value === 'number' ? value : String(value).slice(0, MAX.text); save(); },
    attempt(id, qid, correct) {
      const l = touch(id); const a = l.attempts[qid] || { n: 0, correct: 0, last: null };
      a.n++; if (correct) a.correct++; a.last = now(); l.attempts[qid] = a; save();
    },
    record(id, table, row) {
      const l = touch(id); const rows = l.records[table] || (l.records[table] = []);
      const clean1 = cleanLesson({ records: { t: [row] } }).records.t[0] || {};
      rows.push(clean1); if (rows.length > MAX.rows) rows.shift(); save();
    },
    removeRecord(id, table, index) { const l = touch(id); const rows = l.records[table] || []; rows.splice(index, 1); save(); },
    mastery(id, scorePct, passed) {
      const l = touch(id); const m = l.mastery || { passed: false, best: 0, tries: 0, at: null };
      m.tries++; m.best = Math.max(m.best, Math.round(scorePct)); if (passed && !m.passed) { m.passed = true; m.at = now(); }
      l.mastery = m; save();
    },
    toggleBookmark(id) {
      lesson(id, false);
      const i = data.bookmarks.indexOf(id);
      if (i >= 0) data.bookmarks.splice(i, 1); else data.bookmarks.push(id);
      save(); return i < 0;
    },
    isBookmarked: (id) => data.bookmarks.includes(id),
    resume: () => data.last,
    // The linear algebra explorers: first visit and finished investigations.
    labVisit(ex) { if (!ID.test(ex)) return; const x = data.labs[ex] || (data.labs[ex] = { visited: null, done: {} }); if (!x.visited) { x.visited = now(); save(); } },
    labComplete(ex, id) { if (!ID.test(ex) || !ID.test(id)) return; const x = data.labs[ex] || (data.labs[ex] = { visited: now(), done: {} }); if (!x.done[id] && Object.keys(x.done).length < MAX.labDone) { x.done[id] = now(); save(); } },
    labDone: (ex, id) => !!(data.labs[ex] && data.labs[ex].done[id]),
    labState: (ex) => JSON.parse(JSON.stringify(data.labs[ex] || { visited: null, done: {} })),
    resetLesson(id) { delete data.lessons[id]; if (data.last && data.last.lesson === id) data.last = null; save(); },
    reset() { data = empty(); try { storage.removeItem(KEY); } catch (e) { /* ignore */ } listeners.forEach((f) => f(data)); },
    exportText(when = now()) { return JSON.stringify({ format: FORMAT, version: VERSION, exportedAt: new Date(when).toISOString(), progress: data }, null, 1); },
    // mode "merge" keeps the best of both (completed stays completed); "replace" swaps in the file's progress
    importText(text, mode = 'merge') {
      let f; try { f = JSON.parse(text); } catch (e) { return { ok: false, error: 'This file is not a Knovay progress file (it could not be read).' }; }
      if (!isObj(f) || f.format !== FORMAT) return { ok: false, error: 'This file is not a Knovay progress file.' };
      if (f.version > VERSION) return { ok: false, error: 'This file was made by a newer version of Knovay.' };
      const inc = clean(f.progress);
      if (!inc) return { ok: false, error: 'The progress in this file could not be read.' };
      if (mode === 'replace') data = inc;
      else {
        for (const [id, l] of Object.entries(inc.lessons)) data.lessons[id] = mergeLesson(data.lessons[id], l);
        data.bookmarks = [...new Set([...data.bookmarks, ...inc.bookmarks])].slice(0, MAX.bookmarks);
        if (!data.last) data.last = inc.last;
        for (const [ex, x] of Object.entries(inc.labs)) {
          const y = data.labs[ex] || (data.labs[ex] = { visited: null, done: {} });
          y.visited = [y.visited, x.visited].filter((t) => t != null).sort((p, q) => p - q)[0] ?? null;
          for (const [d, t] of Object.entries(x.done)) y.done[d] = y.done[d] ? Math.min(y.done[d], t) : t;
        }
      }
      save();
      return { ok: true, lessons: Object.keys(inc.lessons).length, labs: Object.keys(inc.labs).length };
    },
  };
}

function mergeLesson(a, b) {
  if (!a) return b;
  const out = cleanLesson(a);
  const st = [a.started, b.started].filter((x) => x != null); out.started = st.length ? Math.min(...st) : null;
  out.updated = Math.max(a.updated || 0, b.updated || 0) || null;
  if ((b.updated || 0) > (a.updated || 0) && b.stage) out.stage = b.stage;
  Object.assign(out.stages, b.stages);
  for (const [k, t] of Object.entries(b.activities)) out.activities[k] = out.activities[k] ? Math.min(out.activities[k], t) : t;
  for (const [k, v] of Object.entries(b.predictions)) if (!(k in out.predictions)) out.predictions[k] = v;
  for (const [k, v] of Object.entries(b.attempts)) { const x = out.attempts[k]; out.attempts[k] = x ? { n: x.n + v.n, correct: x.correct + v.correct, last: Math.max(x.last || 0, v.last || 0) || null } : v; }
  for (const [k, rows] of Object.entries(b.records)) if (!out.records[k] || !out.records[k].length) out.records[k] = rows;
  if (b.mastery) {
    const m = out.mastery || { passed: false, best: 0, tries: 0, at: null };
    out.mastery = { passed: m.passed || b.mastery.passed, best: Math.max(m.best, b.mastery.best), tries: m.tries + b.mastery.tries, at: m.at || b.mastery.at };
  }
  return out;
}
