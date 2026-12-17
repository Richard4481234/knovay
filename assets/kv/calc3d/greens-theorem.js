// Explorer D4: Green's theorem in both forms (Milestone 3D). The two sides are worked out separately — the boundary
// integral as a sum of line integrals, the area integral through the same region machinery as the multiple-integral
// explorers — and then compared. The hypotheses are checked before the comparison, so the vortex inside a disc is
// reported as outside the theorem's reach instead of being presented as a disagreement. The mathematics is in
// calc/green.js.
import * as S from '../calc/sym.js';
import { isNumber, sig } from '../calc/result.js';
import { field as makeField } from '../calc/vector.js';
import { regionOf, circulation, curlArea, fluxOut, divArea, compare, troubleInside } from '../calc/green.js';
import { curve } from '../calc/curves.js';
import { $, setText, setupInvestigations, announce, readHash, writeHash, linkButton, chips } from './explorer.js';
import { planeFrame, pathOf, fieldArrows, curvePath, wayMark, holeMarks, resultLine } from './vectorkit.js';

const BOX = { x: [-2.2, 2.2], y: [-2.2, 2.2] };
const BUDGETS = [60000, 240000, 900000, 2400000];
const BUDGET_NAMES = ['quick', 'medium', 'careful', 'as careful as this page goes'];
const PRESETS = [
  { name: 'Rotation over a disc', form: 'circ', F: ['-y', 'x'], region: { kind: 'disc', R: 1 }, note: 'Both sides are exactly 2π: the curl is 2 and the area is π.' },
  { name: 'A source over a disc', form: 'flux', F: ['x', 'y'], region: { kind: 'disc', R: 2 }, note: 'Flux form: the divergence is 2 and the area is 4π, so both sides are exactly 8π.' },
  { name: 'A polynomial over a triangle', form: 'circ', F: ['x*y', 'x^2'], region: { kind: 'triangle', points: [[0, 0], [1, 0], [0, 1]] }, note: 'Both sides are exactly 1/6, over a triangle that is integrated through the unit triangle.' },
  { name: 'Over a rectangle', form: 'circ', F: ['-y', 'x'], region: { kind: 'rect', x: [0, 2], y: [0, 1] }, note: 'Four straight pieces round the edge, each exact, adding to twice the area.' },
  { name: 'The vortex inside a disc: the theorem does not apply', form: 'circ', F: ['-y/(x^2+y^2)', 'x/(x^2+y^2)'], region: { kind: 'disc', R: 1 }, note: 'The boundary gives 2π and the curl is 0 wherever the field is defined. There is no contradiction: the origin is inside D and the field is not defined there, so the theorem was never about this case. The page checks the hypotheses before it compares.' },
  { name: 'The same field over a ring: it does apply', form: 'circ', F: ['-y/(x^2+y^2)', 'x/(x^2+y^2)'], region: { kind: 'annulus', R: 1, r: 0.4 }, note: 'The hole takes the origin out of D. The boundary is now two circles, the inner one travelled the other way, and the two sides agree at 0.' },
  { name: 'A singularity outside D is no trouble', form: 'circ', F: ['0', '1/(x-3)'], region: { kind: 'disc', R: 1 }, note: 'This field is undefined on the line x = 3, which is outside the disc. The hypotheses hold on D, and the two sides agree at about −0.381. What matters is not whether a field has a singularity, but whether one is inside the region.' },
];

let form = 'circ', srcs = ['-y', 'x'], spec = { kind: 'disc', R: 1 }, reversed = false, budget = 1;
let fld = null, region = null, check = null, fromPreset = true, left = null, right = null, pieces = [];

function paramsUI() {
  const k = spec.kind;
  const n = (id, label, value, step = '0.1') => `<label>${label} <input class="c3-input c3-narrow" id="${id}" value="${value}" inputmode="decimal" autocomplete="off"></label>`;
  if (k === 'disc') $('#c3-params').innerHTML = `<div class="c3-brow">${n('c3-R', 'radius', spec.R)}</div>`;
  else if (k === 'annulus') $('#c3-params').innerHTML = `<div class="c3-brow">${n('c3-R', 'outer radius', spec.R)}${n('c3-r', 'inner radius', spec.r)}</div>`;
  else if (k === 'rect') $('#c3-params').innerHTML = `<div class="c3-brow">${n('c3-x0', 'x from', spec.x[0])}${n('c3-x1', 'to', spec.x[1])}</div><div class="c3-brow">${n('c3-y0', 'y from', spec.y[0])}${n('c3-y1', 'to', spec.y[1])}</div>`;
  else $('#c3-params').innerHTML = spec.points.map((p, i) => `<div class="c3-brow"><label>corner ${i + 1}: (<input class="c3-input c3-narrow" id="c3-t${i}x" value="${p[0]}" inputmode="decimal">, <input class="c3-input c3-narrow" id="c3-t${i}y" value="${p[1]}" inputmode="decimal">)</label></div>`).join('');
  for (const el of $('#c3-params').querySelectorAll('input')) el.addEventListener('change', readParams);
}
function readParams() {
  const v = (id) => Number($(id).value);
  const k = spec.kind;
  try {
    if (k === 'disc') spec = { kind: k, R: Math.max(0.1, Math.min(2, v('#c3-R'))) };
    else if (k === 'annulus') { const R = Math.max(0.2, Math.min(2, v('#c3-R'))), r = Math.max(0.05, Math.min(R - 0.05, v('#c3-r'))); spec = { kind: k, R, r }; }
    else if (k === 'rect') spec = { kind: k, x: [v('#c3-x0'), v('#c3-x1')].sort((a, b) => a - b), y: [v('#c3-y0'), v('#c3-y1')].sort((a, b) => a - b) };
    else spec = { kind: k, points: [0, 1, 2].map((i) => [v(`#c3-t${i}x`), v(`#c3-t${i}y`)]) };
  } catch (e) { setText($('#c3-r-msg'), 'The region needs numbers.'); return; }
  const flat = k === 'triangle' && Math.abs((spec.points[1][0] - spec.points[0][0]) * (spec.points[2][1] - spec.points[0][1]) - (spec.points[2][0] - spec.points[0][0]) * (spec.points[1][1] - spec.points[0][1])) < 1e-9;
  const empty = (k === 'rect' && (spec.x[0] === spec.x[1] || spec.y[0] === spec.y[1])) || flat;
  if (empty) { setText($('#c3-r-msg'), 'That region has no area: give it some.'); return; }
  setText($('#c3-r-msg'), '');
  fromPreset = false; recompute({ byLearner: true });
}

function recompute({ byLearner = false } = {}) {
  try {
    fld = makeField([$('#c3-P').value, $('#c3-Q').value], ['x', 'y']);
    srcs = [$('#c3-P').value, $('#c3-Q').value];
    setText($('#c3-F-msg'), ''); $('#c3-P').removeAttribute('aria-invalid'); $('#c3-Q').removeAttribute('aria-invalid');
  } catch (e) {
    setText($('#c3-F-msg'), e.message); $('#c3-P').setAttribute('aria-invalid', 'true'); $('#c3-Q').setAttribute('aria-invalid', 'true'); return;
  }
  try { region = regionOf(spec); } catch (e) { setText($('#c3-r-msg'), e.message); return; }
  setText($('#c3-status'), 'Working out both sides…');
  const hyp = troubleInside(fld, region);
  const b = { budget: BUDGETS[budget] };
  const bound = form === 'circ' ? circulation(fld, region, { reversed }) : fluxOut(fld, region, { reversed });
  const area = form === 'circ' ? curlArea(fld, region, b) : divArea(fld, region, b);
  left = bound.total; right = area.result; pieces = bound.pieces;
  setText($('#c3-status'), '');
  setText($('#c3-left-name'), form === 'circ' ? '∮ P dx + Q dy, round the boundary' : '∮ P dy − Q dx, out through the boundary');
  setText($('#c3-right-name'), form === 'circ' ? '∬ (∂Q/∂x − ∂P/∂y) dA, over D' : '∬ (∂P/∂x + ∂Q/∂y) dA, over D');
  setText($('#c3-left'), `${resultLine(left)}${reversed ? ' — travelled the other way, so this is the negative of the positively oriented value' : ''}`);
  setText($('#c3-right'), `${resultLine(right)} (the integrand is ${S.pretty(form === 'circ' ? fld.curl.expr : fld.div.expr)}; the area of D is ${sig(region.area, 6)})`);
  const cmp = compare(left, right, { name: 'The two sides' });
  setText($('#c3-hyp'), hyp.kind === 'trouble'
    ? `No. ${hyp.how}. Green's theorem asks for a field with continuous partial derivatives on the whole of D, so it does not apply here, and the two numbers below are not expected to match.`
    : `Yes, as far as this page can tell: ${hyp.how}.`);
  setText($('#c3-cmp'), hyp.kind === 'trouble'
    ? `Not compared, because the hypotheses are not met. For the record the two numbers are ${isNumber(left) ? sig(left.value, 7) : 'not computed'} and ${isNumber(right) ? sig(right.value, 7) : 'not computed'}; their difference is what the missing point carries, not a failure of the theorem.`
    : reversed && cmp.kind === 'differ' && isNumber(left) && isNumber(right) && Math.abs(left.value + right.value) < Math.abs(left.value - right.value)
      ? `They differ in sign: the boundary is being travelled the other way, so ∮ is the negative of what the theorem compares with ∬. Turn it back and they agree.`
      : cmp.text);
  setText($('#c3-pieces'), pieces.map((p) => `${p.text}: ${resultLine(p.result, { digits: 6 })}`).join(' · '));
  draw(hyp);
  writeHash({ m: form, f: srcs.join('|'), g: JSON.stringify(spec), v: reversed ? '1' : undefined, b: String(budget) });
  check && check({ reversed, trouble: hyp.kind === 'trouble', agree: cmp.kind === 'agree' }, byLearner);
}

function draw(hyp) {
  const fr = planeFrame(BOX, 400);
  const arrows = fieldArrows(fld, fr, BOX, 13);
  const hole = holeMarks(fld, fr, BOX);
  let shape = '';
  if (spec.kind === 'rect') shape = `${pathOf([[spec.x[0], spec.y[0]], [spec.x[1], spec.y[0]], [spec.x[1], spec.y[1]], [spec.x[0], spec.y[1]]], fr.T)}Z`;
  else if (spec.kind === 'triangle') shape = `${pathOf(region.vertices, fr.T)}Z`;
  else {
    const circle = (R, n = 180) => `${pathOf([...Array(n + 1)].map((_, k) => [R * Math.cos((2 * Math.PI * k) / n), R * Math.sin((2 * Math.PI * k) / n)]), fr.T)}Z`;
    shape = circle(spec.R) + (spec.kind === 'annulus' ? circle(spec.r) : '');
  }
  let bd = '';
  for (let i = 0; i < region.boundary.length; i++) {
    const piece = region.boundary[i];
    const C = curve(piece.srcs, 't');
    const a = S.toFloat(S.fromText(piece.t[0], []).expr, {}), b = S.toFloat(S.fromText(piece.t[1], []).expr, {});
    const inner = i > 0 && spec.kind === 'annulus';
    bd += `<path class="${inner ? 'c3-bdry-in' : 'c3-bdry'}" d="${curvePath(C, a, b, fr)}"/>`;
    for (const frac of [0.25, 0.75]) {
      const t = reversed ? b + (a - b) * frac : a + (b - a) * frac;
      bd += wayMark(reversed ? curve(piece.srcs.map((s) => s.replace(/\bt\b/g, `(${a} + ${b} - t)`)), 't') : C, reversed ? a + (b - a) * frac : t, fr, { cls: 'c3-bdrymark' });
    }
  }
  $('#c3-map').innerHTML = `<title id="c3-map-t">The region with its oriented boundary and the field</title>${fr.svg}`
    + `<path class="c3-region-fill" fill-rule="evenodd" d="${shape}"/><path class="c3-tex" fill-rule="evenodd" fill="${fr.tex('region')}" d="${shape}"/>`
    + arrows.svg + bd + hole.svg;
  setText($('#c3-map-d'), `${region.label}, hatched in green, with the field F = (${fld.comps.map((c) => S.pretty(c.expr)).join(', ')}) as ${arrows.drawn} grey arrows. The boundary is drawn with arrowheads showing the direction of travel${spec.kind === 'annulus' ? ', the hole’s boundary dashed and travelled the other way' : ''}${reversed ? ', here reversed from the positive orientation' : ''}. ${hyp.kind === 'trouble' ? 'A place where the field is not defined lies inside the region, marked in red: the theorem does not apply.' : hole.found ? `${hole.found} small square${hole.found === 1 ? '' : 's'} of the picture hold${hole.found === 1 ? 's' : ''} points where F is not defined, all of them outside D.` : 'The field is defined everywhere in the picture.'}`);
}

// ---------------------------------------------------------------- the page
chips($('#c3-presets'), PRESETS, (p) => {
  fromPreset = true; form = p.form; spec = JSON.parse(JSON.stringify(p.region)); reversed = false;
  $('#c3-form').value = form; $('#c3-kind').value = spec.kind; $('#c3-reverse').checked = false;
  $('#c3-P').value = p.F[0]; $('#c3-Q').value = p.F[1];
  paramsUI(); recompute({ byLearner: false });
  announce(`${p.name}. ${p.note}`);
  setText($('#c3-cmp'), `${$('#c3-cmp').textContent} ${p.note}`);
});
$('#c3-form').addEventListener('change', (e) => { form = e.target.value === 'flux' ? 'flux' : 'circ'; fromPreset = false; recompute({ byLearner: true }); });
for (const id of ['#c3-P', '#c3-Q']) $(id).addEventListener('change', () => { fromPreset = false; recompute({ byLearner: true }); });
$('#c3-kind').addEventListener('change', (e) => {
  const k = e.target.value;
  spec = k === 'disc' ? { kind: 'disc', R: 1 } : k === 'annulus' ? { kind: 'annulus', R: 1, r: 0.4 } : k === 'rect' ? { kind: 'rect', x: [0, 2], y: [0, 1] } : { kind: 'triangle', points: [[0, 0], [1, 0], [0, 1]] };
  fromPreset = false; paramsUI(); recompute({ byLearner: true });
});
$('#c3-reverse').addEventListener('change', (e) => { reversed = e.target.checked; fromPreset = false; recompute({ byLearner: true }); });
$('#c3-budget').addEventListener('change', (e) => { budget = Math.max(0, Math.min(3, +e.target.value || 1)); setText($('#c3-budget-read'), BUDGET_NAMES[budget]); recompute({ byLearner: false }); });
linkButton($('#c3-link'), $('#c3-link-status'));

const H = readHash();
if (H.get('m') === 'flux') { form = 'flux'; $('#c3-form').value = 'flux'; }
if (H.get('f')) { const parts = H.get('f').split('|').map((t) => t.slice(0, 120)); if (parts.length === 2) { $('#c3-P').value = parts[0]; $('#c3-Q').value = parts[1]; fromPreset = true; } }
if (H.get('g')) { try { const g = JSON.parse(H.get('g').slice(0, 200)); if (g && ['disc', 'rect', 'triangle', 'annulus'].includes(g.kind)) { spec = g; $('#c3-kind').value = g.kind; } } catch (e) { /* keep the default */ } }
if (H.get('v') === '1') { reversed = true; $('#c3-reverse').checked = true; }
if (H.get('b') && /^[0-3]$/.test(H.get('b'))) { budget = +H.get('b'); $('#c3-budget').value = String(budget); }
setText($('#c3-budget-read'), BUDGET_NAMES[budget]);
paramsUI();
recompute({ byLearner: false });

check = await setupInvestigations('greens-theorem', [
  { id: 'both-sides', title: 'Both sides, your own field', when: (s) => !fromPreset && s && s.agree && !s.trouble },
  { id: 'orientation', title: 'Turn it round', when: (s) => !fromPreset && s && s.reversed && isNumber(left) && Math.abs(left.value) > 1e-9 },
  { id: 'hypotheses', title: 'Break it on purpose', when: (s) => !fromPreset && s && s.trouble },
]);
check({}, false);
