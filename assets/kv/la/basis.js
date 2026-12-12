// Change of basis and diagonalization (Linearia, Milestone 2C). A vector v is measured against the standard grid
// and against the grid of a basis B = (b₁, b₂); the arrow never moves, only the numbers do. [v]_B = P⁻¹v and
// [A]_B = P⁻¹AP are exact whenever the inputs are; the eigenvector basis (eig2.diagonalize) gives A = PDP⁻¹.

import { Q } from './rational.js';
import * as L from './linalg.js';
import { diagonalize } from './eig2.js';
import { power } from './spaces.js';
import { sci } from './numeric.js';
import { createPlane, gridMarkup, tickMarkup, imageGridMarkup, arrowMarkup, labelMarkup, lineMarkup, addHandle } from './plane.js';
import { lerpI } from './shapes.js';
import { $, $$, h, readEntry, numText, numHTML, numSpeech, isExact, matrixHTML, announcer, reduceMotion, labProgress, investigations, collapseOnPhones, expandable } from './ui.js';
import { readHash, decodeMatrix, decodeVector, link } from './share.js';

const q = (n, d = 1) => Q.of(n, d);
const num = (x) => (isExact(x) ? x.toNumber() : x);
const asInput = (x) => (isExact(x) ? x.toInput() : String(+x.toFixed(6)));
const vecHTML = (v) => `(${v.map((x) => numHTML(x)).join(', ')})`;
const vecText = (v) => `(${v.map((x) => numText(x)).join(', ')})`;
const vecSpeech = (v) => `(${v.map(numSpeech).join(', ')})`;
const M = (rows) => rows.map((r) => r.map(String));

const PRESETS = {
  skew: { b1: ['2', '1'], b2: ['-1', '1'], v: ['1', '2'], A: M([[2, 1], [1, 2]]) },
  standard: { b1: ['1', '0'], b2: ['0', '1'], v: ['3/2', '1'], A: M([[2, 1], [1, 2]]) },
  sym: { b1: ['1', '0'], b2: ['1', '1'], v: ['1', '2'], A: M([[2, 1], [1, 2]]) },
  upper: { b1: ['1', '0'], b2: ['1', '1'], v: ['2', '1'], A: M([[1, 2], [0, 3]]) },
  repeated: { b1: ['2', '1'], b2: ['-1', '1'], v: ['1', '2'], A: M([[3, 0], [0, 3]]) },
  shear: { b1: ['1', '0'], b2: ['1', '1'], v: ['1', '2'], A: M([[1, 1], [0, 1]]) },
  rotation: { b1: ['1', '0'], b2: ['1', '1'], v: ['1', '1'], A: M([[0, -1], [1, 0]]) },
  golden: { b1: ['1', '0'], b2: ['0', '1'], v: ['1', '1'], A: M([[2, 1], [1, 1]]) },
};
const st = { src: { b1: [...PRESETS.skew.b1], b2: [...PRESETS.skew.b2], v: [...PRESETS.skew.v], A: PRESETS.skew.A.map((r) => r.slice()) },
  b1: null, b2: null, v: null, A: null, view: 'B', t: 1, showAv: true, showAimg: false, byButton: false, origin: 'preset', switched: new Set() };
let facts = null, progress = null, checkInv = () => {}, morphing = null;
const svg = $('#la-plane');
const P = createPlane(svg, { range: 4, layers: ['grid0', 'grid1', 'grid2', 'lines', 'vectors', 'labels'] });
const live = announcer($('#la-live'));

// ------------------------------------------------------------------ inputs

const AIDS = [[0, 0], [0, 1], [1, 0], [1, 1]];
for (const [i, j] of AIDS) {
  const id = `la-A${i}${j}`, inp = h('input', { class: `la-entry ${j ? 'la-c2' : 'la-c1'}`, id, autocomplete: 'off', spellcheck: 'false' });
  inp.addEventListener('input', () => { st.src.A[i][j] = inp.value; st.origin = 'learner'; readAll(true); });
  $('#la-A').append(h('label', { class: 'kv-visually-hidden', for: id, text: `A, row ${i + 1}, column ${j + 1}` }), inp);
}
const VIDS = { b1: ['la-b10', 'la-b11'], b2: ['la-b20', 'la-b21'], v: ['la-v0', 'la-v1'] };
for (const [k, ids] of Object.entries(VIDS)) ids.forEach((id, i) => $('#' + id).addEventListener('input', (e) => { st.src[k][i] = e.target.value; if (k !== 'v') { st.byButton = false; st.approxBasis = null; } st.origin = 'learner'; readAll(true); }));
function setInputs() {
  for (const [k, ids] of Object.entries(VIDS)) ids.forEach((id, i) => { $('#' + id).value = st.src[k][i]; });
  for (const [i, j] of AIDS) $(`#la-A${i}${j}`).value = st.src.A[i][j];
}
function readAll(byLearner) {
  const msg = $('#la-msg'); msg.textContent = '';
  const rd = (t, el, what, approx) => { const r = readEntry(t, { allowApprox: approx }); if (el) el.setAttribute('aria-invalid', String(!r.ok)); if (!r.ok && !msg.textContent) msg.textContent = `${what}: ${r.error}. The page keeps the last valid value.`; return r.value; };
  const vals = {};
  for (const [k, ids] of Object.entries(VIDS)) vals[k] = st.src[k].map((t, i) => rd(t, $('#' + ids[i]), `${k}, entry ${i + 1}`, false));
  // an irrational eigenvector basis stays in double precision (rounding it into fractions would make P⁻¹AP not quite diagonal)
  if (st.byButton && st.approxBasis) { vals.b1 = st.approxBasis[0]; vals.b2 = st.approxBasis[1]; }
  vals.A = st.src.A.map((r, i) => r.map((t, j) => rd(t, $(`#la-A${i}${j}`), `A, row ${i + 1}, column ${j + 1}`, true)));
  if (msg.textContent) return;
  Object.assign(st, { b1: vals.b1, b2: vals.b2, v: vals.v, A: vals.A });
  update(byLearner);
}

// ------------------------------------------------------------------ analysis

function analyse() {
  const exact = [...st.b1, ...st.b2, ...st.v, ...st.A.flat()].every(isExact);
  const F = exact ? L.EXACT : L.approx(0), toF = (x) => (exact ? x : num(x));
  const b1 = st.b1.map(toF), b2 = st.b2.map(toF), v = st.v.map(toF), A = st.A.map((r) => r.map(toF));
  const Pm = [[b1[0], b2[0]], [b1[1], b2[1]]];
  const detP = F.sub(F.mul(Pm[0][0], Pm[1][1]), F.mul(Pm[0][1], Pm[1][0]));
  const valid = exact ? !detP.isZero() : L.approxFor(Pm).numeric.rank === 2;
  const out = { exact, F, b1, b2, v, A, P: Pm, detP, valid };
  const Av = L.mvec(F, A, v); out.Av = Av;
  if (valid) {
    const Pinv = L.inverse(F, Pm); out.Pinv = Pinv;
    out.coords = L.mvec(F, Pinv, v); out.check = L.mvec(F, Pm, out.coords);
    out.AB = L.mmul(F, L.mmul(F, Pinv, A), Pm);
    out.AvB = L.mvec(F, Pinv, Av); out.ABc = L.mvec(F, out.AB, out.coords);
    const off = [out.AB[0][1], out.AB[1][0]].map(num), sc = Math.hypot(...out.AB.flat().map(num)) || 1;
    out.diagonal = exact ? out.AB[0][1].isZero() && out.AB[1][0].isZero() : off.every((x) => Math.abs(x) <= 1e-12 * sc);
  }
  const Aexact = st.A.flat().every(isExact);
  out.diag = diagonalize(Aexact ? L.EXACT : L.approx(0), Aexact ? st.A : st.A.map((r) => r.map(num)));
  out.standard = [0, 1].every((i) => num(st.b1[i]) === [1, 0][i] && num(st.b2[i]) === [0, 1][i]);
  return out;
}

// ------------------------------------------------------------------ drawing

const NICE = [3, 4, 5, 8, 12];
function draw() {
  const f = facts; if (!f) return;
  const b1 = f.b1.map(num), b2 = f.b2.map(num), v = f.v.map(num), Av = f.Av.map(num);
  const big = Math.max(1, ...[b1, b2, v, f.showAv !== false && st.showAv ? Av : [0, 0]].flatMap((w) => w.map(Math.abs)));
  P.R = NICE.find((r) => r >= big * 1.15) || NICE[NICE.length - 1];
  const t = st.t, Pn = [[b1[0], b2[0]], [b1[1], b2[1]]], G = lerpI(Pn, t);
  P.set('grid0', gridMarkup(P, { cls: t < 0.5 ? 'la-grid la-grid-strong' : 'la-grid', step: P.R > 6 ? 2 : 1 }) + tickMarkup(P, P.R > 6 ? 2 : 1));
  P.set('grid1', t > 0 ? imageGridMarkup(P, [G[0][0], G[1][0]], [G[0][1], G[1][1]], { cls: 'la-bgrid', cap: 50, ...(t === 1 ? { rank: f.valid ? 2 : 1 } : {}) }).markup : '');
  if (st.showAimg && f.valid) {
    const An = f.A.map((r) => r.map(num)), Ab1 = [An[0][0] * b1[0] + An[0][1] * b1[1], An[1][0] * b1[0] + An[1][1] * b1[1]], Ab2 = [An[0][0] * b2[0] + An[0][1] * b2[1], An[1][0] * b2[0] + An[1][1] * b2[1]];
    P.set('grid2', imageGridMarkup(P, Ab1, Ab2, { cls: 'la-agrid', cap: 40, rank: L.rank(f.exact ? L.EXACT : L.approx(0), f.exact ? f.A : An) }).markup);
  } else P.set('grid2', '');
  const lines = [], vec = [], lab = [];
  // how v is put together from the grid being used
  if (f.valid && t === 1) {
    const c = f.coords.map(num), p1 = [c[0] * b1[0], c[0] * b1[1]];
    vec.push(arrowMarkup(P, [0, 0], p1, 'la-arrow la-c1 la-ghost', { head: 10, width: 5 }), arrowMarkup(P, p1, v, 'la-arrow la-c2 la-ghost', { head: 10, width: 5 }));
  } else if (t === 0) {
    vec.push(arrowMarkup(P, [0, 0], [v[0], 0], 'la-arrow la-ghost la-gray', { head: 10, width: 5 }), arrowMarkup(P, [v[0], 0], v, 'la-arrow la-ghost la-gray', { head: 10, width: 5 }));
  }
  if (!f.valid) lines.push(lineMarkup(P, [0, 0], Math.hypot(...b1) ? b1 : b2, 'la-kernel-line'));
  vec.push(arrowMarkup(P, [0, 0], b1, 'la-arrow la-c1'), arrowMarkup(P, [0, 0], b2, 'la-arrow la-c2'));
  if (st.showAv) vec.push(arrowMarkup(P, [0, 0], Av, 'la-arrow la-sum la-thin'));
  vec.push(arrowMarkup(P, [0, 0], v, 'la-arrow la-v'));
  lab.push(labelMarkup(P, b1, 'b₁', 'la-label la-label-c1', b1), labelMarkup(P, b2, 'b₂', 'la-label la-label-c2', b2));
  if (st.showAv) lab.push(labelMarkup(P, Av, 'A·v', 'la-label la-label-sum', Av[0] || Av[1] ? Av : [1, -1]));
  const coordLabel = t >= 0.5 && f.valid ? `v: [v]_B = ${vecText(f.coords)}` : `v = ${vecText(f.v)}`;
  lab.push(labelMarkup(P, v, coordLabel.replace('[v]_B', '[v]ʙ'), 'la-label la-label-v', v));
  P.set('lines', lines.join('')); P.set('vectors', vec.join('')); P.set('labels', lab.join(''));
  handles.forEach((hd) => hd.place());
  const w = $('#la-warning'), warn = [];
  if (!f.valid) warn.push(`b₁ and b₂ lie on one line (det P = ${numText(f.detP)}), so they are not a basis: their grid collapses onto that line, and vectors off it have no coordinates. Move one of them off the line.`);
  if (!f.exact && f.valid) warn.push('The basis or A has approximate entries (marked ≈), so the coordinates and matrices below are approximate too.');
  w.hidden = !warn.length; w.textContent = warn.join(' ');
}

// ------------------------------------------------------------------ readouts

const mat = (Mx, label) => matrixHTML(Mx, { label, cls: 'la-matrix-inline' });
function readouts(f) {
  $('#la-P').innerHTML = f.valid
    ? `P = [b₁ b₂] = ${mat(f.P, 'P')}, det P = ${numHTML(f.detP)} ≠ 0, so B is a basis. P⁻¹ = ${mat(f.Pinv, 'P inverse')}.`
    : `P = ${mat(f.P, 'P')}, det P = ${numHTML(f.detP)}: <b>not a basis</b>. b₁ and b₂ are dependent, so P has no inverse and there are no B-coordinates.`;
  if (!f.valid) { $('#la-coords').innerHTML = `in the standard basis, v = ${vecHTML(f.v)}; in B, none (B is not a basis)`; $('#la-AB').innerHTML = 'not defined: B is not a basis'; }
  else {
    const exactNote = f.exact ? 'exactly' : 'to within rounding';
    $('#la-coords').innerHTML = `in the standard basis: v = ${vecHTML(st.v)}. In B: [v]<sub>B</sub> = P⁻¹v = <b>${vecHTML(f.coords)}</b>, because ${numHTML(f.coords[0])}·b₁ + ${numHTML(f.coords[1])}·b₂ = ${vecHTML(f.check)} = v (${exactNote}). Same arrow, different numbers.`;
    const tr = (Mx) => f.F.add(Mx[0][0], Mx[1][1]), dt = (Mx) => f.F.sub(f.F.mul(Mx[0][0], Mx[1][1]), f.F.mul(Mx[0][1], Mx[1][0]));
    $('#la-AB').innerHTML = `[A]<sub>B</sub> = P⁻¹AP = ${mat(f.AB, 'A in basis B')}${f.diagonal ? ` <b>diagonal</b>: in this basis A just multiplies the first coordinate by ${numHTML(f.AB[0][0])} and the second by ${numHTML(f.AB[1][1])}` : ''}. Check: [A·v]<sub>B</sub> = P⁻¹(A·v) = ${vecHTML(f.AvB)} and [A]<sub>B</sub>·[v]<sub>B</sub> = ${vecHTML(f.ABc)}. Same trace (${numHTML(tr(f.AB))}) and determinant (${numHTML(dt(f.AB))}) as A: they are similar matrices.`;
  }
  const d = f.diag;
  if (d.ok) {
    const back = L.mmul(d.exact ? L.EXACT : L.approx(0), L.mmul(d.exact ? L.EXACT : L.approx(0), d.P, d.D), d.Pinv);
    const An = st.A.map((r) => r.map(num)), err = d.exact ? 0 : Math.hypot(...back.flat().map((x, i) => x - An.flat()[i])) / (Math.hypot(...An.flat()) || 1);
    $('#la-diag').innerHTML = `A has ${d.eig.kind === 'repeated' ? 'a repeated eigenvalue with a whole plane of eigenvectors' : 'two independent real eigenvectors'}, so A = PDP⁻¹ with P = ${mat(d.P, 'eigenvector matrix')} and D = ${mat(d.D, 'D')}. ${d.exact ? 'Check: PDP⁻¹ = A exactly.' : `P and D are approximate here (the eigenvalues are irrational); PDP⁻¹ reproduces A with relative error ≈ ${sci(err, 2)}.`} Press "Use the eigenvectors of A as the basis" to measure in that grid.`;
  } else {
    $('#la-diag').innerHTML = d.why === 'complex'
      ? 'Not over ℝ: A has no real eigenvectors (its eigenvalues are complex), so no real basis makes it diagonal. Over ℂ it is diagonalizable, with complex eigenvectors.'
      : 'Not possible: A has a repeated eigenvalue but only one line of eigenvectors (it is defective), so there is no basis of eigenvectors at all, real or complex.';
  }
  powers(f);
  const lk = [];
  for (const [path, text] of [['/linear-algebra/eigenvalues-eigenvectors/', 'Eigenvectors of A'], ['/linear-algebra/matrix-transformations/', 'See A as a transformation']]) { const href = link(path, { matrix: st.A }); if (href) lk.push(`<a href="${href}">${text}</a>`); }
  $('#la-links').innerHTML = lk.length ? `Open in another explorer: ${lk.join(' · ')}` : 'Links to the other explorers are offered for exact matrices only.';
}
function powers(f) {
  const k = Math.max(0, Math.min(12, Math.round(+$('#la-k').value || 0)));
  const d = f.diag, Aexact = st.A.flat().every(isExact), FA = Aexact ? L.EXACT : L.approx(0), An = Aexact ? st.A : st.A.map((r) => r.map(num));
  let direct;
  try { direct = power(FA, An, k); } catch { $('#la-pow-out').textContent = 'Those numbers grow too large to compute exactly; try a smaller k.'; return; }
  if (!d.ok) { $('#la-pow-out').innerHTML = `A<sup>${k}</sup> = ${mat(direct, `A to the power ${k}`)}, by multiplying A by itself; with no eigenvector basis there is no shortcut through D.`; return; }
  const Dk = d.D.map((r, i) => r.map((x, j) => (i === j ? power(d.exact ? L.EXACT : L.approx(0), [[x]], k)[0][0] : x)));
  const via = L.mmul(d.exact ? L.EXACT : L.approx(0), L.mmul(d.exact ? L.EXACT : L.approx(0), d.P, Dk), d.Pinv);
  const same = d.exact ? L.meq(L.EXACT, via, direct) : Math.hypot(...via.flat().map((x, i) => x - num(direct.flat()[i]))) <= 1e-9 * (Math.hypot(...direct.flat().map(num)) || 1);
  $('#la-pow-out').innerHTML = `D<sup>${k}</sup> = ${mat(Dk, `D to the power ${k}`)} (each eigenvalue to the power ${k}), and PD<sup>${k}</sup>P⁻¹ = ${mat(via, 'P D to the k P inverse')}, ${same ? (d.exact ? 'exactly' : 'to within rounding') : 'which does not match'} A<sup>${k}</sup> computed by repeated multiplication.`;
}
function describe(f) {
  return f.valid
    ? `Basis b1 = ${vecSpeech(f.b1)}, b2 = ${vecSpeech(f.b2)}. v = ${vecSpeech(f.v)} in the standard grid, and ${vecSpeech(f.coords)} in the grid of B. ${f.diagonal ? 'A is diagonal in this basis.' : ''}`
    : `b1 and b2 lie on one line, so they are not a basis. v = ${vecSpeech(f.v)}.`;
}

// ------------------------------------------------------------------ updates

function update(byLearner, how = 'set') {
  facts = analyse();
  readouts(facts);
  draw();
  const text = describe(facts);
  $('#la-plane-desc').textContent = text;
  if (how === 'drag') live(facts.valid ? `[v] in B: ${vecSpeech(facts.coords)}` : 'Not a basis');
  else if (byLearner) live(text);
  checkInv(snap(), byLearner);
}
function snap() {
  const f = facts;
  return { valid: f.valid, ones: f.valid && f.coords.every((x) => num(x) === 1) && (f.exact ? f.coords.every((x) => x.isOne()) : true), standard: f.standard, diagonal: f.valid && f.diagonal, byButton: st.byButton, switched: st.switched.size >= 2, origin: st.origin };
}
function setView(view, byLearner = true) {
  st.view = view; st.switched.add(view);
  $('#la-g-std').setAttribute('aria-pressed', String(view === 'std')); $('#la-g-b').setAttribute('aria-pressed', String(view === 'B'));
  const target = view === 'B' ? 1 : 0;
  if (morphing) cancelAnimationFrame(morphing);
  if (reduceMotion()) { st.t = target; draw(); }
  else {
    const from = st.t, t0 = performance.now();
    const step = (now) => { const u = Math.min(1, (now - t0) / 900); st.t = from + (target - from) * u; draw(); if (u < 1) morphing = requestAnimationFrame(step); else { morphing = null; st.t = target; draw(); } };
    morphing = requestAnimationFrame(step);
  }
  live(view === 'B' ? `Measured with the grid of B: v has coordinates ${facts.valid ? vecSpeech(facts.coords) : 'none'}. The arrow has not moved.` : `Measured with the standard grid: v = ${vecSpeech(facts.v)}. The arrow has not moved.`, true);
  checkInv(snap(), byLearner);
}

// ------------------------------------------------------------------ handles

const snapQ = (x) => q(Math.round(x * 10), 10);
const handle = (key, cls, name) => addHandle(P, svg, {
  cls, label: (p) => `${name}: (${p.map((x) => x.toFixed(1)).join(', ')}). Arrow keys move it.`,
  get: () => (st[key] ? st[key].map(num) : null),
  set: (p, how) => { st.src[key] = p.map((x) => x.toInput()); VIDS[key].forEach((id, i) => { $('#' + id).value = st.src[key][i]; }); if (key !== 'v') { st.byButton = false; st.approxBasis = null; } st.origin = 'learner'; st[key] = p; update(true, how); },
  snap: (p) => p.map(snapQ), keyStep: (s) => (s ? 1 : 0.1),
});
const handles = [handle('b1', 'la-h-c1', 'Basis vector b1'), handle('b2', 'la-h-c2', 'Basis vector b2'), handle('v', 'la-h-v', 'Vector v')];

// ------------------------------------------------------------------ controls

function load(name) { const p = PRESETS[name]; st.src = { b1: [...p.b1], b2: [...p.b2], v: [...p.v], A: p.A.map((r) => r.slice()) }; st.byButton = false; st.approxBasis = null; st.origin = 'preset'; setInputs(); readAll(false); }
for (const b of $$('[data-preset]')) b.addEventListener('click', () => load(b.dataset.preset));
$('#la-reset').addEventListener('click', () => { load('skew'); setView('B', false); });
$('#la-g-std').addEventListener('click', () => setView('std'));
$('#la-g-b').addEventListener('click', () => setView('B'));
$('#la-morph').addEventListener('click', () => setView(st.view === 'B' ? 'std' : 'B'));
$('#la-show-av').addEventListener('change', (e) => { st.showAv = e.target.checked; draw(); });
$('#la-show-aimg').addEventListener('change', (e) => { st.showAimg = e.target.checked; draw(); });
$('#la-k').addEventListener('input', () => powers(facts));
$('#la-eigbasis').addEventListener('click', () => {
  const d = facts.diag;
  if (!d.ok) { live(d.why === 'complex' ? 'A has no real eigenvectors, so there is no real eigenvector basis.' : 'A is defective: it has only one line of eigenvectors, so there is no eigenvector basis.', true); $('#la-diag').scrollIntoView({ block: 'nearest' }); return; }
  const cols = [[d.P[0][0], d.P[1][0]], [d.P[0][1], d.P[1][1]]];
  st.src.b1 = cols[0].map(asInput); st.src.b2 = cols[1].map(asInput); st.byButton = true; st.approxBasis = d.exact ? null : cols;
  setInputs(); readAll(true); setView('B', false);
  live(`The basis is now made of eigenvectors of A. In it, A is diagonal: ${facts.valid ? vecSpeech([facts.AB[0][0], facts.AB[1][1]]) : ''} on the diagonal.`, true);
});
const INV = [
  { id: 'same-arrow', title: 'Same arrow, new numbers', when: (s) => s.switched },
  { id: 'ones', title: 'One of each', when: (s) => s.ones && !s.standard && s.origin === 'learner' },
  { id: 'own-eigenbasis', title: 'A basis that suits A', when: (s) => s.diagonal && !s.byButton && !s.standard && s.origin === 'learner' },
  { id: 'not-a-basis', title: 'Not a basis', when: (s) => !s.valid && s.origin === 'learner' },
];

// ------------------------------------------------------------------ start

function fromHash() {
  const hm = readHash(); if (![...hm.keys()].some((k) => ['matrix', 'b1', 'b2', 'v'].includes(k))) return false;
  let ok = true;
  if (hm.has('matrix')) { const r = decodeMatrix(hm.get('matrix'), { rows: 2, cols: 2 }); if (r.ok) st.src.A = r.M.map((row) => row.map((x) => x.toInput())); else ok = false; }
  for (const k of ['b1', 'b2', 'v']) if (hm.has(k)) { const r = decodeVector(hm.get(k), 2); if (r.ok) st.src[k] = r.v.map((x) => x.toInput()); else ok = false; }
  if (!ok) $('#la-msg').textContent = 'Part of the link could not be read (exact numbers only); the rest was used.';
  st.origin = 'link'; st.byButton = false;
  return true;
}
fromHash();
setInputs(); readAll(false); st.switched = new Set(['B']);   // the page starts on the grid of B
document.documentElement.classList.add('la-ready');
addEventListener('hashchange', () => { if (fromHash()) { setInputs(); readAll(false); } });
labProgress('change-of-basis').then((p) => { progress = p; p.visit(); checkInv = investigations(document, INV, p, live); });
window.__la = { st, get facts() { return facts; }, load, setView };
collapseOnPhones();
expandable(document.querySelector('.la-figure'));
