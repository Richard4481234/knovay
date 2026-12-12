// Composition and inverse transformations (Linearia, Milestone 2C): A·B as "first B, then A", next to B·A, with the
// products, determinants and inverses computed exactly whenever the entries are exact.

import { Q } from './rational.js';
import * as L from './linalg.js';
import { createPlane, gridMarkup, imageGridMarkup, arrowMarkup, polygonMarkup, polylineMarkup } from './plane.js';
import { F_SHAPE, SQUARE, CIRCLE, apply, lerpI, mul2 } from './shapes.js';
import { $, $$, h, readEntry, numText, numHTML, numSpeech, isExact, matrixHTML, announcer, reduceMotion, labProgress, investigations, collapseOnPhones } from './ui.js';
import { readHash, decodeMatrix, link } from './share.js';
import { nullspaceApprox } from './numeric.js';

const q = (n, d = 1) => Q.of(n, d);
const num = (x) => (isExact(x) ? x.toNumber() : x);
const vecHTML = (v) => `(${v.map((x) => numHTML(x)).join(', ')})`;
const vecSpeech = (v) => `(${v.map(numSpeech).join(', ')})`;
const vecText = (v) => `(${v.map((x) => numText(x)).join(', ')})`;
const I2n = [[1, 0], [0, 1]];
const RANGES = [3, 4, 5, 8, 12];
const R30 = [['cos(30°)', '-sin(30°)'], ['sin(30°)', 'cos(30°)']], R60 = [['cos(60°)', '-sin(60°)'], ['sin(60°)', 'cos(60°)']];
const PRESETS = {
  rotshear: { A: [['1', '1'], ['0', '1']], B: [['0', '-1'], ['1', '0']] },     // B = rotate 90°, then A = shear
  shearrot: { A: [['0', '-1'], ['1', '0']], B: [['1', '1'], ['0', '1']] },
  rotations: { A: R60, B: R30 },
  diag: { A: [['2', '0'], ['0', '1/2']], B: [['3', '0'], ['0', '-1']] },
  inverse: { A: [['2', '1'], ['1', '1']], B: [['1', '-1'], ['-1', '2']] },
  collapse: { A: [['0', '-1'], ['1', '0']], B: [['1', '0'], ['0', '0']] },  // B = project onto the x-axis, then A = rotate
  identity: { A: [['1', '1'], ['0', '1']], B: [['1', '0'], ['0', '1']] },
};
const st = { src: { A: PRESETS.rotshear.A.map((r) => r.slice()), B: PRESETS.rotshear.B.map((r) => r.slice()) }, A: null, B: null, shape: 'letter', origin: 'preset', undo: 'AB', undone: false, t: 2 };
let facts = null, progress = null, checkInv = () => {}, anim = null;
const live = announcer($('#la-live'));

// ------------------------------------------------------------------ editors

for (const which of ['A', 'B']) {
  const box = $(`#la-${which}`);
  for (const [i, j] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
    const id = `la-${which}${i}${j}`;
    const inp = h('input', { class: `la-entry ${j ? 'la-c2' : 'la-c1'}`, id, autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'la-entry-help la-msg' });
    inp.addEventListener('input', () => { st.src[which][i][j] = inp.value; st.origin = 'learner'; readAll(true); });
    box.append(h('label', { class: 'kv-visually-hidden', for: id, text: `${which}, row ${i + 1}, column ${j + 1}` }), inp);
  }
}
const setInputs = () => { for (const w of ['A', 'B']) for (const i of [0, 1]) for (const j of [0, 1]) $(`#la-${w}${i}${j}`).value = st.src[w][i][j]; };
function readAll(byLearner) {
  const msg = $('#la-msg'); msg.textContent = '';
  const out = {};
  for (const w of ['A', 'B']) {
    out[w] = st.src[w].map((r, i) => r.map((t, j) => {
      const res = readEntry(t, { allowApprox: true }); $(`#la-${w}${i}${j}`).setAttribute('aria-invalid', String(!res.ok));
      if (!res.ok && !msg.textContent) msg.textContent = `${w}, row ${i + 1}, column ${j + 1}: ${res.error}. The matrices keep their last valid values.`;
      return res.value;
    }));
  }
  if (msg.textContent) return;
  st.A = out.A; st.B = out.B; st.undone = false;
  update(byLearner);
}

// ------------------------------------------------------------------ analysis

function analyse() {
  const exact = [...st.A.flat(), ...st.B.flat()].every(isExact);
  const F = exact ? L.EXACT : L.approx(0);
  const A = exact ? st.A : st.A.map((r) => r.map(num)), B = exact ? st.B : st.B.map((r) => r.map(num));
  const AB = L.mmul(F, A, B), BA = L.mmul(F, B, A);
  const scale = Math.hypot(...A.flat().map(num)) * Math.hypot(...B.flat().map(num)) || 1;
  const commute = exact ? L.meq(F, AB, BA) : Math.hypot(...AB.flat().map((x, i) => x - BA.flat()[i])) <= 1e-12 * scale;
  const det = (M) => F.sub(F.mul(M[0][0], M[1][1]), F.mul(M[0][1], M[1][0]));
  const dA = det(A), dB = det(B), dAB = det(AB), dBA = det(BA);
  const inv = (M) => {   // exact, or for floats using the numerical rank (numeric.js) rather than a fixed tolerance
    if (exact) return L.inverse(F, M);
    const Fa = L.approxFor(M); return Fa.numeric.rank === 2 ? L.inverse(L.approx(0), M) : null;
  };
  const v = [q(2), q(1)].map((x) => (exact ? x : num(x)));
  const Bv = L.mvec(F, B, v), ABv = L.mvec(F, A, Bv), ABv2 = L.mvec(F, AB, v);
  return { exact, F, A, B, AB, BA, commute, dA, dB, dAB, dBA, invA: inv(A), invB: inv(B), invAB: inv(AB), v, Bv, ABv, ABv2 };
}

// ------------------------------------------------------------------ drawing

const panels = Object.fromEntries(['ab0', 'ab1', 'ab2', 'ba0', 'ba1', 'ba2', 'undo0', 'undo1'].map((k) => [k, { svg: $(`#la-p-${k}`), P: createPlane($(`#la-p-${k}`), { range: 4, layers: ['grid0', 'grid1', 'fill', 'vectors'] }) }]));
const shapePts = () => (st.shape === 'square' ? SQUARE : st.shape === 'circle' ? CIRCLE : F_SHAPE);
const colsText = (M) => `î goes to (${M[0][0].toFixed(2)}, ${M[1][0].toFixed(2)}) and ĵ to (${M[0][1].toFixed(2)}, ${M[1][1].toFixed(2)})`;
function drawPanel(key, M, rank, title) {
  const { P, svg } = panels[key];
  const a1 = [M[0][0], M[1][0]], a2 = [M[0][1], M[1][1]];
  P.set('grid0', gridMarkup(P, { cls: 'la-grid', step: P.R > 6 ? 2 : 1 }));
  P.set('grid1', imageGridMarkup(P, a1, a2, rank === undefined ? { cap: 40 } : { rank, cap: 40 }).markup);
  const pts = shapePts().map((p) => apply(M, p));
  P.set('fill', (st.shape === 'circle' ? polylineMarkup : polygonMarkup)(P, pts, 'la-shape' + (st.shape === 'circle' ? ' la-shape-open' : '')));
  P.set('vectors', arrowMarkup(P, [0, 0], a1, 'la-arrow la-c1', { head: 16, width: 9 }) + arrowMarkup(P, [0, 0], a2, 'la-arrow la-c2', { head: 16, width: 9 }));
  const t = svg.querySelector('title'); if (t) t.textContent = `${title}: ${colsText(M)}.`;
}
const rankOf = (f, M) => L.rankAny(f.exact, M);
function chooseRange(f) {
  const ms = [f.A, f.B, f.AB, f.BA].map((M) => M.map((r) => r.map(num)));
  const big = Math.max(1, ...ms.flatMap((M) => shapePts().concat([[1, 0], [0, 1]]).map((p) => Math.max(...apply(M, p).map(Math.abs)))));
  const R = RANGES.find((r) => r >= big * 1.1) || RANGES[RANGES.length - 1];
  for (const k of Object.keys(panels)) panels[k].P.R = R;
}
function drawAll() {
  const f = facts; if (!f) return;
  const A = f.A.map((r) => r.map(num)), B = f.B.map((r) => r.map(num));
  const s = Math.min(1, st.t), u = Math.max(0, Math.min(1, st.t - 1));
  const done1 = s === 1, done2 = u === 1;
  drawPanel('ab0', I2n, 2, 'Start'); drawPanel('ba0', I2n, 2, 'Start');
  drawPanel('ab1', lerpI(B, s), done1 ? rankOf(f, f.B) : undefined, 'After B');
  drawPanel('ab2', mul2(lerpI(A, u), lerpI(B, s)), done2 ? rankOf(f, f.AB) : undefined, 'After B, then A');
  drawPanel('ba1', lerpI(A, s), done1 ? rankOf(f, f.A) : undefined, 'After A');
  drawPanel('ba2', mul2(lerpI(B, u), lerpI(A, s)), done2 ? rankOf(f, f.BA) : undefined, 'After A, then B');
  $('#la-stage').textContent = st.t >= 2 ? '' : st.t < 1 ? 'Step 1 of 2: the first matrix acts.' : 'Step 2 of 2: the second matrix acts on the result.';
}

// ------------------------------------------------------------------ readouts

function readouts(f) {
  const lbl = (M, name) => matrixHTML(M, { label: name, cls: 'la-matrix-inline' });
  $('#la-prods').innerHTML = `<div><p class="la-cap">A·B (first B, then A)</p>${lbl(f.AB, 'A times B')}</div><div><p class="la-cap">B·A (first A, then B)</p>${lbl(f.BA, 'B times A')}</div><div class="la-eqmark ${f.commute ? 'is-eq' : 'is-ne'}"><p><b>${f.commute ? (f.exact ? 'A·B = B·A' : 'A·B = B·A within rounding') : 'A·B ≠ B·A'}</b></p><p class="la-help">${f.commute ? 'These two matrices commute: the order does not matter for them.' : 'The order matters: the two rows above end in different places.'}</p></div>`;
  $('#la-ab-sum').textContent = `î ends at ${vecText([f.AB[0][0], f.AB[1][0]])}, ĵ at ${vecText([f.AB[0][1], f.AB[1][1]])}.`;
  $('#la-ba-sum').textContent = `î ends at ${vecText([f.BA[0][0], f.BA[1][0]])}, ĵ at ${vecText([f.BA[0][1], f.BA[1][1]])}.`;
  const row = (dt, dd) => `<div><dt>${dt}</dt><dd>${dd}</dd></div>`;
  const mulOK = f.exact ? f.dAB.eq(f.dA.mul(f.dB)) : Math.abs(f.dAB - f.dA * f.dB) <= 1e-12 * Math.max(1, Math.abs(f.dA * f.dB));
  $('#la-nums').innerHTML = [
    row('Columns', `column 1 of A·B is A·(column 1 of B) = A·${vecHTML([f.B[0][0], f.B[1][0]])} = ${vecHTML([f.AB[0][0], f.AB[1][0]])}; column 2 is A·${vecHTML([f.B[0][1], f.B[1][1]])} = ${vecHTML([f.AB[0][1], f.AB[1][1]])}`),
    row('One vector', `for v = ${vecHTML(f.v)}: B·v = ${vecHTML(f.Bv)}, A·(B·v) = ${vecHTML(f.ABv)}, and (A·B)·v = ${vecHTML(f.ABv2)}${f.exact ? ' (the same, exactly)' : ''}`),
    row('Determinants', `det A = ${numHTML(f.dA)}, det B = ${numHTML(f.dB)}; det(A·B) = ${numHTML(f.dAB)} = det A · det B${mulOK ? '' : ' (check failed)'}; det(B·A) = ${numHTML(f.dBA)}, the same even ${f.commute ? 'though' : 'when'} the products ${f.commute ? 'are equal' : 'differ'}`),
    row('Area', (f.exact ? f.dAB.isZero() : f.invAB === null) ? 'A·B flattens the plane: every area becomes 0' : `A·B multiplies every area by |det(A·B)| = ${numHTML(f.exact ? f.dAB.abs() : Math.abs(f.dAB))}${(f.exact ? f.dAB.sign() : Math.sign(f.dAB)) < 0 ? ' and reverses orientation' : ''}`),
  ].join('');
  undoHTML(f);
  const lk = [];
  for (const [path, text] of [['/linear-algebra/matrix-transformations/', 'See A·B as one transformation'], ['/linear-algebra/eigenvalues-eigenvectors/', 'Eigenvectors of A·B']]) { const href = link(path, { matrix: f.AB }); if (href) lk.push(`<a href="${href}">${text}</a>`); }
  $('#la-links').innerHTML = lk.length ? `Open in another explorer: ${lk.join(' · ')}` : 'Links to the other explorers are offered for exact matrices only.';
}
function undoTarget(f) { return { AB: [f.AB, f.invAB, 'A·B'], A: [f.A, f.invA, 'A'], B: [f.B, f.invB, 'B'] }[st.undo]; }
function undoHTML(f) {
  const [M, Mi, name] = undoTarget(f);
  const Mn = M.map((r) => r.map(num));
  drawPanel('undo0', Mn, rankOf(f, M), `After ${name}`);
  $('#la-undo-cap').textContent = `After ${name}`;
  let txt;
  if (Mi) {
    const back = L.mmul(f.exact ? L.EXACT : L.approx(0), Mi, M);
    const exactI = f.exact && L.meq(L.EXACT, back, L.identity(L.EXACT, 2));
    const formula = st.undo === 'AB' && f.invA && f.invB ? ` Undo in reverse order: (A·B)⁻¹ = B⁻¹·A⁻¹ = ${matrixHTML(L.mmul(f.F, f.invB, f.invA), { label: 'B inverse times A inverse', cls: 'la-matrix-inline' })}.` : '';
    txt = `<p>${name} is invertible: ${name}⁻¹ = ${matrixHTML(Mi, { label: `${name} inverse`, cls: 'la-matrix-inline' })}.${formula}</p><p>${name}⁻¹·${name} = ${exactI ? 'I exactly, so every point comes back exactly where it started' : 'I to within rounding (the entries are approximate)'}.</p>`;
    $('#la-undo-cap2').textContent = st.undone ? `Then ${name}⁻¹: back to the start` : `Then ${name}⁻¹ (press "Apply the inverse")`;
    if (!st.undone) drawPanel('undo1', Mn, rankOf(f, M), `Before the inverse`);
  } else {
    const ker = (f.exact ? L.nullspace(L.EXACT, M).basis[0] : nullspaceApprox(M.map((r) => r.map(num))).basis[0]) || [q(1), q(0)];
    const x = [q(1), q(1)].map((z) => (f.exact ? z : num(z))), x2 = L.vadd(f.exact ? L.EXACT : L.approx(0), x, ker);
    const Mx = L.mvec(f.exact ? L.EXACT : L.approx(0), M, x), Mx2 = L.mvec(f.exact ? L.EXACT : L.approx(0), M, x2);
    const dM = f.exact ? L.det(L.EXACT, M) : M[0][0] * M[1][1] - M[0][1] * M[1][0];
    txt = `<p>${name} is singular (det = ${numHTML(dM)}${f.exact ? '' : ', numerically'}): it flattens the plane, so it has no inverse. For example x = ${vecHTML(x)} and x + ${vecHTML(ker)} = ${vecHTML(x2)} both land on ${vecHTML(Mx)}${f.exact ? '' : ` ≈ ${vecHTML(Mx2)}`}. No matrix can send that one point back to two different places, so nothing undoes ${name}.</p>`;
    $('#la-undo-cap2').textContent = 'No inverse: the shape cannot be restored';
    drawPanel('undo1', Mn, rankOf(f, M), 'No inverse exists');
  }
  $('#la-undo-go').disabled = !Mi;
  $('#la-undo-text').innerHTML = txt;
}
function applyInverse() {
  const f = facts, [M, Mi, name] = undoTarget(f); if (!Mi) return;
  const Mn = M.map((r) => r.map(num)), Min = Mi.map((r) => r.map(num));
  st.undone = true;
  const finish = () => { drawPanel('undo1', I2n, 2, `After ${name}, then ${name}⁻¹: the start again`); $('#la-undo-cap2').textContent = `Then ${name}⁻¹: back to the start`; live(`${name} undone: the shape is back where it started.`, true); if (st.undo === 'AB') checkInv({ ...snap(), restored: true }, true); };
  if (reduceMotion()) { finish(); return; }
  const t0 = performance.now();
  const step = (now) => { const t = Math.min(1, (now - t0) / 1200); drawPanel('undo1', mul2(lerpI(Min, t), Mn), undefined, 'Undoing'); if (t < 1) requestAnimationFrame(step); else finish(); };
  requestAnimationFrame(step);
}

// ------------------------------------------------------------------ updates

function snap() {
  const f = facts, isScalar = (M) => { const n = M.map((r) => r.map(num)); return n[0][1] === 0 && n[1][0] === 0 && n[0][0] === n[1][1]; };
  const invA = !!f.invA, singAB = !f.invAB;
  return { commute: f.commute, scalarA: isScalar(f.A), scalarB: isScalar(f.B), invA, singAB, origin: st.origin, restored: false };
}
function update(byLearner) {
  facts = analyse();
  chooseRange(facts);
  readouts(facts);
  drawAll();
  if (byLearner) live(`${facts.commute ? 'A·B equals B·A.' : 'A·B is not B·A.'} det of A·B is ${numSpeech(facts.dAB)}.`);
  checkInv(snap(), byLearner);
}
function play() {
  if (anim) { cancelAnimationFrame(anim); anim = null; }
  if (reduceMotion()) { st.t = st.t >= 2 ? 1 : 2; drawAll(); live(st.t === 1 ? 'Step 1 of 2: the first matrix has acted.' : 'Step 2 of 2: both matrices have acted.', true); return; }
  const t0 = performance.now();
  const step = (now) => { st.t = Math.min(2, (now - t0) / 1300); drawAll(); if (st.t < 2) anim = requestAnimationFrame(step); else anim = null; };
  st.t = 0; anim = requestAnimationFrame(step);
}

const INV = [
  { id: 'noncommute', title: 'Order matters', when: (s) => s.origin === 'learner' && !s.commute },
  { id: 'commute', title: 'Order does not matter', when: (s) => s.origin === 'learner' && s.commute && !s.scalarA && !s.scalarB },
  { id: 'restore', title: 'Put it back', when: (s) => s.restored },
  { id: 'collapse', title: 'Lost for good', when: (s) => s.origin === 'learner' && s.invA && s.singAB },
];

// ------------------------------------------------------------------ start

function load(name) { const p = PRESETS[name]; st.src = { A: p.A.map((r) => r.slice()), B: p.B.map((r) => r.slice()) }; st.origin = 'preset'; setInputs(); readAll(false); }
for (const b of $$('[data-preset]')) b.addEventListener('click', () => load(b.dataset.preset));
$('#la-reset').addEventListener('click', () => load('rotshear'));
$('#la-swap').addEventListener('click', () => { st.src = { A: st.src.B, B: st.src.A }; setInputs(); readAll(true); });
$('#la-play').addEventListener('click', play);
$('#la-shape').addEventListener('change', (e) => { st.shape = e.target.value; chooseRange(facts); drawAll(); undoHTML(facts); });
$('#la-undo-what').addEventListener('change', (e) => { st.undo = e.target.value; st.undone = false; undoHTML(facts); });
$('#la-undo-go').addEventListener('click', applyInverse);
function fromHash() {
  const hm = readHash(); if (!hm.has('a') && !hm.has('b')) return false;
  const a = hm.has('a') ? decodeMatrix(hm.get('a'), { rows: 2, cols: 2 }) : { ok: true, M: st.src.A.map((r) => r.map((t) => Q.parse(t))) };
  const b = hm.has('b') ? decodeMatrix(hm.get('b'), { rows: 2, cols: 2 }) : { ok: true, M: st.src.B.map((r) => r.map((t) => Q.parse(t))) };
  if (!a.ok || !b.ok) { $('#la-msg').textContent = 'The matrices in the link could not be read (2 × 2, exact numbers); showing an example instead.'; return false; }
  st.src = { A: a.M.map((r) => r.map((x) => x.toInput())), B: b.M.map((r) => r.map((x) => x.toInput())) }; st.origin = 'link';
  return true;
}
fromHash();
setInputs(); readAll(false);
document.documentElement.classList.add('la-ready');
addEventListener('hashchange', () => { if (fromHash()) { setInputs(); readAll(false); } });
labProgress('composition-inverses').then((p) => { progress = p; p.visit(); checkInv = investigations(document, INV, p, live); });
window.__la = { st, get facts() { return facts; }, load, play };
collapseOnPhones();
