// Lesson runtime: makes a built lesson page interactive. The page already contains every word of the lesson
// (tools/build.mjs renders it); this script reads the lesson's JSON definition from the page, checks it again,
// mounts the simulation, and wires up predictions, experiment tasks, observation tables, practice questions,
// the mastery check, bookmarks and progress. Lesson data is never executed: formulas go through expr.js.
import { validateLesson, STAGE_LABELS } from './schema.js?v=40075fd7c3';
import { compile } from './expr.js';
import { checkNumber, checkChoice, drawParams, rng, fmt, fill } from './check.js';
import { createProgress, browserStorage } from './progress.js';
import { questionHTML, inline, esc } from './render.js';
import { SIMS } from './sims/manifest.js';

const SIM_MODULES = { fluid: () => import('./sims/fluid.js'), paths: () => import('./sims/paths.js'), boundary: () => import('./sims/boundary.js'), 'right-triangle': () => import('./sims/right-triangle.js'), projectile: () => import('./sims/projectile.js'), riemann: () => import('./sims/riemann.js'), matrix2: () => import('./sims/matrix2.js'),
  subspaces23: () => import('./sims/subspaces23.js'), eigen2: () => import('./sims/eigen2.js'), compose2: () => import('./sims/compose2.js'), basis2: () => import('./sims/basis2.js'), fit2: () => import('./sims/fit2.js'), gs2: () => import('./sims/gs2.js'), svd2: () => import('./sims/svd2.js'), vol3: () => import('./sims/vol3.js') };
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export async function start({ recordReady, readable } = {}) {
  const dataEl = $('#kl-lesson'); if (!dataEl) return;
  let lesson;
  try { lesson = JSON.parse(dataEl.textContent); } catch (e) { return fail('The lesson data could not be read.'); }
  // A staging copy rewrites knovay.com links to its own hosts (docs/STAGING.md); accept those there, and only there.
  const site = location.hostname.split('.').slice(-2).join('.').replace(/[.]/g, '\\.');
  const extraLinks = document.documentElement.dataset.kvEnv === 'staging' ? new RegExp(`^https?://([a-z0-9-]+\\.)*${site}(:\\d+)?/[^\\s"'<>]*$`) : null;
  const v = validateLesson(lesson, { extraLinks });
  if (!v.ok) { console.error('[lesson] invalid definition', v.errors); return fail('This lesson could not be started. The text below is still readable.'); }
  document.documentElement.classList.add('kl-js');

  const { storage, persistent } = browserStorage();
  // a lab's own activity (Milestone 3A) keeps its progress in that lab's store, never in kv-learn
  const P = lesson.lab ? (await import('./labstore.js?v=9053bd7937')).lessonProgress(lesson.lab, storage) : createProgress(storage);
  const L = lesson.id;
  const note = $('.kl-progress-note');
  const notices = [];
  if (!persistent) notices.push('Progress can’t be saved in this browser (storage is blocked), so it will be lost when you leave.');
  if (P.notice() === 'damaged') notices.push('Saved progress in this browser could not be read, so this lesson starts fresh. A copy was kept.');
  if (P.notice() === 'newer') notices.push('Saved progress came from a newer version of Knovay and could not be used here.');
  if (note && notices.length) note.textContent = notices.join(' ');
  const say = (msg) => { if (note) { note.textContent = ''; setTimeout(() => { note.textContent = msg; }, 30); } };

  const stages = $$('.kl-stage');
  const byId = Object.fromEntries(lesson.stages.map((s) => [s.id, s]));
  const blocksOf = (stageId) => byId[stageId].blocks;

  /* ---------------------------------------------------------------- simulation */
  // A simulation added after Knovay 2.2 (Milestone 3A) is found by its name, sims/<name>.js: the name has already been
  // checked against the manifest (schema.js), so only listed simulations can load, and new labs need no change here.
  const mod = await (SIM_MODULES[lesson.sim] || (() => import(`./sims/${lesson.sim}.js`)))();
  const parking = document.createElement('div'); parking.className = 'kl-parking'; parking.hidden = true; document.body.append(parking);
  const sim = mod.mount(parking, {});
  const numScope = (st) => Object.fromEntries(Object.entries(st).filter(([, v]) => typeof v === 'number' || typeof v === 'boolean'));
  // A stage can set the simulation up more than once (Experiment 1, 2, …). The simulation lives in one slot at a
  // time; every other slot offers a button that moves it there and applies that slot's settings.
  const slots = $$('.kl-sim-slot');
  slots.forEach((slot) => {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'kv-btn kv-btn--quiet kl-sim-here';
    btn.textContent = slot.closest('.kl-stage').querySelectorAll('.kl-sim-slot')[0] === slot ? 'Bring the simulation back here' : 'Set up the simulation for this step';
    btn.addEventListener('click', () => { useSlot(slot); const first = $('input:not([disabled]), select, button:not(.kl-sim-here)', sim.el); if (first) first.focus(); });
    slot.append(btn);
  });
  function placeSim(stageEl) {
    const slot = $('.kl-sim-slot', stageEl);
    if (!slot) { parking.append(sim.el); return; }
    useSlot(slot);
  }
  function useSlot(slot) {
    slots.forEach((x) => { const b = $('.kl-sim-here', x); if (b) b.hidden = x === slot; });
    slot.append(sim.el);
    const cfg = JSON.parse(slot.getAttribute('data-config') || '{}');
    const controls = Object.keys(SIMS[lesson.sim].controls);
    sim.unlock(controls);
    // Readout visibility first, then the values: setting values redraws the readouts, so a sim's own rule
    // (the projectile's best-angle row follows its "Show the best angle" switch) has the last word.
    sim.show(Object.keys(SIMS[lesson.sim].state));
    if (cfg.hide) sim.hide(cfg.hide);
    if (cfg.show) sim.show(cfg.show);
    sim.set(cfg.set || {}, false);
    if (cfg.lock) sim.lock(cfg.lock);
    if (cfg.unlock) sim.unlock(cfg.unlock);
  }

  /* ---------------------------------------------------------------- conditions */
  const rows = (table) => (P.lesson(L) || { records: {} }).records[table] || [];
  function holds(c, st) {
    if (c.all) return c.all.every((x) => holds(x, st));
    if (c.any) return c.any.some((x) => holds(x, st));
    if ('not' in c) return !holds(c.not, st);
    if (c.expr) {
      let x; try { x = compile(c.expr).evaluate(numScope(st)); } catch (e) { return false; }
      const tol = c.tol != null ? c.tol : 1e-9;
      switch (c.op) { case '<': return x < c.value; case '<=': return x <= c.value + tol; case '>': return x > c.value; case '>=': return x >= c.value - tol; case '=': return Math.abs(x - c.value) <= tol; case '!=': return Math.abs(x - c.value) > tol; }
      return false;
    }
    if (c.choice) return st[c.choice] === c.equals;
    if (c.records) {
      const r = rows(c.records);
      if (recordReady && !recordReady(lesson, r)) return false;
      if (!c.distinct) return r.length >= c.min;
      return new Set(r.map((row) => (typeof row[c.distinct] === 'number' ? row[c.distinct].toFixed(4) : row[c.distinct]))).size >= c.min;
    }
    return false;
  }

  /* ---------------------------------------------------------------- tasks, reveals, stage completion */
  const taskDefs = {};
  lesson.stages.forEach((s) => s.blocks.forEach((b) => { if (b.type === 'task') taskDefs[b.id] = { ...b, stage: s.id }; }));
  const done = (act) => {
    if (!P.lesson(L)?.activities[act]) return false;
    const condition = taskDefs[act]?.when;
    return !(recordReady && condition?.records) || holds(condition);
  };
  function showTask(el, isDone, announce) {
    el.classList.toggle('is-done', isDone);
    $('.kl-task-status', el).textContent = isDone ? 'Done' : 'Not done yet';
    $('.kl-task-done', el).hidden = !isDone;
    if (announce) say(`Done: ${taskDefs[el.dataset.task].done}`.replace(/\$/g, '').replace(/\*/g, ''));
  }
  // evaluate = false only redraws; tasks complete only after something the learner did (never on arrival)
  function refreshTasks(st, announce = true, evaluate = true) {
    for (const el of $$('.kl-task')) {
      const id = el.dataset.task, cur = stages.find((s) => !s.hidden);
      if (evaluate && !done(id) && cur && cur.contains(el) && holds(taskDefs[id].when, st)) { P.activity(L, id); showTask(el, true, announce); }
      else showTask(el, done(id), false);
    }
    refreshReveals(); refreshStages();
  }
  function refreshReveals() {
    const l = P.lesson(L) || { predictions: {}, activities: {} };
    for (const el of $$('.kl-reveal')) {
      const after = (el.dataset.after || '').split(' ').filter(Boolean);
      const ready = after.every((t) => done(t));
      el.classList.toggle('is-waiting', !ready);
      el.hidden = !ready;
      const pid = el.dataset.prediction, yours = $('.kl-reveal-yours', el);
      if (pid) {
        const val = l.predictions[pid];
        const def = findBlock((b) => b.type === 'predict' && b.id === pid);
        yours.hidden = val == null;
        if (val != null) yours.innerHTML = `<strong>You predicted:</strong> ${def.kind === 'choice' ? inline(def.options[val]) : esc(fmt(val))}${def.unit ? ' ' + esc(def.unit) : ''}`;
      }
    }
  }
  function findBlock(pred) { for (const s of lesson.stages) for (const b of s.blocks) if (pred(b)) return b; return null; }
  function stageComplete(sid) {
    const l = P.lesson(L) || { predictions: {}, activities: {}, records: {}, mastery: null };
    return blocksOf(sid).every((b) => {
      if (b.type === 'predict') return l.predictions[b.id] != null;
      if (b.type === 'task') return done(b.id);
      if (b.type === 'record') {
        const rows = l.records[b.id] || [];
        return rows.length >= (b.min || 1) && (!recordReady || recordReady(lesson, rows));
      }
      if (b.type === 'question') return !!l.activities[`q-${b.question.id}`];
      if (b.type === 'mastery') return !!(l.mastery && l.mastery.passed);
      return true;
    });
  }
  const interactive = (sid) => blocksOf(sid).some((b) => ['predict', 'task', 'record', 'question', 'mastery'].includes(b.type));
  function refreshStages() {
    const l = P.lesson(L) || { stages: {} };
    for (const s of lesson.stages) {
      if (interactive(s.id) && stageComplete(s.id) && !l.stages[s.id]) P.completeStage(L, s.id);
      const a = $(`[data-stage-link="${s.id}"]`); if (!a) continue;
      const ok = !!P.lesson(L)?.stages[s.id] && (!recordReady || !interactive(s.id) || stageComplete(s.id));
      a.classList.toggle('is-complete', ok);
      $('.kl-step-done', a).textContent = ok ? '(completed)' : '';
    }
  }

  /* ---------------------------------------------------------------- stage navigation */
  function show(id, { focus = true, push = true } = {}) {
    const target = stages.find((s) => s.dataset.stage === id) || stages[0];
    const leaving = stages.find((s) => !s.hidden && s !== target);
    if (leaving && !interactive(leaving.dataset.stage) &&
        (!readable || readable(lesson, leaving.dataset.stage, P.lesson(L)))) P.completeStage(L, leaving.dataset.stage);
    stages.forEach((s) => { s.hidden = s !== target; });
    $$('[data-stage-link]').forEach((a) => { if (a.dataset.stageLink === target.dataset.stage) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
    placeSim(target);
    P.setStage(L, target.dataset.stage);
    if (push && location.hash !== '#' + target.dataset.stage) history.replaceState(null, '', '#' + target.dataset.stage);
    if (focus) { const hd = $('h2', target); hd.focus({ preventScroll: true }); target.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
    refreshTasks(sim.get(), false, false); renderRecords();
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-stage-link], [data-go]'); if (!a) return;
    e.preventDefault(); show(a.dataset.stageLink || a.dataset.go);
  });
  window.addEventListener('hashchange', () => { const id = location.hash.slice(1); if (byId[id]) show(id, { push: false }); });

  /* ---------------------------------------------------------------- predictions */
  for (const form of $$('.kl-predict')) {
    const pid = form.dataset.predict, def = findBlock((b) => b.type === 'predict' && b.id === pid), fb = $('.kl-feedback', form);
    const saved = (P.lesson(L) || { predictions: {} }).predictions[pid];
    if (saved != null) { if (def.kind === 'choice') { const r = $(`input[value="${saved}"]`, form); if (r) r.checked = true; } else $('input', form).value = saved; fb.textContent = 'Prediction saved. You can change it until you find out.'; }
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let val;
      if (def.kind === 'choice') { const r = $('input:checked', form); if (!r) { fb.textContent = 'Choose one option first.'; return; } val = +r.value; }
      else { const n = Number(String($('input', form).value).trim()); if (!String($('input', form).value).trim() || !Number.isFinite(n)) { fb.textContent = 'Type a number for your prediction.'; return; } val = n; }
      P.predict(L, pid, val); P.activity(L, `predict-${pid}`);
      fb.textContent = 'Prediction saved. Now test it.'; refreshTasks(sim.get(), false, false);
    });
  }

  /* ---------------------------------------------------------------- observation tables */
  const recordDefs = {}; lesson.stages.forEach((s) => s.blocks.forEach((b) => { if (b.type === 'record') recordDefs[b.id] = b; }));
  function cellText(col, v) {
    if (typeof v === 'string') { const ctl = SIMS[lesson.sim].controls[col.choice]; return ctl ? labelFor(col.choice, v) : v; }
    if (typeof v !== 'number') return '–';
    const displayed = v.toFixed(col.digits ?? 2);
    return v !== 0 && Number(displayed) === 0 ? v.toExponential(3) : displayed;
  }
  function labelFor(key, v) { const m = { left: 'Left', right: 'Right', mid: 'Midpoint', trap: 'Trapezoid' }; return key === 'method' ? m[v] || v : v; }
  function renderRecords() {
    for (const el of $$('.kl-record')) {
      const id = el.dataset.record, def = recordDefs[id], body = $('tbody', el);
      body.replaceChildren(...rows(id).map((row, i) => {
        const tr = document.createElement('tr');
        tr.innerHTML = def.columns.map((c) => `<td>${esc(cellText(c, row[c.key]))}</td>`).join('') + `<td><button type="button" class="kl-remove" data-index="${i}" aria-label="Remove measurement ${i + 1}">Remove</button></td>`;
        return tr;
      }));
      const empty = $('.kl-empty', el); if (empty) empty.hidden = rows(id).length > 0;
    }
  }
  for (const el of $$('.kl-record')) {
    const id = el.dataset.record, def = recordDefs[id], fb = $('.kl-feedback', el);
    $('.kl-record-btn', el).addEventListener('click', () => {
      const st = sim.get(), row = {};
      // Precision belongs to the displayed cell. Keep the measurement for later comparisons.
      for (const c of def.columns) row[c.key] = c.choice ? st[c.choice] : compile(c.expr).evaluate(numScope(st));
      P.record(L, id, row); renderRecords();
      const n = rows(id).length;
      fb.textContent = `Recorded. ${n} measurement${n === 1 ? '' : 's'} in the table${def.min && n < def.min ? `; record at least ${def.min}` : ''}.`;
      refreshTasks(st, true);
    });
    el.addEventListener('click', (e) => { const b = e.target.closest('.kl-remove'); if (!b) return; P.removeRecord(L, id, +b.dataset.index); renderRecords(); fb.textContent = 'Removed.'; refreshTasks(sim.get(), false, false); });
  }

  /* ---------------------------------------------------------------- practice questions */
  const qDefs = {}; lesson.stages.forEach((s) => s.blocks.forEach((b) => { if (b.type === 'question') qDefs[b.question.id] = b.question; }));
  const seeds = {};
  function bindQuestion(form, q, { mastery = null, scope } = {}) {
    const fb = $('.kl-feedback', form);
    let params = scope || (q.params ? drawParams(q.params, seeds[q.id] || 1, q.reject) : {});
    let wrong = 0, hintsShown = 0;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (mastery && form.dataset.answered) return;
      let r;
      if (q.kind === 'number') r = checkNumber($('input', form).value, q, params);
      else { const c = $('input:checked', form); if (!c) { fb.textContent = 'Choose an answer first.'; return; } r = checkChoice(+c.value, q); }
      if (r.status === 'invalid') { fb.textContent = r.message; fb.className = 'kl-feedback is-invalid'; return; }
      const ok = r.status === 'correct';
      if (mastery) { mastery.answer(form, q, params, ok, r); return; }
      P.attempt(L, q.id, ok);
      if (ok) { P.activity(L, `q-${q.id}`); wrong = 0; }
      else wrong++;
      fb.className = `kl-feedback ${ok ? 'is-correct' : 'is-wrong'}`;
      fb.innerHTML = ok ? `<strong>Correct.</strong> ${r.message ? inline(fill(r.message, params)) : ''}`
        : `<strong>Not yet.</strong> ${r.message ? inline(fill(r.message, params)) : q.kind === 'number' ? 'Check your working and try again.' : ''}${wrong >= 2 && q.hints && hintsShown < q.hints.length ? ' A hint may help.' : ''}`;
      refreshStages();
    });
    const hintBtn = $('.kl-hint-btn', form);
    if (hintBtn) hintBtn.addEventListener('click', () => {
      const list = $('.kl-hints', form), items = $$('li', list);
      list.hidden = false; if (hintsShown < items.length) { items[hintsShown].hidden = false; hintsShown++; }
      if (hintsShown >= items.length) hintBtn.disabled = true;
      items[hintsShown - 1].setAttribute('tabindex', '-1'); items[hintsShown - 1].focus();
    });
    const solBtn = $('.kl-solution-btn', form);
    if (solBtn) solBtn.addEventListener('click', () => { const sol = $('.kl-solution', form); sol.hidden = false; solBtn.disabled = true; P.activity(L, `solution-${q.id}`); });
    const newBtn = $('.kl-new-btn', form);
    if (newBtn) newBtn.addEventListener('click', () => {
      seeds[q.id] = (seeds[q.id] || 1) + 1 + Math.floor(Math.random() * 1000);
      const fresh = document.createElement('div'); fresh.innerHTML = questionHTML(q, { seed: seeds[q.id] });
      const nf = fresh.firstElementChild; form.replaceWith(nf); bindQuestion(nf, q); $('.kl-prompt', nf).setAttribute('tabindex', '-1'); $('.kl-prompt', nf).focus();
    });
  }
  for (const form of $$('.kl-question')) if (!form.closest('.kl-mastery')) bindQuestion(form, qDefs[form.dataset.qid]);

  /* ---------------------------------------------------------------- mastery check */
  for (const box of $$('.kl-mastery')) {
    const def = findBlock((b) => b.type === 'mastery' && b.id === box.dataset.mastery);
    const itemsEl = $('.kl-mastery-items', box), result = $('.kl-mastery-result', box), startBtn = $('.kl-mastery-start', box);
    const m = (P.lesson(L) || {}).mastery;
    if (m && m.passed) result.innerHTML = `<strong>Mastery passed</strong> (best score ${m.best}%). You can take it again with new numbers.`;
    startBtn.addEventListener('click', () => {
      const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0, r = rng(seed);
      const pool = def.pool.slice(); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
      const picked = pool.slice(0, def.items);
      const answers = [];
      itemsEl.innerHTML = picked.map((q, i) => questionHTML(q, { seed: seed + i * 7919, mastery: true, number: i + 1 })).join('');
      result.textContent = ''; startBtn.textContent = 'Start again with new numbers';
      const tracker = {
        answer(form, q, params, ok, r1) {
          form.dataset.answered = '1';
          $$('input, button', form).forEach((x) => { x.disabled = true; });
          const fb = $('.kl-feedback', form);
          fb.className = 'kl-feedback is-recorded'; fb.textContent = 'Answer recorded.';
          answers.push({ form, q, params, ok, expected: r1.expected });
          if (answers.length === picked.length) finish();
        },
      };
      $$('.kl-question', itemsEl).forEach((form, i) => bindQuestion(form, picked[i], { mastery: tracker, scope: drawParams(picked[i].params || {}, seed + i * 7919, picked[i].reject) }));
      function finish() {
        const correct = answers.filter((a) => a.ok).length, pct = (100 * correct) / picked.length, passed = correct >= def.pass;
        P.mastery(L, pct, passed);
        for (const a of answers) {
          const fb = $('.kl-feedback', a.form);
          fb.className = `kl-feedback ${a.ok ? 'is-correct' : 'is-wrong'}`;
          fb.innerHTML = a.ok ? '<strong>Correct.</strong>' : `<strong>Not correct.</strong> ${a.q.kind === 'number' ? `The answer is ${esc(fmt(a.expected))}${a.q.unit ? ' ' + esc(a.q.unit) : ''}.` : `The answer is: ${inline(a.q.options[a.q.correct])}`}`;
        }
        result.innerHTML = passed
          ? `<strong>Mastery passed: ${correct} of ${picked.length} correct.</strong> This lesson is now marked complete in this browser.`
          : `<strong>${correct} of ${picked.length} correct.</strong> You need ${def.pass}. Look back at the explanations for the ones you missed, then start again with new numbers.`;
        refreshStages(); updateResume();
      }
      $('.kl-question .kl-prompt', itemsEl).setAttribute('tabindex', '-1'); $('.kl-question .kl-prompt', itemsEl).focus();
    });
  }

  /* ---------------------------------------------------------------- bookmark and resume */
  const bm = $('.kl-bookmark');
  if (bm) {
    bm.hidden = false;
    const sync = () => { const on = P.isBookmarked(L); bm.setAttribute('aria-pressed', on ? 'true' : 'false'); bm.textContent = on ? 'Bookmarked' : 'Bookmark this lesson'; };
    sync(); bm.addEventListener('click', () => { P.toggleBookmark(L); sync(); say(P.isBookmarked(L) ? 'Lesson bookmarked.' : 'Bookmark removed.'); });
  }
  const resume = $('.kl-resume');
  function updateResume() {
    const l = P.lesson(L);
    if (!resume) return;
    if (l && l.mastery && l.mastery.passed) { resume.hidden = false; resume.innerHTML = '<strong>Completed.</strong> You passed the mastery check in this browser.'; return; }
    resume.hidden = !(l && l.stage);
  }
  const prior = P.lesson(L), hashId = location.hash.slice(1);
  let seen = sim.get().changes;
  sim.onChange((st) => { const byLearner = st.changes > seen; seen = st.changes; refreshTasks(st, true, byLearner); });
  renderRecords();
  if (byId[hashId]) show(hashId, { focus: false, push: false });
  else if (prior && prior.stage && byId[prior.stage] && prior.stage !== lesson.stages[0].id) {
    show(lesson.stages[0].id, { focus: false });
    resume.hidden = false;
    resume.innerHTML = `You were last at <strong>${esc(STAGE_LABELS[byId[prior.stage].kind])}: ${inline(byId[prior.stage].title)}</strong>. <a href="#${prior.stage}" data-go="${prior.stage}">Resume there</a>`;
  } else show(lesson.stages[0].id, { focus: false });
  updateResume();
  if (prior && prior.stage && !resume.innerHTML.includes('Resume')) updateResume();
  if (P.refresh) {
    const refreshFromStorage = () => {
      P.refresh();
      renderRecords();
      refreshTasks(sim.get(), false, false);
      updateResume();
    };
    window.addEventListener('storage', e => {
      if (e.key === null || e.key === 'kv-learn:lessons:' + lesson.lab) refreshFromStorage();
    });
    window.addEventListener('pageshow', e => { if (e.persisted) refreshFromStorage(); });
  }
  return { lesson, progress: P, sim };
}

function fail(message) {
  const n = document.querySelector('.kl-progress-note') || document.querySelector('main');
  if (n) { const p = document.createElement('p'); p.className = 'kl-error'; p.textContent = message; n.prepend(p); }
}

if (typeof window !== 'undefined' && !window.__klNoAutostart) start().then((api) => { window.__kl = api; }).catch((e) => { console.error(e); fail('Something went wrong while starting this lesson.'); });
