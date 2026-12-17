// Times C4's slowest example (the exponential over the tetrahedron, order zyx) in the integral job, as the worker runs it.
// node c4time.mjs <checkout> [runs]
const root = process.argv[2], runs = +(process.argv[3] || 3);
const { runIntegralJob } = await import(`${root}/assets/kv/calc3d/integral-jobs.js`);
// C4's job for this example: the region check, the integral in the chosen order and in the five others (tolerance 1e-8),
// with each version's default options
const tet = { zyx: { z: ['0', '1 - x - y'], y: ['0', '1 - x'], x: ['0', '1'] }, zxy: { z: ['0', '1 - x - y'], x: ['0', '1 - y'], y: ['0', '1'] }, yzx: { y: ['0', '1 - x - z'], z: ['0', '1 - x'], x: ['0', '1'] }, yxz: { y: ['0', '1 - x - z'], x: ['0', '1 - z'], z: ['0', '1'] }, xzy: { x: ['0', '1 - y - z'], z: ['0', '1 - y'], y: ['0', '1'] }, xyz: { x: ['0', '1 - y - z'], y: ['0', '1 - z'], z: ['0', '1'] } };
const ord = (o) => o.split('');
const spec = { system: 'cartesian3', order: ord('zyx'), bounds: tet.zyx };
const items = [{ key: 'chk', spec, check: true }, { key: 'I', spec, f: 'exp(x + y + z)', opts: { tol: 1e-8 } },
  ...Object.keys(tet).filter((o) => o !== 'zyx').map((o) => ({ key: `o:${o}`, spec: { system: 'cartesian3', order: ord(o), bounds: tet[o] }, f: 'exp(x + y + z)', opts: { tol: 1e-8 } }))];
for (let k = 0; k < runs; k++) {
  const t = performance.now(), it = runIntegralJob({ items }); let s; do { s = it.next(); } while (!s.done);
  const ms = performance.now() - t, I = s.value.items.find((x) => x.key === 'I').result;
  console.log(`${root.split('/').pop()} run ${k}: ${ms.toFixed(0)} ms, I: ${I.kind} ${I.value} ${I.bound ? `bound [${I.bound}]` : ''}${I.certified ? ` certified [${I.certified}]` : ''}, region how: ${I.validity ? JSON.stringify(I.validity.region && I.validity.region.how) : '(3C: not reported)'}`);
}
