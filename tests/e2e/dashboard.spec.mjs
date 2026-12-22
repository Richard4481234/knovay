import {test,expect,hasProducts} from './fixtures.mjs';

test('Learning map covers every lab, follows connections and survives history changes',async({page,errors})=>{
  await page.goto('/dashboard/');
  const select=page.locator('#kd-select');
  await expect(select.locator('option')).toHaveCount(218);
  await expect(page.locator('#kd-resume')).toHaveText(/Start study/);
  await expect(page.locator('#kd-daily')).toHaveAttribute('href',/mode=challenge/);
  await expect(page.locator('.kd-title dd')).toHaveText(['0','0','0']);
  await select.selectOption('geoproof/viviani');
  await expect(page.locator('#kd-focal')).toHaveText(/Viviani/);
  await page.locator('[data-center="geoproof/area-inradius"]').click();
  await expect(page.locator('#kd-focal')).toBeFocused();
  await expect(select).toHaveValue('geoproof/area-inradius');
  await page.goBack();
  await expect(select).toHaveValue('geoproof/viviani');
  await page.reload();await expect(select).toHaveValue('geoproof/viviani');
  for(const width of [320,390,820,901,1099,1100,1440]){
    await page.setViewportSize({width,height:810});
    await page.evaluate(()=>document.fonts.ready);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),String(width)).toBeLessThanOrEqual(1);
  }
  expect(errors).toEqual([]);
});
test('Saved comparison reopens with both experiments and leaves the note private',async({page,errors})=>{
  test.skip(!hasProducts,'needs sibling checkouts');
  await page.goto('/study/?lab=physica/projectile&mode=explore&compare=1#left=20,30,10,9.81,ball&right=25,60,3,9.81,ball');
  await page.locator('#note').fill('my private note');
  await page.locator('#save').click();
  await page.goto('/dashboard/');
  await expect(page.locator('#kd-resume')).toHaveText(/Resume/);
  await expect(page.locator('#kd-app')).not.toContainText('my private note');
  await expect(page.locator('#kd-resume')).not.toHaveAttribute('href',/private/);
  await page.locator('#kd-resume').click();
  await expect(page.frameLocator('#ks-left iframe').locator('#hNum')).toHaveValue('10');
  await expect(page.frameLocator('#ks-right iframe').locator('#hNum')).toHaveValue('3');
  await expect(page.locator('#note')).toHaveValue('my private note');
  await expect(page.frameLocator('#ks-left iframe').locator('#aw-space')).toHaveCount(0);
  expect(errors).toEqual([]);
});
test('Resume opens the saved classroom pair, including the original assignment',async({page,errors})=>{
  await page.goto('/classroom/?lab=physica/projectile#a=22,35,4&b=23,57,8&task=Why%3F');
  await page.locator('#cx-prediction input').first().check();
  await page.locator('#cx-prediction button').click();
  await page.locator('#cx-v0-0').press('ArrowRight');
  await page.locator('#cx-notes').fill('private classroom entry');
  await page.locator('#cx-pin').click();
  await page.goto('/dashboard/');
  await expect(page.locator('#kd-resume')).toHaveAttribute('href','/classroom/?lab=physica/projectile&resume=1');
  await page.locator('#kd-resume').click();
  await expect(page.locator('#cx-notes')).toHaveValue('private classroom entry');
  await expect(page.locator('#cx-v0-0')).toHaveValue('23');
  await page.locator('#cx-reset').click();
  await expect(page.locator('#cx-v0-0')).toHaveValue('22');
  expect(errors).toEqual([]);
});
test('Dashboard distinguishes visits, self-reports, wrong exits and graded mastery',async({page,errors})=>{
  await page.goto('/');
  await page.evaluate(()=>{
    localStorage.setItem('knovay.study.v1:physica/projectile',JSON.stringify({v:1,seen:300,done:true,exit:1,mode:'<bad>',note:'<img src=x>'}));
    localStorage.setItem('knovay.study.v1:geoproof/viviani','{');
    localStorage.setItem('kv-learn',JSON.stringify({v:1,lessons:{'pythagorean-theorem':{updated:100,mastery:{passed:true,tries:2}}}}));
  });
  await page.goto('/dashboard/?lab=bad');
  await expect(page.locator('.kd-title dd')).toHaveText(['1','1','1']);
  await expect(page.locator('.kd-picks a').first()).toContainText('Revisit your first exit answer');
  await expect(page.locator('.kd-progress')).toContainText('0 of 1 first exit answers correct');
  await expect(page.locator('#kd-resume')).toHaveAttribute('href','/study/?lab=physica/projectile&mode=learn');
  await expect(page.locator('#kd-app [role=status]')).toContainText('could not be read');
  expect(await page.evaluate(()=>localStorage.getItem('knovay.study.v1:geoproof/viviani'))).toBe('{');
  expect(errors).toEqual([]);
});
test('Standalone study tools open and close, with a route to this lab on the map',async({page,errors},info)=>{
  test.skip(!hasProducts,'needs sibling checkouts');
  await page.goto('https://geoproof.knovay.com/Viviani-Visual.html');
  test.skip(!await page.locator('#aw-data').count(),'companion review branch is not installed');
  await page.locator('.aw-guide').click();
  await expect(page.locator('#aw-help')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#aw-help')).toBeHidden();
  await page.locator('.aw-focus').click();
  await expect(page.locator('.gp-header')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('.gp-header')).toBeVisible();
  if(info.project.name==='desktop'&&await page.locator('.aw-full').count()){
    await page.locator('.aw-full').click();await expect(page.locator('.aw-full')).toHaveAttribute('aria-pressed','true');
    await page.locator('.aw-full').click();await expect(page.locator('.aw-full')).toHaveAttribute('aria-pressed','false');
  }
  await page.locator('.aw-map').click();
  await expect(page.locator('#kd-select')).toHaveValue('geoproof/viviani');
  expect(errors).toEqual([]);
});
