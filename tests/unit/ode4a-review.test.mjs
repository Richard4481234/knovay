import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compute } from '../../assets/kv/ode/geometry.js';
import { oscillator } from '../../assets/kv/ode/oscillator.js';
import { system } from '../../assets/kv/ode/systems.js';
import { memoryStorage } from '../../assets/kv/learn/progress.js';
import { createLabStore, lessonProgress } from '../../assets/kv/learn/labstore.js';

function scene(job) {
  const it=compute(job);
  for(let r=it.next();;r=it.next())if(r.done)return r.value.scene;
}
function near(value,expected) {
  assert.ok(Math.abs(value-expected)<=2e-10*Math.max(1,Math.abs(expected)),`${value} vs ${expected}`);
}
function horizontal(job) {
  const {traces:[{points}],probe}=scene(job);
  near(points[0][0],-5); near(points.at(-1)[0],5);
  for(const [,y] of points)near(y,job.a[1]);
  if(probe)assert.ok(points.some(([x,y])=>x===probe[0]&&y===probe[1]));
}

test('E1 and E3 preserve exact tangencies without filling holes or freezing nearby starts',()=>{
  for(const j of [7,14,29,57,58,111,222])for(const k of [10,20,30,50,80,100,110,200])
    horizontal({mode:'e1',src:`${k}*y-${j*k/100}`,a:[0,j/100]});
  horizontal({mode:'e3',m:'7-100*y',n:'1',a:[0,.07]});
  const trace=job=>scene(job).traces[0].points;
  assert.ok(trace({mode:'e1',src:'100*y-7',a:[0,.08]}).some(p=>p[1]>1));
  assert.ok(trace({mode:'e3',m:'1',n:'100*x-7',a:[.07,0]}).every(p=>p[0]===.07));
  const side=trace({mode:'e3',m:'7-100*y',n:'1/x',a:[-1,.07]});
  assert.ok(side.length>2 && side.every(p=>p[0]<0&&p[1]===.07));
  const rest=trace({mode:'e3',m:'7-100*y',n:'x',a:[0,.07]});
  assert.equal(rest.length,1);
});

test('E2 plots the checked solution on the initial interval including its probe',()=>{
  for(let j=1;j<=166;j++)
    horizontal({mode:'e2',model:'variable',k:3,q:3*j/100,a:[-5,j/100],probe:0});
  const ramp=scene({mode:'e2',model:'ramp',k:-2.5,a:[-5,1.84],probe:5});
  for(const [x,y] of ramp.traces[0].points)near(y,-.4*x-.16);
  for(const y0 of [-1,1]) {
    const s=scene({mode:'e2',model:'pole',a:[0,y0],probe:2*y0});
    assert.equal(s.probe,null);
    assert.ok(s.traces[0].points.every(([x,y])=>x*y0<1&&Math.abs(y)<=4));
  }
});

test('E5 eliminates exactly absent modes and retains real growth across 1190 decimal starts',()=>{
  let count=0;
  for(const M of [5,10,15,20])for(let r=1;r<=9;r++)for(let j=1;j<=10;j++){
    const m=M/10,c=-M*(10*r-j)/100,k=-M*r*j/100,s=-j/10;
    if(c < -4 || k < -10)continue;
    for(const X of [1,2,3,4,10,20,30]){
      // The prescribed roots are r and s. The initial slope equals s*x0 exactly.
      const {state}=oscillator({m,c,k,x0:X/10,v0:-j*X/100,general:true});
      for(const t of [1,8,12]){
        const [x,v]=state(t),y=X/10*Math.exp(s*t);
        near(x,y);near(v,s*y);
      }
      count++;
    }
  }
  assert.equal(count,1190);
  const next=oscillator({m:1,c:-3.2,k:-3.2,x0:3,v0:-2.39,general:true});
  near(next.state(12)[0],Math.exp(48)/480+(3-1/480)*Math.exp(-9.6));
});

test('E5 and E8 evaluate each repeated-root component before exponential amplification',()=>{
  const scalar=oscillator({m:.5,c:-4,k:8,x0:-1.2,v0:-4.7,general:true}).state;
  const vector=system({a:6,b:.1,c:0,d:6}).orbit([-.6,1]);
  for(const tick of [-1,0,1]){
    const u=12+tick/80,t=6+tick/80;
    near(scalar(u)[0],tick/800*Math.exp(4*u));
    near(scalar(u)[1],(.1+tick/200)*Math.exp(4*u));
    near(vector(t)[0],tick/800*Math.exp(6*t));
    near(vector(t)[1],Math.exp(6*t));
  }
});

test('two open explorer stores preserve tasks, visits and newer resets',()=>{
  const s=memoryStorage(),open=()=>createLabStore('calculo-ode',s),a=open(),b=open();
  a.visit('direction-fields'); b.complete('systems-phase-portraits','center-sink');
  a.complete('direction-fields','steady');
  assert.equal(open().done('systems-phase-portraits','center-sink'),true);
  b.complete('direction-fields','second');
  assert.deepEqual(Object.keys(a.state('direction-fields').done),['steady','second']);
  b.reset();a.visit('exact-equations');
  assert.deepEqual(Object.keys(open().data().explorers),['exact-equations']);
});

test('two lesson stores keep independent predictions, attempts, deletions and mastery',()=>{
  const s=memoryStorage(),open=()=>lessonProgress('calculo-ode',s),a=open(),b=open();
  const l='why-smaller-steps-matter';
  a.setStage('predict-the-future','intro');
  b.predict(l,'halve',0);a.setStage('predict-the-future','predict');
  assert.equal(open().lesson(l).predictions.halve,0);
  a.attempt(l,'first',true);b.attempt(l,'first',false);
  assert.equal(a.lesson(l).attempts.first.n,2);
  b.record(l,'trials',{step:.03125});a.record(l,'trials',{step:.015625});
  b.removeRecord(l,'trials',0);a.mastery(l,100,true);
  b.activity(l,'evidence');b.completeStage(l,'experiment');
  a.clearCompletion(l,['experiment'],['evidence']);
  const state=open().lesson(l);
  assert.deepEqual(state.records.trials,[{step:.015625}]);
  assert.ok(state.mastery.passed && !state.activities.evidence && !state.stages.experiment);
  a.resetLesson(l);b.setStage(l,'intro');
  assert.deepEqual(open().lesson(l).predictions,{});
});
