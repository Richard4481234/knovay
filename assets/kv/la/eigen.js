// Eigenvalues and eigenvectors (Linearia, Milestone 2C; the second flagship). Built on the matrix transformation
// drawing system (plane.js): drag where î and ĵ land, move or turn a vector v, and watch whether A·v stays on the
// line through v. All facts come from eig2.js: exact (rational or written with a square root) when the entries are
// exact, approximate and marked ≈ otherwise, with residuals for every approximate eigenvector.

import { Q } from './rational.js';
import * as L from './linalg.js';
import { eig2, symText, residual, symHTML } from './eig2.js';
import { sci } from './numeric.js';
import { createPlane, gridMarkup, tickMarkup, imageGridMarkup, arrowMarkup, polylineMarkup, labelMarkup, lineMarkup, addHandle } from './plane.js';
import { $, $$, readEntry, numText, numHTML, numSpeech, isExact, announcer, reduceMotion, labProgress, investigations, collapseOnPhones, expandable } from './ui.js';
import { readHash, decodeMatrix, decodeVector, link } from './share.js';

const q = (n, d = 1) => Q.of(n, d);
const ENTRY = [['la-a', 0, 0], ['la-b', 0, 1], ['la-c', 1, 0], ['la-d', 1, 1]];
const num = (x) => (isExact(x) ? x.toNumber() : x);
const asInput = (x) => (isExact(x) ? x.toInput() : String(+x.toFixed(6)));
const vecHTML = (v) => `(${v.map((x) => numHTML(x)).join(', ')})`;
const vecText = (v) => `(${v.map((x) => numText(x)).join(', ')})`;
const vecSpeech = (v) => `(${v.map(numSpeech).join(', ')})`;
const RANGES = [2, 3, 5, 8, 12];
const deg = (r) => (r * 180) / Math.PI;

const PRESETS = {
  symmetric: [['2', '1'], ['1', '2']], diagonal: [['2', '0'], ['0', '1/2']], posneg: [['1', '2'], ['2', '1']], golden: [['2', '1'], ['1', '1']],
  reflection: [['0', '1'], ['1', '0']], projection: [['1', '0'], ['0', '0']], shear: [['1', '1'], ['0', '1']], jordan: [['2', '1'], ['0', '2']],
  scalar: [['3', '0'], ['0', '3']], near: [['2', '1'], ['1/10000', '2']], rot90: [['0', '-1'], ['1', '0']],
  rot30: [['cos(30°)', '-sin(30°)'], ['sin(30°)', 'cos(30°)']], identity: [['1', '0'], ['0', '1']], zero: [['0', '0'], ['0', '0']],
};
const st = { A: null, src: PRESETS.symmetric.map((r) => r.slice()), v: [q(1), q(1, 2)], mode: 'free', range: 3, showGrid: false, showEig: true, origin: 'preset' };
let facts = null, progress = null, checkInv = () => {}, sweeping = null;
const svg = $('#la-plane');
const P = createPlane(svg, { range: st.range, layers: ['grid0', 'grid1', 'fill', 'lines', 'vectors', 'labels'] });
const live = announcer($('#la-live'));

// ------------------------------------------------------------------ analysis

function analyse() {
  const exact = st.A.flat().every(isExact);
  const F = exact ? L.EXACT : L.approxFor(st.A.map((r) => r.map(num)));
  const A = exact ? st.A : st.A.map((r) => r.map(num));
  const e = eig2(F, A);
  const vExact = exact && st.v.every(isExact);
  const FV = vExact ? L.EXACT : L.approx(0);
  const Av = L.mvec(FV, vExact ? A : A.map((r) => r.map(num)), vExact ? st.v : st.v.map(num));
  const vn = st.v.map(num), avn = Av.map(num);
  const cross = vn[0] * avn[1] - vn[1] * avn[0], dotp = vn[0] * avn[0] + vn[1] * avn[1];
  const angle = deg(Math.atan2(Math.abs(cross), dotp));          // 0 .. 180
  const lineAngle = Math.min(angle, 180 - angle);                  // angle between A·v and the line of v
  const vv = vn[0] * vn[0] + vn[1] * vn[1];
  let lamHat, parallel, exactParallel = false;
  if (vExact) {
    const cr = st.v[0].mul(Av[1]).sub(st.v[1].mul(Av[0]));
    exactParallel = cr.isZero(); parallel = exactParallel;
    lamHat = st.v[0].mul(Av[0]).add(st.v[1].mul(Av[1])).div(st.v[0].mul(st.v[0]).add(st.v[1].mul(st.v[1])));
  } else {
    lamHat = dotp / vv;
    parallel = Math.hypot(...avn) === 0 || lineAngle < 0.5;      // a learner's eye: within half a degree
  }
  const res = residual(A.map((r) => r.map(num)), num(lamHat), vn);
  return { exact, F, A, e, v: st.v, Av, vExact, angle, lineAngle, lamHat, parallel, exactParallel, res, cols: [[A[0][0], A[1][0]], [A[0][1], A[1][1]]] };
}

// ------------------------------------------------------------------ text

function term(c, sym, first = false) {   // "− 4λ", "+ 3"
  const x = isExact(c) ? c : c;
  const neg = isExact(x) ? x.sign() < 0 : x < 0, z = isExact(x) ? x.isZero() : x === 0;
  if (z) return '';
  const abs = isExact(x) ? x.abs() : Math.abs(x);
  const one = isExact(abs) ? abs.isOne() : false;
  return `${neg ? ' − ' : first ? '' : ' + '}${sym && one ? '' : numHTML(abs)}${sym}`;
}
const polyHTML = (e) => `p(λ) = det(A − λI) = λ²${term(e.poly[1], 'λ')}${term(e.poly[2], '')}`;
function valText(v, i, e) {
  if (v.q) return numHTML(v.q);
  if (v.sym) return `${symHTML(v.sym.p, v.sym.q, v.sym.f, { pm: v.sym.pm, complex: !!v.sym.complex })}${e && e.radicalComplete === false ? ' (simplified as far as checked: no square of a prime below one million is left under the root)' : ''} ≈ ${v.im !== undefined ? `${sci(v.num)} ${v.im < 0 ? '−' : '+'} ${sci(Math.abs(v.im))}i` : sci(v.num)}`;
  return v.im !== undefined ? `≈ ${sci(v.num)} ${v.im < 0 ? '−' : '+'} ${sci(Math.abs(v.im))}i` : `≈ ${sci(v.num)}`;
}
function symComp(z, f) { // u + w√f
  if (z.w.isZero()) return numHTML(z.u);
  return symText(z.u, z.w.abs(), f, { pm: z.w.sign() < 0 ? '−' : '+' });
}
function vecsHTML(f) {
  const e = f.e;
  if (e.kind === 'complex') return 'none in ℝ²: the eigenvalues are not real, so no real λ and no nonzero real v satisfy A·v = λv. As v turns round the circle, A·v never lies on the line of v.';
  if (e.kind === 'repeated' && e.geo[0] === 2) return `every nonzero vector: A = ${valText(e.values[0])}·I, so the eigenspace is the whole plane${e.note ? ` (${e.note})` : ''}`;
  const lam = (i) => e.values[Math.min(i, e.values.length - 1)];
  return e.spaces.map((sp, i) => {
    const l = lam(i), ln = l.num;
    const what = Math.abs(ln) === 0 || (l.q && l.q.isZero()) ? ' (A sends these to 0: they are the kernel)' : ln < 0 ? ' (A reverses their direction)' : '';
    let v;
    if (sp.kind === 'exact') v = vecHTML(sp.basis[0]);
    else if (sp.kind === 'symbolic') v = `(${sp.basis[0].map((z) => symComp(z, sp.f)).join(', ')}) ≈ (${sp.approx[0].map((x) => sci(x)).join(', ')})`;
    else v = `≈ (${sp.basis[0].map((x) => sci(x)).join(', ')}), residual ≈ ${sci(sp.residual, 2)}`;
    return `<span class="la-eigline">for λ = ${valText(l)}: the line through 0 and ${v}${what}</span>`;
  }).join('') + (e.note ? `<span class="la-help">${e.note}</span>` : '');
}
function multHTML(f) {
  const e = f.e;
  if (e.kind === 'complex') return 'each complex eigenvalue has algebraic multiplicity 1; neither has a real eigenvector';
  if (e.kind === 'repeated') return `λ = ${valText(e.values[0])}: algebraic multiplicity 2 (a double root), geometric multiplicity ${e.geo[0]} (the eigenspace is ${e.geo[0] === 2 ? 'the whole plane' : 'a line'})${e.defective ? ': A is defective' : ''}`;
  return e.values.map((v) => `λ = ${valText(v)}: algebraic 1, geometric 1`).join('; ');
}
function diagHTML(f) {
  const e = f.e;
  if (e.kind === 'distinct') return 'yes, over ℝ: two independent eigenvectors, so A = PDP⁻¹ with D diagonal';
  if (e.kind === 'repeated' && e.geo[0] === 2) return 'yes: A is already diagonal (a multiple of I)';
  if (e.defective) return 'no, not even over ℂ: there is only one line of eigenvectors, so there is no basis of them';
  return 'not over ℝ (no real eigenvectors); over ℂ, yes, since the two complex eigenvalues are different';
}
function vfactHTML(f) {
  const lam = f.vExact ? numHTML(f.lamHat) : `≈ ${sci(f.lamHat)}`;
  if (f.exactParallel) return `A·v = ${vecHTML(f.Av)} = ${lam}·v: <b>v is an eigenvector</b>, with eigenvalue ${lam}${num(f.lamHat) < 0 ? ', and A reverses its direction' : num(f.lamHat) === 0 ? ', and A sends it to 0' : ''}.`;
  const base = `A·v = ${vecHTML(f.Av)}. The angle between A·v and the line through v is ${f.lineAngle < 0.05 ? 'less than 0.05°' : `about ${f.lineAngle.toFixed(1)}°`}.`;
  if (f.parallel) return `${base} <b>A·v lies on the line of v</b> to within half a degree (v is approximate here): the nearest multiple is λ ≈ ${sci(num(f.lamHat))}, residual ≈ ${sci(f.res, 2)}.`;
  return `${base} The nearest multiple of v is λ̂ = (v·A·v)/(v·v) = ${lam}, and ‖A·v − λ̂v‖ relative to the sizes involved is ≈ ${sci(f.res, 2)}: v is not an eigenvector.`;
}

// ------------------------------------------------------------------ drawing

const CIRCLE = Array.from({ length: 145 }, (_, i) => [Math.cos((i / 144) * 2 * Math.PI), Math.sin((i / 144) * 2 * Math.PI)]);
const realDirs = (e) => (e.kind === 'complex' || (e.kind === 'repeated' && e.geo[0] === 2) ? [] : e.spaces.map((sp, i) => {
  const d = sp.kind === 'exact' ? sp.basis[0].map(num) : sp.kind === 'symbolic' ? sp.approx[0] : sp.basis[0];
  const n = Math.hypot(...d); return { u: d.map((x) => x / n), lam: e.values[Math.min(i, e.values.length - 1)] };
}));
function draw() {
  const f = facts; if (!f) return;
  const a1 = f.cols[0].map(num), a2 = f.cols[1].map(num);
  P.set('grid0', gridMarkup(P, { cls: 'la-grid' }) + tickMarkup(P, P.R > 6 ? 2 : 1));
  P.set('grid1', st.showGrid ? imageGridMarkup(P, a1, a2, { rank: L.rankAny(f.exact, f.exact ? f.A : f.A.map((r) => r.map(num))), cls: 'la-tgrid la-tgrid-soft' }).markup : '');
  const fill = [], lines = [], vec = [], lab = [];
  const dirs = realDirs(f.e);
  if (st.mode === 'circle') {
    fill.push(polylineMarkup(P, CIRCLE, 'la-unit'));
    fill.push(polylineMarkup(P, CIRCLE.map(([x, y]) => [a1[0] * x + a2[0] * y, a1[1] * x + a2[1] * y]), 'la-ellipse'));
  }
  if (st.showEig) {
    for (const { u, lam } of dirs) {
      lines.push(lineMarkup(P, [0, 0], u, 'la-eig-line'));
      const l = lam.num, edge = Math.min(P.R * 0.86, P.R - 0.3);
      lab.push(labelMarkup(P, u.map((c) => c * edge), lam.q ? `λ = ${numText(lam.q)}` : `λ ≈ ${sci(l, 3)}`, 'la-label la-label-eig', u));
      if (Math.abs(l) > 1e-12) vec.push(arrowMarkup(P, [0, 0], u.map((c) => c * l), 'la-arrow la-eig', { head: 11, width: 6 }));
      vec.push(`<circle class="la-eig-tick" cx="${P.x(u[0])}" cy="${P.y(u[1])}" r="4"/>`);
      if (st.mode === 'circle') for (const s of [1, -1]) lines.push(`<circle class="la-eig-mark" cx="${P.x(s * u[0])}" cy="${P.y(s * u[1])}" r="7"/>`);
    }
    if (f.e.kind === 'repeated' && f.e.geo[0] === 2) lab.push(`<text class="la-label la-label-eig" x="14" y="26">every direction is an eigenvector direction</text>`);
    if (f.e.kind === 'complex') lab.push(`<text class="la-label la-label-kernel" x="14" y="26">no real eigenvector directions</text>`);
  }
  // the columns, thin
  vec.push(arrowMarkup(P, [0, 0], a1, 'la-arrow la-c1 la-thin', { head: 10, width: 5 }), arrowMarkup(P, [0, 0], a2, 'la-arrow la-c2 la-thin', { head: 10, width: 5 }));
  // v, its line, and A·v
  const vn = f.v.map(num), avn = f.Av.map(num);
  lines.push(lineMarkup(P, [0, 0], vn, `la-vline${f.parallel ? ' is-eig' : ''}`));
  vec.push(arrowMarkup(P, [0, 0], avn, `la-arrow la-sum${f.parallel ? ' is-eig' : ''}`), arrowMarkup(P, [0, 0], vn, 'la-arrow la-v'));
  lab.push(labelMarkup(P, vn, 'v', 'la-label la-label-v', vn), labelMarkup(P, avn, 'A·v', 'la-label la-label-sum', avn[0] || avn[1] ? avn : [1, -1]));
  P.set('fill', fill.join('')); P.set('lines', lines.join('')); P.set('vectors', vec.join('')); P.set('labels', lab.join(''));
  handles.forEach((hd) => hd.place());
}

// ------------------------------------------------------------------ readouts

function factsHTML(f) {
  const e = f.e;
  $('#la-poly').innerHTML = polyHTML(e) + `<span class="la-help">trace ${numHTML(e.t)}, determinant ${numHTML(e.D)}</span>`;
  const sign = isExact(e.disc) ? e.disc.sign() : (e.kind === 'repeated' ? 0 : Math.sign(e.disc));
  $('#la-disc').innerHTML = `Δ = (a − d)² + 4bc = ${numHTML(e.disc)}: ${sign > 0 ? 'positive, so two different real eigenvalues' : sign === 0 ? (e.exact ? 'zero, so one repeated eigenvalue' : 'zero to within rounding, so (numerically) one repeated eigenvalue') : 'negative, so two complex eigenvalues and no real eigenvectors'}`;
  $('#la-vals').innerHTML = e.kind === 'repeated' ? `λ = ${valText(e.values[0])}, twice` : e.values.map((v, i) => `λ${['₁', '₂'][i]} = ${valText(v)}`).join(' and ') + (e.exact && e.kind === 'distinct' && !e.values[0].q ? '<span class="la-help">Irrational, though every entry of A is rational: written exactly with a square root, and as a decimal.</span>' : '');
  $('#la-vecs').innerHTML = vecsHTML(f);
  $('#la-mult').innerHTML = multHTML(f);
  $('#la-diag').innerHTML = diagHTML(f);
  $('#la-vfact').innerHTML = `v = ${vecHTML(f.v)}. ${vfactHTML(f)}`;
  const status = $('#la-status');
  status.className = 'la-status' + (f.parallel ? ' is-eig' : '');
  status.textContent = f.parallel ? `A·v is on the line of v: λ ${f.vExact ? '= ' + numText(f.lamHat) : '≈ ' + sci(num(f.lamHat))}${num(f.lamHat) < 0 ? ' (direction reversed)' : num(f.lamHat) === 0 ? ' (sent to 0)' : ''}` : `A·v is ${f.lineAngle.toFixed(1)}° off the line of v`;
  const mode = $('#la-mode');
  mode.hidden = f.exact; mode.textContent = f.exact ? '' : 'Some entries are approximations (marked ≈), such as cos 30°: the eigenvalues and eigenvectors are computed in double precision and marked ≈, each eigenvector with its residual.';
  const lk = [];
  for (const [path, text] of [['/linear-algebra/change-of-basis/', 'Diagonalize A in the change of basis explorer'], ['/linear-algebra/matrix-transformations/', 'See A as a transformation'], ['/linear-algebra/fundamental-subspaces/', 'Subspaces of A']]) {
    const href = link(path, path.includes('transformations') ? { matrix: f.A, v: f.v } : { matrix: f.A }); if (href) lk.push(`<a href="${href}">${text}</a>`);
  }
  $('#la-links').innerHTML = lk.length ? `Open in another explorer: ${lk.join(' · ')}` : 'Links to the other explorers are offered for exact matrices only.';
}
function describe(f) {
  const e = f.e, parts = [`A sends î to ${vecSpeech(f.cols[0])} and ĵ to ${vecSpeech(f.cols[1])}.`];
  if (e.kind === 'complex') parts.push('No real eigenvalues: no line through 0 is kept.');
  else if (e.kind === 'repeated' && e.geo[0] === 2) parts.push(`Every vector is an eigenvector with eigenvalue ${numSpeech(e.values[0].q ?? e.values[0].num)}.`);
  else parts.push(realDirs(e).map(({ u, lam }) => `The line in direction (${u.map((x) => x.toFixed(2)).join(', ')}) is kept, stretched by ${lam.q ? numSpeech(lam.q) : 'about ' + lam.num.toFixed(3)}.`).join(' '));
  parts.push(`v = ${vecSpeech(f.v)}, A·v = ${vecSpeech(f.Av)}, ${f.parallel ? 'on the line of v.' : `${Math.round(f.lineAngle)} degrees off the line of v.`}`);
  return parts.join(' ');
}

// ------------------------------------------------------------------ updates

function update(byLearner = false, how = 'set') {
  facts = analyse();
  factsHTML(facts);
  draw();
  const text = describe(facts);
  $('#la-plane-desc').textContent = text;
  const th = ((deg(Math.atan2(num(facts.v[1]), num(facts.v[0]))) % 360) + 360) % 360;
  $('#la-theta').value = String(Math.round(th) % 360); $('#la-theta').setAttribute('aria-valuetext', `${Math.round(th)} degrees${facts.parallel ? ', A·v on the line of v' : ''}`);
  // short announcements while dragging or sweeping, the full description otherwise
  if (how === 'drag' || how === 'sweep') live(facts.parallel ? `On an eigenvector line, λ about ${num(facts.lamHat).toFixed(2)}` : '');
  else if (byLearner) live(text);
  checkInv(facts, byLearner);
}
function readMatrix(byLearner) {
  const vals = [], msg = $('#la-entry-msg'); msg.textContent = '';
  for (const [id, i, j] of ENTRY) {
    const r = readEntry($('#' + id).value, { allowApprox: true });
    $('#' + id).setAttribute('aria-invalid', String(!r.ok));
    if (!r.ok) { msg.textContent = `Row ${i + 1}, column ${j + 1}: ${r.error}. The matrix keeps its last valid value.`; return false; }
    vals.push(r.value);
  }
  st.A = [[vals[0], vals[1]], [vals[2], vals[3]]];
  if (byLearner) st.origin = 'learner';
  update(byLearner);
  return true;
}
function readV(byLearner) {
  const msg = $('#la-v-msg'); msg.textContent = '';
  const r = ['la-vx', 'la-vy'].map((id) => readEntry($('#' + id).value, { allowApprox: true }));
  if (r.some((x) => !x.ok)) { msg.textContent = r.find((x) => !x.ok).error; return; }
  const v = r.map((x) => x.value);
  if (v.every((x) => num(x) === 0)) { msg.textContent = 'The zero vector is never an eigenvector: A·0 = 0 = λ·0 for every λ, which says nothing. v keeps its last value.'; ['la-vx', 'la-vy'].forEach((id) => $('#' + id).setAttribute('aria-invalid', 'true')); return; }
  ['la-vx', 'la-vy'].forEach((id) => $('#' + id).setAttribute('aria-invalid', 'false'));
  st.v = v; update(byLearner);
}
function setEntries(src) { ENTRY.forEach(([id, i, j]) => { $('#' + id).value = src[i][j]; }); }
function setV(v, how) { st.v = v; $('#la-vx').value = asInput(v[0]); $('#la-vy').value = asInput(v[1]); $('#la-v-msg').textContent = ''; update(true, how); }
function setMode(mode) {
  st.mode = mode;
  $('#la-mode-free').setAttribute('aria-pressed', String(mode === 'free')); $('#la-mode-circle').setAttribute('aria-pressed', String(mode === 'circle'));
  if (mode === 'circle') { const n = Math.hypot(...st.v.map(num)); setV(st.v.map((x) => num(x) / n), 'set'); } else update(false);
}
function turnTo(thetaDeg, how = 'set') {
  const t = (thetaDeg * Math.PI) / 180, len = st.mode === 'circle' ? 1 : Math.hypot(...st.v.map(num));
  const c = Math.cos(t), s = Math.sin(t), r = (x) => (Math.abs(x) < 1e-12 ? 0 : x);
  // multiples of 90° keep v exact (when its length is exact)
  const k = ((Math.round(thetaDeg) % 360) + 360) % 360;
  if (st.mode === 'free' && thetaDeg === Math.round(thetaDeg) && k % 90 === 0) { const L0 = st.v.map(num); const ex = st.v.every(isExact) && (L0[0] === 0 || L0[1] === 0) ? q(Math.round(len * 1e6), 1e6) : null; if (ex) { setV([[ex, q(0)], [q(0), ex], [ex.neg(), q(0)], [q(0), ex.neg()]][k / 90], how); return; } }
  setV([r(len * c), r(len * s)], how);
}

// ------------------------------------------------------------------ handles

const snap = (x) => q(Math.round(x * 10), 10);
const handles = [
  addHandle(P, svg, { cls: 'la-h-c1', label: (p) => `Column 1, where î lands: (${p.map((x) => x.toFixed(1)).join(', ')}). Arrow keys move it.`, get: () => (facts ? facts.cols[0].map(num) : null),
    set: (p, how) => { st.src[0][0] = p[0].toInput(); st.src[1][0] = p[1].toInput(); setEntries(st.src); readMatrixAs(how); }, snap: (p) => p.map(snap), keyStep: (s) => (s ? 1 : 0.1) }),
  addHandle(P, svg, { cls: 'la-h-c2', label: (p) => `Column 2, where ĵ lands: (${p.map((x) => x.toFixed(1)).join(', ')}). Arrow keys move it.`, get: () => (facts ? facts.cols[1].map(num) : null),
    set: (p, how) => { st.src[0][1] = p[0].toInput(); st.src[1][1] = p[1].toInput(); setEntries(st.src); readMatrixAs(how); }, snap: (p) => p.map(snap), keyStep: (s) => (s ? 1 : 0.1) }),
  addHandle(P, svg, { cls: 'la-h-v', label: (p) => `Vector v: (${p.map((x) => x.toFixed(2)).join(', ')}). Arrow keys ${st.mode === 'circle' ? 'turn it round the unit circle' : 'move it'}.`, get: () => (facts ? st.v.map(num) : null),
    set: (p, how) => {
      if (st.mode === 'circle') { const pn = p.map((x) => (isExact(x) ? x.toNumber() : x)), n = Math.hypot(...pn); if (n > 0) setV(pn.map((x) => x / n), how); return; }
      if (p.every((x) => x.isZero())) { $('#la-v-msg').textContent = 'The zero vector is never an eigenvector, so v cannot be 0.'; return; }
      setV(p, how);
    },
    snap: (p) => (st.mode === 'circle' ? p : p.map(snap)),
    keyStep: (s) => (s ? 1 : 0.1) }),
];
// in circle mode, arrow keys on v turn it by 1° (Shift: 10°)
handles[2].el.addEventListener('keydown', (e) => {
  if (st.mode !== 'circle' || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
  e.stopImmediatePropagation(); e.preventDefault();
  const d = (e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 10 : 1);
  turnTo(+$('#la-theta').value + d, 'key');
}, { capture: true });
function readMatrixAs(how) {
  const vals = ENTRY.map(([id]) => readEntry($('#' + id).value, { allowApprox: true }).value);
  st.A = [[vals[0], vals[1]], [vals[2], vals[3]]]; st.origin = 'learner';
  update(true, how);
}

// ------------------------------------------------------------------ controls

for (const [id] of ENTRY) $('#' + id).addEventListener('input', (e) => { const [, i, j] = ENTRY.find(([x]) => x === id); st.src[i][j] = e.target.value; readMatrix(true); });
for (const id of ['la-vx', 'la-vy']) $('#' + id).addEventListener('input', () => readV(true));
for (const b of $$('[data-preset]')) b.addEventListener('click', () => { st.src = PRESETS[b.dataset.preset].map((r) => r.slice()); st.origin = 'preset'; setEntries(st.src); readMatrix(false); });
$('#la-reset').addEventListener('click', () => { st.src = PRESETS.symmetric.map((r) => r.slice()); st.origin = 'preset'; setEntries(st.src); st.v = [q(1), q(1, 2)]; $('#la-vx').value = '1'; $('#la-vy').value = '1/2'; setMode('free'); readMatrix(false); });
$('#la-mode-free').addEventListener('click', () => setMode('free'));
$('#la-mode-circle').addEventListener('click', () => setMode('circle'));
$('#la-show-grid').addEventListener('change', (e) => { st.showGrid = e.target.checked; draw(); });
$('#la-show-eig').addEventListener('change', (e) => { st.showEig = e.target.checked; draw(); });
$('#la-theta').addEventListener('input', (e) => turnTo(+e.target.value, 'drag'));
$('#la-theta').addEventListener('change', (e) => turnTo(+e.target.value, 'key'));
$('#la-rot-m').addEventListener('click', () => turnTo(+$('#la-theta').value - 1, 'key'));
$('#la-rot-p').addEventListener('click', () => turnTo(+$('#la-theta').value + 1, 'key'));
function zoom(dir) { const i = Math.max(0, Math.min(RANGES.length - 1, RANGES.indexOf(st.range) + dir)); st.range = P.R = RANGES[i]; draw(); $('#la-zoom-in').disabled = i === 0; $('#la-zoom-out').disabled = i === RANGES.length - 1; }
$('#la-zoom-in').addEventListener('click', () => zoom(-1)); $('#la-zoom-out').addEventListener('click', () => zoom(1));
// sweep: turn v once round the circle (with reduced motion, jump to the next eigenvector direction instead)
const sweepBtn = $('#la-sweep');
if (reduceMotion()) sweepBtn.textContent = 'Jump to the next eigenvector direction';
sweepBtn.addEventListener('click', () => {
  if (reduceMotion()) {
    const dirs = realDirs(facts.e).flatMap(({ u }) => [u, u.map((x) => -x)]).map((u) => ((deg(Math.atan2(u[1], u[0])) % 360) + 360) % 360).sort((a, b) => a - b);
    if (!dirs.length) { live('This matrix has no real eigenvector directions.', true); return; }
    const now = +$('#la-theta').value, next = dirs.find((d) => d > now + 0.5) ?? dirs[0];
    turnTo(next, 'key'); return;
  }
  if (sweeping) { cancelAnimationFrame(sweeping); sweeping = null; sweepBtn.textContent = 'Sweep v around the circle'; return; }
  if (st.mode !== 'circle') setMode('circle');
  const start = performance.now(), th0 = +$('#la-theta').value;
  sweepBtn.textContent = 'Stop the sweep';
  const step = (now) => {
    const t = (now - start) / 8000;
    turnTo((th0 + 360 * Math.min(1, t)) % 360, 'sweep');
    if (t < 1) sweeping = requestAnimationFrame(step); else { sweeping = null; sweepBtn.textContent = 'Sweep v around the circle'; }
  };
  sweeping = requestAnimationFrame(step);
});

// ------------------------------------------------------------------ investigations

const isPreset = (A) => Object.values(PRESETS).some((p) => p.every((r, i) => r.every((t, j) => { const x = readEntry(t, { allowApprox: true }).value; return Math.abs(num(x) - num(A[i][j])) < 1e-12; })));
const INV = [
  { id: 'find-direction', title: 'Find an invariant line', when: (f) => f.parallel && f.e.kind !== 'complex' && !(f.e.kind === 'repeated' && f.e.geo[0] === 2) && Math.hypot(...f.Av.map(num)) > 0 },
  { id: 'negative', title: 'Turn around', when: (f) => f.parallel && num(f.lamHat) < 0 },
  { id: 'zero-eig', title: 'Sent to zero', when: (f) => f.A.flat().some((x) => num(x) !== 0) && f.e.kind !== 'complex' && f.e.values.some((v) => (v.q ? v.q.isZero() : Math.abs(v.num) <= 1e-12 * Math.hypot(...f.A.flat().map(num)))) },
  { id: 'no-real', title: 'No real direction', when: (f) => f.e.kind === 'complex' && st.origin === 'learner' && !isPreset(f.A) },
  { id: 'defective', title: 'One line only', when: (f) => f.e.defective && st.origin === 'learner' && !isPreset(f.A) },
];

// ------------------------------------------------------------------ start

function fromHash() {
  const hm = readHash(); if (!hm.has('matrix')) return false;
  const r = decodeMatrix(hm.get('matrix'), { rows: 2, cols: 2 });
  if (!r.ok) { $('#la-entry-msg').textContent = 'The matrix in the link could not be read (a 2 × 2 matrix of exact numbers); showing an example instead.'; return false; }
  st.src = r.M.map((row) => row.map((x) => x.toInput())); st.origin = 'link';
  if (hm.has('v')) { const v = decodeVector(hm.get('v'), 2); if (v.ok && !v.v.every((x) => x.isZero())) { st.v = v.v; $('#la-vx').value = v.v[0].toInput(); $('#la-vy').value = v.v[1].toInput(); } }
  return true;
}
fromHash();
setEntries(st.src);
readMatrix(false);
document.documentElement.classList.add('la-ready');
addEventListener('hashchange', () => { if (fromHash()) { setEntries(st.src); readMatrix(false); } });
labProgress('eigenvalues-eigenvectors').then((p) => { progress = p; p.visit(); checkInv = investigations(document, INV, p, live); });
window.__la = { st, get facts() { return facts; }, update, turnTo, setMode };
collapseOnPhones();
expandable(document.querySelector('.la-figure'));
