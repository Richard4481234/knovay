// The singular value decomposition (Linearia flagship, Milestone 2D). A takes the unit circle or sphere of ℝⁿ to an
// ellipse or ellipsoid in ℝᵐ; the semi-axes are σᵢuᵢ and they come from the directions vᵢ. Two views: before and after
// side by side, and the three moves Vᵀ, Σ, U one at a time (animated for 2 × 2 unless reduced motion is asked for).
// Numbers: one-sided Jacobi on A (numeric.svd), never AᵀA. For exact input the rank is decided exactly, σᵢ = 0 is
// shown as exactly 0 beyond it, and σᵢ² are given exactly when AᵀA or AAᵀ is 2 × 2; everything else is marked ≈.
// Singular vectors are never presented as unique: signs follow a stated rule, and equal σ are flagged.

import { Q } from './rational.js';
import * as L from './linalg.js';
import { createPlane, gridMarkup, tickMarkup, arrowMarkup, labelMarkup, polylineMarkup, fmtSvg } from './plane.js';
import { createSpace } from './space3.js';
import { $, $$, h, readEntry, numText, numHTML, isExact, matrixHTML, announcer, labProgress, investigations, collapseOnPhones, expandable } from './ui.js';
import { readHash, decodeMatrix, link } from './share.js';
import { svd, svdChecks, EPS, conditionFacts } from './numeric.js';
import { eig2, symHTML } from './eig2.js';
import * as O from './ortho.js';

const E = L.EXACT;
const num = (x) => (isExact(x) ? x.toNumber() : x);
const clone = (o) => JSON.parse(JSON.stringify(o));
const SUB = ['₁', '₂', '₃'];
const PRESETS = {
  tilt: [['3', '0'], ['4', '5']], sym: [['2', '1'], ['1', '2']], shear: [['1', '1'], ['0', '1']], rot: [['0', '-1'], ['1', '0']],
  refl: [['1', '2'], ['2', '-1']], rank1: [['1', '2'], ['2', '4']], near: [['1', '1'], ['1', '1.0001']], zero: [['0', '0'], ['0', '0']],
  wide: [['1', '0', '1'], ['0', '1', '1']], tall: [['1', '0'], ['1', '1'], ['0', '1']], three: [['2', '0', '0'], ['1', '3', '0'], ['0', '1', '1']],
};
const st = { A: clone(PRESETS.tilt), view: 'both', step: 0, full: true, origin: 'preset', anim: null, playing: null };
let F = null, checkInv = () => {};
const live = announcer($('#la-live'));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const P = { in: createPlane($('#la-in2'), { range: 2, layers: ['grid0', 'fill', 'lines', 'vectors', 'labels'] }), out: createPlane($('#la-out2'), { range: 2, layers: ['grid0', 'fill', 'lines', 'vectors', 'labels'] }), st: createPlane($('#la-st2'), { range: 2, layers: ['grid0', 'fill', 'lines', 'vectors', 'labels'] }) };
const S3 = { in: createSpace($('#la-in3'), { R: 3.2, onChange: () => F && draw() }), out: createSpace($('#la-out3'), { R: 3.2, onChange: () => F && draw() }), st: createSpace($('#la-st3'), { R: 3.2, onChange: () => F && draw() }) };
const NICE = [1.5, 2, 3, 4, 5, 8, 12, 20, 50, 100];

// ------------------------------------------------------------------ entry grid

const m = () => st.A.length, n = () => st.A[0].length;
function buildGrid() {
  const g = $('#la-grid'); g.innerHTML = ''; g.style.gridTemplateColumns = `repeat(${n()}, minmax(0, 1fr))`;
  st.A.forEach((row, i) => row.forEach((t, j) => {
    const id = `la-e-${i}-${j}`, inp = h('input', { class: 'la-entry', id, autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'la-grid-help la-msg' });
    inp.value = t; inp.addEventListener('input', () => { st.A[i][j] = inp.value; st.origin = 'learner'; update(true); });
    g.append(h('label', { class: 'kv-visually-hidden', for: id, text: `Row ${i + 1}, column ${j + 1}` }), inp);
  }));
  $('#la-rows').value = String(m()); $('#la-cols').value = String(n());
}
function resize(r, c) {
  st.A = Array.from({ length: r }, (_, i) => Array.from({ length: c }, (_, j) => (st.A[i] && st.A[i][j] !== undefined ? st.A[i][j] : i === j ? '1' : '0')));
  st.origin = 'learner'; st.step = 0; buildGrid(); update(true);
}

// ------------------------------------------------------------------ the decomposition

function analyse() {
  const rd = st.A.map((r) => r.map((t) => readEntry(t, { allowApprox: true })));
  const bad = rd.flat().find((r) => !r.ok);
  if (bad) return { error: bad.error };
  const A = rd.map((r) => r.map((x) => x.value)), exact = A.flat().every(isExact);
  const Af = A.map((r) => r.map(num)), mm = Af.length, nn = Af[0].length, k = Math.min(mm, nn);
  const d = svd(Af);
  if (!d.finite) return { error: 'These numbers are beyond double precision: an entry or a singular value would be larger than about 1.8 × 10³⁰⁸ (or is not a number). Divide every entry by the same power of 10; the singular values shrink by the same factor and the directions stay the same.' };
  const ch = svdChecks(Af, d);
  const rank = exact ? L.rank(E, A) : d.rank;
  const S = d.S.slice(0, k).map((s, i) => (exact && i >= rank ? 0 : s));
  // exact σ²: eigenvalues of the smaller Gram matrix when it is 1 × 1 or 2 × 2
  let sig2 = null;
  if (exact && k <= 2) {
    const At = L.transpose(A), G = nn <= mm ? L.mmul(E, At, A) : L.mmul(E, A, At);
    if (k === 1) sig2 = [{ q: G[0][0] }];
    else { const e = eig2(E, G); sig2 = e.values.map((v) => (v.q ? { q: v.q } : { sym: v.sym })); if (e.kind === 'repeated') sig2 = [{ q: e.values[0].q }, { q: e.values[0].q }]; sig2.complete = e.radicalComplete !== false; }
  }
  const repeated = [];
  for (let i = 0; i + 1 < k; i++) {
    const same = sig2 && sig2[i].q && sig2[i + 1] && sig2[i + 1].q ? sig2[i].q.eq(sig2[i + 1].q) : S[i] > 0 && Math.abs(S[i] - S[i + 1]) <= 1e-9 * S[0];
    if (same && S[i] > 0) repeated.push(i);
  }
  const det = (M) => (M.length === 2 ? M[0][0] * M[1][1] - M[0][1] * M[1][0] : M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]));
  const col = (X, j) => X.map((r) => r[j]);
  return { ok: true, A, Af, exact, m: mm, n: nn, k, d, S, rank, sig2, repeated, checks: ch, detU: det(d.U), detV: det(d.V), u: Array.from({ length: mm }, (_, j) => col(d.U, j)), v: Array.from({ length: nn }, (_, j) => col(d.V, j)), cond: rank === k && S[k - 1] > 0 ? S[0] / S[k - 1] : Infinity };
}

// ------------------------------------------------------------------ readouts

// The condition number that fits this matrix, named for what it measures (numeric.js conditionFacts): never one
// ratio presented as all of them.
function condText(f) {
  const c = conditionFacts({ S: f.S, rank: f.rank, m: f.m, n: f.n }), r = f.rank, k = f.k;
  const nt = (x) => numText(x).replace('≈', '≈ ');
  const eff = c.effective === null ? '' : r === 1 ? 'σ₁/σ₁ = 1 (there is only one nonzero singular value)' : `σ₁/σ${SUB[r - 1]} ${nt(c.effective)}`;
  switch (c.kind) {
    case 'invertible': return `Condition number κ₂ = σ₁/σ${SUB[k - 1]} ${nt(c.kappa)}: how much solving A·x = b (or inverting A) can magnify relative errors.`;
    case 'singular': return `Condition number for inversion: κ₂ = ∞, because A is singular and has no inverse. On the ${r === 1 ? 'one nonzero singular value' : `${r} nonzero singular values`}, ${eff}: the effective conditioning of A between its row space and its column space (what the pseudoinverse and minimum-norm solutions depend on), not a condition number for inversion.`;
    case 'tall-full': return `${eff}: the condition number for least-squares problems with this A (a ${f.m} × ${f.n} matrix has no inverse).`;
    case 'wide-full': return `${eff}: the conditioning of the minimum-norm solutions of A·x = b (a ${f.m} × ${f.n} matrix has no inverse).`;
    case 'deficient': return `Rank ${r} &lt; ${k}: least-squares problems with this A have no unique solution (condition number ∞). On the nonzero singular values, ${eff}: the effective conditioning (minimum-norm solutions).`;
    default: return 'No condition number: every singular value is 0.';
  }
}

const vecT = (v) => `(${v.map((x) => numText(x)).join(', ')})`;
function sigmaHTML(f, i) {
  if (f.sig2) {
    const s = f.sig2[i];
    if (s.q) { const r = O.rootOf(s.q); return `σ${SUB[i]} = ${O.radHTML(r)}${r.f !== 1n ? ` ≈ ${numText(f.S[i]).replace('≈', '')}` : ''}`; }
    return `σ${SUB[i]}² = ${symHTML(s.sym.p, s.sym.q, s.sym.f, { pm: s.sym.pm })}, so σ${SUB[i]} ${numText(f.S[i])}`;
  }
  if (f.exact && f.S[i] === 0) return `σ${SUB[i]} = 0 (exactly: A has rank ${f.rank})`;
  return `σ${SUB[i]} ${numText(f.S[i])}`;
}
function readouts(f) {
  const { m: mm, n: nn, k } = f;
  $('#la-sig').innerHTML = Array.from({ length: k }, (_, i) => sigmaHTML(f, i)).join('<br>') + (f.sig2 ? `<br><span class="la-help">Exact: σᵢ² are the eigenvalues of ${nn <= mm ? 'AᵀA' : 'AAᵀ'}${f.sig2.complete === false ? ' (square roots simplified as far as checked)' : ''}.</span>` : '');
  const tol = Math.max(mm, nn) * EPS * f.d.S[0];
  $('#la-rank').innerHTML = `rank ${f.rank}${f.exact ? ' (decided exactly from the fractions)' : ` (numerically: σ above the threshold ${numText(tol).replace('≈', '≈ ')} count; the threshold is about double precision, not about conditioning)`}. ${condText(f)}`;
  const notes = [];
  if (f.repeated.length) notes.push(`σ${SUB[f.repeated[0]]} = σ${SUB[f.repeated[0] + 1]}${f.exact && f.sig2 ? ' exactly' : ' (to rounding)'}: the directions in their plane are not determined; any orthonormal pair there works, and the page shows one.`);
  if (f.rank < nn) notes.push(`v${SUB[f.rank]}${nn - f.rank > 1 ? '…' : ''} span${nn - f.rank > 1 ? '' : 's'} the null space: A sends ${nn - f.rank > 1 ? 'them' : 'it'} to 0.`);
  $('#la-dirs').innerHTML = `${f.v.slice(0, Math.min(nn, 3)).map((v, i) => `v${SUB[i]} = ${vecT(v)}`).join('; ')}. ${f.u.slice(0, f.rank).map((u, i) => `u${SUB[i]} = ${vecT(u)}`).join('; ')}${f.rank ? '.' : ''} Signs follow a rule (the largest entry of each vᵢ is positive); flipping vᵢ and uᵢ together gives another valid SVD.${notes.length ? '<br>' + notes.join(' ') : ''}`;
  const av = Array.from({ length: k }, (_, i) => { const Av = f.Af.map((r) => r.reduce((s, a, j) => s + a * f.v[i][j], 0)); return `A·v${SUB[i]} = ${vecT(Av)}${f.S[i] > 0 ? ` = σ${SUB[i]}·u${SUB[i]}` : ' = 0'}`; });
  $('#la-avu').innerHTML = av.join('<br>');
  // U, Σ, V
  const r = f.rank, full = st.full;
  const Ush = full ? f.d.U : f.d.U.map((row) => row.slice(0, r)), Vsh = full ? f.d.V : f.d.V.map((row) => row.slice(0, r));
  const Sig = full ? Array.from({ length: mm }, (_, i) => Array.from({ length: nn }, (_, j) => (i === j ? f.S[i] : 0))) : Array.from({ length: r }, (_, i) => Array.from({ length: r }, (_, j) => (i === j ? f.S[i] : 0)));
  const showM = (M, label, exactZeros = false) => (M.length && M[0].length ? matrixHTML(exactZeros ? M.map((row) => row.map((x) => (x === 0 ? Q.ZERO : x))) : M, { label, cls: 'la-matrix-inline' }) : '(empty)');
  $('#la-usv').innerHTML = r === 0 && !full ? '<p>A is the zero matrix: the reduced SVD has no columns at all.</p>' : `<div class="la-qr-eq">A = ${showM(Ush, 'U')} ${showM(Sig, 'Sigma', true)} ${showM(Vsh.length ? L.transpose(Vsh) : [], 'V transpose')}</div><p class="la-help">${full ? `Full: U is ${mm} × ${mm}, Σ is ${mm} × ${nn}, V is ${nn} × ${nn}.` : `Reduced: only the ${r} column${r === 1 ? '' : 's'} with σ > 0; the product is the same A.`} Entries of U and V are approximate (≈); the zeros of Σ are exact.</p>`;
  const sp = (vs, name) => (vs.length ? `${name}: spanned by ${vs.map((v) => vecT(v)).join(', ')}` : `${name}: only 0`);
  $('#la-four').innerHTML = [sp(f.u.slice(0, r), 'Column space (u₁…uᵣ)'), sp(f.u.slice(r), 'Left null space'), sp(f.v.slice(0, r), 'Row space (v₁…vᵣ)'), sp(f.v.slice(r), 'Null space')].join('<br>');
  const kind = (d) => (d > 0 ? 'a rotation' : 'a rotation combined with a reflection');
  $('#la-orient').innerHTML = `U is ${kind(f.detU)} (det ≈ ${numText(f.detU).replace('≈', '')}); V is ${kind(f.detV)} (det ≈ ${numText(f.detV).replace('≈', '')}). Both are orthogonal transformations: they keep lengths and angles.`;
  const c = f.checks;
  $('#la-checks').innerHTML = `‖A − UΣVᵀ‖/‖A‖ ${c.recon === 0 ? '= 0 in floating point' : numText(c.recon)}; ‖UᵀU − I‖ ${numText(c.orthU)}; ‖VᵀV − I‖ ${numText(c.orthV)} (largest entries). Numerical rank tolerance: max(m, n)·u·σ₁ with u ≈ 2.2 × 10⁻¹⁶${f.d.S[0] ? `, here ${numText(tol)}` : ''}.${f.exact && f.d.rank !== f.rank ? ` (Floating point alone would have said rank ${f.d.rank}.)` : ''}`;
  const lk = [];
  if (f.exact) {
    for (const [path, text, p, ok] of [['/linear-algebra/low-rank-approximation/', 'Low-rank approximations of A', { matrix: f.A }, true], ['/linear-algebra/eigenvalues-eigenvectors/', 'Compare with the eigenvectors of A', { matrix: f.A }, mm === 2 && nn === 2], ['/linear-algebra/fundamental-subspaces/', 'The four subspaces of A', { matrix: f.A }, true]]) {
      if (!ok) continue; const href = link(path, p); if (href) lk.push(`<a href="${href}">${text}</a>`);
    }
  }
  $('#la-links').innerHTML = lk.length ? `Open in another explorer: ${lk.join(' · ')}` : '';
}

// ------------------------------------------------------------------ drawing

const circle = (N = 96) => Array.from({ length: N + 1 }, (_, i) => [Math.cos((2 * Math.PI * i) / N), Math.sin((2 * Math.PI * i) / N)]);
const apply = (M, x) => M.map((r) => r.reduce((s, a, j) => s + a * x[j], 0));
const greatCircles = (n3) => (n3 ? [[0, 1], [0, 2], [1, 2]] : [[0, 1]]).map(([a, b]) => circle(72).map(([c, s]) => { const p = [0, 0, 0]; p[a] = c; p[b] = s; return p; }));
function setRange(Pl, big) { Pl.R = NICE.find((r) => r >= big * 1.2) || big * 1.25; Pl.set('grid0', gridMarkup(Pl, { cls: 'la-grid', step: Pl.R > 8 ? Math.ceil(Pl.R / 8) : Pl.R > 3 ? 1 : 0.5 }) + tickMarkup(Pl, Pl.R > 8 ? Math.ceil(Pl.R / 4) : 1)); }
// one 2D panel: curves (arrays of points), arrows [{to, cls, label, labelCls}], an optional filled region
function draw2(Pl, { curves = [], arrows = [], fill = null, big }) {
  setRange(Pl, big);
  Pl.set('fill', fill ? `<polygon class="la-ellipse-fill" points="${fill.map((p) => `${fmtSvg(Pl.x(p[0]))},${fmtSvg(Pl.y(p[1]))}`).join(' ')}"/>` : '');
  Pl.set('lines', curves.map((c) => polylineMarkup(Pl, c.pts, c.cls)).join(''));
  Pl.set('vectors', arrows.map((a) => (Math.hypot(...a.to) > 1e-12 ? arrowMarkup(Pl, [0, 0], a.to, a.cls) : '')).join(''));
  Pl.set('labels', arrows.map((a) => (a.label && Math.hypot(...a.to) > 1e-12 ? labelMarkup(Pl, a.to, a.label, a.labelCls, a.to) : '')).join(''));
}
function draw3(Sp, { curves = [], arrows = [], big, title, desc }) {
  const sc = 2.4 / Math.max(1e-9, big), s3 = (p) => [p[0] * sc, p[1] * sc, (p[2] || 0) * sc];
  const items = [{ kind: 'point', at: [0, 0, 0] }];
  for (const c of curves) items.push({ kind: 'poly', pts: c.pts.map(s3), cls: c.cls });
  for (const a of arrows) if (Math.hypot(...a.to) > 1e-12) items.push({ kind: 'arrow', to: s3(a.to), cls: a.cls, label: a.label, labelCls: a.labelCls });
  Sp.render(items, { title, desc });
}
const lift = (p, dim) => (dim === 3 ? [p[0], p[1], p[2] || 0] : [p[0], p[1]]);
// the image of the unit circle/sphere: boundary curves in ℝᵐ (for n = 3 and m = 2, the image is a filled ellipse)
function imageCurves(f, M) {
  const nn = M[0].length;
  if (nn === 2) return [circle().map((p) => apply(M, p))];
  if (f.m === 2) {   // the sphere's image is the filled ellipse whose boundary is the image of the circle in span(v₁, v₂)
    return [circle().map(([c, s]) => apply(M, f.v[0].map((x, i) => c * x + s * f.v[1][i])))];
  }
  return greatCircles(true).map((gc) => gc.map((p) => apply(M, p)));
}
function drawBoth(f) {
  const { m: mm, n: nn } = f, A = f.Af;
  // before
  const inArrows = f.v.map((v, i) => ({ to: v, cls: `la-arrow ${['la-c1', 'la-c2', 'la-c3'][i]}`, label: `v${SUB[i]}`, labelCls: `la-label la-label-c${i + 1}` }));
  $('#la-cap-in').textContent = `Before: the unit ${nn === 2 ? 'circle in ℝ²' : 'sphere in ℝ³'}, with v₁ … v${SUB[nn - 1]}`;
  if (nn === 2) draw2(P.in, { curves: [{ pts: circle(), cls: 'la-unit' }], arrows: inArrows, big: 1 });
  else draw3(S3.in, { curves: greatCircles(true).map((pts) => ({ pts, cls: 'la-unit' })), arrows: inArrows, big: 1, title: 'The unit sphere and the right singular vectors', desc: describeIn(f) });
  // after
  const outArrows = f.u.slice(0, f.k).map((u, i) => ({ to: u.map((x) => x * f.S[i]), cls: 'la-arrow la-v', label: `σ${SUB[i]}u${SUB[i]}`, labelCls: 'la-label la-label-v' }));
  const curves = imageCurves(f, A).map((pts) => ({ pts, cls: 'la-image-curve' }));
  $('#la-cap-out').textContent = `After: its image under A, in ℝ${mm === 2 ? '²' : '³'}${f.rank < Math.min(mm, nn) ? ' (flattened)' : ''}`;
  const big = Math.max(1, f.S[0]);
  if (mm === 2) draw2(P.out, { curves, arrows: outArrows, fill: nn === 3 && f.rank === 2 ? curves[0].pts : null, big });
  else draw3(S3.out, { curves, arrows: outArrows, big, title: 'The image of the unit circle or sphere', desc: describeOut(f) });
  $('#la-in-desc').textContent = describeIn(f); $('#la-out-desc').textContent = describeOut(f);
  $('#la-in3-desc').textContent = describeIn(f); $('#la-out3-desc').textContent = describeOut(f);
}
function describeIn(f) { return `The unit ${f.n === 2 ? 'circle' : 'sphere'} with the right singular vectors ${f.v.map((v, i) => `v${SUB[i]} = ${vecT(v)}`).join(', ')}.`; }
function describeOut(f) {
  const shape = f.rank === 0 ? 'a single point, the origin' : f.rank === 1 ? 'a line segment' : f.m === 3 && f.n === 3 && f.rank === 3 ? 'an ellipsoid' : f.m === 2 && f.n === 3 ? 'a filled ellipse' : 'an ellipse';
  return `A takes it to ${shape}, with semi-axes ${f.u.slice(0, f.rank).map((u, i) => `σ${SUB[i]}u${SUB[i]} of length ${numText(f.S[i])}`).join(' and ') || 'of length 0'}.`;
}

// step by step: stage 0 (v's), 1 (after Vᵀ), 2 (after Σ), 3 (after U), with a smooth path between stages for 2 × 2
const STAGE_TEXT = ['Start: the unit circle or sphere and the directions vᵢ', 'After Vᵀ: an orthogonal transformation takes each vᵢ to the axis eᵢ', 'After Σ: stretch along the axes by σᵢ', 'After U: an orthogonal transformation takes eᵢ to uᵢ: this is A'];
function orthAt(Qm, t) {   // a path from I to the orthogonal 2 × 2 matrix Qm: turning, with any flip done at the start
  const th = Math.atan2(Qm[1][0], Qm[0][0]), c = Math.cos(t * th), s = Math.sin(t * th), R = [[c, -s], [s, c]];
  const flip = Qm[0][0] * Qm[1][1] - Qm[0][1] * Qm[1][0] < 0;
  return t === 0 ? [[1, 0], [0, 1]] : flip ? [[R[0][0], -R[0][1]], [R[1][0], -R[1][1]]] : R;
}
const mul2 = (X, Y) => X.map((r) => Y[0].map((_, j) => r.reduce((s, a, k) => s + a * Y[k][j], 0)));
function stageMatrix(f, s) {   // for 2 × 2 only: the matrix applied at fractional stage s ∈ [0, 3]
  const Vt = L.transpose(f.d.V), U = f.d.U, Sg = [[f.S[0], 0], [0, f.S[1]]];
  const k = Math.min(3, Math.floor(s)), t = s - k;
  if (k === 0) return orthAt(Vt, t);
  if (k === 1) return mul2([[1 + t * (Sg[0][0] - 1), 0], [0, 1 + t * (Sg[1][1] - 1)]], Vt);
  if (k === 2) return mul2(orthAt(U, t), mul2(Sg, Vt));
  return f.Af;
}
function drawSteps(f, s = st.step) {
  const { m: mm, n: nn } = f, k = Math.round(s);
  $('#la-cap-step').textContent = `${STAGE_TEXT[Math.min(3, Math.floor(s + 1e-9))]}${f.detV < 0 && s > 0 && s <= 1 ? ' (V includes a reflection: the flip happens at once, no turning can do it)' : ''}${f.detU < 0 && s > 2 ? ' (U includes a reflection: the flip happens at once)' : ''}`;
  const square2 = mm === 2 && nn === 2;
  if (square2) {
    const M = stageMatrix(f, s);
    const arrows = f.v.map((v, i) => ({ to: apply(M, v), cls: `la-arrow ${['la-c1', 'la-c2'][i]}`, label: s < 0.5 ? `v${SUB[i]}` : s < 1.5 ? `e${SUB[i]}` : s < 2.5 ? `σ${SUB[i]}e${SUB[i]}` : `σ${SUB[i]}u${SUB[i]}`, labelCls: `la-label la-label-c${i + 1}` }));
    draw2(P.st, { curves: [{ pts: circle(), cls: 'la-unit la-unit-faint' }, { pts: circle().map((p) => apply(M, p)), cls: 'la-image-curve' }], arrows, big: Math.max(1, f.S[0]) });
    $('#la-st-desc').textContent = `${STAGE_TEXT[Math.min(3, k)]}.`;
    return;
  }
  // other sizes: the four stages, each drawn as it is, in its own space
  const dimIn = nn, dimOut = mm, inSpace = k <= 1, dim = inSpace ? dimIn : dimOut;
  const e = (i, d) => Array.from({ length: d }, (_, j) => (j === i ? 1 : 0));
  let curves, arrows, big = 1;
  if (k === 0) { curves = dimIn === 2 ? [circle()] : greatCircles(true); arrows = f.v.map((v, i) => ({ to: v, label: `v${SUB[i]}`, i })); }
  else if (k === 1) { curves = dimIn === 2 ? [circle()] : greatCircles(true); arrows = f.v.map((_, i) => ({ to: e(i, dimIn), label: `e${SUB[i]}`, i })); }
  else {
    const Sg = Array.from({ length: mm }, (_, i) => Array.from({ length: nn }, (_, j) => (i === j ? f.S[i] : 0)));
    const M = k === 2 ? Sg : mul2(f.d.U, Sg);
    curves = (nn === 2 ? [circle()] : greatCircles(mm === 3)).map((c) => c.map((p) => apply(M, lift(p, nn))));
    if (nn === 3 && mm === 2) curves = [circle().map(([c2, s2]) => apply(M, [c2, s2, 0]))];
    arrows = Array.from({ length: f.k }, (_, i) => ({ to: (k === 2 ? e(i, mm) : f.u[i]).map((x) => x * f.S[i]), label: k === 2 ? `σ${SUB[i]}e${SUB[i]}` : `σ${SUB[i]}u${SUB[i]}`, i }));
    big = Math.max(1, f.S[0]);
  }
  const ar = arrows.map((a) => ({ ...a, cls: `la-arrow ${['la-c1', 'la-c2', 'la-c3'][a.i]}`, labelCls: `la-label la-label-c${a.i + 1}` }));
  const cv = curves.map((pts) => ({ pts, cls: 'la-image-curve' }));
  $('#la-st2').toggleAttribute('hidden', dim !== 2); $('#la-st3').toggleAttribute('hidden', dim !== 3);
  if (dim === 2) draw2(P.st, { curves: cv, arrows: ar, big }); else draw3(S3.st, { curves: cv, arrows: ar, big, title: STAGE_TEXT[k], desc: STAGE_TEXT[k] });
  $('#la-st-desc').textContent = `${STAGE_TEXT[k]}.`; $('#la-st3-desc').textContent = `${STAGE_TEXT[k]}.`;
}
function draw() {
  const f = F; if (!f || !f.ok) return;
  const both = st.view === 'both';
  $('#la-pair').hidden = !both; $('#la-steppanel').hidden = both; $('#la-stepbar').hidden = both;
  $('#la-in2').toggleAttribute('hidden', f.n !== 2); $('#la-in3').toggleAttribute('hidden', f.n !== 3);
  $('#la-out2').toggleAttribute('hidden', f.m !== 2); $('#la-out3').toggleAttribute('hidden', f.m !== 3);
  if (!both && f.m === 2 && f.n === 2) { $('#la-st2').toggleAttribute('hidden', false); $('#la-st3').toggleAttribute('hidden', true); }
  const any3 = f.m === 3 || f.n === 3;   // (SVG elements have no .hidden property: decide from the sizes)
  $('#la-cams').hidden = !any3; $('#la-space-keys').hidden = !any3;
  $$('#la-cams .la-cam-group').forEach((g) => { g.hidden = !(both ? (g.dataset.space === 'in' && f.n === 3) || (g.dataset.space === 'out' && f.m === 3) : g.dataset.space === 'st'); });
  if (both) drawBoth(f); else drawSteps(f);
  $('#la-sno').textContent = `Step ${Math.round(st.step)} of 3`;
  $('#la-sprev').disabled = st.step <= 0; $('#la-snext').disabled = st.step >= 3;
  $('#la-splay').textContent = st.playing ? 'Pause' : 'Play all steps';
}

// ------------------------------------------------------------------ steps and animation

function goStep(target, { animate = true, byLearner = true } = {}) {
  cancelAnimationFrame(st.anim);
  const from = st.step, to = Math.max(0, Math.min(3, target));
  const smooth = animate && !reduced() && F && F.m === 2 && F.n === 2 && Math.abs(to - from) === 1;
  const done = () => { st.step = to; draw(); live(`${STAGE_TEXT[to]}.`, true); if (byLearner) { if (to === 3) st.reachedEnd = true; checkInv(invState(), true); } };
  if (!smooth) return done();
  const t0 = performance.now(), dur = 900;
  const frame = (now) => { const t = Math.min(1, (now - t0) / dur), e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; st.step = from + (to - from) * e; drawSteps(F, st.step); if (t < 1) st.anim = requestAnimationFrame(frame); else done(); };
  st.anim = requestAnimationFrame(frame);
}
function stopPlay() { if (st.playing) { clearInterval(st.playing); st.playing = null; } draw(); }
function play() {
  if (st.playing) return stopPlay();
  if (st.step >= 3) { st.step = 0; draw(); }
  st.playing = setInterval(() => { if (st.step >= 3) return stopPlay(); goStep(Math.round(st.step) + 1); }, reduced() ? 2000 : 1500);
  goStep(Math.round(st.step) + 1);
}

// ------------------------------------------------------------------ update

function update(byLearner = false) {
  const f = analyse();
  if (f.error) { $('#la-msg').textContent = f.error; return; }
  $('#la-msg').textContent = ''; F = f;
  if (st.playing && byLearner) { clearInterval(st.playing); st.playing = null; }
  readouts(f); draw();
  const warn = [];
  if (!f.exact) warn.push('Approximate entries: every value is computed in floating point and marked ≈.');
  if (f.rank > 0 && isFinite(f.cond) && f.cond > 1e8) warn.push(`A is badly conditioned (σ₁/σ${SUB[f.k - 1]} ≈ ${f.cond.toExponential(1)}): its smallest singular value is tiny compared with the largest.`);
  if (!f.d.converged) warn.push(`The iteration that computes the decomposition did not settle within ${f.d.maxSweeps} sweeps, so this decomposition is unconfirmed: use it only as far as the checks below (reconstruction and orthogonality errors) allow.`);
  $('#la-warning').hidden = !warn.length; $('#la-warning').textContent = warn.join(' ');
  if (byLearner) live(describeOut(f));
  checkInv(invState(), byLearner && st.origin === 'learner');
}
function invState() { return { f: F, origin: st.origin, reachedEnd: st.reachedEnd, view: st.view }; }
const INV = [
  { id: 'circle', title: 'No ellipse at all', when: (s) => s.origin === 'learner' && s.f.exact && s.f.m === 2 && s.f.n === 2 && s.f.sig2 && s.f.sig2.every((x) => x.q && x.q.eq(Q.of(4))) },
  { id: 'noteig', title: 'Not the eigenvectors', when: (s) => { const f = s.f; if (s.origin !== 'learner' || !f.exact || f.m !== 2 || f.n !== 2 || f.rank < 1) return false; const e = eig2(E, f.A); if (e.kind === 'complex') return false; const v = f.v[0], Av = apply(f.Af, v); return Math.abs(Av[0] * v[1] - Av[1] * v[0]) > 1e-6 * Math.max(1, Math.hypot(...Av)); } },
  { id: 'flat', title: 'Squashed flat', when: (s) => s.origin === 'learner' && s.f.exact && s.f.m === 2 && s.f.n === 2 && s.f.rank === 1 && s.f.A.flat().every((x) => !x.isZero()) },
  { id: 'steps', title: 'Three moves', when: (s) => s.view === 'steps' && s.reachedEnd && (s.f.detU < 0 || s.f.detV < 0) },
];

// ------------------------------------------------------------------ start

$('#la-rows').addEventListener('change', (e) => resize(+e.target.value, n()));
$('#la-cols').addEventListener('change', (e) => resize(m(), +e.target.value));
$$('[data-preset]').forEach((b) => b.addEventListener('click', () => { st.A = clone(PRESETS[b.dataset.preset]); st.origin = 'preset'; st.step = 0; st.reachedEnd = false; buildGrid(); update(false); }));
$('#la-reset').addEventListener('click', () => { st.A = clone(PRESETS.tilt); st.origin = 'preset'; st.step = 0; st.reachedEnd = false; buildGrid(); update(false); live('Back to the starting example.', true); });
$('#la-viewBoth').addEventListener('click', () => { st.view = 'both'; $('#la-viewBoth').setAttribute('aria-pressed', 'true'); $('#la-viewSteps').setAttribute('aria-pressed', 'false'); stopPlay(); });
$('#la-viewSteps').addEventListener('click', () => { st.view = 'steps'; $('#la-viewSteps').setAttribute('aria-pressed', 'true'); $('#la-viewBoth').setAttribute('aria-pressed', 'false'); draw(); });
$('#la-snext').addEventListener('click', () => { if (st.playing) { clearInterval(st.playing); st.playing = null; } goStep(Math.round(st.step) + 1); });
$('#la-sprev').addEventListener('click', () => { if (st.playing) { clearInterval(st.playing); st.playing = null; } goStep(Math.round(st.step) - 1); });
$('#la-splay').addEventListener('click', play);
$('#la-full').addEventListener('click', () => { st.full = true; $('#la-full').setAttribute('aria-pressed', 'true'); $('#la-reduced').setAttribute('aria-pressed', 'false'); readouts(F); });
$('#la-reduced').addEventListener('click', () => { st.full = false; $('#la-reduced').setAttribute('aria-pressed', 'true'); $('#la-full').setAttribute('aria-pressed', 'false'); readouts(F); });
for (const [key, label] of [['in', 'Before: '], ['out', 'After: '], ['st', 'Step view: ']]) { const g = h('div', { class: 'la-cam-group', 'data-space': key, role: 'group', 'aria-label': `${label}camera` }); $('#la-cams').append(g); S3[key].cameraButtons(g, label); }

function fromHash() {
  const hm = readHash(); if (!hm.has('matrix')) return false;
  const r = decodeMatrix(hm.get('matrix'), { maxRows: 3, maxCols: 3 });
  if (!r.ok || r.M.length < 2 || r.M[0].length < 2) return false;
  st.A = r.M.map((row) => row.map((x) => x.toInput())); st.origin = 'link'; st.step = 0;
  return true;
}
fromHash();
addEventListener('hashchange', () => { if (fromHash()) { buildGrid(); update(false); } });
labProgress('singular-value-decomposition').then((p) => { p.visit(); checkInv = investigations(document, INV, p, live); });
buildGrid(); update(false);
document.documentElement.classList.add('la-ready');
collapseOnPhones();
expandable(document.querySelector('.la-figure'));
window.__la = { st, get f() { return F; }, update, goStep };
