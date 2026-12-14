// Explorer C7: volume, mass and centre of mass (Milestone 3C). A lamina (Cartesian or polar bounds) or a solid
// (Cartesian, cylindrical or spherical bounds) with a density: its mass and moments (exact where the method allows,
// otherwise numerical in a worker), its centre of mass as an exact ratio where possible (4/(3π)), its centroid for a
// uniform density, and symmetry arguments, checked exactly for the density and on test points for the body.
import * as S from '../calc/sym.js';
import { sig } from '../calc/result.js';
import * as P from '../calc/poly.js';
import { parseRegion, mapper, checkRegion, SYSTEMS } from '../calc/regions.js';
import { paramSurface, ramp } from '../view3d/meshes.js';
import { $, explorerView, expressionInput, setText, setupInvestigations, announce, readHash, writeHash, linkButton, chips, markPoint } from './explorer.js';
import { integrals, showResult, boundsForm, esc, solidFaces, kpFrom, regionWords } from './intkit.js';

const ORD = { cartesian2: ['y', 'x'], polar: ['r', 'theta'], cartesian3: ['z', 'y', 'x'], cylindrical: ['z', 'r', 'theta'], spherical: ['rho', 'phi', 'theta'] };
const ALL = ['x', 'y', 'z', 'r', 'theta', 'rho', 'phi'];
const PRESETS = [
  { name: 'Half disc', sys: 'polar', f: '1', b: { r: ['0', '1'], theta: ['0', 'pi'] }, note: 'Centroid exactly (0, 4/(3π)): on the axis of symmetry, a little below the middle.' },
  { name: 'Triangle, density x', sys: 'cartesian2', f: 'x', b: { y: ['0', 'x'], x: ['0', '1'] }, note: 'Mass 1/3 and centre of mass (3/4, 3/8): pulled towards the heavy side.' },
  { name: 'Quarter disc, density r', sys: 'polar', f: 'r', b: { r: ['0', '1'], theta: ['0', 'pi/2'] }, note: 'Mass π/6, centre of mass (3/(2π), 3/(2π)) by the symmetry about y = x.' },
  { name: 'Cardioid', sys: 'polar', f: '1', b: { r: ['0', '1 + cos(theta)'], theta: ['0', '2pi'] }, note: 'Area 3π/2, centroid (5/6, 0).' },
  { name: 'Half ball', sys: 'spherical', f: '1', b: { rho: ['0', '1'], phi: ['0', 'pi/2'], theta: ['0', '2pi'] }, note: 'Volume 2π/3, centroid (0, 0, 3/8).' },
  { name: 'Cone', sys: 'cylindrical', f: '1', b: { z: ['r', '1'], r: ['0', '1'], theta: ['0', '2pi'] }, note: 'Volume π/3, centroid (0, 0, 3/4): a quarter of the way down from the flat top.' },
  { name: 'Tetrahedron, density x + y + z', sys: 'cartesian3', f: 'x + y + z', b: { z: ['0', '1 - x - y'], y: ['0', '1 - x'], x: ['0', '1'] }, note: 'Mass 1/8, centre of mass (4/15, 4/15, 4/15).' },
  { name: 'Bowl, density z', sys: 'cylindrical', f: 'z', b: { z: ['r^2', '4'], r: ['0', '2'], theta: ['0', '2pi'] }, note: 'Mass 64π/3 and centre of mass (0, 0, 3).' },
];
let sys = 'polar', F = null, bounds = JSON.parse(JSON.stringify(PRESETS[0].b)), preset = PRESETS[0], fromPreset = true, region = null, res = {}, centre = null, centroid = null, view = null, check = () => {}, lastByLearner = false, symm = [];
const dims = () => SYSTEMS[sys].dims, coords = () => (dims() === 2 ? ['x', 'y'] : ['x', 'y', 'z']);

let form = boundsForm($('#c3-bounds'), { order: ORD[sys], bounds, onChange: onBounds });
function onBounds(spec, { byLearner }) { bounds = spec.bounds; if (byLearner) { fromPreset = false; recompute(true); } }
const jobs = integrals({ status: $('#c3-status'), cancel: $('#c3-cancel'), onDone: async (by, st) => { res = st.cancelled || st.failed ? {} : by; await centres(); readouts(); runCheck(); drawMarks(); } });

function recompute(byLearner) {
  lastByLearner = byLearner;
  if (!F) return;
  const own = SYSTEMS[sys].integrand, stray = ALL.filter((v) => !own.includes(v) && !S.freeOf(F.expr, v));
  setText($('#c3-f-msg'), stray.length ? `With these coordinates the density may use ${own.map(sym).join(', ')}; not ${stray.map(sym).join(', ')}.` : '');
  if (stray.length) return;
  const p = parseRegion({ system: sys, order: ORD[sys], bounds });
  form.mark(p.error ? p.field : null);
  setText($('#c3-r-msg'), p.error || '');
  region = p.error ? null : p.region; res = {}; centre = centroid = null;
  const chk = region ? checkRegion(region) : null;
  setText($('#c3-r-notes'), chk ? [...chk.problems, ...chk.notes].join(' ') : '');
  readouts();
  if (region && chk.ok) {
    const spec = { system: sys, order: ORD[sys], bounds }, d = $('#c3-f').value, tol = dims() === 2 ? 1e-9 : 1e-8;
    const items = [{ key: 'M', spec, f: d, opts: { tol } }, { key: 'V', spec, f: '1', opts: { tol } }];
    for (const c of coords()) { items.push({ key: `m${c}`, spec, f: `${c}*(${d})`, opts: { tol } }); items.push({ key: `v${c}`, spec, f: c, opts: { tol } }); }
    jobs.run(items);
    symmetry();
  }
  draw();
  writeHash({ s: sys, f: $('#c3-f').value, b: JSON.stringify(bounds) });
  runCheck();
}
const sym = (v) => ({ theta: 'θ', rho: 'ρ', phi: 'φ' }[v] || v);
const num = (r) => r && (r.kind === 'exact' || r.kind === 'approx');
// the centre of mass and the centroid: exact ratios where the integrals are exact and the mass is a single power of π
async function centres() {
  const one = async (mass, pre) => {
    if (!num(mass) || !(Math.abs(mass.value) > 0)) return null;
    const out = [];
    for (const c of coords()) {
      const m = res[`${pre}${c}`]; if (!num(m)) return null;
      if (m.kind === 'exact' && mass.kind === 'exact') { const r = P.ratio(await kpFrom(m.kp), await kpFrom(mass.kp)); if (r) { out.push({ exact: true, text: r.text, value: r.value }); continue; } }
      const e = (m.kind === 'approx' ? m.error.value : 0) / Math.abs(mass.value) + Math.abs(m.value / mass.value) * (mass.kind === 'approx' ? mass.error.value : 0) / Math.abs(mass.value);
      out.push({ exact: false, value: m.value / mass.value, err: e, text: `≈ ${sig(m.value / mass.value, 7)}` });
    }
    return out;
  };
  centre = await one(res.M, 'm'); centroid = await one(res.V, 'v');
}
function readouts() {
  const two = dims() === 2;
  setText($('#c3-M-name'), two ? 'Mass M = ∬ δ dA' : 'Mass M = ∭ δ dV'); setText($('#c3-V-name'), two ? 'Area' : 'Volume');
  if (res.M) showResult($('#c3-M'), res.M, { name: 'The mass' }); else { showResult($('#c3-M'), null); setText($('#c3-M'), region ? '' : 'Fix the bounds above.'); }
  if (res.V) showResult($('#c3-V'), res.V, { name: two ? 'The area' : 'The volume', digits: 7 }); else showResult($('#c3-V'), null);
  const show = (c) => (c ? `(${c.map((x) => x.text).join(', ')})${c.every((x) => x.exact) ? (c.some((x) => /[π√/]/.test(x.text)) ? ` ≈ (${c.map((x) => sig(x.value, 5)).join(', ')})` : '') + ' exactly' : `, each with an estimated error below ${sig(Math.max(...c.map((x) => x.err || 0)), 2)}`}` : '');
  setText($('#c3-com'), centre ? show(centre) : res.M && !num(res.M) ? 'not computed: the mass could not be computed' : res.M && num(res.M) && res.M.value === 0 ? 'not defined: the total mass is 0' : '');
  setText($('#c3-cen'), centroid ? show(centroid) : '');
  const rows = coords().map((c) => `<tr><th scope="row">${two ? '∬' : '∭'} ${c} δ</th><td>${esc(res[`m${c}`] ? (res[`m${c}`].kind === 'exact' ? res[`m${c}`].text : res[`m${c}`].kind === 'approx' ? `≈ ${sig(res[`m${c}`].value, 8)}` : res[`m${c}`].reason) : '')}</td></tr>`).join('');
  $('#c3-moments').innerHTML = `<table class="c3-table"><caption>The first moments, ${two ? '∬ x δ dA and ∬ y δ dA' : '∭ x δ dV, ∭ y δ dV and ∭ z δ dV'}: the centre of mass is each one divided by the mass</caption><tbody>${rows}</tbody></table>`;
  setText($('#c3-sym'), symm.length ? symm.join(' ') : region ? 'No symmetry about a coordinate axis or plane was found for both the body and the density.' : '');
}

// ---------------------------------------------------------------- symmetry
// membership of a Cartesian point in the region, for any system: the point in the region's own coordinates (θ also
// with ±2π), then each variable between its bounds, outermost first; null within a hair of an edge
function member() {
  const vars = region.def.vars, fs = region.order.map((v, i) => { const outer = region.order.slice(i + 1); return { v, lo: S.compileFloat({ expr: region.lo[v].expr, conditions: [], variables: outer }, outer), hi: S.compileFloat({ expr: region.hi[v].expr, conditions: [], variables: outer }, outer), outer }; });
  const toSys = (p) => {
    const [x, y, z = 0] = p, r = Math.hypot(x, y), th = Math.atan2(y, x), rho = Math.hypot(x, y, z);
    const ths = [th, th + 2 * Math.PI, th - 2 * Math.PI, th + 4 * Math.PI];
    return ths.map((t) => ({ x, y, z, r, theta: t, rho, phi: rho > 0 ? Math.acos(Math.max(-1, Math.min(1, z / rho))) : 0 }));
  };
  return (p) => {
    let best = 0;
    for (const c of toSys(p)) {
      let ok = 1;
      for (let i = fs.length - 1; i >= 0; i--) {
        const { v, lo, hi, outer } = fs[i], a = lo(outer.map((w) => c[w])), b = hi(outer.map((w) => c[w])), x = c[v];
        const tol = 1e-7 * (1 + Math.abs(a) + Math.abs(b));
        if (!Number.isFinite(a) || !Number.isFinite(b)) { ok = 0; break; }
        if (Math.abs(x - a) <= tol || Math.abs(x - b) <= tol) { ok = null; break; }
        if (x < a || x > b) { ok = 0; break; }
      }
      if (ok === 1) return 1;
      if (ok === null) best = null;
    }
    return best;
  };
}
function symmetry() {
  symm = [];
  if (!region) return;
  const m = mapper(region), d = dims(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  const K = d === 2 ? 24 : 10;
  for (let k = 0; k < (K + 1) ** d; k++) { const u = []; let t = k; for (let i = 0; i < d; i++) { u.push((t % (K + 1)) / K); t = Math.floor(t / (K + 1)); } const p = m(u).p; p.forEach((v, i) => { if (Number.isFinite(v)) { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); } }); }
  const inR = member(), N = d === 2 ? 97 : 23;
  for (let a = 0; a < d; a++) {
    // the density's formula must be unchanged by the reflection, exactly (sym keys), in Cartesian terms
    const flip = { x: a === 0 ? S.neg(S.variable('x')) : S.variable('x'), y: a === 1 ? S.neg(S.variable('y')) : S.variable('y'), z: a === 2 ? S.neg(S.variable('z')) : S.variable('z') };
    let dens;
    const usesOwn = ['r', 'theta', 'rho', 'phi'].some((v) => !S.freeOf(F.expr, v));
    if (usesOwn) {
      // r, ρ are unchanged by every reflection; θ and φ are not: only r and ρ are allowed then
      if (!S.freeOf(F.expr, 'theta') || !S.freeOf(F.expr, 'phi')) continue;
      dens = S.key(S.subst(F.expr, flip)) === S.key(F.expr);
    } else dens = S.key(S.subst(F.expr, flip)) === S.key(F.expr);
    if (!dens) continue;
    // the body: test points across its bounding box, each with its mirror image
    let tested = 0, bad = false;
    const idx = new Array(d).fill(0);
    for (let k = 0; k < N ** d && !bad; k++) {
      let t = k; for (let i = 0; i < d; i++) { idx[i] = t % N; t = Math.floor(t / N); }
      const p = idx.map((j, i) => { const L = Math.min(lo[i], -hi[i]), U = Math.max(hi[i], -lo[i]); return L + (U - L) * (j + 0.5 + 0.013 * (i + 1)) / N; });
      const q = p.slice(); q[a] = -q[a];
      const A = inR(p), B = inR(q); if (A === null || B === null) continue;
      tested++; if (A !== B) bad = true;
    }
    if (!bad && tested > 50) symm.push(`The density is unchanged by ${coords()[a]} ↦ −${coords()[a]} (its formula, exactly) and so is the body (on ${tested.toLocaleString('en-US')} test points), so the ${coords()[a]}-moment is 0 and ${coords()[a]}̄ = 0 by symmetry; the computation above confirms it.`);
  }
}

// ---------------------------------------------------------------- drawing
let making = null;
async function draw() {
  if (!region) return;
  const m = mapper(region), d = dims(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let k = 0; k < 9 ** d; k++) { const u = []; let t = k; for (let i = 0; i < d; i++) { u.push((t % 9) / 8); t = Math.floor(t / 9); } const p = m(u).p; p.forEach((v, i) => { if (Number.isFinite(v)) { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); } }); }
  if (d === 2) { lo[2] = -0.25; hi[2] = 0.25; }
  const pad = (a, b) => [a - (b - a) * 0.06 - 1e-6, b + (b - a) * 0.06 + 1e-6];
  const B = { x: pad(lo[0], hi[0]), y: pad(lo[1], hi[1]), z: pad(lo[2], hi[2]) }, key = JSON.stringify(B), span = Math.max(hi[0] - lo[0], hi[1] - lo[1]);
  while (making) await making;
  if (!view || view.__win !== key) {
    making = (async () => { const reuse = view; view = null; view = await explorerView($('#c3-view'), { bounds: B, label: dims() === 2 ? 'The lamina, coloured by density, with its centre of mass' : 'The solid with its centre of mass', describe, axesOptions: { step: span > 6 ? 2 : span > 2.5 ? 1 : 0.5 }, ...(d === 2 ? { camera: { yaw: -0.3, pitch: -1.1 } } : {}) }, reuse); view.__win = key; view.on('backend', body); })();
    await making; making = null;
  }
  body();
}
function body() {
  if (!view || !region) return;
  for (let i = 0; i < 6; i++) view.remove(`face${i}`);
  view.remove('lamina');
  const dg = S.compileFloat(F, ALL), m = mapper(region), dens = (q) => dg([q.p[0], q.p[1], q.p[2] || 0, q.v.r, q.v.theta, q.v.rho, q.v.phi]);
  let lo = Infinity, hi = -Infinity; for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) for (let k = 0; k <= (dims() === 2 ? 0 : 10); k++) { const v = dens(m(dims() === 2 ? [i / 10, j / 10] : [i / 10, j / 10, k / 10])); if (Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }
  const col = (v) => ramp(hi > lo ? 0.15 + 0.7 * (v - lo) / (hi - lo) : 0.5);
  if (dims() === 2) view.set('lamina', paramSurface((s, t) => { const q = m([s, t]); return [q.p[0], q.p[1], 0]; }, [0, 1], [0, 1], 40, 40, { colorAt: (pp) => { const r = Math.hypot(pp[0], pp[1]); return col(dg([pp[0], pp[1], 0, r, Math.atan2(pp[1], pp[0]), r, Math.PI / 2])); }, opacity: 1, mesh: false }));
  else solidFaces(region, { n: 24, colorAt: (pp) => { const r = Math.hypot(pp[0], pp[1]), rho = Math.hypot(...pp); return col(dg([pp[0], pp[1], pp[2], r, Math.atan2(pp[1], pp[0]), rho, rho > 0 ? Math.acos(pp[2] / rho) : 0])); }, opacity: 0.45 }).forEach((mesh, i) => view.set(`face${i}`, mesh));
  drawMarks();
}
function drawMarks() {
  if (!view) return;
  const lab = [];
  const at = (c) => (dims() === 2 ? [c[0].value, c[1].value, 0] : c.map((x) => x.value));
  if (centre) lab.push(...markPoint(at(centre), 'centre of mass'));
  if (centroid && centre && centroid.some((x, i) => Math.abs(x.value - centre[i].value) > 1e-9 * (1 + Math.abs(x.value)))) lab.push({ position: at(centroid), text: '○', dx: -5, dy: 5, cls: 'c3-dot' }, { position: at(centroid), text: 'centroid', dy: 16 });
  view.labels(lab); view.describe();
  setText($('#c3-notes'), centre ? `Centre of mass ${$('#c3-com').textContent}.` : '');
}
function describe() { return region ? `${dims() === 2 ? 'The lamina' : 'The solid'} ${regionWords({ order: ORD[sys], bounds })}, coloured by the density ${S.pretty(F.expr)} from light (low) to dark (high). ${centre ? `The orange dot is the centre of mass, at ${$('#c3-com').textContent}.` : ''}` : ''; }

// ---------------------------------------------------------------- controls
$('#c3-sys').value = sys;
$('#c3-sys').addEventListener('change', () => {
  sys = $('#c3-sys').value; fromPreset = false;
  bounds = { cartesian2: { y: ['0', '1'], x: ['0', '1'] }, polar: { r: ['0', '1'], theta: ['0', '2pi'] }, cartesian3: { z: ['0', '1'], y: ['0', '1'], x: ['0', '1'] }, cylindrical: { z: ['0', '1'], r: ['0', '1'], theta: ['0', '2pi'] }, spherical: { rho: ['0', '1'], phi: ['0', 'pi'], theta: ['0', '2pi'] } }[sys];
  form = boundsForm($('#c3-bounds'), { order: ORD[sys], bounds, onChange: onBounds });
  recompute(true);
});
chips($('#c3-presets'), PRESETS, (p) => { preset = p; fromPreset = true; sys = p.sys; $('#c3-sys').value = sys; bounds = JSON.parse(JSON.stringify(p.b)); form = boundsForm($('#c3-bounds'), { order: ORD[sys], bounds, onChange: onBounds }); input.set(p.f, false); announce(`${p.name}. ${p.note}`); });
const input = expressionInput($('#c3-f'), { variables: ALL, msg: $('#c3-f-msg'), readAs: $('#c3-f-read'), onChange: (G, { byLearner }) => { F = G; if (byLearner) fromPreset = false; recompute(byLearner); } });
linkButton($('#c3-link'), $('#c3-link-status'));

// ---------------------------------------------------------------- investigations
const key = (t, vars) => { try { return S.key(S.fromText(t, vars).expr); } catch (e) { return ''; } };
const constDensity = () => F && ALL.every((v) => S.freeOf(F.expr, v));
const centreIs = (texts) => centre && centre.length === texts.length && centre.every((c, i) => c.exact && c.text === texts[i]);
const bnd = (v, i) => { const o = ORD[sys], j = o.indexOf(v); return key(bounds[v][i], o.slice(j + 1)); };
function runCheck() { check({}, lastByLearner); }
check = await setupInvestigations('mass-centre-of-mass', [
  { id: 'triangle-centroid', title: 'Balance a triangle', when: () => !fromPreset && sys === 'cartesian2' && constDensity() && centreIs(['1/3', '1/3']) && res.V && res.V.kind === 'exact' && res.V.text === '1/2' },
  { id: 'move-centre', title: 'Move the centre', when: () => !fromPreset && sys === 'cartesian2' && bnd('x', 0) === key('0', []) && bnd('x', 1) === key('1', []) && bnd('y', 0) === key('0', ['x']) && bnd('y', 1) === key('1', ['x']) && centre && centre[0].exact && centre[0].text === '2/3' },
  { id: 'lopsided', title: 'Heavier on one side', when: () => !fromPreset && sys === 'spherical' && !constDensity() && bnd('rho', 1) === key('1', ['phi', 'theta']) && bnd('phi', 1) === key('pi/2', ['theta']) && centre && centre[2].exact && centre[2].text === '1/2' },
]);

// ---------------------------------------------------------------- a link
const H = readHash();
if (H.get('s') && ORD[H.get('s')]) { sys = H.get('s'); $('#c3-sys').value = sys; }
if (H.get('b')) { try { const b = JSON.parse(H.get('b')); if (ORD[sys].every((v) => Array.isArray(b[v]) && b[v].length === 2 && b[v].every((t) => typeof t === 'string' && t.length < 80))) { bounds = b; preset = PRESETS.find((p) => p.sys === sys && JSON.stringify(p.b).replace(/\s/g, '') === JSON.stringify(b).replace(/\s/g, '')) || null; } } catch (e) { /* ignored */ } }
form = boundsForm($('#c3-bounds'), { order: ORD[sys], bounds, onChange: onBounds });
if (H.get('f')) { try { S.fromText(H.get('f'), ALL); fromPreset = !!preset; input.set(H.get('f'), false); } catch (e) { setText($('#c3-f-msg'), `The link's function could not be used: ${e.message}`); } }
else recompute(false);
