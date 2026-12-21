import test from 'node:test';
import assert from 'node:assert/strict';
import { compute } from '../../assets/kv/ode/geometry.js';
import { collections, seriesWords, transformWords, missions } from '../../assets/kv/ode/analysis-guide.js';
import { analysisPlot } from '../../assets/kv/ode/analysis-plot.js';

function evaluate(mode,index,changes={}){
  const it=compute({mode,...collections[mode][index],...changes});
  for(let i=0;i<200;i++){
    const x=it.next();
    if(x.done)return x.value;
  }
  assert.fail('Worker did not respect the iteration bound');
}
const series=(i=0,p)=>evaluate('e6',i,p);
const lap=(i=0,p)=>evaluate('e7',i,p);
const close=(x,y,eps=1e-10)=>assert.ok(Number.isFinite(x)&&Math.abs(x-y)<eps*Math.max(1,Math.abs(y)),x+' ≠ '+y);

test('All presets return serializable data, explanations and finite inspection samples',()=>{
  for(const [mode,list] of Object.entries(collections))for(const i of list.keys()){
    const d=evaluate(mode,i);
    assert.deepEqual(structuredClone(d),d);
    assert.equal(d.rows.length,mode==='e6'?481:513);
    for(const r of d.rows)for(const n of Object.values(r))assert.ok(n===null||Number.isFinite(n));
    const words=mode==='e6'?seriesWords(d):transformWords(d);
    assert.doesNotMatch(JSON.stringify(words),/NaN|undefined|Infinity/);
    assert.ok(analysisPlot({clientWidth:360},d,false).draw);
  }
});
test('E6 retains reduced rational coefficients and shifted data',()=>{
  const d=series(0,{degree:11});
  assert.deepEqual(d.terms.slice(0,8).map(r=>r.exact),['0','1','0','-1/6','0','1/120','0','-1/5040']);
  assert.equal(d.terms[11].exact,'-1/39916800');
  assert.ok(missions.e6.when({d,row:d.rows[420]}));
  const e=series(1,{center:.75,y0:-.25,degree:24});
  assert.equal(e.terms[24].exact,'-70368744177664');
  assert.equal(e.conv.radius,.25);
  assert.equal(e.rows[270].x,1);
  assert.equal(e.rows[270].y,null);
  assert.equal(e.rows[300].error,null);
  close(e.rows[240].y,-.25);
});
test('E6 detects singular centers even for the zero solution',()=>{
  for(const center of [-1,1])assert.throws(()=>series(4,{center,y0:0,v0:0}),/singular/);
  assert.throws(()=>series(1,{center:1,y0:0}),/singular/);
  for(const x of [-1,0,25,2.3,NaN,Infinity])assert.throws(()=>series(0,{degree:x}));
  for(const center of [4,-4,.1,NaN])assert.throws(()=>series(4,{center}));
  for(const y0 of [.001,6,Infinity])assert.throws(()=>series(0,{y0}));
  assert.throws(()=>series(0,{model:'unknown'}));
});
test('E6 distinguishes removable cases and unresolved radii from finite truncation',()=>{
  for(const degree of [1,4,24]){
    assert.equal(series(4,{degree}).conv.kind,'unresolved');
    assert.equal(series(4,{degree,center:.5,y0:-.25,v0:3}).conv.reason,'polynomial');
    assert.equal(series(2,{degree,y0:0}).conv.kind,'entire');
    assert.equal(series(2,{degree}).conv.radius,1);
    close(series(2,{degree,center:.25}).conv.radius,Math.hypot(1,.25));
  }
  const d=series(2,{degree:24});
  assert.ok(d.rows.at(-1).error>1e6);
  close(d.rows.at(-1).y,.2);
});
test('E6 forced polynomial, Airy gaps and exponential coefficients',()=>{
  const forced=series(6,{y0:-2,degree:12});
  assert.equal(forced.terms[2].exact,'1');
  assert.ok(forced.terms.slice(3).every(r=>r.exact==='0'));
  const d=series(3,{v0:0,degree:6});
  assert.deepEqual(d.terms.map(r=>r.exact),['1','0','0','1/6','0','0','1/180']);
  close(d.rows[320].y,1.1722999700579309,1e-8);
  assert.equal(series(5,{degree:24}).terms[24].exact,'1/620448401733239439360000');
});
test('E7 separates the finite window from divergence on and outside the boundary',()=>{
  const d=lap(0,{sigma:0});
  assert.equal(d.value,null);
  assert.equal(d.validAtProbe,false);
  assert.ok(missions.e7.when({d}));
  close(d.area,(1-Math.cos(16))/2);
  assert.equal(lap(0,{sigma:-1}).value,null);
  close(lap(0,{sigma:.5}).value,2/4.25);
  close(lap(0,{source:'t^6*exp(-t)',sigma:0}).value,720);
});
test('E7 uses the rightmost surviving pole including exact cancellation',()=>{
  const zero=lap(0,{source:'exp(t)-exp(t)',sigma:-1.5});
  assert.equal(zero.edge,null);
  assert.equal(zero.value,0);
  assert.equal(lap(0,{source:'exp(t)-exp(t)+exp(-2*t)'}).edge,'-2');
  assert.equal(lap(6,{source:'(s+1)/(s^2+3*s+2)'}).edge,'-2');
  assert.equal(lap(4,{source:'1+exp(-2*t)'}).edge,'-2');
  assert.equal(lap(5,{source:'2*t+1'}).edge,null);
  const e=lap(0,{source:'exp(t/3)',sigma:.33});
  assert.equal(e.edge,'1/3');assert.equal(e.value,null);
});
test('E7 inversion recognizes linear factors, repeated poles, translation and real quadratics',()=>{
  const r=lap(7),t=1.25;
  close(r.rows[t*64].y,t*t*Math.exp(-t));
  close(lap(6,{source:'(s+2)/(s^2+2*s+5)'}).rows[64].y,Math.exp(-1)*(Math.cos(2)+.5*Math.sin(2)));
  close(lap(6,{source:'3/(2*s+6)'}).rows[64].y,1.5*Math.exp(-3));
  const h=lap(6,{source:'exp(-2*s)/(s+1)'});
  assert.equal(h.rows[127].y,0);
  assert.equal(h.rows[128].y,1);
  close(h.value,Math.exp(-1)/1.5);
  close(lap(3).value,2/Math.E);
});
test('E7 includes both initial terms and delays a derivative after differentiating',()=>{
  const h=lap(5,{source:'cos(t)+2*sin(t)',sigma:2,delay:1});
  assert.deepEqual(h.starts,['1','2']);
  close(h.value,-4/5*Math.exp(-2));
  assert.equal(h.rows[64].y,-1);
  const r=lap(4,{source:'1+exp(-t)',sigma:0});
  assert.equal(r.value,-1);
});
test('E7 verifies IVPs at zero damping, repeated roots and nonzero forcing',()=>{
  for(const k of [0,.01,1,4])for(const w of [0,.01,1,6]){
    const d=lap(10,{k,w,y0:-3,v0:2});
    assert.ok(d.verified);close(d.rows[0].y,-3);
    close(d.rows[64].y,Math.exp(-k)*(-3*Math.cos(w)+(2-3*k)*(w?Math.sin(w)/w:1)));
  }
  const r=lap(9,{k:0,y0:1,force:-.5});
  close(r.rows[128].y,0);
  assert.equal(lap(9,{k:2,y0:1,force:2}).signal,'1');
});
test('E7 rejects unsupported domains and transforms without fabricating an answer',()=>{
  for(const source of ['t/t','sqrt(t)','1/(t+1)','sin(t^2)','sin(t)*t','exp(3*t)','t^7','t'.repeat(121),'','<b>','t^(-1)'])
    assert.throws(()=>lap(0,{source}),source);
  for(const source of ['1/(s^2+2)','1/(s^3+1)','exp(s)/s','s','1/s^8','exp(-5*s)/s','sin(s)','1/(s-3)'])
    assert.throws(()=>lap(6,{source}),source);
  for(const delay of [-.25,.3,4.1])assert.throws(()=>lap(0,{delay}));
  for(const sigma of [-3,Infinity,7])assert.throws(()=>lap(0,{sigma}));
  assert.throws(()=>lap(0,{op:'unknown'}));
});
