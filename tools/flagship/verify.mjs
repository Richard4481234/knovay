// Numerical verification of the five flagship simulations (plus the black hole page's exact readouts), using the code the pages actually run.
// Each check lifts the simulation's own functions out of its HTML file and tests them against an independent
// derivation or a known exact result. Run from the knovay checkout with the labs next to it:
//   node tools/flagship/verify.mjs            prints a report; exit code 1 if any check fails
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const SIB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const read = (p) => fs.readFileSync(path.join(SIB, p), 'utf8');
const between = (s, a, b) => { const i = s.indexOf(a); const j = s.indexOf(b, i + a.length); if (i < 0 || j < 0) throw new Error('marker not found: ' + a); return s.slice(i, j); };
const results = [];
const check = (sim, name, ok, detail) => { results.push({ sim, name, ok, detail }); };
const fmt = (x, d = 3) => (Math.abs(x) < 1e-3 && x !== 0 ? x.toExponential(2) : x.toFixed(d));

// ───────────────────────── 1. Double pendulum (Physica) ─────────────────────────
{
  const src = read('physica/double_pendulum_simulator.html');
  const code = 'const G=9.8;\nconst st={L1:1,L2:1,m1:1,m2:1,a0:120,damp:0};\n' + between(src, 'function deriv(s){', 'function step(dt){') + '\n;({deriv, rk4, energy, st})';
  const P = vm.runInNewContext(code, { Math });
  // (a) accelerations agree with an independent solution of the Euler–Lagrange equations (2×2 mass matrix)
  let maxErr = 0, rnd = 1;
  const rand = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; };
  for (let i = 0; i < 2000; i++) {
    Object.assign(P.st, { m1: 0.2 + 3 * rand(), m2: 0.2 + 3 * rand(), L1: 0.3 + 1.5 * rand(), L2: 0.3 + 1.5 * rand() });
    const s = [(rand() - 0.5) * 6.2, (rand() - 0.5) * 6.2, (rand() - 0.5) * 8, (rand() - 0.5) * 8];
    const [t1, t2, w1, w2] = s, { m1, m2, L1, L2 } = P.st, g = 9.8, d = t1 - t2;
    const M = [[(m1 + m2) * L1, m2 * L2 * Math.cos(d)], [L1 * Math.cos(d), L2]];
    const b = [-m2 * L2 * w2 * w2 * Math.sin(d) - (m1 + m2) * g * Math.sin(t1), L1 * w1 * w1 * Math.sin(d) - g * Math.sin(t2)];
    const det = M[0][0] * M[1][1] - M[0][1] * M[1][0];
    const a1 = (b[0] * M[1][1] - M[0][1] * b[1]) / det, a2 = (M[0][0] * b[1] - M[1][0] * b[0]) / det;
    const [, , A1, A2] = P.deriv(s);
    maxErr = Math.max(maxErr, Math.abs(A1 - a1) / (1 + Math.abs(a1)), Math.abs(A2 - a2) / (1 + Math.abs(a2)));
  }
  check('Double pendulum', 'equations of motion match an independent Lagrangian derivation (2,000 random states and parameters)', maxErr < 1e-9, `max relative difference ${fmt(maxErr)}`);
  // (b) energy conservation with the page's own step (frame 1/60 s, 8 RK4 substeps), 60 s from 120°
  Object.assign(P.st, { m1: 1, m2: 1, L1: 1, L2: 1, damp: 0 });
  let s = [120 * Math.PI / 180, 120 * Math.PI / 180, 0, 0];
  const E0 = P.energy(s); let worst = 0;
  for (let f = 0; f < 60 * 60; f++) { for (let k = 0; k < 8; k++) s = P.rk4(s, 1 / 480); worst = Math.max(worst, Math.abs(P.energy(s) - E0)); }
  const scale = (P.st.m1 + P.st.m2) * 9.8 * P.st.L1 + P.st.m2 * 9.8 * P.st.L2;   // energy range of the system
  check('Double pendulum', 'energy drift over 60 s of chaotic motion (page time step)', worst / scale < 1e-4, `max |ΔE| = ${fmt(worst / scale, 6)} of mgL scale`);
  // (c) small oscillations: normal-mode frequencies ω² = (g/L)(2 ∓ √2) for equal masses and lengths
  const modeFreq = (ratio) => {
    let x = [0.01, 0.01 * ratio, 0, 0], t = 0, h = 1 / 4800, prev = x[0], crossings = [];
    while (crossings.length < 9 && t < 60) { x = P.rk4(x, h); t += h; if (prev < 0 && x[0] >= 0) crossings.push(t); prev = x[0]; }
    return 2 * Math.PI * (crossings.length - 1) / (crossings[crossings.length - 1] - crossings[0]);
  };
  const wSlow = modeFreq(Math.SQRT2), wFast = modeFreq(-Math.SQRT2);
  const tSlow = Math.sqrt(9.8 * (2 - Math.SQRT2)), tFast = Math.sqrt(9.8 * (2 + Math.SQRT2));
  check('Double pendulum', 'small-angle normal modes match ω² = (g/L)(2 ∓ √2)', Math.abs(wSlow / tSlow - 1) < 1e-3 && Math.abs(wFast / tFast - 1) < 1e-3,
    `slow ${fmt(wSlow, 4)} vs ${fmt(tSlow, 4)} rad/s; fast ${fmt(wFast, 4)} vs ${fmt(tFast, 4)} rad/s`);
  // (d) sensitivity: the "twin" released 0.5° apart separates (chaos) at 120°, stays close at 10°
  const sep = (deg) => { let a = [deg * Math.PI / 180, deg * Math.PI / 180, 0, 0], b = [(deg + 0.5) * Math.PI / 180, (deg + 0.5) * Math.PI / 180, 0, 0]; for (let f = 0; f < 20 * 60 * 8; f++) { a = P.rk4(a, 1 / 480); b = P.rk4(b, 1 / 480); } return Math.abs(a[1] - b[1]); };
  const s120 = sep(120), s10 = sep(10);
  check('Double pendulum', 'twins 0.5° apart diverge at 120° (chaos) but not at 10°', s120 > 1 && s10 < 0.05, `|Δθ2| after 20 s: ${fmt(s120)} rad at 120°, ${fmt(s10)} rad at 10°`);
}

// ───────────────────────── 2. Orbital mechanics (Physica) ─────────────────────────
{
  const src = read('physica/orbital_simulator.html');
  const code = 'const SOFT=3; let el={}; let sat={x:0,y:0,vx:0,vy:0};\n' + between(src, 'function acc(x,y){', '// ── render ──') + '\n;({acc, vstep, get sat(){return sat}, set sat(v){sat=v}, el})';
  const O = vm.runInNewContext(code, { Math });
  const run = (M, r0, vfac, periods) => {
    const mu = M; O.el.mu = mu;
    const vc = Math.sqrt(mu / r0); O.sat = { x: r0, y: 0, vx: 0, vy: vfac * vc };
    const v2 = (vfac * vc) ** 2, E = v2 / 2 - mu / r0, a = -mu / (2 * E), T = 2 * Math.PI * Math.sqrt(a ** 3 / mu);
    const h = r0 * vfac * vc, e = Math.sqrt(Math.max(0, 1 + 2 * E * h * h / (mu * mu)));
    const refT = T, pdt = (refT / 6) / 60, dt = pdt / 80;   // the page: timeScale = T/6 per second, 60 fps, 80 substeps
    let t = 0, rmin = Infinity, rmax = 0, dEmax = 0, lastY = 0, crossings = [];
    const energy = () => { const s = O.sat; return (s.vx ** 2 + s.vy ** 2) / 2 - mu / Math.hypot(s.x, s.y); };   // Kepler energy (no softening)
    while (t < periods * T) {
      O.vstep(dt); t += dt; const s = O.sat, r = Math.hypot(s.x, s.y);
      rmin = Math.min(rmin, r); rmax = Math.max(rmax, r); dEmax = Math.max(dEmax, Math.abs(energy() - E));
      if (lastY < 0 && s.y >= 0) crossings.push(t); lastY = s.y;
    }
    const Tnum = crossings.length > 1 ? (crossings[crossings.length - 1] - crossings[0]) / (crossings.length - 1) : NaN;
    return { a, e, T, Tnum, rmin, rmax, peri: a * (1 - e), apo: a * (1 + e), dE: dEmax / Math.abs(E) };
  };
  const c = run(1200, 200, 1, 10);
  check('Orbital mechanics', 'circular orbit (v = v_c) keeps its radius for 10 orbits', Math.abs(c.rmax / 200 - 1) < 1e-3 && Math.abs(c.rmin / 200 - 1) < 1e-3, `radius stays within ${fmt(200 - c.rmin, 4)}–${fmt(c.rmax - 200, 4)} units of 200 (softening shifts it slightly)`);
  const el = run(1200, 200, 0.8, 10);
  check('Orbital mechanics', "period of the default ellipse matches Kepler's third law T = 2π√(a³/μ)", Math.abs(el.Tnum / el.T - 1) < 5e-3, `measured ${fmt(el.Tnum, 1)} vs ${fmt(el.T, 1)} (rel. ${fmt(el.Tnum / el.T - 1, 5)})`);
  check('Orbital mechanics', 'periapsis and apoapsis match the elements computed from the initial state', Math.abs(el.rmin / el.peri - 1) < 1e-2 && Math.abs(el.rmax / el.apo - 1) < 1e-2, `r_min ${fmt(el.rmin, 1)} vs ${fmt(el.peri, 1)}; r_max ${fmt(el.rmax, 1)} vs ${fmt(el.apo, 1)}`);
  check('Orbital mechanics', 'energy drift over 10 orbits (velocity Verlet, page time step)', el.dE < 2e-3, `max |ΔE/E| = ${fmt(el.dE, 6)}`);
  // worst case within the slider ranges: lowest speed gives the closest approach, where softening (3 units) matters
  const w = run(5000, 60, 0.2, 3);
  check('Orbital mechanics', 'limitation: at the slowest launch the orbit grazes the softening radius', true, `M=5000, r0=60, v=0.2·v_c: Keplerian periapsis ${fmt(w.peri, 2)} units vs softening 3 units; measured r_min ${fmt(w.rmin, 2)}, energy error ${fmt(w.dE, 4)} → displayed elements are approximate there`);
}

// ───────────────────────── 3. Morley's trisector theorem (GeoProof) ─────────────────────────
{
  const src = read('geoproof/Morley-Visual.html');
  const code = 'function sub(p,q){return {x:p.x-q.x,y:p.y-q.y};}\n' + between(src, 'function len(v){', 'var triPoly=') + '\n;({trisectDir, rayIntersect, len, sub})';
  const T = vm.runInNewContext(code, { Math, document: {} });
  let worst = 0, worstFormula = 0, n = 0, rnd = 7;
  const rand = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; };
  for (let i = 0; i < 20000; i++) {
    const A = { x: rand() * 600, y: rand() * 400 }, B = { x: rand() * 600, y: rand() * 400 }, C = { x: rand() * 600, y: rand() * 400 };
    const area = Math.abs((B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y)) / 2;
    const ab = T.len(T.sub(A, B)), bc = T.len(T.sub(B, C)), ca = T.len(T.sub(C, A));
    if (area < 1e-3 * Math.max(ab, bc, ca) ** 2) continue;   // skip near-degenerate triangles (handled below)
    // the page's construction assumes a consistent orientation; it uses signed angles, so both orientations are tested
    const P = T.rayIntersect(B, T.trisectDir(B, C, A), C, T.trisectDir(C, B, A));
    const Q = T.rayIntersect(C, T.trisectDir(C, A, B), A, T.trisectDir(A, C, B));
    const R = T.rayIntersect(A, T.trisectDir(A, B, C), B, T.trisectDir(B, A, C));
    const s = [T.len(T.sub(P, Q)), T.len(T.sub(Q, R)), T.len(T.sub(R, P))];
    const avg = (s[0] + s[1] + s[2]) / 3;
    worst = Math.max(worst, (Math.max(...s) - Math.min(...s)) / avg);
    const angA = Math.acos(((ab ** 2 + ca ** 2 - bc ** 2) / (2 * ab * ca))), angB = Math.acos(((ab ** 2 + bc ** 2 - ca ** 2) / (2 * ab * bc))), angC = Math.PI - angA - angB;
    const Rc = bc / (2 * Math.sin(angA));
    worstFormula = Math.max(worstFormula, Math.abs(avg / (8 * Rc * Math.sin(angA / 3) * Math.sin(angB / 3) * Math.sin(angC / 3)) - 1));
    n++;
  }
  check("Morley's theorem", `Morley triangle is equilateral (${n.toLocaleString('en-US')} random triangles, all shapes)`, worst < 1e-9, `max (longest − shortest)/mean side = ${fmt(worst)}`);
  check("Morley's theorem", 'side length equals 8R·sin(A/3)·sin(B/3)·sin(C/3)', worstFormula < 1e-9, `max relative difference ${fmt(worstFormula)}`);
  // near-degenerate: an angle of 0.5° — still equilateral up to floating point
  const A = { x: 0, y: 0 }, B = { x: 500, y: 0 }, C = { x: 250, y: 250 * Math.tan(0.5 * Math.PI / 180) };
  const P = T.rayIntersect(B, T.trisectDir(B, C, A), C, T.trisectDir(C, B, A)), Q = T.rayIntersect(C, T.trisectDir(C, A, B), A, T.trisectDir(A, C, B)), R = T.rayIntersect(A, T.trisectDir(A, B, C), B, T.trisectDir(B, A, C));
  const s = [T.len(T.sub(P, Q)), T.len(T.sub(Q, R)), T.len(T.sub(R, P))];
  check("Morley's theorem", 'very flat triangle (two 0.5° angles)', (Math.max(...s) - Math.min(...s)) / s[0] < 1e-6, `sides ${s.map((x) => fmt(x, 4)).join(', ')}`);
}

// ───────────────────────── 4. Epsilon–delta (Calculo) ─────────────────────────
{
  const src = read('calculo/epsilon_delta.html');
  const body = between(src, 'var FNS = [', '// ---- canvas ----');
  const make = new vm.Script('(function(){ var FNS = [' + body.slice('var FNS = ['.length) + '\n return { FNS, set:function(i,cc,e){ fi=i; c=cc; eps=e; }, limitAt, largestDelta, deltaWorks }; })()');
  const E = make.runInNewContext({ Math });
  // exact largest δ for continuous monotone pieces: distance from c to the nearest x where |f(x) − L| = ε
  const exact = {
    'x^2': (c, e) => { const L = c * c; const r = [Math.sqrt(L + e), L - e >= 0 ? Math.sqrt(L - e) : -Math.sqrt(0)]; return Math.min(...[Math.sqrt(L + e) - Math.abs(c), Math.abs(c) - (L - e > 0 ? Math.sqrt(L - e) : 0)].filter((x) => x > 0)); },
    '2x+1': (c, e) => e / 2,
    'sqrt x': (c, e) => { const L = Math.sqrt(c); return Math.min((L + e) ** 2 - c, L - e > 0 ? c - (L - e) ** 2 : c); },
    '1/x': (c, e) => { const L = 1 / c; return Math.min(1 / (L - e) - c > 0 && L - e > 0 ? 1 / (L - e) - c : Infinity, c - 1 / (L + e)); },
  };
  let rows = [], allSafe = true, allClose = true;
  for (const [i, fn] of E.FNS.entries()) {
    if (!exact[fn.name]) continue;
    for (const [c, e] of [[1, 0.6], [1, 0.1], [2, 0.3], [0.5, 0.2], [1.5, 0.05]]) {
      E.set(i, c, e);
      const L = E.limitAt(), d = E.largestDelta(L), x = exact[fn.name](c, e);
      // is the page's δ truly safe? dense check of 200,001 points in the punctured window
      let safe = true;
      for (let k = -100000; k <= 100000; k++) { if (!k) continue; const t = c + d * k / 100000; if (!fn.dom(t)) continue; if (Math.abs(fn.f(t) - L) > e + 1e-9) { safe = false; break; } }
      allSafe = allSafe && safe; allClose = allClose && d <= x + 1e-9 && x - d <= 0.005 + 1e-9;
      rows.push(`${fn.name} c=${c} ε=${e}: page δ=${d.toFixed(3)}, exact δ=${x.toFixed(4)}${safe ? '' : ' (NOT SAFE)'}`);
    }
  }
  check('Epsilon–delta', 'every "largest δ" the page reports really works (dense check of 200,001 points)', allSafe, rows.length + ' cases');
  check('Epsilon–delta', 'reported δ is within one 0.005 step below the exact largest δ', allClose, rows.slice(0, 4).join('; ') + '; …');
  // sin x: exact δ by bisection on the true function
  const si = E.FNS.findIndex((f) => f.name === 'sin x'); E.set(si, 1, 0.1);
  const L = E.limitAt(), d = E.largestDelta(L);
  let lo = 0, hi = 2; for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; let ok = true; for (let j = 1; j <= 2000; j++) { const t = m * j / 2000; if (Math.abs(Math.sin(1 + t) - L) > 0.1 || Math.abs(Math.sin(1 - t) - L) > 0.1) { ok = false; break; } } if (ok) lo = m; else hi = m; }
  check('Epsilon–delta', 'sin x at c = 1, ε = 0.1', d <= lo + 1e-6 && lo - d <= 0.005 + 1e-6, `page δ ${d.toFixed(3)}, exact ${lo.toFixed(4)}`);
  const ji = E.FNS.findIndex((f) => f.name === 'jump'); E.set(ji, 0, 0.5);
  check('Epsilon–delta', 'jump at 0 (no limit): no δ works for ε = 0.5', E.largestDelta(E.limitAt()) === 0, `largest δ = ${E.largestDelta(E.limitAt())}`);
}

// ───────────────────────── 5. Taylor approximation (Calculo) ─────────────────────────
{
  const src = read('calculo/taylor_series.html');
  const factSrc = src.match(/function fact\([^)]*\)\s*\{[^}]*\}/);
  const body = between(src, 'var FNS = [', '\n  ];') + '\n  ];';
  const T = vm.runInNewContext((factSrc ? factSrc[0] : 'function fact(n){var r=1;for(var i=2;i<=n;i++)r*=i;return r;}') + '\n' + body + '\n;({FNS})', { Math });
  // independent coefficients: k-th derivative by complex-step-free high-precision finite differences is unstable,
  // so compare with series obtained by a different route: Cauchy's integral formula on a circle (FFT-free sum).
  const cauchy = (f, a, k, r) => {   // c_k = (1/2π) ∫ f(a + r e^{iθ}) e^{-ikθ} dθ / r^k, f analytic in the disc
    const N = 4096; let re = 0;
    for (let j = 0; j < N; j++) { const th = 2 * Math.PI * j / N; const z = complexF(f, a + r * Math.cos(th), r * Math.sin(th)); re += z[0] * Math.cos(k * th) + z[1] * Math.sin(k * th); }
    return re / N / r ** k;
  };
  const complexF = (name, x, y) => {   // the six functions on complex arguments
    const exp = (x, y) => [Math.exp(x) * Math.cos(y), Math.exp(x) * Math.sin(y)];
    if (name === 'e^x') return exp(x, y);
    if (name === 'sin x') return [Math.sin(x) * Math.cosh(y), Math.cos(x) * Math.sinh(y)];
    if (name === 'cos x') return [Math.cos(x) * Math.cosh(y), -Math.sin(x) * Math.sinh(y)];
    const u = 1 + x, v = y, m = Math.hypot(u, v), arg = Math.atan2(v, u);
    if (name === 'ln(1+x)') return [Math.log(m), arg];
    if (name === 'sqrt(1+x)') return [Math.sqrt(m) * Math.cos(arg / 2), Math.sqrt(m) * Math.sin(arg / 2)];
    if (name === '1/(1-x)') { const p = 1 - x, q = -y, d = p * p + q * q; return [p / d, -q / d]; }
  };
  let worst = 0, cases = 0;
  for (const fn of T.FNS) for (const a of [0, 0.5, -0.4]) {
    const R = fn.rad(a), r = Math.min(isFinite(R) ? 0.5 * R : 1, 1);
    for (let k = 0; k <= 10; k++) {
      const page = fn.coef(k, a), ref = cauchy(fn.name, a, k, r);
      worst = Math.max(worst, Math.abs(page - ref) / Math.max(1e-12, Math.abs(ref) + 1e-6)); cases++;
    }
  }
  check('Taylor approximation', `coefficients c_k match Cauchy's integral formula (${cases} coefficients: 6 functions, 3 centres, k = 0…10)`, worst < 1e-8, `max relative difference ${fmt(worst)}`);
  // behaviour inside and outside the radius of convergence
  const ln = T.FNS.find((f) => f.name === 'ln(1+x)');
  const P = (x, n) => { let s = 0; for (let k = 0; k <= n; k++) s += ln.coef(k, 0) * x ** k; return s; };
  const inside = [4, 8, 16, 32].map((n) => Math.abs(P(0.8, n) - Math.log(1.8)));
  const outside = [4, 8, 16, 32].map((n) => Math.abs(P(1.3, n) - Math.log(2.3)));
  check('Taylor approximation', 'ln(1+x) about 0: error shrinks inside the radius (x = 0.8) and grows outside (x = 1.3)', inside[3] < inside[0] && outside[3] > outside[0],
    `error at n=4,8,16,32: inside ${inside.map((x) => fmt(x)).join(', ')}; outside ${outside.map((x) => fmt(x, 2)).join(', ')}`);
  // Lagrange remainder for e^x on [0, 1]: |R_n| ≤ e·1^{n+1}/(n+1)!
  const ex = T.FNS.find((f) => f.name === 'e^x'); let okR = true;
  for (let n = 1; n <= 12; n++) { let s = 0; for (let k = 0; k <= n; k++) s += ex.coef(k, 0); const err = Math.abs(Math.E - s); let fct = 1; for (let i = 2; i <= n + 1; i++) fct *= i; if (err > Math.E / fct + 1e-15) okR = false; }
  check('Taylor approximation', 'e^x at x = 1 obeys the Lagrange remainder bound e/(n+1)! for n = 1…12', okR, '');
}

// ───────────────────────── 6. Black hole (Physica): the exact readouts ─────────────────────────
// Only the numbers beside the picture are claimed to be exact; the picture itself is labelled on the page as a
// schematic ("What is exact and what is drawn") and is not checked here.
{
  const src = read('physica/black_hole_simulator.html');
  const T = {};
  const el = (id) => (T[id] = T[id] || { textContent: '' });
  const ctx = { Math, Number, Infinity, document: { getElementById: el }, st: { logM: 1, r: 3 } };
  const code = 'const massM=()=>Math.pow(10,st.logM);\n' + between(src, 'function fmtRs(km){', '// "What is exact and what is drawn"') + '\n;({fmtRs, updateStats})';
  const B = vm.runInNewContext(code, ctx);
  const GMsun = 1.32712440018e20, c = 299792458, rsKm = 2 * GMsun / c / c / 1000;   // IAU nominal solar GM
  let worst = 0, okRates = true;
  for (const logM of [0, 1, 2.5, 4, 6]) {
    ctx.st.logM = logM; B.updateStats();
    const M = 10 ** logM, rs = rsKm * M;
    const shown = (id) => { const t = T[id].textContent; const v = parseFloat(t.replace(/,/g, '')); return /AU/.test(t) ? v * 1.495978707e8 : v; };
    for (const [id, k] of [['sRs', 1], ['sPh', 1.5], ['sIs', 3]]) worst = Math.max(worst, Math.abs(shown(id) / (k * rs) - 1));
  }
  for (const r of [1.02, 1.5, 3, 12]) {
    ctx.st.r = r; B.updateStats();
    const rate = Math.sqrt(1 - 1 / r);
    okRates = okRates && Math.abs(parseFloat(T.sTd.textContent) - rate) <= 5e-4 && Math.abs(parseFloat(T.sZ.textContent) - 1 / rate) <= 5e-4;
  }
  check('Black hole', 'r_s, photon sphere (1.5 r_s) and ISCO (3 r_s) match 2GM/c² to the 3 figures shown (1 to 10⁶ solar masses)', worst < 5e-3, `largest relative difference ${fmt(worst, 4)} (r_s = ${rsKm.toFixed(4)} km per solar mass)`);
  check('Black hole', 'clock rate √(1 − r_s/r) and redshift 1 + z = 1/√(1 − r_s/r) for a static clock', okRates, 'r = 1.02, 1.5, 3, 12 r_s, to the 3 decimals shown');
}

// ───────────────────────── report ─────────────────────────
let fails = 0;
for (const r of results) { if (!r.ok) fails++; console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.sim}: ${r.name}${r.detail ? '\n      ' + r.detail : ''}`); }
console.log(`\n${results.length - fails} passed, ${fails} failed`);
// --json FILE: the results with the date of the run, for the technology page (/about/technology/), which quotes them
if (process.argv.includes('--json')) fs.writeFileSync(process.argv[process.argv.indexOf('--json') + 1], JSON.stringify({ ranOn: new Date().toISOString().slice(0, 10), node: process.version, passed: results.length - fails, failed: fails, results }, null, 1) + '\n');
process.exit(fails ? 1 : 0);
