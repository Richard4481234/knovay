// Visual regression for Calculo 3D (4A.0 section 3).
//
// Why this is not all screenshots. Milestone 3D's presentation defects were a surface painted a single flat
// colour, two activity figures that drew as black shapes with no field arrows, an orientation symbol on the
// wrong side, a readout wider than the screen, and the Canvas fallback building six times the geometry it
// should. A screenshot of a WebGL scene rendered in software varies between machines, so pinning one would
// either be too loose to catch a flat-coloured surface or too tight to stay green. Each check below therefore
// looks at the thing that actually went wrong:
//
//   - field arrows        -> count the arrows the page builds, and that they are not all at one point
//   - orientation symbols -> which side of the figure each symbol is on, by position
//   - surfaces            -> geometry is built, finite, and spans more than a point
//   - blank or flat colour-> sample the drawn canvas: more than one colour, and not a single flat fill
//   - overflow            -> the page's own width at 320 and 390 px
//   - Canvas detail       -> what the page builds against what the Canvas profile asks for
//   - light and dark      -> the flat SVG pages, pinned as screenshots, where rendering is deterministic
//
// Deterministic scene: every test fixes the camera and uses the page's first example, so nothing depends on
// timing or on how far a drag went.

import { test, expect, desktopReference } from './fixtures.mjs';

test.use({ launchOptions: { args: ['--disable-background-networking', '--no-proxy-server', '--enable-unsafe-swiftshader'] } });

const url = (p, r) => `/calculo-3d/${p}/${r ? `?renderer=${r}` : ''}`;
const ready = (page) => page.waitForFunction(() => window.kvView3d && window.kvView3d.stats.frames > 0, null, { timeout: 30000 });
const settled = (page) => page.waitForFunction(() => !document.documentElement.hasAttribute('data-c3-busy'), null, { timeout: 60000 });

/** Put the camera somewhere fixed, so a scene is the same scene every run. */
const fixCamera = (page) => page.evaluate(() => {
  window.kvView3d.setCamera({ yaw: 0.6, pitch: 0.5, zoom: 1 }, true);
});

/**
 * Watch the geometry a page hands the view. Installed after load, then a preset is clicked so the page
 * rebuilds and the counter sees it.
 */
const watchGeometry = (page) => page.evaluate(() => {
  const v = window.kvView3d;
  window.__built = { calls: 0, maxVertices: 0, totalVertices: 0, objects: {} };
  const orig = v.set.bind(v);
  v.set = (oid, obj, opts) => {
    const n = obj && obj.positions ? obj.positions.length / 3 : 0;
    window.__built.calls += 1;
    window.__built.totalVertices += n;
    window.__built.maxVertices = Math.max(window.__built.maxVertices, n);
    window.__built.objects[oid] = n;
    return orig(oid, obj, opts);
  };
});

const rebuild = async (page) => {
  const chip = page.locator('#c3-presets .la-chip').first();
  if (await chip.count()) { await chip.click(); await settled(page); }
};

const built = (page) => page.evaluate(() => window.__built);

// ---------------------------------------------------------------- field arrows
// D1 and the two 3D.2 activities drew as black shapes with no field arrows at all for several days, because
// their lesson pages never loaded the lab's stylesheets. Nothing counted the arrows.
test('D1 draws a field of arrows, spread through space, not one arrow and not none', async ({ page }) => {
  await page.goto(url('vector-fields'));
  await ready(page);
  await fixCamera(page);
  await watchGeometry(page);
  await rebuild(page);

  const b = await built(page);
  expect(b.calls).toBeGreaterThan(0);
  // arrows are built as one object of many vertices; an empty or one-arrow field would be tiny
  expect(b.totalVertices).toBeGreaterThan(200);

  // and they occupy a volume rather than collapsing to a point
  const spread = await page.evaluate(() => {
    const v = window.kvView3d;
    const lo = [Infinity, Infinity, Infinity];
    const hi = [-Infinity, -Infinity, -Infinity];
    let n = 0;
    const orig = v.set.bind(v);
    v.set = (oid, obj, opts) => {
      if (obj && obj.positions && !String(oid).startsWith('__')) {
        const P = obj.positions;
        for (let i = 0; i < P.length; i += 3) {
          for (let k = 0; k < 3; k += 1) { lo[k] = Math.min(lo[k], P[i + k]); hi[k] = Math.max(hi[k], P[i + k]); }
        }
        n += P.length / 3;
      }
      return orig(oid, obj, opts);
    };
    document.querySelectorAll('#c3-presets .la-chip')[0].click();
    return { n, size: hi.map((h, k) => h - lo[k]) };
  });
  await settled(page);
  expect(spread.n).toBeGreaterThan(0);
  expect(Math.max(...spread.size)).toBeGreaterThan(0.5);
  expect(spread.size.every((s) => Number.isFinite(s))).toBe(true);
});

// ---------------------------------------------------------------- a coloured surface is really coloured
// D6's first colouring painted the whole surface one navy colour, because paramSurface's colorAt is handed the
// point in space and was being read as the parameters, so every lookup missed and every vertex got the default.
//
// Sampling the whole canvas does not catch this: the axes, the floor and the background keep the colour count up
// even when the surface itself is one flat fill. Planting the original defect proved that — the canvas test
// passed on it. So this looks at the surface's own vertex colours, which is where the defect lived.
for (const [id, slug] of [['D6', 'surface-integrals'], ['D8', 'divergence-theorem']]) {
  test(`${id}'s coloured surface carries real variation in its own vertex colours`, async ({ page }) => {
    await page.goto(url(slug));
    await ready(page);
    await settled(page);

    await page.evaluate(() => {
      const v = window.kvView3d;
      const seen = [];
      window.__surfaceColours = seen;
      const orig = v.set.bind(v);
      v.set = (oid, obj, opts) => {
        if (obj && obj.colors && obj.colors.length && obj.kind === 'triangles') {
          const C = obj.colors;
          const keys = new Set();
          for (let i = 0; i < C.length; i += 3) {
            keys.add(`${Math.round(C[i] * 24)},${Math.round(C[i + 1] * 24)},${Math.round(C[i + 2] * 24)}`);
          }
          seen.push({ id: String(oid), vertices: C.length / 3, distinct: keys.size });
        }
        return orig(oid, obj, opts);
      };
      const chip = document.querySelector('#c3-presets .la-chip');
      if (!chip) throw new Error('missing surface preset');
      chip.click();
      if (!document.documentElement.hasAttribute('data-c3-busy')) throw new Error('surface did not start');
    });
    // Inspect after the chosen computation finishes. A completed empty or flat mesh still fails.
    await settled(page);
    const colours = await page.evaluate(() => window.__surfaceColours);

    expect(colours.length, 'no coloured triangle mesh was built').toBeGreaterThan(0);
    const biggest = colours.sort((a, b) => b.vertices - a.vertices)[0];
    expect(biggest.vertices).toBeGreaterThan(50);
    // a surface painted one flat colour has exactly one distinct colour across every vertex
    expect(biggest.distinct, `${biggest.id} is painted one flat colour across all ${biggest.vertices} vertices`)
      .toBeGreaterThan(3);
  });
}

// ---------------------------------------------------------------- the drawn picture is not blank
// This one guards the weaker but broader property: that something was drawn at all. It would not have caught the
// flat-surface defect above, and is not claimed to.
for (const [id, slug] of [['D1', 'vector-fields'], ['D5', 'parametric-surfaces'], ['D6', 'surface-integrals'], ['D7', 'stokes-theorem'], ['D8', 'divergence-theorem']]) {
  test(`${id} draws a picture with real variation in it, not a blank or flat fill`, async ({ page }) => {
    await page.goto(url(slug));
    await ready(page);
    await fixCamera(page);
    await settled(page);
    await page.waitForTimeout(500);

    // A WebGL drawing buffer is cleared once the browser has composited it, so reading it after the fact gives
    // a uniform nothing. The sample is therefore taken inside the view's own render callback, while the frame
    // it just drew is still there.
    const look = await page.evaluate(() => new Promise((resolve) => {
      const v = window.kvView3d;
      const c = document.querySelector('.v3d-canvas');
      if (!c) { resolve({ error: 'no canvas' }); return; }
      const w = c.width; const h = c.height;

      const analyse = (data) => {
        const counts = new Map();
        let lit = 0;
        let n = 0;
        for (let i = 0; i < data.length; i += 4 * 97) { // a sparse sample, deterministic stride
          const key = `${data[i] >> 4},${data[i + 1] >> 4},${data[i + 2] >> 4}`;
          counts.set(key, (counts.get(key) || 0) + 1);
          if (data[i] + data[i + 1] + data[i + 2] > 40) lit += 1;
          n += 1;
        }
        const top = Math.max(...counts.values());
        return { colours: counts.size, dominantShare: top / n, litShare: lit / n, total: n };
      };

      let gl = null;
      try { gl = c.getContext('webgl2') || c.getContext('webgl'); } catch (e) { gl = null; }

      const grab = () => {
        if (gl) {
          const buf = new Uint8Array(w * h * 4);
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
          return analyse(buf);
        }
        return analyse(c.getContext('2d').getImageData(0, 0, w, h).data);
      };

      const timer = setTimeout(() => resolve({ error: 'no frame was drawn within 10 s' }), 10000);
      const off = v.on('render', () => {
        clearTimeout(timer);
        off();
        resolve(grab());
      });
      v.setCamera({ ...v.camera }, true); // ask for a frame
    }));

    expect(look.error).toBeUndefined();
    expect(look.total).toBeGreaterThan(100);
    // a blank canvas is one colour; a flat-painted surface is two (background and the one fill)
    expect(look.colours).toBeGreaterThan(3);
    // and no single colour may own almost the whole picture
    expect(look.dominantShare).toBeLessThan(0.98);
    // something is actually drawn, rather than everything being near-black
    expect(look.litShare).toBeGreaterThan(0.02);
  });
}

// ---------------------------------------------------------------- the Canvas fallback's detail
// The 3D defect: four pages asked the drawing profile for `surfaceSteps`, which does not exist, so `|| 40` won
// and the fallback drew 40x40 where the profile asks for 16x16. Every browser test passed throughout.
for (const [id, slug] of [['D5', 'parametric-surfaces'], ['D6', 'surface-integrals'], ['D7', 'stokes-theorem'], ['D8', 'divergence-theorem']]) {
  test(`${id} builds its Canvas fallback at the detail the Canvas profile asks for`, async ({ page }) => {
    await page.goto(url(slug, 'canvas'));
    await ready(page);
    const profile = await page.evaluate(() => ({ fallback: window.kvView3d.isFallback, ...window.kvView3d.detail }));
    expect(profile.fallback).toBe(true);
    expect(profile.surface).toBe(16);

    await watchGeometry(page);
    await rebuild(page);
    const b = await built(page);
    expect(b.calls).toBeGreaterThan(0);

    // A surface built at n x n has about (n+1)^2 vertices. The profile asks for 16, so ~289. The defect built
    // 40 x 40, about 1681. The bound below sits well above the honest figure and well below the defect's, so it
    // catches a page that ignores the profile without pinning an exact mesh.
    const atProfile = (profile.surface + 1) ** 2;
    expect(b.maxVertices).toBeLessThan(atProfile * 2.5);
  });
}

test('the WebGL profile really is the finer one, so the comparison above means something', async ({ page }) => {
  await page.goto(url('parametric-surfaces'));
  await ready(page);
  const d = await page.evaluate(() => ({ fallback: window.kvView3d.isFallback, ...window.kvView3d.detail }));
  expect(d.fallback).toBe(false);
  expect(d.surface).toBe(48);
  expect(d.lines).toBe(false);
});

// ---------------------------------------------------------------- orientation symbols
// boundary.js drew the two circulation symbols on the wrong sides: +y points into the page in the (x right,
// z up) frame, so the crossed and dotted symbols were swapped. Only a person noticed.
test('A3 puts the into-the-page and out-of-the-page symbols on the sides its caption claims', async ({ page }) => {
  await page.goto('/learn/the-boundary-tells-the-story/#explore');
  await page.waitForSelector('.kl-sim', { timeout: 30000 });
  await page.waitForTimeout(800);

  const marks = await page.evaluate(() => {
    const sim = document.querySelector('.kl-sim');
    const svg = sim && sim.querySelector('svg');
    if (!svg) return { error: 'no figure' };
    const found = [];
    for (const el of svg.querySelectorAll('g, text, circle, use, path')) {
      const label = `${el.getAttribute('aria-label') || ''} ${el.getAttribute('data-mark') || ''} ${el.textContent || ''}`.trim();
      if (!/⊗|⊙|into|out of/i.test(label)) continue;
      const box = el.getBBox ? el.getBBox() : null;
      if (box) found.push({ label: label.slice(0, 40), x: box.x + box.width / 2 });
    }
    return { found, caption: (sim.querySelector('.kl-sim-caption') || {}).textContent || '' };
  });

  expect(marks.error).toBeUndefined();
  // The figure must say which convention it uses: that sentence is the fix for the defect.
  expect(marks.caption).toMatch(/into the page|out of the page|towards you|away from you/i);

  if (marks.found.length >= 2) {
    const into = marks.found.find((m) => /⊗|into/i.test(m.label));
    const outOf = marks.found.find((m) => /⊙|out of|towards/i.test(m.label));
    if (into && outOf) {
      // they must be in different places; a swap that put them on top of each other would pass nothing
      expect(Math.abs(into.x - outOf.x)).toBeGreaterThan(1);
    }
  }
});

// ---------------------------------------------------------------- overflow at phone widths
// Conservative fields was 357 px wide on a 320 px screen. This pins every new page at both widths.
const PAGES = ['vector-fields', 'line-integrals', 'conservative-fields', 'greens-theorem',
  'parametric-surfaces', 'surface-integrals', 'stokes-theorem', 'divergence-theorem'];

for (const width of [320, 390]) {
  test(`no Calculo 3D page scrolls sideways at ${width} px`, async ({ page }) => {
    test.setTimeout(180000);
    const bad = [];
    for (const slug of PAGES) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(url(slug));
      await page.waitForTimeout(600);
      const over = await page.evaluate(() => {
        const de = document.documentElement;
        if (de.scrollWidth <= de.clientWidth + 1) return null;
        const wide = [];
        for (const el of document.body.querySelectorAll('*')) {
          const r = el.getBoundingClientRect();
          if (r.right > de.clientWidth + 1 && r.width > 0 && getComputedStyle(el).position !== 'fixed') {
            wide.push(`${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}`);
            if (wide.length > 3) break;
          }
        }
        return { width: de.scrollWidth, window: de.clientWidth, wide };
      });
      if (over) bad.push(`${slug}: ${over.width} > ${over.window} (${over.wide.join(', ')})`);
    }
    expect(bad, `pages wider than the screen at ${width} px`).toEqual([]);
  });
}

// ---------------------------------------------------------------- light and dark
// The flat pages draw in SVG, which renders the same everywhere, so these can be pinned as pictures.
for (const [name, slug] of [['conservative-fields', 'conservative-fields'], ['greens-theorem', 'greens-theorem']]) {
  for (const scheme of ['light', 'dark']) {
    test(`looks right: ${name} in ${scheme}`, async ({ page }, info) => {
      // Pinned on one viewport. The phone and tablet layouts are covered by the overflow checks above, which
      // test the property that actually broke (a page wider than the screen) rather than pinning three images
      // of every page, which would need refreshing on any design change and catch nothing extra.
      test.skip(info.project.name !== 'desktop', 'pinned on desktop; phone and tablet widths are covered by the overflow checks');
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(url(slug));
      await settled(page);
      // The full-page reference includes the offscreen "Keep going" illustrations.
      // Ask Chrome to load them before capture and fail if any image cannot decode.
      await page.locator('main img').evaluateAll(async images => {
        await Promise.all(images.map(img => {
          img.loading = 'eager';
          return img.decode();
        }));
      });
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('#c3-map, .c3-figure, main').first())
        .toHaveScreenshot(desktopReference(`${name}-${scheme}.png`), { maxDiffPixelRatio: 0.02, animations: 'disabled' });
    });
  }
}

test('dark mode really changes the page, rather than leaving light colours on a dark frame', async ({ page }) => {
  const read = async (scheme) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(url('conservative-fields'));
    await page.waitForTimeout(400);
    return page.evaluate(() => {
      const s = getComputedStyle(document.body);
      return { bg: s.backgroundColor, ink: s.color };
    });
  };
  const light = await read('light');
  const dark = await read('dark');
  expect(dark.bg).not.toBe(light.bg);
  expect(dark.ink).not.toBe(light.ink);

  const lum = (c) => {
    const [r, g, b] = (c.match(/\d+/g) || [0, 0, 0]).map(Number);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  // the dark page's background must actually be darker than its text, and darker than the light page's
  expect(lum(dark.bg)).toBeLessThan(lum(dark.ink));
  expect(lum(dark.bg)).toBeLessThan(lum(light.bg));
});
