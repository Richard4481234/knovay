import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compute, SETTINGS } from '../../assets/kv/ode/geometry.js';
import { examples, explain } from '../../assets/kv/ode/guide.js';
import { slopes, differential, solve } from '../../assets/kv/ode/equations.js';
import { field } from '../../assets/kv/calc/vector.js';
import { flowLine } from '../../assets/kv/calc/fieldline.js';

function get(job) {
  const steps=compute(job);
  let out;
  do { out=steps.next(); } while (!out.done);
  return out.value;
}
function model(params={}) {
  return solve({model:'growth',k:1,cap:3,a:[0,1],q:2,probe:1,...params}).data;
}
test('all examples have finite, bounded drawings and plain mathematical descriptions',()=>{
  for (const [mode,list] of Object.entries(examples)) for (const p of list) {
    const job={mode,compare:true,probe:1,...p};
    const a=structuredClone(get(job)), info=explain(job,a);
    assert.ok(a.scene.ticks.length<=285 && a.scene.ticks.length>200);
    assert.ok(info.label && info.lead && info.blocks.length>=4);
    for (const t of a.scene.traces) {
      assert.ok(t.points.length<=2*SETTINGS.maxSteps+3);
      for (const [x,y] of t.points) assert.ok(Math.abs(x)<=5.00001 && Math.abs(y)<=4.00001);
    }
  }
});
test('E1 keeps distinct solutions and the equilibria after changing coordinates',()=>{
  const { scene,data }=get({mode:'e1',src:'(y+1)*(y-2)',a:[0,-1],b:[1,2],compare:true});
  assert.deepEqual(data.eq,[-1,2]);
  assert.ok(scene.traces[0].points.every(p=>p[1]===-1));
  assert.ok(scene.traces[1].points.every(p=>p[1]===2));
  assert.ok(slopes('0',[[0,1]]).data.every);
  assert.deepEqual(slopes('y-.23',[[0,.23]]).data.eq,[.23]);
});
test('E1 explicitly distinguishes existence from uniqueness at a waiting solution',()=>{
  const w=get({mode:'e1',src:'2*sqrt(abs(y))',a:[-2,0]});
  assert.equal(w.data.info[0].theorem,'many');
  const [still,later]=w.scene.traces;
  assert.ok(still.points.every(p=>p[1]===0));
  assert.ok(later.points.some(p=>p[0]===0 && p[1]===1));
  assert.equal(slopes('y^2',[[0,0]]).data.info[0].theorem,'local');
  assert.equal(slopes('sqrt(y)',[[0,0]]).data.info[0].theorem,'open');
});
test('E1 neither cancels division restrictions nor bridges a pole between samples',()=>{
  for (const src of ['x/x','1/x','(y+1)/x']) {
    const { data,scene }=get({mode:'e1',src,a:[0,1],b:[-2,-1],compare:true});
    assert.equal(data.info[0].theorem,'outside');
    assert.ok(scene.traces[1].points.every(([x])=>x<0));
    assert.equal(scene.traces[0].points.length,1);
  }
  const other=get({mode:'e1',src:'(x-.13)/(x-.13)',a:[0,0]});
  assert.ok(other.scene.traces[0].points.every(([x])=>x<.13));
});
test('E1 halving the arc-length step improves the exponential trace',()=>{
  const fld=field(['1','y']);
  const err=h=>{
    const [x,y]=flowLine(fld,[0,1],{...SETTINGS,step:h,maxStep:h,atol:1,maxSteps:Math.round(1.6/h)}).points.at(-1);
    return Math.abs(y-Math.exp(x));
  };
  assert.ok(err(.16)>10*err(.08));
});
test('E2 preserves zero, carrying capacity and the degenerate linear case',()=>{
  for (const name of ['growth','decay','pole','separate','logistic']) {
    const d=model({model:name,a:[1,0]});
    assert.ok(d.eq.includes(0));
    assert.equal(d.value,0);
    assert.equal(d.solution.status,'verified');
  }
  assert.equal(model({model:'logistic',a:[-1,3]}).value,3);
  assert.ok(model({model:'linear',k:0,q:0}).every);
  assert.equal(model({model:'variable',k:0,q:2}).value,2);
});
test('E2 derives all eight formulas and checks initial conditions at nonzero times',()=>{
  for (const p of examples.e2) {
    for (const a of [[-4.99,-3.99],[1.4,0],[.25,.9]]) {
      const d=model({...p,a,k:1.23,q:-1.45});
      assert.equal(d.solution.status,'verified',p.model);
      assert.ok(d.solution.ode && d.solution.ic);
    }
  }
});
test('E2 proves a candidate on its domain and keeps the tests independent',()=>{
  const candidate=s=>model({candidate:s}).candidate;
  assert.equal(candidate('exp(x)').status,'verified');
  assert.equal(candidate('exp(x)+x-x').status,'verified');
  assert.equal(candidate('2*exp(x)').status,'initial');
  assert.ok(candidate('2*exp(x)').ode);
  assert.equal(candidate('1+x').status,'residual');
  assert.ok(candidate('1+x').ic);
  assert.equal(candidate('exp(x)*x/x').status,'undefined');
  assert.equal(candidate('exp(x)+abs(x)-abs(x)').status,'unresolved');
  assert.equal(candidate('alert(x)').status,'unresolved');
  assert.equal(model({model:'logistic',candidate:'3/(1+2*exp(-x))'}).candidate.status,'verified');
});
test('E2 does not evaluate an IVP on a second branch',()=>{
  for (const [name,y,probe] of [['pole',1,1],['pole',-1,-2],['logistic',-1,2],['logistic',4,-2]]) {
    const d=model({model:name,a:[0,y],probe});
    assert.ok(d.beyond && d.value===null && Number.isFinite(d.pole));
  }
});
test('E3 verifies levels and refuses to infer global exactness from a zero curl',()=>{
  const d=(m,n)=>differential(m,n,[2,1]).data;
  assert.equal(d('2*x','2*y').level,5);
  assert.equal(d('2*x*y+1','x^2+2*y').level,7);
  assert.equal(d('y','0').type,'nonexact');
  assert.equal(d('1/x','2*y').type,'local');
  assert.equal(d('abs(y)','0').type,'unresolved');
  const [r,v]=examples.e3.slice(-2).map(p=>d(p.m,p.n));
  assert.equal(r.type,'global');
  assert.ok(Math.abs(r.level-.5*Math.log(5))<1e-12);
  assert.equal(v.type,'vortex');
  assert.ok(Math.abs(v.loop-2*Math.PI)<1e-12 && !v.phi);
});
test('E3 critical and undefined seeds produce no arbitrary trajectory',()=>{
  for (const p of [examples.e3[0],...examples.e3.slice(-2)]) {
    const result=get({mode:'e3',...p,a:[0,0]});
    assert.equal(result.scene.traces[0].points.length,1);
    if (p.m!=='2*x') assert.ok(result.data.point===null && result.data.level===undefined);
  }
});
test('E3 approaches a puncture or stationary line without stepping through or stalling',()=>{
  for (const p of [examples.e3[3],examples.e3[5]]) {
    const t=get({mode:'e3',...p}).scene.traces[0];
    assert.ok(!t.stops.includes('steps'));
    assert.ok(t.points.every(q=>q[1]>0));
    for (let i=1;i<t.points.length;i++) assert.notDeepEqual(t.points[i],t.points[i-1]);
  }
});
test('waiting time, exponential pair and puncture integrals are computed',()=>{
  for (const delay of [0,.25,1,2,4]) {
    const t=get({mode:'e1',...examples.e1[4],delay}).scene.traces[1];
    assert.ok(t.points.every(([x,y])=>Math.abs(y-Math.max(0,x+2-delay)**2)<1e-12));
  }
  for (const y of [1,2,3]) {
    const a=get({mode:'e2',...examples.e2[1],a:[0,y],probe:1});
    assert.ok(a.data.pair.every(r=>r.ode && r.ic===(r.y===y)));
  }
  for (const [i,p] of examples.e3.slice(-2).entries()) {
    assert.ok(Math.abs(differential(p.m,p.n,p.a).data.loop-2*Math.PI*i)<1e-11);
  }
});
test('input budgets are enforced before drawing',()=>{
  for (const src of ['','x+'.repeat(60)+'y','x^2^2^2^2^2^2','z']) {
    assert.throws(()=>get({mode:'e1',src,a:[0,0]}));
  }
  for (const a of [[NaN,0],[0,4.2],[5.03,0],[.123,0]]) assert.throws(()=>get({mode:'e3',a,m:'1',n:'2'}));
  assert.throws(()=>model({model:'logistic',cap:0}));
});
