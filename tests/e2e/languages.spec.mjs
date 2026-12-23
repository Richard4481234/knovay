import {test, expect, registry, hasProducts} from './fixtures.mjs';

const menu = page=>page.locator('#kv-language');
const fits = async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1)).toBe(true);

test('the language switch is reversible, remembers the choice and covers every catalog title',async({page,errors})=>{
  await page.goto('/');
  await expect(menu(page)).toHaveAccessibleName('Language');
  await expect(menu(page).locator('option')).toHaveText(['English','Español','简体中文','Français','Português (Brasil)','Deutsch','日本語']);
  const initial=await page.locator('h1').textContent();
  expect(await page.evaluate(strings=>strings.filter(t=>window.KvMessages[t]?.length!==6 || !window.KvMessages[t].every(Boolean)),registry.items.flatMap(i=>[i.title,i.description]))).toEqual([]);
  await menu(page).selectOption('es');
  await expect(page.locator('html')).toHaveAttribute('lang','es');
  await expect(page.locator('h1')).toContainText('Matemáticas y física');
  await fits(page);
  await page.reload();
  await expect(menu(page)).toHaveAccessibleName('Idioma');
  await page.locator('#at-switch').click();
  await expect(page.locator('#at-switch')).toContainText('Volver al planeta');
  await menu(page).selectOption('zh');
  await expect(page.locator('#at-switch')).toContainText('返回行星');
  await expect(page.locator('html')).toHaveAttribute('lang','zh-Hans');
  await expect(menu(page)).toHaveAccessibleName('语言');
  await fits(page);
  await menu(page).selectOption('en');
  await expect(page.locator('#at-switch')).toContainText('Back to planet');
  await expect(page.locator('h1')).toHaveText(initial);
  expect(errors).toEqual([]);
});

test('localized titles are searchable while the original record and URL stay intact',async({page,errors})=>{
  await page.goto('/explore/');
  for (const [code,query,id] of [['es','pitagoras','geoproof/pythagorean-theorem'],['zh','抛体运动','physica/projectile'],['zh','勾股定理','geoproof/pythagorean-theorem'],
    ['fr','theoreme de pythagore','geoproof/pythagorean-theorem'],['de','schiefer wurf','physica/projectile'],
    ['pt','lancamento obliquo','physica/projectile'],['ja','放物運動','physica/projectile'],['ja','三平方の定理','geoproof/pythagorean-theorem'],['en','projectile motion','physica/projectile']]){
    await menu(page).selectOption(code);
    const top=await page.evaluate(async q=>(await window.KvLoadIndex()).search(q).results[0]?.item.id,query);
    expect(top).toBe(id);
  }
  expect(errors).toEqual([]);
});

test('additional languages persist across domains and preserve the experiment',async({page,errors})=>{
  test.skip(!hasProducts,'Requires sibling checkouts');
  await page.goto('https://physica.knovay.com/projectile_simulator.html');
  await page.locator('#hNum').fill('8');
  for(const [code,tag,label,title] of [['fr','fr','Langue','Mouvement d’un projectile'],['de','de','Sprache','Schiefer Wurf'],['ja','ja','言語','放物運動'],['pt','pt-BR','Idioma','Lançamento oblíquo']]){
    await menu(page).selectOption(code);
    await expect(menu(page)).toHaveAccessibleName(label);
    await expect(page.locator('html')).toHaveAttribute('lang',tag);
    await expect(page.locator('h1').first()).toContainText(title);
    await expect(page.locator('#hNum')).toHaveValue('8');
    await fits(page);
  }
  await page.goto('/explore/');
  await expect(menu(page)).toHaveValue('pt');
  await expect(page.locator('html')).toHaveAttribute('lang','pt-BR');
  await expect(page.locator('h1')).toContainText('Explorar');
  await menu(page).selectOption('en');
  await expect(page.locator('h1')).toContainText('Explore');
  expect(errors).toEqual([]);
});

test('preference follows all four satellite origins and no language switch reloads a simulation',async({page,errors})=>{
  test.skip(!hasProducts,'Requires sibling checkouts');
  await page.goto('/dashboard/');
  await menu(page).selectOption('es');
  for(const host of ['geoproof','calculo','physica','uil']){
    await page.goto('https://'+host+'.knovay.com/');
    await expect(menu(page)).toHaveValue('es');
    await expect(page.locator('html')).toHaveAttribute('lang','es');
    await fits(page);
  }
  await page.goto('https://geoproof.knovay.com/Viviani-Visual.html');
  await page.locator('.aw-guide').click();
  await expect(page.locator('#aw-help')).toContainText('Mueve el punto');
  await menu(page).selectOption('zh');
  await expect(page.locator('#aw-help')).toBeVisible();
  await expect(page.locator('h1')).toContainText('维维亚尼定理');
  await fits(page);
  await page.goto('https://physica.knovay.com/projectile_simulator.html');
  await expect(menu(page)).toHaveValue('zh');
  await page.locator('#hNum').fill('8');
  await menu(page).selectOption('en');
  await expect(page.locator('#hNum')).toHaveValue('8');
  await page.goto('/notebook/');
  await expect(menu(page)).toHaveValue('en');
  expect(errors).toEqual([]);
});

test('the lab frame shares the current language and notes remain literal, even if they match a translation',async({page,errors})=>{
  test.skip(!hasProducts,'Requires Physica');
  await page.goto('/study/?lab=physica/projectile&mode=learn');
  const frame=page.frameLocator('#ks-left iframe');
  await expect(frame.locator('#hNum')).toHaveValue('0');
  await page.locator('#note').fill('Home');
  await frame.locator('#hNum').fill('9');
  await menu(page).selectOption('zh');
  await expect(frame.locator('html')).toHaveAttribute('lang','zh-Hans');
  await expect(page.locator('.ks-mobile-run')).toContainText('跳到实验');
  await expect(frame.locator('#kv-language')).toHaveCount(0);
  await expect(frame.locator('#hNum')).toHaveValue('9');
  await expect(page.locator('#note')).toHaveValue('Home');
  await page.locator('#save').click();
  await page.goto('/notebook/');
  await expect(page.locator('.ks-note')).toHaveText('Home');
  await menu(page).selectOption('es');
  await expect(page.locator('.ks-note')).toHaveText('Home');
  expect(errors).toEqual([]);
});

test('language switching still works when persistence is unavailable',async({page,errors})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(document,'cookie',{get(){throw new Error('Blocked');},set(){throw new Error('Blocked');}});
    Object.defineProperty(window,'localStorage',{get(){throw new Error('Blocked');}});
  });
  await page.goto('/');
  await menu(page).selectOption('es');
  await expect(page.locator('h1')).toContainText('Matemáticas y física');
  await menu(page).selectOption('zh');
  await expect(page.locator('h1')).toContainText('数学与物理');
  expect(errors).toEqual([]);
});

test('filtered GeoProof results and user queries survive a language change',async({page,errors})=>{
  await page.goto('/explore/?product=geoproof&type=simulation');
  const status=page.locator('[data-kv-status]');
  await expect(status).toContainText('77');
  await menu(page).selectOption('de');
  await expect(status).toContainText('77');
  await expect(status).toContainText('Simulationen');
  await expect(page.locator('#kv-q')).toHaveAttribute('placeholder',/Pythagoras/);
  const query='ピタゴラス';
  await page.locator('#kv-q').fill(query);
  await expect(status).toContainText(query);
  await expect(page.locator('[data-kv-results] [data-kv-id]').first()).toHaveAttribute('data-kv-id','geoproof/pythagorean-theorem');
  await menu(page).selectOption('ja');
  await expect(page.locator('#kv-q')).toHaveValue(query);
  await expect(status).toContainText('シミュレーション');
  expect(new URL(page.url()).searchParams.get('product')).toBe('geoproof');
  expect(errors).toEqual([]);
});
