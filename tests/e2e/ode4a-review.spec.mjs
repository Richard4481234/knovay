import { test, expect } from './fixtures.mjs';
const base='/calculo/differential-equations/';
const lesson=n=>'/learn/'+['predict-the-future','why-smaller-steps-matter'][n-1]+'/';
const ready=p=>expect(p.locator('.ode')).toHaveAttribute('data-state','completed');
async function enter(p,values) {
  for(const [name,v] of Object.entries(values)){
    const f=p.locator('.ode [name='+name+']');
    if(name==='preset')await f.selectOption(String(v));
    else await f.fill(String(v));
  }
  await ready(p);
}
const stage=async(p,k)=>{
  await p.locator('[data-stage-link='+k+']').click();
  await expect(p.locator('[data-stage='+k+']')).toBeVisible();
};
async function load(p,n) {
  await p.goto(lesson(n));await p.waitForFunction(()=>!!window.__kl);
}
async function predict(p) {
  await stage(p,'predict');
  for(const f of await p.locator('.kl-predict').all()){
    await f.locator('[type=radio]').first().check();
    await f.locator('[type=submit]').click();
  }
}
async function set(p,k,v) {
  const f=p.locator('.kl-stage:not([hidden]) [data-ctl='+k+'] .kl-num');
  await f.fill(String(v));await f.press('Tab');
}
const record=p=>p.locator('.kl-record-btn').click();

test('E5 decays on the stable eigenline and E8 withdraws stale links immediately',async({page:p,errors})=>{
  await p.goto(base+'second-order-equations/');await ready(p);
  await enter(p,{preset:7,m:1,c:-3.2,k:-3.2,x0:3,v0:-2.4});
  await enter(p,{inspect:960});
  const position=p.locator('.dyn-readout strong').first();
  expect(Number(await position.innerText())).toBeCloseTo(.0002031862,6);
  await p.goto(base+'systems-phase-portraits/');await ready(p);
  await enter(p,{preset:2});
  const pending=await p.evaluate(()=>{
    const a=document.querySelector('.ode [name=a]');
    a.value='-1';a.dispatchEvent(new Event('input',{bubbles:true}));
    return [document.querySelector('.ode').dataset.state,document.querySelector('.ph-class').hidden,
      document.querySelector('.ph-solution').hidden,document.querySelectorAll('.ph-links a[href]').length];
  });
  expect(pending).toEqual(['pending',true,true,0]);await ready(p);
  await expect(p.locator('.ph-links a[href]')).toHaveCount(2);
  await expect(p.locator('.ph-links a').first()).toHaveAttribute('href',/matrix=-1,-1;1,0/);
  await enter(p,{a:6,b:.1,c:0,d:6,x0:-.6,y0:1});await enter(p,{inspect:480});
  expect(Number(await position.innerText())).toBe(0);
  expect(errors).toEqual([]);
});

test('a save in an older tab keeps another explorer completion and both lesson predictions',async({page:p,context})=>{
  test.setTimeout(100000);
  const other=await context.newPage();
  await p.goto(base+'direction-fields/');await ready(p);
  await other.goto(base+'systems-phase-portraits/');await ready(other);
  await enter(other,{preset:2,a:-1,d:-1});
  await expect(other.locator('.la-inv-status')).toHaveText('Done');
  await enter(p,{By:2});await expect(p.locator('.la-inv-status')).toHaveText('Done');
  await other.reload();await ready(other);
  await expect(other.locator('.la-inv-status')).toHaveText('Done');
  await load(p,1);await load(other,2);await predict(other);await stage(p,'predict');
  await load(other,2);await stage(other,'predict');
  await expect(other.locator('.kl-predict input:checked')).toHaveCount(2);
  await other.close();
});

test('locked readings and unmatched or deleted trials do not earn completion',async({page:p})=>{
  test.setTimeout(90000);
  await load(p,1);await stage(p,'explain');await stage(p,'mastery');
  await expect(p.locator('[data-stage-link=explain]')).not.toHaveClass(/is-complete/);
  await predict(p);await stage(p,'explore');await set(p,'start',3);await set(p,'start',0);
  await stage(p,'experiment');await set(p,'start',4);await record(p);
  await set(p,'start',1);await set(p,'rate',2);await record(p);
  const done=p.locator('[data-stage-link=experiment]'),task=p.locator('#experiment .kl-task-status').last();
  await expect(done).not.toHaveClass(/is-complete/);
  await expect(task).toHaveText('Not done yet');
  await stage(p,'mastery');await expect(p.locator('#mastery .ode-gate')).toContainText('Cross the carrying capacity');
  await stage(p,'experiment');await set(p,'start',1);await set(p,'rate',1);await record(p);
  await expect(done).toHaveClass(/is-complete/);await expect(task).toHaveText('Done');
  await p.locator('.kl-remove').last().click();
  await expect(done).not.toHaveClass(/is-complete/);await expect(task).toHaveText('Not done yet');
  await p.reload();await p.waitForFunction(()=>!!window.__kl);await stage(p,'experiment');
  await expect(done).not.toHaveClass(/is-complete/);
  const progress=await p.evaluate(()=>window.__kl.progress.lesson(window.__kl.lesson.id));
  expect(progress.stages.experiment).toBeUndefined();expect(progress.activities.evidence).toBeUndefined();
});

test('small A2 errors remain nonzero and distinguishable after reload',async({page:p})=>{
  await load(p,2);await predict(p);await stage(p,'experiment');
  for(const level of [4,5]){await set(p,'level',level);await record(p);}
  await p.reload();await p.waitForFunction(()=>!!window.__kl);await stage(p,'experiment');
  const cells=p.locator('.kl-record tbody tr td:nth-child(4)');
  await expect(cells).toHaveText(['2.569e-9','1.504e-10']);
  const values=await p.evaluate(()=>window.__kl.progress.lesson(window.__kl.lesson.id).records.trials.map(r=>r['rk-error']));
  expect(values[0]).toBeCloseTo(2.56932578783e-9,16);
  expect(values[1]).toBeCloseTo(1.50430304147e-10,16);
});

test('overlapping saves preserve separate lessons and independent edits within one lesson',async({page:p,context})=>{
  test.setTimeout(90000);
  const other=await context.newPage();
  await load(p,1);await load(other,2);
  const key='kv-learn:lessons:calculo-ode';
  for(const same of [false,true]){
    if(same)await load(other,1);
    // Align writes in separate renderers. Wait for the actual stored data,
    // so the in-memory UI alone cannot satisfy this regression.
    const at=Date.now()+300;
    await Promise.all([p,other].map((tab,i)=>tab.evaluate(async({i,at,same})=>{
      const {lesson,progress}=window.__kl;
      for(let j=0;j<15;j++){
        await new Promise(resolve=>setTimeout(resolve,Math.max(0,at+70*j-Date.now())));
        progress.predict(lesson.id,(same?'shared':'separate')+i+'-'+j,j);
      }
    },{i,at,same})));
    await expect.poll(()=>p.evaluate(key=>{
      const d=JSON.parse(localStorage.getItem(key)).lessons;
      return ['predict-the-future','why-smaller-steps-matter'].map(id=>Object.keys(d[id].predictions).length);
    },key),{timeout:10000}).toEqual(same?[45,15]:[15,15]);
  }
  await other.close();
});
