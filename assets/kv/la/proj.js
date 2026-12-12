// Orthogonality and projections (Linearia, Milestone 2D): v = p + r with p in a subspace W and r perpendicular to W,
// in the plane or in space. Exact entries give exact projections (Gram system on an independent basis chosen from
// the spanning vectors), exact squared lengths, lengths and cosines as radicals, and the exact projection matrix.
// Approximate entries use an orthonormal basis from the SVD (ortho.projectApprox) and are marked with ≈.

import { Q } from './rational.js';
import * as L from './linalg.js';
import { createPlane, gridMarkup, tickMarkup, arrowMarkup, lineMarkup, labelMarkup, polylineMarkup, addHandle, fmtSvg } from './plane.js';
import { createSpace } from './space3.js';
import { $, $$, h, readEntry, numText, numHTML, numSpeech, isExact, matrixHTML, announcer, labProgress, investigations, collapseOnPhones, expandable } from './ui.js';
import { readHash, decodeVector, link } from './share.js';
import * as O from './ortho.js';

const q = (n, d = 1) => Q.of(n, d);
const num = (x) => (isExact(x) ? x.toNumber() : x);
const NAMES = { v: 'v', s1: 's₁', s2: 's₂', d: 'd' };
const DEF = {
  2: { v: ['2', '3'], s1: ['3', '1'], s2: ['0', '1'], d: ['1', '2'], kind: 1 },
  3: { v: ['1', '2', '3'], s1: ['1', '1', '0'], s2: ['1', '0', '1'], kind: 2 },
};
const PRESETS = {
  2: [['slanted', 'A slanted line', { v: ['2', '3'], s1: ['3', '1'], kind: 1 }], ['xaxis', 'Onto the x-axis', { v: ['3', '2'], s1: ['1', '0'], kind: 1 }],
    ['onit', 'v already on the line', { v: ['6', '2'], s1: ['3', '1'], kind: 1 }], ['zero', 'W = {0}', { v: ['2', '3'], kind: 0 }], ['full', 'W = ℝ²', { v: ['2', '3'], kind: 'full' }],
    ['irr', 'Irrational direction', { v: ['2', '1'], s1: ['1', 'sqrt(3)'], kind: 1 }]],
  3: [['plane', 'Onto a plane', { v: ['1', '2', '3'], s1: ['1', '1', '0'], s2: ['1', '0', '1'], kind: 2 }], ['line', 'Onto a line', { v: ['3', '0', '1'], s1: ['1', '2', '2'], kind: 1 }],
    ['xy', 'Onto the xy-plane', { v: ['1', '2', '3'], s1: ['1', '0', '0'], s2: ['0', '1', '0'], kind: 2 }], ['dep', 'Dependent spanning vectors', { v: ['3', '1', '2'], s1: ['1', '2', '0'], s2: ['2', '4', '0'], kind: 2 }],
    ['near', 'Nearly dependent (approximate)', { v: ['1', '2', '3'], s1: ['1', '1', '0'], s2: ['cos(0)', '1.000000001', '0'], kind: 2 }], ['full3', 'W = ℝ³', { v: ['1', '2', '3'], kind: 'full' }]],
};
const clone = (o) => JSON.parse(JSON.stringify(o));
const st = { dim: 2, d2: clone(DEF[2]), d3: clone(DEF[3]), obl: false, t: 5, origin: 'preset' };
const D = () => (st.dim === 2 ? st.d2 : st.d3);
let facts = null, progress = null, checkInv = () => {};
const live = announcer($('#la-live'));
const svg2 = $('#la-plane'), svg3 = $('#la-space');
const P = createPlane(svg2, { range: 5, layers: ['grid0', 'fill', 'lines', 'vectors', 'labels'] });
const V3 = createSpace(svg3, { R: 3.2, onChange: () => facts && draw3(facts) });
const NICE = [3, 4, 5, 8, 12, 20];

// ------------------------------------------------------------------ editors

function buildEditors() {
  const box = $('#la-vecs'); box.innerHTML = '';
  const n = st.dim, kind = D().kind;
  const rows = ['v', ...(kind === 1 || kind === 2 ? ['s1'] : []), ...(kind === 2 ? ['s2'] : [])];
  for (const key of rows) {
    const lab = h('span', { id: `la-${key}-h`, text: `${NAMES[key]} =` });
    const row = h('span', { class: 'la-vecrow', role: 'group', 'aria-labelledby': `la-${key}-h` });
    for (let i = 0; i < n; i++) {
      const id = `la-${key}${i}`;
      const inp = h('input', { class: `la-entry la-entry-sm ${key === 'v' ? 'la-v' : key === 's1' ? 'la-c1' : 'la-c2'}`, id, autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'la-entry-help la-msg' });
      inp.value = D()[key][i];
      inp.addEventListener('input', () => { D()[key][i] = inp.value; st.origin = 'learner'; update(true); });
      row.append(h('label', { class: 'kv-visually-hidden', for: id, text: `${NAMES[key]}, entry ${i + 1}` }), inp);
    }
    box.append(lab, row);
  }
  // the oblique direction (plane, line only)
  const drow = $('#la-d-row'); drow.innerHTML = '';
  if (n === 2) for (let i = 0; i < 2; i++) {
    const id = `la-d${i}`, inp = h('input', { class: 'la-entry la-entry-sm', id, autocomplete: 'off', spellcheck: 'false' });
    inp.value = st.d2.d[i];
    inp.addEventListener('input', () => { st.d2.d[i] = inp.value; st.origin = 'learner'; update(true); });
    drow.append(h('label', { class: 'kv-visually-hidden', for: id, text: `d, entry ${i + 1}` }), inp);
  }
  $('#la-oblique').closest('div').hidden = n !== 2 || kind !== 1;
  $$('[data-kind]').forEach((b) => {
    b.setAttribute('aria-pressed', String(String(b.dataset.kind) === String(kind)));
    b.hidden = b.dataset.kind === '2' && n === 2;
    if (b.dataset.kind === 'full') b.textContent = n === 2 ? 'All of ℝ²' : 'All of ℝ³';
  });
  $('#la-presets').innerHTML = PRESETS[n].map(([k, label]) => `<button type="button" class="la-chip" data-preset="${k}">${label}</button>`).join('');
  $$('#la-presets [data-preset]').forEach((b) => b.addEventListener('click', () => loadPreset(b.dataset.preset)));
}
function writeInputs() {
  for (const key of ['v', 's1', 's2']) for (let i = 0; i < st.dim; i++) { const el = $(`#la-${key}${i}`); if (el && el !== document.activeElement) el.value = D()[key][i]; }
}
function loadPreset(name) {
  const p = PRESETS[st.dim].find(([k]) => k === name)[2];
  Object.assign(D(), clone(DEF[st.dim]), clone(p)); st.origin = 'preset';
  buildEditors(); update(false);
}
function setDim(n, byLearner = true) {
  st.dim = n; $('#la-dim2').setAttribute('aria-pressed', String(n === 2)); $('#la-dim3').setAttribute('aria-pressed', String(n === 3));
  svg2.toggleAttribute('hidden', n !== 2); svg3.toggleAttribute('hidden', n !== 3); $('#la-cams').hidden = n !== 3; $('#la-space-keys').hidden = n !== 3;
  for (const k of ['la-key-c2']) $(`.${k}`).hidden = n === 2;
  buildEditors(); update(byLearner);
}

// ------------------------------------------------------------------ analysis

function readVec(arr) { return arr.slice(0, st.dim).map((t) => readEntry(t, { allowApprox: true })); }
function analyse() {
  const d = D(), n = st.dim, kind = d.kind;
  const rv = readVec(d.v), rs1 = readVec(d.s1), rs2 = readVec(d.s2);
  const used = [rv, ...(kind === 1 || kind === 2 ? [rs1] : []), ...(kind === 2 ? [rs2] : [])];
  const bad = used.flat().find((r) => !r.ok);
  if (bad) return { error: bad.error };
  const v = rv.map((r) => r.value);
  const span = kind === 'full' ? Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => q(i === j ? 1 : 0))) : [rs1, rs2].slice(0, kind === 2 ? 2 : kind === 1 ? 1 : 0).map((rr) => rr.map((r) => r.value));
  const exact = [v, ...span].flat().every(isExact);
  let f;
  if (exact) {
    const pr = O.projectExact(span, v);
    const vv = O.dotQ(v, v), pp = O.dotQ(pr.p, pr.p), rr = O.dotQ(pr.r, pr.r);
    f = { exact, n, kind, v, span, dim: pr.dim, basis: pr.basis, p: pr.p, r: pr.r, P: pr.P, coeffs: pr.coeffs, dependent: pr.dependent && kind !== 'full', vv, pp, rr, checks: O.projectionChecks(pr.P) };
    f.dots = span.map((s) => O.dotQ(pr.r, s));
    if ((kind === 1 || kind === 2) && span[0].some((x) => !x.isZero()) && !vv.isZero()) {
      const s = span[0], ss = O.dotQ(s, s), vs = O.dotQ(v, s);
      f.cos = O.radTimes(vs, O.invRootOf(vv.mul(ss)));
      f.angle = Math.acos(Math.max(-1, Math.min(1, O.radNum(f.cos)))) * 180 / Math.PI;
    }
  } else {
    const vn = v.map(num), sn = span.map((s) => s.map(num));
    const pr = O.projectApprox(sn, vn);
    f = { exact, n, kind, v: vn, span: sn, dim: pr.dim, basis: null, p: pr.p, r: pr.r, P: pr.P, coeffs: pr.coeffs, dependent: pr.dependent && kind !== 'full', nearly: pr.nearlyDependent, cond: pr.cond, converged: pr.converged, S: pr.S,
      vv: vn.reduce((s, x) => s + x * x, 0), pp: pr.p.reduce((s, x) => s + x * x, 0), rr: pr.r.reduce((s, x) => s + x * x, 0) };
    f.dots = sn.map((s) => s.reduce((acc, x, i) => acc + x * pr.r[i], 0));
    const Pm = pr.P; let e1 = 0, e2 = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let s = 0; for (let k = 0; k < n; k++) s += Pm[i][k] * Pm[k][j]; e1 = Math.max(e1, Math.abs(s - Pm[i][j])); e2 = Math.max(e2, Math.abs(Pm[i][j] - Pm[j][i])); }
    f.checksApprox = { idem: e1, sym: e2 };
    if ((kind === 1 || kind === 2) && Math.hypot(...sn[0]) > 0 && f.vv > 0) f.angle = Math.acos(Math.max(-1, Math.min(1, sn[0].reduce((s, x, i) => s + x * vn[i], 0) / Math.sqrt(f.vv * sn[0].reduce((s, x) => s + x * x, 0))))) * 180 / Math.PI;
  }
  f.vZero = exact ? f.vv.isZero() : f.vv === 0;
  f.pZero = exact ? f.pp.isZero() : f.pp <= 1e-24 * Math.max(1, f.vv);
  f.rZero = exact ? f.rr.isZero() : f.rr <= 1e-24 * Math.max(1, f.vv);
  // another point w = p + t·u of W, u the first basis direction (exact when t and everything else are)
  if (f.dim >= 1 && f.dim < n) {
    const u = exact ? f.basis[0] : nullDir(f);
    const t = exact ? q(st.t, 10) : st.t / 10;
    f.w = exact ? f.p.map((x, i) => x.add(t.mul(u[i]))) : f.p.map((x, i) => x + t * u[i]);
    const vw = exact ? f.v.map((x, i) => x.sub(f.w[i])) : f.v.map((x, i) => x - f.w[i]);
    f.vw2 = exact ? O.dotQ(vw, vw) : vw.reduce((s, x) => s + x * x, 0);
    const pw = exact ? f.p.map((x, i) => x.sub(f.w[i])) : f.p.map((x, i) => x - f.w[i]);
    f.pw2 = exact ? O.dotQ(pw, pw) : pw.reduce((s, x) => s + x * x, 0);
  }
  // an oblique projection onto the line along d (plane only)
  if (st.obl && n === 2 && kind === 1 && f.dim === 1) {
    const rd = st.d2.d.map((t) => readEntry(t, { allowApprox: true }));
    if (rd.every((r) => r.ok)) {
      const dv = rd.map((r) => r.value), s = span[0];
      if (exact && dv.every(isExact)) {
        const M = [[s[0], dv[0]], [s[1], dv[1]]], Mi = L.inverse(L.EXACT, M);
        if (Mi) {
          const Po = L.mmul(L.EXACT, L.mmul(L.EXACT, M, [[q(1), q(0)], [q(0), q(0)]]), Mi), c = O.projectionChecks(Po);
          const po = L.mvec(L.EXACT, Po, f.v), ro = f.v.map((x, i) => x.sub(po[i]));
          f.obl = { ok: true, P: Po, idem: c.idempotent, sym: c.symmetric, p: po, r: ro, rr: O.dotQ(ro, ro), dot: O.dotQ(ro, s), d: dv, perpD: O.dotQ(dv, s).isZero() };
        } else f.obl = { ok: false, why: 'd lies on the line, so it cannot say how to move onto the line' };
      } else f.obl = { ok: false, why: 'the oblique projection is shown for exact entries only' };
    }
  }
  return f;
}
function nullDir(f) { const b = f.span.find((s) => Math.hypot(...s) > 0); const nb = Math.hypot(...b); return b.map((x) => x / nb); }

// ------------------------------------------------------------------ readouts

const nH = (x) => (isExact(x) ? numHTML(x) : `${numText(x)}`);
const vecH = (v) => `(${v.map((x) => (isExact(x) ? numHTML(x) : numText(x))).join(', ')})`;
const vecS = (v) => `(${v.map(numSpeech).join(', ')})`;
const rootH = (k) => (isExact(k) ? O.radHTML(O.rootOf(k)) : numText(Math.sqrt(k)));
const sqH = (k) => (isExact(k) ? numHTML(k) : `${numText(k)}`);
function readouts(f) {
  const n = f.n, wName = f.kind === 'full' ? `all of ℝ${n === 2 ? '²' : '³'}` : f.dim === 0 ? 'only the zero vector' : f.dim === 1 ? 'a line through 0' : f.dim === 2 && n === 3 ? 'a plane through 0' : `all of ℝ${n === 2 ? '²' : '³'}`;
  let w = `W is ${wName} (dimension ${f.dim})`;
  if (f.dependent) w += f.exact ? `: the spanning vectors are dependent, so W is spanned by ${f.basis.length ? f.basis.map(vecH).join(' and ') : 'nothing'} alone, and the projection is the same` : `: the spanning vectors are numerically dependent (estimated rank ${f.dim}); the page projects onto the span they actually have`;
  if (f.converged === false) w += '. The singular value decomposition behind this approximate projection did not settle, so treat the numbers as unconfirmed';
  if (f.nearly) w += `. Warning: s₁ and s₂ are nearly dependent (σ₁/σ₂ of the matrix [s₁ s₂], its condition number as a basis of W, is ${numText(f.cond)}), so the plane they span is sensitive to tiny changes in them`;
  w += `. W<sup>⊥</sup> has dimension ${n - f.dim}.`;
  $('#la-w').innerHTML = w;
  const coeffs = f.dim && f.kind !== 'full' && f.exact ? ` = ${f.coeffs.map((c, i) => `${numHTML(c)}·${f.basis.length === f.span.length ? ['s₁', 's₂'][i] : `b${['₁', '₂'][i]}`}`).join(' + ')}` : '';
  $('#la-p').innerHTML = `p = ${vecH(f.p)}${coeffs}${f.dim === 0 ? ': nothing to project onto' : f.kind === 'full' ? ': p = v, since v is already in W' : ''}`;
  $('#la-r').innerHTML = `r = v − p = ${vecH(f.r)}${f.rZero ? ': v is in W' : ''}`;
  $('#la-dots').innerHTML = f.span.length && f.kind !== 'full' ? f.span.map((s, i) => `r·s${['₁', '₂'][i]} = ${f.exact ? numHTML(f.dots[i]) : `${numText(f.dots[i])}`}`).join('; ') + (f.exact ? ' (exactly 0: r is perpendicular to W)' : ' (0 up to rounding)') : f.dim === 0 ? 'every vector is perpendicular to {0}, so r = v' : 'W is everything, so r = 0';
  $('#la-len').innerHTML = `|v|² = ${sqH(f.vv)} = |p|² + |r|² = ${sqH(f.pp)} + ${sqH(f.rr)}. Distance from v to W: |r| = ${rootH(f.rr)}.`;
  $('#la-angle').innerHTML = f.angle === undefined ? 'not defined (v or s₁ is 0, or W has no line)' : f.exact && f.cos ? `cos θ = (v·s₁)/(|v| |s₁|) = ${O.radHTML(f.cos)}, θ ≈ ${f.angle.toFixed(2)}°${O.radNum(f.cos) === 0 ? ': a right angle' : ''}` : `θ ≈ ${f.angle.toFixed(2)}°`;
  const PmH = f.exact ? matrixHTML(f.P, { label: 'the projection matrix P', cls: 'la-matrix-inline' }) : matrixHTML(f.P, { label: 'the projection matrix P, approximately', cls: 'la-matrix-inline' });
  $('#la-pm').innerHTML = `P = ${f.dim && f.kind !== 'full' ? 'B(BᵀB)⁻¹Bᵀ = ' : ''}${PmH}${f.exact ? ` &nbsp;P² = P: ${f.checks.idempotent ? 'yes' : 'no'}; Pᵀ = P: ${f.checks.symmetric ? 'yes' : 'no'} (exactly)` : ` &nbsp;largest entry of P² − P ${numText(f.checksApprox.idem)}, of Pᵀ − P ${numText(f.checksApprox.sym)}`}`;
  $('#la-t').disabled = !f.w;
  $('#la-closest-out').innerHTML = f.w ? `w = ${vecH(f.w)}: |v − w|² = ${sqH(f.vw2)} = |r|² + |p − w|² = ${sqH(f.rr)} + ${sqH(f.pw2)}${(f.exact ? f.pw2.isZero() : f.pw2 < 1e-24) ? ', the smallest possible: w = p' : ', larger than |r|²'}` : 'needs a line or a plane (other subspaces have no other point to try, or every point is v itself)';
  $('#la-d-row').hidden = !st.obl;
  $('#la-obl-out').innerHTML = !st.obl ? '' : !f.obl ? 'Type d.' : !f.obl.ok ? f.obl.why : `along d the projection is ${vecH(f.obl.p)}; P = ${matrixHTML(f.obl.P, { label: 'the oblique projection matrix', cls: 'la-matrix-inline' })}. P² = P: ${f.obl.idem ? 'yes' : 'no'}; Pᵀ = P: ${f.obl.sym ? 'yes' : 'no'}. The leftover v − p has dot product ${numHTML(f.obl.dot)} with s₁${f.obl.perpD ? ': d is perpendicular to the line, so this is the orthogonal projection again' : ': not perpendicular, and |v − p|² = ' + numHTML(f.obl.rr) + ' is more than |r|² = ' + numHTML(f.rr)}.`;
  const lk = [];
  if (f.exact && f.kind !== 'full' && f.dim) {
    const B = f.span.filter((s) => s.some((x) => !x.isZero()));
    const M = B.length ? B[0].map((_, i) => B.map((s) => s[i])) : null;
    if (M && M[0].length <= 3) for (const [path, text, p] of [['/linear-algebra/gram-schmidt-qr/', 'Orthogonalize the spanning vectors (Gram–Schmidt)', { matrix: M }], ['/linear-algebra/least-squares/', 'Least squares: the closest A·x to v', { matrix: M, b: f.v }]]) { const href = link(path, p); if (href) lk.push(`<a href="${href}">${text}</a>`); }
  }
  $('#la-links').innerHTML = lk.length ? `Open in another explorer: ${lk.join(' · ')}` : '';
}

// ------------------------------------------------------------------ drawing

function draw2(f) {
  const vals = [f.v, f.p, ...f.span, ...(f.w ? [f.w] : []), ...(f.obl && f.obl.ok ? [f.obl.p, f.obl.d] : [])].map((v) => Math.max(...v.map((x) => Math.abs(num(x)))));
  P.R = NICE.find((r) => r >= Math.max(2, ...vals) * 1.15) || NICE[NICE.length - 1];
  P.set('grid0', gridMarkup(P, { cls: 'la-grid', step: P.R > 8 ? 2 : 1 }) + tickMarkup(P, P.R > 8 ? 4 : P.R > 5 ? 2 : 1));
  const vn = f.v.map(num), pn = f.p.map(num), rn = f.r.map(num);
  const fill = [], lines = [], vec = [], lab = [];
  if (f.dim === 2 || f.kind === 'full') fill.push('<rect class="la-sp-fill la-sp-col" x="0" y="0" width="600" height="600"/>');
  else if (f.dim === 1) { const u = (f.exact ? f.basis[0] : nullDir(f)).map(num); lines.push(lineMarkup(P, [0, 0], u, 'la-sp-line la-sp-col')); }
  else fill.push(`<circle class="la-sp-dot" cx="${fmtSvg(P.x(0))}" cy="${fmtSvg(P.y(0))}" r="7"/>`);
  if (f.dim === 1 && !f.rZero && !f.vZero) {   // right-angle mark at p
    const u = (f.exact ? f.basis[0] : nullDir(f)).map(num), nu = Math.hypot(...u), nr = Math.hypot(...rn), a = P.R / 22;
    const uu = u.map((x) => (x / nu) * a * (pn[0] * u[0] + pn[1] * u[1] > 0 ? -1 : 1)), rr = rn.map((x) => (x / nr) * a);
    lines.push(polylineMarkup(P, [[pn[0] + uu[0], pn[1] + uu[1]], [pn[0] + uu[0] + rr[0], pn[1] + uu[1] + rr[1]], [pn[0] + rr[0], pn[1] + rr[1]]], 'la-right'));
  }
  if (f.w) { const wn = f.w.map(num); lines.push(`<path class="la-wdist" d="M${P.pt(vn)}L${P.pt(wn)}"/><circle class="la-wdot" cx="${fmtSvg(P.x(wn[0]))}" cy="${fmtSvg(P.y(wn[1]))}" r="6"/>`); lab.push(labelMarkup(P, wn, 'w', 'la-label la-label-w', [0.3, -1])); }
  if (f.obl && f.obl.ok) { const po = f.obl.p.map(num); vec.push(arrowMarkup(P, [0, 0], po, 'la-arrow la-p la-obl')); lines.push(`<path class="la-obl-r" d="M${P.pt(po)}L${P.pt(vn)}"/>`); lab.push(labelMarkup(P, po, 'p along d', 'la-label', po)); }
  f.span.forEach((s, i) => { if (f.kind !== 'full') { const sn = s.map(num); if (Math.hypot(...sn) > 0) { vec.push(arrowMarkup(P, [0, 0], sn, `la-arrow ${i ? 'la-c2' : 'la-c1'} la-thin`, { head: 10, width: 5 })); lab.push(labelMarkup(P, sn, ['s₁', 's₂'][i], `la-label la-label-c${i + 1}`, sn)); } } });
  if (!f.pZero) { vec.push(arrowMarkup(P, [0, 0], pn, 'la-arrow la-p')); lab.push(labelMarkup(P, pn, 'p', 'la-label la-label-p', [pn[1], -pn[0]])); }
  if (!f.rZero) { vec.push(arrowMarkup(P, pn, vn, 'la-arrow la-r')); lab.push(labelMarkup(P, [(pn[0] + vn[0]) / 2, (pn[1] + vn[1]) / 2], 'r', 'la-label la-label-r', [rn[1], -rn[0]])); }
  if (!f.vZero) { vec.push(arrowMarkup(P, [0, 0], vn, 'la-arrow la-v')); lab.push(labelMarkup(P, vn, 'v', 'la-label la-label-v', vn)); }
  P.set('fill', fill.join('')); P.set('lines', lines.join('')); P.set('vectors', vec.join('')); P.set('labels', lab.join(''));
  handles.forEach((hd) => hd.place());
  $('#la-plane-desc').textContent = describe(f);
}
function draw3(f) {
  const all = [f.v, f.p, ...f.span].map((v) => Math.hypot(...v.map(num)));
  const sc = 2.6 / Math.max(1e-9, ...all);
  const s3 = (v) => v.map((x) => num(x) * sc);
  const items = [];
  if (f.kind === 'full' || f.dim === 3) items.push({ kind: 'space', cls: 'la-sp-cube la-sp-col', tag: 'W: all of ℝ³', tagCls: 'la-label-sp-col' });
  else if (f.dim === 2) items.push({ kind: 'plane', basis: (f.exact ? f.basis : f.span).map((b) => b.map(num)), cls: 'la-sp-plane la-sp-col', tag: 'W: a plane', tagCls: 'la-label-sp-col' });
  else if (f.dim === 1) items.push({ kind: 'line', dir: (f.exact ? f.basis[0] : nullDir(f)).map(num), cls: 'la-sp-line la-sp-col', tag: 'W: a line', tagCls: 'la-label-sp-col' });
  else items.push({ kind: 'point', at: [0, 0, 0], tag: 'W: only 0', tagCls: 'la-label-sp-col' });
  if (f.kind !== 'full') f.span.forEach((s, i) => { if (s.some((x) => num(x) !== 0)) items.push({ kind: 'arrow', to: s3(s), cls: `la-arrow ${i ? 'la-c2' : 'la-c1'} la-thin`, label: ['s₁', 's₂'][i], labelCls: `la-label la-label-c${i + 1}`, head: 10, width: 5 }); });
  if (!f.pZero) items.push({ kind: 'arrow', to: s3(f.p), cls: 'la-arrow la-p', label: 'p', labelCls: 'la-label la-label-p' });
  if (!f.rZero) items.push({ kind: 'arrow', from: s3(f.p), to: s3(f.v), cls: 'la-arrow la-r', label: 'r', labelCls: 'la-label la-label-r', labelAt: 'mid' });
  if (!f.vZero) items.push({ kind: 'arrow', to: s3(f.v), cls: 'la-arrow la-v', label: 'v', labelCls: 'la-label la-label-v' });
  if (!f.rZero && !f.vZero && f.dim >= 1 && f.dim < 3) {   // right-angle mark at p, between r and a direction of W
    const pn = s3(f.p), rn = s3(f.r).map((x) => x), nr = Math.hypot(...rn), a = 0.22;
    let u = Math.hypot(...pn) > 1e-9 ? pn.map((x) => -x) : (f.exact ? f.basis[0] : nullDir(f)).map(num);
    const nu = Math.hypot(...u); u = u.map((x) => (x / nu) * a); const rr = rn.map((x) => (x / nr) * a);
    items.push({ kind: 'poly', pts: [[0, 1, 2].map((i) => pn[i] + u[i]), [0, 1, 2].map((i) => pn[i] + u[i] + rr[i]), [0, 1, 2].map((i) => pn[i] + rr[i])], cls: 'la-right' });
  }
  V3.render(items, { title: 'Projecting v onto a subspace of space', desc: describe(f) });
}
function describe(f) {
  const w = f.kind === 'full' ? 'all of the space' : f.dim === 0 ? 'only the zero vector' : f.dim === 1 ? 'a line' : 'a plane';
  return `W is ${w}. v = ${vecS(f.v)} projects to p = ${vecS(f.p)}; the residual r = ${vecS(f.r)} is perpendicular to W. The distance from v to W is ${isExact(f.rr) ? `${O.radSpeech(O.rootOf(f.rr))}, about ${(+Math.sqrt(num(f.rr)).toPrecision(4))}` : numText(Math.sqrt(num(f.rr))).replace('≈', 'about ')}.`;
}
function draw(f) { if (st.dim === 2) draw2(f); else draw3(f); }

// handles (plane only): v and s₁, on a grid of halves
const snapH = (p) => p.map((x) => Math.round(x * 2) / 2);
const toText = (x) => q(Math.round(x * 2), 2).toInput();
const handles = [['v', 'la-h-v', 'Tip of v'], ['s1', 'la-h-c1', 'Tip of s₁']].map(([key, cls, name]) => addHandle(P, svg2, {
  cls, get: () => { if (st.dim !== 2 || !facts || (key === 's1' && facts.kind !== 1)) return null; const r = readVec(D()[key]); return r.every((x) => x.ok) ? r.map((x) => num(x.value)) : null; },
  label: (p) => `${name}, now at (${p.map((x) => numText(x)).join(', ')}). Drag it, or use the arrow keys (steps of one half).`,
  snap: snapH, keyStep: () => 0.5,
  set: (p, how) => { if (how === 'end') return; D()[key] = p.map(toText); st.origin = 'learner'; writeInputs(); update(true, { announce: how !== 'drag' }); },
}));

// ------------------------------------------------------------------ update

function update(byLearner = false, { announce = true } = {}) {
  const f = analyse();
  if (f.error) { $('#la-msg').textContent = f.error; return; }
  $('#la-msg').textContent = '';
  facts = f; readouts(f); draw(f);
  const warn = [];
  if (!f.exact) warn.push('Approximate entries: the projection is computed from an orthonormal basis (the SVD of the spanning vectors), and every value is approximate (≈).');
  if (f.nearly) warn.push('The spanning vectors are nearly dependent: tiny changes in them can turn the plane noticeably.');
  $('#la-warning').hidden = !warn.length; $('#la-warning').textContent = warn.join(' ');
  if (byLearner && announce) live(describe(f));
  checkInv({ ...f, origin: st.origin, obl: f.obl }, byLearner && st.origin === 'learner');
}

const INV = [
  { id: 'perp', title: 'Nothing to project', when: (s) => s.kind === 1 && s.dim === 1 && s.pZero && !s.vZero },
  { id: 'inside', title: 'Already there', when: (s) => s.dim >= 1 && s.dim < s.n && s.kind !== 'full' && s.rZero && !s.vZero },
  { id: 'dependent', title: 'Two vectors, one line', when: (s) => s.n === 3 && s.kind === 2 && s.dim === 1 && s.span.every((v) => v.some((x) => num(x) !== 0)) },
  { id: 'oblique', title: 'Straighten it', when: (s) => s.obl && s.obl.ok && s.obl.perpD },
];

// ------------------------------------------------------------------ start

$('#la-dim2').addEventListener('click', () => setDim(2));
$('#la-dim3').addEventListener('click', () => setDim(3));
$$('[data-kind]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.kind; D().kind = k === 'full' ? 'full' : Number(k); st.origin = 'learner'; buildEditors(); update(true); }));
$('#la-t').addEventListener('input', () => { st.t = Number($('#la-t').value); update(true, { announce: false }); live(facts && facts.w ? `|v − w|² is ${numSpeech(facts.vw2)}, and |r|² is ${numSpeech(facts.rr)}.` : ''); });
$('#la-obl').addEventListener('change', () => { st.obl = $('#la-obl').checked; st.origin = 'learner'; update(true); });
$('#la-reset').addEventListener('click', () => { st.d2 = clone(DEF[2]); st.d3 = clone(DEF[3]); st.obl = false; $('#la-obl').checked = false; st.t = 5; $('#la-t').value = 5; V3.setCamera('default'); st.origin = 'preset'; setDim(st.dim, false); live('Back to the starting example.', true); });
V3.cameraButtons($('#la-cams'), '');

// a link from another explorer: #v=…&s1=…&s2=…&kind=1|2|0|full
function fromHash() {
  const hm = readHash(); if (!hm.has('v')) return false;
  const t = hm.get('v'), v3 = decodeVector(t, 3), v2 = decodeVector(t, 2), v = v3.ok ? v3 : v2;
  if (!v.ok) return false;
  const n = v3.ok ? 3 : 2, d = n === 2 ? st.d2 : st.d3;
  d.v = v.v.map((x) => x.toInput());
  for (const k of ['s1', 's2']) if (hm.has(k)) { const s = decodeVector(hm.get(k), n); if (s.ok) d[k] = s.v.map((x) => x.toInput()); }
  const kind = hm.get('kind'); d.kind = kind === 'full' ? 'full' : ['0', '1', '2'].includes(kind) ? Number(kind) : hm.has('s2') ? 2 : 1;
  if (n === 2 && d.kind === 2) d.kind = 1;
  st.dim = n; st.origin = 'link';
  return true;
}
fromHash();
addEventListener('hashchange', () => { if (fromHash()) setDim(st.dim, false); });
labProgress('orthogonality-projections').then((p) => { progress = p; p.visit(); checkInv = investigations(document, INV, p, live); });
setDim(st.dim, false);
document.documentElement.classList.add('la-ready');
collapseOnPhones();
expandable(document.querySelector('.la-figure'));
window.__la = { st, get facts() { return facts; }, update, setDim, loadPreset };
