// Matrix Transformation Laboratory: what x ↦ A·x does to the whole plane, for a 2×2 matrix A.
//
// State is a 2×2 matrix of exact rationals (Q) or approximate numbers, a vector v, and view settings. Every fact on
// the page (determinant, rank, kernel, image, inverse, one-to-one, onto) comes from one call to the engine
// (linalg.describe2x2), exact whenever all four entries are exact. The drawing uses the same matrix.

import { Q } from './rational.js';
import * as L from './linalg.js';
import { svd2, conditioning, sci } from './numeric.js';
import { createPlane, gridMarkup, tickMarkup, imageGridMarkup, arrowMarkup, polygonMarkup, polylineMarkup, labelMarkup, lineMarkup, addHandle } from './plane.js';
import { $, $$, readEntry, numText, numHTML, numSpeech, isExact, announcer, reduceMotion, matrixHTML, labProgress, investigations, collapseOnPhones, expandable } from './ui.js';
import { readHash, decodeMatrix, decodeVector, link } from './share.js';

const q = (n, d = 1) => Q.of(n, d);
const I2 = () => [[q(1), q(0)], [q(0), q(1)]];
const ENTRY = [['la-a', 0, 0], ['la-b', 0, 1], ['la-c', 1, 0], ['la-d', 1, 1]];
const num = (x) => (isExact(x) ? x.toNumber() : x);
const asInput = (x) => (isExact(x) ? x.toInput() : String(+x.toFixed(6)));
const vecText = (v, o) => `(${v.map((x) => numText(x, o)).join(', ')})`;
const vecHTML = (v) => `(${v.map((x) => numHTML(x)).join(', ')})`;
const vecSpeech = (v) => `(${v.map(numSpeech).join(', ')})`;

// Presets: exact where the matrix is rational. Text for the inputs is kept so "cos(30°)" stays readable.
const PRESETS = {
  identity: [['1', '0'], ['0', '1']],
  rot90: [['0', '-1'], ['1', '0']],
  'reflect-x': [['1', '0'], ['0', '-1']],
  'reflect-diag': [['0', '1'], ['1', '0']],
  scale2: [['2', '0'], ['0', '2']],
  stretch: [['3', '0'], ['0', '1']],
  shear: [['1', '1'], ['0', '1']],
  'proj-x': [['1', '0'], ['0', '0']],
  'proj-diag': [['1/2', '1/2'], ['1/2', '1/2']],
  singular: [['1', '2'], ['2', '4']],
  zero: [['0', '0'], ['0', '0']],
  near: [['1', '1'], ['1', '21/20']],
  illcond: [['1', '0'], ['0', '1/1000']],   // perpendicular columns, condition number 1000: the angle test alone would miss it
};
// Shapes in the input plane (exact coordinates for the polygons).
const F_SHAPE = [[0, 0], [0.5, 0], [0.5, 0.9], [1.1, 0.9], [1.1, 1.4], [0.5, 1.4], [0.5, 1.9], [1.4, 1.9], [1.4, 2.4], [0, 2.4]];
const SQUARE = [[0, 0], [1, 0], [1, 1], [0, 1]];
const CIRCLE = Array.from({ length: 97 }, (_, i) => [Math.cos((i / 96) * 2 * Math.PI), Math.sin((i / 96) * 2 * Math.PI)]);
// Exact areas of the shapes before the transformation: the F is a 0.5 × 2.4 stem with bars of 0.6 × 0.5 and 0.9 × 0.5.
const SHAPE_AREA = { square: q(1), letter: q(39, 20) };

const state = { A: I2(), src: [['1', '0'], ['0', '1']], v: [q(2), q(1)], t: 1, shape: 'letter', showOrig: true, showV: true, snap: 10, range: 5 };
let facts = null;                 // the analysis of the current matrix
const svg = $('#la-plane');
const P = createPlane(svg, { range: state.range, layers: ['grid0', 'fill', 'grid1', 'lines', 'vectors', 'labels'] });
const live = announcer($('#la-live'));
let progress = null, checkInv = () => {};

// ------------------------------------------------------------------ analysis

function analyse() {
  const exact = state.A.flat().every(isExact);
  const F = exact ? L.EXACT : L.approxFor(state.A.map((r) => r.map(num)));
  const A = exact ? state.A : state.A.map((r) => r.map(num));
  const d = L.describe2x2(F, A);
  const cols = [[A[0][0], A[1][0]], [A[0][1], A[1][1]]];
  const n1 = Math.hypot(...cols[0].map(num)), n2 = Math.hypot(...cols[1].map(num));
  const sinAngle = d.rank === 2 && n1 && n2 ? Math.abs(num(d.det)) / (n1 * n2) : 1;
  const v = exact && state.v.every(isExact) ? state.v : state.v.map(num);
  const Fv = exact && state.v.every(isExact) ? L.EXACT : L.approx(F.tol || 1e-10);
  const Av = L.mvec(Fv, exact && state.v.every(isExact) ? A : A.map((r) => r.map(num)), v);
  // Conditioning, from the singular values (numeric.js). With exact entries the determinant is exact, so σ_min is
  // accurate even when it is tiny; in approximate mode the rank is the estimated numerical rank.
  const an = A.map((r) => r.map(num)), sv = svd2(an[0][0], an[0][1], an[1][0], an[1][1], { det: num(d.det) });
  const exactlySingular = exact && d.rank < 2;
  const kappa = d.rank === 0 ? null : sv.s[1] > 0 ? sv.s[0] / sv.s[1] : Infinity;
  let cond = kappa === null ? { level: 'zero', digitsLost: null } : conditioning(kappa, sv.s[0]);
  if (exact && d.rank === 2 && cond.level === 'singular') cond = { level: 'severe', digitsLost: 16, beyond: true };   // exactly invertible, beyond double precision
  if (!exact && d.rank < 2 && d.rank > 0) cond = { level: 'singular', digitsLost: 16 };
  return { ...d, F, A, cols, exact, sinAngle, crowded: d.rank === 2 && sinAngle < 0.05, sv, kappa, cond, exactlySingular, v, Av, vExact: Fv.exact };
}

// ------------------------------------------------------------------ drawing

function Mt(t) {   // the matrix (1 − t)I + tA, as numbers, for the animation
  const a = state.A.map((r) => r.map(num));
  return [[(1 - t) + t * a[0][0], t * a[0][1]], [t * a[1][0], (1 - t) + t * a[1][1]]];
}
const apply = (M, p) => [M[0][0] * p[0] + M[0][1] * p[1], M[1][0] * p[0] + M[1][1] * p[1]];

function draw() {
  const t = state.t, M = Mt(t), a1 = [M[0][0], M[1][0]], a2 = [M[0][1], M[1][1]];
  P.set('grid0', state.showOrig ? gridMarkup(P, { cls: 'la-grid' }) + tickMarkup(P, P.R > 6 ? 2 : 1) : tickMarkup(P, P.R > 6 ? 2 : 1));
  const g = imageGridMarkup(P, a1, a2, t === 1 && facts ? { rank: facts.rank } : {});
  P.set('grid1', g.markup);
  // shape and unit square
  const shapes = [];
  const shapePts = state.shape === 'square' ? SQUARE : state.shape === 'letter' ? F_SHAPE : state.shape === 'circle' ? CIRCLE : null;
  if (shapePts) {
    if (state.showOrig && t > 0) shapes.push((state.shape === 'circle' ? polylineMarkup : polygonMarkup)(P, shapePts, 'la-shape0'));
    shapes.push((state.shape === 'circle' ? polylineMarkup : polygonMarkup)(P, shapePts.map((p) => apply(M, p)), 'la-shape' + (state.shape === 'circle' ? ' la-shape-open' : '')));
  }
  P.set('fill', shapes.join(''));
  // kernel and image (only for the finished transformation: halfway pictures have no kernel)
  const lines = [], labels = [];
  if (t === 1 && facts) {
    if (facts.rank === 1) {
      const im = facts.image[0].map(num), ker = facts.kernel[0].map(num);
      lines.push(lineMarkup(P, [0, 0], im, 'la-image-line'), lineMarkup(P, [0, 0], ker, 'la-kernel-line'));
      const s = P.R * 0.72 / Math.hypot(...im), k = P.R * 0.55 / Math.hypot(...ker);
      labels.push(labelMarkup(P, [im[0] * s, im[1] * s], 'image', 'la-label la-label-image', [-im[1], im[0]]));
      labels.push(labelMarkup(P, [ker[0] * k, ker[1] * k], 'kernel: lands on 0', 'la-label la-label-kernel', [ker[1], -ker[0]]));
    }
    if (facts.rank === 0) labels.push(labelMarkup(P, [0, 0], 'everything lands on 0', 'la-label la-label-kernel', [1, -1]));
  }
  P.set('lines', lines.join(''));
  // vectors
  const vec = [];
  vec.push(arrowMarkup(P, [0, 0], a1, 'la-arrow la-c1'), arrowMarkup(P, [0, 0], a2, 'la-arrow la-c2'));
  labels.push(labelMarkup(P, a1, 'A·î', 'la-label la-label-c1', a1), labelMarkup(P, a2, 'A·ĵ', 'la-label la-label-c2', a2));
  if (state.showV) {
    const v = state.v.map(num), Av = apply(M, v);
    if (t > 0) vec.push(arrowMarkup(P, [0, 0], v, 'la-arrow la-v0'));
    vec.push(arrowMarkup(P, [0, 0], Av, 'la-arrow la-v'));
    labels.push(labelMarkup(P, v, 'v', 'la-label la-label-v', [v[0] || 1, v[1] || 1]));
    labels.push(labelMarkup(P, Av, t === 1 ? 'A·v' : '', 'la-label la-label-v', [Av[0] || 1, Av[1] || -1]));
  }
  P.set('vectors', vec.join(''));
  P.set('labels', labels.join(''));
  handles.forEach((hd) => hd.place());
  svg.classList.toggle('is-moving', t < 1);
  // warnings that keep the picture honest
  const warn = [];
  if (t === 1 && facts && facts.crowded) warn.push(`Grid crowding: the two columns point within ${(Math.asin(facts.sinAngle) * 180 / Math.PI).toFixed(1)}° of each other, so the image grid lines run close together and the picture looks almost like a line. A is still invertible (det A = ${numText(facts.det)}).`);
  if (t === 1 && facts && facts.rank === 2 && (facts.cond.level === 'ill' || facts.cond.level === 'severe')) warn.push(condWarning(facts));
  if (t === 1 && facts && !facts.exact && facts.cond.level === 'singular') warn.push('Numerically singular: the smallest singular value is at the level of rounding error, so double-precision arithmetic cannot tell this matrix from a singular one. That does not prove A is singular: the exact entries (such as cos 30°) may make det A slightly nonzero.');
  if (g.info.tooDense) warn.push('The image grid lines are too close together to draw at all at this zoom; only the images of the axes are shown.');
  else if (g.info.thinned > 1) warn.push(`The image grid lines are so close together that only every ${ordinal(g.info.thinned)} one is drawn.`);
  if (t === 1 && facts) {   // points the drawing cannot show: say so, and point to the exact numbers
    const far = [['A·î', facts.cols[0]], ['A·ĵ', facts.cols[1]], ...(state.showV ? [['A·v', facts.Av]] : [])].filter(([, w]) => w.some((x) => !Number.isFinite(num(x)) || Math.abs(num(x)) > P.R));
    if (far.length) warn.push(`${far.map(([n]) => n).join(' and ')} ${far.length === 1 ? 'lies' : 'lie'} outside the drawing${far.some(([, w]) => w.some((x) => Math.abs(num(x)) > RANGES[RANGES.length - 1] * 1.5)) ? ', too far out to show at any zoom' : '; zoom out to see more'}. The numbers on the right are exact${facts.exact ? '' : ' (or marked ≈)'}.`);
  }
  const w = $('#la-warning'); w.hidden = !warn.length; w.textContent = warn.join(' ');
}

// ------------------------------------------------------------------ readouts

function factsHTML(f) {
  const [[a, b], [c, d]] = f.A;
  const par = (x) => (num(x) < 0 ? `(${numHTML(x)})` : numHTML(x));
  const zeroNote = f.exact ? '' : ' (zero within rounding: the entries are approximate)';
  $('#la-det').innerHTML = `det A = <var>ad</var> − <var>bc</var> = ${par(a)}·${par(d)} − ${par(b)}·${par(c)} = <b>${f.rank < 2 ? (f.exact ? '0' : '≈0') : numHTML(f.det)}</b>${f.rank < 2 ? zeroNote : ''}`;
  const absDet = f.rank < 2 ? (f.exact ? q(0) : 0) : (isExact(f.det) ? f.det.abs() : Math.abs(f.det));
  const before = SHAPE_AREA[state.shape], after = before && f.rank === 2 ? (isExact(absDet) ? absDet.mul(before) : absDet * before.toNumber()) : null;
  const sh = state.shape === 'none' ? '' : state.shape === 'circle' ? ` The unit circle (area π) becomes ${f.rank === 2 ? `an ellipse of area ${numText(absDet)}·π` : 'a flat segment of area 0'}.`
    : ` The ${state.shape === 'square' ? 'unit square (area 1)' : `F (area ${numText(before, { decimals: true })})`} becomes ${f.rank === 2 ? `a shape of area ${numText(after, { decimals: true })}` : 'a flat shape of area 0'}.`;
  $('#la-area').textContent = f.rank === 2 ? `multiplied by |det A| = ${numText(absDet)}.${sh}` : `all collapse to 0.${sh}`;
  $('#la-orient').textContent = f.rank < 2 ? 'lost: the plane is flattened, so there is no orientation left to keep or reverse'
    : f.orientation > 0 ? 'kept (det A > 0): turning from A·î to A·ĵ is still counterclockwise' : 'reversed (det A < 0): turning from A·î to A·ĵ is now clockwise, so the F appears mirrored';
  $('#la-rank').textContent = ['0: the image is a single point', '1: the image is a line', '2: the image is the whole plane'][f.rank];
  $('#la-kernel').innerHTML = f.rank === 2 ? 'only the zero vector' : f.rank === 1 ? `the line through 0 and ${vecHTML(f.kernel[0])}: all of it lands on 0` : 'the whole plane';
  $('#la-image').innerHTML = f.rank === 2 ? 'the whole plane' : f.rank === 1 ? `the line through 0 and ${vecHTML(f.image[0])}` : 'only the zero vector';
  if (f.rank === 2) { $('#la-oneone').textContent = 'yes: only 0 lands on 0, so different points land on different points'; $('#la-onto').textContent = 'yes: every point of the plane is reached'; }
  else if (f.rank === 1) {
    const k = f.kernel[0], other = L.vadd(f.vExact && f.exact ? L.EXACT : L.approx(1e-10), f.v, f.exact && f.vExact ? k : k.map(num));
    $('#la-oneone').innerHTML = `no: v = ${vecHTML(f.v)} and v + ${vecHTML(f.kernel[0])} = ${vecHTML(other)} both land on ${vecHTML(f.Av)}`;
    $('#la-onto').innerHTML = 'no: points off the image line are never reached';
  } else { $('#la-oneone').textContent = 'no: every point lands on 0'; $('#la-onto').textContent = 'no: only 0 is reached'; }
  $('#la-sv').innerHTML = svHTML(f);
  $('#la-cond').innerHTML = condHTML(f);
  $('#la-inv').innerHTML = f.invertible ? `yes, A⁻¹ = ${matrixHTML(f.inverse, { label: 'A inverse', cls: 'la-matrix-inline' })}${f.exact ? '' : ' (approximate)'}` : 'no: a flattened plane cannot be unflattened';
  // the vector equation
  const [x, y] = f.v, [c1, c2] = f.cols;
  $('#la-eq').innerHTML = `<p>A·v = ${par(x)}·${vecHTML(c1)} + ${par(y)}·${vecHTML(c2)} = <b>${vecHTML(f.Av)}</b></p><p class="la-help">x times column 1, plus y times column 2.</p>`;
  const lk = [];
  for (const [path, text, p] of [['/linear-algebra/eigenvalues-eigenvectors/', 'Eigenvectors of A', { matrix: f.A, v: f.v }], ['/linear-algebra/fundamental-subspaces/', 'The four subspaces of A', { matrix: f.A }], ['/linear-algebra/composition-inverses/', 'Compose A with another matrix', { a: f.A }], ['/linear-algebra/row-reduction/', 'Row reduce A', { matrix: f.A }], ['/linear-algebra/singular-value-decomposition/', 'The singular value decomposition of A', { matrix: f.A }], ['/linear-algebra/determinants-volume/', 'The same map in space: determinants and volume', { matrix: f.exact ? [[f.A[0][0], f.A[0][1], Q.ZERO], [f.A[1][0], f.A[1][1], Q.ZERO], [Q.ZERO, Q.ZERO, Q.ONE]] : f.A }]]) {
    const href = link(path, p); if (href) lk.push(`<a href="${href}">${text}</a>`);
  }
  $('#la-links').innerHTML = lk.length ? `Open in another explorer: ${lk.join(' · ')}` : 'Links to the other explorers are offered for exact matrices only.';
  const mode = $('#la-mode');
  mode.hidden = f.exact;
  mode.textContent = f.exact ? '' : 'Some entries are approximations (marked ≈), such as cos 30°. Everything computed from them is approximate too and is marked ≈; "zero" means zero within rounding.';
}

const ordinal = (n) => (n === 2 ? 'second' : n === 3 ? 'third' : n + ((n % 100 >= 11 && n % 100 <= 13) ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'));
const kText = (f) => (f.kappa === Infinity ? '∞' : `≈ ${sci(f.kappa)}`);
function condWarning(f) {
  return `Ill-conditioned (condition number about ${sci(f.kappa)}): A is invertible${f.exact ? ', exactly' : ''}, but it squeezes one direction ${sci(f.kappa)} times more than another. An error of 0.1% in A or in b can then change A⁻¹ or the solution of A·x = b by up to about ${sci(Math.min(f.kappa * 0.1, 1e300))}%.${f.cond.level === 'severe' ? ` About ${Math.min(16, Math.round(f.cond.digitsLost))} of the 16 significant digits of double-precision arithmetic can be lost.` : ''}${f.cond.beyond ? ' The exact arithmetic on this page is not affected; any floating-point solver would be.' : ''}`;
}
function svHTML(f) {
  if (f.rank === 0 && f.exact) return 'both 0: every vector goes to 0';
  const [s1, s2] = f.sv.s;
  const dir = (w) => `(${w.map((x) => sci(x, 2)).join(', ')})`;
  if (f.exactlySingular) return `σ<sub>max</sub> ≈ ${sci(s1)} and σ<sub>min</sub> = 0: the unit circle becomes a segment of half-length σ<sub>max</sub>. Unit vectors are stretched most along ≈${dir(f.sv.v1)}; the direction ≈${dir(f.sv.v2)} is flattened to 0.`;
  if (!f.exact && f.cond.level === 'singular') return `σ<sub>max</sub> ≈ ${sci(s1)} and σ<sub>min</sub> ≈ ${sci(s2)}, which is at the level of rounding error: numerically, the unit circle is flattened to a segment along ≈${dir(f.sv.u1)}.`;
  return `σ<sub>max</sub> ≈ ${sci(s1)} and σ<sub>min</sub> ≈ ${sci(s2)}: the unit circle becomes an ellipse with these half-axes. Unit vectors are stretched most along ≈${dir(f.sv.v1)} and least along ≈${dir(f.sv.v2)}. Compression ratio σ<sub>min</sub> / σ<sub>max</sub> ≈ ${sci(s2 / s1)} (1 means every direction is stretched alike).`;
}
function condHTML(f) {
  if (f.rank === 0) return f.exact ? 'not defined: A is the zero matrix' : 'not defined: A is (numerically) the zero matrix';
  if (f.exactlySingular) return 'κ = ∞: A is singular (exactly), so there is no inverse to be sensitive';
  const lv = f.cond.level;
  const what = { well: 'well conditioned', moderate: 'moderately sensitive', ill: 'ill-conditioned', severe: 'severely ill-conditioned', singular: 'numerically singular' }[lv];
  return `κ = σ<sub>max</sub> / σ<sub>min</sub> ${f.kappa === Infinity ? '= ∞' : kText(f)}: ${what}.${lv === 'singular' ? ' Rounding error is as large as σ_min.' : ` Errors in A or b can be magnified up to about κ times in A⁻¹ and in the solution of A·x = b${f.cond.digitsLost >= 1 ? `; about ${Math.min(16, Math.round(f.cond.digitsLost))} significant digit${Math.round(f.cond.digitsLost) === 1 ? '' : 's'} can be lost` : ''}.`} A nonzero determinant guarantees an inverse exists; it does not say how sensitive that inverse is.`;
}

function describe(f) {
  const c = f.cols;
  const parts = [`A sends î to ${vecSpeech(c[0])} and ĵ to ${vecSpeech(c[1])}.`];
  if (f.rank === 2) parts.push(`Determinant ${numSpeech(f.det)}: areas are multiplied by ${numSpeech(isExact(f.det) ? f.det.abs() : Math.abs(f.det))}, orientation ${f.orientation > 0 ? 'kept' : 'reversed'}. The image is the whole plane.`);
  else if (f.rank === 1) parts.push(`Determinant 0: the plane is flattened onto the line through ${vecSpeech(f.image[0])}; the line through ${vecSpeech(f.kernel[0])} lands on 0.`);
  else parts.push('The zero matrix: every point lands on 0.');
  if (state.showV) parts.push(`v = ${vecSpeech(f.v)} lands on ${vecSpeech(f.Av)}.`);
  if (f.crowded) parts.push('The columns point in nearly the same direction.');
  if (f.rank === 2 && (f.cond.level === 'ill' || f.cond.level === 'severe')) parts.push(`Ill-conditioned, condition number ${kText(f).replace('≈', 'about ')}.`);
  return parts.join(' ');
}

// ------------------------------------------------------------------ updates

function update(byLearner = false, { announce = true } = {}) {
  facts = analyse();
  factsHTML(facts);
  draw();
  const text = describe(facts);
  $('#la-plane-desc').textContent = text;
  if (announce) live(text);
  checkInv({ A: facts.A, exact: facts.exact, det: facts.det, rank: facts.rank, F: facts.F }, byLearner);
}
function writeInputs() {
  for (const [id, i, j] of ENTRY) { const el = $('#' + id); el.value = state.src[i][j]; el.removeAttribute('aria-invalid'); }
  $('#la-entry-msg').textContent = '';
}
function setMatrix(texts, byLearner) {
  const vals = texts.map((r) => r.map((s) => readEntry(s, { allowApprox: true })));
  if (vals.flat().some((r) => !r.ok)) return false;
  state.A = vals.map((r) => r.map((x) => x.value)); state.src = texts.map((r) => r.slice());
  state.t = 1; $('#la-t').value = 100; tText();
  writeInputs(); update(byLearner);
  return true;
}

// entries typed by the learner
for (const [id, i, j] of ENTRY) {
  const el = $('#' + id);
  el.setAttribute('aria-describedby', 'la-entry-help la-entry-msg');
  el.addEventListener('input', () => {
    const r = readEntry(el.value, { allowApprox: true });
    if (!r.ok) { el.setAttribute('aria-invalid', 'true'); $('#la-entry-msg').textContent = `${el.previousElementSibling.textContent}: ${r.error}.`; return; }
    el.removeAttribute('aria-invalid');
    if (!$$('.la-entry[aria-invalid]').length) $('#la-entry-msg').textContent = '';
    state.A[i][j] = r.value; state.src[i][j] = el.value.trim();
    state.t = 1; $('#la-t').value = 100; tText();
    update(true);
  });
}
// presets do not count for investigations
for (const b of $$('[data-preset]')) b.addEventListener('click', () => setMatrix(PRESETS[b.dataset.preset], false));
// Reset (Milestone 2C): the identity, v = (2, 1), at the end of the animation
$('#la-reset').addEventListener('click', () => {
  state.v = [q(2), q(1)]; $('#la-vx').value = '2'; $('#la-vy').value = '1'; state.t = 1;
  setMatrix([['1', '0'], ['0', '1']], false); live('Back to the identity matrix.', true);
});
$('#la-rotate-go').addEventListener('click', () => {
  const r = readEntry($('#la-angle').value, { allowApprox: false });
  if (!r.ok) { $('#la-entry-msg').textContent = 'Angle: type a number of degrees, such as 30 or -45.'; return; }
  const deg = r.value;
  const k = deg.isInteger() ? Number(((deg.n % 360n) + 360n) % 360n) : null;
  const exact = { 0: [['1', '0'], ['0', '1']], 90: [['0', '-1'], ['1', '0']], 180: [['-1', '0'], ['0', '-1']], 270: [['0', '1'], ['-1', '0']] }[k];
  const a = deg.toInput();
  setMatrix(exact || [[`cos(${a}°)`, `-sin(${a}°)`], [`sin(${a}°)`, `cos(${a}°)`]], false);
});
// v
for (const [id, k] of [['la-vx', 0], ['la-vy', 1]]) {
  $('#' + id).addEventListener('input', (e) => {
    const r = readEntry(e.target.value, { allowApprox: true });
    if (!r.ok) { e.target.setAttribute('aria-invalid', 'true'); $('#la-v-msg').textContent = `v: ${r.error}.`; return; }
    e.target.removeAttribute('aria-invalid'); $('#la-v-msg').textContent = '';
    state.v[k] = r.value; update(true);
  });
}

// ------------------------------------------------------------------ handles

const snapQ = (x) => q(Math.round(x * state.snap), state.snap);
const snapP = (p) => p.map((x) => Math.round(x * state.snap) / state.snap);
function colHandle(k, cls, name) {
  return addHandle(P, svg, {
    cls, get: () => (state.t === 1 ? [num(state.A[0][k]), num(state.A[1][k])] : null),
    label: (p) => `${name}, now at (${numSpeech(state.A[0][k])}, ${numSpeech(state.A[1][k])}). Drag it, or use the arrow keys (Shift for bigger steps).`,
    snap: snapP, keyStep: (shift) => (shift ? 1 : 1 / state.snap),
    set: (p, how) => {
      if (how !== 'end') {
        state.A[0][k] = snapQ(p[0]); state.A[1][k] = snapQ(p[1]);
        state.src[0][k] = state.A[0][k].toInput(); state.src[1][k] = state.A[1][k].toInput();
        writeInputs();
      }
      update(true, { announce: how !== 'drag' });
    },
  });
}
const handles = [
  colHandle(0, 'la-h-c1', 'Tip of column 1, where î lands'),
  colHandle(1, 'la-h-c2', 'Tip of column 2, where ĵ lands'),
  addHandle(P, svg, {
    cls: 'la-h-v', get: () => (state.showV && state.t === 1 ? state.v.map(num) : null),
    label: () => `Tip of the vector v, now at ${vecSpeech(state.v)}. Drag it, or use the arrow keys.`,
    snap: snapP, keyStep: (shift) => (shift ? 1 : 1 / state.snap),
    set: (p, how) => {
      if (how !== 'end') { state.v = [snapQ(p[0]), snapQ(p[1])]; $('#la-vx').value = state.v[0].toInput(); $('#la-vy').value = state.v[1].toInput(); }
      update(true, { announce: how !== 'drag' });
    },
  }),
];

// ------------------------------------------------------------------ view controls

$('#la-show-orig').addEventListener('change', (e) => { state.showOrig = e.target.checked; draw(); });
$('#la-show-v').addEventListener('change', (e) => { state.showV = e.target.checked; update(false, { announce: false }); });
$('#la-shape').addEventListener('change', (e) => { state.shape = e.target.value; update(false, { announce: false }); });
$('#la-snap').addEventListener('change', (e) => { state.snap = Number(e.target.value); });
const RANGES = [2, 3, 5, 8, 12];
function zoom(dir) { const i = Math.max(0, Math.min(RANGES.length - 1, RANGES.indexOf(state.range) + dir)); state.range = P.R = RANGES[i]; draw(); $('#la-zoom-in').disabled = i === 0; $('#la-zoom-out').disabled = i === RANGES.length - 1; }
$('#la-zoom-in').addEventListener('click', () => zoom(-1));
$('#la-zoom-out').addEventListener('click', () => zoom(1));
function tText() { const p = Math.round(state.t * 100); $('#la-t').setAttribute('aria-valuetext', p === 100 ? '100%: the full transformation' : p === 0 ? '0%: the plane before A' : `${p}% of the way from x to A·x`); }
$('#la-t').addEventListener('input', (e) => { state.t = Number(e.target.value) / 100; tText(); draw(); });
let anim = null;
$('#la-play').addEventListener('click', () => {
  cancelAnimationFrame(anim);
  if (reduceMotion()) { state.t = 1; $('#la-t').value = 100; tText(); draw(); return; }
  const t0 = performance.now(), dur = 1400;
  const step = (now) => {
    const u = Math.min(1, (now - t0) / dur);
    state.t = u < 1 ? (1 - Math.cos(Math.PI * u)) / 2 : 1;
    $('#la-t').value = Math.round(state.t * 100); tText(); draw();
    if (u < 1) anim = requestAnimationFrame(step);
  };
  state.t = 0; draw(); anim = requestAnimationFrame(step);
});

// ------------------------------------------------------------------ investigations

const isQ = (f, x, v) => (f.exact ? x.eq(q(v[0], v[1] || 1)) : Math.abs(num(x) - v[0] / (v[1] || 1)) < 1e-9);
const INV = [
  { id: 'rotate-quarter', title: 'A quarter turn', when: (s) => isQ(s, s.A[0][0], [0]) && isQ(s, s.A[0][1], [-1]) && isQ(s, s.A[1][0], [1]) && isQ(s, s.A[1][1], [0]) },
  { id: 'double-flip', title: 'Double and flip', when: (s) => s.rank === 2 && isQ(s, s.det, [-2]) },
  { id: 'keep-area', title: 'Same area, new shape', when: (s) => {
    if (s.rank !== 2 || !isQ(s, s.det, [1])) return false;
    const [[a, b], [c, d]] = s.A.map((r) => r.map(num));
    return Math.abs(a * b + c * d) > 1e-9 || Math.abs(a * a + c * c - 1) > 1e-9;   // not a rotation: columns not orthonormal
  } },
  { id: 'flatten-line', title: 'Flatten to a line', when: (s) => s.rank === 1 },
  { id: 'kernel-diagonal', title: 'A chosen kernel', when: (s) => s.rank === 1 && Math.abs(num(s.A[0][0]) + num(s.A[0][1])) < 1e-12 && Math.abs(num(s.A[1][0]) + num(s.A[1][1])) < 1e-12 },
];

// ------------------------------------------------------------------ start

// A matrix (and v) passed in the address by another explorer: #matrix=a,b;c,d&v=x,y (plain numbers only).
function fromHash() {
  const hm = readHash(); if (!hm.has('matrix')) return false;
  const r = decodeMatrix(hm.get('matrix'), { rows: 2, cols: 2 });
  if (!r.ok) { $('#la-entry-msg').textContent = 'The matrix in the link could not be read (a 2 × 2 matrix of exact numbers).'; return false; }
  state.A = r.M; state.src = r.M.map((row) => row.map((x) => x.toInput())); writeInputs();
  if (hm.has('v')) { const v = decodeVector(hm.get('v'), 2); if (v.ok) { state.v = v.v; $('#la-vx').value = v.v[0].toInput(); $('#la-vy').value = v.v[1].toInput(); } }
  return true;
}
fromHash();
addEventListener('hashchange', () => { if (fromHash()) update(false); });
update(false, { announce: false });
document.documentElement.classList.add('la-ready');   // releases the space la.css held for the first render
labProgress('matrix-transformations').then((p) => {
  progress = p; p.visit();
  checkInv = investigations(document, INV, p, live);
});
window.__la = { state, analyse: () => facts, setMatrix, update };
collapseOnPhones();
expandable(document.querySelector('.la-figure'));
