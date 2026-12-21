import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {courses} from '../../content/study/routes.mjs';
const root=new URL('../../',import.meta.url);
const read=path=>readFileSync(new URL(path,root),'utf8');
const lab=JSON.parse(read('content/calculo-ode/lab.json'));
const reg=JSON.parse(read('data/registry.json'));
const site='https://knovay.com';
const items=reg.items.filter(i=>i.subjects.includes(lab.pages.subject));
const lookup=id=>items.find(i=>i.id===id);
const lessons=lab.pathway.map(p=>p.lesson).filter(Boolean);

test('2.6 publishes each intended page exactly once and keeps developer references private',()=>{
  assert.equal(lab.pages.visibility,'public');
  assert.equal(lab.path,'/calculo/differential-equations/');
  assert.equal(items.length,11);
  assert.equal(lab.explorers.length,8);
  assert.equal(lessons.length,3);
  const sitemap=read('sitemap.xml');
  for(const path of [lab.path, ...lab.explorers.map(e=>lab.path+e.slug+'/'),
      ...lessons.map(id=>'/learn/'+id+'/'),'/subjects/differential-equations/','/courses/differential-equations/']){
    const html=read(path.slice(1)+'index.html');
    assert.ok(html.includes(`rel="canonical" href="${site+path}"`),path);
    assert.doesNotMatch(html,/name="robots" content="noindex|\/dev\/calculo\/|\/dev\/learn\/|Private preview/);
    assert.equal(sitemap.split('<loc>'+site+path+'</loc>').length,2,path);
    assert.ok(!existsSync(new URL('dev'+path+'index.html',root)),path);
  }
  assert.doesNotMatch(sitemap+JSON.stringify(reg),/\/dev\/|calculo-3d-reference/);
  assert.match(read('_config.yml'),/^\s+- dev$/m);
  assert.equal(reg.items.find(i=>i.id==='calculo/slope-fields').url,'https://calculo.knovay.com/slope_fields.html');
});

test('2.6 listings, subject, investigations, original AP lab and course order agree',()=>{
  const ids=lab.pathway.map(p=>'calculo/'+p.explorer);
  const sequence=courses[lab.pages.course][2].flatMap(([,group])=>group.split(' '));
  assert.deepEqual(sequence.slice(0,8),ids);
  assert.equal(new Set(sequence).size,sequence.length);
  for (const slug of ['ap-calculus-ab','ap-calculus-bc']) {
    const all=courses[slug][2].flatMap(([,group])=>group.split(' '));
    assert.ok(all.includes('calculo/slope-fields') && all.includes(ids[0]));
  }
  const panel=read('index.html').split('<li class="kv-labpanel kv-labpanel--sub" data-lab="calculo-ode">')[1].split('</ul>')[0];
  assert.ok(panel.includes('8 explorers and 3 guided activities'));
  for (const slug of lab.pages.panel.examples) assert.ok(panel.includes(lab.path+slug+'/'));
  const hub=read(lab.path.slice(1)+'index.html');
  const subjects=read('subjects/differential-equations/index.html');
  const thumbs=new Set();
  for (const id of ids) {
    const it=lookup(id);
    assert.deepEqual(it.subjects,['differential-equations']);
    assert.equal(it.url,site+lab.path+id.split('/')[1]+'/');
    assert.ok(subjects.includes(it.url));
    assert.ok(hub.includes(it.thumbnail));
    const svg=read(it.thumbnail.slice(1));
    assert.match(svg,/viewBox="0 0 320 160"/);
    assert.doesNotMatch(svg,/<script|href=|<foreignObject/i);
    thumbs.add(svg);
  }
  assert.equal(thumbs.size,8);
  for(const id of lessons){
    assert.equal(lookup('learn/'+id).url,site+'/learn/'+id+'/');
    assert.ok(hub.includes('data-lesson="'+id+'"'));
    assert.ok(read('courses/differential-equations/index.html').includes('/learn/'+id+'/'));
    assert.ok(read('learn/'+id+'/index.html').includes('/assets/kv/ode/activity.js?v='));
  }
  assert.ok(!hub.includes('data-lesson="riemann-sums"'));
});

test('2.6 search handles student vocabulary and preserves the original Slope Fields result',()=>{
  const index=createRequire(import.meta.url)('../../assets/kv/kv-search.js').create(reg);
  const search=q=>index.search(q).results.map(r=>r.item.id);
  const ids=lab.explorers.map(e=>'calculo/'+e.slug);
  for(const query of ['ODE','diff eq','differential equations']){
    const matches=search(query);
    for(const id of ids)assert.ok(matches.includes(id),query+' → '+id);
  }
  for(const [query,slug] of Object.entries({
    'slope fields':'slope-fields','IVP':'direction-fields','separation of variables':'first-order-equations',
    'exact equations':'exact-equations','RK4':'numerical-methods','Euler method':'numerical-methods',
    'Runge Kutta':'numerical-methods','damped oscillator':'second-order-equations','series solutions':'series-solutions',
    'Laplace':'laplace-transforms','phase portrait':'systems-phase-portraits'
  }))assert.equal(search(query)[0],'calculo/'+slug,query);
});
