import {test, expect} from './fixtures.mjs';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const trigger = page => page.getByRole('button', {name: 'Share result', exact: true});
const preview = page => page.getByRole('dialog');
const message = page => preview(page).getByRole('img').getAttribute('aria-label');

async function hanoi(page) {
  await page.goto('/games/?student=private-token#/hanoi');
  await page.locator('[data-seg=n] [data-value="3"]').click();
  await expect(trigger(page)).toHaveCount(0);
  for (const peg of [0,2,0,1,2,1,0,2,1,0,1,2,0,2]) {
    await page.locator('[data-peg="' + peg + '"]').click();
  }
  await expect(trigger(page)).toBeVisible();
}

test('a real solve offers a clean deep link, a local image and a keyboard-accessible preview', async ({page, blocked, errors}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator,'share',{value:undefined});
    Object.defineProperty(navigator,'clipboard',{value:{writeText: async text => { window.copied = text; }}});
  });
  await hanoi(page);
  await trigger(page).focus();
  await page.keyboard.press('Enter');
  const modal = preview(page);
  await expect(modal).toBeVisible();
  const post = await message(page);
  expect(post).toMatch(/^Tower of Hanoi · Knovay\n7 moves · 3 disks · Time \d+:\d\d\nYour turn! https:\/\/knovay\.com\/games\/#\/hanoi$/);
  await expect(modal.getByText('Share via…')).toHaveCount(0);
  const links = await modal.getByRole('link').evaluateAll(links => links.map(a => [a.href,a.rel,a.target]));
  expect(links.map(([url]) => new URL(url).hostname)).toEqual(['wa.me','twitter.com','bsky.app']);
  for (const [url,rel,target] of links) {
    expect(new URL(url).searchParams.get('text')).toBe(post);
    expect(rel).toContain('noreferrer');
    expect(target).toBe('_blank');
  }
  expect(await page.evaluate(() => window.copied)).toBeUndefined();
  await modal.getByText('Copy message').click();
  await expect(modal.getByRole('status')).toContainText('copied');
  expect(await page.evaluate(() => window.copied)).toBe(post);
  const download = page.waitForEvent('download');
  await modal.getByText('Save image').click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('knovay-hanoi.png');
  const bytes = readFileSync(await file.path());
  expect(bytes.toString('ascii',1,4)).toBe('PNG');
  expect([bytes.readUInt32BE(16),bytes.readUInt32BE(20)]).toEqual([1200,750]);
  expect(bytes.length).toBeGreaterThan(10000);
  expect(await modal.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(blocked.filter(url => /wa\.me|twitter\.com|bsky\.app/.test(url))).toEqual([]);
  await page.addScriptTag({content:axe});
  const violations = await page.evaluate(async () => (await window.axe.run('.kg-share', {
    runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
  })).violations.map(v => v.id));
  expect(violations).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(modal).toHaveCount(0);
  await expect(trigger(page)).toBeFocused();
  await page.locator('[data-act=reset]').click();
  await expect(trigger(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('device sharing is opt-in, cancellation is quiet and blocked clipboard leaves selectable text', async ({page, errors}) => {
  await page.addInitScript(() => {
    window.shared = [];
    Object.defineProperty(navigator,'canShare',{value:() => false});
    Object.defineProperty(navigator,'share',{value:async data => {
      window.shared.push(data);
      if (window.shared.length < 3) throw new DOMException('test',window.shared.length === 1 ? 'AbortError' : 'NotAllowedError');
    }});
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async () => { throw new Error('blocked'); }}});
  });
  await page.goto('/games/#/doors');
  await page.locator('.dr-door').first().click();
  await page.locator('[data-act=stay]').click();
  await trigger(page).click();
  const post = await message(page);
  expect(post).toMatch(/^(Three doors · Knovay)\n(I won!|I lost) · Stayed\nYour turn! https:\/\/knovay\.com\/games\/#\/doors$/);
  expect(await page.evaluate(() => window.shared.length)).toBe(0);
  const share = preview(page).getByText('Share via…');
  await share.click();
  await expect(preview(page).getByRole('status')).toBeEmpty();
  await share.click();
  await expect(preview(page).getByRole('status')).toContainText('unavailable');
  await share.click();
  const payload = await page.evaluate(() => window.shared[2]);
  expect(payload.text+' '+payload.url).toBe(post);
  await preview(page).getByText('Copy message').click();
  await expect(preview(page).getByRole('textbox')).toHaveValue(post);
  await expect(preview(page).getByRole('textbox')).toBeFocused();
  await page.goto('/games/#/sudoku');
  await expect(page.locator('.game-sudoku')).toBeVisible();
  await expect(preview(page)).toHaveCount(0);
  await expect(trigger(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('devices that can share files get the illustrated PNG with the challenge link', async ({page, errors}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator,'canShare',{value:data => data.files?.[0]?.type === 'image/png'});
    Object.defineProperty(navigator,'share',{value:async data => {
      const [file] = data.files;
      window.sent = { text:data.text, name:file.name, size:file.size, type:file.type };
    }});
  });
  await page.goto('/games/#/doors');
  await page.locator('.dr-door').first().click();
  await page.locator('[data-act=stay]').click();
  await trigger(page).click();
  const shareImage = preview(page).getByText('Share image');
  await expect(shareImage).toBeVisible();
  expect(await page.evaluate(() => window.sent)).toBeUndefined();
  await shareImage.click();
  const sent = await page.evaluate(() => window.sent);
  expect(sent).toMatchObject({ text: await message(page), name:'knovay-doors.png', type:'image/png' });
  expect(sent.size).toBeGreaterThan(10000);
  expect(errors).toEqual([]);
});

test('daily equation shares no answers, supports restored games and changes language without losing the result', async ({page, errors}) => {
  await page.goto('/games/#/daily/equation');
  const solution = await page.evaluate(() => window.KG.games.find(g => g.id === 'equation')._test.dailyEquation(window.KG.dayNumber()));
  for(const ch of solution+'!') await page.locator('.eq-key[data-k="'+(ch === '!' ? 'Enter' : ch)+'"]').click();
  await trigger(page).click();
  expect(await message(page)).toMatch(/1\/6 guesses\nYour turn! https:\/\/knovay\.com\/games\/#\/daily\/equation$/);
  expect(await message(page)).not.toContain(solution);
  await preview(page).getByRole('button',{name:'Close'}).click();
  await page.locator('#kv-language').selectOption('es');
  await page.reload();
  await page.getByRole('button',{name:'Compartir resultado'}).click();
  expect(await message(page)).toContain('Intentos 1/6');
  expect(await message(page)).not.toContain(solution);
  await page.keyboard.press('Escape');
  await page.locator('#kv-language').selectOption('en');
  await expect(trigger(page)).toBeVisible();
  expect(errors).toEqual([]);
});

test('a two-player win identifies the winner and starting over removes the old score', async ({page, errors}) => {
  await page.goto('/games/#/four');
  await page.locator('[data-seg="mode"] [data-value="pvp"]').click();
  for (const col of '121212') await page.keyboard.press(col);
  await expect(trigger(page)).toHaveCount(0);
  await page.keyboard.press('1');
  await trigger(page).click();
  expect(await message(page)).toContain('Player 1 wins · 7 moves');
  await page.keyboard.press('Escape');
  await page.locator('[data-act=new]').click();
  await expect(trigger(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a timed round can share zero points and never shares the last question or answer', async ({page, errors}) => {
  await page.clock.install();
  await page.goto('/games/#/sprint');
  await page.locator('[data-act=start]').click();
  await expect(trigger(page)).toHaveCount(0);
  await page.clock.fastForward(61000);
  await trigger(page).click();
  expect(await message(page)).toBe('Mental math sprint · Knovay\n0 correct · Time 1:00\nYour turn! https://knovay.com/games/#/sprint');
  await page.keyboard.press('Escape');
  await page.locator('[data-act=start]').click();
  await expect(trigger(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('the daily overview shares a finished set only, without any stored detail', async ({page, errors}) => {
  await page.goto('/games/#/daily');
  await expect(page.locator('.dc-item').first()).toBeVisible();
  await expect(trigger(page)).toHaveCount(0);
  const count = await page.evaluate(() => {
    const kg=window.KG, day=kg.dayNumber(), ids=kg.daily.lineup;
    const results=Object.fromEntries(ids.map((id,i) => [id,{status:i ? 'solved':'missed',ms:1000,detail:'Private answer'}]));
    kg.store('knovay-daily-v1').save({days:{[day]:{results,partial:{}}}});
    return ids.length;
  });
  await page.reload();
  await trigger(page).click();
  const post = await message(page);
  expect(post).toContain((count-1)+'/'+count+' solved');
  expect(post).toContain('https://knovay.com/games/#/daily');
  expect(post).not.toContain('Private answer');
  expect(errors).toEqual([]);
});
