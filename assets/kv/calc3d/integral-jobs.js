// Integrals for the 3C explorers, run in the background (integral-worker.js) or on the page in slices: a job is a
// list of integrals over regions, each given as text (the region's bounds and the integrand), so it can be posted to a
// worker. The results are plain objects (regions.js), the same either way.
import * as S from '../calc/sym.js';
import { parseRegion, integrateSteps, SYSTEMS } from '../calc/regions.js';

// job: { items: [{ key, spec, f, opts }] } → { items: [{ key, result }] }; yields { item, of, phase, evaluations }
export function* runIntegralJob(job) {
  const out = [], items = (job && job.items) || [];
  for (let i = 0; i < items.length; i++) {
    const { key, spec, f, opts = {} } = items[i];
    const p = parseRegion(spec);
    if (p.error) { out.push({ key, result: { kind: 'unresolved', refused: true, reason: p.error, field: p.field } }); continue; }
    let F;
    try { F = S.fromText(String(f), SYSTEMS[spec.system].integrand); } catch (e) { out.push({ key, result: { kind: 'unresolved', refused: true, reason: `The integrand could not be read: ${e.message}` } }); continue; }
    const it = integrateSteps(p.region, F, opts);
    for (;;) {
      const s = it.next();
      if (s.done) { out.push({ key, result: s.value }); break; }
      yield { item: i, of: items.length, key, ...s.value };
    }
  }
  return { items: out };
}
