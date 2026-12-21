// The worker returns plain world coordinates. Both drawing methods use the same paths.
import { flowLine } from '../calc/fieldline.js';
import { compareMethods } from './methods.js';
import { traceMotion } from './oscillator.js';
import { series } from './series.js';
import { laplace } from './laplace.js';
import { phasePortrait } from './systems.js';
import { compileEnclosure } from '../calc/enclose.js';
import { BOX, point, slopes, solve, differential } from './equations.js';

export const SETTINGS = { box: BOX, step: .04, maxStep: .075, minStep: .00001, maxLength: 32,
  maxSteps: 600, atol: 1e-9, rtol: 1e-8, rest: 1e-10 };

function* grid(fld) {
  const ticks = [];
  for (let j=-7; j<=7; j++) {
    for (let i=-9; i<=9; i++) {
      const x = i/2, y = j/2;
      const v = fld.F([x,y]);
      if (!v) continue;
      const len = Math.hypot(...v);
      if (!Number.isFinite(len) || len < SETTINGS.rest) continue;
      const dx = .148 * v[0] / len, dy = .148 * v[1] / len;
      if (fld.conditions.length && fld.definedOn([[x-Math.abs(dx), x+Math.abs(dx)], [y-Math.abs(dy),y+Math.abs(dy)]]) !== 'inside') continue;
      ticks.push([[x-dx,y-dy],[x+dx,y+dy]]);
    }
    yield;
  }
  return ticks;
}

// At the non-Lipschitz equilibrium, rounding in RK4 can choose a branch.
// Instead exhibit a stationary solution and a delayed departure explicitly.
function branches([x0,y0], name, delay) {
  const make = (fn, role) => {
    const points = [];
    for (let i=-500; i<=500; i+=2) {
      const x = i/100, y = fn(x);
      if (Math.abs(y) <= 4) points.push([x,y]);
    }
    return { points, role, stops: ['formula','formula'] };
  };
  if (y0 !== 0) {
    const c = x0 - Math.sign(y0)*Math.sqrt(Math.abs(y0));
    return [make(x => (x-c)*Math.abs(x-c),name)];
  }
  return [make(() => 0,name), make(x => Math.max(0,x-x0-delay)**2,'delay')];
}

// A normalized tangent can reverse at a critical point and RK4 can
// propose a zero-length step. Subdivide before the step is accepted.
function regularTangent(fld) {
  const ranges = fld.comps.map(c=>compileEnclosure(c.expr,fld.variables));
  return { ...fld, definedOn(box) {
    if (fld.definedOn(box) !== 'inside') return 'meets';
    if (box.every(([a,b])=>b-a < 1e-8)) return 'meets';
    return ranges.some(enc=>{
      const r = enc(box);
      return r && (r[0]>0 || r[1]<0);
    }) ? 'inside' : 'meets';
  } };
}

// E2's probe and plot sample the same checked expression. Follow only the
// connected branch through the seed, refining the first window crossing.
function explicitTrace(seed,role,at,pole=null,probe=null) {
  const x0=seed[0];
  const inside=x=>pole===null || (x-pole)*(x0-pole)>0;
  const sample=x=>inside(x)?at(x):NaN;
  const visible=y=>Number.isFinite(y) && Math.abs(y)<=4;
  function side(edge) {
    const out=[], direction=Math.sign(edge-x0);
    const cuts=[0,probe,edge].filter(x=>Number.isFinite(x) && (x-x0)*direction>0 && (edge-x)*direction>=0);
    let x=x0;
    for(const target of [...new Set(cuts)].sort((a,b)=>direction*(a-b))){
      const start=x, n=Math.ceil(Math.abs(target-start)*50);
      for(let i=1;i<=n;i++){
        const next=i===n?target:start+(target-start)*i/n;
        const y=sample(next);
        if(!visible(y)){
          let lo=x,hi=next;
          for(let k=0;k<36;k++){
            const mid=(lo+hi)/2;
            if(visible(sample(mid)))lo=mid;else hi=mid;
          }
          if(lo!==x)out.push([lo,sample(lo)]);
          return out;
        }
        out.push([next,y]);x=next;
      }
    }
    return out;
  }
  return {role,points:[...side(BOX.x[0]).reverse(),seed,...side(BOX.x[1])],stops:['formula','formula']};
}

export function* compute(job) {
  if(job.mode==='e4')return yield* compareMethods(job);
  if(job.mode==='e5')return yield* traceMotion(job);
  if(job.mode==='e6')return yield* series(job);
  if(job.mode==='e7')return yield* laplace(job);
  if(job.mode==='e8')return yield* phasePortrait(job);
  const { mode, a, b } = job;
  const seeds = [point(a)];
  if (mode === 'e1' && job.compare) seeds.push(point(b));
  if (!['e1','e2','e3'].includes(mode)) throw Error('Unknown explorer.');
  const { fld, data, solutionAt } = mode === 'e1' ? slopes(job.src,seeds) :
    mode === 'e2' ? solve(job) : differential(job.m,job.n,a);
  yield;
  const ticks = yield* grid(fld), traces = [];
  const delay = job.delay ?? 1;
  if (data.wait && (!Number.isFinite(delay) || delay<0 || delay>4)) throw Error('Use a delay from 0 to 4.');
  const tracing = mode === 'e3' ? regularTangent(fld) : fld;
  for (const [i,p] of seeds.entries()) {
    const role = i ? 'B' : 'A';
    if (data.wait) traces.push(...branches(p,role,delay));
    else if(solutionAt && data.solution.status==='verified')
      traces.push(explicitTrace(p,role,solutionAt,data.pole,job.probe));
    else {
      const back = flowLine(tracing,p,{ ...SETTINGS, direction:-1 });
      yield;
      // A full return already describes the entire closed level component.
      const fwd = mode === 'e3' && back.stop === 'closed' ? null : flowLine(tracing,p,SETTINGS);
      const points = [...back.points.slice(1).reverse(), ...(fwd?.points || [p])];
      traces.push({ role, points, stops: [back.stop, fwd?.stop || 'closed'] });
    }
    yield;
  }
  // Both exponential candidates satisfy the same ODE.
  if (data.pair && [1,2].includes(a[1])) {
    const other = [0,3-a[1]];
    traces.push(explicitTrace(other,'B',x=>other[1]*Math.exp(x/2)));
  }
  const vertical = [];
  if (mode === 'e1' && ['1/x','(y+1)/x'].includes(job.src.replace(/\s/g,''))) vertical.push(0);
  if (Number.isFinite(data.pole) && Math.abs(data.pole) <= 5) vertical.push(data.pole);
  const probe = Number.isFinite(data.value) && Math.abs(data.value) <= 4 ? [job.probe,data.value] : null;
  return { data, scene: { ticks, traces, seeds, vertical, probe, hole: data.hole,
    eq: (data.eq || []).filter(y => Math.abs(y)<=4) } };
}
