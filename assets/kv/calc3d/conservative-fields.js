// Explorer D3: conservative fields and potential functions (Milestone 3D). The curl test, decided exactly; the holes
// a field's conditions leave in its domain; a potential built or typed and then checked; two paths between the same
// ends, and the closed loop they make. The mathematics is in calc/potential.js, calc/lineint.js and calc/vector.js.
import * as S from '../calc/sym.js';
import { isNumber } from '../calc/result.js';
import { field as makeField } from '../calc/vector.js';
import { curlFree, potential, verify, holes, difference } from '../calc/potential.js';
import { curve } from '../calc/curves.js';
import { work } from '../calc/lineint.js';
import { $, setText, setupInvestigations, announce, readHash, writeHash, linkButton, chips } from './explorer.js';
import { planeFrame, fieldArrows, curvePath, wayMark, holeMarks, resultLine } from './vectorkit.js';

const BOX = { x: [-2, 2], y: [-2, 2] };
const PRESETS = [
  { name: 'A gradient field', F: ['2*x', '2*y'], ends: [[1, 0], [-1, 0]], paths: ['line', 'over'], note: 'F = ∇(x² + y²). Every path between the same ends gives the same answer, and every loop gives 0.' },
  { name: 'Another gradient field', F: ['y', 'x'], ends: [[1, 0], [-1, 1]], paths: ['dog1', 'dog2'], note: 'F = ∇(xy): the potential is found and verified exactly.' },
  { name: 'Pure rotation', F: ['-y', 'x'], ends: [[1, 0], [-1, 0]], paths: ['over', 'under'], note: 'curl F = 2, so this field is not conservative anywhere: the two paths give different answers.' },
  { name: 'The vortex: curl 0, loop 2π', F: ['-y/(x^2+y^2)', 'x/(x^2+y^2)'], ends: [[1, 0], [-1, 0]], paths: ['over', 'under'], note: 'The counterexample. The curl is 0 wherever the field is defined — proved, not sampled — and the two arcs make a loop round the origin whose integral is 2π. The origin is missing from the domain, and that is the whole of the difference. (A straight path between these ends would run through the origin, where the field is not defined, and the page says so rather than inventing a number.)' },
  { name: 'The vortex, a loop missing the origin', F: ['-y/(x^2+y^2)', 'x/(x^2+y^2)'], ends: [[1, 1], [1.6, 0.6]], paths: ['over', 'under'], note: 'The same field, with two paths that between them enclose nothing: now the loop does give 0, because this piece of the domain has no hole in it.' },
  { name: 'The inverse-distance field', F: ['x/(x^2+y^2)', 'y/(x^2+y^2)'], ends: [[1, 0], [-1, 0]], paths: ['over', 'under'], note: 'Also undefined at the origin, and also curl 0 — but this one has a potential, ln(x² + y²)/2, on the whole of its domain. A hole does not always spoil it; it only may.' },
  { name: 'A field with curl', F: ['y', '0'], ends: [[-1, -1], [1, 1]], paths: ['dog1', 'dog2'], note: 'Shear: curl −1. The path matters.' },
];
const PATHS = [
  { id: 'line', name: 'the straight segment', make: (a, b) => [`(${a[0]}) + t*((${b[0]}) - (${a[0]}))`, `(${a[1]}) + t*((${b[1]}) - (${a[1]}))`, '0'], t: ['0', '1'] },
  { name: 'an arc bulging to the left of the way you walk', id: 'over', make: (a, b) => arc(a, b, 1), t: ['0', '1'] },
  { name: 'an arc bulging to the right of the way you walk', id: 'under', make: (a, b) => arc(a, b, -1), t: ['0', '1'] },
  { name: 'two sides of a rectangle, across then up', id: 'dog1', make: (a, b) => corner(a, b, [b[0], a[1]]), t: ['0', '1'] },
  { name: 'two sides of a rectangle, up then across', id: 'dog2', make: (a, b) => corner(a, b, [a[0], b[1]]), t: ['0', '1'] },
];
// a circular-looking arc: the straight segment pushed sideways by a half-period sine
const arc = (a, b, side) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
  const nx = (-dy / L) * side * L * 0.55, ny = (dx / L) * side * L * 0.55;
  return [`(${a[0]}) + t*(${dx}) + (${nx})*sin(pi*t)`, `(${a[1]}) + t*(${dy}) + (${ny})*sin(pi*t)`, '0'];
};
// two straight pieces through a corner c, written with min(2t, 1) and max(2t − 1, 0), which are built from |2t − 1|.
// The parameterization has a corner at t = 1/2: that is the point of it.
const corner = (a, b, c) => {
  const lo = '((2*t + 1 - abs(2*t - 1))/2)';          // min(2t, 1)
  const hi = '((2*t - 1 + abs(2*t - 1))/2)';          // max(2t − 1, 0)
  return [
    `(${a[0]}) + ${lo}*((${c[0]}) - (${a[0]})) + ${hi}*((${b[0]}) - (${c[0]}))`,
    `(${a[1]}) + ${lo}*((${c[1]}) - (${a[1]})) + ${hi}*((${b[1]}) - (${c[1]}))`,
    '0',
  ];
};

let srcs = ['2*x', '2*y'], ends = [[1, 0], [-1, 0]], pA = 'line', pB = 'over';
let fld = null, check = null, fromPreset = true, phiFound = null, phiTyped = null, results = {};

const numberOf = (t) => { try { return S.toFloat(S.fromText(String(t), []).expr, {}); } catch (e) { return NaN; } };

function readField({ byLearner = false } = {}) {
  try {
    fld = makeField([$('#c3-P').value, $('#c3-Q').value], ['x', 'y']);
    srcs = [$('#c3-P').value, $('#c3-Q').value];
    setText($('#c3-F-msg'), ''); $('#c3-P').removeAttribute('aria-invalid'); $('#c3-Q').removeAttribute('aria-invalid');
  } catch (e) {
    fld = null; setText($('#c3-F-msg'), e.message);
    $('#c3-P').setAttribute('aria-invalid', 'true'); $('#c3-Q').setAttribute('aria-invalid', 'true');
    return;
  }
  const c = curlFree(fld), h = holes(fld);
  const curlText = S.pretty(fld.curl.expr);
  setText($('#c3-curl'), `curl F = ${curlText}${c.kind === 'zero' && curlText !== '0' ? ', which is 0 once it is written over a common denominator' : ''}. ${c.kind === 'zero' ? `Yes, and it is proved exactly: ${c.how}.` : c.kind === 'nonzero' ? `No — ${c.how}. A field with curl is not conservative on any region.` : `This could not be settled exactly here: ${c.how}.`}`);
  setText($('#c3-domain'), h.any
    ? `The whole plane except where ${h.list.map((x) => x.text).join(' and ')}. That is a region with something missing, so zero curl alone does not settle whether F is conservative on it.`
    : 'The whole plane, which has no holes. On such a region zero curl does imply that F is conservative.');
  phiFound = potential(fld);
  setText($('#c3-phi'), phiFound.phi
    ? `φ = ${phiFound.text}${phiFound.verified ? ', verified exactly: every partial derivative of φ equals the matching component of F.' : `, but only as evidence: ${phiFound.check.how}`}`
    : `None was found by the usual construction: ${phiFound.reason}. ${c.kind === 'zero' ? 'The curl is 0, so there may still be one — try typing it below.' : 'With a curl this is expected.'}`);
  recompute({ byLearner });
}

function tryTyped() {
  const t = $('#c3-try').value.trim();
  phiTyped = null;
  if (!t || !fld) { setText($('#c3-try-read'), ''); recompute({ byLearner: false }); return; }
  let phi;
  try { phi = S.fromText(t, ['x', 'y']); } catch (e) { setText($('#c3-try-read'), e.message); return; }
  const v = verify(fld, phi);
  phiTyped = v.kind === 'wrong' ? null : { phi, verified: v.kind === 'verified' };
  setText($('#c3-try-read'), v.kind === 'verified' ? `∇φ = F exactly: ${v.how}.` : v.kind === 'wrong' ? `Not a potential for this field: ${v.how}.` : `Could not be compared exactly. ${v.how}`);
  recompute({ byLearner: true });
}

function recompute({ byLearner = false } = {}) {
  if (!fld) return;
  const A = PATHS.find((p) => p.id === pA), B = PATHS.find((p) => p.id === pB);
  const F3 = makeField([srcs[0], srcs[1], '0'], ['x', 'y', 'z']);
  const along = (P) => {
    try {
      const C = curve(P.make(ends[0], ends[1]), 't');
      return { C, r: work(C, F3, 0, 1, { loText: '0', hiText: '1' }) };
    } catch (e) { return { C: null, r: null }; }
  };
  const a = along(A), b = along(B);
  results = { a: a.r, b: b.r, A, B, curveA: a.C, curveB: b.C };
  setText($('#c3-A'), `${A.name}: ${resultLine(a.r)}`);
  setText($('#c3-B'), `${B.name}: ${resultLine(b.r)}`);
  const haveBoth = isNumber(a.r) && isNumber(b.r);
  const d = haveBoth ? a.r.value - b.r.value : null;
  const tol = haveBoth ? Math.max(1e-7, 4 * ((a.r.error && a.r.error.value) || 0) + 4 * ((b.r.error && b.r.error.value) || 0)) : 0;
  setText($('#c3-diff'), haveBoth ? `${Number(d.toPrecision(6))}${Math.abs(d) <= tol ? ' — the same to within what the two calculations can explain, so this pair of paths does not tell them apart' : ' — different, so the integral depends on the path'}` : '—');
  setText($('#c3-loop'), haveBoth ? `${Number(d.toPrecision(7))}, which is A − B because the loop goes along A and back along B${Math.abs(d) <= tol ? '. Zero for this loop; one loop is not every loop.' : '. Not zero, so F is not conservative on any region containing this loop.'}` : '—');
  const phi = phiTyped || (phiFound.phi ? { phi: { expr: phiFound.phi, variables: ['x', 'y'] }, verified: phiFound.verified } : null);
  const fund = phi ? difference({ expr: phi.phi.expr }, ends[0], ends[1], ['x', 'y']) : null;
  setText($('#c3-fund'), phi && Number.isFinite(fund)
    ? `${Number(fund.toPrecision(7))}${haveBoth ? `, against ${Number(a.r.value.toPrecision(7))} along A` : ''}${phi.verified ? '' : ' (from a φ that could not be verified exactly)'}`
    : 'There is no verified φ for this field, so there is nothing to compare.');
  verdict(haveBoth, Math.abs(d) <= tol);
  draw();
  writeHash({ f: srcs.join('|'), e: ends.flat().join(','), a: pA, b: pB, p: $('#c3-try').value.trim() || undefined });
  check && check({}, byLearner);
}

function verdict(haveBoth, same) {
  const c = curlFree(fld), h = holes(fld);
  let text;
  if (c.kind === 'nonzero') text = 'The curl is not 0, so F is not conservative on any region. Expect the paths to disagree.';
  else if (c.kind === 'zero' && !h.any) text = 'The curl is 0 and the domain is the whole plane, which has no holes: F is conservative, every path between the same ends gives the same answer, and every loop gives 0.';
  else if (c.kind === 'zero' && h.any) text = `The curl is 0, but the domain has something missing, so that alone does not settle it. ${haveBoth && !same ? 'And here is a loop that is not 0: on this region F is not conservative.' : 'This pair of paths agrees, which settles nothing on its own — a loop round what is missing may still fail.'}`;
  else text = 'Whether the curl is 0 everywhere could not be settled exactly here, so nothing is claimed either way.';
  setText($('#c3-verdict'), text);
}

function draw() {
  const fr = planeFrame(BOX, 400);
  const arrows = fieldArrows(fld, fr, BOX, 13, { style: 'prop' });
  const hole = holeMarks(fld, fr, BOX);
  const pa = results.curveA ? curvePath(results.curveA, 0, 1, fr) : '';
  const pb = results.curveB ? curvePath(results.curveB, 0, 1, fr) : '';
  const S0 = fr.T(ends[0]), S1 = fr.T(ends[1]);
  $('#c3-map').innerHTML = `<title id="c3-map-t">The field with two paths between the same two points</title>${fr.svg}${arrows.svg}`
    + (pa ? `<path class="c3-pathA" d="${pa}"/>${results.curveA ? wayMark(results.curveA, 0.5, fr) : ''}` : '')
    + (pb ? `<path class="c3-pathB" d="${pb}"/>${results.curveB ? wayMark(results.curveB, 0.5, fr) : ''}` : '')
    + hole.svg
    + `<circle class="c3-endA" cx="${S0[0].toFixed(1)}" cy="${S0[1].toFixed(1)}" r="6"/><circle class="c3-endB" cx="${S1[0].toFixed(1)}" cy="${S1[1].toFixed(1)}" r="6"/>`;
  setText($('#c3-map-d'), `The field F = (${fld.comps.map((c) => S.pretty(c.expr)).join(', ')}) on −2 ≤ x ≤ 2, −2 ≤ y ≤ 2, as ${arrows.drawn} grey arrows${arrows.undefinedPoints ? ` (no arrow at ${arrows.undefinedPoints} grid point${arrows.undefinedPoints === 1 ? '' : 's'}, where the field is not defined)` : ''}. Path A, solid, is ${results.A ? results.A.name : ''}; path B, dashed, is ${results.B ? results.B.name : ''}. Both run from (${ends[0].join(', ')}), the hollow circle, to (${ends[1].join(', ')}), the filled one.${hole.found ? ` ${hole.found} small square${hole.found === 1 ? '' : 's'} of the picture hold${hole.found === 1 ? 's' : ''} points where F is not defined; they are marked in red.` : ''}`);
}

// ---------------------------------------------------------------- the page
for (const [sel, which] of [['#c3-pathA', 'A'], ['#c3-pathB', 'B']]) {
  $(sel).innerHTML = PATHS.map((p) => `<option value="${p.id}">${p.name}</option>`).join('');
}
chips($('#c3-presets'), PRESETS, (p) => {
  fromPreset = true;
  $('#c3-P').value = p.F[0]; $('#c3-Q').value = p.F[1];
  ends = p.ends.map((e) => e.slice());
  $('#c3-ax').value = String(ends[0][0]); $('#c3-ay').value = String(ends[0][1]);
  $('#c3-bx').value = String(ends[1][0]); $('#c3-by').value = String(ends[1][1]);
  $('#c3-try').value = '';
  phiTyped = null; setText($('#c3-try-read'), '');
  if (p.paths) { [pA, pB] = p.paths; $('#c3-pathA').value = pA; $('#c3-pathB').value = pB; }
  readField({ byLearner: false });
  announce(`${p.name}. ${p.note}`);
  setText($('#c3-verdict'), `${$('#c3-verdict').textContent} ${p.note}`);
});
for (const id of ['#c3-P', '#c3-Q']) $(id).addEventListener('change', () => { fromPreset = false; phiTyped = null; $('#c3-try').value = ''; setText($('#c3-try-read'), ''); readField({ byLearner: true }); });
$('#c3-try').addEventListener('change', () => { fromPreset = false; tryTyped(); });
for (const [id, i, j] of [['#c3-ax', 0, 0], ['#c3-ay', 0, 1], ['#c3-bx', 1, 0], ['#c3-by', 1, 1]]) {
  $(id).addEventListener('change', () => {
    const v = numberOf($(id).value);
    if (!Number.isFinite(v)) { setText($('#c3-p-msg'), 'The ends must be numbers.'); $(id).setAttribute('aria-invalid', 'true'); return; }
    $(id).removeAttribute('aria-invalid'); setText($('#c3-p-msg'), '');
    ends[i][j] = v; fromPreset = false; recompute({ byLearner: true });
  });
}
$('#c3-pathA').addEventListener('change', (e) => { pA = e.target.value; fromPreset = false; recompute({ byLearner: true }); });
$('#c3-pathB').addEventListener('change', (e) => { pB = e.target.value; fromPreset = false; recompute({ byLearner: true }); });
linkButton($('#c3-link'), $('#c3-link-status'));

const H = readHash();
if (H.get('f')) { const parts = H.get('f').split('|').map((t) => t.slice(0, 120)); if (parts.length === 2) { $('#c3-P').value = parts[0]; $('#c3-Q').value = parts[1]; fromPreset = true; } }
if (H.get('e')) { const n = H.get('e').split(',').map(Number); if (n.length === 4 && n.every(Number.isFinite)) { ends = [[n[0], n[1]], [n[2], n[3]]]; $('#c3-ax').value = String(n[0]); $('#c3-ay').value = String(n[1]); $('#c3-bx').value = String(n[2]); $('#c3-by').value = String(n[3]); } }
if (H.get('a') && PATHS.some((p) => p.id === H.get('a'))) { pA = H.get('a'); $('#c3-pathA').value = pA; }
if (H.get('b') && PATHS.some((p) => p.id === H.get('b'))) { pB = H.get('b'); $('#c3-pathB').value = pB; }
$('#c3-pathA').value = pA; $('#c3-pathB').value = pB;
readField({ byLearner: false });
if (H.get('p')) { $('#c3-try').value = H.get('p').slice(0, 120); tryTyped(); }

check = await setupInvestigations('conservative-fields', [
  { id: 'found-potential', title: 'Find a potential', when: () => !fromPreset && fld && ((phiTyped && phiTyped.verified) || (phiFound && phiFound.phi && phiFound.verified)) },
  { id: 'paths-differ', title: 'Make the path matter', when: () => !fromPreset && fld && isNumber(results.a) && isNumber(results.b) && Math.abs(results.a.value - results.b.value) > 1e-6 },
  { id: 'hole-matters', title: 'The hole is the whole of it', when: () => !fromPreset && fld && curlFree(fld).kind === 'zero' && holes(fld).any && isNumber(results.a) && isNumber(results.b) && Math.abs(results.a.value - results.b.value) > 1e-6 },
]);
check({}, false);
