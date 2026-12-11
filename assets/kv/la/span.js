// Vectors, span and linear combinations, in the plane and in space. Vectors and weights are exact rationals; the
// facts (independence, span, basis, dimension) come from the engine on the matrix whose columns are the vectors.

import { Q } from './rational.js';
import * as L from './linalg.js';
import { createPlane, gridMarkup, tickMarkup, arrowMarkup, labelMarkup, lineMarkup, addHandle, fmtSvg } from './plane.js';
import { $, $$, h, readEntry, numText, numHTML, numSpeech, matrixHTML, announcer, labProgress, investigations } from './ui.js';

const F = L.EXACT;
const q = (n, d = 1) => Q.of(n, d);
const vq = (...xs) => xs.map((x) => (typeof x === 'string' ? Q.parse(x) : q(x)));
const num = (x) => x.toNumber();
const NAMES = ['u', 'v', 'w'], WEIGHTS = ['a', 'b', 'c'], CLS = ['la-c1', 'la-c2', 'la-c3'];
const S3 = {
  plane: { V: [vq(1, 0, 1), vq(0, 2, 1), vq(1, 1, 0)], third: false },
  line: { V: [vq(1, 1, 1), vq(-2, -2, -2), vq(0, 0, 1)], third: false },
  space: { V: [vq(1, 0, 0), vq(1, 2, 0), vq(0, 1, 2)], third: true },
  flat: { V: [vq(1, 0, 1), vq(2, 1, 0), vq(3, 1, 1)], third: true },   // w = u + v; the plane faces the default view
};
const st = {
  mode: '2d', third: false, lattice: true, targetOn: true, range: 5,
  d2: { V: [vq(2, 1), vq(-1, 2), vq(1, 1)], w: vq(1, 1, 1), T: vq(3, 4) },
  d3: { V: S3.plane.V.map((v) => v.slice()), w: vq('1/2', '1/2', '1/2'), third: false },
  yaw: -0.6, pitch: 0.45,
};
const live = announcer($('#la-live'));
let checkInv = () => {};
const D = () => (st.mode === '2d' ? st.d2 : st.d3);
const k = () => (st.mode === '2d' ? (st.third ? 3 : 2) : (st.d3.third ? 3 : 2));
const vecs = () => D().V.slice(0, k());
const weights = () => D().w.slice(0, k());
const vecText = (v) => `(${v.map((x) => numText(x)).join(', ')})`;
const vecHTML = (v) => `(${v.map((x) => numHTML(x)).join(', ')})`;
const vecSpeech = (v) => `(${v.map(numSpeech).join(', ')})`;
const combo = () => L.combination(F, weights(), vecs());

// ------------------------------------------------------------------ inputs

function buildInputs() {
  const g = $('#la-vecgrid'); g.innerHTML = '';
  const dim = st.mode === '2d' ? 2 : 3;
  for (let i = 0; i < k(); i++) {
    const row = h('div', { class: 'la-vrow', role: 'group', 'aria-label': `Vector ${NAMES[i]}` }, h('b', { class: 'la-vname ' + CLS[i] }, `${NAMES[i]} = (`));
    for (let j = 0; j < dim; j++) {
      const id = `la-${NAMES[i]}${j}`;
      const inp = h('input', { class: `la-entry la-entry-sm ${CLS[i]}`, id, value: D().V[i][j].toInput(), autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'la-vec-help la-vec-msg' });
      inp.addEventListener('input', () => {
        const r = readEntry(inp.value);
        if (!r.ok) { inp.setAttribute('aria-invalid', 'true'); $('#la-vec-msg').textContent = `${NAMES[i]}, entry ${j + 1}: ${r.error}.`; return; }
        inp.removeAttribute('aria-invalid'); if (!$$('#la-vecgrid [aria-invalid]').length) $('#la-vec-msg').textContent = '';
        D().V[i][j] = r.value; update(true);
      });
      row.append(h('label', { class: 'kv-visually-hidden', for: id, text: `${NAMES[i]}, ${['first', 'second', 'third'][j]} coordinate` }), inp, j < dim - 1 ? ',' : ')');
    }
    g.append(row);
  }
  const c = $('#la-coefs'); c.innerHTML = '';
  for (let i = 0; i < k(); i++) {
    const id = `la-w${i}`, wv = D().w[i];
    const range = h('input', { type: 'range', class: 'kv-range', id: id + '-r', min: '-3', max: '3', step: '0.1', value: String(Math.max(-3, Math.min(3, num(wv)))), 'aria-label': `Weight ${WEIGHTS[i]} on ${NAMES[i]}` });
    const box = h('input', { class: 'la-entry la-entry-sm', id, value: wv.toInput(), autocomplete: 'off', spellcheck: 'false' });
    range.addEventListener('input', () => { D().w[i] = q(Math.round(Number(range.value) * 10), 10); box.value = D().w[i].toInput(); box.removeAttribute('aria-invalid'); update(true); });
    box.addEventListener('input', () => {
      const r = readEntry(box.value);
      if (!r.ok) { box.setAttribute('aria-invalid', 'true'); $('#la-vec-msg').textContent = `Weight ${WEIGHTS[i]}: ${r.error}.`; return; }
      box.removeAttribute('aria-invalid'); $('#la-vec-msg').textContent = '';
      D().w[i] = r.value; range.value = String(Math.max(-3, Math.min(3, num(r.value)))); update(true);
    });
    c.append(h('div', { class: 'la-coef' }, h('label', { for: id, class: 'la-coef-label' }, h('b', {}, WEIGHTS[i]), ` (weight on ${NAMES[i]})`), range, box));
  }
  $('#la-key-w').hidden = k() < 3;
}
function syncInputs() {
  for (let i = 0; i < k(); i++) {
    D().V[i].forEach((x, j) => { const el = $(`#la-${NAMES[i]}${j}`); if (el && document.activeElement !== el) el.value = x.toInput(); });
    const box = $(`#la-w${i}`), r = $(`#la-w${i}-r`);
    if (box && document.activeElement !== box) box.value = D().w[i].toInput();
    if (r) r.value = String(Math.max(-3, Math.min(3, num(D().w[i]))));
  }
}

// ------------------------------------------------------------------ facts

function analyse() {
  const V = vecs(), ind = L.independence(F, V), bs = L.basisFrom(F, V), dim = st.mode === '2d' ? 2 : 3;
  return { V, ind, basis: bs, rank: bs.dimension, dim, A: L.fromColumns(V), comb: combo() };
}
// A dependency in words: the redundant vector as a combination of the others.
function dependencyText(f) {
  const c = f.ind.dependency, V = f.V;
  const zero = V.findIndex((v) => L.isZeroVector(F, v));
  if (zero >= 0) return `dependent: ${NAMES[zero]} is the zero vector, and 1·0 = 0 is a combination with a nonzero weight`;
  let j = c.length - 1; while (c[j].isZero()) j--;
  const terms = []; for (let i = 0; i < c.length; i++) { if (i === j || c[i].isZero()) continue; const coef = c[i].div(c[j]).neg(); terms.push({ coef, name: NAMES[i] }); }
  const expr = terms.map((t, n) => `${n === 0 ? (t.coef.sign() < 0 ? '−' : '') : (t.coef.sign() < 0 ? ' − ' : ' + ')}${t.coef.abs().isOne() ? '' : numHTML(t.coef.abs()) + '·'}${t.name}`).join('');
  return `dependent: <b>${NAMES[j]} = ${expr}</b>, so ${NAMES[j]} adds no new direction`;
}
// Integer normal vector of the plane spanned by p and q in space, for the equation n·x = 0.
function planeEquation(p, qv) {
  let n = L.cross(F, p, qv);
  let l = 1n; for (const x of n) { const d = x.d; l = (l * d) / gcdBig(l, d); }
  let ints = n.map((x) => (x.n * l) / x.d);
  let g = ints.reduce((a, b) => gcdBig(a, b < 0n ? -b : b), 0n) || 1n;
  ints = ints.map((x) => x / g);
  if ((ints.find((x) => x !== 0n) || 0n) < 0n) ints = ints.map((x) => -x);
  const vars = ['x', 'y', 'z'];
  const terms = ints.map((c, i) => ({ c, v: vars[i] })).filter((t) => t.c !== 0n);
  return terms.map((t, i) => `${i === 0 ? (t.c < 0n ? '−' : '') : t.c < 0n ? ' − ' : ' + '}${(t.c < 0n ? -t.c : t.c) === 1n ? '' : (t.c < 0n ? -t.c : t.c)}<var>${t.v}</var>`).join('') + ' = 0';
}
function gcdBig(a, b) { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; }

function writeFacts(f) {
  const names = f.V.map((_, i) => NAMES[i]), list = names.join(names.length === 2 ? ' and ' : ', ');
  $('#la-ind').innerHTML = f.ind.independent ? `yes: no combination of ${list} gives 0 except the one with all weights 0` : dependencyText(f);
  const space = f.dim === 2 ? 'the whole plane, ℝ²' : 'all of space, ℝ³';
  const bv = f.basis.basis;
  $('#la-span').innerHTML = f.rank === 0 ? 'only the zero vector' : f.rank === 1 ? `the line through 0 and ${vecHTML(bv[0])}`
    : f.rank === f.dim ? space : `the plane through 0 containing ${vecHTML(bv[0])} and ${vecHTML(bv[1])}: the points with ${planeEquation(bv[0], bv[1])}`;
  const extra = names.filter((_, i) => !f.basis.indices.includes(i));
  $('#la-basis').innerHTML = f.rank === 0 ? 'none needed: the span is just 0 (the empty set is its basis)' : `{${f.basis.indices.map((i) => NAMES[i]).join(', ')}} is a basis of ${f.rank === f.dim ? (f.dim === 2 ? 'ℝ²' : 'ℝ³') : 'the span'}${extra.length ? `; ${extra.join(' and ')} ${extra.length === 1 ? 'is' : 'are'} not needed` : ''}`;
  $('#la-dim').textContent = `${f.rank}${f.rank === f.dim ? ` (as large as ${f.dim === 2 ? 'the plane' : 'space'} allows)` : ''}`;
  $('#la-mat').innerHTML = `[${names.join(' ')}] = ${matrixHTML(f.A, { label: 'matrix with the vectors as columns', cls: 'la-matrix-inline' })}, rank ${f.rank}. <a href="/linear-algebra/row-reduction/#matrix=${encodeURIComponent(f.A.map((r) => r.map((x) => x.toInput()).join(',')).join(';'))}">Row reduce it</a>.`;
  const w = weights();
  $('#la-comb').innerHTML = `<p>${w.map((_, i) => `${WEIGHTS[i]}·${NAMES[i]}`).join(' + ')} = ${w.map((x, i) => `${x.sign() < 0 ? `(${numHTML(x)})` : numHTML(x)}·${vecHTML(f.V[i])}`).join(' + ')} = <b>${vecHTML(f.comb)}</b></p>`;
  // target
  const tb = $('#la-targetbox'); tb.hidden = st.mode !== '2d' || !st.targetOn;
  if (!tb.hidden) {
    const T = st.d2.T, hit = f.comb.every((x, i) => x.eq(T[i]));
    $('#la-target-text').innerHTML = `Target T = ${vecHTML(T)}. ${hit ? '<b>On target.</b>' : `The combination misses it by ${vecHTML(L.vsub(F, T, f.comb))}.`}`;
  }
}
function describe(f) {
  const parts = [f.V.map((v, i) => `${NAMES[i]} = ${vecSpeech(v)}`).join(', ') + '.'];
  parts.push(`The combination with weights ${weights().map(numSpeech).join(', ')} is ${vecSpeech(f.comb)}.`);
  parts.push(f.ind.independent ? 'The vectors are independent.' : 'The vectors are dependent.');
  parts.push(`They span ${f.rank === 0 ? 'only the zero vector' : f.rank === 1 ? 'a line' : f.rank === f.dim ? (f.dim === 2 ? 'the whole plane' : 'all of space') : 'a plane'}; dimension ${f.rank}.`);
  if (st.mode === '2d' && st.targetOn) parts.push(f.comb.every((x, i) => x.eq(st.d2.T[i])) ? 'The combination is on the target.' : `The target is at ${vecSpeech(st.d2.T)}.`);
  return parts.join(' ');
}

// ------------------------------------------------------------------ 2D drawing

const svg2 = $('#la-plane'), svg3 = $('#la-space');
const P = createPlane(svg2, { range: st.range, layers: ['grid0', 'fill', 'lattice', 'lines', 'vectors', 'labels'] });
const n2 = (v) => v.map(num);
function draw2(f) {
  P.set('grid0', gridMarkup(P, { cls: 'la-grid' }) + tickMarkup(P, P.R > 6 ? 2 : 1));
  const fill = [], lab = [];
  if (f.rank === 2) { fill.push(`<rect class="la-span-fill" x="0" y="0" width="600" height="600"/>`); lab.push(`<text class="la-label la-label-image" x="14" y="26">span: the whole plane</text>`); }
  else if (f.rank === 1) { const d = n2(f.basis.basis[0]); fill.push(lineMarkup(P, [0, 0], d, 'la-span-line')); const s = P.R * 0.78 / Math.hypot(...d); lab.push(labelMarkup(P, [d[0] * s, d[1] * s], 'span: a line', 'la-label la-label-image', [-d[1], d[0]])); }
  P.set('fill', fill.join(''));
  // whole-number combinations of the first two vectors
  const dots = [];
  if (st.lattice) {
    const [p, r] = [n2(f.V[0]), n2(f.V[1])];
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) {
      const x = i * p[0] + j * r[0], y = i * p[1] + j * r[1];
      if (Math.abs(x) <= P.R && Math.abs(y) <= P.R) dots.push(`<circle class="la-lattice" cx="${fmtSvg(P.x(x))}" cy="${fmtSvg(P.y(y))}" r="3"/>`);
    }
  }
  P.set('lattice', dots.join(''));
  const lines = [];
  if (st.targetOn) { const T = n2(st.d2.T), hit = f.comb.every((x, i) => x.eq(st.d2.T[i])); lines.push(`<circle class="la-target${hit ? ' la-target-hit' : ''}" cx="${fmtSvg(P.x(T[0]))}" cy="${fmtSvg(P.y(T[1]))}" r="14"/>`); lab.push(labelMarkup(P, T, 'T', 'la-label', [1, -1])); }
  P.set('lines', lines.join(''));
  // vectors and the tip-to-tail combination
  const out = [];
  let at = [0, 0];
  weights().forEach((wv, i) => {
    const step = n2(f.V[i]).map((x) => x * num(wv)), to = [at[0] + step[0], at[1] + step[1]];
    if (Math.hypot(...step) > 1e-9) out.push(arrowMarkup(P, at, to, `la-arrow la-ghost ${CLS[i]}`, { head: 10, width: 5 }));
    at = to;
  });
  f.V.forEach((v, i) => { const t = n2(v); out.push(arrowMarkup(P, [0, 0], t, `la-arrow ${CLS[i]}`)); lab.push(labelMarkup(P, t, NAMES[i], `la-label la-label-${['c1', 'c2', 'c3'][i]}`, t[0] || t[1] ? t : [1, 1])); });
  out.push(arrowMarkup(P, [0, 0], n2(f.comb), 'la-arrow la-sum'));
  lab.push(labelMarkup(P, n2(f.comb), weights().map((_, i) => `${WEIGHTS[i]}${NAMES[i]}`).join('+'), 'la-label la-label-sum', [n2(f.comb)[0] || -1, n2(f.comb)[1] || -1]));
  P.set('vectors', out.join(''));
  P.set('labels', lab.join(''));
  handles.forEach((hd) => hd.place());
}

// ------------------------------------------------------------------ 3D drawing (orthographic, turnable)

const R3 = 3.2;
function proj(p) {
  const [x, y, z] = p, cy = Math.cos(st.yaw), sy = Math.sin(st.yaw), cp = Math.cos(st.pitch), sp = Math.sin(st.pitch);
  const x1 = cy * x - sy * y, y1 = sy * x + cy * y;           // turn about the vertical z axis
  return [x1, cp * z - sp * y1, sp * z + cp * y1];          // tilt: screen x, screen y (up), depth (towards the viewer is smaller)
}
const P3 = { R: R3 * 1.45, x: (x) => ((x + R3 * 1.45) / (2 * R3 * 1.45)) * 600, y: (y) => ((R3 * 1.45 - y) / (2 * R3 * 1.45)) * 600 };
P3.pt = (p) => `${fmtSvg(P3.x(p[0]))},${fmtSvg(P3.y(p[1]))}`;
function draw3(f) {
  const out = [];
  // floor grid (z = 0) and axes
  const fl = [];
  for (let t = -3; t <= 3; t++) { const a = proj([t, -3, 0]), b = proj([t, 3, 0]), c = proj([-3, t, 0]), d = proj([3, t, 0]); fl.push(`M${P3.pt(a)}L${P3.pt(b)}M${P3.pt(c)}L${P3.pt(d)}`); }
  out.push(`<path class="la-grid" d="${fl.join('')}"/>`);
  for (const [ax, name] of [[[1, 0, 0], 'x'], [[0, 1, 0], 'y'], [[0, 0, 1], 'z']]) {
    const a = proj(ax.map((c) => -c * R3)), b = proj(ax.map((c) => c * R3));
    out.push(`<path class="la-grid-axis" d="M${P3.pt(a)}L${P3.pt(b)}"/>`, `<text class="la-label" x="${fmtSvg(P3.x(b[0]) + 6)}" y="${fmtSvg(P3.y(b[1]) - 6)}">${name}</text>`);
  }
  // the span
  const bv = f.basis.basis.map((v) => v.map(num));
  if (f.rank === 3) out.push(cubeMarkup(), `<text class="la-label la-label-image" x="14" y="26">span: all of space</text>`);
  else if (f.rank === 2) {
    const [e1, e2] = orthonormal(bv[0], bv[1]), s = R3 * 0.95;
    const corners = [[s, s], [s, -s], [-s, -s], [-s, s]].map(([a, b]) => proj([0, 1, 2].map((i) => a * e1[i] + b * e2[i])));
    out.push(`<polygon class="la-span-fill la-span-plane" points="${corners.map(P3.pt).join(' ')}"/>`, `<text class="la-label la-label-image" x="14" y="26">span: a plane</text>`);
  } else if (f.rank === 1) {
    const d = bv[0], n = Math.hypot(...d), a = proj(d.map((c) => (-c / n) * R3 * 1.3)), b = proj(d.map((c) => (c / n) * R3 * 1.3));
    out.push(`<path class="la-span-line" d="M${P3.pt(a)}L${P3.pt(b)}"/>`, `<text class="la-label la-label-image" x="14" y="26">span: a line</text>`);
  }
  // vectors, tip to tail, then the combination
  let at = [0, 0, 0];
  weights().forEach((wv, i) => {
    const step = f.V[i].map((x) => num(x) * num(wv)), to = at.map((c, j) => c + step[j]);
    if (Math.hypot(...step) > 1e-9) out.push(arrowMarkup(P3, proj(at), proj(to), `la-arrow la-ghost ${CLS[i]}`, { head: 10, width: 5 }));
    at = to;
  });
  f.V.forEach((v, i) => { const t = proj(v.map(num)); out.push(arrowMarkup(P3, [0, 0], t, `la-arrow ${CLS[i]}`), labelMarkup(P3, t, NAMES[i], `la-label la-label-${['c1', 'c2', 'c3'][i]}`, t[0] || t[1] ? t : [1, 1])); });
  const c3 = proj(f.comb.map(num));
  out.push(arrowMarkup(P3, [0, 0], c3, 'la-arrow la-sum'), labelMarkup(P3, c3, weights().map((_, i) => `${WEIGHTS[i]}${NAMES[i]}`).join('+'), 'la-label la-label-sum', [c3[0] || -1, c3[1] || -1]));
  const esc = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  svg3.innerHTML = `<title id="la-space-title">Vectors in space</title><desc id="la-space-desc">${esc($('#la-fig-desc').textContent)}</desc>` + out.join('');
}
function orthonormal(a, b) {
  const na = Math.hypot(...a), e1 = a.map((x) => x / na);
  const d = b.reduce((s, x, i) => s + x * e1[i], 0), r = b.map((x, i) => x - d * e1[i]), nr = Math.hypot(...r);
  return [e1, r.map((x) => x / nr)];
}
function cubeMarkup() {
  const s = R3 * 0.95, v = [];
  for (const x of [-s, s]) for (const y of [-s, s]) for (const z of [-s, s]) v.push([x, y, z]);
  const edges = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  return `<path class="la-span-cube" d="${edges.map(([a, b]) => `M${P3.pt(proj(v[a]))}L${P3.pt(proj(v[b]))}`).join('')}"/>`;
}
// turning the view
let drag = null;
svg3.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw: st.yaw, pitch: st.pitch }; svg3.setPointerCapture(e.pointerId); });
svg3.addEventListener('pointermove', (e) => { if (!drag) return; st.yaw = drag.yaw + (e.clientX - drag.x) * 0.01; st.pitch = Math.max(-1.45, Math.min(1.45, drag.pitch + (e.clientY - drag.y) * 0.01)); draw3(facts); });
svg3.addEventListener('pointerup', () => { drag = null; });
svg3.addEventListener('keydown', (e) => {
  const d = { ArrowLeft: [-0.17, 0], ArrowRight: [0.17, 0], ArrowUp: [0, -0.17], ArrowDown: [0, 0.17] }[e.key];
  if (!d) return; e.preventDefault();
  st.yaw += d[0]; st.pitch = Math.max(-1.45, Math.min(1.45, st.pitch + d[1])); draw3(facts);
});

// ------------------------------------------------------------------ handles (2D)

const snap = (x) => q(Math.round(x * 10), 10);
const handles = [0, 1, 2].map((i) => addHandle(P, svg2, {
  cls: ['la-h-c1', 'la-h-c2', 'la-h-c3'][i],
  get: () => (st.mode === '2d' && i < k() ? n2(st.d2.V[i]) : null),
  label: () => `Tip of ${NAMES[i]}, now at ${vecSpeech(st.d2.V[i])}. Drag it, or use the arrow keys (Shift for steps of 1).`,
  snap: (p) => p.map((x) => Math.round(x * 10) / 10), keyStep: (shift) => (shift ? 1 : 0.1),
  set: (p, how) => { if (how !== 'end') { st.d2.V[i] = [snap(p[0]), snap(p[1])]; syncInputs(); } update(true, how !== 'drag'); },
}));
handles.push(addHandle(P, svg2, {
  cls: 'la-h-t', get: () => (st.mode === '2d' && st.targetOn ? n2(st.d2.T) : null),
  label: () => `Target T, now at ${vecSpeech(st.d2.T)}. Drag it, or use the arrow keys.`,
  snap: (p) => p.map((x) => Math.round(x * 10) / 10), keyStep: (shift) => (shift ? 1 : 0.1),
  set: (p, how) => { if (how !== 'end') { st.d2.T = [snap(p[0]), snap(p[1])]; $('#la-target-result').textContent = ''; } update(true, how !== 'drag'); },
}));

// ------------------------------------------------------------------ update and controls

let facts = null;
function update(byLearner = false, announce = true) {
  facts = analyse();
  writeFacts(facts);
  const text = describe(facts);
  $('#la-fig-desc').textContent = text;
  if (st.mode === '2d') draw2(facts); else draw3(facts);
  if (announce) live(text);
  checkInv({ mode: st.mode, ...facts, T: st.d2.T, targetOn: st.targetOn }, byLearner);
}
function setMode(mode) {
  st.mode = mode;
  const is2 = mode === '2d';
  $('#la-tab-2d').setAttribute('aria-selected', String(is2)); $('#la-tab-3d').setAttribute('aria-selected', String(!is2));
  $('#la-tab-2d').tabIndex = is2 ? 0 : -1; $('#la-tab-3d').tabIndex = is2 ? -1 : 0;
  $('#la-panel-fig').setAttribute('aria-labelledby', is2 ? 'la-tab-2d' : 'la-tab-3d');
  svg2.toggleAttribute('hidden', !is2); svg3.toggleAttribute('hidden', is2); $('#la-space-keys').hidden = is2;   // SVG elements have no .hidden property
  $('#la-presets3').hidden = is2; $('#la-target-toggle').hidden = !is2; $('.la-zoom').hidden = !is2;
  $('#la-lattice').closest('label').hidden = !is2;
  $('#la-third').checked = is2 ? st.third : st.d3.third;
  buildInputs(); update(false);
}
for (const [id, mode] of [['#la-tab-2d', '2d'], ['#la-tab-3d', '3d']]) {
  $(id).addEventListener('click', () => setMode(mode));
  $(id).addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const other = mode === '2d' ? '#la-tab-3d' : '#la-tab-2d'; $(other).focus(); setMode(mode === '2d' ? '3d' : '2d'); } });
}
$('#la-third').addEventListener('change', (e) => { if (st.mode === '2d') st.third = e.target.checked; else st.d3.third = e.target.checked; buildInputs(); update(false); });
$('#la-lattice').addEventListener('change', (e) => { st.lattice = e.target.checked; draw2(facts); });
$('#la-target-on').addEventListener('change', (e) => { st.targetOn = e.target.checked; update(false, false); });
for (const b of $$('[data-s3]')) b.addEventListener('click', () => { const s = S3[b.dataset.s3]; st.d3.V = s.V.map((v) => v.slice()); st.d3.third = s.third; $('#la-third').checked = s.third; buildInputs(); update(false); });
const RANGES = [3, 5, 8];
function zoom(dir) { const i = Math.max(0, Math.min(RANGES.length - 1, RANGES.indexOf(st.range) + dir)); st.range = P.R = RANGES[i]; draw2(facts); $('#la-zoom-in').disabled = i === 0; $('#la-zoom-out').disabled = i === RANGES.length - 1; }
$('#la-zoom-in').addEventListener('click', () => zoom(-1));
$('#la-zoom-out').addEventListener('click', () => zoom(1));
// targets: new ones are always reachable with weights in halves, when the span is the plane
$('#la-target-new').addEventListener('click', () => {
  const pick = () => q(Math.floor(Math.random() * 9) - 4, 2);
  for (let tries = 0; tries < 50; tries++) {
    const T = L.combination(F, [pick(), pick()], st.d2.V.slice(0, 2));
    if (T.every((x) => Math.abs(num(x)) <= P.R - 0.5) && !T.every((x, i) => x.eq(combo()[i]))) { st.d2.T = T; break; }
  }
  $('#la-target-result').textContent = ''; update(false);
});
$('#la-target-solve').addEventListener('click', () => {
  const s = L.solve(F, L.fromColumns(vecs()), st.d2.T);
  if (s.status === 'none') { $('#la-target-result').textContent = `No weights work: T is not in the span of ${vecs().map((_, i) => NAMES[i]).join(' and ')}, which is only ${facts.rank === 1 ? 'a line' : 'the zero vector'}.`; return; }
  st.d2.w = [...s.particular, ...st.d2.w.slice(s.particular.length)];
  syncInputs(); update(false);
  $('#la-target-result').textContent = `${s.particular.map((x, i) => `${WEIGHTS[i]} = ${numText(x)}`).join(', ')}${s.status === 'infinite' ? ' is one choice; there are infinitely many, because the vectors are dependent' : ', the only choice'}.`;
});

// ------------------------------------------------------------------ investigations

const nonzero = (v) => !L.isZeroVector(F, v);
const parallel = (a, b) => L.rank(F, L.fromColumns([a, b])) < 2;
const INV = [
  { id: 'reach-target', title: 'Hit the target', when: (s) => s.mode === '2d' && s.targetOn && s.comb.every((x, i) => x.eq(s.T[i])) },
  { id: 'collapse-line', title: 'Lose a dimension', when: (s) => s.mode === '2d' && nonzero(s.V[0]) && nonzero(s.V[1]) && L.rank(F, L.fromColumns(s.V.slice(0, 2))) === 1 },
  { id: 'unreachable', title: 'Out of reach', when: (s) => s.mode === '2d' && s.targetOn && L.rank(F, L.fromColumns(s.V.slice(0, 2))) === 1 && L.solve(F, L.fromColumns(s.V.slice(0, 2)), s.T).status === 'none' },
  { id: 'three-in-plane', title: 'Three vectors, one plane', when: (s) => s.mode === '3d' && s.V.length === 3 && s.V.every(nonzero) && !parallel(s.V[0], s.V[1]) && !parallel(s.V[0], s.V[2]) && !parallel(s.V[1], s.V[2]) && s.rank === 2 },
  { id: 'fill-space', title: 'All of space', when: (s) => s.mode === '3d' && s.rank === 3 },
];

buildInputs(); update(false, false);
document.documentElement.classList.add('la-ready');   // releases the space la.css held for the first render
labProgress('vectors-span').then((p) => { p.visit(); checkInv = investigations(document, INV, p, live); });
window.__la = { st, analyse: () => facts, update, setMode };
