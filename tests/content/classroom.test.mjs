import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { experiments } from '../../content/study/experiments.mjs';
import { activities } from '../../content/study/activities.mjs';
import { measure } from '../../assets/kv/class-model.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8*Math.max(1,Math.abs(b)),String(a)+' versus '+b);

test('every classroom subject has three reproducible examples and a real route',()=>{
  const html=fs.readFileSync(new URL('../../classroom/index.html',import.meta.url),'utf8');
  assert.equal(experiments.length,20);
  assert.equal(new Set(experiments.map(d=>d.kind)).size,20);
  assert.deepEqual(new Set(experiments.map(d=>d.id)),new Set(Object.keys(activities)));
  for(const d of experiments){
    assert.ok(html.includes('href="/classroom/?lab='+d.id+'"'));
    assert.ok(d.explain && d.stretch && d.solution && d.equation);
    assert.equal(d.trials.length,3);
    for (const run of d.trials) {
      assert.equal(run.length,d.inputs.length);
      run.forEach((n,j)=>{
        const [,low,high,step]=d.inputs[j];
        assert.ok(n>=low && n<=high);
        near((n-low)/step,Math.round((n-low)/step));
      });
    }
  }
  assert.ok(fs.readFileSync(new URL('../../sitemap.xml',import.meta.url),'utf8').includes('/classroom/'));
});

for (const d of experiments) test(d.kind+' has finite curves and readings at corners, reference trials and interior points',()=>{
  const cases=d.inputs.reduce((acc,[,min,max,step])=>{
    const mid=min+step*Math.round((max-min)/(step*2));
    return acc.flatMap(a=>[min,mid,max].map(v=>[...a,v]));
  },[[]]);
  for(const run of [...d.trials,...cases]){
    const r=measure(d.kind,run);
    assert.equal(r.numbers.length,d.outputs.length);
    assert.ok(r.shapes.length>0);
    for (const [j,n] of r.numbers.entries()) {
      if(d.kind==='tangent'&&run[1]===0&&j===1)assert.equal(n,null);
      else assert.ok(Number.isFinite(n),JSON.stringify(run));
    }
    for(const p of r.shapes.flatMap(s=>s.points))assert.ok(p.length===2&&p.every(Number.isFinite));
    const [a,b,c]=run,[u,v,w]=r.numbers;
    if(d.kind==='impact'){near(a*u+b*v,4*a);near(v-u,4*c);assert.ok(w>=0);}
    if(d.kind==='energy'){near(u+v,9.81*a*b);near(v,a*w*w/2);}
    if(d.kind==='launch')near(c+a*Math.sin(b*Math.PI/180)*u-4.905*u*u,0);
    if(d.kind==='projection'){near(u*u+v*v+w*w,a*a+b*b);near(u*(a-u)+v*(b-v),0);}
    if(d.kind==='eigen')near(u*u+v*v,w*w);
    if(d.kind==='circuit'){near(u*v,a);near(v*v*u,w);}
    if(d.kind==='extrema'){assert.ok(u<=v&&w>=a-b&&w<=a+b);near(w**3-3*w,v);}
  }
});

test('independent reference problems span all twenty calculations',()=>{
  const samples=[
    ['squares',[5,12,13],[169,169,0]],['similar',[6,2,.5],[3,1,1.5]],
    ['cosine',[3,4,90],[5,25,0]],['euler',[6,0,8],[5/3,10/3,5]],
    ['launch',[20,45,0],[20*Math.SQRT2/9.81,100/9.81,400/9.81]],
    ['force',[-6,3,2],[-2,-4,-4]],['energy',[1,5,100],[0,49.05,Math.sqrt(98.1)]],
    ['impact',[2,2,0],[2,2,8]],['charge',[1,-1,1],[-.00899,71920,-.00899]],
    ['plates',[12,3,30],[4000,8.8541878128,106.2502537536]],['circuit',[12,6,2],[3,4,48]],
    ['tangent',[-1,.5],[1,-1.5,-2]],['integral',[-1,1],[0,Math.sin(1),2]],
    ['extrema',[0,1.5],[-2,2,-1]],['taylor',[1,3,1],[Math.sin(1),5/6,Math.sin(1)-5/6]],
    ['matrix',[2,-1,1],[-2,2,Math.sqrt(10)]],['eigen',[2,3,45],[2.5,.5,Math.sqrt(6.5)]],
    ['projection',[3,4,0],[3,0,4]],['gradient',[1,1,45],[2,2,Math.sqrt(8)]],
    ['field',[1,-1,1],[2,-2,2]]
  ];
  assert.equal(samples.length,experiments.length);
  for(const [kind,run,ref] of samples)measure(kind,run).numbers.forEach((n,i)=>near(n,ref[i]));
  assert.throws(()=>measure('unknown',[]),RangeError);
});
