import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { studyData, coursePaths } from '../../tools/study.mjs';
import { activities } from '../../content/study/activities.mjs';
const read = p => readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const registry = JSON.parse(read('data/registry.json'));
const sims=registry.items.filter(i=>i.type==='simulation');
test('every published simulation has a unique question and real next steps',()=>{
  const items=studyData(registry,[]);
  assert.equal(items.length,sims.length);
  assert.equal(new Set(items.map(i=>i.prompt)).size,sims.length);
  for(const i of items) {
    assert.ok(i.prompt.length>40,i.id);
    assert.equal(i.next.length,3);
    assert.ok(i.next.every(k=>k!==i.id&&items.some(x=>x.id===k)));
    assert.ok(read('explore/index.html').includes('href="/study/?lab='+i.id+'&amp;mode=learn"'));
  }
  assert.throws(()=>studyData({...registry,items:sims.slice(1)},[]),/Unknown simulation/);
  assert.throws(()=>studyData({...registry,items:[...sims,{...sims[0],id:'unknown'}]},[]),/Missing guide/);
  assert.throws(()=>studyData({...registry,items:[{...sims[0],url:'https://example.org/'},...sims.slice(1)]},[]),/invalid origin/);
});
test('study pages have local scripts, scoped lab origins and real course routes',()=>{
  const map=read('sitemap.xml');
  assert.equal(coursePaths.length,15);
  for (const path of [...coursePaths,'/teachers/','/collections/','/courses/']) {
    const html=read(path.slice(1)+'index.html');
    assert.ok(map.includes('<loc>https://knovay.com'+path+'</loc>'));
    assert.ok(html.includes("frame-src 'none'"));
    for (const [,id] of html.matchAll(/href="\/study\/\?lab=([^&"]+)/g)) assert.ok(sims.some(i=>i.id===id));
  }
  assert.ok(read('study/index.html').includes("frame-src 'self' https://geoproof.knovay.com https://physica.knovay.com https://calculo.knovay.com;"));
  for (const file of ['study.js','teachers.js','study-shared.js']) assert.doesNotMatch(read('assets/kv/'+file),/fetch\(|sendBeacon|XMLHttpRequest|firebase|kvTrack/);
});
test('all twenty paired checks match the reference key and lesson links',()=>{
  const reviewed={'physica/projectile':[2,0],'physica/newton-second-law':[0,1],'physica/energy-conservation':[1,2],
    'physica/coulomb':[0,2],'physica/circuit':[1,0],'geoproof/pythagorean-theorem':[1,2],'geoproof/aa-similarity':[2,1],
    'geoproof/law-of-cosines':[1,0],'calculo/derivative-tangent':[2,0],'calculo/accumulation-ftc':[0,1],
    'calculo/optimization':[1,2],'calculo/taylor-series':[0,1],
    'geoproof/euler-line':[1,2],'physica/collision':[1,0],'physica/capacitor':[0,2],
    'linear-algebra/matrix-transformations':[1,0],'linear-algebra/eigenvalues-eigenvectors':[2,1],
    'linear-algebra/orthogonality-projections':[0,2],'calculo/gradient-directional':[1,0],'calculo/vector-fields':[2,0]};
  assert.deepEqual(Object.keys(activities).sort(),Object.keys(reviewed).sort());
  for(const [id,check] of Object.entries(reviewed)) {
    assert.deepEqual(activities[id].slice(3,5).map(q=>q[4]),check,id);
    assert.ok(read('learn/index.html').includes('/study/?lab='+id+'&amp;mode=learn'));
  }
  assert.equal(300**2+400**2-499**2,999);
  assert.equal(300**2+400**2-501**2,-1001);
  assert.equal((400*Math.sin(Math.PI/3)/9.81).toFixed(1),'35.3');
});
test('both counts are explicit and usage is consistently described',()=>{
  const explore=read('explore/index.html'), about=read('about/index.html');
  assert.ok(explore.includes('Search '+registry.items.length+' resources, including '+registry.counts.total));
  assert.ok(about.includes('in-person count'));
  assert.ok(!about.includes('We do not publish visitor numbers'));
  assert.ok(read('index.html').includes('https://physica.knovay.com/projectile_drag_simulator.html'));
});
