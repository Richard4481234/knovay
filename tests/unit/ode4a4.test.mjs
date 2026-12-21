import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compute} from '../../assets/kv/ode/geometry.js';
import {cases} from '../../assets/kv/ode/phase-guide.js';
import {segments} from '../../assets/kv/ode/phase-plot.js';
import {system,connections} from '../../assets/kv/ode/systems.js';
import {steps,growth,recovery} from '../../assets/kv/ode/lesson-models.js';
import {makeProblem} from '../../assets/kv/ode/methods.js';
const near=(x,y)=>assert.ok(Math.abs(x-y)<=1e-11*Math.max(1,Math.abs(y)),x+' vs '+y);
function portrait([a,b,c,d,x0,y0]){
  const gen=compute({mode:'e8',a,b,c,d,x0,y0});
  let it;do{it=gen.next();}while(!it.done);
  return it.value;
}
test('all E8 examples have finite physical time samples and a matrix solution',()=>{
  for(const [, ...input] of cases){
    const {rows,seed,background,field}=portrait(input);
    assert.equal(rows.length,481);
    assert.equal(rows.at(-1).t,6);
    assert.deepEqual(rows[0].point,seed);
    for(const {point,matrix,norm} of rows){
      near(norm,Math.hypot(...point));
      matrix.forEach(([x,y],i)=>near(point[i],x*seed[0]+y*seed[1]));
    }
    assert.ok(background.flat(2).every(Number.isFinite));
    for(const {u} of field)near(Math.hypot(...u),1);
  }
});
test('rank deficient systems preserve a line or plane of equilibria',()=>{
  for(const [A,t,s] of [[[0,1,0,0],'Nilpotent shear','unstable'],[[0,1,0,-1],'Attracting line of equilibria','neutral'],
    [[0,1,0,1],'Repelling line of equilibria','unstable'],[[0,0,0,0],'Plane of equilibria','neutral']]){
    const d=portrait([...A,1,0]);
    assert.equal(d.type,t);assert.equal(d.stability,s);assert.ok(d.fixed);
    assert.deepEqual(d.rows.at(-1).point,[1,0]);
    // Each of the 19 columns has 15 possible points, with y = 0 stationary.
    assert.equal(d.field.length,A.every(v=>!v)?0:19*14);
  }
  assert.deepEqual(portrait([0,1,0,0,1,2]).rows.at(-1).point,[13,2]);
});
test('an exactly contracting saddle seed stays on the contracting line',()=>{
  const {orbit}=system({a:6,b:6,c:6,d:6});
  assert.deepEqual(orbit([1,-1])(6),[1,-1]);
  const s=system({a:6,b:6,c:0,d:-6});
  const pt=s.orbit([1,-2])(6);
  near(pt[0]/Math.exp(-36),1);near(pt[1]/Math.exp(-36),-2);
  assert.ok(s.orbit([1.01,-2])(6)[0]>1e12);
});
test('exact decimal decisions, repeated roots and transient amplification',()=>{
  const n=system({a:.01,b:.03,c:.01,d:.03});
  assert.equal(n.stats.rank,1);
  assert.equal(n.stats.det,'0');
  assert.equal(system({a:1,b:0,c:0,d:1}).stats.scalar,true);
  const m=system({a:-1,b:6,c:0,d:-1});
  assert.equal(m.stats.stability,'sink');assert.equal(m.stats.defective,true);
  assert.ok(Math.hypot(...m.orbit([0,1])(1))>2);
  for(const dt of [.2,1.5,3])near(m.matrix(dt)[0][1],6*dt*Math.exp(-dt));
});
test('nullclines, stationary probes, clipping, and malformed inputs',()=>{
  const {A,stats}=system({a:0,b:0,c:3,d:-4});
  assert.equal(stats.nullclines[0],null);
  near(3*stats.nullclines[1][0],4*stats.nullclines[1][1]);
  const {transform,eigen}=connections(A,[0,0]);
  assert.ok(!eigen.includes('v='));assert.ok(transform.includes('v='));
  assert.equal((segments([[0,0],[8,0],[8,2],[0,2]]).match(/M/g)||[]).length,2);
  assert.equal(segments([[8,0],[8,3]]),'');
  for(const x of [Infinity,NaN,.001,6.01])assert.throws(()=>portrait([x,0,0,1,0,1]));
  assert.throws(()=>portrait([1,0,0,1,0,4.01]));
});
test('every activity control combination stays in its plot and the method lab keeps its own bounds',()=>{
  function bounds({curves,domain:[a,b,c,d]}){
    for(const curve of curves)for(const [x,y] of curve)assert.ok(a<=x&&x<=b&&c<=y&&y<=d);
  }
  for(let start=0;start<=6;start+=.5)for(let rate=.5;rate<=2;rate+=.5)bounds(growth({start,rate}));
  for(let rate=2;rate<=8;rate++)for(let level=0;level<=5;level++)bounds(steps({rate,level}));
  for(let offset=.5;offset<=3;offset+=.5)for(let damping=-1;damping<=4;damping+=.5)bounds(recovery({offset,damping}));
  assert.throws(()=>makeProblem({model:'logistic',y0:6}));
  near(growth({start:6,rate:1}).slope,-6);
  assert.equal(steps({level:1,rate:8}).gain,-1);
  assert.equal(recovery({damping:0,offset:2}).attracts,0);
});
