// Explorer C5: cylindrical and spherical integrals (Milestone 3C). A solid with cylindrical bounds (dz dr dθ) or
// spherical ones (dρ dφ dθ); the integral with dV = r dz dr dθ or ρ² sin φ dρ dφ dθ (exact where the method allows),
// without the factor, and for the examples in the other system, computed independently; and one volume element of
// the coordinate grid, whose exact volume shows where the factor comes from.
import * as S from '../calc/sym.js';
import { sig } from '../calc/result.js';
import { parseRegion, mapper, SYSTEMS } from '../calc/regions.js';
import { paramSurface, ramp, tubes, hex } from '../view3d/meshes.js';
import { $, explorerView, expressionInput, setText, setupInvestigations, announce, readHash, writeHash, linkButton, chips } from './explorer.js';
import { integrals, showResult, boundsForm, tabs, esc, solidFaces, regionWords, regionNotes, nextTask } from './intkit.js';

// the integrand may use x, y, z and either system's own variables (r, θ; ρ, φ, θ), checked against the system in use
const ALL = ['x', 'y', 'z', 'r', 'theta', 'rho', 'phi'];
const ORD = { cylindrical: ['z', 'r', 'theta'], spherical: ['rho', 'phi', 'theta'] }, FACT = { cylindrical: 'r', spherical: 'ρ² sin φ' };
const PRESETS = [
  { name: 'Cylinder', sys: 'cylindrical', f: '1', b: { z: ['0', '2'], r: ['0', '1'], theta: ['0', '2pi'] }, note: 'Volume exactly 2π: the base π times the height 2.' },
  { name: 'Cone', sys: 'cylindrical', f: '1', b: { z: ['r', '1'], r: ['0', '1'], theta: ['0', '2pi'] }, other: { sys: 'spherical', b: { rho: ['0', '1/cos(phi)'], phi: ['0', 'pi/4'], theta: ['0', '2pi'] } }, note: 'Volume exactly π/3: a third of the cylinder around it.' },
  { name: 'Bowl: z', sys: 'cylindrical', f: 'z', b: { z: ['r^2', '4'], r: ['0', '2'], theta: ['0', '2pi'] }, note: 'Exactly 64π/3. The volume of the bowl itself is 8π.' },
  { name: 'Ball', sys: 'spherical', f: '1', b: { rho: ['0', '1'], phi: ['0', 'pi'], theta: ['0', '2pi'] }, other: { sys: 'cylindrical', b: { z: ['-sqrt(1 - r^2)', 'sqrt(1 - r^2)'], r: ['0', '1'], theta: ['0', '2pi'] } }, note: 'Volume exactly 4π/3.' },
  { name: 'Ice-cream cone', sys: 'spherical', f: '1', b: { rho: ['0', '2'], phi: ['0', 'pi/6'], theta: ['0', '2pi'] }, other: { sys: 'cylindrical', b: { z: ['sqrt(3)*r', 'sqrt(4 - r^2)'], r: ['0', '1'], theta: ['0', '2pi'] } }, note: 'Volume exactly (16 − 8√3)π/3 ≈ 2.24477: three constant bounds in spherical coordinates.' },
  { name: 'Half ball: z', sys: 'spherical', f: 'z', b: { rho: ['0', '1'], phi: ['0', 'pi/2'], theta: ['0', '2pi'] }, other: { sys: 'cylindrical', b: { z: ['0', 'sqrt(1 - r^2)'], r: ['0', '1'], theta: ['0', '2pi'] } }, note: 'Exactly π/4. Divided by the volume 2π/3, it gives the centre of mass, at height 3/8.' },
  { name: 'Shell: 1/(x² + y² + z²)', sys: 'spherical', f: '1/(x^2 + y^2 + z^2)', b: { rho: ['1', '2'], phi: ['0', 'pi'], theta: ['0', '2pi'] }, note: 'Exactly 4π: in spherical coordinates the integrand is 1/ρ² and cancels the ρ² of dV. Computed numerically here (the integrand is not a polynomial).' },
  { name: 'A cloud: e^(−ρ)', sys: 'spherical', f: 'exp(-rho)', b: { rho: ['0', '1'], phi: ['0', 'pi'], theta: ['0', '2pi'] }, note: '4π(2 − 5/e) ≈ 2.01819, computed numerically.' },
];
let sys = 'cylindrical', F = null, bounds = JSON.parse(JSON.stringify(PRESETS[0].b)), preset = PRESETS[0], fromPreset = true, region = null, res = {}, view = null, check = () => {}, lastByLearner = false, cellN = 8;

let form = boundsForm($('#c3-bounds'), { order: ORD[sys], bounds, onChange: onBounds });
function onBounds(spec, { byLearner }) { bounds = spec.bounds; if (byLearner) { fromPreset = false; recompute(true); } }
const jobs = integrals({ status: $('#c3-status'), cancel: $('#c3-cancel'), onDone: (by, st) => { res = st.cancelled || st.failed ? {} : by; regionNotes(res.chk); readouts(); runCheck(); } });
const same = (a, b) => JSON.stringify(a).replace(/\s/g, '') === JSON.stringify(b).replace(/\s/g, '');

function recompute(byLearner) {
  if ($('#c3-f').getAttribute('aria-invalid') === 'true') { jobs.invalid(); return; }
  lastByLearner = byLearner;
  if (!F) return;
  const own = SYSTEMS[sys].integrand, stray = ALL.filter((v) => !own.includes(v) && !S.freeOf(F.expr, v));
  setText($('#c3-f-msg'), stray.length ? `In ${sys} coordinates the integrand may use ${own.map((v) => ({ theta: 'θ', rho: 'ρ', phi: 'φ' }[v] || v)).join(', ')}; not ${stray.map((v) => ({ theta: 'θ', rho: 'ρ', phi: 'φ' }[v] || v)).join(', ')}.` : '');
  if (stray.length) { jobs.invalid(); return; }
  const p = parseRegion({ system: sys, order: ORD[sys], bounds });
  form.mark(p.error ? p.field : null);
  setText($('#c3-r-msg'), p.error || '');
  region = p.error ? null : p.region; res = {};
  if (!region) jobs.invalid();
  setText($('#c3-r-notes'), region ? 'Checking the region…' : '');   // the check runs with the integrals, off the page
  readouts();
  if (region) {
    const items = [{ key: 'chk', spec: { system: sys, order: ORD[sys], bounds }, check: true }, { key: 'I', spec: { system: sys, order: ORD[sys], bounds }, f: $('#c3-f').value, opts: { tol: 1e-8 } }, { key: 'N', spec: { system: sys, order: ORD[sys], bounds }, f: $('#c3-f').value, opts: { tol: 1e-8, factor: false } }];
    if (preset && preset.other && fromPreset && preset.sys === sys && same(bounds, preset.b)) items.push({ key: 'O', spec: { system: preset.other.sys, order: ORD[preset.other.sys], bounds: preset.other.b }, f: $('#c3-f').value, opts: { tol: 1e-8 } });
    jobs.run(items);
  }
  draw(); cell();
  writeHash({ s: sys, f: $('#c3-f').value, b: JSON.stringify(bounds), n: cellN });
  runCheck();
}
function readouts() {
  setText($('#c3-int-name'), `∭ f dV, with dV = ${FACT[sys]} d${sys === 'cylindrical' ? 'z dr dθ' : 'ρ dφ dθ'}`);
  setText($('#c3-nof-name'), `Without the factor ${FACT[sys]}`);
  if (res.I) showResult($('#c3-int'), res.I, { name: 'The integral' }); else { showResult($('#c3-int'), null); setText($('#c3-int'), region ? '' : 'Fix the bounds above.'); }
  if (res.N) { showResult($('#c3-nof'), res.N, { name: 'Without the factor' }); $('#c3-nof').insertAdjacentHTML('beforeend', `<span class="c3-rnotes">This is the integral over the box of coordinates, not over the solid: leaving out ${esc(FACT[sys])} is the classic mistake.</span>`); } else showResult($('#c3-nof'), null);
  if (res.O) {
    showResult($('#c3-oth'), res.O, { name: 'In the other system' });
    const a = res.I, b = res.O;
    if (a && ['exact', 'approx'].includes(a.kind) && ['exact', 'approx'].includes(b.kind)) {
      const tol = (a.kind === 'approx' ? a.error.value : 0) + (b.kind === 'approx' ? b.error.value : 0), d = Math.abs(a.value - b.value);
      $('#c3-oth').insertAdjacentHTML('afterbegin', `<span class="c3-rnotes">${esc(`In ${preset.other.sys} coordinates: ${regionWords({ order: ORD[preset.other.sys], bounds: preset.other.b })}.`)}</span>`);
      $('#c3-oth').insertAdjacentHTML('beforeend', `<span class="c3-rnotes">${esc(d <= 10 * tol + 1e-12 * Math.abs(a.value) ? `The two systems agree to within their estimated errors (difference ≈ ${sig(d, 2)}), computed independently.` : `The two systems differ by ≈ ${sig(d, 3)}, more than their errors allow.`)}</span>`);
    }
  } else { showResult($('#c3-oth'), null); setText($('#c3-oth'), preset && preset.other && fromPreset ? '' : 'Not computed: a description in the other system is given only for some examples.'); }
}

// ---------------------------------------------------------------- one volume element
const toXYZ = (s) => { const def = SYSTEMS[s], fs = Object.keys(def.map).map((k) => S.compileFloat({ expr: S.fromText(def.map[k], def.vars).expr, conditions: [], variables: def.vars }, def.vars)); return (v) => fs.map((g) => g(v)); };
const XYZ = { cylindrical: toXYZ('cylindrical'), spherical: toXYZ('spherical') };
let cellBox = null;
function cell() {
  if (!region) { setText($('#c3-cell'), ''); return; }
  // the element at the middle of the region's own coordinates: each coordinate's range there, cut into cellN steps
  const m = mapper(region), mid = m([0.5, 0.5, 0.5]).v, vars = SYSTEMS[sys].vars, d = {};
  for (const v of vars) { const i = ORD[sys].indexOf(v), a = [0.5, 0.5, 0.5], b = [0.5, 0.5, 0.5]; a[i] = 0; b[i] = 1; d[v] = (m(b).v[v] - m(a).v[v]) / cellN; }
  let text;
  if (sys === 'cylindrical') {
    const r = mid.r, dr = d.r, dt = d.theta, dz = d.z, vol = (r + dr / 2) * dr * dt * dz;
    text = `At r ≈ ${sig(r, 3)}, θ ≈ ${sig(mid.theta, 3)}, z ≈ ${sig(mid.z, 3)}, with Δr ≈ ${sig(dr, 3)}, Δθ ≈ ${sig(dt, 3)}, Δz ≈ ${sig(dz, 3)}: its volume is (r + Δr/2)·Δr·Δθ·Δz ≈ ${sig(vol, 4)}, while Δr·Δθ·Δz ≈ ${sig(dr * dt * dz, 4)}. The ratio is ${sig(vol / (dr * dt * dz), 4)}, close to r ≈ ${sig(r, 4)}.`;
    cellBox = { r: [r, r + dr], theta: [mid.theta, mid.theta + dt], z: [mid.z, mid.z + dz] };
  } else {
    const p = mid.rho, f = mid.phi, dp = d.rho, df = d.phi, dt = d.theta, vol = ((p + dp) ** 3 - p ** 3) / 3 * (Math.cos(f) - Math.cos(f + df)) * dt;
    text = `At ρ ≈ ${sig(p, 3)}, φ ≈ ${sig(f, 3)}, θ ≈ ${sig(mid.theta, 3)}, with Δρ ≈ ${sig(dp, 3)}, Δφ ≈ ${sig(df, 3)}, Δθ ≈ ${sig(dt, 3)}: its edges are about Δρ, ρΔφ ≈ ${sig(p * df, 3)} and ρ sin φ Δθ ≈ ${sig(p * Math.sin(f) * dt, 3)}, and its exact volume ⅓((ρ + Δρ)³ − ρ³)(cos φ − cos(φ + Δφ))Δθ ≈ ${sig(vol, 4)}, while Δρ·Δφ·Δθ ≈ ${sig(dp * df * dt, 4)}. The ratio is ${sig(vol / (dp * df * dt), 4)}, close to ρ² sin φ ≈ ${sig(p * p * Math.sin(f), 4)}.`;
    cellBox = { rho: [p, p + dp], phi: [f, f + df], theta: [mid.theta, mid.theta + dt] };
  }
  setText($('#c3-cell'), text + ' With finer steps the two agree more closely: that is the factor in dV.');
  drawCell();
}

// ---------------------------------------------------------------- drawing
let making = null;
async function draw() {
  if (!region) return;
  const m = mapper(region), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) for (let k = 0; k <= 8; k++) { const q = m([i / 8, j / 8, k / 8]).p; q.forEach((v, a) => { if (Number.isFinite(v)) { lo[a] = Math.min(lo[a], v); hi[a] = Math.max(hi[a], v); } }); }
  const pad = (a, b) => [a - (b - a) * 0.06 - 1e-6, b + (b - a) * 0.06 + 1e-6];
  const B = { x: pad(lo[0], hi[0]), y: pad(lo[1], hi[1]), z: pad(lo[2], hi[2]) }, key = JSON.stringify(B), span = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
  while (making) await making;
  if (!view || view.__win !== key) {
    making = (async () => { const reuse = view; view = null; view = await explorerView($('#c3-view'), { bounds: B, label: 'The solid and one volume element', describe, axesOptions: { step: span > 6 ? 2 : span > 2.5 ? 1 : 0.5 } }, reuse); view.__win = key; view.__span = span; view.on('backend', () => { faces(); drawCell(); }); })();
    await making; making = null;
    await nextTask();   // 3C.1: the view's set-up and its meshes in separate tasks
  }
  faces(); drawCell();
}
function faces() {
  if (!view || !region) return;
  for (let i = 0; i < 6; i++) view.remove(`face${i}`);
  solidFaces(region, { n: 28, color: ramp(0.45), opacity: 0.38 }).forEach((mesh, i) => view.set(`face${i}`, mesh));
  view.describe();
}
function drawCell() {
  if (!view || !cellBox) return;
  const vars = SYSTEMS[sys].vars, X = XYZ[sys];
  for (let i = 0; i < 6; i++) view.remove(`cell${i}`);
  view.remove('celledges');
  let n = 0;
  vars.forEach((v) => { for (const end of [0, 1]) {
    const [a, b] = vars.filter((w) => w !== v);
    view.set(`cell${n++}`, paramSurface((s, t) => X(vars.map((w) => (w === v ? cellBox[w][end] : w === a ? cellBox[a][0] + (cellBox[a][1] - cellBox[a][0]) * s : cellBox[b][0] + (cellBox[b][1] - cellBox[b][0]) * t))), [0, 1], [0, 1], 6, 6, { color: [0.95, 0.42, 0.1], opacity: 1, mesh: false }));
  } });
  // 3C.1: the element's twelve edges as dark tubes, so its shape reads through the solid's faces
  const lerp = (w, s) => cellBox[w][0] + (cellBox[w][1] - cellBox[w][0]) * s, edges = [];
  vars.forEach((v) => { const [a, b] = vars.filter((w) => w !== v); for (const ea of [0, 1]) for (const eb of [0, 1]) edges.push(Array.from({ length: 13 }, (_, i) => X(vars.map((w) => (w === v ? lerp(v, i / 12) : w === a ? cellBox[a][ea] : cellBox[b][eb]))))); });
  // and a label on top of the drawing, which the solid's faces cannot hide
  const mid = X(vars.map((w) => lerp(w, 0.5)));
  view.labels(mid.every(Number.isFinite) ? [{ position: mid, text: 'dV', dx: 12, dy: -10, cls: 'c3-cell-label' }] : []);
  view.set('celledges', tubes(edges.map((e) => e.filter((p) => p.every(Number.isFinite))), { radius: 0.007 * (view.__span || 1), sides: 6, color: hex('#7c2d12') }));
  view.describe();
}
function describe() { return region ? `The solid ${regionWords({ order: ORD[sys], bounds })} in ${sys} coordinates, drawn from its bounding surfaces, with one orange volume element near the middle of its coordinates. ${$('#c3-int').getAttribute('aria-label') || ''}` : ''; }

// ---------------------------------------------------------------- controls
const sysTabs = tabs(['#c3-tab-cyl', '#c3-tab-sph'], $('#c3-sys-panel'), (k) => {
  sys = k === 0 ? 'cylindrical' : 'spherical';
  bounds = Object.fromEntries(ORD[sys].map((v) => [v, ['', '']]));
  if (preset && preset.sys === sys && fromPreset) bounds = JSON.parse(JSON.stringify(preset.b));
  else if (preset && preset.other && preset.other.sys === sys && fromPreset) bounds = JSON.parse(JSON.stringify(preset.other.b));
  else bounds = sys === 'cylindrical' ? { z: ['0', '1'], r: ['0', '1'], theta: ['0', '2pi'] } : { rho: ['0', '1'], phi: ['0', 'pi'], theta: ['0', '2pi'] };
  form = boundsForm($('#c3-bounds'), { order: ORD[sys], bounds, onChange: onBounds });
  recompute(true);
});
$('#c3-cell-n').addEventListener('change', () => { cellN = +$('#c3-cell-n').value; cell(); announce($('#c3-cell').textContent); writeHash({ s: sys, f: $('#c3-f').value, b: JSON.stringify(bounds), n: cellN }); });
chips($('#c3-presets'), PRESETS, (p) => {
  preset = p; fromPreset = true; sys = p.sys; sysTabs.select(sys === 'cylindrical' ? 0 : 1);
  bounds = JSON.parse(JSON.stringify(p.b)); form = boundsForm($('#c3-bounds'), { order: ORD[sys], bounds, onChange: onBounds });
  input.set(p.f, false); announce(`${p.name}. ${p.note}`);
});
const input = expressionInput($('#c3-f'), { onInvalid: () => { jobs.invalid(); }, variables: ALL, msg: $('#c3-f-msg'), readAs: $('#c3-f-read'), onChange: (G, { byLearner }) => {
  F = G; if (byLearner) fromPreset = false; recompute(byLearner);
} });
linkButton($('#c3-link'), $('#c3-link-status'));

// ---------------------------------------------------------------- investigations
const key = (t, vars) => { try { return S.key(S.fromText(t, vars).expr); } catch (e) { return ''; } };
const bk = (v, i) => { const o = ORD[sys], j = o.indexOf(v); return key(bounds[v][i], o.slice(j + 1)); };
const isOne = () => F && S.key(F.expr) === key('1', ALL);
const exactIs = (t) => res.I && res.I.kind === 'exact' && res.I.text === t;
function runCheck() { check({}, lastByLearner); }
check = await setupInvestigations('cylindrical-spherical-integrals', [
  { id: 'tall-cone', title: 'A taller cone', when: () => !fromPreset && sys === 'cylindrical' && isOne() && exactIs('8π/3') && bk('z', 0) === key('r', ['r', 'theta']) && bk('z', 1) === key('2', ['r', 'theta']) },
  { id: 'shell', title: 'A spherical shell', when: () => !fromPreset && sys === 'spherical' && isOne() && exactIs('28π/3') },
  { id: 'cone-spherical', title: 'The cone in spherical coordinates', when: () => !fromPreset && sys === 'spherical' && isOne() && bk('phi', 1) === key('pi/4', ['theta']) && res.I && (res.I.kind === 'approx' || res.I.kind === 'exact') && Math.abs(res.I.value - Math.PI / 3) <= 10 * (res.I.error ? res.I.error.value : 0) + 1e-9 },
]);

// ---------------------------------------------------------------- a link
const H = readHash();
if (H.get('s') === 'spherical') { sys = 'spherical'; sysTabs.select(1); }
if (H.get('n') && ['4', '8', '16', '64'].includes(H.get('n'))) { cellN = +H.get('n'); $('#c3-cell-n').value = H.get('n'); }
if (H.get('b')) { try { const b = JSON.parse(H.get('b')); if (ORD[sys].every((v) => Array.isArray(b[v]) && b[v].length === 2 && b[v].every((t) => typeof t === 'string' && t.length < 80))) { bounds = b; preset = PRESETS.find((p) => p.sys === sys && same(p.b, b)) || null; } } catch (e) { /* ignored */ } }
form = boundsForm($('#c3-bounds'), { order: ORD[sys], bounds, onChange: onBounds });
if (H.get('f')) { try { S.fromText(H.get('f'), ALL); fromPreset = !!preset; input.set(H.get('f'), false); } catch (e) { setText($('#c3-f-msg'), `The link's function could not be used: ${e.message}`); } }
else recompute(false);
