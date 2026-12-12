// Fundamental subspaces (Linearia, Milestone 2C): the row space and null space of an m × n matrix A in the domain
// ℝⁿ, its column space and left null space in the codomain ℝᵐ, their dimensions, bases and right angles. Everything
// is exact (spaces.js on top of linalg.js). Pictures for ℝ² and ℝ³; ℝ¹ and ℝ⁴ and up are shown algebraically.

import { Q } from './rational.js';
import * as L from './linalg.js';
import { fourSubspaces, project, dot } from './spaces.js';
import { createPlane, gridMarkup, tickMarkup, arrowMarkup, labelMarkup, lineMarkup, fmtSvg } from './plane.js';
import { createSpace } from './space3.js';
import { $, $$, h, readEntry, numText, numHTML, numSpeech, matrixHTML, announcer, labProgress, investigations, collapseOnPhones } from './ui.js';
import { readHash, decodeMatrix, link } from './share.js';

const F = L.EXACT;
const q = (n, d = 1) => Q.of(n, d);
const num = (x) => x.toNumber();
const SUP = (k) => String(k).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
const RN = (k) => `ℝ${SUP(k)}`;
const vecHTML = (v) => `(${v.map((x) => numHTML(x)).join(', ')})`;
const vecText = (v) => `(${v.map((x) => numText(x)).join(', ')})`;
const vecSpeech = (v) => `(${v.map(numSpeech).join(', ')})`;
const isZeroV = (v) => v.every((x) => x.isZero());
const MAX = { rows: 4, cols: 5 };

const P = (rows) => rows.map((r) => r.map((x) => (typeof x === 'string' ? x : String(x))));
const PRESETS = {
  deficient: { A: P([[1, 2, 3], [2, 4, 6], [1, 1, 1]]), x: [1, 0, 0], y: [1, 1, 1] },
  rank1: { A: P([[1, 2, 1], [2, 4, 2], [3, 6, 3]]), x: [1, 1, 1], y: [1, 0, 0] },
  tall: { A: P([[1, 0], [0, 1], [1, 1]]), x: [1, 2], y: [1, 1, 0] },
  wide: { A: P([[1, 2, 0], [0, 1, 1]]), x: [1, 1, 1], y: [1, 2] },
  invertible: { A: P([[2, 1, 0], [1, 3, 1], [0, 1, 2]]), x: [1, 1, 0], y: [1, 0, 1] },
  zero: { A: P([[0, 0, 0], [0, 0, 0]]), x: [1, 2, 1], y: [1, 1] },
  flat2: { A: P([[1, 2], [2, 4]]), x: [2, 1], y: [1, 3] },
  r4: { A: P([[1, 0, 2, 1], [0, 1, 1, -1]]), x: [1, 1, 1, 1], y: [1, 1] },
};
const st = { text: PRESETS.deficient.A.map((r) => r.slice()), A: null, x: [], y: [], xText: [], yText: [] };
let facts = null, progress = null, checkInv = () => {};
const live = announcer($('#la-live') || h('p'));

// ------------------------------------------------------------------ editing

const rows = () => st.text.length, cols = () => st.text[0].length;
function buildGrid() {
  const g = $('#la-grid'); g.innerHTML = '';
  g.style.gridTemplateColumns = `repeat(${cols()}, minmax(0, 1fr))`;
  st.text.forEach((row, i) => row.forEach((t, j) => {
    const id = `la-e-${i}-${j}`;
    const inp = h('input', { class: 'la-entry', id, value: t, autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'la-grid-help la-msg' });
    inp.addEventListener('input', () => { st.text[i][j] = inp.value; readMatrix(true); });
    g.append(h('label', { class: 'kv-visually-hidden', for: id, text: `Row ${i + 1}, column ${j + 1}` }), inp);
  }));
  $('#la-rows').value = String(rows()); $('#la-cols').value = String(cols());
}
function buildVec(which, n) {
  const box = $(`#la-${which}`), arr = which === 'x' ? 'xText' : 'yText';
  st[arr] = Array.from({ length: n }, (_, k) => st[arr][k] ?? (k === 0 ? '1' : '0'));
  box.innerHTML = '';
  st[arr].forEach((t, k) => {
    const id = `la-${which}${k}`;
    const inp = h('input', { class: 'la-entry la-entry-sm', id, value: t, autocomplete: 'off', spellcheck: 'false' });
    inp.addEventListener('input', () => { st[arr][k] = inp.value; readMatrix(true); });
    box.append(h('label', { class: 'kv-visually-hidden', for: id, text: `${which} entry ${k + 1}` }), inp);
  });
}
function readVec(arr) { return st[arr].map((t) => readEntry(t)); }
function readMatrix(byLearner) {
  const msg = $('#la-msg'); msg.textContent = '';
  let bad = null;
  const vals = st.text.map((row, i) => row.map((t, j) => { const r = readEntry(t); const el = $(`#la-e-${i}-${j}`); if (el) el.setAttribute('aria-invalid', String(!r.ok)); if (!r.ok && !bad) bad = `Row ${i + 1}, column ${j + 1}: ${r.error}`; return r.value; }));
  const xs = readVec('xText'), ys = readVec('yText');
  xs.forEach((r, k) => { const el = $(`#la-x${k}`); if (el) el.setAttribute('aria-invalid', String(!r.ok)); if (!r.ok && !bad) bad = `x, entry ${k + 1}: ${r.error}`; });
  ys.forEach((r, k) => { const el = $(`#la-y${k}`); if (el) el.setAttribute('aria-invalid', String(!r.ok)); if (!r.ok && !bad) bad = `y, entry ${k + 1}: ${r.error}`; });
  if (bad) { msg.textContent = bad + '. The rest of the page shows the last valid entries.'; return; }
  st.A = vals; st.x = xs.map((r) => r.value); st.y = ys.map((r) => r.value);
  update(byLearner);
}
function resize(m, n) {
  st.text = Array.from({ length: m }, (_, i) => Array.from({ length: n }, (_, j) => st.text[i]?.[j] ?? '0'));
  buildGrid(); buildVec('x', n); buildVec('y', m); readMatrix(true);
}
function loadPreset(name) {
  const p = PRESETS[name];
  st.text = p.A.map((r) => r.slice()); st.xText = p.x.map(String); st.yText = p.y.map(String);
  freshExample = true;
  buildGrid(); buildVec('x', cols()); buildVec('y', rows()); readMatrix(false);
}

// ------------------------------------------------------------------ views

const views = {
  dom: { two: createPlane($('#la-dom2'), { range: 4, layers: ['grid0', 'fill', 'lines', 'vectors', 'labels'] }), three: null, svg2: $('#la-dom2'), svg3: $('#la-dom3'), alg: $('#la-dom-alg'), cams: $('#la-cams-dom') },
  cod: { two: createPlane($('#la-cod2'), { range: 4, layers: ['grid0', 'fill', 'lines', 'vectors', 'labels'] }), three: null, svg2: $('#la-cod2'), svg3: $('#la-cod3'), alg: $('#la-cod-alg'), cams: $('#la-cams-cod') },
};
views.dom.three = createSpace(views.dom.svg3, { R: 3.2, onChange: () => drawViews() });
views.cod.three = createSpace(views.cod.svg3, { R: 3.2, onChange: () => drawViews() });
views.dom.three.cameraButtons(views.dom.cams, 'Domain: ');
views.cod.three.cameraButtons(views.cod.cams, 'Codomain: ');

const NICE = [2, 3, 4, 5, 8, 12, 20];
const SIDES = {
  dom: (f) => ({ dim: f.n, A: { basis: f.row, name: 'row space', cls: 'row' }, B: { basis: f.null, name: 'null space', cls: 'null' },
    arrows: [{ v: f.xs.parallel, cls: 'la-c2', label: 'x_row' }, { v: f.x, from: null, cls: 'la-sum', label: 'x' }, { v: f.x, from: f.xs.parallel, cls: 'la-k', label: 'x_null' }], right: [f.xs.parallel, f.xs.perp] }),
  cod: (f) => ({ dim: f.m, A: { basis: f.col, name: 'column space', cls: 'col' }, B: { basis: f.leftNull, name: 'left null space', cls: 'lnull' },
    arrows: [{ v: f.Ax, cls: 'la-sum', label: 'A·x' }, { v: f.ys.parallel, cls: 'la-im', label: 'y_col' }, { v: f.y, cls: 'la-c3', label: 'y' }, { v: f.y, from: f.ys.parallel, cls: 'la-v', label: 'y_left' }], right: [f.ys.parallel, f.ys.perp] }),
};
function drawViews() {
  if (!facts) return;
  for (const side of ['dom', 'cod']) {
    const V = views[side], S = SIDES[side](facts), d = S.dim;
    const kind = d === 2 ? 'two' : d === 3 ? 'three' : 'alg';
    V.svg2.toggleAttribute('hidden', kind !== 'two'); V.svg3.toggleAttribute('hidden', kind !== 'three'); V.alg.hidden = kind !== 'alg'; V.cams.hidden = kind !== 'three';
    $(`#la-${side}-name`).textContent = `${side === 'dom' ? 'Domain' : 'Codomain'} ${RN(d)}`;
    const desc = describeSide(side, S);
    $(`#la-${side}-desc`).textContent = desc;
    if (kind === 'two') draw2(V.two, S);
    else if (kind === 'three') draw3(V.three, S, desc);
    else V.alg.innerHTML = algHTML(side, S);
  }
}
function draw2(Pl, S) {
  const vs = S.arrows.flatMap((a) => [a.v, a.from || [q(0), q(0)]]).map((v) => v.map(num));
  const big = Math.max(1, ...vs.flat().map(Math.abs));
  Pl.R = NICE.find((r) => r >= big * 1.15) || NICE[NICE.length - 1];
  Pl.set('grid0', gridMarkup(Pl, { cls: 'la-grid', step: Pl.R > 8 ? 2 : 1 }) + tickMarkup(Pl, Pl.R > 8 ? 4 : Pl.R > 4 ? 2 : 1));
  const fill = [], lines = [], vec = [], lab = [];
  for (const sp of [S.A, S.B]) {
    const k = sp.basis.length;
    if (k === 2) fill.push(`<rect class="la-sp-fill la-sp-${sp.cls}" x="0" y="0" width="600" height="600"/>`);
    else if (k === 1) lines.push(lineMarkup(Pl, [0, 0], sp.basis[0].map(num), `la-sp-line la-sp-${sp.cls}`));
  }
  const [par, perp] = S.right.map((v) => v.map(num));
  if (Math.hypot(...par) > 1e-12 && Math.hypot(...perp) > 1e-12) {   // right-angle mark at the tip of the parallel part
    const u = par.map((c) => c / Math.hypot(...par)), w = perp.map((c) => c / Math.hypot(...perp)), s = Pl.R / 22;
    const pts = [par, [par[0] - u[0] * s, par[1] - u[1] * s], [par[0] - u[0] * s + w[0] * s, par[1] - u[1] * s + w[1] * s], [par[0] + w[0] * s, par[1] + w[1] * s]];
    lines.push(`<polyline class="la-right" points="${pts.slice(1).map((p) => Pl.pt(p)).join(' ')}"/>`);
  }
  for (const a of S.arrows) {
    const to = a.v.map(num), from = a.from ? a.from.map(num) : [0, 0];
    if (Math.hypot(to[0] - from[0], to[1] - from[1]) < 1e-12) continue;
    vec.push(arrowMarkup(Pl, from, to, `la-arrow ${a.cls}`));
    const mid = a.from ? [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] : to, dv = a.from ? [-(to[1] - from[1]), to[0] - from[0]] : [to[0] - from[0], to[1] - from[1]];
    lab.push(labelMarkup(Pl, mid, a.label.replace('_', ' '), `la-label la-label-${a.cls.replace('la-', '')}`, dv[0] || dv[1] ? dv : [1, 1]));
  }
  Pl.set('fill', fill.join('')); Pl.set('lines', lines.join('')); Pl.set('vectors', vec.join('')); Pl.set('labels', lab.join(''));
}
function draw3(V3, S, desc) {
  const vs = S.arrows.flatMap((a) => [a.v, a.from || [q(0), q(0), q(0)]]).map((v) => v.map(num));
  const big = Math.max(...vs.map((v) => Math.hypot(...v)));
  const sc = big > 0 ? 2.6 / big : 1;   // the longest arrow is drawn 2.6 units long; the title states the scale
  const items = [];
  for (const sp of [S.A, S.B]) {
    const k = sp.basis.length, b = sp.basis.map((v) => v.map(num));
    if (k === 3) items.push({ kind: 'space', cls: `la-sp-cube la-sp-${sp.cls}`, tag: `${sp.name}: all of ℝ³`, tagCls: `la-label-sp-${sp.cls}` });
    else if (k === 2) items.push({ kind: 'plane', basis: b, cls: `la-sp-plane la-sp-${sp.cls}`, tag: `${sp.name}: a plane`, tagCls: `la-label-sp-${sp.cls}` });
    else if (k === 1) items.push({ kind: 'line', dir: b[0], cls: `la-sp-line la-sp-${sp.cls}`, tag: `${sp.name}: a line`, tagCls: `la-label-sp-${sp.cls}` });
    else items.push({ kind: 'point', at: [0, 0, 0], tag: `${sp.name}: only 0`, tagCls: `la-label-sp-${sp.cls}` });
  }
  for (const a of S.arrows) {
    const to = a.v.map((x) => num(x) * sc), from = a.from ? a.from.map((x) => num(x) * sc) : undefined;
    if (Math.hypot(...to.map((c, i) => c - (from ? from[i] : 0))) < 1e-12) continue;
    items.push({ kind: 'arrow', to, from, cls: `la-arrow ${a.cls}`, label: a.label.replace('_', ' '), labelCls: `la-label la-label-${a.cls.replace('la-', '')}`, labelAt: a.from ? 'mid' : 'tip' });
  }
  V3.render(items, { title: `${S.A.name} and ${S.B.name}${Math.abs(sc - 1) > 0.01 ? ` (arrows drawn at ${Math.round(sc * 100)}% of their length; the spaces are not affected)` : ''}`, desc });
}
function spanText(basis, dim, html = true) {
  const show = html ? vecHTML : vecText;
  if (!basis.length) return 'only the zero vector';
  if (basis.length === dim) return `all of ${RN(dim)}`;
  return `${basis.length === 1 ? 'the line through 0 and ' : basis.length === 2 ? 'the plane through 0 spanned by ' : `the ${basis.length}-dimensional subspace spanned by `}${basis.map(show).join(basis.length === 2 ? ' and ' : ', ')}`;
}
function describeSide(side, S) {
  const f = facts;
  return side === 'dom'
    ? `Domain ${RN(S.dim)}. Row space: ${spanText(S.A.basis, S.dim, false)}. Null space: ${spanText(S.B.basis, S.dim, false)}. x = ${vecText(f.x)} splits as ${vecText(f.xs.parallel)} in the row space plus ${vecText(f.xs.perp)} in the null space.`
    : `Codomain ${RN(S.dim)}. Column space: ${spanText(S.A.basis, S.dim, false)}. Left null space: ${spanText(S.B.basis, S.dim, false)}. A·x = ${vecText(f.Ax)}, in the column space. y = ${vecText(f.y)} splits as ${vecText(f.ys.parallel)} plus ${vecText(f.ys.perp)}.`;
}
function algHTML(side, S) {
  const f = facts, d = S.dim;
  const why = d === 1 ? `${RN(1)} is a single line of numbers, so the two spaces are either {0} or all of it.` : `${RN(d)} has ${d} independent directions; a flat picture would hide some of them, so the spaces are listed instead.`;
  const parts = side === 'dom' ? [f.x, f.xs.parallel, f.xs.perp, 'x', 'row space', 'null space'] : [f.y, f.ys.parallel, f.ys.perp, 'y', 'column space', 'left null space'];
  return `<p class="la-alg-why">${why}</p><p><b class="la-c-${S.A.cls}">${S.A.name[0].toUpperCase() + S.A.name.slice(1)}</b> (dimension ${S.A.basis.length}): ${spanText(S.A.basis, d)}.</p><p><b class="la-c-${S.B.cls}">${S.B.name[0].toUpperCase() + S.B.name.slice(1)}</b> (dimension ${S.B.basis.length}): ${spanText(S.B.basis, d)}.</p><p>${parts[3]} = ${vecHTML(parts[0])} = ${vecHTML(parts[1])} (${parts[4]}) + ${vecHTML(parts[2])} (${parts[5]}).</p>${side === 'cod' ? `<p>A·x = ${vecHTML(f.Ax)}, in the column space.</p>` : ''}`;
}

// ------------------------------------------------------------------ readouts

function colsMarked(A, pivots) {
  const rowsHTML = A.map((r) => `<tr>${r.map((x, j) => `<td class="${pivots.includes(j) ? 'la-pivotcol' : ''}">${numHTML(x)}</td>`).join('')}</tr>`).join('');
  return `<table class="la-matrix" aria-label="A, ${A.length} by ${A[0].length}, pivot columns ${pivots.map((p) => p + 1).join(', ') || 'none'} marked"><tbody>${rowsHTML}</tbody></table>`;
}
function readouts(f) {
  const piv = f.pivots.map((j, i) => [i, j]);
  $('#la-mats').innerHTML = `<div><p class="la-cap">A (pivot columns shaded)</p>${colsMarked(f.A, f.pivots)}</div><div><p class="la-cap">rref(A) (pivots outlined)</p>${matrixHTML(f.R, { label: 'rref of A', pivots: piv })}</div>`;
  const row = (dt, dd) => `<div><dt>${dt}</dt><dd>${dd}</dd></div>`;
  $('#la-nums').innerHTML = [
    row('Shape', `${f.m} × ${f.n}: A takes x in ${RN(f.n)} (the domain) to A·x in ${RN(f.m)} (the codomain)`),
    row('Rank r', `${f.rank}: ${f.rank} pivot${f.rank === 1 ? '' : 's'}, in column${f.rank === 1 ? '' : 's'} ${f.pivots.map((p) => p + 1).join(', ') || 'none'}`),
    row('Nullity', `n − r = ${f.n} − ${f.rank} = ${f.nullity}`),
    row('Left nullity', `m − r = ${f.m} − ${f.rank} = ${f.leftNullity}`),
    row('Kernel', `the null space N(A): ${spanText(f.null, f.n)}`),
    row('Image', `the column space C(A): ${spanText(f.col, f.m)}`),
  ].join('');
  const box = (cls, name, sym, home, dim, basis, how, check) => `<div class="la-space-box la-box-${cls}"><h4>${name} <span class="la-sym">${sym} ⊂ ${RN(home)}</span></h4><p class="la-dim">dimension ${dim}</p><p>${basis.length ? `Basis: ${basis.map(vecHTML).join(', ')}` : 'Only the zero vector (no basis vectors).'}</p><p class="la-help">${how}</p>${check ? `<p class="la-help">${check}</p>` : ''}</div>`;
  $('#la-spaces').innerHTML = `<div class="la-space-side"><p class="la-side-h">In the domain ${RN(f.n)}</p>${box('row', 'Row space', 'C(Aᵀ)', f.n, f.rank, f.row, 'The nonzero rows of rref(A).')}${box('null', 'Null space', 'N(A)', f.n, f.nullity, f.null, 'One vector per free column of rref(A): set that free variable to 1, the others to 0.', f.null.length ? 'Check: A times each one gives the zero vector.' : '')}</div>`
    + `<div class="la-space-side"><p class="la-side-h">In the codomain ${RN(f.m)}</p>${box('col', 'Column space', 'C(A)', f.m, f.rank, f.col, 'The pivot columns of A itself (not of rref(A)).')}${box('lnull', 'Left null space', 'N(Aᵀ)', f.m, f.leftNullity, f.leftNull, 'The null space of Aᵀ: every y with yᵀA = 0.', f.leftNull.length ? `Check: each one times A gives the zero row.` : '')}</div>`;
  const zeroAxn = isZeroV(L.mvec(F, f.A, f.xs.perp));
  $('#la-eqs').innerHTML = `<p><b>Rank and nullity.</b> r + (n − r) = ${f.rank} + ${f.nullity} = ${f.n}, the dimension of the domain. r + (m − r) = ${f.rank} + ${f.leftNullity} = ${f.m}, the dimension of the codomain.</p>`
    + `<p><b>Your x.</b> x = ${vecHTML(f.x)} = ${vecHTML(f.xs.parallel)} + ${vecHTML(f.xs.perp)}: the first part is in the row space, the second in the null space, and their dot product is ${numHTML(dot(F, f.xs.parallel, f.xs.perp))}. A sends the second part to 0${zeroAxn ? '' : ' (this check failed, which should be impossible)'}, so A·x = A·x<sub>row</sub> = ${vecHTML(f.Ax)}.</p>`
    + `<p><b>Your y.</b> y = ${vecHTML(f.y)} = ${vecHTML(f.ys.parallel)} + ${vecHTML(f.ys.perp)}: the first part is in the column space (so A·x = ${vecHTML(f.ys.parallel)} has a solution), the second in the left null space. ${isZeroV(f.ys.perp) ? 'So y itself is in the column space: A·x = y can be solved.' : 'Because that second part is not 0, y is not in the column space: A·x = y has no solution.'}</p>`;
  whyPivots(f);
  fillOrth();
  const lk = [];
  const rr = link('/linear-algebra/row-reduction/', { matrix: f.A });
  if (rr && f.m <= 6 && f.n <= 7) lk.push(`<a href="${rr}">Row reduce A step by step</a>`);
  if (f.m === 2 && f.n === 2) {
    const t = link('/linear-algebra/matrix-transformations/', { matrix: f.A }), e = link('/linear-algebra/eigenvalues-eigenvectors/', { matrix: f.A });
    if (t) lk.push(`<a href="${t}">See A as a transformation of the plane</a>`);
    if (e) lk.push(`<a href="${e}">Find the eigenvectors of A</a>`);
  }
  // Milestone 2D: project y onto the column space, or find the least-squares x for A·x = y
  if ((f.m === 2 || f.m === 3) && f.rank >= 1 && f.rank < f.m && f.rank <= 2) {
    const pj = link('/linear-algebra/orthogonality-projections/', { v: f.y, s1: f.col[0], ...(f.rank === 2 ? { s2: f.col[1] } : {}) });
    if (pj) lk.push(`<a href="${pj}">Project y onto the column space</a>`);
  }
  if (f.m >= 2 && f.m <= 5 && f.n <= 3) { const ls = link('/linear-algebra/least-squares/', { matrix: f.A, b: f.y }); if (ls) lk.push(`<a href="${ls}">The least-squares solution of A·x = y</a>`); }
  $('#la-links').innerHTML = lk.length ? `Open in another explorer: ${lk.join(' · ')}` : '';
}
function whyPivots(f) {
  const out = [];
  if (!f.rank) { $('#la-why-pivots').innerHTML = '<p>A is the zero matrix: it has no pivots, its column space and row space are both {0}, and there is nothing to choose.</p>'; return f; }
  const pc = f.pivots.map((p) => `column ${p + 1}`).join(', ');
  out.push(`<p>The pivots of rref(A) are in ${pc}. ${f.columnRelations.length ? 'The other columns are combinations of these, and the coefficients are the same in A and in its RREF:' : 'Every column is a pivot column, so the columns of A are independent and all of them are needed.'}</p>`);
  if (f.columnRelations.length) {
    out.push('<ul>' + f.columnRelations.map(({ col, coeffs }) => `<li>In rref(A), column ${col + 1} is ${vecHTML(L.col(f.R, col))} = ${coeffs.map((c, k) => `${numHTML(c)}·(column ${f.pivots[k] + 1})`).join(' + ')}. In A too: ${vecHTML(L.col(f.A, col))} = ${coeffs.map((c, k) => `${numHTML(c)}·${vecHTML(f.col[k])}`).join(' + ')}.</li>`).join('') + '</ul>');
  }
  const same = f.Rcols.every((v) => L.solve(F, L.fromColumns(f.col), v).status !== 'none');
  out.push(`<p>So the pivot columns <i>of A</i>, ${f.col.map(vecHTML).join(', ')}, are a basis of the column space C(A). The pivot columns of rref(A) are ${f.Rcols.map(vecHTML).join(', ')}: ${same ? 'here they happen to span the same space, because the rows of A are such that row reduction keeps the column space (for instance when A has full row rank). That is not true in general.' : `they span a different space: ${vecHTML(f.Rcols.find((v) => L.solve(F, L.fromColumns(f.col), v).status === 'none'))} is not a combination of the columns of A. Row operations changed the column space, which is why its basis is read from A.`}</p>`);
  out.push(`<p>Rows are the other way round. Each row of A is a combination of the nonzero rows of rref(A), with the row's own entries in the pivot columns as coefficients:</p><ul>${f.rowRelations.map((cf, i) => `<li>row ${i + 1} of A, ${vecHTML(f.A[i])} = ${cf.map((c, k) => `${numHTML(c)}·${vecHTML(f.row[k])}`).join(' + ')}</li>`).join('')}</ul><p>and each row of rref(A) is a combination of rows of A (row operations can be undone), so the two sets of rows span the same row space.</p>`);
  $('#la-why-pivots').innerHTML = out.join('');
}

// ------------------------------------------------------------------ the right-angle checker

let orthOpts = { u: [], w: [] };
function comboFrom(basis) { if (!basis.length) return null; let c; do { c = basis.map(() => q(Math.floor(Math.random() * 7) - 3)); } while (c.every((x) => x.isZero())); return { v: basis[0].map((_, i) => basis.reduce((s, b, k) => s.add(c[k].mul(b[i])), q(0))), how: c.map((x, k) => `${numText(x)}·b${k + 1}`).join(' + ') }; }
function fillOrth() {
  const f = facts, pair = $('#la-pair').value;
  const [U, W, nu, nw] = pair === 'dom' ? [f.row, f.null, 'row space', 'null space'] : [f.col, f.leftNull, 'column space', 'left null space'];
  const opts = (B, name) => (B.length ? [...B.map((v, k) => ({ label: `${name} basis vector ${k + 1}: ${vecText(v)}`, v })), { label: `a new random combination from the ${name}`, combo: B }] : [{ label: `the zero vector (the ${name} is {0})`, v: Array(pair === 'dom' ? f.n : f.m).fill(q(0)) }]);
  orthOpts = { u: opts(U, nu), w: opts(W, nw) };
  for (const [sel, list] of [['#la-u', orthOpts.u], ['#la-w', orthOpts.w]]) { const el = $(sel), keep = el.selectedIndex; el.innerHTML = list.map((o, i) => `<option value="${i}">${o.label}</option>`).join(''); if (keep >= 0 && keep < list.length) el.selectedIndex = keep; }
}
function computeDot() {
  const pick = (o) => (o.combo ? comboFrom(o.combo) : { v: o.v, how: null });
  const a = pick(orthOpts.u[$('#la-u').selectedIndex] || orthOpts.u[0]), b = pick(orthOpts.w[$('#la-w').selectedIndex] || orthOpts.w[0]);
  const d = dot(F, a.v, b.v);
  const terms = a.v.map((x, i) => `(${numText(x)})(${numText(b.v[i])})`).join(' + ');
  $('#la-dot-out').innerHTML = `${a.how ? `First vector: ${a.how} = ${vecHTML(a.v)}. ` : ''}${b.how ? `Second vector: ${b.how} = ${vecHTML(b.v)}. ` : ''}${vecHTML(a.v)} · ${vecHTML(b.v)} = ${terms} = <b>${numHTML(d)}</b>. ${d.isZero() ? (isZeroV(a.v) || isZeroV(b.v) ? 'Zero, but only because one of them is the zero vector.' : 'Zero: the two vectors are perpendicular, as every pair from these two spaces is.') : 'Not zero, which should be impossible for these two spaces.'}`;
  if ($('#la-pair').value === 'cod' && !isZeroV(a.v) && !isZeroV(b.v)) checkInv({ ...snapshot(), orthCod: true }, true);
}
$('#la-pair').addEventListener('change', fillOrth);
$('#la-dot').addEventListener('click', computeDot);

// ------------------------------------------------------------------ updates

function snapshot() {
  const f = facts;
  return { m: f.m, n: f.n, rank: f.rank, nullity: f.nullity, leftNullity: f.leftNullity, colDiffers: !f.Rcols.every((v) => L.solve(F, L.fromColumns(f.col), v).status !== 'none') && f.rank > 0, orthCod: false };
}
let freshExample = true;   // set when an example or a link is loaded: the 3D views pick a good camera once
function autoCameras() {
  for (const side of ['dom', 'cod']) {
    const S = SIDES[side](facts); if (S.dim !== 3) continue;
    const lines = [S.A, S.B].filter((sp) => sp.basis.length === 1).map((sp) => sp.basis[0].map(num));
    const normals = [S.A, S.B].filter((sp) => sp.basis.length === 2).map((sp) => { const [u, v] = sp.basis.map((b) => b.map(num)); return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; });
    views[side].three.bestCamera(lines, normals);
  }
}
function update(byLearner) {
  let s;
  try { s = fourSubspaces(F, st.A); } catch (e) { $('#la-msg').textContent = e.message || 'Those numbers are too large to work with exactly.'; return; }
  const x = st.x, y = st.y;
  facts = { ...s, A: st.A, x, y, Ax: L.mvec(F, st.A, x), xs: project(F, s.row, x), ys: project(F, s.col, y), Rcols: s.pivots.map((j) => L.col(s.R, j)) };
  readouts(facts);
  if (freshExample) { autoCameras(); freshExample = false; }
  drawViews();
  const text = `A is ${facts.m} by ${facts.n} with rank ${facts.rank}. Null space dimension ${facts.nullity}, left null space dimension ${facts.leftNullity}.`;
  if (byLearner) live(text);
  checkInv(snapshot(), byLearner);
}

const INV = [
  { id: 'null-plane', title: 'A plane of solutions', when: (s) => s.n === 3 && s.nullity === 2 },
  { id: 'tall-full', title: 'Nothing lost going in', when: (s) => s.m > s.n && s.nullity === 0 },
  { id: 'all-four', title: 'All four at once', when: (s) => s.rank > 0 && s.nullity > 0 && s.leftNullity > 0 },
  { id: 'right-angle', title: 'A right angle', when: (s) => s.orthCod },
  { id: 'col-differs', title: 'Different columns', when: (s) => s.colDiffers },
];

// ------------------------------------------------------------------ start

$('#la-rows').addEventListener('change', (e) => resize(+e.target.value, cols()));
$('#la-cols').addEventListener('change', (e) => resize(rows(), +e.target.value));
$('#la-reset').addEventListener('click', () => loadPreset('deficient'));
for (const b of $$('[data-preset]')) b.addEventListener('click', () => loadPreset(b.dataset.preset));
function fromHash() {
  const hm = readHash(); if (!hm.has('matrix')) return false;
  const r = decodeMatrix(hm.get('matrix'), { maxRows: MAX.rows, maxCols: MAX.cols });
  if (!r.ok) { $('#la-msg').textContent = 'The matrix in the link could not be read (exact numbers only, at most 4 rows and 5 columns); showing an example instead.'; return false; }
  st.text = r.M.map((row) => row.map((x) => x.toInput())); st.xText = []; st.yText = [];
  return true;
}
if (!fromHash()) { const p = PRESETS.deficient; st.xText = p.x.map(String); st.yText = p.y.map(String); }
buildGrid(); buildVec('x', cols()); buildVec('y', rows()); readMatrix(false);
document.documentElement.classList.add('la-ready');
addEventListener('hashchange', () => { if (fromHash()) { freshExample = true; buildGrid(); buildVec('x', cols()); buildVec('y', rows()); readMatrix(false); } });
labProgress('fundamental-subspaces').then((p) => { progress = p; p.visit(); checkInv = investigations(document, INV, p, live); });
window.__la = { st, get facts() { return facts; }, update, loadPreset };
collapseOnPhones();
