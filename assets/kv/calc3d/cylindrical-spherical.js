// Explorer A8: cylindrical and spherical coordinates (Milestone 3A). Exact conversions (calc/coords.js), undefined
// angles reported as undefined, reconstruction checked, the coordinate surfaces through the point, and regions given
// by bounds.
import * as S from '../calc/sym.js';
import * as CO from '../calc/coords.js';
import { paramSurface, polylines, hex } from '../view3d/meshes.js';
import { $, $$, explorerView, setText, dec, sig, setupInvestigations, announce, readHash, writeHash, linkButton, chips, readNumber, markPoint } from './explorer.js';

const W = 3, BOX = { x: [-W, W], y: [-W, W], z: [-W, W] };
const SYS = { car: ['x', 'y', 'z'], cyl: ['r', 'θ', 'z'], sph: ['ρ', 'θ', 'φ'] };
const PRESETS = [
  { name: '(1, 1, √2)', sys: 'car', v: ['1', '1', 'sqrt(2)'] },
  { name: '(0, 0, −3): on the z-axis', sys: 'car', v: ['0', '0', '-3'] },
  { name: '(−1, √3, 0)', sys: 'car', v: ['-1', 'sqrt(3)', '0'] },
  { name: 'Cylindrical (2, 3π/4, 1)', sys: 'cyl', v: ['2', '3pi/4', '1'] },
  { name: 'Spherical (2, π/3, π/6)', sys: 'sph', v: ['2', 'pi/3', 'pi/6'] },
  { name: 'The origin', sys: 'car', v: ['0', '0', '0'] },
  { name: 'Not special: (1, 2, 2)', sys: 'car', v: ['1', '2', '2'] },
];
const COL = { a: '#6B8FD6', b: '#C2410C', c: '#0A6E52', reg: '#7E22CE' };
const st = { sys: 'car', out: null, fromPreset: true, reg: { cyl: ['0', '1', '0', '2pi', '0', '1'], sph: ['0', '1', '0', '2pi', '0', 'pi/2'] }, regOK: null };
let view = null, check = () => {};

const P = (node) => S.pretty(node);
const ang = (a) => (a.undefined ? `undefined (${a.why})` : a.node ? P(a.node) + (a.special ? '' : '') : `≈${sig(a.value, 6)}`);
const approxOf = (c) => (c.node && !/^[−]?\d+(\/\d+)?$/.test(P(c.node)) ? ` ≈ ${sig(c.value, 4)}` : '');

function setSys(sys, focus) {
  st.sys = sys;
  for (const [k, id] of [['car', '#c3-tab-car'], ['cyl', '#c3-tab-cyl'], ['sph', '#c3-tab-sph']]) { $(id).setAttribute('aria-selected', String(k === sys)); $(id).tabIndex = k === sys ? 0 : -1; if (k === sys) $('#c3-entry').setAttribute('aria-labelledby', id.slice(1)); }
  SYS[sys].forEach((n, i) => setText($(`#c3-n${i}`), n));
  if (focus) $(`#c3-tab-${sys}`).focus();
}
function fillEntry(sys, vals) { setSys(sys); vals.forEach((v, i) => { $(`#c3-e${i}`).value = v; }); }
function update(byLearner) {
  const raw = [0, 1, 2].map((i) => readNumber($(`#c3-e${i}`).value, { name: SYS[st.sys][i] }));
  const bad = raw.find((r) => r.error); setText($('#c3-msg'), bad ? bad.error : ''); if (bad) return;
  const nodes = raw.map((r) => r.node);
  const out = st.sys === 'car' ? CO.fromCartesian(nodes) : st.sys === 'cyl' ? CO.fromCylindrical(nodes) : CO.fromSpherical(nodes);
  if (out.error) { setText($('#c3-msg'), out.error); return; }
  if (out.cartesian.some((c) => Math.abs(c.value) > 100)) { setText($('#c3-msg'), 'Keep the point within 100 of the origin.'); return; }
  st.out = out;
  setText($('#c3-car'), `(${out.cartesian.map((c) => P(c.node) + approxOf(c)).join(', ')})`);
  setText($('#c3-cyl'), `(${P(out.r.node)}${approxOf(out.r)}, ${ang(out.theta)}${out.theta.node ? approxOf(out.theta) : ''}, ${P(out.z.node)}${approxOf(out.z)})`);
  setText($('#c3-sph'), `(${P(out.rho.node)}${approxOf(out.rho)}, ${ang(out.theta)}${out.theta.node ? approxOf(out.theta) : ''}, ${ang(out.phi)}${out.phi.node ? approxOf(out.phi) : ''})`);
  const rc = CO.reconstruct(out), word = (k) => (k === 'exact' ? 'exactly' : k === 'float' ? 'to floating-point accuracy (the engine could not simplify the exact form)' : 'NOT: please report this');
  setText($('#c3-check'), `Converting back: the cylindrical coordinates give the same point ${word(rc.cylindrical)}; the spherical ones ${word(rc.spherical)}.`);
  setText($('#c3-pnotes'), out.notes.join(' '));
  draw();
  writeHash({ s: st.sys, v: [0, 1, 2].map((i) => $(`#c3-e${i}`).value.trim()), g: $('input[name="c3-surf"]:checked').value });
  check({ out, fromPreset: st.fromPreset, reg: st.regOK }, byLearner);
}

// ---------------------------------------------------------------- drawing
function draw() {
  if (!view || !st.out) return;
  const o = st.out, p = o.cartesian.map((c) => c.value), lite = view.isFallback, n = lite ? 16 : 40, m = lite ? 8 : 24;
  const surf = $('input[name="c3-surf"]:checked').value, r = o.r.value, z = o.z.value, rho = o.rho.value, th = o.theta.undefined ? null : o.theta.value, ph = o.phi.undefined ? null : o.phi.value;
  const parts = {}, desc = [];
  if (surf === 'cyl') {
    if (r > 1e-12) { parts.a = paramSurface((t, zz) => [r * Math.cos(t), r * Math.sin(t), zz], [0, 2 * Math.PI], [-W, W], n, m, { box: BOX, color: hex(COL.a), opacity: 0.3 }); desc.push(`the cylinder r = ${P(o.r.node)} (blue)`); }
    if (th != null) { parts.b = paramSurface((s, zz) => [s * Math.cos(th), s * Math.sin(th), zz], [0, W * 1.5], [-W, W], m, m, { box: BOX, color: hex(COL.b), opacity: 0.3 }); desc.push(`the half-plane θ = ${ang(o.theta)} (orange)`); }
    parts.c = paramSurface((a, b) => [a, b, z], [-W, W], [-W, W], 4, 4, { box: BOX, color: hex(COL.c), opacity: 0.25 }); desc.push(`the plane z = ${P(o.z.node)} (green)`);
  } else if (surf === 'sph') {
    if (rho > 1e-12) { parts.a = paramSurface((t, f) => [rho * Math.sin(f) * Math.cos(t), rho * Math.sin(f) * Math.sin(t), rho * Math.cos(f)], [0, 2 * Math.PI], [0, Math.PI], n, m, { box: BOX, color: hex(COL.a), opacity: 0.3 }); desc.push(`the sphere ρ = ${P(o.rho.node)} (blue)`); }
    if (th != null) { parts.b = paramSurface((s, zz) => [s * Math.cos(th), s * Math.sin(th), zz], [0, W * 1.5], [-W, W], m, m, { box: BOX, color: hex(COL.b), opacity: 0.3 }); desc.push(`the half-plane θ = ${ang(o.theta)} (orange)`); }
    if (ph != null) {
      if (Math.abs(ph - Math.PI / 2) < 1e-12) parts.c = paramSurface((a, b) => [a, b, 0], [-W, W], [-W, W], 4, 4, { box: BOX, color: hex(COL.c), opacity: 0.25 });
      else parts.c = paramSurface((t, s) => [s * Math.sin(ph) * Math.cos(t), s * Math.sin(ph) * Math.sin(t), s * Math.cos(ph)], [0, 2 * Math.PI], [0, W * 1.8], n, m, { box: BOX, color: hex(COL.c), opacity: 0.3 });
      desc.push(`${Math.abs(ph - Math.PI / 2) < 1e-12 ? 'the xy-plane' : 'the cone'} φ = ${ang(o.phi)} (green)`);
    }
  }
  for (const k of ['a', 'b', 'c']) if (parts[k]) view.set(`s-${k}`, parts[k]); else view.remove(`s-${k}`);
  // the guide lines: from the origin to the point, and its drop to the xy-plane
  view.set('guides', Object.assign(polylines([[[0, 0, 0], p], [p, [p[0], p[1], 0]], [[0, 0, 0], [p[0], p[1], 0]]], { color: [0.4, 0.44, 0.52] }), { width: 2 }));
  view.labels(markPoint(p, 'P'));
  view.handles([{ id: 'p', position: p, label: 'The point P', step: 0.25, onMove: moved }]);
  setText($('#c3-surfdesc'), desc.length ? `Through P: ${desc.join(', ')}. They meet at P.${o.theta.undefined ? ' On the z-axis there is no half-plane θ: every θ would do.' : ''}` : 'No coordinate surfaces shown.');
  drawRegion();
  setText($('#c3-notes'), p.some((x) => Math.abs(x) > W) ? 'The point is outside the drawn window; its coordinates are exact, but it is not drawn.' : '');
  view.describe();
}
function moved(q) {
  const s = q.map((x) => Math.max(-W, Math.min(W, Math.round(x * 4) / 4)));
  st.fromPreset = false; fillEntry('car', s.map((x) => dec(x, 2).replace('−', '-'))); update(true);
  return s;
}
// ---------------------------------------------------------------- regions
const RNAMES = { cyl: [['r', 'from'], ['r', 'to'], ['θ', 'from'], ['θ', 'to'], ['z', 'from'], ['z', 'to']], sph: [['ρ', 'from'], ['ρ', 'to'], ['θ', 'from'], ['θ', 'to'], ['φ', 'from'], ['φ', 'to']] };
function regionInputs() {
  const sys = $('input[name="c3-rsys"]:checked').value, box = $('#c3-rb'); box.replaceChildren();
  RNAMES[sys].forEach(([n, w], i) => { const l = document.createElement('label'); l.textContent = `${n} ${w} `; const inp = document.createElement('input'); inp.className = 'c3-input'; inp.value = st.reg[sys][i]; inp.autocomplete = 'off'; inp.addEventListener('change', () => { st.reg[sys][i] = inp.value.trim(); st.fromPreset = false; drawRegion(true); update(true); }); l.append(inp); box.append(l); });
}
function drawRegion(byLearner) {
  if (!view) return;
  ['r1', 'r2', 'r3', 'r4', 'r5', 'r6'].forEach((k) => view.remove(k)); st.regOK = null;
  if (!$('#c3-reg-on').checked) return;
  const sys = $('input[name="c3-rsys"]:checked').value, v = st.reg[sys].map((t, i) => readNumber(t, { name: RNAMES[sys][i].join(' ') }));
  const bad = v.find((x) => x.error); setText($('#c3-rmsg'), bad ? bad.error : ''); if (bad) return;
  const [a, b, t0, t1, c, d] = v.map((x) => x.value);
  const err = !(a >= 0) ? `${sys === 'cyl' ? 'r' : 'ρ'} cannot be negative` : !(b > a) ? 'each upper bound must be larger than its lower bound' : !(t1 > t0) ? 'each upper bound must be larger than its lower bound' : t1 - t0 > 2 * Math.PI + 1e-12 ? 'θ can sweep at most one full turn, 2π' : !(d > c) ? 'each upper bound must be larger than its lower bound' : sys === 'sph' && (c < 0 || d > Math.PI + 1e-12) ? 'φ lies between 0 and π' : '';
  setText($('#c3-rmsg'), err); if (err) return;
  const n = view.isFallback ? 14 : 36, op = { box: BOX, color: hex(COL.reg), opacity: 0.3 }, full = t1 - t0 >= 2 * Math.PI - 1e-12;
  const sets = [];
  if (sys === 'cyl') {
    sets.push(paramSurface((t, z) => [b * Math.cos(t), b * Math.sin(t), z], [t0, t1], [c, d], n, 6, op));
    if (a > 0) sets.push(paramSurface((t, z) => [a * Math.cos(t), a * Math.sin(t), z], [t0, t1], [c, d], n, 6, op));
    for (const zz of [c, d]) sets.push(paramSurface((t, r) => [r * Math.cos(t), r * Math.sin(t), zz], [t0, t1], [a, b], n, 6, op));
    if (!full) for (const tt of [t0, t1]) sets.push(paramSurface((r, z) => [r * Math.cos(tt), r * Math.sin(tt), z], [a, b], [c, d], 6, 6, op));
  } else {
    const sp = (R) => (t, f) => [R * Math.sin(f) * Math.cos(t), R * Math.sin(f) * Math.sin(t), R * Math.cos(f)];
    sets.push(paramSurface(sp(b), [t0, t1], [c, d], n, n, op));
    if (a > 0) sets.push(paramSurface(sp(a), [t0, t1], [c, d], n, n, op));
    for (const ff of [c, d]) if (ff > 1e-12 && ff < Math.PI - 1e-12) sets.push(paramSurface((t, R) => sp(R)(t, ff), [t0, t1], [a, b], n, 6, op));
    if (!full) for (const tt of [t0, t1]) sets.push(paramSurface((R, f) => sp(R)(tt, f), [a, b], [c, d], 6, n, op));
  }
  sets.forEach((m, i) => view.set(`r${i + 1}`, m));
  const names = RNAMES[sys].map((x) => x[0]);
  setText($('#c3-rdesc'), `The solid ${st.reg[sys][0]} ≤ ${names[0]} ≤ ${st.reg[sys][1]}, ${st.reg[sys][2]} ≤ θ ≤ ${st.reg[sys][3]}, ${st.reg[sys][4]} ≤ ${names[4]} ≤ ${st.reg[sys][5]}, drawn in purple.`);
  // the ice-cream cone, checked exactly: 0 ≤ ρ ≤ 2, a full turn in θ, 0 ≤ φ ≤ π/6
  const same = (x, t) => { const d = S.sub(x.node, readNumber(t).node); return d.t === 'n' && d.q.isZero(); };
  st.regOK = sys === 'sph' && same(v[0], '0') && same(v[1], '2') && same({ node: S.sub(v[3].node, v[2].node) }, '2pi') && same(v[4], '0') && same(v[5], 'pi/6');
  if (byLearner) announce($('#c3-rdesc').textContent);
}

function describe() {
  if (!st.out) return '';
  return `The point P: Cartesian ${$('#c3-car').textContent}; cylindrical ${$('#c3-cyl').textContent}; spherical ${$('#c3-sph').textContent}. ${$('#c3-surfdesc').textContent} ${$('#c3-reg-on').checked ? $('#c3-rdesc').textContent : ''}`;
}

// ---------------------------------------------------------------- controls
for (const [id, sys] of [['#c3-tab-car', 'car'], ['#c3-tab-cyl', 'cyl'], ['#c3-tab-sph', 'sph']]) {
  $(id).addEventListener('click', () => switchTo(sys));
  $(id).addEventListener('keydown', (e) => { const order = ['car', 'cyl', 'sph'], k = order.indexOf(sys); if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); switchTo(order[(k + (e.key === 'ArrowRight' ? 1 : 2)) % 3], true); } });
}
// switching the entry system fills the inputs with the point's coordinates in that system, where they are exact text
function switchTo(sys, focus) {
  const o = st.out; setSys(sys, focus);
  if (!o) return;
  const txt = (c) => (c && c.node ? S.text(c.node) : c && Number.isFinite(c.value) ? String(c.value) : '0');
  const vals = sys === 'car' ? o.cartesian.map(txt) : sys === 'cyl' ? [txt(o.r), o.theta.undefined ? '0' : txt(o.theta), txt(o.z)] : [txt(o.rho), o.theta.undefined ? '0' : txt(o.theta), o.phi.undefined ? '0' : txt(o.phi)];
  vals.forEach((v, i) => { $(`#c3-e${i}`).value = v; }); update(false);
}
chips($('#c3-presets'), PRESETS, (p) => { st.fromPreset = true; fillEntry(p.sys, p.v); update(false); announce(`${p.name}: cylindrical ${$('#c3-cyl').textContent}, spherical ${$('#c3-sph').textContent}`); });
for (const i of [0, 1, 2]) $(`#c3-e${i}`).addEventListener('change', () => { st.fromPreset = false; update(true); });
$$('input[name="c3-surf"]').forEach((el) => el.addEventListener('change', () => draw()));
$('#c3-reg-on').addEventListener('change', (e) => { $('#c3-reg').hidden = !e.target.checked; regionInputs(); drawRegion(true); });
$$('input[name="c3-rsys"]').forEach((el) => el.addEventListener('change', () => { regionInputs(); drawRegion(true); update(true); }));
linkButton($('#c3-link'), $('#c3-link-status'));

view = await explorerView($('#c3-view'), { bounds: BOX, label: 'A point with its coordinate surfaces', describe, axesOptions: { step: 1 } });
view.on('backend', () => draw());
const isExact = (c, text) => c && c.node && (() => { const d = S.sub(c.node, readNumber(text).node); return d.t === 'n' && d.q.isZero(); })();
check = await setupInvestigations('cylindrical-spherical', [
  { id: 'phi-quarter', title: 'On a cone and a cylinder', when: (s) => !s.fromPreset && !s.out.phi.undefined && isExact(s.out.phi, 'pi/4') && isExact(s.out.r, '1') },
  { id: 'ice-cream', title: 'An ice-cream cone', when: (s) => s.reg === true },
  { id: 'rho-equals-r', title: 'ρ = r', when: (s) => !s.fromPreset && isExact(s.out.z, '0') && s.out.rho.value > 0 },
]);
const H = readHash();
if (H.get('s') && SYS[H.get('s')] && H.get('v') && H.get('v').split(',').length === 3) fillEntry(H.get('s'), H.get('v').split(','));
if (['none', 'cyl', 'sph'].includes(H.get('g'))) $(`input[name="c3-surf"][value="${H.get('g')}"]`).checked = true;
update(false);
