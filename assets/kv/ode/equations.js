// Calculo 4A.1. Real expressions use the shared parser and keep the source domain.
import * as S from '../calc/sym.js';
import { isZero } from '../calc/ratfun.js';
import { field, fieldFrom } from '../calc/vector.js';
import { potential, verify, curlFree } from '../calc/potential.js';
import { quad } from '../calc/quad.js';
import { domainDecider } from '../calc/enclose.js';

export const BOX = { x: [-5, 5], y: [-4, 4] };
export const fmt = x => Number(x.toPrecision(6)).toString();
export const rules = f => f.conditions.map(S.describeCondition);
const scalar = n => S.fromText(String(n), []).expr;
function hundredths(z, lo, hi) {
  if (!Number.isFinite(z) || z < lo || z > hi || Math.round(z * 100) / 100 !== z)
    throw Error(`Enter a number from ${lo} to ${hi} with up to two decimal places.`);
  return z;
}
export function point(p) {
  return [hundredths(p[0], -5, 5), hundredths(p[1], -4, 4)];
}
function parse(src, vars = ['x', 'y']) {
  if (typeof src !== 'string' || !src.trim() || src.length > 110) throw Error('Enter a formula of 1 to 110 characters.');
  if (src.split('^').length > 6 || /\d{10}/.test(src)) throw Error('Use at most five powers and shorter numbers.');
  const f = S.fromText(src, vars);
  if (S.size(f.expr) > 65) throw Error('Try a shorter formula with fewer operations.');
  return f;
}
const smoothSyntax = t => {
  if (t.k === 'call') return ['sin','cos','exp','ln','tan','log'].includes(t.f) && t.args.every(smoothSyntax);
  if (t.k === 'bin') return (t.op !== '^' || (t.b.k === 'num' && Number.isInteger(t.b.v))) && smoothSyntax(t.a) && smoothSyntax(t.b);
  return t.k !== 'neg' || smoothSyntax(t.a);
};
const near = p => p.map(z => [z - 1e-6, z + 1e-6]);
const compact = s => s.replace(/\s+/g, '');

// An invariant coordinate has identically zero tangent along the entire
// line wherever the original field exists. Keep its domain and regularity
// checks intact, including any holes or stationary points on that line.
function preserveLine(fld, axis, values) {
  const variable=fld.variables[axis], free=fld.variables[1-axis];
  const levels=new Set(values.filter(v=>{
    try {
      const expr=S.subst(fld.comps[axis].expr,{[variable]:scalar(v)});
      return isZero(expr,[free]).kind==='zero';
    } catch { return false; }
  }));
  if(!levels.size)return fld;
  return {...fld,F(p){
    const f=fld.F(p);
    if(f && levels.has(p[axis]))f[axis]=0;
    return f;
  }};
}
export function slopes(src, seeds) {
  const f = parse(src);
  const fld = preserveLine(fieldFrom([S.fromText('1'), f]),1,seeds.map(p=>p[1]));
  const wait = compact(src) === '2*sqrt(abs(y))';
  const smooth = smoothSyntax(f.tree);
  // A finite search for constant solutions. No root is inferred from sampled values.
  const levels = new Set([...Array.from({ length: 17 }, (_, i) => i / 2 - 4), ...seeds.map(p => p[1])]);
  const every = !f.conditions.length && isZero(f.expr, ['x','y']).kind === 'zero';
  const eq = every ? [] : [...levels].filter(y => {
    if (fld.definedOn([BOX.x, [y,y]]) !== 'inside') return false;
    try { return isZero(S.subst(f.expr, { y: scalar(y) }), ['x']).kind === 'zero'; }
    catch { return false; }
  });
  const info = seeds.map(p => {
    const slope = fld.F(p)?.[1] ?? null;
    const theorem = slope === null ? 'outside' : wait && p[1] === 0 ? 'many' :
      wait || (smooth && fld.definedOn(near(p)) === 'inside') ? 'local' : 'open';
    return { slope, theorem };
  });
  return { fld, wait, data: { equation: `y′ = ${S.pretty(f.expr)}`, domain: rules(fld), info, eq, every, wait } };
}

// With each distinct exp(u) as an indeterminate, a zero numerator proves an
// identity wherever the original expressions exist. A nonzero one proves nothing.
function identity(expr) {
  const atoms = new Map();
  function lift(e) {
    if (e.t === 'fn' && e.f === 'exp') {
      const k = S.key(e);
      if (!atoms.has(k)) atoms.set(k, 'u' + atoms.size);
      return S.variable(atoms.get(k));
    }
    if (e.a) return { ...e, a: e.a.map(lift) };
    if (e.t === 'pow') return { ...e, b: lift(e.b), e: lift(e.e) };
    return e;
  }
  const lifted = lift(expr);
  if (atoms.size > 3) return false;
  return isZero(lifted, ['x', ...atoms.values()]).kind === 'zero';
}
export function checkSolution(rhs, [x0,y0], src) {
  const f = parse(src, ['x']), d = S.derivative(f, 'x');
  const evalY = S.compileFloat(f), evalD = S.compileFloat(d), evalR = S.compileFloat(rhs);
  const y = evalY([x0]), conditions = rules(d);
  if (!Number.isFinite(y)) return { status: 'undefined', conditions };
  const initial = S.sub(S.subst(f.expr, { x: scalar(x0) }), scalar(y0));
  const residual = S.sub(d.expr, S.subst(rhs.expr, { y: f.expr }));
  const ic = identity(initial), ode = identity(residual);
  // Exact substitution must hold on an open interval through the seed.
  // Keep nonsmooth cancellations and uncertain points out of the proved set.
  const interior = domainDecider(d.conditions, ['x'])(near([x0])) === 'inside';
  const proved = ic && ode && interior && smoothSyntax(f.tree);
  let witness = null;
  for (const h of [0, 0.01, -0.01, 0.13, -0.23, 0.51, -0.79]) {
    const x = x0 + h, u = evalY([x]), v = evalD([x]), r = evalR([x,u]);
    if (![u,v,r].every(Number.isFinite)) continue;
    if (!ode && Math.abs(v-r) > 1e-8 * Math.max(1,Math.abs(v),Math.abs(r))) {
      witness = { x, v, r };
      break;
    }
  }
  const mismatch = !ic && (initial.t === 'n' || Math.abs(y-y0) > 1e-8 * Math.max(1,Math.abs(y)));
  return { status: proved ? 'verified' : mismatch ? 'initial' : witness ? 'residual' : 'unresolved',
    ic, ode, y, conditions, witness, residual: ode ? '0' : S.pretty(residual), derivative: S.pretty(d.expr) };
}

// Eight bounded families. Store literal inputs in the formulas, keeping decimal
// arithmetic rational until drawing. Division is confined to nonconstant branches.
export function solve(job) {
  const { model, k, cap, q, a: [x,y] } = job;
  const dx = x === 0 ? 'x' : `(x-(${x}))`;
  let rhs, formula, eq = [], every = false, pole = null, mu = null;
  const shifted = (base,rate) => `(${base})+(${y}-(${base}))*exp((${rate})*${dx})`;
  if (model === 'growth' || model === 'decay' || model === 'logistic') {
    hundredths(k, 0.01, 3);
    const r = model === 'decay' ? -k : k;
    rhs = `${r}*y`;
    eq = [0];
    formula = y === 0 ? '0' : `${y}*exp(${r}*${dx})`;
    if (model === 'logistic') {
      hundredths(cap, 0.1, 10);
      rhs += `*(1-y/${cap})`;
      eq.push(cap);
      formula = eq.includes(y) ? String(y) : `${cap}/(1+((${cap}-(${y}))/(${y}))*exp(-${k}*${dx}))`;
      if (y < 0 || y > cap) pole = x + Math.log((y-cap)/y) / k;
    }
  } else if (model === 'linear' || model === 'variable') {
    hundredths(k, -3, 3);
    hundredths(q, -5, 5);
    rhs = `${q}-(${k})*y`;
    mu = k === 0 ? '1' : `exp(${k}*x)`;
    every = k === 0 && q === 0;
    if (k !== 0) eq = [q/k];
    formula = k === 0 ? `${y}+(${q})*${dx}` : shifted(`${q}/(${k})`, -k);
    if (model === 'variable') {
      const integral = `((x^2-(${x})^2)/2)`;
      rhs = `x*(${rhs})`;
      mu = k === 0 ? '1' : `exp(${k}*x²/2)`;
      formula = k === 0 ? `${y}+(${q})*${integral}` :
        `${q}/(${k})+(${y}-(${q})/(${k}))*exp(${-k}*${integral})`;
    }
  } else if (model === 'ramp') {
    hundredths(k, -3, 3);
    rhs = `x-(${k})*y`;
    mu = k === 0 ? '1' : `exp(${k}*x)`;
    const part = v => `((${v})/(${k})-1/(${k})^2)`;
    formula = k === 0 ? `${y}+(x^2-(${x})^2)/2` : `${part('x')}+(${y}-${part(x)})*exp(${-k}*${dx})`;
  } else if (model === 'separate') {
    rhs = 'x*y'; eq = [0];
    formula = y === 0 ? '0' : `${y}*exp((x^2-(${x})^2)/2)`;
  } else if (model === 'pole') {
    rhs = 'y^2'; eq = [0];
    formula = y === 0 ? '0' : `${y}/(1-(${y})*${dx})`;
    if (y !== 0) pole = x + 1/y;
  } else throw Error('Choose a first-order equation.');
  const fld = field(['1',rhs]), f = S.fromText(formula, ['x']);
  const probe = hundredths(job.probe, -5, 5);
  const beyond = pole !== null && (probe-pole)*(x-pole) <= 1e-12;
  const evaluate=S.compileFloat(f);
  const solutionAt=t=>t===x ? y : evaluate([t]);
  const val = beyond ? null : solutionAt(probe);
  const data = { model, rhs, equation: `y′ = ${S.pretty(fld.comps[1].expr)}`,
    formula, pretty: S.pretty(f.expr), eq, every, pole, mu, beyond, value: Number.isFinite(val) ? val : null };
  for (const key of ['solution','candidate']) {
    if (key === 'candidate' && !job.candidate?.trim()) continue;
    try { data[key] = checkSolution(fld.comps[1],job.a,key === 'solution' ? formula : job.candidate); }
    catch (e) { data[key] = { status: 'unresolved', reason: e.message }; }
  }
  if (model === 'growth' && k === .5 && x === 0) {
    data.pair = ['exp(x/2)','2*exp(x/2)'].map(src=>({ src, ...checkSolution(fld.comps[1],job.a,src) }));
  }
  return { fld, data, solutionAt };
}

export function differential(m, n, a) {
  const M = parse(m), N = parse(n), fld = fieldFrom([M,N]);
  let tangent = fieldFrom([N, { ...M, expr: S.neg(M.expr) }]);
  tangent=preserveLine(preserveLine(tangent,1,[a[1]]),0,[a[0]]);
  const key = compact(m) + ',' + compact(n);
  const vortex = key === '-y/(x^2+y^2),x/(x^2+y^2)';
  const radial = key === 'x/(x^2+y^2),y/(x^2+y^2)';
  const smooth = smoothSyntax(M.tree) && smoothSyntax(N.tree);
  const closed = curlFree(fld);
  const term = e => e.t === 'add' ? '('+S.pretty(e)+')' : S.pretty(e);
  const data = { equation: `${term(M.expr)} dx + ${term(N.expr)} dy = 0`.replace(' + −',' − '), domain: rules(fld), hole: radial || vortex,
    my: S.pretty(fld.jac[0][1].expr), nx: S.pretty(fld.jac[1][0].expr),
    curl: closed.kind, type: 'unresolved', point: fld.F(a) };
  const direction=tangent.F(a);
  if(direction)data.point=[-direction[1],direction[0]];
  if (vortex || radial) {
    const result = quad(t => {
      const c = Math.cos(t), s = Math.sin(t), [u,v] = fld.F([c,s]);
      return -u*s+v*c;
    }, 0, 2*Math.PI);
    data.loop = result.value;
  }
  if (vortex) {
    data.type = 'vortex';
  } else if (smooth && closed.kind === 'nonzero') {
    data.type = isZero(fld.curl.expr, ['x','y']).kind === 'nonzero' && !fld.conditions.length ? 'nonexact' : 'mismatch';
    data.reason = closed.how;
  } else if (smooth && closed.kind === 'zero' && closed.proved) {
    data.type = fld.conditions.length ? 'local' : 'global';
    try {
      const p = radial ? S.fromText('ln(x^2+y^2)/2') : potential(fld);
      const phi = radial ? p : p.phi && { expr: p.phi, variables: ['x','y'], conditions: S.domain(p.phi) };
      if (phi && verify(fld, phi).kind === 'verified' && (radial || !phi.conditions.length)) {
        data.phi = S.pretty(phi.expr);
        data.phiText = S.text(phi.expr);
        data.type = 'global';
        const level = data.point && S.compileFloat(phi)(a);
        if (Number.isFinite(level)) data.level = level;
      } else data.reason = p.reason || 'A potential covering this domain could not be verified.';
    } catch (e) { data.reason = e.message; }
  }
  return { fld: tangent, data };
}
