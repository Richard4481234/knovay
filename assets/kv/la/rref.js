// Gaussian elimination and RREF laboratory: the learner performs the row operations; the page checks the echelon
// forms, explains each step, reads off rank, pivots, free variables and solutions, and compares row equivalence with
// the transformation the original matrix represents. Everything is exact (rationals).

import { Q } from './rational.js';
import * as L from './linalg.js';
import { $, $$, h, readEntry, numHTML, numText, numSpeech, matrixHTML, announcer, labProgress, investigations, collapseOnPhones } from './ui.js';
import { readHash, decodeMatrix, link } from './share.js';

const F = L.EXACT;
const MAX_ROWS = 6, MAX_COLS = 7;
const SUB = (n) => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]);
const qs = (rows) => rows.map((r) => r.map((x) => Q.parse(String(x))));
const PRESETS = {
  unique: { rhs: 1, M: [[2, 1, -1, 8], [-3, -1, 2, -11], [-2, 1, 2, -3]] },
  infinite: { rhs: 1, M: [[1, 2, -1, 3], [2, 4, 1, 9], [3, 6, 0, 12]] },
  none: { rhs: 1, M: [[1, 1, 1, 2], [1, 2, 3, 5], [2, 3, 4, 9]] },
  null: { rhs: 0, M: [[1, 2, 0, 3], [2, 4, 1, 8], [-1, -2, 1, -1]] },
  inverse: { rhs: 3, M: [[2, 1, 1, 1, 0, 0], [1, 3, 2, 0, 1, 0], [1, 0, 0, 0, 0, 1]] },
  decimals: { rhs: 1, M: [['0.1', '0.2', '0.3'], ['0.4', '0.5', '0.6']] },
};

const st = { orig: qs(PRESETS.unique.M), text: PRESETS.unique.M.map((r) => r.map(String)), rhs: 1, origin: 'unique', history: [], pos: 0, suggestion: null };
const live = announcer($('#la-live'));
let checkInv = () => {};

const n = () => st.orig.length, m = () => st.orig[0].length, coef = () => m() - st.rhs;
const applied = () => st.history.slice(0, st.pos);
function current() { let M = st.orig; for (const s of applied()) M = L.applyOp(F, M, s.op); return M; }
const allByHand = () => applied().every((s) => s.by === 'you');
const rowName = (i) => `R${SUB(i + 1)}`;

// ------------------------------------------------------------------ text for operations

function opText(op) {
  if (op.op === 'swap') return `${rowName(op.i)} ↔ ${rowName(op.j)}`;
  if (op.op === 'scale') return `${rowName(op.i)} → ${numText(op.c)}·${rowName(op.i)}`;
  const neg = op.c.sign() < 0, a = op.c.abs();
  return `${rowName(op.i)} → ${rowName(op.i)} ${neg ? '−' : '+'} ${a.isOne() ? '' : numText(a) + '·'}${rowName(op.j)}`;
}
function opSpeech(op) {
  if (op.op === 'swap') return `swap rows ${op.i + 1} and ${op.j + 1}`;
  if (op.op === 'scale') return `multiply row ${op.i + 1} by ${numSpeech(op.c)}`;
  return `replace row ${op.i + 1} by row ${op.i + 1} plus ${numSpeech(op.c)} times row ${op.j + 1}`;
}
// What an operation did, in words: why it is safe, what changed, and how to undo it.
function explain(op, before, after) {
  const why = op.op === 'swap' ? 'Swapping only changes the order of the equations, so the solutions are the same.'
    : op.op === 'scale' ? 'Multiplying both sides of an equation by the same nonzero number keeps exactly the same solutions.'
      : 'Adding a multiple of one equation to another keeps every solution, and adds none, because the step can be undone.';
  const did = [];
  const rows = op.op === 'swap' ? [] : [op.i];
  for (const i of rows) {
    for (let j = 0; j < m(); j++) if (!before[i][j].isZero() && after[i][j].isZero()) did.push(`made the entry in row ${i + 1}, ${j < coef() ? `column ${j + 1}` : colLabel(j).replace(/^the /, '')} zero`);
    const F0 = L.lead(F, before[i]), F1 = L.lead(F, after[i]);
    if (F1 >= 0 && after[i][F1].isOne() && !(F0 === F1 && before[i][F0].isOne())) did.push(`made the leading entry of row ${i + 1} equal to 1`);
    const L0 = L.lead(F, before[i], coef()), L1 = L.lead(F, after[i], coef());
    if (L1 < 0 && L0 >= 0) did.push(`turned row ${i + 1} into ${coef() < m() && !after[i].slice(coef()).every((x) => x.isZero()) ? 'zeros on the left' : 'a row of zeros'}`);
  }
  const inv = L.inverseOp(F, op);
  return `${why}${did.length ? ' It ' + did.join(' and ') + '.' : ''} Undo with ${opText(inv)}.`;
}

// ------------------------------------------------------------------ the starting matrix editor

function buildGrid() {
  const grid = $('#la-rr-grid');
  grid.style.gridTemplateColumns = `repeat(${m()}, minmax(3.4rem, 1fr))`;
  grid.innerHTML = '';
  for (let i = 0; i < n(); i++) for (let j = 0; j < m(); j++) {
    const id = `la-e-${i}-${j}`, rhsCol = j >= coef();
    const lab = h('label', { class: 'kv-visually-hidden', for: id, text: `Row ${i + 1}, ${rhsCol ? (st.rhs === 1 ? 'right-hand side' : `right-hand column ${j - coef() + 1}`) : `column ${j + 1}`}` });
    const inp = h('input', { class: 'la-entry' + (j === coef() && st.rhs ? ' la-entry-aug' : ''), id, value: st.text[i][j], autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'la-rr-help la-rr-msg' });
    inp.addEventListener('input', () => onEdit(i, j, inp));
    grid.append(lab, inp);
  }
  $('#la-rows').value = n(); $('#la-cols').value = m(); $('#la-rhs').value = String(st.rhs);
  for (const o of $('#la-rhs').options) o.disabled = Number(o.value) >= m();
}
function onEdit(i, j, inp) {
  st.text[i][j] = inp.value;
  const r = readEntry(inp.value);
  if (!r.ok) { inp.setAttribute('aria-invalid', 'true'); $('#la-rr-msg').textContent = `Row ${i + 1}, column ${j + 1}: ${r.error}.`; return; }
  inp.removeAttribute('aria-invalid');
  const bad = $$('#la-rr-grid [aria-invalid]');
  if (bad.length) return;
  $('#la-rr-msg').textContent = '';
  st.orig = st.text.map((row) => row.map((t) => readEntry(t).value));
  st.origin = 'custom';
  restart('The starting matrix changed, so the row reduction starts over.');
}
function resize(rows, cols) {
  const old = st.text;
  st.text = Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => (old[i] && old[i][j] != null ? old[i][j] : '0')));
  st.rhs = Math.min(st.rhs, cols - 1);
  st.orig = st.text.map((row) => row.map((t) => { const r = readEntry(t); return r.ok ? r.value : Q.ZERO; }));
  st.text = st.orig.map((row) => row.map((x) => x.toInput()));
  st.origin = 'custom';
  buildGrid(); restart();
}
$('#la-rows').addEventListener('change', (e) => resize(Number(e.target.value), m()));
$('#la-cols').addEventListener('change', (e) => resize(n(), Number(e.target.value)));
$('#la-rhs').addEventListener('change', (e) => { st.rhs = Math.min(Number(e.target.value), m() - 1); buildGrid(); st.origin = 'custom'; restart(); });
for (const b of $$('[data-rr-preset]')) b.addEventListener('click', () => {
  const p = PRESETS[b.dataset.rrPreset];
  st.orig = qs(p.M); st.text = st.orig.map((r) => r.map((x) => x.toInput())); st.rhs = p.rhs; st.origin = b.dataset.rrPreset;
  buildGrid(); restart(`Loaded: ${b.textContent}.`);
});

// ------------------------------------------------------------------ operations

function rowOptions() {
  for (const sel of $$('.la-rowsel')) {
    const keep = Number(sel.value) || 0;
    sel.innerHTML = Array.from({ length: n() }, (_, i) => `<option value="${i}">Row ${i + 1}</option>`).join('');
    sel.value = String(Math.min(keep, n() - 1));
  }
  if (n() > 1) { if ($('#la-swap-j').value === $('#la-swap-i').value) $('#la-swap-j').value = '1'; if ($('#la-add-j').value === $('#la-add-i').value) $('#la-add-i').value = '1'; }
  for (const f of $$('.la-rr-op[data-op="swap"], .la-rr-op[data-op="add"]')) for (const el of f.elements) el.disabled = n() < 2;
}
function doOp(op, by, why) {
  const before = current();
  const bad = L.validOp(F, before, op);
  if (bad) { $('#la-op-msg').textContent = bad + '.'; return false; }
  let after;
  try { after = L.applyOp(F, before, op); } catch (e) { $('#la-op-msg').textContent = e.message; return false; }
  $('#la-op-msg').textContent = '';
  st.history = st.history.slice(0, st.pos);
  st.history.push({ op, by, why: why || '', text: explain(op, before, after) });
  st.pos++;
  st.suggestion = null;
  render(op);
  live(`${by === 'you' ? '' : 'Suggested step: '}${opSpeech(op)}. ${rowSpeech(after, op.op === 'swap' ? [op.i, op.j] : [op.i])} ${formSpeech(after)}`);
  checkInv(snapshot(), by === 'you');
  return true;
}
function readQ(id) { const r = readEntry($(id).value); return r.ok ? r.value : null; }
for (const f of $$('.la-rr-op')) f.addEventListener('submit', (e) => {
  e.preventDefault();
  const kind = f.dataset.op;
  if (kind === 'swap') return doOp({ op: 'swap', i: +$('#la-swap-i').value, j: +$('#la-swap-j').value }, 'you');
  if (kind === 'scale') { const c = readQ('#la-scale-c'); if (!c) { $('#la-op-msg').textContent = 'Type the number to multiply by, such as 1/2 or -3.'; return; } return doOp({ op: 'scale', i: +$('#la-scale-i').value, c }, 'you'); }
  const c = readQ('#la-add-c'); if (!c) { $('#la-op-msg').textContent = 'Type the multiple, such as -2 or 1/3.'; return; }
  return doOp({ op: 'add', i: +$('#la-add-i').value, j: +$('#la-add-j').value, c }, 'you');
});
$('#la-undo').addEventListener('click', () => { if (st.pos) { st.pos--; st.suggestion = null; render(); live(`Undone. ${formSpeech(current())}`); } });
$('#la-redo').addEventListener('click', () => { if (st.pos < st.history.length) { st.pos++; render(); live(`Redone: ${opSpeech(st.history[st.pos - 1].op)}. ${formSpeech(current())}`); } });
$('#la-restart').addEventListener('click', () => restart('Back to the starting matrix.'));
// Row reduce the whole matrix, right-hand side included: that is the textbook RREF of [A | b]. For a consistent
// system no pivot ever lands in the right-hand side; for an inconsistent one it does (a row 0 … 0 | 1).
const colLabel = (j) => j < coef() ? `column ${j + 1}` : st.rhs === 1 ? 'the right-hand column' : `right-hand column ${j - coef() + 1}`;
const reduceAll = (M) => L.rowReduce(F, M, { mode: 'rref', colName: colLabel });
const checkAll = (M, reduced) => L.echelonCheck(F, M, { reduced, colName: colLabel });
function nextStep() { const r = reduceAll(current()); return r.steps[0] || null; }
$('#la-hint').addEventListener('click', () => {
  const s = nextStep();
  st.suggestion = s;
  $('#la-hint-text').textContent = s ? `Next: ${opText(s)}, to ${s.why}.` : 'Nothing left to do: the matrix is in reduced row echelon form.';
  $('#la-step').hidden = !s;
});
$('#la-step').addEventListener('click', () => { const s = st.suggestion || nextStep(); if (s) doOp({ op: s.op, i: s.i, j: s.j, c: s.c }, 'suggested', s.why); $('#la-hint-text').textContent = ''; $('#la-step').hidden = true; });
$('#la-finish').addEventListener('click', () => {
  const r = reduceAll(current());
  if (!r.steps.length) { $('#la-hint-text').textContent = 'Already in reduced row echelon form.'; return; }
  for (const s of r.steps) {
    const before = current(), after = L.applyOp(F, before, s);
    st.history = st.history.slice(0, st.pos); st.history.push({ op: { op: s.op, i: s.i, j: s.j, c: s.c }, by: 'auto', why: s.why, text: explain(s, before, after) }); st.pos++;
  }
  $('#la-hint-text').textContent = `${r.steps.length} automatic step${r.steps.length === 1 ? '' : 's'} added to the list; each can be undone.`;
  $('#la-step').hidden = true;
  render(); live(`Finished automatically with ${r.steps.length} steps. ${formSpeech(current())}`);
});
function restart(msg) {
  st.history = []; st.pos = 0; st.suggestion = null;
  $('#la-hint-text').textContent = msg || ''; $('#la-step').hidden = true; $('#la-op-msg').textContent = '';
  rowOptions(); render();
}

// ------------------------------------------------------------------ rendering

function colNames() {
  const out = [];
  for (let j = 0; j < coef(); j++) out.push(`x${SUB(j + 1)}`);
  for (let j = coef(); j < m(); j++) out.push(st.rhs === 1 ? 'b' : st.origin === 'inverse' ? `I col ${j - coef() + 1}` : `b${SUB(j - coef() + 1)}`);
  return out;
}
function currentHTML(M, changed) {
  const refOK = checkAll(M, false).ok, names = colNames();
  const head = `<tr><th scope="col"><span class="kv-visually-hidden">Row</span></th>${names.map((x, j) => `<th scope="col"${j === coef() && st.rhs ? ' class="la-aug"' : ''}>${x}</th>`).join('')}</tr>`;
  const body = M.map((row, i) => {
    const ld = L.lead(F, row);   // a pivot may sit in the right-hand side (an inconsistent system)
    return `<tr${changed.includes(i) ? ' class="la-changed"' : ''}><th scope="row">${rowName(i)}</th>${row.map((x, j) => {
      const cls = [j === coef() && st.rhs ? 'la-aug' : '', j === ld ? (refOK ? 'la-pivot' : 'la-lead') : ''].filter(Boolean).join(' ');
      return `<td${cls ? ` class="${cls}"` : ''}>${numHTML(x)}${j === ld ? `<span class="kv-visually-hidden"> (${refOK ? 'pivot' : 'leading entry'})</span>` : ''}</td>`;
    }).join('')}</tr>`;
  }).join('');
  return `<table class="la-rrm"><caption class="kv-visually-hidden">The current matrix, ${M.length} rows by ${M[0].length} columns${st.rhs ? `, the last ${st.rhs === 1 ? 'column is' : st.rhs + ' columns are'} the right-hand side` : ''}</caption><thead>${head}</thead><tbody>${body}</tbody></table>`;
}
const rowSpeech = (M, rows) => rows.map((i) => `Row ${i + 1} is now ${M[i].map(numSpeech).join(', ')}.`).join(' ');
function formSpeech(M) { return checkAll(M, true).ok ? 'Reduced row echelon form.' : checkAll(M, false).ok ? 'Row echelon form, not yet reduced.' : 'Not yet in row echelon form.'; }

function render(lastOp) {
  const M = current();
  const changed = lastOp ? (lastOp.op === 'swap' ? [lastOp.i, lastOp.j] : [lastOp.i]) : [];
  $('#la-rr-current').innerHTML = currentHTML(M, changed);
  const ref = checkAll(M, false), rref = checkAll(M, true);
  const badge = (id, ok, text) => { const el = $(id); el.classList.toggle('is-ok', ok); $('span', el).textContent = text; };
  badge('#la-badge-ref', ref.ok, ref.ok ? 'yes' : 'not yet');
  badge('#la-badge-rref', rref.ok, rref.ok ? 'yes' : 'not yet');
  $('#la-rr-why').textContent = !ref.ok ? `Not yet in echelon form: ${ref.problems[0].charAt(0).toLowerCase() + ref.problems[0].slice(1)}.` : !rref.ok ? `In echelon form; to reduce it further: ${rref.problems[0].charAt(0).toLowerCase() + rref.problems[0].slice(1)}.` : 'Pivots are 1, with zeros above and below them, and zero rows (if any) at the bottom.';
  // history
  const hist = $('#la-history');
  hist.innerHTML = st.history.length ? st.history.map((s, k) => `<li class="${k < st.pos ? '' : 'is-undone'}"><b>${opText(s.op)}</b>${s.by === 'you' ? '' : s.by === 'suggested' ? ' <span class="la-tag">suggested</span>' : ' <span class="la-tag">automatic</span>'}${s.why && s.by !== 'you' ? ` (to ${s.why})` : ''}. ${s.text}${k < st.pos ? '' : ' <i>(undone)</i>'}</li>`).join('') : '<li class="la-muted-li">No row operations yet.</li>';
  $('#la-undo').disabled = st.pos === 0; $('#la-redo').disabled = st.pos >= st.history.length; $('#la-restart').disabled = st.history.length === 0;
  $('#la-read').innerHTML = readHTML(M, ref.ok, rref.ok);
  $('#la-compare').innerHTML = compareHTML(M);
  const sub = st.orig.length <= 4 && coef() <= 5 ? link('/linear-algebra/fundamental-subspaces/', { matrix: st.orig.map((r) => r.slice(0, coef())) }) : null;
  $('#la-links').innerHTML = sub ? `Open in another explorer: <a href="${sub}">the four subspaces of the ${st.rhs ? 'coefficient matrix' : 'starting matrix'}</a>` : '';
}

const vec = (v) => `(${v.map((x) => numHTML(x)).join(', ')})`;
function readHTML(M, isRef, isRref) {
  const c = coef(), A0 = st.orig.map((r) => r.slice(0, c));
  const rk = L.rank(F, A0), out = [];
  out.push(`<p><b>Rank</b> of the ${st.rhs ? 'coefficient part' : 'matrix'}: ${rk}${isRef ? ` (the number of pivots: ${M.filter((r) => L.lead(F, r, c) >= 0).length})` : ', the number of pivots it will have in echelon form'}. Row operations never change the rank.</p>`);
  const pivots = isRef ? M.map((r) => L.lead(F, r, c)).filter((j) => j >= 0) : null;
  if (pivots) {
    const free = []; for (let j = 0; j < c; j++) if (!pivots.includes(j)) free.push(j);
    out.push(`<p><b>Pivot columns:</b> ${pivots.map((j) => j + 1).join(', ') || 'none'}. <b>Free variables:</b> ${free.length ? free.map((j) => `x${SUB(j + 1)}`).join(', ') : 'none'}.</p>`);
  }
  if (st.rhs === 1) {
    const bad = M.findIndex((r) => L.lead(F, r, c) < 0 && !r[c].isZero());   // 0 = nonzero: visible in any form
    if (bad >= 0) out.push(`<p><b>No solution.</b> Row ${bad + 1} says 0 = ${numHTML(M[bad][c])}, which is impossible, so the equations contradict each other. The rank of the coefficient part (${rk}) is smaller than the rank with the right-hand side (${rk + 1}).${isRef ? ' In echelon form this is a pivot in the right-hand column, which is exactly when a system has no solution.' : ''}</p>`);
    else if (!isRef) out.push('<p><b>Solutions:</b> the same as for the starting system (row operations do not change them), but they are hard to read until the matrix is in echelon form.</p>');
    else {
      const free = c - pivots.length;
      if (!isRref) out.push(`<p><b>${free ? 'Infinitely many solutions' : 'Exactly one solution'}</b>: no row says 0 = a nonzero number${free ? `, and ${free === 1 ? 'one variable is' : free + ' variables are'} free` : ', and every variable has a pivot'}. Reduce further to read ${free ? 'them' : 'it'} off.</p>`);
      else {
        const s = L.solve(F, A0, st.orig.map((r) => r[c]));
        if (s.status === 'unique') out.push(`<p><b>Exactly one solution:</b> ${s.particular.map((x, j) => `x${SUB(j + 1)} = ${numHTML(x)}`).join(', ')}.${c === 2 ? ' Two lines that cross at one point.' : c === 3 ? ' Three planes that meet in one point.' : ''}</p>`);
        else {
          const params = s.free.map((_, k) => ['s', 't', 'u', 'v', 'w', 'r'][k]);
          const terms = (j) => {
            const parts = [];
            if (!s.particular[j].isZero() || !s.nullBasis.some((v) => !v[j].isZero())) parts.push(numHTML(s.particular[j]));
            s.nullBasis.forEach((v, k) => { if (!v[j].isZero()) parts.push(`${parts.length ? (v[j].sign() < 0 ? ' − ' : ' + ') : (v[j].sign() < 0 ? '−' : '')}${v[j].abs().isOne() ? '' : numHTML(v[j].abs())}<var>${params[k]}</var>`); });
            return parts.join('');
          };
          const dim = s.free.length;
          out.push(`<p><b>Infinitely many solutions</b>, one for each choice of the free ${dim === 1 ? 'variable' : 'variables'}: ${s.free.map((j, k) => `x${SUB(j + 1)} = <var>${params[k]}</var>`).join(', ')}.</p><p class="la-display">${Array.from({ length: c }, (_, j) => `x${SUB(j + 1)} = ${terms(j)}`).join(',&ensp;')}</p><p>In vector form: x = ${vec(s.particular)}${s.nullBasis.map((v, k) => ` + <var>${params[k]}</var>·${vec(v)}`).join('')}. The solutions form ${dim === 1 ? 'a line' : dim === 2 ? 'a plane' : `a ${dim}-dimensional flat`} in ℝ${SUB(c).replace(/./g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'['₀₁₂₃₄₅₆₇₈₉'.indexOf(d)])}: one particular solution plus any combination of ${dim === 1 ? 'a direction' : 'directions'} from the null space.</p>`);
        }
      }
    }
  } else if (st.rhs === 0) {
    if (isRref) {
      const ns = L.nullspace(F, A0), cs = L.colspace(F, A0), rs = L.rowspace(F, A0);
      out.push(`<p><b>Null space</b> (all x with A·x = 0): ${ns.basis.length ? `all combinations of ${ns.basis.map(vec).join(' and ')}, dimension ${ns.basis.length}` : 'only the zero vector'}.</p>`);
      out.push(`<p><b>Column space:</b> ${cs.basis.length ? `spanned by the pivot columns of the <i>starting</i> matrix, ${cs.basis.map(vec).join(', ')}` : 'only the zero vector'}; dimension ${cs.basis.length}.</p>`);
      out.push(`<p><b>Row space:</b> ${rs.basis.length ? `spanned by the nonzero rows of the reduced form, ${rs.basis.map(vec).join(', ')}` : 'only the zero vector'}; dimension ${rs.basis.length}.</p>`);
      out.push(`<p>Rank + nullity = ${rk} + ${ns.basis.length} = ${c}, the number of columns.</p>`);
    } else out.push('<p>Reach reduced row echelon form to read off the null space, column space and row space.</p>');
  } else {
    const left = M.map((r) => r.slice(0, c)), isI = n() === c && L.meq(F, left, L.identity(F, c));
    if (isI) out.push(`<p><b>The left block is the identity</b>, so the right block is the inverse of the starting left block: A⁻¹ = ${matrixHTML(M.map((r) => r.slice(c)), { label: 'A inverse', cls: 'la-matrix-inline' })}. The same row operations that turn A into I turn I into A⁻¹.</p>`);
    else if (isRef && n() === c && left.some((r) => r.every((x) => x.isZero()))) out.push('<p><b>A has a row of zeros in echelon form</b>, so it has fewer than n pivots and no inverse.</p>');
    else out.push(`<p>Reduce the left block to the identity; the right ${st.rhs === 1 ? 'column' : 'block'} then shows the answer.</p>`);
  }
  return out.join('');
}

function compareHTML(M) {
  const c = coef(), A0 = st.orig.map((r) => r.slice(0, c)), C = M.map((r) => r.slice(0, c));
  if (!st.pos) return '<p>Make a row operation to compare the current matrix with the starting one.</p>';
  let E = L.identity(F, n()); for (const s of applied()) E = L.mmul(F, L.elementary(F, n(), s.op), E);
  const out = [`<p>After ${st.pos} operation${st.pos === 1 ? '' : 's'}, the current matrix is E·A, where A is the starting matrix and E = ${matrixHTML(E, { label: 'E', cls: 'la-matrix-inline' })} is the product of the elementary matrices (det E = ${numHTML(L.det(F, E))}, not 0, so E is invertible).</p>`];
  const ns = L.nullspace(F, A0).basis;
  const same = ns.every((v) => L.isZeroVector(F, L.mvec(F, C, v)));
  out.push(`<p><b>Kept:</b> the solutions, the null space and the row space. ${ns.length ? `Checked here: ${ns.length === 1 ? 'the null-space vector' : 'each null-space vector'} of the starting matrix still gives 0 with the current one${same ? '' : ' (this check failed, which should be impossible)'}.` : 'The null space is only 0 for both.'}</p>`);
  const cs = L.colspace(F, A0).basis;
  const outside = [];
  for (let j = 0; j < c; j++) { const colj = L.col(C, j); if (!L.isZeroVector(F, colj) && (!cs.length || L.solve(F, L.fromColumns(cs), colj).status === 'none')) outside.push(j); }
  const e1 = Array.from({ length: c }, (_, j) => (j === 0 ? Q.ONE : Q.ZERO));
  const a = L.mvec(F, A0, e1), b = L.mvec(F, C, e1), differ = !a.every((x, i) => x.eq(b[i]));
  out.push(`<p><b>Can change:</b> the transformation x ↦ A·x and the column space. ${differ ? `Here the transformation did change: the starting matrix sends x = ${vec(e1)} to ${vec(a)}; the current one sends it to ${vec(b)}.` : `Here both still send x = ${vec(e1)} to ${vec(a)}; other vectors may be sent elsewhere, since E·A·x is E applied to A·x.`} ${outside.length ? `The column space changed too: column ${outside[0] + 1} of the current matrix, ${vec(L.col(C, outside[0]))}, is not a combination of the starting columns.` : 'Here the column space is the same as at the start (for example, it always is when the rows are independent, since both are then the whole space). It can change for other matrices, so a column space basis is always read from the starting matrix.'}</p>`);
  return out.join('');
}

// ------------------------------------------------------------------ investigations

function snapshot() {
  const M = current(), c = coef();
  const startRef = checkAll(st.orig, false).ok, startRref = checkAll(st.orig, true).ok;
  return { M, c, rows: n(), cols: m(), rhs: st.rhs, origin: st.origin, byHand: allByHand(), ops: st.pos, startRef, startRref,
    ref: checkAll(M, false).ok, rref: checkAll(M, true).ok, inconsistent: st.rhs === 1 && M.some((r) => L.lead(F, r, c) < 0 && !r[c].isZero()) };
}
const INV = [
  { id: 'ref-by-hand', title: 'Echelon form by hand', when: (s) => s.byHand && s.ops > 0 && s.rows >= 2 && !s.startRef && s.ref },
  { id: 'rref-by-hand', title: 'All the way', when: (s) => s.byHand && s.ops > 0 && s.rows >= 3 && s.cols >= 4 && !s.startRref && s.rref },
  { id: 'spot-inconsistent', title: 'A contradiction', when: (s) => s.byHand && s.origin === 'none' && s.inconsistent },
  { id: 'free-variable', title: 'Free to choose', when: (s) => s.byHand && s.rhs === 1 && s.rref && !s.startRref && !s.inconsistent && s.M.filter((r) => L.lead(F, r, s.c) >= 0).length < s.c },
  { id: 'inverse-by-hand', title: 'An inverse by hand', when: (s) => s.byHand && s.rhs === s.c && s.rows === s.c && s.ops > 0 && L.meq(F, s.M.map((r) => r.slice(0, s.c)), L.identity(F, s.c)) },
];

// ------------------------------------------------------------------ start

// A matrix passed in the address, as other explorers' links do: #matrix=1,2;3,4&rhs=0. Read with share.js: plain
// numbers only (no expressions), within the size limits; anything else is ignored.
function fromHash() {
  const hm = readHash(); if (!hm.has('matrix')) return false;
  const r = decodeMatrix(hm.get('matrix'), { maxRows: MAX_ROWS, maxCols: MAX_COLS }); if (!r.ok) return false;
  const rhs = /^[0-3]$/.test(hm.get('rhs') || '') ? Number(hm.get('rhs')) : 0;
  st.orig = r.M; st.text = st.orig.map((row) => row.map((x) => x.toInput()));
  st.rhs = Math.min(rhs, r.M[0].length - 1); st.origin = 'link';
  return true;
}
fromHash();
addEventListener('hashchange', () => { if (fromHash()) { buildGrid(); restart('Loaded the matrix from the link.'); } });
buildGrid(); rowOptions(); render();
document.documentElement.classList.add('la-ready');   // releases the space la.css held for the first render
labProgress('row-reduction').then((p) => { p.visit(); checkInv = investigations(document, INV, p, live); });
window.__la = { st, current, doOp, nextStep };
collapseOnPhones();
