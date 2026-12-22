import { test, expect, registry } from './fixtures.mjs';

const hub='/calculo/differential-equations/';
const dirs=['direction-fields','first-order-equations','exact-equations'];
const ready=page=>expect(page.locator('.ode')).toHaveAttribute('data-state','completed');
const field=(page,name)=>page.locator(`.ode [name="${name}"]`);
async function open(page,i,tail='') {
  await page.goto(hub+dirs[i]+'/'+tail);
  await ready(page);
  await page.evaluate(()=>document.fonts.ready);
}
async function set(page,name,value) {
  await field(page,name).fill(String(value));
  await ready(page);
}
async function preset(page,i) {
  await field(page,'preset').selectOption(String(i));
  await ready(page);
}

test('Calculo hub links to eight published explorers in the local candidate',async({page})=>{
  await page.goto(hub);
  await expect(page.locator('meta[name=robots]')).toHaveCount(0);
  expect(registry.items.filter(x=>x.url.startsWith('https://knovay.com'+hub))).toHaveLength(8);
  const destinations=[...dirs,'numerical-methods','second-order-equations','series-solutions','laplace-transforms','systems-phase-portraits'];
  for (const slug of destinations) await expect(page.locator(`a[href="${hub+slug}/"]`).first()).toBeVisible();
});
for (const [i,slug] of dirs.entries()) {
  test(`${slug} · controls, keyboard, visual, Canvas, long inputs and narrow layout`,async({page,errors},info)=>{
    await page.emulateMedia({reducedMotion:'reduce'});
    await open(page,i);
    const root=page.locator('.ode');
    await expect(root).toHaveAttribute('data-engine','worker');
    await expect(page.locator('meta[name=robots]')).toHaveCount(0);
    await expect(root.getByRole('img')).toHaveAccessibleName(/x from .5 to 5/);
    await expect(root.locator('nav a[aria-current]')).toHaveCount(1);
    expect(await root.locator('input,select').evaluateAll(es=>es.every(e=>e.labels.length))).toBeTruthy();
    expect(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)).toBeTruthy();
    expect(await root.evaluate(r=>r.getAnimations({subtree:true}).length)).toEqual(0);
    if (info.project.name==='desktop') await expect(page.locator('.ode-graph')).toHaveScreenshot(`ode4a1-${i+1}.png`);
    const ax=field(page,'Ax'), before=Number(await ax.inputValue());
    await ax.focus();
    await page.keyboard.press('ArrowUp');
    await ready(page);
    expect(Number(await ax.inputValue())).toBeCloseTo(before+.01);
    await root.getByRole('button',{name:'Reset'}).click();
    await ready(page);
    expect(Number(await ax.inputValue())).toEqual(before);
    await page.setViewportSize({width:320,height:700});
    await page.evaluate(()=>document.documentElement.setAttribute('data-dark',''));
    if (i===0) await set(page,'src','sin(x)+sin(y)+x*y+x^2');
    if (i===1) await set(page,'candidate','1+x+x^2+sin(x)^2');
    if (i===2) await preset(page,5);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await open(page,i,'?renderer=canvas');
    await expect(root.locator('canvas')).toHaveCount(1);
    expect(await root.locator('canvas').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x>0))).toBeTruthy();
    expect(errors).toEqual([]);
  });
}
test('E1 moves B by dragging, A by pointer or touch, and persists a genuine action',async({page,isMobile,errors})=>{
  await open(page,0);
  const plot=page.locator('.ode-plane');
  await plot.scrollIntoViewIfNeeded();
  const r=await plot.boundingBox();
  const xy=(x,y)=>[r.x+r.width*(.5+x/11.5),r.y+r.height*(.5-y/9)];
  await page.mouse.move(...xy(-1,3)); await page.mouse.down();
  await page.mouse.move(...xy(2,2),{steps:10}); await page.mouse.up();
  await ready(page);
  await expect(field(page,'By')).toHaveValue('2');
  await expect(field(page,'Bx')).toHaveValue('2');
  await expect(page.locator('.la-inv-status')).toHaveText('Done');
  if (isMobile) await page.touchscreen.tap(...xy(1,-1));
  else await page.mouse.click(...xy(1,-1));
  await ready(page);
  await expect(field(page,'Ax')).toHaveValue('1');
  await expect(field(page,'Ay')).toHaveValue('-1');
  await page.reload(); await ready(page);
  await expect(page.locator('.la-inv-status')).toHaveText('Done');
  await preset(page,3); await set(page,'Ax',0);
  await expect(page.locator('.ode-explain')).toContainText('undefined');
  await preset(page,4);
  await expect(page.locator('.ode-key')).toContainText('Delayed start');
  await expect(field(page,'Bx')).toBeHidden();
  expect(errors).toEqual([]);
});
test('E1 rejects invalid input, clears cancelled work and ignores stale responses',async({page,errors})=>{
  await open(page,0);
  await field(page,'src').fill('x+');
  const root=page.locator('.ode');
  await expect(root).toHaveAttribute('data-state','failed');
  await expect(root.locator('.ode-result')).toBeHidden();
  await page.evaluate(()=>{
    const f=document.querySelector('.ode [name=src]');
    for (let i=0;i<30;i++) {
      f.value='x+y+'+i; f.dispatchEvent(new Event('input',{bubbles:true}));
    }
    document.querySelector('#ode-stop').click();
  });
  await expect(root).toHaveAttribute('data-state','cancelled');
  await expect(root.locator('.ode-explain')).toBeEmpty();
  await page.evaluate(()=>{
    const f=document.querySelector('.ode [name=src]');
    for (const src of ['1/x','sin(y)','sqrt(x)','1/','3']) {
      f.value=src; f.dispatchEvent(new Event('input',{bubbles:true}));
    }
  });
  await ready(page);
  await expect(root.locator('.ode-formula')).toHaveText('y′ = 3');
  await expect(root.locator('.ode-result')).toContainText('A ≈ 3');
  expect(errors).toEqual([]);
});
test('E2 distinguishes wrong initial values, residuals, undefined candidates and finite escape',async({page,errors})=>{
  await open(page,1); await preset(page,1);
  const checks=page.locator('.ode-explain');
  for (const [src,msg] of [['2*exp(x/2)','starting value fails'],['1+x','mismatch'],['x/x','no finite value'],['exp(x/2)','Verified']]) {
    await set(page,'candidate',src);
    await expect(checks.locator('section').first()).toContainText(msg);
  }
  await expect(page.locator('.la-inv-status')).toHaveText('Done');
  await preset(page,5);
  await expect(checks).toContainText('Integrating factor');
  await set(page,'k',0);
  await expect(checks).toContainText('μ = 1');
  await preset(page,7);
  await expect(checks).toContainText('at or beyond the pole');
  await expect(page.locator('.ode-key')).not.toContainText('Probe');
  expect(errors).toEqual([]);
});
test('E3 separates local and global conclusions and handles stationary and undefined points',async({page,errors})=>{
  await open(page,2); await set(page,'Ax',1); await set(page,'Ay',2);
  await expect(page.locator('.la-inv-status')).toHaveText('Done');
  await set(page,'Ax',0); await set(page,'Ay',0);
  await expect(page.locator('.ode-explain')).toContainText('tangent vanishes');
  for (const [i,text] of [[3,'Not exact'],[4,'Globally exact'],[5,'Locally exact only']]) {
    await preset(page,i);
    await expect(page.locator('.ode-result')).toContainText(text);
  }
  await set(page,'Ax',0); await set(page,'Ay',0);
  await expect(page.locator('.ode-explain')).toContainText('undefined');
  expect(errors).toEqual([]);
});
test('three direct comparisons use live inputs and preserve the puncture seed',async({page,errors})=>{
  const jump=page.locator('.ode-jump'), panel=page.locator('.ode-pairing');
  await open(page,0); await jump.click(); await ready(page);
  await expect(panel).toContainText('leaves at x = -1');
  await panel.locator('input').fill('2.5'); await ready(page);
  await expect(panel).toContainText('leaves at x = 0.5');
  await open(page,1); await jump.click(); await ready(page);
  await expect(panel).toContainText('2*exp(x/2) gives y(0) = 2. Equation satisfied. Initial value differs.');
  await panel.locator('[data-y="2"]').click(); await ready(page);
  await expect(field(page,'Ay')).toHaveValue('2');
  await expect(panel).toContainText('2*exp(x/2) gives y(0) = 2. Equation satisfied. Initial value matches.');
  await open(page,2); await jump.click(); await ready(page);
  await set(page,'Ax',3); await panel.getByText('Vortex · 2π').click(); await ready(page);
  await expect(field(page,'Ax')).toHaveValue('3');
  await expect(page.locator('.ode-result')).toContainText('6.28319');
  await panel.getByText('Radial · 0').click(); await ready(page);
  await expect(page.locator('.ode-result')).toContainText('Globally exact');
  expect(errors).toEqual([]);
});
test('all pages work without a worker or persistent storage',async({page,errors})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(window,'Worker',{value:undefined});
    Object.defineProperty(window,'localStorage',{get(){throw Error('disabled');}});
  });
  for (let i=0;i<3;i++) {
    await open(page,i);
    await expect(page.locator('.ode')).toHaveAttribute('data-engine','local');
    await expect(page.locator('.ode-try small')).toContainText('in memory');
  }
  expect(errors).toEqual([]);
});
