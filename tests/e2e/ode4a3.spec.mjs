import {test,expect,registry} from './fixtures.mjs';
const base='/calculo/differential-equations/';
const pages=['series-solutions','laplace-transforms'];
const field=(p,n)=>p.locator('.ode [name="'+n+'"]');
const state=(p,s='completed')=>expect(p.locator('.ode')).toHaveAttribute('data-state',s);
const select=async(p,i)=>{await field(p,'preset').selectOption(String(i));await state(p);};
const edit=async(p,n,v,s)=>{await field(p,n).fill(String(v));await state(p,s);};
async function open(p,i,query=''){
  await p.goto(base+pages[i-6]+'/'+query);
  await state(p);await p.evaluate(()=>document.fonts.ready);
}
for(const i of [6,7]){
  test('E'+i+' visual comparison, reflow, controls and renderers',async({page:p,errors,isMobile},info)=>{
    await open(p,i);
    const root=p.locator('.ode'), plane=root.getByRole('img');
    await expect(root).toHaveAttribute('data-engine','worker');
    await expect(p.locator('meta[name=robots]')).toHaveCount(0);
    await expect(root.locator('nav a')).toHaveCount(8);
    await expect(root.locator('nav [aria-current]')).toHaveText(new RegExp('E'+i));
    await expect(plane).toHaveAccessibleName(i===6?/Series and solution/:/weighted signal/);
    expect(await root.locator('input,select').evaluateAll(arr=>arr.every(e=>e.labels.length))).toBeTruthy();
    expect(await root.evaluate(r=>r.getAnimations({subtree:true}).length)).toBe(0);
    if(info.project.name==='desktop')await expect(root.locator('.ode-graph')).toHaveScreenshot('ode4a3-'+i+'.png');
    await plane.scrollIntoViewIfNeeded();
    const rect=await plane.boundingBox(), x=rect.x+rect.width*374.5/690, y=rect.y+rect.height*.4;
    if(isMobile)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
    const inspect=field(p,'inspect'),middle=i===6?240:256;
    expect(Math.abs(Number(await inspect.inputValue())-middle)).toBeLessThan(4);
    const before=Number(await inspect.inputValue());
    await inspect.focus();await p.keyboard.press('ArrowRight');
    await expect(inspect).toHaveValue(String(before+1));
    await p.setViewportSize({width:320,height:720});
    await p.evaluate(()=>document.documentElement.setAttribute('data-dark',''));
    await select(p,i===6?4:10);
    await root.locator('summary').click();
    if(i===6)await edit(p,'degree',24);
    expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await open(p,i,'?renderer=canvas');
    await expect(root.locator('canvas')).toHaveCount(1);
    expect(await root.locator('canvas').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v>0))).toBeTruthy();
    expect(errors).toEqual([]);
  });
}
test('E6 exact coefficients, partial sums and local investigation',async({page:p,errors})=>{
  await open(p,6);
  await expect(p.locator('.an-coefficients')).toContainText('-1/6');
  await expect(p.locator('.dyn-readout')).toContainText('0.38388');
  for(let i=0;i<3;i++){await p.locator('[data-step="1"]').click();await state(p);}
  await expect(field(p,'degree')).toHaveValue('11');
  await expect(p.locator('.la-inv-status')).toHaveText('Done');
  await p.locator('[data-view=error]').click();
  await expect(p.locator('.ode-plane')).toHaveAccessibleName(/Absolute difference/);
  await p.locator('.an-details summary').click();
  await expect(p.locator('.an-details tbody tr')).toHaveCount(12);
  await p.reload();await state(p);
  await expect(p.locator('.la-inv-status')).toHaveText('Done');
  expect(errors).toEqual([]);
});
test('E6 singular centers, complex poles, lower bounds and exceptional polynomials',async({page:p,errors})=>{
  await open(p,6);
  const result=p.locator('.an-result');
  await select(p,1);await edit(p,'center',1,'failed');
  await expect(p.locator('.ode-status')).toContainText('singular');
  await expect(p.locator('.dyn-readout')).toBeEmpty();
  await edit(p,'center',.5);
  await expect(result).toContainText('R = 0.5');
  await edit(p,'inspect',300);
  await expect(p.locator('.dyn-caution')).toContainText('Outside the initial');
  await select(p,2);await edit(p,'inspect',420);
  await expect(p.locator('.dyn-caution')).toContainText('diverges');
  await edit(p,'y0',0);
  await expect(result).toContainText('∞');
  await select(p,4);
  await expect(result).toContainText('unresolved');
  await edit(p,'y0',1);await edit(p,'v0',0);
  await expect(result).toContainText('∞');
  await select(p,3);await expect(p.locator('.ode-key')).toContainText('RK4');
  expect(errors).toEqual([]);
});
test('E7 infinite and finite areas, convergence boundary, shifts and cancellation',async({page:p,errors})=>{
  await open(p,7);
  const result=p.locator('.an-result');
  await expect(result).toContainText('0.47059');
  await p.locator('[data-step="-1"]').click();await state(p);
  await expect(result).toContainText('diverges');
  await expect(p.locator('.la-inv-status')).toHaveText('Done');
  await expect(p.locator('.dyn-readout')).toContainText('Diverges');
  await edit(p,'source','exp(t)-exp(t)+exp(-t)');
  await expect(result).toContainText('Re(s) > −1');
  await edit(p,'source','1-1');
  await expect(result).toContainText('All complex s');
  await expect(p.locator('.ode-plane path[d*="NaN"]')).toHaveCount(0);
  await select(p,3);
  await edit(p,'inspect',127);await expect(p.locator('.dyn-readout strong').first()).toHaveText('0');
  await edit(p,'inspect',128);await expect(p.locator('.dyn-readout strong').first()).toHaveText('1');
  await select(p,8);
  await expect(p.locator('.ode-formula')).toContainText('H(t − 2)');
  await edit(p,'source','1/(s^2+2)','failed');
  await expect(p.locator('.ode-status')).toContainText('Unresolved');
  await expect(result).toBeEmpty();
  await edit(p,'source','2/(s+1)^3');
  await expect(p.locator('.ode-formula')).toContainText('t²');
  expect(errors).toEqual([]);
});
test('E7 all operations, derivative data and initial-value solutions',async({page:p,errors})=>{
  await open(p,7);
  for(let i=1;i<=10;i++){
    await select(p,i);
    if(i===4)await expect(p.locator('.ode-explain')).toContainText('f(0) = 1');
    if(i===5)await expect(p.locator('.ode-explain')).toContainText('f′(0) = 2');
    if(i===7)await expect(p.locator('.an-result')).toContainText('Re(s) > −1');
    if(i>=9)await expect(p.locator('.ode-status')).toContainText('verified');
  }
  await edit(p,'w',0);await edit(p,'k',0);await edit(p,'v0',1);
  await expect(p.locator('.an-result')).toContainText('y(t) = t + 1');
  await select(p,9);await edit(p,'k',0);
  await expect(p.locator('.an-result')).toContainText('y(t) = 2t');
  expect(errors).toEqual([]);
});
test('E6–E7 stop, local fallback, bad input and rapid edits',async({page:p,errors})=>{
  await p.addInitScript(()=>{
    Object.defineProperty(window,'Worker',{value:undefined});
    Object.defineProperty(window,'localStorage',{get(){throw Error('storage blocked');}});
  });
  await open(p,6);
  await expect(p.locator('.ode')).toHaveAttribute('data-engine','local');
  await expect(p.locator('.ode-try small')).toContainText('this visit');
  await p.locator('.ode nav a').nth(6).click();await state(p);
  await expect(p.locator('[data-ode=e7]')).toHaveAttribute('data-engine','local');
  await edit(p,'source','sin(t^2)','failed');
  await expect(p.locator('.an-result')).toBeEmpty();
  await p.locator('.ode button[type=reset]').click();await state(p);
  await p.evaluate(()=>{
    const input=document.querySelector('[name=source]');
    for(let i=1;i<40;i++){input.value=i+'*t';input.dispatchEvent(new Event('input',{bubbles:true}));}
    document.querySelector('#ode-stop').click();
  });
  await state(p,'cancelled');
  await edit(p,'source','t^2');
  await expect(p.locator('.an-result')).toContainText('2/s³');
  await expect(p.locator('.ode-formula')).not.toContainText('39');
  expect(registry.items.filter(x=>x.url.startsWith('https://knovay.com'+base))).toHaveLength(8);
  expect(errors).toEqual([]);
});
