import test from 'node:test';
import assert from 'node:assert/strict';
import { flight, handout, fixedPair, question } from '../../assets/kv/projectile-class.js';
import { portableExercise } from '../../assets/kv/projectile-offline.js';

test('same speeds and two starting heights reproduce the five Physica reference launches',()=>{
  const cases=[
    [30,0,'35.3','5.1','2.04'], [60,0,'35.3','15.3','3.53'],[45,0,'40.8','10.2','2.88'],
    [30,10,'48.0','15.1','2.77'], [60,10,'40.4','25.3','4.04']
  ];
  for(const [a,h,r,p,t] of cases){
    const f=flight(a,h);
    assert.deepEqual([f.range.toFixed(1),f.peak.toFixed(1),f.time.toFixed(2)],[r,p,t]);
    assert.ok(Math.abs(h+f.vy*f.time-4.905*f.time*f.time)<1e-10);
  }
  assert.ok(Math.abs(flight(30,0).range-flight(60,0).range)<1e-12);
  assert.ok(flight(30,10).range>flight(60,10).range);
});
test('the five-launch key applies only to this precise initial comparison',()=>{
  const settings=['physica/projectile','learn','20,30,0,9.81,ball','20,60,0,9.81,ball',true];
  assert.equal(fixedPair(...settings),true);
  ['physica/projectile-drag','challenge','25,30,0,9.81,ball','20,60,1,9.81,ball',false].forEach((v,i)=>{
    const other=settings.slice();other[i]=v;assert.equal(fixedPair(...other),false);
  });
  const blank=handout(question,false),key=handout(question,true);
  assert.equal((blank.match(/<th scope="row">/g)||[]).length,5);
  assert.ok(!blank.includes('35.3') && !blank.includes('48.0') && key.includes('40.4'));
});
test('the exported exercise is self-contained and handles a class question as plain text',()=>{
  const custom='</p><script>bad()</script> & compare';
  for(const html of [portableExercise(custom), handout(custom,false),handout(custom,true)]) {
    assert.equal(html.includes('<script>bad()'),false);
    assert.ok(html.includes('&lt;script&gt;bad()&lt;/script&gt; &amp; compare'));
    assert.doesNotMatch(html,/https?:\/\/|127\.0\.0\.1|knovay\.study\.v1:|<script src|<iframe/);
  }
  const html=portableExercise(question);
  assert.ok(html.includes('default-src \'none\''));
  assert.equal((html.match(/<script>/g)||[]).length,1);
});
