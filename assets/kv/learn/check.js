// Checking answers, and generating the numbers in practice questions. No page access; unit-tested.
import { compile, readNumber } from './expr.js';

// Close enough? Relative tolerance by default (0.5 %, so a rounded "6.40" accepts √41 = 6.403…), with an
// absolute floor for answers near 0. A lesson can tighten or loosen either.
export function close(value, expected, tol = {}) {
  const rel = tol.rel != null ? tol.rel : 0.005, abs = tol.abs != null ? tol.abs : 1e-9;
  return Math.abs(value - expected) <= Math.max(abs, rel * Math.abs(expected));
}

// { status: 'invalid' | 'correct' | 'misconception' | 'incorrect', value?, message? }
export function checkNumber(text, q, scope = {}) {
  const r = readNumber(text);
  if (!r.ok) return { status: 'invalid', message: r.error };
  const expected = compile(q.answer).evaluate(scope);
  if (close(r.value, expected, q.tol)) return { status: 'correct', value: r.value, expected };
  for (const m of q.misconceptions || []) {
    const wrong = compile(m.answer).evaluate(scope);
    if (Number.isFinite(wrong) && close(r.value, wrong, q.tol) && !close(wrong, expected, q.tol)) return { status: 'misconception', value: r.value, expected, message: m.feedback };
  }
  return { status: 'incorrect', value: r.value, expected };
}
export function checkChoice(index, q) {
  const ok = index === q.correct;
  const fb = (q.feedback && q.feedback[index]) || '';
  return { status: ok ? 'correct' : 'incorrect', message: fb };
}

/* ---------------------------------------------------------------- reproducible random numbers */
// mulberry32: small, fast and deterministic, so a problem can be regenerated from its seed (tests rely on this).
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// Parameter specs: { int: [lo, hi] }, { pick: [values] }, { step: [lo, hi, step] }, { expr: "a + b" } (from earlier ones).
// "reject" is an expression over the parameters; while it is non-zero the numbers are drawn again (at most 200 times).
export function drawParams(spec = {}, seed = 1, reject) {
  const r = rng(seed), rej = reject ? compile(reject) : null;
  for (let attempt = 0; attempt < 200; attempt++) {
    const p = {};
    for (const [k, s] of Object.entries(spec)) {
      if (s.int) p[k] = s.int[0] + Math.floor(r() * (s.int[1] - s.int[0] + 1));
      else if (s.pick) p[k] = s.pick[Math.floor(r() * s.pick.length)];
      else if (s.step) { const [lo, hi, st] = s.step, n = Math.round((hi - lo) / st); p[k] = round(lo + st * Math.floor(r() * (n + 1)), 10); }
      else if (s.expr) p[k] = compile(s.expr).evaluate(p);
    }
    if (!rej || !rej.evaluate(p)) return p;
  }
  throw new Error('could not draw parameters that pass "reject"');
}

/* ---------------------------------------------------------------- text with numbers in it */
// "{a}" → the value of a; "{R:2}" → R to 2 decimal places; "{=sqrt(a^2+b^2):3}" → a computed value.
export function fill(template, scope = {}) {
  return String(template).replace(/\{(=?)([^{}:]+)(?::(\d))?\}/g, (m, isExpr, body, digits) => {
    let v;
    try { v = isExpr ? compile(body).evaluate(scope) : scope[body.trim()]; } catch (e) { return m; }
    if (typeof v === 'string') return v;
    if (typeof v !== 'number' || !Number.isFinite(v)) return m;
    return fmt(v, digits == null ? null : +digits);
  });
}
export function fmt(v, digits) {
  if (digits == null) {
    if (Number.isInteger(v)) return String(v);
    digits = Math.abs(v) >= 100 ? 1 : Math.abs(v) >= 1 ? 3 : 4;
    return String(round(v, digits));
  }
  return v.toFixed(digits);
}
export function round(x, d) { const k = Math.pow(10, d); return Math.round(x * k) / k; }
