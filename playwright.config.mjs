// End-to-end, accessibility and visual tests. Pages are served from this checkout (and from the product
// repos if they are checked out next to it) by intercepting https://knovay.com and *.knovay.com, so
// tests use real production URLs without touching the network. See tests/e2e/fixtures.mjs.
import { defineConfig, devices } from '@playwright/test';

const args = ['--disable-background-networking', '--no-proxy-server'];
const chrome = process.env.CHROME_PATH ? { launchOptions: { executablePath: process.env.CHROME_PATH, args } } : { channel: 'chrome', launchOptions: { args } };
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  reporter: [['list'], ['json', { outputFile: 'playwright-report/results.json' }]],
  use: { baseURL: 'https://knovay.com', ...chrome, reducedMotion: 'reduce', trace: 'retain-on-failure' },
  snapshotPathTemplate: 'tests/e2e/__screenshots__/{arg}-{projectName}{ext}',
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled' } },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'tablet', use: { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true } },
    { name: 'mobile', use: { ...devices['Pixel 7'], ...chrome } },
  ],
});
