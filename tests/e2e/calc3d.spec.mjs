// Milestone 3A.0: the 3D view (assets/kv/view3d/) and the Calculo 3D reference pages (dev/calculo-3d-reference/, developer
// only). WebGL in a test browser is software rendering (SwiftShader or Mesa), never a real GPU: these tests check
// behaviour, not speed, and every test records which renderer it got. Real-device testing is separate and pending.
import { test, expect, ROOT } from './fixtures.mjs';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const PAGES = ['surface', 'tangent-plane', 'contour-map', 'space-curve', 'vector-field'];
const url = (p, r) => `/dev/calculo-3d-reference/${p}/${r ? `?renderer=${r}` : ''}`;
test.use({ launchOptions: { args: ['--disable-background-networking', '--no-proxy-server', '--enable-unsafe-swiftshader'] } });

async function ready(page) {
  await page.waitForFunction(() => window.kvView3d && window.kvView3d.stats.frames > 0, null, { timeout: 15000 });
  return page.evaluate(() => window.kvView3d.info());
}
const view = (page, f, arg) => page.evaluate(f, arg);

for (const backend of ['ogl', 'three', 'canvas']) {
  test.describe(`drawn with ${backend}`, () => {
    for (const p of PAGES) {
      test(`${p}: draws, fills its readouts, and runs no loop when still`, async ({ page, errors, blocked }, info) => {
        test.skip(info.project.name !== 'desktop', 'every page and backend on desktop');
        await page.goto(url(p, backend));
        const i = await ready(page);
        test.skip(backend !== 'canvas' && i.backend === 'canvas', `WebGL is not available in this browser (${JSON.stringify(i)})`);
        info.annotations.push({ type: 'renderer', description: `${i.backend} / WebGL ${i.webgl} / ${i.renderer}` });
        expect(i.backend).toBe(backend);
        await expect(page.locator('.c3-readouts dd').first()).not.toBeEmpty();
        await expect(page.locator('.v3d-note')).toBeVisible({ visible: backend === 'canvas' });
        const f0 = await view(page, () => window.kvView3d.stats.frames);
        await page.waitForTimeout(800);
        expect(await view(page, () => window.kvView3d.stats.frames), 'demand-driven: no frames while nothing changes').toBe(f0);
        expect(errors).toEqual([]); expect(blocked).toEqual([]);
      });
    }
  });
}

test('keyboard: arrows turn the view, + and − zoom, 0 resets, and each change is announced', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto(url('surface')); await ready(page);
  const stage = page.locator('.v3d-stage'); await stage.focus();
  const cam = () => view(page, () => window.kvView3d.camera);
  const c0 = await cam();
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowUp'); await page.keyboard.press('+');
  const c1 = await cam();
  expect(c1.yaw).toBeGreaterThan(c0.yaw); expect(c1.pitch).toBeGreaterThan(c0.pitch); expect(c1.zoom).toBeGreaterThan(c0.zoom);
  await expect(page.locator('.v3d-live')).toContainText('zoom');
  await page.keyboard.press('0'); expect(await cam()).toEqual(c0);
  for (const name of ['Front', 'Side', 'Top']) { await page.getByRole('button', { name: new RegExp(`^${name}`) }).click(); }
  expect((await cam()).pitch).toBeCloseTo(-Math.PI / 2, 6);
});

test('a draggable point moves by keyboard and by mouse, and its values follow, exactly', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto(url('surface')); await ready(page);
  const handle = page.locator('.v3d-handle'); await handle.focus();
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
  await expect(page.locator('#c3-p')).toHaveText('(0.6, 0.5)');
  await expect(page.locator('#c3-val')).toHaveText('cos(1/2) sin(3/5)');
  await expect(handle).toHaveAttribute('aria-label', /Probe at \(0\.6, 0\.5, /);
  const box = await handle.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 60, box.y + box.height / 2 + 30, { steps: 5 }); await page.mouse.up();
  await expect(page.locator('#c3-p')).not.toHaveText('(0.6, 0.5)');
});

test('picking: clicking the surface puts the probe where the click lands', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto(url('surface')); await ready(page);
  const target = await view(page, () => window.kvView3d.project([-1.5, 1, Math.sin(-1.5) * Math.cos(1)]));
  const box = await page.locator('.v3d-stage').boundingBox();
  await page.mouse.click(box.x + target[0], box.y + target[1]);
  await expect(page.locator('#c3-p')).toHaveText('(-1.5, 1)');
});

test('touch: one pointer turns, two pointers pinch to zoom', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'touch is tested on the phone project');
  await page.goto(url('space-curve')); await ready(page);
  const z0 = (await view(page, () => window.kvView3d.camera)).zoom;
  await view(page, () => {
    const s = document.querySelector('.v3d-stage'), r = s.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const ev = (type, id, x, y) => s.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, isPrimary: id === 1 }));
    ev('pointerdown', 1, cx - 20, cy); ev('pointerdown', 2, cx + 20, cy); ev('pointermove', 2, cx + 80, cy); ev('pointerup', 2, cx + 80, cy); ev('pointerup', 1, cx - 20, cy);
    ev('pointerdown', 3, cx, cy); ev('pointermove', 3, cx + 50, cy); ev('pointerup', 3, cx + 50, cy);
  });
  const c = await view(page, () => window.kvView3d.camera);
  expect(c.zoom).toBeGreaterThan(z0 * 1.5);
  expect(c.yaw).not.toBeCloseTo(-0.6, 3);
  // the view's own buttons are touch-sized
  for (const b of await page.locator('.v3d-btn, .v3d-handle').all()) { const bb = await b.boundingBox(); if (bb) expect(Math.min(bb.width, bb.height)).toBeGreaterThanOrEqual(24); }
});

test('WebGL context loss: the view is rebuilt from its scene when the context comes back', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto(url('tangent-plane', 'ogl'));
  const i = await ready(page); test.skip(i.backend !== 'ogl', 'WebGL is not available in this browser');
  const f0 = await view(page, () => window.kvView3d.stats.frames);
  await page.getByRole('button', { name: 'Simulate a graphics reset' }).click();
  await expect.poll(() => view(page, () => window.kvView3d.stats.restores), { timeout: 8000 }).toBe(1);
  const s = await view(page, () => ({ ...window.kvView3d.stats, backend: window.kvView3d.backend, has: window.kvView3d.has('plane') }));
  expect(s.contextLosses).toBe(1); expect(s.backend).toBe('ogl'); expect(s.has).toBe(true);
  await expect.poll(() => view(page, () => window.kvView3d.stats.frames)).toBeGreaterThan(f0);
  await expect(page.locator('.v3d-note')).toBeHidden();
  expect(errors).toEqual([]);
});

test('WebGL context loss that is never restored: the view falls back to Canvas 2D and says so', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto(url('surface', 'three'));
  const i = await ready(page); test.skip(i.backend !== 'three', 'WebGL is not available in this browser');
  await view(page, () => { const c = document.querySelector('.v3d-canvas'); (c.getContext('webgl2') || c.getContext('webgl')).getExtension('WEBGL_lose_context').loseContext(); });
  await expect(page.locator('.v3d-note')).toContainText('restoring');
  await expect.poll(() => view(page, () => window.kvView3d.backend), { timeout: 8000 }).toBe('canvas');
  await expect(page.locator('.v3d-note')).toContainText('could not be restored');
  await expect(page.locator('#c3-val')).not.toBeEmpty();
});

test('no WebGL at all: Canvas 2D from the start, with the note', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { return /webgl/.test(t) ? null : g.call(this, t, o); }; });
  await page.goto(url('contour-map', 'ogl')); await ready(page);
  expect(await view(page, () => window.kvView3d.backend)).toBe('canvas');
  await expect(page.locator('.v3d-note')).toContainText('could not start WebGL');
});

test('WebGL 1 only: OGL still draws with WebGL; three.js 0.187 cannot and the view falls back to Canvas 2D', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { return t === 'webgl2' ? null : g.call(this, t, o); }; });
  await page.goto(url('surface', 'ogl')); const i = await ready(page);
  test.skip(i.backend === 'canvas', 'WebGL is not available in this browser at all');
  expect(i).toMatchObject({ backend: 'ogl', webgl: 1 });
  await page.goto(url('surface', 'three')); expect((await ready(page)).backend).toBe('canvas');
});

test('a hidden tab draws nothing, and draws once when shown again', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto(url('surface')); await ready(page);
  const frames = () => view(page, () => window.kvView3d.stats.frames);
  await view(page, () => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  const f0 = await frames();
  await view(page, () => window.kvView3d.setCamera({ yaw: 1 })); await page.waitForTimeout(300);
  expect(await frames()).toBe(f0);
  await view(page, () => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect.poll(frames).toBe(f0 + 1);
});

test('creating and destroying views repeatedly leaks no WebGL contexts or memory', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop');
  const warnings = []; page.on('console', (m) => { if (/too many|context/i.test(m.text())) warnings.push(m.text()); });
  await page.goto(url('surface')); await ready(page);
  const cdp = await page.context().newCDPSession(page);
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize; };
  const cycle = (n) => view(page, async (n) => {
    const { createView3d } = await import('/assets/kv/view3d/view3d.js'), M = await import('/assets/kv/view3d/meshes.js');
    for (let k = 0; k < n; k++) {
      const d = document.createElement('div'); d.style.width = '300px'; document.body.append(d);
      const v = await createView3d(d, { backend: k % 2 ? 'three' : 'ogl' });
      v.set('s', M.patch([0, 0, 0], [2, 0, 0], [0, 2, 0], { n: 30 })); v.renderNow(); v.destroy(); d.remove();
    }
  }, n);
  await cycle(5); const h0 = await heap();
  await cycle(40); const h1 = await heap();
  info.annotations.push({ type: 'heap', description: `${(h0 / 1e6).toFixed(1)} MB after 5 cycles, ${(h1 / 1e6).toFixed(1)} MB after 45` });
  expect(h1 - h0, 'JS heap growth over 40 more create/destroy cycles').toBeLessThan(4e6);
  expect(warnings).toEqual([]); expect(errors).toEqual([]);
});

test('shared links: a valid link is used; an invalid or hostile one is refused with a message and changes nothing', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto(url('surface') + '#f=x%5E2-y%5E2&p=1,1'); await ready(page);
  await expect(page.locator('#c3-f')).toHaveValue('x^2-y^2'); await expect(page.locator('#c3-p')).toHaveText('(1, 1)');
  for (const h of ['#f=alert(1)', '#f=constructor', '#f=%E0%A4%A', '#p=1e999,0']) {
    await page.goto('about:blank'); await page.goto(url('surface') + h); await ready(page);
    await expect(page.locator('#c3-f-msg')).toContainText('link');
    await expect(page.locator('#c3-f')).toHaveValue(/sin\(x\) cos\(y\)|^(?!alert)/);
  }
  expect(errors).toEqual([]);
});

test('derivatives page: every table filled, every kind of result shown, no page errors', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto('/dev/calculo-3d-reference/derivatives/');
  await expect(page.locator('#c3-rows tr')).toHaveCount(4);
  await expect(page.locator('#c3-rows tr').first().locator('td').last()).toHaveText('ln(5) + 5/2');
  const kinds = await page.locator('#c3-kinds tr td:nth-child(2)').allTextContents();
  for (const k of ['exact', 'approx (estimate)', 'undefined', 'indeterminate', 'divergent', 'unresolved', 'refused', 'bound']) expect(kinds, k).toContain(k);
  await expect(page.locator('#c3-f-read')).toHaveText('Read as x²y + √x·z + ln(x² + y²)');
  expect(errors).toEqual([]);
});

test.describe('accessibility (axe-core, WCAG 2.2 A and AA)', () => {
  test.use({ bypassCSP: true });
  for (const scheme of ['light', 'dark']) {
    for (const p of [...PAGES, 'derivatives', '']) {
      test(`${scheme}: ${p || 'reference lab hub'}`, async ({ page }, info) => {
        test.skip(info.project.name === 'tablet' || (info.project.name === 'mobile' && scheme === 'dark'), 'desktop both themes, phone light');
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto(`/dev/calculo-3d-reference/${p ? p + '/' : ''}`); await page.waitForTimeout(p && p !== 'derivatives' ? 1500 : 500);
        await page.addScriptTag({ content: AXE });
        const v = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.map((x) => ({ id: x.id, impact: x.impact, nodes: x.nodes.map((n) => n.target.join(' ')).slice(0, 4) })));
        expect(v, JSON.stringify(v, null, 1)).toEqual([]);
      });
    }
  }
});

test('device check page (3B.1): describes the device, warns without WebGL, checks a route page, and gives a summary and a JSON report', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  test.setTimeout(120000);
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('/dev/device-test/?only=B7');
  await expect(page.locator('#device tr', { hasText: '3D graphics' })).toHaveCount(1);
  await expect(page.locator('#route li', { hasText: 'Lagrange multipliers' }).first()).toBeVisible();
  await page.fill('#device-name', 'browser test');
  await page.click('#run');
  await expect(page.locator('#auto-status')).toContainText('Done: 1 pages checked', { timeout: 90000 });
  await expect(page.locator('#auto tr')).toHaveCount(1);
  await expect(page.locator('#out')).toHaveValue(/B7: WebGL|B7: Canvas/);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#download')]);
  const json = JSON.parse(await (await import('node:fs')).promises.readFile(await dl.path(), 'utf8'));
  expect(json.kind).toBe('Calculo 3D device check');
  expect(json.automatic[0].page).toBe('B7');
  expect(json.deviceName).toBe('browser test');
  await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { return /webgl/.test(t) ? null : g.call(this, t, o); }; });
  await page.goto('/dev/device-test/');
  await expect(page.locator('#no-webgl')).toBeVisible();
  await page.goto('/dev/device-test/libraries/');
  await expect(page.locator('#device tr', { hasText: 'openedFrom' })).toHaveCount(1);
  expect(errs).toEqual([]);
});

test('device check page, copy mode (a claude.ai copy): pages tried in a frame on the page; the results file saved through the host, or shown as text', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  test.setTimeout(120000);
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  // as tools/perf/device-check-artifact.mjs sets it, here with the folders of this build (public beta or private
  // preview), relative to /dev/device-test/; first a host that cannot save files
  const pub = fs.existsSync(`${ROOT}/calculo-3d/lagrange-multipliers/index.html`);
  const where = pub ? { lab: '../../calculo-3d/', learn: '../../learn/' } : { lab: '../calculo-3d/', learn: '../learn/' };
  await page.addInitScript((w) => { window.KV_DEVICE_CHECK_COPY = { ...w, config: 'a copy (test)' }; window.claude = { use: async () => null }; }, where);
  await page.goto('/dev/device-test/?only=B7');
  await expect(page.locator('#route a')).toHaveCount(0);
  await expect(page.locator('#route [data-try]')).toHaveCount(8);
  await page.click('[data-try="B7"]');
  const tried = page.frameLocator('.try-box iframe');
  await expect(tried.locator('#c3-sols table')).toBeVisible({ timeout: 20000 });
  await expect(page.locator('[data-try="B7"]')).toHaveText('Close it');
  await page.click('.try-box button');
  await expect(page.locator('.try-box')).toHaveCount(0);
  await expect(page.locator('[data-try="B7"]')).toBeFocused();
  await page.click('#run');
  await expect(page.locator('#auto-status')).toContainText('Done: 1 pages checked (a copy (test))', { timeout: 90000 });
  await page.click('#download');
  await expect(page.locator('#copied')).toContainText('Files cannot be saved from this page here');
  expect(JSON.parse(await page.locator('#out').inputValue()).site).toBe('a copy (test)');
  // a host that saves the file
  await page.addInitScript(() => { window.__saved = []; window.claude = { use: async (n) => (n === 'downloads' ? { save: async (r) => { window.__saved.push(r); return { status: 'saved' }; } } : null) }; });
  await page.goto('/dev/device-test/?only=B7');
  await page.fill('#device-name', 'copy test');
  await page.click('#download');
  await expect(page.locator('#copied')).toHaveText('Saved calculo3d-device-check-copy-test.json.');
  const saved = await page.evaluate(() => window.__saved[0]);
  expect(saved.filename).toBe('calculo3d-device-check-copy-test.json');
  expect(JSON.parse(saved.data).deviceName).toBe('copy test');
  expect(errs).toEqual([]);
});

test('derivative existence: the tangent plane is drawn only where f is shown to be differentiable; the existence table is filled', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(url('tangent-plane')); await ready(page);
  await expect(page.locator('#c3-plane')).toContainText('z =');   // the saddle at (0.6, 0.5): formulas continuous nearby
  const set = async (f, a, b) => {
    await page.fill('#c3-a', a); await page.dispatchEvent('#c3-a', 'change'); await page.fill('#c3-b', b); await page.dispatchEvent('#c3-b', 'change');
    await page.fill('#c3-f', f); await page.dispatchEvent('#c3-f', 'input'); await page.dispatchEvent('#c3-f', 'change'); await page.waitForTimeout(400);
  };
  await set('abs(x) + y', '0', '0.5');
  await expect(page.locator('#c3-plane')).toContainText('does not exist');
  await expect(page.locator('#c3-fx')).toContainText('does not exist');
  await set('sqrt(x^4) + y', '0', '0.5');
  await expect(page.locator('#c3-fx')).toContainText('0');
  await expect(page.locator('#c3-plane')).toContainText('not decided');
  expect(await view(page, () => window.kvView3d.has('plane'))).toBe(false);
  await page.goto(url('derivatives'));
  await expect(page.locator('#c3-exist tr')).toHaveCount(10);
  await expect(page.locator('#c3-exist [data-kind="nonexistent"]').first()).toBeVisible();
  // x|x| at 0 was the one undecided row before Milestone 3B; diffat's product rule now decides it: the derivative is 0
  await expect(page.locator('#c3-exist [data-kind="unresolved"]')).toHaveCount(0);
  await expect(page.locator('#c3-exist tr', { hasText: 'x|x| at x = 0' }).locator('[data-kind="exists"]')).toHaveCount(1);
  expect(errs).toEqual([]);
});

test('contour map: the level curves on the surface can be hidden (for the Canvas fallback, where hidden ones show)', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(url('contour-map', 'canvas')); await ready(page);
  await expect(page.locator('#c3-fallback')).toContainText('Untick');
  expect(await view(page, () => window.kvView3d.has('contours'))).toBe(true);
  await page.getByLabel('Show the level curves on the surface').uncheck();
  expect(await view(page, () => window.kvView3d.has('contours'))).toBe(false);
  expect(await view(page, () => window.kvView3d.has('contours-floor'))).toBe(true);
  await page.getByLabel('Show the level curves on the surface').check();
  expect(await view(page, () => window.kvView3d.has('contours'))).toBe(true);
  expect(errs).toEqual([]);
});
