// Gram–Schmidt and QR (Linearia, Milestone 2D). The columns of A become orthogonal vectors w_j by subtracting
// projections, then unit vectors q_j = w_j/|w_j|, one step at a time (by hand or played), with the algebra beside the
// picture. Exact entries keep every step exact: w_j and |w_j|² are fractions and q_j is written with one square root.
// Dependent and zero columns are skipped without dividing by zero, and a rank-deficient A is never presented as having
// the unique full-column-rank QR. A second section compares classical and modified Gram–Schmidt and Householder QR
// in floating point on nearly dependent columns.

import { Q } from './rational.js';
import * as L from './linalg.js';
import { createPlane, gridMarkup, tickMarkup, arrowMarkup, labelMarkup, addHandle, fmtSvg } from './plane.js';
import { createSpace } from './space3.js';
import { $, $$, h, readEntry, numText, numHTML, numSpeech, isExact, matrixHTML, announcer, labProgress, investigations, collapseOnPhones, expandable } from './ui.js';
import { readHash, decodeMatrix, link } from './share.js';
import { svd } from './numeric.js';
import * as O from './ortho.js';

const q = (n, d = 1) => Q.of(n, d);
const num = (x) => (isExact(x) ? x.toNumber() : x);
const EPS = 2 ** -52;
const SUB = ['₁', '₂', '₃', '₄'];
const PRESETS = {
  three: ['1,1,0', '1,0,1', '0,1,1'],          // columns, written as rows here
  plane: ['3,1', '2,2'],
  wide: ['1,0', '1,1', '0,2'],
  dependent: ['1,2,0', '2,1,1', '3,3,1'],
  tall: ['1,1,1,1', '1,2,3,4'],
  zero: ['1,1,0', '0,0,0', '0,1,1'],
  approx: ['1,sqrt(2),0', '1,0,sqrt(3)', '0,1,1'],
};
const DEFAULT = 'three';
const st = { cols: PRESETS[DEFAULT].map((c) => c.split(',')), step: 0, playing: null, origin: 'preset', stab: { mode: 'lauchli', eps: 1e-6, touched: false } };
const m = () => st.cols[0].length, n = () => st.cols.length;
let G = null, checkInv = () => {};
const live = announcer($('#la-live'));
const svg2 = $('#la-plane'), svg3 = $('#la-space');
const P = createPlane(svg2, { range: 4, layers: ['grid0', 'lines', 'vectors', 'labels'] });
const V3 = createSpace(svg3, { R: 3.2, onChange: () => G && draw() });
const NICE = [2, 3, 4, 5, 8, 12, 20];
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ------------------------------------------------------------------ the entry grid (one column per vector)

function buildGrid() {
  const g = $('#la-grid'); g.innerHTML = '';
  g.style.gridTemplateColumns = `repeat(${n()}, minmax(0, 1fr))`;
  for (let i = 0; i < m(); i++) for (let j = 0; j < n(); j++) {
    const id = `la-e-${i}-${j}`;
    const inp = h('input', { class: 'la-entry', id, autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'la-grid-help la-msg' });
    inp.value = st.cols[j][i];
    inp.addEventListener('input', () => { st.cols[j][i] = inp.value; st.origin = 'learner'; update(true); });
    g.append(h('label', { class: 'kv-visually-hidden', for: id, text: `a${SUB[j]}, entry ${i + 1}` }), inp);
  }
  $('#la-rows').value = String(m()); $('#la-cols').value = String(n());
}
function resize(rows, cols) {
  st.cols = Array.from({ length: cols }, (_, j) => Array.from({ length: rows }, (_, i) => (st.cols[j] && st.cols[j][i] !== undefined ? st.cols[j][i] : i === j ? '1' : '0')));
  st.origin = 'learner'; st.step = 0; buildGrid(); update(true);
}
function loadPreset(name) {
  stop(); st.cols = PRESETS[name].map((c) => c.split(',')); st.origin = 'preset'; st.step = 0; buildGrid(); update(false);
}

// ------------------------------------------------------------------ the computation

// Floating-point classical Gram–Schmidt with the same step structure as the exact one (for approximate entries).
function gsFloat(cols) {
  const big = Math.max(0, ...cols.map((c) => Math.hypot(...c))), tol = Math.max(cols.length, cols[0].length) * EPS * big * 4;
  const W = [], steps = [];
  cols.forEach((a, j) => {
    const terms = W.map(({ w, k, index }) => { const c = a.reduce((s, x, i) => s + x * w[i], 0) / k; return { i: index, c, proj: w.map((x) => c * x) }; });
    let w = a.slice(); for (const t of terms) w = w.map((x, i) => x - t.proj[i]);
    const k = w.reduce((s, x) => s + x * x, 0), zero = Math.sqrt(k) <= tol;
    steps.push({ j, a, terms, w, k, zero });
    if (!zero) W.push({ w, k, index: j });
  });
  const norms = W.map(({ k }) => Math.sqrt(k));
  const Qcols = W.map(({ w }, i) => w.map((x) => x / norms[i]));
  const R = W.map(({ w, k, index }, i) => cols.map((a, j) => (j < index ? 0 : j === index ? norms[i] : a.reduce((s, x, t) => s + x * w[t], 0) / norms[i])));
  return { steps, W, rank: W.length, Qcols, R, norms, tol };
}
function analyse() {
  const read = st.cols.map((c) => c.map((t) => readEntry(t, { allowApprox: true })));
  const bad = read.flat().find((r) => !r.ok);
  if (bad) return { error: bad.error };
  const cols = read.map((c) => c.map((r) => r.value));
  const exact = cols.flat().every(isExact);
  let g;
  if (exact) {
    g = O.qrExact(cols);
    // A = W·R̃ exactly (checked in rationals, not assumed)
    const Wm = Array.from({ length: m() }, (_, i) => g.W.map(({ w }) => w[i]));
    const A = Array.from({ length: m() }, (_, i) => cols.map((c) => c[i]));
    g.reproduces = g.rank === 0 ? A.flat().every((x) => x.isZero()) : L.mmul(L.EXACT, Wm, g.Rtilde).every((row, i) => row.every((x, j) => x.eq(A[i][j])));
    g.orthogonal = g.W.every((a, s) => g.W.every((b, t) => s === t || O.dotQ(a.w, b.w).isZero()));
  } else {
    g = gsFloat(cols.map((c) => c.map(num)));
  }
  g.exact = exact; g.cols = cols; g.m = m(); g.n = n();
  g.seq = sequence(g);
  return g;
}
// The steps, in order: take a_j; subtract each projection; what is left; normalize.
function sequence(g) {
  const seq = [];
  g.steps.forEach((s) => {
    seq.push({ type: 'take', s });
    s.terms.forEach((t, ti) => seq.push({ type: 'sub', s, t, ti }));
    seq.push({ type: 'left', s });
    if (!s.zero) seq.push({ type: 'norm', s, idx: g.W.findIndex((w) => w.index === s.j) });
  });
  return seq;
}

// ------------------------------------------------------------------ text

const nv = (x) => (isExact(x) ? numHTML(x) : numText(x));
const vecH = (v) => `(${v.map(nv).join(', ')})`;
const vecS = (v) => `(${v.map(numSpeech).join(', ')})`;
const approx = () => '';
const radVecH = (v) => `(${v.map(O.radHTML).join(', ')})`;
const sq = (g, k) => (g.exact ? numHTML(k) : numText(k));
const runningAfter = (s, ti) => s.terms.slice(0, ti + 1).reduce((u, t) => u.map((x, i) => (isExact(x) ? x.sub(t.proj[i]) : x - t.proj[i])), s.a.slice());
function stepHTML(g, e) {
  const j = e.s.j, a = `a${SUB[j]}`, w = `w${SUB[j]}`;
  if (e.type === 'take') return e.s.a.every((x) => num(x) === 0) ? `Take ${a} = ${vecH(e.s.a)}${approx(g)}: the zero vector.` : `Take ${a} = ${vecH(e.s.a)}${approx(g)}.${e.s.terms.length ? ` Remove its part along each earlier w.` : ` It is the first vector, so nothing is removed: ${w} = ${a}.`}`;
  if (e.type === 'sub') {
    const wi = `w${SUB[e.t.i]}`, u = runningAfter(e.s, e.ti);
    return `Project ${a} onto ${wi}: c = (${a}·${wi})/(${wi}·${wi}) = ${g.exact ? numHTML(e.t.c) : `${numText(e.t.c)}`}, so c·${wi} = ${vecH(e.t.proj)}. Subtract it: ${vecH(u)}${approx(g)}.`;
  }
  if (e.type === 'left') {
    if (e.s.zero) return e.s.a.every((x) => num(x) === 0) ? `${a} is 0: there is no direction to keep, so it is skipped (no division by zero).` : `Nothing is left: ${w} = 0${g.exact ? '' : ' (up to rounding)'}, so ${a} is a combination of the earlier columns. It adds no new direction and is skipped.`;
    const earlier = e.s.terms.map((t) => `w${SUB[t.i]}`);
    return `${w} = ${vecH(e.s.w)}${approx(g)}${earlier.length ? `, perpendicular to ${earlier.join(' and ')}${g.exact ? ' (the dot products are exactly 0)' : ''}` : ''}. |${w}|² = ${sq(g, e.s.k)}.`;
  }
  const qv = g.exact ? radVecH(g.Qcols[e.idx]) : vecH(g.Qcols[e.idx]);
  const len = g.exact ? O.radHTML(g.roots[e.idx]) : `${numText(g.norms[e.idx])}`;
  return `Normalize: q${SUB[e.idx]} = ${w}/|${w}| with |${w}| = ${len}, so q${SUB[e.idx]} = ${qv}.`;
}
const stepText = (g, e) => { const d = document.createElement('div'); d.innerHTML = stepHTML(g, e); d.querySelectorAll('[aria-hidden="true"]').forEach((x) => x.remove()); return d.textContent; };
function radMatrixHTML(M, label) {
  const rows = M.map((r) => `<tr>${r.map((t) => `<td>${O.radHTML(t)}</td>`).join('')}</tr>`).join('');
  return `<table class="la-matrix la-matrix-inline" aria-label="${label}, ${M.length} by ${M[0].length}"><tbody>${rows}</tbody></table>`;
}

// ------------------------------------------------------------------ readouts

function readouts(g) {
  const r = g.rank, mm = g.m, nn = g.n;
  if (r === 0) {
    $('#la-qr').innerHTML = '<p>Every column is 0: there is no direction to normalize, so Q has no columns. A = QR only in the empty sense; there is nothing to factor.</p>';
    $('#la-wr').innerHTML = ''; return;
  }
  const Qrows = Array.from({ length: mm }, (_, i) => g.Qcols.map((c) => c[i]));
  const Qh = g.exact ? radMatrixHTML(Qrows, 'Q') : matrixHTML(Qrows, { label: 'Q, approximately', cls: 'la-matrix-inline' });
  const Rh = g.exact ? radMatrixHTML(g.R, 'R') : matrixHTML(g.R, { label: 'R, approximately', cls: 'la-matrix-inline' });
  const full = r === nn;
  let note;
  if (full) note = `A has independent columns (rank ${r} = n), so this is the thin QR factorization: Q is ${mm} × ${r} with orthonormal columns (QᵀQ = I), and R is ${r} × ${r}, upper triangular, with the positive lengths |w<sub>j</sub>| on its diagonal. With that sign rule it is unique; flipping the sign of a column of Q and the matching row of R gives another factorization.`;
  else note = `A has rank ${r} &lt; n = ${nn}${g.exact ? '' : ' (numerically)'}: ${nn - r === 1 ? 'one column adds' : `${nn - r} columns add`} no new direction. Q is ${mm} × ${r}, a basis of the column space, and R is ${r} × ${nn}, a staircase rather than a square triangle. A = QR still holds, but this is not a full-column-rank QR factorization: none exists, and other choices of Q and R would also work.`;
  const check = g.exact ? `Checked exactly: QᵀQ = I ${g.orthogonal ? '(the w<sub>j</sub> are exactly orthogonal)' : '(failed)'} and A = QR ${g.reproduces ? '(A = W·R̃ in fractions)' : '(failed)'}.${g.complete ? '' : ' Some square roots are only partly simplified (no square of a prime below one million is left under them).'}`
    : `Approximate: ${(() => { const e = O.qrErrors(g.cols.map((c) => c.map(num)), { Q: g.Qcols, R: g.R }); return `largest entry of QᵀQ − I ${numText(e.orth)}, ‖A − QR‖/‖A‖ ${numText(e.recon)}`; })()}.`;
  $('#la-qr').innerHTML = `<div class="la-qr-eq">A = ${matrixHTML(Array.from({ length: mm }, (_, i) => g.cols.map((c) => c[i])), { label: 'A', cls: 'la-matrix-inline' })} = ${Qh} ${Rh}</div><p>${note}</p><p class="la-help">${check}</p>`;
  if (g.exact) {
    const Wm = Array.from({ length: mm }, (_, i) => g.W.map(({ w }) => w[i]));
    $('#la-wr').innerHTML = `<div class="la-qr-eq">A = W·R̃ = ${matrixHTML(Wm, { label: 'W', cls: 'la-matrix-inline' })} ${matrixHTML(g.Rtilde, { label: 'R tilde', cls: 'la-matrix-inline' })}</div><p>W holds the orthogonal vectors before normalizing (lengths ${g.roots.map(O.radHTML).join(', ')}); R̃ holds the coefficients c from the steps. Every entry is a fraction. Then Q = W·D⁻¹ and R = D·R̃, where D is the diagonal matrix of the lengths.</p>`;
  } else $('#la-wr').innerHTML = '<p>With approximate entries the fractions are not available; Q and R above are computed in floating point.</p>';
  // links
  const lk = [];
  if (g.exact) {
    const A = Array.from({ length: mm }, (_, i) => g.cols.map((c) => c[i]));
    const b = Array.from({ length: mm }, (_, i) => q(i + 1));
    for (const [path, text, p] of [['/linear-algebra/least-squares/', 'Least squares with this A', { matrix: A, b }], ['/linear-algebra/fundamental-subspaces/', 'The four subspaces of A', { matrix: A }]]) { const href = link(path, p); if (href) lk.push(`<a href="${href}">${text}</a>`); }
  }
  $('#la-links').innerHTML = lk.length ? `Open in another explorer: ${lk.join(' · ')}` : '';
}

// ------------------------------------------------------------------ drawing

function snapshot(g) {
  // what is visible after st.step steps: finished w's and q's, and the column in progress
  const done = g.seq.slice(0, st.step), cur = done[done.length - 1];
  const ws = new Set(), qs = new Set();
  for (const e of done) { if (e.type === 'left' && !e.s.zero) ws.add(e.s.j); if (e.type === 'norm') qs.add(e.idx); }
  return { cur, ws, qs };
}
function draw() {
  const g = G; if (!g) return;
  const { cur, ws, qs } = snapshot(g);
  const items = [];   // {from, to, cls, label, labelCls}
  g.cols.forEach((a, j) => { const v = a.map(num); if (v.some((x) => x !== 0)) items.push({ to: v, cls: `la-arrow la-a la-thin${cur && cur.s.j === j ? ' la-a-now' : ''}`, label: `a${SUB[j]}`, labelCls: 'la-label la-label-a' }); });
  g.W.forEach(({ w, index }, i) => { if (ws.has(index)) items.push(qs.has(i) ? { to: w.map(num), cls: 'la-arrow la-wv la-thin' } : { to: w.map(num), cls: 'la-arrow la-wv', label: `w${SUB[index]}`, labelCls: 'la-label la-label-wv' }); });
  g.W.forEach((_, i) => { if (qs.has(i)) items.push({ to: g.Qcols[i].map((t) => (g.exact ? O.radNum(t) : t)), cls: 'la-arrow la-q', label: `q${SUB[i]}`, labelCls: 'la-label la-label-q', head: 12 }); });
  if (cur && cur.type === 'sub') {
    const before = cur.ti ? runningAfter(cur.s, cur.ti - 1) : cur.s.a, after = runningAfter(cur.s, cur.ti);
    items.push({ to: cur.t.proj.map(num), cls: 'la-arrow la-pr', label: `c·w${SUB[cur.t.i]}`, labelCls: 'la-label la-label-pr', labelAt: 'mid' });
    items.push({ from: before.map(num), to: after.map(num), cls: 'la-arrow la-pr la-thin', segment: true });
    if (after.some((x) => num(x) !== 0)) items.push({ to: after.map(num), cls: 'la-arrow la-wv la-wv-now', label: 'what is left', labelCls: 'la-label la-label-wv' });
  }
  const desc = describe(g, cur);
  if (g.m === 2) draw2(items, desc); else if (g.m === 3) draw3(items, desc); else $('#la-space-desc').textContent = desc;
}
function draw2(items, desc) {
  const big = Math.max(1, ...items.flatMap((it) => [...it.to, ...(it.from || [])].map(Math.abs)));
  P.R = NICE.find((r) => r >= big * 1.15) || NICE[NICE.length - 1];
  P.set('grid0', gridMarkup(P, { cls: 'la-grid', step: P.R > 8 ? 2 : 1 }) + tickMarkup(P, P.R > 8 ? 4 : P.R > 5 ? 2 : 1));
  const vec = [], lab = [];
  for (const it of items) {
    vec.push(arrowMarkup(P, it.from || [0, 0], it.to, it.cls, it.head ? { head: it.head } : undefined));
    if (it.label) { const mid = it.labelAt === 'mid', at = mid ? it.to.map((x, i) => ((it.from ? it.from[i] : 0) + x) / 2) : it.to; lab.push(labelMarkup(P, at, it.label, it.labelCls, mid ? [-it.to[1], it.to[0]] : it.to)); }
  }
  P.set('lines', ''); P.set('vectors', vec.join('')); P.set('labels', lab.join(''));
  handles.forEach((hd) => hd.place());
  $('#la-plane-desc').textContent = desc;
}
function draw3(items, desc) {
  const big = Math.max(1e-9, ...items.map((it) => Math.hypot(...it.to)));
  const sc = 2.6 / big, s3 = (v) => v.map((x) => x * sc);
  V3.render(items.map((it) => ({ kind: 'arrow', from: it.from ? s3(it.from) : undefined, to: s3(it.to), cls: it.cls, label: it.label, labelCls: it.labelCls, labelAt: it.labelAt })), { title: 'Gram–Schmidt in space', desc });
  $('#la-space-desc').textContent = desc;
}
function describe(g, cur) {
  const k = st.step, N = g.seq.length;
  return k === 0 ? `The ${g.n} columns of A, before any step. ${N} steps in all.` : `Step ${k} of ${N}. ${stepText(g, cur)}`;
}

// handles (plane only): drag the tips of the columns, on a grid of halves
const toText = (x) => q(Math.round(x * 2), 2).toInput();
const handles = [0, 1, 2, 3].map((j) => addHandle(P, svg2, {
  cls: 'la-h-a', get: () => { if (!G || G.m !== 2 || j >= G.n || !G.exact) return null; return G.cols[j].map(num); },
  label: (p) => `Tip of a${SUB[j]}, now at (${p.map((x) => numText(x)).join(', ')}). Drag it, or use the arrow keys (steps of one half).`,
  snap: (p) => p.map((x) => Math.round(x * 2) / 2), keyStep: () => 0.5,
  set: (p, how) => { if (how === 'end') return; st.cols[j] = p.map(toText); st.origin = 'learner'; for (let i = 0; i < 2; i++) { const el = $(`#la-e-${i}-${j}`); if (el) el.value = st.cols[j][i]; } update(true, { announce: how !== 'drag' }); },
}));

// ------------------------------------------------------------------ steps

function showSteps() {
  const g = G, N = g.seq.length;
  st.step = Math.max(0, Math.min(st.step, N));
  $('#la-steps').innerHTML = g.seq.slice(0, st.step).map((e, i) => `<li${i === st.step - 1 ? ' aria-current="step" class="la-step-cur"' : ''}>${stepHTML(g, e)}</li>`).join('') || '<li class="la-step-none">No steps yet: press Next step.</li>';
  const ol = $('#la-steps'); ol.scrollTop = ol.scrollHeight;
  $('#la-stepno').textContent = `Step ${st.step} of ${N}`;
  $('#la-prev').disabled = st.step === 0; $('#la-next').disabled = st.step === N; $('#la-end').disabled = st.step === N;
  $('#la-play').textContent = st.playing ? 'Pause' : 'Play all steps';
  $('#la-play').setAttribute('aria-pressed', String(!!st.playing));
  draw();
}
function go(k, say = true) {
  st.step = k; showSteps();
  if (say) live(describe(G, G.seq[st.step - 1]), true);
  checkInv(invState(), st.origin === 'learner');
}
function stop() { if (st.playing) { clearInterval(st.playing); st.playing = null; } if (G) showSteps(); }
function play() {
  if (st.playing) return stop();
  if (st.step >= G.seq.length) st.step = 0;
  st.playing = setInterval(() => { if (st.step >= G.seq.length) return stop(); go(st.step + 1); }, reduced() ? 2600 : 1500);
  go(st.step + 1);
}

// ------------------------------------------------------------------ the stability comparison

function lauchli(eps) { return [[1, eps, 0, 0], [1, 0, eps, 0], [1, 0, 0, eps]]; }
function stability() {
  const s = st.stab;
  let cols = s.mode === 'lauchli' ? lauchli(s.eps) : G && G.cols ? G.cols.map((c) => c.map(num)) : null;
  if (!cols) return;
  if (s.mode === 'mine' && cols.length > cols[0].length) { $('#la-stab').innerHTML = '<p>Your matrix has more columns than entries per column, so its columns cannot all be independent. Use at most as many vectors as entries per vector for this comparison.</p>'; return; }
  const A = cols[0].map((_, i) => cols.map((c) => c[i])), d = svd(A);
  const rows = [['Classical Gram–Schmidt', O.cgs(cols)], ['Modified Gram–Schmidt', O.mgs(cols)], ['Householder QR', O.householder(cols)]].map(([name, f]) => {
    const e = O.qrErrors(cols, f);
    return { name, e, rank: f.Q.length, dep: f.dependent || [] };
  });
  s.last = { cgs: rows[0].e.orth, mgs: rows[1].e.orth, hh: rows[2].e.orth, rank: d.rank, cond: d.cond };
  const fmt = (x) => (x === 0 ? '0' : x.toExponential(1).replace('e', ' × 10^').replace(/\^([-+]?)(\d+)/, (_, sg, k) => `<sup>${sg === '-' ? '−' : ''}${k}</sup>`).replace('+', ''));
  const tbl = `<div class="la-rr-scroll" tabindex="0" role="group" aria-label="Comparison table, scrolls sideways if needed"><table class="kv-table la-stab-table"><caption>${s.mode === 'lauchli' ? `Läuchli columns with ε = ${fmt(s.eps)}` : 'Your columns, in floating point'}: estimated rank ${d.rank} (from the SVD, tolerance ≈ ${fmt(d.tol)}), condition number κ₂ ≈ ${isFinite(d.cond) ? fmt(d.cond) : '∞ (rank deficient)'}</caption>
    <thead><tr><th scope="col">Method</th><th scope="col">Loss of orthogonality: largest entry of QᵀQ − I</th><th scope="col">Reconstruction: ‖A − QR‖/‖A‖</th><th scope="col">Columns of Q</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><th scope="row">${r.name}</th><td>${fmt(r.e.orth)}</td><td>${r.e.recon === 0 ? '0 (the computed product equals A to the last bit)' : fmt(r.e.recon)}</td><td>${r.rank}${r.dep.length ? ` (skipped column${r.dep.length > 1 ? 's' : ''} ${r.dep.map((x) => x + 1).join(', ')} as dependent)` : ''}</td></tr>`).join('')}</tbody></table></div>`;
  const u = EPS / 2, k = d.cond;
  const warn = [];
  if (!isFinite(k) || d.rank < cols.length) warn.push(`The columns are numerically dependent (rank ${d.rank} &lt; ${cols.length}): no method can produce a unique full-column-rank QR. Householder still returns a square Q; the Gram–Schmidt versions skip the columns that leave (almost) nothing behind.`);
  else {
    warn.push(`Rough expectations for κ₂ ≈ ${fmt(k)} and rounding unit u ≈ 1.1 × 10<sup>−16</sup>: modified Gram–Schmidt loses at most about κ·u ≈ ${fmt(Math.min(1, k * u))} of orthogonality (often less); classical Gram–Schmidt can lose up to about κ²·u ≈ ${fmt(Math.min(1, k * k * u))} (capped at 1 once orthogonality is gone); Householder stays near u. These are rough sizes from the standard error analysis, not exact predictions.`);
    if (rows[0].e.orth > 0.01) warn.push('Here classical Gram–Schmidt has lost orthogonality: its Q is not close to orthonormal, even though QR still reproduces A.');
  }
  $('#la-stab').innerHTML = tbl + warn.map((w) => `<p class="la-help">${w}</p>`).join('');
  checkInv(invState(), s.touched);
}

// ------------------------------------------------------------------ update

function update(byLearner = false, { announce = true } = {}) {
  const g = analyse();
  if (g.error) { $('#la-msg').textContent = g.error; return; }
  $('#la-msg').textContent = '';
  if (st.playing && byLearner) { clearInterval(st.playing); st.playing = null; }
  G = g;
  svg2.toggleAttribute('hidden', g.m !== 2); svg3.toggleAttribute('hidden', g.m !== 3);
  $('#la-nodraw').hidden = g.m !== 4; $('#la-cams').hidden = g.m !== 3; $('#la-space-keys').hidden = g.m !== 3;
  readouts(g); showSteps();
  if (st.stab.mode === 'mine') stability();
  if (byLearner && announce) live(`Rank ${g.rank}. ${g.seq.length} steps.`);
  checkInv(invState(), byLearner && st.origin === 'learner');
}
function invState() {
  const g = G;
  return { g, origin: st.origin, stab: st.stab };
}
const INV = [
  { id: 'already', title: 'Nothing to subtract', when: (s) => s.g && s.g.exact && s.g.n >= 2 && s.g.rank === s.g.n && s.g.steps.every((x) => x.terms.every((t) => t.c.isZero())) },
  { id: 'dependent', title: 'No new direction', when: (s) => s.g && s.g.steps.some((x) => x.zero && x.a.some((v) => num(v) !== 0)) },
  { id: 'rational', title: 'No square roots', when: (s) => s.g && s.g.exact && s.g.rank >= 1 && s.g.roots.every((t) => t.f === 1n) && s.g.W.some(({ k }) => !k.eq(Q.ONE)) },
  { id: 'unstable', title: 'Rounding wins', when: (s) => s.stab.touched && s.stab.last && s.stab.last.cgs > 0.01 },
];

// ------------------------------------------------------------------ start

$('#la-rows').addEventListener('change', (e) => resize(+e.target.value, n()));
$('#la-cols').addEventListener('change', (e) => resize(m(), +e.target.value));
$$('[data-preset]').forEach((b) => b.addEventListener('click', () => loadPreset(b.dataset.preset)));
$('#la-reset').addEventListener('click', () => { loadPreset(DEFAULT); V3.setCamera('default'); live('Back to the starting example.', true); });
$('#la-next').addEventListener('click', () => { stop(); go(st.step + 1); });
$('#la-prev').addEventListener('click', () => { stop(); go(st.step - 1); });
$('#la-end').addEventListener('click', () => { stop(); go(G.seq.length); });
$('#la-play').addEventListener('click', play);
$('#la-eps').addEventListener('change', (e) => { st.stab.eps = Number(e.target.value); st.stab.mode = 'lauchli'; st.stab.touched = true; stability(); });
$('#la-stab-mine').addEventListener('click', () => { st.stab.mode = 'mine'; st.stab.touched = true; stability(); });
$('#la-stab-lauchli').addEventListener('click', () => { st.stab.mode = 'lauchli'; st.stab.touched = true; stability(); });
V3.cameraButtons($('#la-cams'), '');

// a link from another explorer: #matrix=a,b;c,d (rows of A; its columns are the vectors)
function fromHash() {
  const hm = readHash(); if (!hm.has('matrix')) return false;
  const r = decodeMatrix(hm.get('matrix'), { maxRows: 4, maxCols: 4 });
  if (!r.ok || r.M.length < 2) return false;
  st.cols = r.M[0].map((_, j) => r.M.map((row) => row[j].toInput())); st.origin = 'link'; st.step = 0;
  return true;
}
fromHash();
addEventListener('hashchange', () => { if (fromHash()) { buildGrid(); update(false); } });
labProgress('gram-schmidt-qr').then((p) => { p.visit(); checkInv = investigations(document, INV, p, live); });
buildGrid(); update(false); stability();
document.documentElement.classList.add('la-ready');
collapseOnPhones();
expandable(document.querySelector('.la-figure'));
window.__la = { st, get g() { return G; }, update, go, loadPreset, stability };
