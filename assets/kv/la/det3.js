// Determinants and volume in three dimensions (Linearia, Milestone 2D). A 3 × 3 matrix sends the unit cube to the box
// spanned by its columns; det A is that box's signed volume. Exact throughout (fractions): the determinant by the
// scalar triple product, by cofactor expansion and by elimination, checked to agree; the rank decides whether the
// box is a solid, a flat hexagon or parallelogram, a segment or a point; orientation is reported only when det A ≠ 0.

import { Q } from './rational.js';
import * as L from './linalg.js';
import { createSpace } from './space3.js';
import { $, $$, h, readEntry, numText, numHTML, isExact, matrixHTML, announcer, labProgress, investigations, collapseOnPhones, expandable } from './ui.js';
import { readHash, decodeMatrix, link } from './share.js';
import { cubeImage, CUBE_FACES } from './cubeimage.js';
import { det3All, flatShape } from './det3math.js';

const E = L.EXACT;
const num = (x) => (isExact(x) ? x.toNumber() : x);
const clone = (o) => JSON.parse(JSON.stringify(o));
const SUB = ['₁', '₂', '₃'];
// rows of A (the columns are a₁, a₂, a₃)
const PRESETS = {
  ident: [['1', '0', '0'], ['0', '1', '0'], ['0', '0', '1']], stretch: [['2', '0', '0'], ['0', '3', '0'], ['0', '0', '1/2']],
  shear: [['1', '0', '1'], ['0', '1', '1'], ['0', '0', '1']], tilt: [['2', '1', '0'], ['0', '2', '1'], ['1', '0', '2']],
  mirror: [['0', '1', '0'], ['1', '0', '0'], ['0', '0', '1']], plane: [['1', '0', '1'], ['0', '1', '1'], ['1', '1', '2']],
  line: [['1', '2', '-1'], ['1', '2', '-1'], ['1/2', '1', '-1/2']], zero: [['0', '0', '0'], ['0', '0', '0'], ['0', '0', '0']], frac: [['1/2', '1/3', '0'], ['0', '3/2', '1/4'], ['1', '0', '2/3']],
};
const st = { A: clone(PRESETS.tilt), col: 2, origin: 'preset', reframe: true };
let F = null, checkInv = () => {};
const live = announcer($('#la-live'));
const V3 = createSpace($('#la-space'), { R: 3.2, onChange: () => F && F.ok && draw(F) });

// ------------------------------------------------------------------ entry: the grid and one column's sliders

function buildGrid() {
  const g = $('#la-grid'); g.innerHTML = ''; g.style.gridTemplateColumns = 'repeat(3, minmax(0, 1fr))';
  st.A.forEach((row, i) => row.forEach((t, j) => {
    const id = `la-e-${i}-${j}`, inp = h('input', { class: `la-entry la-c${j + 1}`, id, autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'la-grid-help la-msg' });
    inp.value = t; inp.addEventListener('input', () => { st.A[i][j] = inp.value; st.origin = 'learner'; update(true); });
    g.append(h('label', { class: 'kv-visually-hidden', for: id, text: `Row ${i + 1}, column ${j + 1} (a${SUB[j]}, entry ${i + 1})` }), inp);
  }));
}
function buildSliders() {
  const box = $('#la-colsliders'); box.innerHTML = '';
  ['x', 'y', 'z'].forEach((name, i) => {
    const id = `la-cs-${i}`, v = readEntry(st.A[i][st.col]);
    const r = h('input', { type: 'range', id, min: '-3', max: '3', step: '0.5', 'aria-describedby': `${id}-v` });
    r.value = String(v.ok && Math.abs(num(v.value)) <= 3 ? Math.round(num(v.value) * 2) / 2 : 0);
    const out = h('output', { id: `${id}-v`, for: id, text: st.A[i][st.col] });
    r.addEventListener('input', () => { st.A[i][st.col] = Q.of(Math.round(+r.value * 2), 2).toInput(); out.textContent = st.A[i][st.col]; const el = $(`#la-e-${i}-${st.col}`); if (el) el.value = st.A[i][st.col]; st.origin = 'learner'; update(true); });
    box.append(h('label', { for: id, text: `a${SUB[st.col]}, ${name}` }), r, out);
  });
  $$('[data-col]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.col === st.col)));
}

// ------------------------------------------------------------------ the mathematics (exact)

function analyse() {
  const rd = st.A.map((r) => r.map((t) => readEntry(t)));
  const bad = rd.flat().find((r) => !r.ok);
  if (bad) return { ok: false, error: bad.error };
  return det3All(rd.map((r) => r.map((x) => x.value)));
}

// ------------------------------------------------------------------ readouts

const vecH = (v) => `(${v.map((x) => numHTML(x)).join(', ')})`;
function readouts(f) {
  const s = f.det.sign();
  $('#la-det').innerHTML = `det A = ${numHTML(f.det)}${s === 0 ? ': the columns are dependent' : ''}`;
  $('#la-vol').innerHTML = s === 0 ? 'Volume 0: the box is flat' : `|det A| = ${numHTML(f.det.abs())}: every volume is multiplied by ${numHTML(f.det.abs())}${f.det.abs().isOne() ? ' (kept the same)' : ''}`;
  $('#la-orient').innerHTML = s > 0 ? 'Positive: a₁, a₂, a₃ are right-handed, like the x, y and z axes' : s < 0 ? 'Negative: a₁, a₂, a₃ are left-handed, a mirror image of the axes' : 'Undefined: a flattened box has no inside, so it is neither right- nor left-handed';
  const shape = ['a single point, the origin', 'a line segment: the box is squashed onto a line', `a flat ${flatShape(f.cols) === 'hexagon' ? 'hexagon (three different edge directions in one plane)' : 'parallelogram'}: the box is flattened into a plane`, 'a solid box (a parallelepiped)'][f.rank];
  $('#la-rank').innerHTML = `rank ${f.rank}: the unit cube becomes ${shape}${f.rank < 3 ? '; A has no inverse' : ''}`;
  $('#la-triple').innerHTML = `a₂ × a₃ = ${vecH(f.c23)}, and a₁ · (a₂ × a₃) = ${numHTML(f.triple)}`;
  const [a, b, c] = f.A[0];
  $('#la-cofactor').innerHTML = `${numHTML(a)}·(${numHTML(f.minors[0])}) − ${numHTML(b)}·(${numHTML(f.minors[1])}) + ${numHTML(c)}·(${numHTML(f.minors[2])}) = ${numHTML(f.cof)}`;
  $('#la-elim').innerHTML = `<p>${f.el.steps.length ? f.el.steps.join('; ') : 'A is already upper triangular'}. Then U = ${matrixHTML(f.el.U, { label: 'the upper triangular U', cls: 'la-matrix-inline' })}, and det A = ${f.el.swaps % 2 ? '−' : ''}(${f.el.diag.map((x) => numHTML(x)).join(')·(')}) = ${numHTML(f.el.det)}${f.el.swaps ? ` (${f.el.swaps} swap${f.el.swaps > 1 ? 's' : ''})` : ''}.</p><p class="la-help">${f.agree ? 'All three methods agree exactly.' : 'The methods disagree: please report this.'}</p>`;
  const lk = [];
  for (const [path, text, p] of [['/linear-algebra/fundamental-subspaces/', 'The four subspaces of A', { matrix: f.A }], ['/linear-algebra/row-reduction/', 'Row reduce A', { matrix: f.A }], ['/linear-algebra/singular-value-decomposition/', 'The SVD of A', { matrix: f.A }]]) { const href = link(path, p); if (href) lk.push(`<a href="${href}">${text}</a>`); }
  $('#la-links').innerHTML = lk.length ? `Open in another explorer: ${lk.join(' · ')}` : '';
}

// ------------------------------------------------------------------ drawing

function draw(f) {
  const cols = f.cols.map((c) => c.map(num));
  const corner = (p) => [0, 1, 2].map((i) => p[0] * cols[0][i] + p[1] * cols[1][i] + p[2] * cols[2][i]);
  const far = Math.max(1, ...CUBE_FACES.flat().map((p) => Math.hypot(...corner(p))), Math.sqrt(3));
  const sc = 2.7 / far, s3 = (v) => v.map((x) => x * sc);
  const img = cubeImage(cols, f.rank);
  if (st.reframe) {   // a new example: turn the view so that the three edges (and a flat image) are seen well (never while typing)
    st.reframe = false;
    const lines = cols.filter((c) => Math.hypot(...c) > 0);
    if (lines.length) V3.bestCamera(lines, img.kind === 'flat' ? [img.normal] : []);
  }
  const items = [];
  for (const face of CUBE_FACES) items.push({ kind: 'poly', pts: [...face, face[0]].map(s3), cls: 'la-cube-edge' });
  if (img.kind === 'solid') for (const face of img.faces) items.push({ kind: 'poly', closed: true, pts: face.map(s3), cls: 'la-box-face' });
  else if (img.kind === 'flat') items.push({ kind: 'poly', closed: true, pts: img.outline.map(s3), cls: 'la-box-face la-box-flat' });
  else if (img.kind === 'segment') items.push({ kind: 'poly', pts: img.ends.map(s3), cls: 'la-box-seg' });
  cols.forEach((c, j) => { if (f.nonzero[j]) items.push({ kind: 'arrow', to: s3(c), cls: `la-arrow la-c${j + 1}`, label: `a${SUB[j]}`, labelCls: `la-label la-label-c${j + 1}` }); });
  if (f.rank === 0) items.push({ kind: 'point', at: [0, 0, 0], tag: 'everything goes to 0' });
  V3.render(items, { title: 'The unit cube and its image', desc: describe(f) });
  $('#la-space-desc').textContent = describe(f);
}
function describe(f) {
  return `Columns a₁ = (${f.cols[0].map(numText).join(', ')}), a₂ = (${f.cols[1].map(numText).join(', ')}), a₃ = (${f.cols[2].map(numText).join(', ')}). det A = ${numText(f.det)}. ${['The cube becomes a point.', 'The cube is squashed onto a line.', 'The cube is flattened into a plane.', f.det.sign() > 0 ? 'The box is right-handed.' : 'The box is left-handed, a mirror image.'][f.rank]}`;
}

// ------------------------------------------------------------------ update

let lastSign = null;
function update(byLearner = false) {
  const f = analyse();
  if (!f.ok) { $('#la-msg').textContent = f.error; return; }
  $('#la-msg').textContent = ''; F = f;
  readouts(f); draw(f);
  const s = f.det.sign();
  if (byLearner) {
    const flipped = lastSign !== null && lastSign !== 0 && s !== 0 && s !== lastSign;
    live(`det A = ${numText(f.det)}. ${flipped ? 'The orientation flipped. ' : ''}${s === 0 ? 'The box is flat.' : ''}`);
  }
  if (s > 0) st.sawPositive = true;
  checkInv({ f, origin: st.origin, sawPositive: st.sawPositive }, byLearner && st.origin === 'learner');
  lastSign = s;
}
const INV = [
  { id: 'flip', title: 'Through the looking glass', when: (s) => s.sawPositive && s.f.det.sign() < 0 },
  { id: 'plane', title: 'Flat', when: (s) => s.f.rank === 2 && s.f.nonzero.every(Boolean) && s.f.noTwoParallel },
  { id: 'line', title: 'Flatter', when: (s) => s.f.rank === 1 && s.f.nonzero.every(Boolean) },
  { id: 'skew', title: 'Same volume, new shape', when: (s) => s.f.det.abs().isOne() && !s.f.orthogonal },
];

// ------------------------------------------------------------------ start

$$('[data-col]').forEach((b) => b.addEventListener('click', () => { st.col = +b.dataset.col; buildSliders(); }));
$$('[data-preset]').forEach((b) => b.addEventListener('click', () => { st.A = clone(PRESETS[b.dataset.preset]); st.origin = 'preset'; st.sawPositive = false; st.reframe = true; buildGrid(); buildSliders(); update(false); }));
$('#la-reset').addEventListener('click', () => { st.A = clone(PRESETS.tilt); st.origin = 'preset'; st.sawPositive = false; st.reframe = true; buildGrid(); buildSliders(); update(false); live('Back to the starting example.', true); });
$('#la-grid').addEventListener('change', () => buildSliders());
V3.cameraButtons($('#la-cams'), '');
function fromHash() {
  const hm = readHash(); if (!hm.has('matrix')) return false;
  const r = decodeMatrix(hm.get('matrix'), { rows: 3, cols: 3 });
  if (!r.ok) return false;
  st.A = r.M.map((row) => row.map((x) => x.toInput())); st.origin = 'link'; st.reframe = true;
  return true;
}
fromHash();
addEventListener('hashchange', () => { if (fromHash()) { buildGrid(); buildSliders(); update(false); } });
labProgress('determinants-volume').then((p) => { p.visit(); checkInv = investigations(document, INV, p, live); });
buildGrid(); buildSliders(); update(false);
document.documentElement.classList.add('la-ready');
collapseOnPhones();
expandable(document.querySelector('.la-figure'));
window.__la = { st, get f() { return F; }, update };
