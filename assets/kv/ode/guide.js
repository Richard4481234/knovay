// Teaching copy and examples. Never inject typed formulas as HTML.
import { fmt } from './equations.js';
export const examples = {
  e1: [
    { label: 'Logistic growth', src:'y*(1-y/2)', a:[-1,.5], b:[-1,3] },
    { label: 'A moving target', src:'x-y', a:[-2,2], b:[-2,-3] },
    { label: 'Periodic forcing', src:'sin(x)-y', a:[-3,2], b:[-3,-2] },
    { label: 'A singular line', src:'(y+1)/x', a:[-2,1], b:[2,1] },
    { label: 'More than one solution', src:'2*sqrt(abs(y))', a:[-2,0], b:[-1,-1], compare:false }
  ],
  e2: [
    { label:'Logistic growth', model:'logistic', k:1, cap:3, a:[0,.5] },
    { label:'Exponential growth', model:'growth', k:.5, a:[0,1] },
    { label:'Exponential decay', model:'decay', k:.5, a:[0,2] },
    { label:'Linear · constant input', model:'linear', k:1, q:2, a:[0,0] },
    { label:'Linear · ramp input', model:'ramp', k:1, a:[0,1] },
    { label:'Linear · variable coefficient', model:'variable', k:1, q:2, a:[0,.5] },
    { label:'Separable · y′ = xy', model:'separate', a:[0,.5] },
    { label:'Finite escape · y′ = y²', model:'pole', a:[0,1] }
  ],
  e3: [
    { label:'Circular levels', m:'2*x', n:'2*y', a:[2,1] },
    { label:'Coupled polynomial', m:'2*x*y+1', n:'x^2+2*y', a:[1,1] },
    { label:'Trigonometric levels', m:'cos(x)', n:'2*y', a:[0,1] },
    { label:'Unequal partials', m:'y', n:'0', a:[1,1] },
    { label:'A puncture with a potential', m:'x/(x^2+y^2)', n:'y/(x^2+y^2)', a:[2,1] },
    { label:'A puncture with circulation', m:'-y/(x^2+y^2)', n:'x/(x^2+y^2)', a:[2,1] }
  ]
};
export const tasks = {
  e1: { id:'steady', title:'Find a steady state', prompt:'In Logistic growth, place one starting point on the upper equilibrium. Keep the other strictly between the two equilibria. Which curve can move?',
    when: j => j.compare && j.src === examples.e1[0].src && [j.a[1],j.b[1]].includes(2) && [j.a[1],j.b[1]].some(y => y>0 && y<2) },
  e2: { id:'check', title:'Test your own solution', prompt:'Choose Exponential growth. Keep the starting point (0, 1) and rate 0.5. Enter a formula using exp to satisfy both tests.',
    when: j => j.model === 'growth' && j.a[0] === 0 && j.a[1] === 1 && j.k === .5 && j.result.candidate?.status === 'verified' },
  e3: { id:'level', title:'Find a different point on the same circle', prompt:'With Circular levels, move from (2, 1) to another point where F = 5. Try exchanging the coordinates.',
    when: j => j.m === '2*x' && j.n === '2*y' && (j.a[0] !== 2 || j.a[1] !== 1) && Math.abs(j.result.level-5)<1e-9 }
};
const stop = { box:'window edge', length:'length limit', steps:'step limit', rest:'near a stationary point',
  closed:'near the start', domain:'domain or regularity limit', undefinedField:'undefined start', unstable:'step accuracy limit', formula:'explicit branch' };
const coord = p => `(${p.join(', ')})`;
const restriction = d => d.domain.length ? d.domain.join(' and ') + '. Curves stop when a step cannot be certified inside the domain.' : 'No restrictions recorded for the original expression.';
const constant = d => d.every ? 'Every constant is a solution.' : d.eq.length ? d.eq.map(v => 'y ≈ '+fmt(v)).join('  ·  ') : 'None found in this check.';
const theorem = {
  outside:'The right side is undefined or outside the numerical range here. Choose another starting point.',
  local:'The right side is smooth nearby. Continuity ensures local existence and a locally bounded y-derivative gives local uniqueness.',
  open:'Local existence and uniqueness remain open in this check. A visible curve alone settles neither question.',
  many:'Continuity gives existence, yet the solution can stay at zero or leave after a delay. Both have slope zero where they meet.'
};
const method = {
  growth:'Separate dy/y = k dx for y ≠ 0. Integrating gives ln|y| = kx + C. Keep y = 0 separately.',
  decay:'Separate dy/y = −k dx for y ≠ 0. The negative rate makes the magnitude shrink. Keep y = 0 separately.',
  logistic:'First set y′ = 0 to keep y = 0 and y = K. On other branches integrate K dy/[y(K−y)] = k dx to get ln|y/(K−y)| = kx + C.',
  separate:'Keep y = 0. Otherwise dy/y = x dx, so ln|y| = x²/2 + C. The starting value fixes both the sign and the constant.',
  pole:'Keep y = 0. On every other branch, integrate dy/y² = dx to get −1/y = x + C. The denominator can vanish in finite time.'
};
function resultText(r) {
  if (r.reason) return `Unresolved. ${r.reason}`;
  if (r.status === 'undefined') return 'The formula has no finite value at the starting point. Check its original domain.';
  const a = { verified:'Verified on an open interval through the start.', initial:'The starting value fails.',
    residual:'A numerical check found a mismatch.', unresolved:'Unresolved. The checks do not establish an identity on an interval.' }[r.status];
  const w = r.witness;
  return [a, `Derivative  ${r.derivative}`, `Residual y′ − f(x,y) = ${r.residual}${r.ode ? ' exactly' : ''}.`,
    `At the start, y ≈ ${fmt(r.y)}${r.ic ? ' (exact match)' : ''}.`,
    w && `At x ≈ ${fmt(w.x)}, y′ ≈ ${fmt(w.v)} while the equation gives ${fmt(w.r)}.`,
    r.conditions?.length && 'Requires '+r.conditions.join(' and ')+'.'].filter(Boolean).join(' ');
}
const classification = {
  global:'Globally exact', vortex:'Locally exact only', local:'Locally exact · global status open',
  nonexact:'Not exact', mismatch:'Possible mismatch', unresolved:'Exactness unresolved'
};
const why = {
  global:'Matching partials on the full plane give a global potential. Recover it by integrating M in x, then choose the missing function of y to match N.',
  local:'Matching partials give local potentials on open neighborhoods. A hole may obstruct a single global potential. Neither the hole alone nor matching partials decide this.',
  vortex:'On the counterclockwise unit circle the form becomes dt. Its integral is 2π, while a single-valued potential would give zero. An angle works only on local patches.',
  nonexact:'A gradient must have matching mixed partials here. This pair fails that test. The short marks still show tangent directions to the differential equation.',
  mismatch:'This comparison could not certify equality on the original domain. Check the restrictions before interpreting a mismatch.',
  unresolved:'This expression falls outside the smoothness or identity checks. No claim of exactness follows from a sampled curve.'
};
export function explain(j,{ data:d, scene:s }) {
  const blocks = [], add = (title,text) => blocks.push([title,text]);
  let lead, label;
  if (j.mode === 'e1') {
    label = 'Slope at the start';
    lead = d.info.map(({slope},i) => `${i?'B':'A'}  ${slope===null?'undefined': '≈ '+fmt(slope)}`).join('     ·     ');
    d.info.forEach(({theorem:key},i) => add(`${i?'B':'A'} at ${coord(s.seeds[i])}`,theorem[key]));
    if (d.wait) add('A second solution',`From (a, 0), y = 0 and y = max(0, x − a − ${j.delay??1})² both work. At departure the derivative of each is zero. Any nonnegative delay gives a solution.`);
    add('Equilibria',constant(d)+' We test half-unit levels and both selected heights across the displayed interval. Additional roots can exist.');
    add('Domain',restriction(d));
  } else if (j.mode === 'e2') {
    label = `Solution through ${coord(j.a)}`;
    lead = 'y = '+d.pretty;
    if (d.candidate) add('Your proposed solution',resultText(d.candidate));
    add(`Probe at x = ${j.probe}`, d.beyond ? 'This x is at or beyond the pole. It lies outside the interval containing the initial point.' :
      d.value === null ? 'Outside the numerical range.' : `y ≈ ${fmt(d.value)}${!s.probe ? ' (outside the graph)' : ''}.`);
    const standard = j.model==='variable' ? 'y′ + px y = qx' : j.model==='ramp' ? 'y′ + p y = x' : 'y′ + p y = q';
    if (d.mu) add('Integrating factor', `Write ${standard} with p = ${j.k}. Multiply by μ = ${d.mu}. The left side becomes (μy)′. Integrate both sides from ${j.a[0]} to x and divide by μ.`);
    else add('Separation of variables',method[j.model]);
    add('Equilibria',constant(d));
    add('Interval of the solution',d.pole === null ? 'This initial-value solution extends over all real x.' :
      `The denominator vanishes at x ≈ ${fmt(d.pole)}. Stay on its ${j.a[0]<d.pole?'left':'right'} side. The original slope field remains smooth.`);
    add('Check by substitution', resultText(d.solution));
  } else {
    label = classification[d.type];
    lead = d.phi ? `F = ${d.phi}${Number.isFinite(d.level)?' ≈ '+fmt(d.level):''}` :
      d.type === 'vortex' ? `Loop integral ≈ ${fmt(d.loop)}` : `Mᵧ = ${d.my}   ·   Nₓ = ${d.nx}`;
    add('Mixed partials', `Mᵧ = ${d.my} and Nₓ = ${d.nx}. ${d.curl === 'zero' && d.type !== 'unresolved' ? 'They agree on the smooth domain.' : ''}`);
    add(label,d.type==='global' && d.domain.length ? 'The explicit potential is single-valued on the whole stated domain. A puncture alone does not rule out global exactness.' : why[d.type]);
    if (d.phi) add('Potential function', `F(x, y) = ${d.phi}. The two partial derivatives were checked against M and N. Where the gradient is nonzero, following (N, −M) keeps F constant.`);
    if (d.reason) add('Calculation detail',d.reason);
    if (Number.isFinite(d.loop)) add('Unit circle check',`Gauss–Kronrod quadrature gives ${fmt(d.loop)}. ${d.type==='vortex'?'The analytic integral 2π rules out a global potential.':'The radial form vanishes on the circular tangent. A zero integral on one loop alone would be inconclusive. Here the verified potential proves exactness.'}`);
    add('Through '+coord(j.a),!d.point ? 'The equation is undefined or outside the numerical range here. Move the point.' :
      Math.hypot(...d.point) <= 1e-10 ? 'The tangent vanishes or is too small to resolve. No unique regular curve is inferred.' :
      Number.isFinite(d.level) ? `The selected component has F ≈ ${fmt(d.level)}. Other components may have the same value.` : 'The graph follows the tangent (N, −M). No global level is assigned.');
    add('Domain',restriction(d));
  }
  const stops = s.traces.filter(t=>t.role!=='delay').map(t=>t.role+' — '+t.stops.map(k=>stop[k]).join(' / ')).join('. ');
  const explicit=s.traces[0].stops[0]==='formula';
  add('Where the drawing ends',stops+'. '+(explicit?'The explicit branches are clipped to the window.':'Adaptive RK4 traces an approximation in each direction, limited to 600 steps or 32 units of arc length per direction. An edge or step limit says nothing about global existence.'));
  return { label, lead, blocks };
}
