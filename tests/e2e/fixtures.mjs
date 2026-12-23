// Serves https://knovay.com/* and https://<lab>.knovay.com/* from local checkouts, like GitHub Pages does,
// and blocks every other host (fonts are self-hosted; ads, Firebase and analytics are not needed for tests).
import { test as base, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SIB = path.join(ROOT, '..');
export const HOSTS = { 'knovay.com': ROOT, 'geoproof.knovay.com': path.join(SIB, 'geoproof'), 'physica.knovay.com': path.join(SIB, 'physica'), 'calculo.knovay.com': path.join(SIB, 'calculo'), 'uil.knovay.com': path.join(SIB, 'uil') };
export const hasProducts = ['geoproof', 'physica', 'calculo', 'uil'].every((r) => fs.existsSync(path.join(SIB, r, 'index.html')));
export const registry = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/registry.json'), 'utf8'));
export const curation = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/curation.json'), 'utf8'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml' };

export const test = base.extend({
  blocked: async ({}, use) => { await use([]); },
  context: async ({ context, blocked }, use) => {
    await context.route('**/*', async (route) => {
      const u = new URL(route.request().url()), root = HOSTS[u.hostname];
      if (!root || u.protocol !== 'https:') { blocked.push(u.href); return route.abort('blockedbyclient'); }
      let p = decodeURIComponent(u.pathname), fp = path.normalize(path.join(root, p));
      if (!fp.startsWith(root)) return route.fulfill({ status: 403, body: 'Forbidden' });
      if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) {
        if (!p.endsWith('/')) return route.fulfill({ status: 301, headers: { location: u.pathname + '/' + u.search } });
        fp = path.join(fp, 'index.html');
      }
      if (!fs.existsSync(fp)) { const nf = path.join(root, '404.html'); return route.fulfill({ status: 404, contentType: 'text/html', body: fs.existsSync(nf) ? fs.readFileSync(nf) : 'Not found' }); }
      return route.fulfill({ status: 200, body: fs.readFileSync(fp), headers: { 'content-type': MIME[path.extname(fp)] || 'application/octet-stream' } });
    });
    await use(context);
  },
  errors: async ({ page }, use) => {
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_BLOCKED_BY_CLIENT|net::ERR/.test(m.text())) errs.push(m.text()); });
    await use(errs);
  },
});
// Desktop Chrome on Windows wraps some text one line later than the Linux
// runner. Keep both reviewed renders without increasing pixel tolerances.
export function desktopReference(filename) {
  return process.platform === 'win32' && test.info().project.name === 'desktop'
    ? ['windows', filename] : filename;
}
export { expect };
