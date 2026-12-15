// Times the parts of C4's job for the tetrahedron example: the region check alone, then one integral, per version
const root = process.argv[2];
const { runIntegralJob } = await import(`${root}/assets/kv/calc3d/integral-jobs.js`);
const spec = { system: 'cartesian3', order: ['z', 'y', 'x'], bounds: { z: ['0', '1 - x - y'], y: ['0', '1 - x'], x: ['0', '1'] } };
const run = (items) => { const t = performance.now(), it = runIntegralJob({ items }); let s; do { s = it.next(); } while (!s.done); return Math.round(performance.now() - t); };
run([{ key: 'w', spec, check: true }]);   // warm-up (module compilation)
const chk = run([{ key: 'c', spec, check: true }]);
const one = run([{ key: 'I', spec, f: 'exp(x + y + z)', opts: { tol: 1e-8 } }]);
const onePoly = run([{ key: 'V', spec, f: 'x*y', opts: { tol: 1e-8 } }]);
console.log(`${root.split('/').pop()}: region check ${chk} ms; one integral of exp(x+y+z) (with its own check) ${one} ms; one exact integral ${onePoly} ms`);
