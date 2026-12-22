// /learn/: shows this browser's progress on each lesson, bookmarks and where to resume, and lets the learner
// download, load or erase that progress. Nothing leaves the browser.
import { createProgress, browserStorage } from './progress.js';
import { exportAll, importAll, eraseAll, labIds, createLabStore, lessonProgress, lessonStoreIds, settleLabWrites } from './labstore.js?v=9053bd7937';

const $ = (s, r = document) => r.querySelector(s);
const catalog = JSON.parse($('#kl-catalog').textContent);
const { storage, persistent } = browserStorage();
let P = createProgress(storage);
const status = $('#kl-progress-status');
const say = (m) => { status.textContent = ''; setTimeout(() => { status.textContent = m; }, 30); };

function render() {
  // Each lab owns its activity history. Read it without copying records into
  // the default store or counting unrelated records from an imported file.
  const main = P.data();
  const stores = new Map(lessonStoreIds(storage).map(id => [id, lessonProgress(id, storage).data()]));
  const d = { lessons: {}, bookmarks: [], labs: main.labs, last: null };
  let latest = -1;
  for (const item of catalog) {
    const state = item.lab ? stores.get(item.lab) : main;
    const record = state?.lessons[item.id];
    if (state?.bookmarks.includes(item.id)) d.bookmarks.push(item.id);
    if (!record) continue;
    d.lessons[item.id] = record;
    if (record.updated > latest || (record.updated === latest && state.last?.lesson === item.id)) {
      latest = record.updated;
      d.last = { lesson: item.id, stage: record.stage };
    }
  }
  for (const card of document.querySelectorAll('[data-lesson]')) {
    const L = catalog.find((c) => c.id === card.dataset.lesson), l = d.lessons[L.id];
    const st = $('.kl-card-status', card), bm = $('.kl-card-bookmark', card);
    const doneStages = l ? L.stages.filter((s) => l.stages[s]).length : 0;
    let text = 'Not started';
    if (l && l.mastery && l.mastery.passed) text = `Completed: mastery passed (best ${l.mastery.best}%)`;
    else if (l) text = `In progress: ${doneStages} of ${L.stages.length} stages${l.mastery ? `, mastery best ${l.mastery.best}%` : ''}`;
    st.textContent = text;
    bm.hidden = !d.bookmarks.includes(L.id);
    card.classList.toggle('is-complete', !!(l && l.mastery && l.mastery.passed));
  }
  const r = d.last && catalog.find((c) => c.id === d.last.lesson);
  const box = $('#kl-resume');
  box.hidden = !r;
  if (r) { const a = $('a', box); a.href = `${r.url}${d.last.stage ? '#' + d.last.stage : ''}`; a.textContent = `Resume “${r.title}”`; }
  const labDone = Object.values(d.labs || {}).reduce((n, x) => n + Object.keys(x.done).length, 0);
  const otherDone = labIds(storage).reduce((n, id) => n + Object.values(createLabStore(id, storage).data().explorers).reduce((m, x) => m + Object.keys(x.done).length, 0), 0);
  const any = Object.keys(main.lessons).length || main.bookmarks.length || labDone || otherDone ||
    [...stores.values()].some(s => Object.keys(s.lessons).length || s.bookmarks.length);
  $('#kl-export').disabled = !any; $('#kl-reset').disabled = !any;
  // One line in both states, so the box keeps its height when progress appears or is erased.
  const started = Object.values(d.lessons).length, passed = Object.values(d.lessons).filter((l) => l.mastery && l.mastery.passed).length;
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  $('#kl-summary').textContent = any
    ? `Saved in this browser: ${plural(started, 'lesson')} started, ${passed} completed, ${plural(d.bookmarks.length, 'bookmark')}${labDone ? `, ${plural(labDone, 'linear algebra investigation')} done` : ''}${otherDone ? `, ${plural(otherDone, 'other investigation')} done` : ''}.`
    : 'Nothing is saved in this browser yet. Start a lesson, or load a progress file from another device.';
}

const notes = [];
if (!persistent) notes.push('This browser is not saving progress (storage is blocked).');
if (P.notice() === 'damaged') notes.push('Saved progress could not be read and was set aside; lessons start fresh.');
if (notes.length) say(notes.join(' '));
document.documentElement.classList.add('kl-js');
$('#kl-tools').hidden = false;

$('#kl-export').addEventListener('click', () => {
  const blob = new Blob([exportAll(P, storage)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = `knovay-progress-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  say('Progress file downloaded.');
});
$('#kl-import').addEventListener('change', async (e) => {
  const f = e.target.files[0]; if (!f) return;
  if (f.size > 500000) { say('That file is too large to be a Knovay progress file.'); e.target.value = ''; return; }
  const mode = $('#kl-import-mode').value;
  const r = importAll(P, await f.text(), mode, storage);
  await settleLabWrites();
  e.target.value = '';
  say(r.ok ? `Progress loaded (${mode === 'replace' ? 'replacing' : 'merged with'} what was here).` : r.error);
  render();
});
const reset = $('#kl-reset'), confirmBox = $('#kl-reset-confirm');
reset.addEventListener('click', () => { confirmBox.hidden = false; $('#kl-reset-yes').focus(); });
$('#kl-reset-no').addEventListener('click', () => { confirmBox.hidden = true; reset.focus(); });
$('#kl-reset-yes').addEventListener('click', async () => {
  eraseAll(P, storage);
  await settleLabWrites();
  confirmBox.hidden = true;
  refresh();
  reset.focus();
  say('All lesson progress in this browser was erased.');
});
function refresh() { P = createProgress(storage); render(); }
window.addEventListener('pageshow', refresh);
window.addEventListener('storage', refresh);
render();
