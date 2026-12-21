import { test, expect, registry } from './fixtures.mjs';
const base='/calculo/differential-equations/';
const pages=['numerical-methods','second-order-equations'];
const input=(p,name)=>p.locator(`.ode [name="${name}"]`);
const complete=p=>expect(p.locator('.ode')).toHaveAttribute('data-state','completed');
async function open(p,id,query=''){
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.goto(base+pages[id-4]+'/'+query);
  await complete(p);
  await p.evaluate(()=>document.fonts.ready);
}
async function example(p,id) {
  await input(p,'preset').selectOption(String(id));await complete(p);
}
async function fill(p,key,v){await input(p,key).fill(String(v));await complete(p);}

for(const i of [4,5]){
  test(`E${i} appearance and input accessibility`,async({page:p,errors},info)=>{
    await open(p,i);
    const root=p.locator('.ode');
    await expect(root).toHaveAttribute('data-engine','worker');
    await expect(p.locator('meta[name=robots]')).toHaveCount(0);
    await expect(root.locator('nav a')).toHaveCount(8);
    await expect(root.locator('nav [aria-current]')).toHaveText(new RegExp('E'+i));
    await expect(root.getByRole('img')).toHaveAccessibleName(/time|position/i);
    expect(await root.locator('input,select').evaluateAll(es=>es.every(e=>e.labels.length))).toBeTruthy();
    expect(await root.evaluate(r=>r.getAnimations({subtree:true}).length)).toBe(0);
    if(info.project.name==='desktop')await expect(root.locator('.ode-graph')).toHaveScreenshot(`ode4a2-${i}.png`);
    const inspect=input(p,'inspect');
    const before=Number(await inspect.inputValue());
    await inspect.focus();
    await p.keyboard.press(i===4?'ArrowLeft':'ArrowRight');
    await expect(inspect).toHaveValue(String(before+(i===4?-1:1)));
    await p.setViewportSize({width:320,height:690});
    await p.evaluate(()=>document.documentElement.setAttribute('data-dark',''));
    await example(p,i===4?2:7);
    expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await open(p,i,'?renderer=canvas');
    await expect(root.locator('canvas')).toHaveCount(1);
    expect(await root.locator('canvas').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x>0))).toBeTruthy();
    expect(errors).toEqual([]);
  });
}
test('E4 stability, local and global errors, exact boundary and pole',async({page:p,errors})=>{
  await open(p,4);
  const table=p.locator('.dyn-readout');
  await example(p,1);
  await expect(p.locator('.dyn-gains')).toContainText('Unstable step');
  await expect(p.locator('[data-regime=grow]')).toHaveCount(2);
  await expect(table).toContainText('25.629');
  await p.locator('[data-view=local]').click();
  await expect(p.locator('.ode-plane')).toHaveAccessibleName(/local error/);
  await p.locator('[data-view=global]').click();
  await expect(p.locator('.ode-plane')).toHaveAccessibleName(/global error/);
  await p.locator('[data-grid="-1"]').click(); await complete(p);
  await expect(p.locator('.dyn-h')).toHaveText('0.25');
  await expect(p.locator('.la-inv-status')).toHaveText('Done');
  await expect(p.locator('[data-regime=decay]')).toHaveCount(3);
  await fill(p,'lambda',-8);
  await expect(p.locator('[data-regime=boundary]')).toHaveCount(2);
  await example(p,5);
  await expect(p.locator('.dyn-caution')).toContainText('2.5');
  await expect(p.locator('.dyn-time')).toHaveText('t = 2.25');
  await fill(p,'y0',4);
  await expect(input(p,'inspect')).toHaveAttribute('max','0');
  await expect(table).toContainText('—');
  expect(errors).toEqual([]);
});
test('E5 root types, playback, frequency lock, graph selection, progress and general coefficients',async({page:p,errors,isMobile})=>{
  await open(p,5);
  const root=p.locator('.dyn-roots'),play=p.locator('.dyn-play');
  for(const [i,word] of [[1,'Critical damping'],[2,'Overdamped'],[3,'Undamped'],[5,'Undamped resonance']]){
    await example(p,i);await expect(root).toContainText(word);
  }
  await expect(input(p,'inspect')).toHaveValue('0');
  await play.click();
  await expect.poll(async()=>Number(await input(p,'inspect').inputValue())).toBeGreaterThan(1);
  await play.click();
  await expect(play).toHaveText('Play');
  await fill(p,'c',.4);
  await expect(p.locator('.la-inv-status')).toHaveText('Done');
  await fill(p,'c',0);await fill(p,'k',2);
  await expect(root).not.toContainText('resonance');
  await p.locator('.dyn-match').click(); await complete(p);
  await expect(input(p,'w')).not.toBeEditable();await expect(root).toContainText('Undamped resonance');
  await p.locator('.dyn-match').click(); await complete(p);
  await expect(input(p,'w')).toHaveValue('1.41');await expect(root).not.toContainText('resonance');
  await example(p,7);await fill(p,'c',0);await fill(p,'k',0);
  await expect(root).toContainText('Repeated root');await expect(p.locator('.dyn-bridge')).toBeEmpty();
  const plane=p.locator('.ode-plane');await plane.scrollIntoViewIfNeeded();const rect=await plane.boundingBox();
  const pt=[rect.x+rect.width*374.5/690,rect.y+rect.height*.4];
  if(isMobile)await p.touchscreen.tap(...pt);else await p.mouse.click(...pt);
  expect(Number(await input(p,'inspect').inputValue())).toBeCloseTo(480,-1);
  await p.reload();await complete(p);
  await expect(p.locator('.la-inv-status')).toHaveText('Done');
  expect(errors).toEqual([]);
});
test('E5 Physica uses the existing simulation and native setup values',async({page:p,context,errors})=>{
  await open(p,5);await example(p,4);
  await fill(p,'m',1.5);await fill(p,'k',16);await fill(p,'c',.6);
  const link=p.locator('.dyn-bridge a');
  const next=context.waitForEvent('page');
  await link.click();
  const phys=await next;
  await phys.waitForLoadState();
  expect(new URL(phys.url()).pathname).toBe('/driven_oscillator_simulator.html');
  for (const [key,value] of Object.entries({m:'1.5',k:'16',c:'0.6',fd:'0.64'})){
    await expect(phys.locator('#'+key)).toHaveValue(value);
  }
  await phys.close();
  await example(p,5);
  await expect(link).not.toHaveAttribute('href',/setup=/);
  await expect(p.locator('.dyn-bridge')).toContainText('defaults');
  expect(errors).toEqual([]);
});
test('E4 and E5 reject invalid edits, discard obsolete work, recover without workers and link back',async({page:p,errors})=>{
  await p.addInitScript(()=>{Object.defineProperty(window,'Worker',{value:undefined})});
  await open(p,4);
  await expect(p.locator('.ode')).toHaveAttribute('data-engine','local');
  await input(p,'lambda').fill('0');
  await expect(p.locator('.ode')).toHaveAttribute('data-state','failed');
  await expect(p.locator('.dyn-readout')).toBeEmpty();
  await p.locator('button[type=reset]').click();await complete(p);
  await p.locator('.ode nav a').nth(4).click();await complete(p);
  await expect(p.locator('.ode')).toHaveAttribute('data-engine','local');
  await p.evaluate(()=>{
    const n=document.querySelector('[name=k]');
    for(let i=1;i<=40;i++){n.value=i;n.dispatchEvent(new Event('input',{bubbles:true}));}
    document.querySelector('#ode-stop').click();
  });
  await expect(p.locator('.ode')).toHaveAttribute('data-state','cancelled');
  await expect(p.locator('.dyn-readout')).toBeEmpty();
  await fill(p,'k',12);
  await expect(p.locator('.ode-formula')).toContainText('12x');
  await p.locator('.ode nav a').first().click();await complete(p);
  await expect(p.locator('[data-ode=e1]')).toBeVisible();
  expect(registry.items.filter(x=>x.url.startsWith('https://knovay.com'+base))).toHaveLength(8);
  expect(errors).toEqual([]);
});
