// Explorer A3: interactive surfaces, traces and quadrics (Milestone 3A). Quadrics come from calc/quadrics.js: their
// type and every trace's type are exact; they are drawn from parametrizations. A graph z = f(x, y) can be sliced too:
// its traces are sampled curves (level curves for z = k), and only described, not classified.
import { Q, parseExact } from '../la/rational.js';
import * as S from '../calc/sym.js';
import * as QD from '../calc/quadrics.js';
import { coordinate } from '../calc/evaluate.js';
import { sampleGraph, contours, pieces as countPieces } from '../calc/sample.js';
import { paramSurface, gridSurface, patch, tubes, polylines, ramp, hex } from '../view3d/meshes.js';
import { $, $$, explorerView, expressionInput, setText, dec, setupInvestigations, announce, readHash, writeHash, linkButton, chips } from './explorer.js';

const PRESETS = [
  { name: 'Ellipsoid, z = 1', family: 'centred', signs: [1, 1, 1], d: 1, abc: ['1', '1', '2'], plane: 'z', k: '1' },
  { name: 'Paraboloid z = x² + y², x = 1', family: 'paraboloid', signs: [1, 1], abc: ['1', '1', '1'], plane: 'x', k: '1' },
  { name: 'One sheet, z = 0', family: 'centred', signs: [1, 1, -1], d: 1, abc: ['1', '1', '1'], plane: 'z', k: '0' },
  { name: 'One sheet, x = 1', family: 'centred', signs: [1, 1, -1], d: 1, abc: ['1', '1', '1'], plane: 'x', k: '1' },
  { name: 'Cone, z = 0', family: 'centred', signs: [1, 1, -1], d: 0, abc: ['1', '1', '1'], plane: 'z', k: '0' },
  { name: 'Two sheets, z = 1/2', family: 'centred', signs: [-1, -1, 1], d: 1, abc: ['1', '1', '1'], plane: 'z', k: '1/2' },
  { name: 'Saddle z = y² − x², z = 1', family: 'paraboloid', signs: [-1, 1], abc: ['1', '1', '1'], plane: 'z', k: '1' },
];
const st = { family: 'centred', signs: [1, 1, 1], d: 1, abc: ['1', '1', '2'].map(Q.of), plane: 'z', k: Q.of(1), Qd: null, T: null, F: null, f: null, W: 3 };
let view = null, making = null, check = () => {}, lastType = null, seen = { key: '', fams: new Set() };

const COL = { trace: '#C2410C', plane: '#6B8FD6' };
const Wfor = () => (st.family === 'graph' ? 3 : [3, 5, 8].find((w) => Math.max(...st.abc.map((x) => x.toNumber())) <= 0.6 * w) || 8);
async function ensureView() {
  while (making) await making;
  const W = Wfor(); if (view && st.W === W) return;
  making = (async () => {
    st.W = W; if (view) { view.destroy(); view = null; }
    view = await explorerView($('#c3-view'), { bounds: { x: [-W, W], y: [-W, W], z: [-W, W] }, label: 'A surface sliced by a plane, with the trace drawn where they meet', describe, axesOptions: { step: 1 } });
    view.on('backend', () => draw());
    const k = $('#c3-k'); k.min = String(-W); k.max = String(W);
  })();
  await making; making = null;
}

// ---------------------------------------------------------------- the equation line with sign buttons
function eqLine() {
  const el = $('#c3-eqline'); el.replaceChildren();
  const sign = (i, label) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'la-chip c3-sign'; b.textContent = st.signs[i] > 0 ? '+' : '−'; b.setAttribute('aria-label', `Sign of the ${label} term: ${st.signs[i] > 0 ? 'plus' : 'minus'}. Press to change it.`); b.addEventListener('click', () => { st.signs[i] = -st.signs[i]; eqLine(); $$('.c3-sign')[i].focus(); update(true, 'sign'); }); return b; };
  const txt = (t) => document.createTextNode(t);
  if (st.family === 'centred') {
    el.append(sign(0, 'x squared'), txt(' x²/a² '), sign(1, 'y squared'), txt(' y²/b² '), sign(2, 'z squared'), txt(' z²/c² = '));
    const d = document.createElement('button'); d.type = 'button'; d.className = 'la-chip c3-sign'; d.textContent = String(st.d); d.setAttribute('aria-label', `Right-hand side: ${st.d}. Press to change it to ${1 - st.d}.`);
    d.addEventListener('click', () => { st.d = 1 - st.d; eqLine(); $$('.c3-sign')[3].focus(); update(true, 'rhs'); }); el.append(d);
  } else if (st.family === 'paraboloid') el.append(txt('z/c = '), sign(0, 'x squared'), txt(' x²/a² '), sign(1, 'y squared'), txt(' y²/b²'));
}

// ---------------------------------------------------------------- reading and computing
function readABC() {
  const out = [];
  for (const [i, id] of ['#c3-a', '#c3-b', '#c3-c'].entries()) {
    const r = parseExact($(id).value.trim()), n = 'abc'[i];
    if (!r.ok) { $(id).setAttribute('aria-invalid', 'true'); return { error: `${n}: ${r.inexact ? 'exact values only: whole numbers, fractions or decimals' : r.error || 'not a number'}` }; }
    if (r.value.cmp(Q.of(1, 5)) < 0 || r.value.cmp(5) > 0) { $(id).setAttribute('aria-invalid', 'true'); return { error: `${n} must be between 1/5 and 5` }; }
    $(id).removeAttribute('aria-invalid'); out.push(r.value);
  }
  return { abc: out };
}
function readK() {
  const t = $('#c3-kt').value.trim(), r = parseExact(t);
  if (!r.ok) return { error: `k: ${r.inexact ? 'exact values only here (fractions or decimals)' : r.error || 'not a number'}` };
  if (Math.abs(r.value.toNumber()) > st.W) return { error: `k: keep the plane inside the window, between −${st.W} and ${st.W}` };
  return { k: r.value };
}
function update(byLearner, why = '') {
  const A = st.family === 'graph' ? { abc: st.abc } : readABC(), K = readK();
  setText($('#c3-msg'), A.error || K.error || '');
  if (A.error || K.error) return;
  st.abc = A.abc; st.k = K.k; st.plane = $('input[name="c3-fam"]:checked').value;
  ensureView().then(() => {
    const before = st.Qd ? st.Qd.type : null;
    if (st.family === 'graph') { st.Qd = null; st.T = null; graphTrace(); }
    else {
      st.Qd = QD.quadric({ family: st.family, signs: st.signs, d: st.d, a: st.abc[0], b: st.abc[1], c: st.abc[2] });
      st.T = QD.trace(st.Qd, st.plane, st.k);
      setText($('#c3-eq'), QD.equationText(st.Qd)); setText($('#c3-name'), st.Qd.name);
      setText($('#c3-teq'), `${st.plane} = ${st.k}: ${st.T.equation}`);
      setText($('#c3-ttype'), st.T.name); setText($('#c3-tstd'), st.T.standard || '—');
    }
    setText($('#c3-k-out'), st.k.toString()); $('#c3-k').value = String(st.k.toNumber());
    draw();
    // what the learner has seen, for the investigations
    const key = `${st.family}|${st.signs}|${st.d}|${st.abc.join(',')}`;
    if (seen.key !== key) seen = { key, fams: new Set() };
    if (byLearner && st.T && (st.T.type === 'ellipse' || st.T.type === 'circle')) seen.fams.add(st.plane);
    check({ T: st.T, Qd: st.Qd, flip: why === 'sign' && before === 'hyperboloid-1' && st.Qd && st.Qd.type === 'hyperboloid-2', fams: seen.fams.size }, byLearner);
    writeHash(st.family === 'graph' ? { s: 'g', f: $('#c3-f').value, t: `${st.plane}:${st.k.toInput()}` } : { s: `${st.family === 'centred' ? 'c' : 'p'}:${st.signs.join(',')}:${st.d}`, abc: st.abc.map((x) => x.toInput()), t: `${st.plane}:${st.k.toInput()}` });
    if (byLearner && st.T) announce(`Trace in ${st.plane} = ${st.k}: ${st.T.name}`);
  });
}

// ---------------------------------------------------------------- drawing
function draw() {
  if (!view) return;
  const W = st.W, box = { x: [-W, W], y: [-W, W], z: [-W, W] }, lite = view.isFallback, notes = [];
  const kk = st.k.toNumber(), i = 'xyz'.indexOf(st.plane);
  // the plane, translucent
  const u = [0, 0, 0], v = [0, 0, 0], c = [0, 0, 0]; c[i] = kk; u[(i + 1) % 3] = 2 * W; v[(i + 2) % 3] = 2 * W;
  view.set('plane', patch(c, u, v, { color: hex(COL.plane), opacity: 0.28, n: 4 }));
  let tracePieces = [];
  if (st.family === 'graph') {
    if (st.F) {
      const g = sampleGraph(st.f, { x: [-W, W], y: [-W, W] }, view.detail.surface, { zWindow: [-W, W], domain: st.F });
      view.set('surface', gridSurface(g, { color: (p) => ramp((p[2] + W) / (2 * W)), clipZ: [-W, W] }));
      tracePieces = st.graphTrace || [];
    } else view.remove('surface');
  } else {
    const parts = QD.parametrization(st.Qd, W);
    if (!parts.length) { view.remove('surface'); notes.push(st.Qd.type === 'point' ? 'The surface is a single point, the origin.' : 'There is no surface to draw.'); }
    else {
      const meshes = parts.map((p) => paramSurface(p.f, p.u, p.v, lite ? 20 : 56, lite ? 12 : 40, { box, colorAt: (q) => ramp((q[2] + W) / (2 * W)) }));
      view.set('surface', merge(meshes));
    }
    tracePieces = QD.tracePolylines(st.T, W).map((pts) => QD.lift(st.T, pts));
    if (st.T.type === 'point') tracePieces = [];
  }
  const tp = tracePieces.filter((p) => p.length > 1);
  if (tp.length) view.set('trace', lite ? Object.assign(polylines(tp, { color: hex(COL.trace) }), { width: 3, overlay: true }) : tubes(tp, { radius: 0.045, sides: view.detail.tubeSides, color: hex(COL.trace) }));
  else view.remove('trace');
  const lbl = st.T && st.T.type === 'point' ? (() => { const p = [0, 0, 0]; p[i] = kk; return [{ position: p, text: '● the trace: one point' }]; })() : [];
  view.labels(lbl);
  if (lite && tp.length) notes.push('Drawn without WebGL: the trace is drawn on top of the surface, so parts of it behind the surface show through.');
  setText($('#c3-notes'), notes.join(' '));
  inset(tracePieces);
  view.describe();
}
function merge(ms) {
  if (ms.length === 1) return ms[0];
  const n = ms.reduce((s, m) => s + m.positions.length, 0), pos = new Float32Array(n), nrm = new Float32Array(n), col = new Float32Array(n), idx = [];
  let off = 0;
  for (const m of ms) { pos.set(m.positions, off); nrm.set(m.normals, off); col.set(m.colors, off); for (const k of m.indices) idx.push(k + off / 3); off += m.positions.length; }
  return { kind: 'triangles', positions: pos, normals: nrm, colors: col, indices: new Uint32Array(idx), opacity: 1 };
}
// The trace flattened into its plane: the two other variables as axes, the window as the square.
function inset(pieces3) {
  const W = st.W, i = 'xyz'.indexOf(st.plane), [iu, iv] = [0, 1, 2].filter((j) => j !== i), names = 'xyz';
  const X = (a) => ((a + W) / (2 * W)) * 400, Y = (b) => 400 - ((b + W) / (2 * W)) * 400;
  let s = `<title id="c3-inset-t">The trace in the plane ${st.plane} = ${st.k}, flattened</title>`;
  for (let t = -W; t <= W; t++) s += `<path class="c3-grid" d="M${X(t)} 0V400M0 ${Y(t)}H400"/>`;
  s += `<path class="c3-axis" d="M0 ${Y(0)}H400M${X(0)} 0V400"/><text class="c3-tick" x="390" y="${Y(0) - 6}" text-anchor="end">${names[iu]}</text><text class="c3-tick" x="${X(0) + 6}" y="14">${names[iv]}</text>`;
  const pts = pieces3.map((p) => p.map((q) => [q[iu], q[iv]]));
  s += `<path class="c3-conic" d="${pts.map((p) => p.map((q, k) => `${k ? 'L' : 'M'}${X(q[0]).toFixed(1)} ${Y(q[1]).toFixed(1)}`).join('')).join('')}"/>`;
  if (st.T && st.T.type === 'point') s += `<circle class="c3-cross" cx="${X(0)}" cy="${Y(0)}" r="6"/>`;
  $('#c3-inset').innerHTML = s;
  setText($('#c3-inset-d'), `The plane ${st.plane} = ${st.k} seen face on: ${names[iu]} across, ${names[iv]} up, each from −${W} to ${W}. ${st.T ? `The trace is ${st.T.name}${st.T.standard ? `: ${st.T.standard}` : ''}.` : st.graphText || ''}`);
}
// a graph's trace: a level curve for z = k, the curve z = f(k, y) or z = f(x, k) otherwise
function graphTrace() {
  if (!st.F) return;
  const W = st.W, kk = st.k.toNumber(), kn = coordinate(st.k.toInput()).node;
  setText($('#c3-eq'), `z = ${S.pretty(st.F.expr)}`); setText($('#c3-name'), 'the graph of a function: one height above each point of its domain');
  if (st.plane === 'z') {
    const g = sampleGraph(st.f, { x: [-W, W], y: [-W, W] }, 96, { domain: st.F }), segs = contours(st.f, g, [kk])[0], n = segs.length ? countPieces(segs) : 0;
    st.graphTrace = segs.map(([a, b]) => [[a[0], a[1], kk], [b[0], b[1], kk]]);
    setText($('#c3-teq'), `z = ${st.k}: ${S.pretty(st.F.expr)} = ${st.k}`);
    setText($('#c3-ttype'), n ? `the level curve f(x, y) = ${st.k}: ${n} piece${n === 1 ? '' : 's'} in the window (sampled)` : `f does not take the value ${st.k} in the drawn part of the window`);
    st.graphText = `The level curve f = ${st.k}, sampled on a grid.`;
  } else {
    const other = st.plane === 'x' ? 'y' : 'x', sub = S.subst(st.F.expr, { [st.plane]: kn }), pts = [];
    const line = []; let cur = [];
    for (let j = 0; j <= 240; j++) {
      const t = -W + (2 * W * j) / 240, p = st.plane === 'x' ? [kk, t] : [t, kk], z = st.f(p);
      if (Number.isFinite(z) && Math.abs(z) <= W) cur.push(st.plane === 'x' ? [kk, t, z] : [t, kk, z]); else { if (cur.length > 1) line.push(cur); cur = []; }
    }
    if (cur.length > 1) line.push(cur);
    st.graphTrace = line;
    setText($('#c3-teq'), `${st.plane} = ${st.k}: z = ${S.pretty(sub)}`);
    setText($('#c3-ttype'), `the curve z = ${S.pretty(sub)} in the plane ${st.plane} = ${st.k}, drawn from samples in ${other}`);
    st.graphText = `The curve z = ${S.pretty(sub)}, sampled.`;
  }
  setText($('#c3-tstd'), '— (only quadrics are classified here)');
}
function describe() {
  if (st.family === 'graph') return `The graph z = ${st.F ? S.pretty(st.F.expr) : ''}, sliced by the plane ${st.plane} = ${st.k}. ${$('#c3-ttype').textContent}.`;
  if (!st.Qd) return '';
  return `${QD.equationText(st.Qd)}: ${st.Qd.name}. The blue plane ${st.plane} = ${st.k} meets it in ${st.T.name}, drawn in orange.`;
}

// ---------------------------------------------------------------- controls
function setFamily(fam) {
  st.family = fam; $('#c3-type').value = fam;
  $('#c3-quad').hidden = fam === 'graph'; $('#c3-graph').hidden = fam !== 'graph';
  if (fam === 'paraboloid' && st.signs.length !== 2) st.signs = [1, 1];
  if (fam === 'centred' && st.signs.length !== 3) st.signs = [1, 1, 1];
  eqLine();
}
function applyPreset(p) {
  setFamily(p.family); st.signs = p.signs.slice(); st.d = p.d ?? 1; eqLine();
  ['#c3-a', '#c3-b', '#c3-c'].forEach((id, i) => { $(id).value = p.abc[i]; });
  $(`input[name="c3-fam"][value="${p.plane}"]`).checked = true; $('#c3-kt').value = p.k;
  update(false);
}
chips($('#c3-presets'), PRESETS, (p) => { applyPreset(p); announce(p.name); });
$('#c3-type').addEventListener('change', (e) => { setFamily(e.target.value); update(true); });
$$('#c3-quad .c3-input').forEach((el) => el.addEventListener('change', () => update(true)));
$$('input[name="c3-fam"]').forEach((el) => el.addEventListener('change', () => update(true)));
$('#c3-k').addEventListener('input', (e) => { $('#c3-kt').value = dec(+e.target.value).replace('−', '-'); update(true); });
$('#c3-kt').addEventListener('change', () => update(true));
const finput = expressionInput($('#c3-f'), { variables: ['x', 'y'], msg: $('#c3-msg'), readAs: $('#c3-f-read'), onChange: (G, { byLearner }) => { st.F = G; st.f = S.compileFloat(G); if (st.family === 'graph') update(byLearner); } });
linkButton($('#c3-link'), $('#c3-link-status'));

check = await setupInvestigations('traces-quadrics', [
  { id: 'two-lines', title: 'Two lines', when: (s) => s.T && (s.T.type === 'two-lines' || s.T.type === 'parallel-lines') },
  { id: 'one-to-two', title: 'One sheet to two', when: (s) => s.flip },
  { id: 'all-ellipses', title: 'Ellipses everywhere', when: (s) => s.fams === 3 },
]);

// a link: #s=c:1,1,-1:1&abc=1,1,1&t=z:0, or #s=g&f=...&t=x:1
const H = readHash();
const sv = H.get('s'), tv = H.get('t');
if (tv && /^[xyz]:/.test(tv) && parseExact(tv.slice(2)).ok) { $(`input[name="c3-fam"][value="${tv[0]}"]`).checked = true; $('#c3-kt').value = tv.slice(2); }
if (sv === 'g' && H.get('f')) { setFamily('graph'); finput.set(H.get('f'), false); }
else if (sv && /^[cp]:/.test(sv)) {
  const [fam, sg, d] = sv.split(':'), signs = (sg || '').split(',').map(Number);
  if ((fam === 'c' && signs.length === 3) || (fam === 'p' && signs.length === 2)) { setFamily(fam === 'c' ? 'centred' : 'paraboloid'); if (signs.every((x) => x === 1 || x === -1)) st.signs = signs; st.d = d === '0' ? 0 : 1; eqLine(); }
  const abc = (H.get('abc') || '').split(','); if (abc.length === 3) ['#c3-a', '#c3-b', '#c3-c'].forEach((id, i) => { $(id).value = abc[i]; });
  update(false);
} else { setFamily('centred'); update(false); }
