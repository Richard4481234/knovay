// Lesson definitions are JSON data checked against this schema, at build time (tools/build.mjs refuses to write a
// page for an invalid lesson) and again in the browser before anything runs. Unknown keys are errors, text cannot
// contain HTML, links may only point at Knovay, and every formula must parse and use only names that exist.
import { compile, ExprError } from './expr.js';
import { SIMS } from './sims/manifest.js';

export const STAGE_KINDS = ['intro', 'predict', 'explore', 'experiment', 'observe', 'explain', 'practice', 'mastery'];
export const STAGE_LABELS = { intro: 'Introduction', predict: 'Prediction', explore: 'Exploration', experiment: 'Experiment', observe: 'Observation', explain: 'Explanation', practice: 'Practice', mastery: 'Mastery' };
export const FIGURES = ['pythagoras-rearrangement', 'projectile-components', 'riemann-methods'];
const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const LINK = /^(https:\/\/([a-z0-9-]+\.)?knovay\.com\/|\/)[^\s"'<>]*$/;

// extraLinks: an optional RegExp for one more link origin. Only the browser runtime passes it, on a staging copy,
// whose build rewrites knovay.com links to the staging hosts; lesson files themselves must use knovay.com.
export function validateLesson(def, { registryIds = null, extraLinks = null } = {}) {
  const errors = [];
  const err = (path, msg) => errors.push(`${path}: ${msg}`);
  const ids = new Set();
  const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);
  function keys(path, o, required, optional = []) {
    if (!isObj(o)) { err(path, 'must be an object'); return false; }
    for (const k of required) if (!(k in o)) err(path, `missing "${k}"`);
    for (const k of Object.keys(o)) if (!required.includes(k) && !optional.includes(k)) err(path, `unknown key "${k}"`);
    return true;
  }
  function text(path, s, max = 1200) {
    if (typeof s !== 'string' || !s.trim()) return err(path, 'must be non-empty text');
    if (s.length > max) err(path, `longer than ${max} characters`);
    if (/[<>]/.test(s)) err(path, 'contains < or > (write "less than", or use $…$ math)');
    for (const m of s.matchAll(/\]\(([^)]*)\)/g)) if (!LINK.test(m[1]) && !(extraLinks && extraLinks.test(m[1]))) err(path, `link "${m[1]}" is not a Knovay address`);
    if (/javascript:|data:/i.test(s)) err(path, 'contains a script or data address');
    const dollars = (s.match(/\$/g) || []).length; if (dollars % 2) err(path, 'unbalanced $ (math)');
  }
  function textList(path, a, min) {
    if (!Array.isArray(a) || a.length < min) return err(path, `needs at least ${min} item(s)`);
    a.forEach((s, i) => text(`${path}[${i}]`, s, 400));
  }
  function id(path, v) {
    if (typeof v !== 'string' || !ID.test(v)) return err(path, `id "${v}" must be lowercase letters, digits and dashes`);
    if (ids.has(v)) err(path, `duplicate id "${v}"`); ids.add(v);
  }
  function expr(path, src, names) {
    if (typeof src !== 'string') return err(path, 'must be a formula (text)');
    try {
      const c = compile(src);
      for (const v of c.vars) if (!names.has(v)) err(path, `"${src}" uses "${v}", which is not available here`);
    } catch (e) { err(path, e instanceof ExprError ? `"${src}": ${e.message}` : String(e)); }
  }

  if (!keys('lesson', def, ['id', 'title', 'summary', 'subject', 'level', 'minutes', 'sim', 'prerequisites', 'objectives', 'misconceptions', 'stages'], ['$comment', 'related', 'next', 'lab'])) return { ok: false, errors };
  id('lesson.id', def.id);
  // a lab's own activity (Milestone 3A): its progress is kept in that lab's store, apart from kv-learn
  if (def.lab != null) id('lesson.lab', def.lab);
  text('lesson.title', def.title, 80); text('lesson.summary', def.summary, 300);
  if (!['geometry', 'mechanics', 'calculus', 'linear-algebra', 'multivariable-calculus', 'differential-equations'].includes(def.subject)) err('lesson.subject', 'must be a subject that has lessons (geometry, mechanics, calculus, linear-algebra or multivariable-calculus)');
  if (!['Introductory', 'Intermediate', 'Advanced'].includes(def.level)) err('lesson.level', 'must be Introductory, Intermediate or Advanced');
  if (!Number.isInteger(def.minutes) || def.minutes < 5 || def.minutes > 90) err('lesson.minutes', 'must be a whole number of minutes, 5 to 90');
  const sim = Object.prototype.hasOwnProperty.call(SIMS, def.sim) ? SIMS[def.sim] : null;
  if (!sim) err('lesson.sim', `unknown simulation "${def.sim}"`);
  const stateNames = new Set(sim ? Object.entries(sim.state).filter(([, t]) => t !== 'choice').map(([k]) => k) : []);
  textList('lesson.prerequisites', def.prerequisites, 1);
  textList('lesson.objectives', def.objectives, 2);
  if (!Array.isArray(def.misconceptions) || def.misconceptions.length < 2) err('lesson.misconceptions', 'needs at least 2');
  else def.misconceptions.forEach((m, i) => { if (keys(`lesson.misconceptions[${i}]`, m, ['belief', 'correction'])) { text(`lesson.misconceptions[${i}].belief`, m.belief, 300); text(`lesson.misconceptions[${i}].correction`, m.correction, 600); } });
  if (def.related != null) {
    if (!Array.isArray(def.related)) err('lesson.related', 'must be a list of resource ids');
    else def.related.forEach((r, i) => { if (typeof r !== 'string' || (registryIds && !registryIds.has(r))) err(`lesson.related[${i}]`, `unknown resource "${r}"`); });
  }
  if (def.next != null && (typeof def.next !== 'string' || !ID.test(def.next))) err('lesson.next', 'must be a lesson id');

  // ---------------------------------------------------------------- conditions over the simulation's state
  const recordIds = new Map();   // table id -> column keys
  function condition(path, c, depth = 0) {
    if (depth > 6) return err(path, 'nested too deeply');
    if (!isObj(c)) return err(path, 'must be an object');
    if ('all' in c || 'any' in c) {
      const k = 'all' in c ? 'all' : 'any'; keys(path, c, [k]);
      if (!Array.isArray(c[k]) || !c[k].length) return err(path, `"${k}" needs a list of conditions`);
      return c[k].forEach((x, i) => condition(`${path}.${k}[${i}]`, x, depth + 1));
    }
    if ('not' in c) { keys(path, c, ['not']); return condition(`${path}.not`, c.not, depth + 1); }
    if ('expr' in c) {
      keys(path, c, ['expr', 'op', 'value'], ['tol']);
      expr(`${path}.expr`, c.expr, stateNames);
      if (!['<', '<=', '>', '>=', '=', '!='].includes(c.op)) err(`${path}.op`, 'must be one of < <= > >= = !=');
      if (typeof c.value !== 'number') err(`${path}.value`, 'must be a number');
      if (c.tol != null && !(typeof c.tol === 'number' && c.tol >= 0)) err(`${path}.tol`, 'must be a number ≥ 0');
      return;
    }
    if ('choice' in c) {
      keys(path, c, ['choice', 'equals']);
      const ctl = sim && sim.controls[c.choice];
      if (!ctl || ctl.type !== 'choice') return err(`${path}.choice`, `"${c.choice}" is not a choice of this simulation`);
      if (!ctl.values.includes(c.equals)) err(`${path}.equals`, `"${c.equals}" is not one of ${ctl.values.join(', ')}`);
      return;
    }
    if ('records' in c) {
      keys(path, c, ['records', 'min'], ['distinct']);
      if (!recordIds.has(c.records)) return err(`${path}.records`, `no observation table "${c.records}" before this point`);
      if (!Number.isInteger(c.min) || c.min < 1 || c.min > 20) err(`${path}.min`, 'must be 1 to 20');
      if (c.distinct != null && !recordIds.get(c.records).includes(c.distinct)) err(`${path}.distinct`, `table "${c.records}" has no column "${c.distinct}"`);
      return;
    }
    err(path, 'must use one of: all, any, not, expr, choice, records');
  }
  function simConfig(path, cfg) {
    if (!keys(path, cfg, [], ['set', 'lock', 'unlock', 'hide', 'show'])) return;
    if (cfg.set != null) {
      if (!isObj(cfg.set)) return err(`${path}.set`, 'must be an object');
      for (const [k, v] of Object.entries(cfg.set)) {
        const ctl = sim && sim.controls[k];
        if (!ctl) { err(`${path}.set.${k}`, 'not a control of this simulation'); continue; }
        if (ctl.type === 'number' && !(typeof v === 'number' && v >= ctl.min && v <= ctl.max)) err(`${path}.set.${k}`, `must be a number from ${ctl.min} to ${ctl.max}`);
        if (ctl.type === 'choice' && !ctl.values.includes(v)) err(`${path}.set.${k}`, `must be one of ${ctl.values.join(', ')}`);
        if (ctl.type === 'flag' && typeof v !== 'boolean') err(`${path}.set.${k}`, 'must be true or false');
      }
    }
    for (const k of ['lock', 'unlock']) if (cfg[k] != null) {
      if (!Array.isArray(cfg[k])) err(`${path}.${k}`, 'must be a list of controls');
      else cfg[k].forEach((c) => { if (!sim || !sim.controls[c]) err(`${path}.${k}`, `"${c}" is not a control`); });
    }
    for (const k of ['hide', 'show']) if (cfg[k] != null) {
      if (!Array.isArray(cfg[k])) err(`${path}.${k}`, 'must be a list of readouts');
      else cfg[k].forEach((c) => { if (!sim || !(c in sim.state)) err(`${path}.${k}`, `"${c}" is not a readout`); });
    }
  }
  function question(path, q, inMastery) {
    const common = ['id', 'kind', 'prompt'];
    if (!isObj(q)) return err(path, 'must be an object');
    if (q.kind === 'number') keys(path, q, [...common, 'answer'], ['type', 'params', 'reject', 'tol', 'unit', 'misconceptions', 'hints', 'solution']);
    else if (q.kind === 'choice') keys(path, q, [...common, 'options', 'correct'], ['type', 'feedback', 'hints', 'solution', 'params', 'reject']);
    else return err(`${path}.kind`, 'must be "number" or "choice"');
    id(`${path}.id`, q.id);
    text(`${path}.prompt`, q.prompt, 600);
    const names = new Set();
    if (q.params != null) {
      if (!isObj(q.params)) err(`${path}.params`, 'must be an object');
      else for (const [k, s] of Object.entries(q.params)) {
        if (!/^[a-zA-Z][a-zA-Z0-9]{0,15}$/.test(k)) err(`${path}.params`, `"${k}" is not a valid name`);
        if (!isObj(s)) { err(`${path}.params.${k}`, 'must be an object'); continue; }
        const kind = Object.keys(s)[0];
        if (Object.keys(s).length !== 1 || !['int', 'pick', 'step', 'expr'].includes(kind)) err(`${path}.params.${k}`, 'must be one of {int}, {pick}, {step}, {expr}');
        else if (kind === 'expr') expr(`${path}.params.${k}`, s.expr, names);
        else if (!Array.isArray(s[kind]) || s[kind].some((x) => typeof x !== 'number')) err(`${path}.params.${k}`, 'needs a list of numbers');
        names.add(k);
      }
    }
    if (q.reject != null) expr(`${path}.reject`, q.reject, names);
    if (q.kind === 'number') {
      expr(`${path}.answer`, q.answer, names);
      if (q.tol != null && !keys(`${path}.tol`, q.tol, [], ['rel', 'abs'])) err(`${path}.tol`, 'bad tolerance');
      if (q.unit != null) text(`${path}.unit`, q.unit, 20);
      (q.misconceptions || []).forEach((m, i) => { if (keys(`${path}.misconceptions[${i}]`, m, ['answer', 'feedback'])) { expr(`${path}.misconceptions[${i}].answer`, m.answer, names); text(`${path}.misconceptions[${i}].feedback`, m.feedback, 400); } });
    } else {
      if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 6) err(`${path}.options`, 'needs 2 to 6 options');
      else q.options.forEach((o, i) => text(`${path}.options[${i}]`, o, 300));
      if (!Number.isInteger(q.correct) || !Array.isArray(q.options) || q.correct < 0 || q.correct >= q.options.length) err(`${path}.correct`, 'must be the index of an option');
      if (q.feedback != null) { if (!Array.isArray(q.feedback) || q.feedback.length !== (q.options || []).length) err(`${path}.feedback`, 'needs one entry per option'); else q.feedback.forEach((f, i) => text(`${path}.feedback[${i}]`, f, 500)); }
    }
    if (q.hints != null) { if (inMastery) err(`${path}.hints`, 'mastery questions have no hints'); else textList(`${path}.hints`, q.hints, 1); }
    if (q.solution != null) { if (inMastery) err(`${path}.solution`, 'mastery questions show no solution before they are answered'); else text(`${path}.solution`, q.solution, 1200); }
    if (q.type != null && !['concept', 'computation'].includes(q.type)) err(`${path}.type`, 'must be "concept" or "computation"');
  }

  // ---------------------------------------------------------------- stages and blocks
  const kindsSeen = new Set();
  let tasks = 0, questions = 0, mastery = null, simShown = false;
  const predictions = new Set(), taskIds = new Set();
  if (!Array.isArray(def.stages) || def.stages.length < 3) err('lesson.stages', 'needs at least 3 stages');
  else def.stages.forEach((st, si) => {
    const sp = `stages[${si}]`;
    if (!keys(sp, st, ['id', 'kind', 'title', 'blocks'])) return;
    id(`${sp}.id`, st.id);
    if (!STAGE_KINDS.includes(st.kind)) err(`${sp}.kind`, `must be one of ${STAGE_KINDS.join(', ')}`);
    kindsSeen.add(st.kind);
    text(`${sp}.title`, st.title, 80);
    if (!Array.isArray(st.blocks) || !st.blocks.length) return err(`${sp}.blocks`, 'needs at least one block');
    st.blocks.forEach((b, bi) => {
      const bp = `${sp}.blocks[${bi}]`;
      if (!isObj(b)) return err(bp, 'must be an object');
      switch (b.type) {
        case 'text': keys(bp, b, ['type', 'text']); text(`${bp}.text`, b.text); break;
        case 'list': keys(bp, b, ['type', 'items'], ['ordered']); textList(`${bp}.items`, b.items, 1); break;
        case 'math': keys(bp, b, ['type', 'display'], ['label']); text(`${bp}.display`, b.display, 200); if (b.label != null) text(`${bp}.label`, b.label, 200); break;
        case 'callout': keys(bp, b, ['type', 'kind', 'text'], ['title']); if (!['misconception', 'assumption', 'note', 'proof', 'evidence'].includes(b.kind)) err(`${bp}.kind`, 'must be misconception, assumption, note, proof or evidence'); text(`${bp}.text`, b.text); if (b.title != null) text(`${bp}.title`, b.title, 80); break;
        case 'figure': keys(bp, b, ['type', 'figure', 'caption']); if (!FIGURES.includes(b.figure)) err(`${bp}.figure`, `must be one of ${FIGURES.join(', ')}`); text(`${bp}.caption`, b.caption, 400); break;
        case 'sim': keys(bp, b, ['type'], ['config']); simShown = true; if (b.config != null) simConfig(`${bp}.config`, b.config); break;
        case 'predict':
          keys(bp, b, ['type', 'id', 'kind', 'prompt'], ['options', 'unit']); id(`${bp}.id`, b.id); predictions.add(b.id);
          text(`${bp}.prompt`, b.prompt, 400);
          if (b.kind === 'choice') { if (!Array.isArray(b.options) || b.options.length < 2) err(`${bp}.options`, 'needs at least 2 options'); else b.options.forEach((o, i) => text(`${bp}.options[${i}]`, o, 200)); }
          else if (b.kind !== 'number') err(`${bp}.kind`, 'must be "choice" or "number"');
          if (b.unit != null) text(`${bp}.unit`, b.unit, 20);
          break;
        case 'task':
          keys(bp, b, ['type', 'id', 'text', 'when', 'done'], ['hint']); id(`${bp}.id`, b.id); taskIds.add(b.id); tasks++;
          text(`${bp}.text`, b.text, 600); text(`${bp}.done`, b.done, 600); if (b.hint != null) text(`${bp}.hint`, b.hint, 400);
          condition(`${bp}.when`, b.when);
          break;
        case 'record':
          keys(bp, b, ['type', 'id', 'text', 'columns'], ['min']); id(`${bp}.id`, b.id); text(`${bp}.text`, b.text, 600);
          if (!Array.isArray(b.columns) || b.columns.length < 1 || b.columns.length > 8) err(`${bp}.columns`, 'needs 1 to 8 columns');
          else {
            const ck = [];
            b.columns.forEach((c, ci) => {
              const cp = `${bp}.columns[${ci}]`;
              if (!keys(cp, c, ['key', 'label'], ['expr', 'choice', 'digits'])) return;
              if (!ID.test(c.key)) err(`${cp}.key`, 'must be lowercase letters, digits and dashes'); ck.push(c.key);
              text(`${cp}.label`, c.label, 60);
              if ((c.expr == null) === (c.choice == null)) err(cp, 'needs exactly one of "expr" or "choice"');
              if (c.expr != null) expr(`${cp}.expr`, c.expr, stateNames);
              if (c.choice != null && !(sim && sim.controls[c.choice] && sim.controls[c.choice].type === 'choice')) err(`${cp}.choice`, 'not a choice of this simulation');
              if (c.digits != null && !(Number.isInteger(c.digits) && c.digits >= 0 && c.digits <= 8)) err(`${cp}.digits`, 'must be 0 to 8');
            });
            recordIds.set(b.id, ck);
          }
          if (b.min != null && !(Number.isInteger(b.min) && b.min >= 1 && b.min <= 20)) err(`${bp}.min`, 'must be 1 to 20');
          break;
        case 'reveal':
          keys(bp, b, ['type', 'text'], ['prediction', 'after']); text(`${bp}.text`, b.text);
          if (b.prediction != null && !predictions.has(b.prediction)) err(`${bp}.prediction`, `no earlier prediction "${b.prediction}"`);
          if (b.after != null) { if (!Array.isArray(b.after)) err(`${bp}.after`, 'must be a list of task ids'); else b.after.forEach((t) => { if (!taskIds.has(t)) err(`${bp}.after`, `no earlier task "${t}"`); }); }
          break;
        case 'question': keys(bp, b, ['type', 'question']); question(`${bp}.question`, b.question, false); questions++; break;
        case 'mastery':
          if (!keys(bp, b, ['type', 'id', 'text', 'items', 'pass', 'pool'])) break;
          id(`${bp}.id`, b.id); text(`${bp}.text`, b.text, 600);
          if (!Array.isArray(b.pool) || b.pool.length < 3) err(`${bp}.pool`, 'needs at least 3 question templates');
          else b.pool.forEach((q, qi) => question(`${bp}.pool[${qi}]`, q, true));
          if (!Number.isInteger(b.items) || b.items < 3 || b.items > 10 || (Array.isArray(b.pool) && b.items > b.pool.length)) err(`${bp}.items`, 'must be 3 to 10, and no more than the pool');
          if (!Number.isInteger(b.pass) || b.pass < Math.ceil(0.75 * b.items) || b.pass > b.items) err(`${bp}.pass`, 'must be at least three quarters of the items');
          if (mastery) err(bp, 'only one mastery check per lesson'); mastery = b;
          break;
        default: err(`${bp}.type`, `unknown block type "${b.type}"`);
      }
    });
  });
  // ---------------------------------------------------------------- what every lesson must contain (the brief's quality bar)
  if (!kindsSeen.has('intro')) err('lesson', 'needs an introduction stage');
  if (!simShown) err('lesson', 'needs the simulation in at least one stage');
  if (!tasks) err('lesson', 'needs at least one experiment task');
  if (questions < 2) err('lesson', 'needs at least 2 practice questions');
  if (!mastery) err('lesson', 'needs a mastery check (a final assessment)');
  return { ok: !errors.length, errors };
}
