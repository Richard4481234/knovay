// The shared "Knovay labs" strip: drift detection and the rewrite that keeps 185 lab pages in step.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCanonical, navFor, checkPage, syncPage, checkSwitcher, checkCanonical, DESTINATIONS } from '../../tools/shared-nav.mjs';

const canon = loadCanonical();
const variant = Object.keys(canon.variants)[0];
const page = (head, nav) => `<!doctype html><html><head><title>t</title>${head}</head><body>${nav}<main>lab</main></body></html>`;
const good = (lab) => page(`<!--kv-strip-head:${variant}-->${canon.variants[variant]}<!--/kv-strip-head-->`, `<!--kv-strip-->${navFor(canon, lab)}<!--/kv-strip-->`);

test('canonical strip offers every product, the platform home and search', () => {
  assert.deepEqual(checkCanonical(canon), []);
  assert.match(canon.html, /href="https:\/\/knovay\.com\/explore\/"/);
  assert.match(canon.html, /aria-label="Knovay labs"/);
});

test('the current lab is marked with aria-current, exactly once', () => {
  for (const lab of ['geoproof', 'physica', 'calculo']) {
    const nav = navFor(canon, lab);
    assert.equal((nav.match(/aria-current="page"/g) || []).length, 1, lab);
    assert.match(nav, new RegExp(`href="https://${lab}\\.knovay\\.com/" aria-current="page"`));
  }
  assert.doesNotMatch(canon.html, /aria-current/);
});

test('an up-to-date page passes, and syncing it changes nothing', () => {
  const s = good('physica');
  assert.deepEqual(checkPage(s, 'physica', canon).problems, []);
  assert.equal(syncPage(s, 'physica', canon), null);
});

test('drift is detected: edited styles, edited links, a wrong current page, a second strip, missing markers', () => {
  const s = good('geoproof');
  const styleDrift = s.replace(canon.variants[variant], canon.variants[variant].replace(/}/, ';color:red}'));
  assert.ok(checkPage(styleDrift, 'geoproof', canon).problems.some((p) => /styles differ/.test(p)));
  const linkDrift = s.replace('>Calculo<', '>Calculus<');
  assert.ok(checkPage(linkDrift, 'geoproof', canon).problems.some((p) => /markup differs/.test(p)));
  assert.ok(checkPage(s, 'calculo', canon).problems.some((p) => /markup differs/.test(p)), 'aria-current on the wrong lab');
  const twice = s.replace('<main>', navFor(canon, 'geoproof') + '<main>');
  assert.ok(checkPage(twice, 'geoproof', canon).problems.includes('more than one strip'));
  const noEnd = s.replace('<!--/kv-strip-->', '');
  assert.ok(checkPage(noEnd, 'geoproof', canon).problems.some((p) => /end marker/.test(p)));
});

test('sync repairs a drifted page and is idempotent; content outside the regions is untouched', () => {
  const drifted = good('calculo').replace('>GeoProof<', '>Geo Proof<').replace('<main>lab</main>', '<main>lab <b>content</b></main>');
  const fixed = syncPage(drifted, 'calculo', canon);
  assert.ok(fixed);
  assert.deepEqual(checkPage(fixed, 'calculo', canon).problems, []);
  assert.equal(syncPage(fixed, 'calculo', canon), null);
  assert.match(fixed, /<main>lab <b>content<\/b><\/main>/);
});

test('pages written before the tool (no end markers, no variant name) are recognised and upgraded', () => {
  const legacy = page(`<!--kv-strip-head-->${canon.variants[variant]}`, `<!--kv-strip-->${navFor(canon, 'physica')}`);
  const p = checkPage(legacy, 'physica', canon).problems;
  assert.ok(p.some((x) => /variant name/.test(x)));
  const fixed = syncPage(legacy, 'physica', canon);
  assert.match(fixed, new RegExp(`<!--kv-strip-head:${variant}-->`));
  assert.deepEqual(checkPage(fixed, 'physica', canon).problems, []);
});

test('a lab switcher missing a destination is reported', () => {
  const all = DESTINATIONS.map((u) => `{ href: '${u}' }`).join(',');
  assert.deepEqual(checkSwitcher(all), []);
  assert.deepEqual(checkSwitcher(all.replace("'https://uil.knovay.com/'", "'https://example.org/'")), ['https://uil.knovay.com/']);
});
