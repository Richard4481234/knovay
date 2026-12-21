import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compute} from '../../assets/kv/ode/geometry.js';
import {GRIDS, advance, stability} from '../../assets/kv/ode/methods.js';
import {oscillator} from '../../assets/kv/ode/oscillator.js';
import {presets, physica, motionWords} from '../../assets/kv/ode/dynamics-guide.js';

const run=(mode,index,changes={})=>{
  const it=compute({mode,...presets[mode][index],...changes});
  let x;
  do{x=it.next();}while(!x.done);
  return structuredClone(x.value);
};
const near=(a,b,tol=1e-11)=>assert.ok(Math.abs(a-b)<tol*Math.max(1,Math.abs(b)),[a,b]);
test('RK4 advances time, not normalized length. Heun averages endpoint slopes.',()=>{
  const f=([t,y])=>t+y;
  assert.equal(advance(0,f,0,2,.5),3);
  near(advance(1,f,0,2,.5),3.375);
  near(advance(2,f,0,2,.5),3*(1+.5+.5**2/2+.5**3/6+.5**4/24)-1.5);
});
test('stability boundary is exact, including the alternating Euler mode',()=>{
  assert.deepEqual(stability(-4,.5).map(s=>s.regime),['boundary','boundary','decay']);
  assert.deepEqual(stability(-5,.5).map(s=>s.regime),['grow','grow','decay']);
  assert.deepEqual(stability(-5,.25).map(s=>s.regime),['decay','decay','decay']);
  assert.equal(stability(-4,.5)[0].factor,'-1');
  assert.equal(stability(-4,.5)[2].factor,'1/3');
});
test('one-step and accumulated errors use different starting values',()=>{
  const d=run('e4',1);
  assert.equal(d.rows[0].values[0].local,null);
  const a=d.rows[2].values[0];
  near(a.local,Math.abs(-1.5*Math.exp(-2.5)-Math.exp(-5)));
  near(a.global,Math.abs(2.25-Math.exp(-5)));
  assert.equal(run('e4',3).gains,null);
});
test('all supported grids align with the same final time and exact reference',()=>{
  for(const h of GRIDS)for(const i of [0,1,2,3,4]){
    const d=run('e4',i,{h});
    assert.equal(d.rows.length,1+4/h);
    assert.equal(d.rows.at(-1).t,4);
    assert.equal(d.exact.at(-1)[1],d.rows.at(-1).y);
  }
});
test('all three error orders emerge on a smooth growth IVP',()=>{
  const [a,b]=[1/32,1/64].map(h=>run('e4',3,{h}).rows.at(-1).values);
  for(const [i,p] of [1,2,4].entries())near(Math.log2(a[i].global/b[i].global),p,.06);
});
test('stiff trace can stop independently while local steps continue',()=>{
  const d=run('e4',2,{lambda:-40,h:1});
  assert.ok(d.stop[2]!==null);
  assert.equal(d.rows.at(-1).values[2].global,null);
  assert.ok(Number.isFinite(d.rows.at(-1).values[2].local));
  assert.equal(d.stop[0],null);
});
test('finite escape never advances past the pole or divides away a constant',()=>{
  assert.equal(run('e4',5).rows.at(-1).t,2.25);
  assert.equal(run('e4',5,{y0:4,h:1}).rows.length,1);
  assert.ok(run('e4',5,{y0:0}).rows.every(r=>r.y===0&&r.values.every(v=>v.value===0)));
  assert.ok(run('e4',4,{y0:3}).rows.every(r=>r.values.every(v=>v.value===3)));
});
test('invalid job values are rejected before integration',()=>{
  for (const bad of [{h:0},{h:1e-7},{lambda:Infinity},{lambda:.5},{y0:NaN}])assert.throws(()=>run('e4',0,bad));
  for(const bad of [{k:-1},{m:0},{w:NaN},{F:-1},{c:31},{x0:6}])assert.throws(()=>run('e5',0,bad));
});
test('E5 exact discriminant, three root families and a zero double root',()=>{
  assert.deepEqual([0,1,2].map(i=>run('e5',i).kind),['complex','repeated','distinct']);
  assert.equal(run('e5',1,{m:.5,k:.5,c:1}).kind,'repeated');
  const linear=run('e5',7,{m:1,c:0,k:0,x0:1,v0:2});
  near(linear.rows.at(-1).x,25);
  assert.equal(physica(linear),null);
});
test('E5 position, velocity and exact initial conditions for every example',()=>{
  for (const p of presets.e5) {
    const a=oscillator(p);
    assert.deepEqual(a.state(0),[p.x0,p.v0]);
    assert.ok(motionWords(a).blocks.length>=3);
    for (const t of [.15,.33,2.72,7.49,11.05]) {
      const h=.00001, [x,v]=a.state(t), [x1,v1]=a.state(t+h), [x2,v2]=a.state(t-h);
      near((x1-x2)/(2*h),v,1e-7);
      near(a.m*(v1-v2)/(2*h)+a.c*v+a.k*x,a.F*Math.cos(a.w*t),2e-7);
    }
  }
});
test('ideal spring energy stays constant. Positive damping removes energy.',()=>{
  for(const i of [0,1,2,3]){
    const {m,k,rows}=run('e5',i);
    let prev=Infinity;
    for(const {x,v} of rows){
      const E=.5*(m*v*v+k*x*x);
      if(i===3)near(E,4.5);else assert.ok(E<=prev+1e-12);
      prev=E;
    }
  }
});
test('resonance is the secular solution and the near-resonant limit is continuous',()=>{
  const r=oscillator(presets.e5[5]);
  const t=5.3;
  assert.ok(r.resonant);
  assert.equal(r.particular,null);
  near(r.state(t)[0],t*Math.sin(3*t)/3);
  near(r.state(t)[1],Math.sin(3*t)/3+t*Math.cos(3*t));
  const l=oscillator({...presets.e5[5],w:2.99});
  const h=oscillator({...presets.e5[5],w:3.01});
  near((l.state(t)[0]+h.state(t)[0])/2,r.state(t)[0],.002);
  assert.equal(oscillator({...presets.e5[5],c:.01}).resonant,false);
});
test('frequency lock preserves exact matching even for an irrational frequency',()=>{
  const r=run('e5',5,{k:2,w:1.41,tuned:true});
  assert.equal(r.resonant,true);
  assert.equal(r.w,Math.sqrt(2));
  assert.equal(run('e5',5,{k:2,w:1.41}).resonant,false);
  assert.equal(run('e5',5,{k:2,c:.3,tuned:true}).resonant,false);
});
test('Physica receives only supported parameters in its own units',()=>{
  const p=physica(run('e5',4));
  assert.equal(p.compatible,true);
  assert.deepEqual(JSON.parse(new URL(p.href).searchParams.get('setup')),{m:1,c:.8,k:25,fd:.64});
  assert.equal(physica(run('e5',5)).compatible,false);
  assert.equal(physica(run('e5',5)).href.includes('setup='),false);
});
