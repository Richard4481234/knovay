import {test,expect} from './fixtures.mjs';
const base='/calculo/differential-equations/';
const phase=base+'systems-phase-portraits/';
const ctl=(p,k)=>p.locator('.ode [name="'+k+'"]');
const ready=(p,state='completed')=>expect(p.locator('.ode')).toHaveAttribute('data-state',state);
const select=async(p,i)=>{await ctl(p,'preset').selectOption(String(i));await ready(p);};
const edit=async(p,k,x,s)=>{await ctl(p,k).fill(String(x));await ready(p,s);};

test('E8 phase portrait, playback, pointer, keyboard and visual comparison',async({page:p,errors,isMobile},info)=>{
  await p.goto(phase);await ready(p);await p.evaluate(()=>document.fonts.ready);
  const root=p.locator('.ode'), plot=root.locator('[role=img]');
  await expect(root).toHaveAttribute('data-engine','worker');
  await expect(plot).toHaveAccessibleName(/Stable spiral/);
  await expect(root.locator('nav a')).toHaveCount(8);
  expect(await root.locator('input,select').evaluateAll(xs=>xs.every(x=>x.labels.length))).toBeTruthy();
  await expect(ctl(p,'inspect')).toHaveValue('80');
  if(info.project.name==='desktop')await expect(root.locator('.ode-graph')).toHaveScreenshot('ode4a4-8.png');
  await root.locator('.ph-rewind').click();
  await expect(ctl(p,'inspect')).toHaveValue('0');
  await root.locator('.dyn-play').click();
  await expect.poll(async()=>Number(await ctl(p,'inspect').inputValue())).toBeGreaterThan(1);
  await root.locator('.dyn-play').click();
  const at=Number(await ctl(p,'inspect').inputValue());
  await ctl(p,'inspect').press('ArrowRight');
  await expect(ctl(p,'inspect')).toHaveValue(String(at+1));
  await plot.scrollIntoViewIfNeeded();
  const box=await plot.boundingBox(),x=box.x+box.width*465/690,y=box.y+box.height*210/540;
  if(isMobile)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
  await ready(p);
  expect(Math.abs(Number(await ctl(p,'x0').inputValue())-2)).toBeLessThan(.07);
  expect(Math.abs(Number(await ctl(p,'y0').inputValue())-1)).toBeLessThan(.07);
  await p.setViewportSize({width:320,height:730});
  await p.evaluate(()=>document.documentElement.setAttribute('data-dark',''));
  await expect(root.locator('.ode-formula span').last()).toHaveCSS('display','block');
  await ctl(p,'clines').check();
  for(const [i,t] of ['Stable spiral','Saddle','Center','Unstable spiral','Stable node','Unstable node','Stable star node',
    'Stable defective node','Attracting line of equilibria','Repelling line of equilibria','Nilpotent shear','Plane of equilibria'].entries()){
    await select(p,i);await expect(p.locator('.ph-class h3')).toHaveText(t);
    expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
  await expect(p.locator('.dyn-caution')).toContainText('equilibrium');
  await p.goto(phase+'?renderer=canvas');await ready(p);
  await expect(root.locator('canvas')).toHaveCount(1);
  expect(await root.locator('canvas').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v))).toBeTruthy();
  expect(errors).toEqual([]);
});
test('E8 errors, stale responses, completion, direct Linearia links and storage',async({page:p,errors})=>{
  await p.goto(phase);await ready(p);
  await edit(p,'a',7,'failed');
  await expect(p.locator('.ph-solution')).toBeHidden();
  await expect(p.locator('.dyn-play')).toBeDisabled();
  await select(p,2);
  await p.evaluate(()=>{
    for(const key of ['a','d']){
      const e=document.querySelector('.ode [name='+key+']');
      for(const v of ['1','-2','-.5']){e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));}
    }
  });
  await ready(p);await expect(p.locator('.ph-class h3')).toHaveText('Stable spiral');
  await expect(p.locator('.la-inv-status')).toHaveText(/^(Done|Completed?)/i);
  await select(p,7);await edit(p,'x0',2);await edit(p,'y0',1);
  const links=await p.locator('.ph-links a').evaluateAll(ns=>ns.map(n=>n.href));
  expect(links).toHaveLength(2);
  for(const [i,url] of links.entries()){
    expect(url).toContain(i?'matrix-transformations/':'eigenvalues-eigenvectors/');
    await p.goto(url);
    await expect(p.locator('#la-vx')).toHaveValue('2');
    await expect(p.locator('#la-vy')).toHaveValue('1');
    await expect(p.locator('input').filter({visible:true}).first()).toBeVisible();
    expect(await p.locator('input').evaluateAll(es=>es.map(e=>e.value))).toContain('4');
  }
  await p.goto(base);
  await expect(p.locator('.ode-path p')).toContainText('1 of 8');
  await expect(p.locator('.la-step').last()).toContainText('Investigation done');
  await expect(p.locator('.ode-path a')).toHaveCount(4);
  expect(errors).toEqual([]);
});
const lessons=['predict-the-future','why-smaller-steps-matter','will-the-system-recover'];
const trials=[
  [[['start',3],['start',0]],[['start',4],['start',1],null,['rate',2],null]],
  [[['level',1],['level',2]],[['rate',8],['rate',5],['level',3],null,['level',4],null]],
  [[['offset',3],['damping',1]],[['damping',2],null,['damping',-1],null]]
];
const answer={sign:2,slope:1.5,gain:-.5,'edge-case':1,'real-part':-.5,recover:1,
  top:1,limit:2,zero:0,stable:1,error:2,compare:0,bounded:2,roots:1,repeated:0,
  'slope-rate':r=>.75*r,over:r=>-6*r,first:k=>1-k/2,count:t=>8*t,trace:c=>-c,disc:c=>c*c-4};
async function solve(form){
  const id=await form.getAttribute('data-qid'), key=answer[id];
  expect(key).toBeDefined();
  const prompt=await form.locator('.kl-prompt').textContent();
  const value=typeof key==='function'?key(Number(prompt.match(/(?:[rkct]) = (\d+(?:\.\d+)?)/)[1])):key;
  if(await form.locator('.kl-input').count())await form.locator('.kl-input').fill(String(value));
  else await form.locator('input[type=radio]').nth(value).check();
  await form.locator('button[type=submit]').click();
}
for(const [idx,slug] of lessons.entries()){
  test('Complete '+slug+' through actual controls and resume progress',async({page:p,errors})=>{
    test.setTimeout(100000);
    await p.goto('/learn/'+slug+'/');await p.waitForFunction(()=>!!window.__kl);
    const stage=async id=>{await p.locator('[data-stage-link="'+id+'"]').click();await expect(p.locator('#'+id)).toBeVisible();};
    await expect(p.locator('meta[name=robots]')).toHaveCount(0);
    await stage('mastery');await expect(p.locator('.kl-mastery-start')).toBeHidden();
    await stage('predict');
    for(const f of await p.locator('.kl-predict').all()){
      await f.locator('input[type=radio]').first().check();await f.locator('button[type=submit]').click();
    }
    await stage('mastery');await expect(p.locator('.kl-mastery-start')).toBeHidden();
    await expect(p.locator('#mastery .ode-gate')).toContainText('measurements');
    for(const [i,id] of ['explore','experiment'].entries()){
      await stage(id);
      const pane=p.locator('#'+id);
      await expect(pane.locator('svg[role=img]')).toBeVisible();
      if(i===1&&idx===0){
        const start=pane.locator('[data-ctl=start] .kl-num');
        await start.fill('6');await start.press('Tab');
        await expect(pane.locator('svg[role=img]')).toHaveAccessibleName(/Initial slope .6/);
        await pane.locator('.kl-record-btn').click();
        const rate=pane.locator('[data-ctl=rate] .kl-num');
        await rate.fill('2');await rate.press('Tab');
        await start.fill('1');await start.press('Tab');
        await pane.locator('.kl-record-btn').click();
        await expect(pane.locator('.kl-record + .ode-gate')).toContainText('matching pair');
        await pane.locator('.kl-remove').first().click();await pane.locator('.kl-remove').first().click();
        await rate.fill('1');await rate.press('Tab');
      }
      for(const change of trials[idx][i]){
        if(!change){await pane.locator('.kl-record-btn').click();continue;}
        const e=pane.locator('[data-ctl='+change[0]+'] .kl-num');
        await e.fill(String(change[1]));await e.press('Tab');
      }
    }
    await expect(p.locator('.kl-record tbody tr')).toHaveCount(2);
    await expect(p.locator('.kl-task.is-done')).toHaveCount(5);
    await stage('mastery');await expect(p.locator('.kl-mastery-start')).toBeHidden();
    await stage('practice');for(const f of await p.locator('#practice .kl-question').all())await solve(f);
    await stage('mastery');await p.locator('.kl-mastery-start').click();
    await expect(p.locator('#mastery .kl-question')).toHaveCount(4);
    for(const f of await p.locator('#mastery .kl-question').all())await solve(f);
    await expect(p.locator('.kl-mastery-result')).toContainText(/passed|mastered/i);
    await expect(p.locator('.kl-mastery-result')).toContainText(/4 (of|out of) 4|4\/4|100%/);
    await p.reload();await p.waitForFunction(()=>!!window.__kl);
    expect(await p.evaluate(()=>window.__kl.progress.lesson(window.__kl.lesson.id).mastery.passed)).toBeTruthy();
    await p.goto(base);await expect(p.locator('.ode-path p')).toContainText('1 of 3 activities mastered');
    expect(errors).toEqual([]);
  });
}
test('Guided activities operate when local storage is blocked',async({page:p,errors})=>{
  await p.addInitScript(()=>{
    Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}});
    Object.defineProperty(window,'Worker',{value:undefined});
  });
  await p.goto(phase);await ready(p);
  await expect(p.locator('.ode')).toHaveAttribute('data-engine','local');
  await p.evaluate(()=>{
    const a=document.querySelector('.ode [name=a]');
    a.value='5';a.dispatchEvent(new Event('input',{bubbles:true}));
    document.querySelector('#ode-stop').click();
  });
  await ready(p,'cancelled');
  await expect(p.locator('.ph-solution')).toBeHidden();
  await select(p,1);await expect(p.locator('.ph-class h3')).toHaveText('Saddle');
  await expect(p.locator('.ode-try small')).toContainText('this visit');
  await p.goto('/learn/'+lessons[0]+'/');await p.waitForFunction(()=>!!window.__kl);
  await expect(p.locator('.kl-progress-note')).toContainText(/storage|lost/);
  await p.locator('[data-stage-link=predict]').click();
  await expect(p.locator('.kl-predict').first()).toBeVisible();
  expect(errors).toEqual([]);
});
