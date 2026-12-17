// Integrals for the 3C explorers, run in the background (integral-worker.js) or on the page in slices: a job is a
// list of integrals over regions, each given as text (the region's bounds and the integrand), so it can be posted to a
// worker. The results are plain objects (regions.js), the same either way.
import * as S from '../calc/sym.js';
import { parseRegion, integrateSteps, checkRegion, sameRegion, SYSTEMS } from '../calc/regions.js';
import { symmetryFindings, areaOnce, fubiniSlices, jacobianFacts } from './intcalc.js';

// job: { items: [{ key, spec, f, opts } | { key, spec, check: true } | { key, spec, f, symmetry: true } | { key, area: { x, y, d } } | { key, jacobian: { x, y, d } } | { key, same: { a: [spec], b: [spec] } } | { key, fubini: f }] } → { items: [{ key, result }] }; yields
// { item, of, phase, evaluations }. An item with check: true returns the region's check ({ kind: 'check', ok,
// problems, notes, overlap }): the pages show its notes. The check is the slow part of setting up an integral (interval
// decisions over the region), so it is made here, off the page, once per region in a job, and shared by the job's
// integrals over that region.
export function* runIntegralJob(job) {
  const out = [], items = (job && job.items) || [], checks = new Map();
  const checkOf = (spec, region) => { const k = JSON.stringify(spec); if (!checks.has(k)) checks.set(k, checkRegion(region)); return checks.get(k); };
  for (let i = 0; i < items.length; i++) {
    const { key, spec, f, opts = {} } = items[i];
    if (items[i].fubini) {   // C2: Fubini's counterexample, each order one slice at a time (an illustration)
      yield { item: i, of: items.length, key, phase: 'integrating' };
      try { out.push({ key, result: { kind: 'fubini', ...fubiniSlices(items[i].fubini) } }); } catch (e) { out.push({ key, result: { kind: 'unresolved', reason: e.message } }); }
      continue;
    }
    if (items[i].same) {   // C2: are two lists of pieces the same region? (regions.js: test points)
      yield { item: i, of: items.length, key, phase: 'checking' };
      const read = (list) => list.map((sp) => parseRegion(sp)), A = read(items[i].same.a), B = read(items[i].same.b);
      const bad = [...A, ...B].find((q) => q.error);
      out.push({ key, result: bad ? { kind: 'unresolved', reason: bad.error } : { kind: 'same', ...sameRegion(A.map((q) => q.region), B.map((q) => q.region)) } });
      continue;
    }
    if (items[i].jacobian) {   // C6 (3C.1): the sign of det J on D and the overlap search (intcalc.js), off the page
      yield { item: i, of: items.length, key, phase: 'deciding' };
      try { out.push({ key, result: { kind: 'jacobian', ...jacobianFacts(items[i].jacobian) } }); } catch (e) { out.push({ key, result: { kind: 'unresolved', reason: e.message } }); }
      continue;
    }
    if (items[i].area) {   // C6: the area of T(D) counted once, measured from a picture (intcalc.js)
      yield { item: i, of: items.length, key, phase: 'measuring' };
      try {
        const { x, y, d } = items[i].area, UV = ['u', 'v'], num = (t) => ({ value: S.toFloat(S.fromText(String(t), []).expr, {}) });
        const D = { u: [num(d[0]), num(d[1])], v: [num(d[2]), num(d[3])] };
        out.push({ key, result: { kind: 'area', value: areaOnce({ tx: S.compileFloat(S.fromText(String(x), UV)), ty: S.compileFloat(S.fromText(String(y), UV)), D }) } });
      } catch (e) { out.push({ key, result: { kind: 'unresolved', reason: e.message } }); }
      continue;
    }
    const p = parseRegion(spec);
    if (p.error) { out.push({ key, result: items[i].check ? { kind: 'check', ok: false, problems: [p.error], notes: [], overlap: false } : { kind: 'unresolved', refused: true, reason: p.error, field: p.field } }); continue; }
    if (items[i].check) { yield { item: i, of: items.length, key, phase: 'checking' }; out.push({ key, result: { kind: 'check', ...checkOf(spec, p.region) } }); continue; }
    if (items[i].symmetry) {   // C7: the reflections that leave both the density (f) and the body unchanged
      yield { item: i, of: items.length, key, phase: 'checking' };
      try { out.push({ key, result: { kind: 'symmetry', findings: symmetryFindings(p.region, S.fromText(String(f), SYSTEMS[spec.system].integrand)) } }); } catch (e) { out.push({ key, result: { kind: 'symmetry', findings: [] } }); }
      continue;
    }
    let F;
    try { F = S.fromText(String(f), SYSTEMS[spec.system].integrand); } catch (e) { out.push({ key, result: { kind: 'unresolved', refused: true, reason: `The integrand could not be read: ${e.message}` } }); continue; }
    yield { item: i, of: items.length, key, phase: 'checking' };
    const it = integrateSteps(p.region, F, { ...opts, checked: checkOf(spec, p.region) });
    for (;;) {
      const s = it.next();
      if (s.done) { out.push({ key, result: s.value }); break; }
      yield { item: i, of: items.length, key, ...s.value };
    }
  }
  return { items: out };
}
