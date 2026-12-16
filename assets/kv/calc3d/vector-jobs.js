// The 3D explorers' surface and theorem calculations, run in the background (vector-worker.js) or on the page in
// slices (jobs.js). A job is a list of items, each given as text — the surface's components, the field's components,
// the bounds — so it can be posted to a worker, and each result is plain data, so it can be posted back: numbers,
// strings and arrays only, never an expression or a function.
//
// Every item also returns the integrand sampled on a grid of the parameters. That is what the pages colour their
// surfaces with: sending numbers back is both cheaper than sending an expression and safer, since an expression
// would have to be written out and read again on the page, which is where "too many symbols" came from in 3D.2.
import * as S from '../calc/sym.js';
import { field } from '../calc/vector.js';
import { surface, scalarSurface, area as surfaceArea, flux as surfaceFlux, SURFACES } from '../calc/surfint.js';
import { stokes, divergenceTheorem, SOLIDS } from '../calc/stokes.js';

// a result as plain data: everything the pages show, and nothing that cannot cross to a worker
export function plain(r) {
  if (!r) return null;
  return {
    kind: r.kind,
    value: Number.isFinite(r.value) ? r.value : null,
    text: typeof r.text === 'string' ? r.text : null,
    reason: typeof r.reason === 'string' ? r.reason : null,
    note: typeof r.note === 'string' ? r.note : null,
    orientation: typeof r.orientation === 'string' ? r.orientation : null,
    error: r.error && Number.isFinite(r.error.value) ? { value: r.error.value } : null,
  };
}

const numOf = (t) => S.toFloat(S.fromText(String(t), []).expr, {});
const range = (bounds) => ({ u: [numOf(bounds.u[0]), numOf(bounds.u[1])], v: [numOf(bounds.v[0]), numOf(bounds.v[1])] });

// the integrand on an (n + 1) × (n + 1) grid of the parameters, in reading order (v outer, u inner)
export function samplesOf(E, params, bounds, n = 40) {
  const R = range(bounds), g = S.compileFloat(E, params), values = new Array((n + 1) * (n + 1));
  let top = 0;
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      const val = g([R.u[0] + ((R.u[1] - R.u[0]) * i) / n, R.v[0] + ((R.v[1] - R.v[0]) * j) / n]);
      values[j * (n + 1) + i] = Number.isFinite(val) ? val : null;
      if (Number.isFinite(val)) top = Math.max(top, Math.abs(val));
    }
  }
  return { n, top, values };
}

// the points of one boundary edge, for drawing it
function edgePoints(exprs, steps = 72) {
  const fs = exprs.map((x) => S.compileFloat({ expr: x, conditions: [], variables: ['t'], formulaOnly: true }, ['t']));
  const out = [];
  for (let k = 0; k <= steps; k++) { const q = fs.map((f) => f([k / steps])); if (q.every(Number.isFinite)) out.push(q); }
  return out;
}

function one(it) {
  const n = it.n || 40;
  if (it.kind === 'flux' || it.kind === 'scalar') {
    const srf = surface(it.srcs);
    const r = it.kind === 'flux'
      ? surfaceFlux(srf, field(it.F, ['x', 'y', 'z']), it.bounds, { reversed: !!it.reversed })
      : scalarSurface(srf, S.fromText(it.f, ['x', 'y', 'z']), it.bounds);
    return { result: plain(r), area: plain(surfaceArea(srf, it.bounds)), samples: samplesOf(r.integrand, srf.params, it.bounds, n), integrand: S.pretty(r.integrand.expr) };
  }
  if (it.kind === 'norm') {        // ∬ ‖F‖ dS, the slow one the page shows beside a flux
    const srf = surface(it.srcs);
    const f = S.fromText(`sqrt((${it.F[0]})^2 + (${it.F[1]})^2 + (${it.F[2]})^2)`, ['x', 'y', 'z']);
    return { result: plain(scalarSurface(srf, f, it.bounds)) };
  }
  if (it.kind === 'stokes') {
    const srf = surface(it.srcs), fld = field(it.F, ['x', 'y', 'z']);
    const r = stokes(srf, fld, it.bounds, { reversed: !!it.reversed });
    if (r.error) return { error: r.error };
    return {
      curl: r.curl.comps.map((c) => S.pretty(c.expr)),
      surfaceSide: plain(r.surfaceSide), boundarySide: plain(r.boundarySide), closed: r.closed,
      comparison: { kind: r.comparison.kind, text: r.comparison.text },
      edges: r.edges.map((e) => ({ name: e.name, where: e.where, still: !!e.still, seam: !!e.seam, note: e.note || '', result: plain(e.result), points: e.still ? [] : edgePoints(e.exprs) })),
      samples: samplesOf(r.surfaceSide.integrand, srf.params, it.bounds, n),
    };
  }
  if (it.kind === 'divergence') {
    const solid = SOLIDS[it.solid], fld = field(it.F, ['x', 'y', 'z']);
    const r = divergenceTheorem(solid, it.values, fld, surface);
    return {
      div: S.pretty(fld.div.expr),
      volumeSide: plain(r.volumeSide), boundarySide: plain(r.boundarySide),
      comparison: { kind: r.comparison.kind, text: r.comparison.text },
      pieces: r.pieces.map((p) => ({
        name: p.name, srcs: p.srcs, u: p.u, v: p.v, reversed: !!p.reversed, result: plain(p.result),
        samples: p.result && p.result.integrand && p.srf ? samplesOf(p.result.integrand, p.srf.params, { u: p.u, v: p.v }, Math.min(24, n)) : null,
      })),
    };
  }
  throw new S.SymError(`unknown job ${it.kind}`);
}

export function* runVectorJob(job) {
  const items = (job && job.items) || [], out = [];
  for (let i = 0; i < items.length; i++) {
    yield { item: i, of: items.length, key: items[i].key, phase: items[i].kind === 'divergence' ? 'integrating over the solid and its boundary' : 'integrating' };
    try { out.push({ key: items[i].key, result: one(items[i]) }); } catch (e) { out.push({ key: items[i].key, result: { error: String((e && e.message) || e) } }); }
  }
  return { items: out };
}

export { SURFACES, SOLIDS };
