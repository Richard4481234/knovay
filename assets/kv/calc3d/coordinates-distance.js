// Explorer A1: coordinates and distance in space (Milestone 3A). Exact throughout (calc/space.js); the view shows
// the two points, the box whose diagonal is PQ, the drops to the xy-plane, and an optional sphere.
import { Q, parseExact } from '../la/rational.js';
import * as A from '../calc/space.js';
import { segments, tubes, polylines, paramSurface, hex } from '../view3d/meshes.js';
import { $, $$, explorerView, setText, dec, approx, setupInvestigations, announce, readHash, writeHash, linkButton, chips } from './explorer.js';

const COL = { P: '#C2410C', Q: '#1D4ED8', seg: '#0A6E52', box: '#8A93A3', drop: '#B7BEC9', sph: '#6B8FD6' };
const PRESETS = [
  { name: '(1, 2, 2) and the origin', P: ['1', '2', '2'], Q: ['0', '0', '0'] },
  { name: '(1, 1, 1) and (2, 3, 4)', P: ['1', '1', '1'], Q: ['2', '3', '4'] },
  { name: '(−1, 2, 0) and (3, −2, 7)', P: ['-1', '2', '0'], Q: ['3', '-2', '7'] },
  { name: 'A point in the xz-plane', P: ['2', '0', '-3'], Q: ['0', '0', '0'] },
  { name: 'The sphere x² + y² + z² − 2x + 4z = 4', P: ['0', '0', '0'], Q: ['1', '0', '-2'], sphere: { mode: 'eq', D: '-2', E: '0', F: '4', G: '4' } },
];
const state = { P: ['1', '2', '2'].map(Q.of), Q: ['0', '0', '0'].map(Q.of), sphere: null, sphereMode: 'cr', W: 0 };
let view = null, check = () => {};

// ---------------------------------------------------------------- reading the inputs
const readQ = (text, name) => { const r = parseExact(String(text).trim()); if (r.ok) return { q: r.value }; return { error: `${name}: ${r.inexact ? 'exact values only: whole numbers, fractions such as 2/3, or decimals' : r.error || 'not a number'}` }; };
function readPoint(id, name) {
  const out = [], errs = [];
  $$(`#${id} input`).forEach((inp, i) => {
    const r = readQ(inp.value, `${name}, ${'xyz'[i]}`);
    if (r.error) { errs.push(r.error); inp.setAttribute('aria-invalid', 'true'); } else { inp.removeAttribute('aria-invalid'); out.push(r.q); }
  });
  if (!errs.length && out.some((c) => Math.abs(c.toNumber()) > 1000)) errs.push(`${name}: keep coordinates between −1000 and 1000`);
  return errs.length ? { error: errs[0] } : { p: out };
}
function readSphere() {
  if (!$('#c3-sph-on').checked) return null;
  const err = (e) => ({ error: e });
  if (state.sphereMode === 'cr') {
    const c = ['#c3-cx', '#c3-cy', '#c3-cz'].map((s, i) => readQ($(s).value, `Centre ${'xyz'[i]}`)), R = readQ($('#c3-R').value, 'Radius');
    const bad = [...c, R].find((x) => x.error); if (bad) return err(bad.error);
    if (R.q.sign() <= 0) return err('Radius: a sphere needs a radius greater than 0');
    return { centre: c.map((x) => x.q), R2: R.q.mul(R.q), kind: 'sphere', radius: A.root(R.q.mul(R.q)), given: 'cr' };
  }
  const k = ['#c3-D', '#c3-E', '#c3-F', '#c3-G'].map((s, i) => readQ($(s).value, 'DEFG'[i]));
  const bad = k.find((x) => x.error); if (bad) return err(bad.error);
  return { ...A.completeSquare(...k.map((x) => x.q)), given: 'eq' };
}

// ---------------------------------------------------------------- text
const qt = (x) => x.toString();
const ptText = (p) => `(${p.map(qt).join(', ')})`;
const distText = (r) => `${A.rootText(r)}${r.rational ? '' : ` ${approx(A.rootValue(r))}`}`;
function shifted(v, h) {   // "(x − 1)²", "(z + 2)²", "y²"
  if (h.isZero()) return `${v}²`;
  return `(${v} ${h.sign() > 0 ? '−' : '+'} ${h.abs()})²`;
}
function stepsHTML(S) {
  const li = S.steps.filter((s) => !s.coefficient.isZero()).map((s) => `<li>${s.variable}² ${s.coefficient.sign() < 0 ? '−' : '+'} ${s.coefficient.abs().isOne() ? '' : s.coefficient.abs()}${s.variable} = ${shifted(s.variable, s.half.neg())} − ${s.added}: add ${s.added} to both sides.</li>`);
  const lhs = S.steps.map((s) => shifted(s.variable, S.centre[S.steps.indexOf(s)])).join(' + ');
  li.push(`<li>So ${lhs} = ${S.R2}.</li>`);
  li.push(`<li>${S.kind === 'sphere' ? `A sphere: centre ${ptText(S.centre)}, radius √(${S.R2}) = ${A.rootText(S.radius)}.` : S.kind === 'point' ? `The right side is 0: only the point ${ptText(S.centre)} satisfies the equation.` : 'The right side is negative: no point satisfies the equation, because a sum of squares is never negative.'}</li>`);
  return li.join('');
}

// ---------------------------------------------------------------- drawing
const winFor = () => { const m = Math.max(...[...state.P, ...state.Q].map((c) => Math.abs(c.toNumber())), ...(state.sphere && state.sphere.kind !== 'empty' ? state.sphere.centre.map((c, i) => Math.abs(c.toNumber()) + (state.sphere.radius ? A.rootValue(state.sphere.radius) : 0)) : [0])); return [3, 5, 10, 20].find((w) => m <= 0.9 * w) || 20; };
let making = null;
async function ensureView() {
  while (making) await making;
  const W = winFor(); if (view && W === state.W) return;
  making = makeView(W); await making; making = null;
}
async function makeView(W) {
  state.W = W;
  if (view) { view.destroy(); view = null; }
  view = await explorerView($('#c3-view'), { bounds: { x: [-W, W], y: [-W, W], z: [-W, W] }, label: 'Two points in space with the distance between them', describe, axesOptions: { step: W / 5 } });
  view.on('backend', () => draw());
}
function draw() {
  if (!view) return;
  const P = state.P.map((c) => c.toNumber()), R = state.Q.map((c) => c.toNumber()), W = state.W;
  const corner = (a, b, c) => [[P, R][a][0], [P, R][b][1], [P, R][c][2]];
  const edges = [];
  for (const [a, b] of [[[0, 0, 0], [1, 0, 0]], [[0, 0, 0], [0, 1, 0]], [[0, 0, 0], [0, 0, 1]], [[1, 1, 1], [0, 1, 1]], [[1, 1, 1], [1, 0, 1]], [[1, 1, 1], [1, 1, 0]], [[1, 0, 0], [1, 1, 0]], [[1, 0, 0], [1, 0, 1]], [[0, 1, 0], [1, 1, 0]], [[0, 1, 0], [0, 1, 1]], [[0, 0, 1], [1, 0, 1]], [[0, 0, 1], [0, 1, 1]]]) edges.push(Object.assign([corner(...a), corner(...b)], { color: hex(COL.box) }));
  view.set('box', segments(edges));
  const seg = [[P, R]];
  view.set('pq', view.detail.lines ? Object.assign(polylines(seg, { color: hex(COL.seg) }), { width: 3 }) : tubes(seg, { radius: W * 0.006, sides: view.detail.tubeSides, color: hex(COL.seg) }));
  if ($('#c3-shadows').checked) view.set('drops', segments([P, R].map((p) => Object.assign([p, [p[0], p[1], 0]], { color: hex(COL.drop) })).concat([P, R].map((p) => Object.assign([[p[0] - W * 0.02, p[1], 0], [p[0] + W * 0.02, p[1], 0]], { color: hex(COL.drop) })))));
  else view.remove('drops');
  const S = state.sphere;
  if (S && S.kind === 'sphere') {
    const c = S.centre.map((x) => x.toNumber()), r = A.rootValue(S.radius), box = { x: [-W, W], y: [-W, W], z: [-W, W] };
    view.set('sphere', paramSurface((t, p) => [c[0] + r * Math.sin(p) * Math.cos(t), c[1] + r * Math.sin(p) * Math.sin(t), c[2] + r * Math.cos(p)], [0, 2 * Math.PI], [0, Math.PI], view.isFallback ? 18 : 40, view.isFallback ? 10 : 24, { box, color: hex(COL.sph), opacity: 0.35 }));
    const ring = (f) => Array.from({ length: 97 }, (_, i) => f((i / 96) * 2 * Math.PI)).filter((q) => q.every((x) => Math.abs(x) <= W));
    view.set('sphere-lines', polylines([ring((t) => [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t), c[2]]), ring((t) => [c[0] + r * Math.cos(t), c[1], c[2] + r * Math.sin(t)])], { color: hex('#3F5F9F') }));
  } else { view.remove('sphere'); view.remove('sphere-lines'); }
  view.labels([{ position: P, text: 'P' }, { position: R, text: 'Q' }, ...(S && S.kind !== 'empty' ? [{ position: S.centre.map((x) => x.toNumber()), text: 'C', cls: 'v3d-label-quiet' }] : [])]);
  view.handles([
    { id: 'P', position: P, label: 'Point P', color: COL.P, step: 0.5, onMove: (p) => moved('P', p) },
    { id: 'Q', position: R, label: 'Point Q', color: COL.Q, step: 0.5, onMove: (p) => moved('Q', p) },
  ]);
  const out = [...P, ...R].some((x) => Math.abs(x) > W);
  setText($('#c3-notes'), out ? 'A point is outside the drawn window; its numbers are exact, but it is not drawn.' : '');
  view.describe();
}
// a dragged point moves in steps of 0.1 (so its coordinates stay exact decimals) and stays in the window
function moved(which, p) {
  const W = state.W, q = p.map((x) => Math.max(-W, Math.min(W, Math.round(x * 10) / 10)));
  $$(`#c3-${which} input`).forEach((inp, i) => { inp.value = dec(q[i], 1).replace('−', '-'); });
  update(true, true);
  return q;
}

// ---------------------------------------------------------------- readouts
function update(byLearner, fromDrag = false) {
  const P = readPoint('c3-P', 'P'), R = readPoint('c3-Q', 'Q'), S = readSphere();
  setText($('#c3-msg'), P.error || R.error || '');
  setText($('#c3-sph-msg'), S && S.error ? S.error : '');
  if (P.error || R.error) return;
  state.P = P.p; state.Q = R.p; if (!(S && S.error)) state.sphere = S;
  const d = A.distance(state.P, state.Q), o = A.distance([Q.ZERO, Q.ZERO, Q.ZERO], state.P);
  setText($('#c3-whereP'), A.octant(state.P).text); setText($('#c3-whereQ'), A.octant(state.Q).text);
  setText($('#c3-delta'), `(${d.delta.map(qt).join(', ')})`);
  setText($('#c3-sq'), `${d.delta.map((x) => (x.sign() < 0 ? `(${x})²` : `${x}²`)).join(' + ')} = ${d.sq}`);
  setText($('#c3-dist'), distText(d.root));
  setText($('#c3-mid'), ptText(A.midpoint(state.P, state.Q)));
  setText($('#c3-op'), distText(o.root));
  const Sp = state.sphere;
  if (Sp) {
    if (Sp.given === 'eq') $('#c3-steps').innerHTML = stepsHTML(Sp);
    setText($('#c3-sph-eqn'), Sp.kind === 'sphere' ? `${['x', 'y', 'z'].map((v, i) => shifted(v, Sp.centre[i])).join(' + ')} = ${Sp.R2}: centre ${ptText(Sp.centre)}, radius ${A.rootText(Sp.radius)}${Sp.radius.rational ? '' : ` ${approx(A.rootValue(Sp.radius))}`}` : Sp.kind === 'point' ? `only the point ${ptText(Sp.centre)}` : 'no point at all');
    if (Sp.kind === 'empty') setText($('#c3-inside'), 'There is no sphere, so nothing to compare.');
    else { const m = A.membership(state.P, Sp.centre, Sp.R2); setText($('#c3-inside'), `|PC|² = ${m.d2} and R² = ${Sp.R2}, so P is ${m.where === 'on' ? 'exactly on the sphere' : `${m.where} the sphere`}.`); }
  }
  writeHash({ p: state.P.map((x) => x.toInput()), q: state.Q.map((x) => x.toInput()), s: Sp ? (Sp.given === 'cr' ? `c:${[...Sp.centre.map((x) => x.toInput()), $('#c3-R').value.trim()].join(',')}` : `e:${['#c3-D', '#c3-E', '#c3-F', '#c3-G'].map((s) => $(s).value.trim()).join(',')}`) : '' });
  // the window grows or shrinks for typed points and examples, never in the middle of a drag
  if (fromDrag) draw(); else ensureView().then(draw);
  check({ P: state.P, op2: o.sq, sphere: Sp }, byLearner);
}
function describe() {
  const d = A.distance(state.P, state.Q);
  return `P = ${ptText(state.P)}, ${A.octant(state.P).text}; Q = ${ptText(state.Q)}, ${A.octant(state.Q).text}. The distance |PQ| = ${A.rootText(d.root)} is the diagonal of the grey box, whose edges are ${d.edges.map(qt).join(', ')} long.${state.sphere && state.sphere.kind === 'sphere' ? ` A sphere with centre ${ptText(state.sphere.centre)} and radius ${A.rootText(state.sphere.radius)} is drawn, translucent.` : ''}`;
}

// ---------------------------------------------------------------- controls
function setPoint(which, p) { $$(`#c3-${which} input`).forEach((inp, i) => { inp.value = p[i]; }); }
function setTab(mode) {
  state.sphereMode = mode;
  for (const [m, tab, panel] of [['cr', '#c3-tab-cr', '#c3-sph-cr'], ['eq', '#c3-tab-eq', '#c3-sph-eq']]) { $(tab).setAttribute('aria-selected', String(m === mode)); $(tab).tabIndex = m === mode ? 0 : -1; $(panel).hidden = m !== mode; }
}
chips($('#c3-presets'), PRESETS, (pr) => {
  setPoint('P', pr.P); setPoint('Q', pr.Q);
  if (pr.sphere) { $('#c3-sph-on').checked = true; $('#c3-sph').hidden = false; setTab('eq'); ['D', 'E', 'F', 'G'].forEach((k) => { $(`#c3-${k}`).value = pr.sphere[k]; }); }
  update(false); announce(`${pr.name}: |PQ| = ${$('#c3-dist').textContent}`);
});
$$('.c3-point input, #c3-sph input.c3-input').forEach((inp) => inp.addEventListener('change', () => update(true)));
$('#c3-shadows').addEventListener('change', () => draw());
$('#c3-sph-on').addEventListener('change', (e) => { $('#c3-sph').hidden = !e.target.checked; update(true); });
for (const [id, mode] of [['#c3-tab-cr', 'cr'], ['#c3-tab-eq', 'eq']]) {
  $(id).addEventListener('click', () => { setTab(mode); update(true); });
  $(id).addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const m = mode === 'cr' ? 'eq' : 'cr'; setTab(m); $(m === 'cr' ? '#c3-tab-cr' : '#c3-tab-eq').focus(); update(true); } });
}
linkButton($('#c3-link'), $('#c3-link-status'));

// a link: #p=x,y,z&q=x,y,z&s=c:cx,cy,cz,R or s=e:D,E,F,G (read as text and checked like typed entries)
const H = readHash();
const triple = (s) => (s && s.split(',').length === 3 ? s.split(',') : null);
if (triple(H.get('p'))) setPoint('P', triple(H.get('p')));
if (triple(H.get('q'))) setPoint('Q', triple(H.get('q')));
if (H.get('s')) {
  const [kind, rest] = H.get('s').split(':'), v = (rest || '').split(',');
  if (v.length === 4 && (kind === 'c' || kind === 'e')) {
    $('#c3-sph-on').checked = true; $('#c3-sph').hidden = false; setTab(kind === 'c' ? 'cr' : 'eq');
    (kind === 'c' ? ['#c3-cx', '#c3-cy', '#c3-cz', '#c3-R'] : ['#c3-D', '#c3-E', '#c3-F', '#c3-G']).forEach((s, i) => { $(s).value = v[i]; });
  }
}
check = await setupInvestigations('coordinates-distance', [
  { id: 'distance-five', title: 'Exactly five', when: (s) => s.op2.eq(25) && s.P.every((c) => !c.isZero()) },
  { id: 'octant-seven', title: 'Octant VII', when: (s) => A.octant(s.P).n === 7 },
  { id: 'sphere-origin', title: 'Through the origin', when: (s) => s.sphere && s.sphere.kind === 'sphere' && s.sphere.centre.every((c, i) => c.eq([1, 2, 2][i])) && A.membership([Q.ZERO, Q.ZERO, Q.ZERO], s.sphere.centre, s.sphere.R2).where === 'on' },
]);
update(false);
