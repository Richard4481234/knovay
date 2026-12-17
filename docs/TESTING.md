# Testing

```sh
npm install          # once
npm run check        # registry validation only
npm test             # unit, math and content checks — Node only, about 2 seconds
npm run test:e2e     # browser tests: workflows, accessibility, visual regression (Chrome, 3 screen sizes)
npm run test:all     # all of the above; run before every deploy
npm run verify       # generated pages are up to date (CI)
npm run nav:check    # shared navigation on 185 lab pages and the 5 lab switchers (CI)
npm run scan:secrets # credential scan (CI runs it over all five repositories)
npm run test:sdk-setup  # once: installs the exact Firebase SDK for the real-SDK smoke test
npm run test:rules   # proposed Firestore rules on the emulator (needs Java and firebase-tools; CI does this)
node tools/flagship/verify.mjs   # numerical verification of the five flagship simulations
npm run verify:linearia   # Linearia's independent cross-checks in Python (2C and 2D; NumPy for the 2D floating-point part)
npm run release:check     # release candidate against production (origin/main): deep links, sitemap, canonical URLs, hosts
```

Browser tests use the installed Google Chrome (`channel: 'chrome'`); set `CHROME_PATH` to use another Chromium. They serve `https://knovay.com/*` from this checkout and `https://<lab>.knovay.com/*` from sibling checkouts by intercepting requests, so tests use real production URLs with no network. Any other host (ads, Firebase, fonts CDNs) is blocked. Tests that need the lab repos skip themselves, with a reason, when they are missing.

## What is covered

| Suite | File | Covers |
|---|---|---|
| Mathematics | `tests/unit/math.test.mjs` | triangle angles and rounding, Riemann sums (hand values, Simpson identity, convergence orders, invalid input), projectile closed forms, symmetry, energy conservation |
| Search | `tests/unit/search.test.mjs` | the brief's example queries, typos, abbreviations, plurals, prefixes, symbols and accents, filters, AND→partial fallback, highlights, planned topics, stop words, speed |
| Registry | `tests/unit/registry.test.mjs` | builds clean and is not stale; unique IDs; required metadata; validation catches duplicates, off-site URLs, missing descriptions, bad references, empty "available" subjects; counts add up and match the lab repos; every page exists; Math Games IDs exist; guided-path steps exist |
| Product nav | `tests/unit/product-nav.test.mjs` | the "Search all labs" patch is idempotent, touches only the strip, keeps switcher arrays valid; every lab page has exactly one link and a named home link |
| Content | `tests/content/pages.test.mjs` | one h1, title ≤ 70 chars, unique titles and descriptions, canonical, OG, lang; JSON-LD parses; no placeholder or broken internal links; old anchors exist; no hand-typed counts outside generated regions; sitemap complete and real; robots.txt; no secrets or eval |
| Workflows | `tests/e2e/site.spec.mjs` | homepage essentials and no script errors; Firebase not loaded on page view; hero search suggestions, keyboard selection, opening a result; typos and planned topics; Enter → Explore; recent searches and clearing; palette via "/" and the header button; Explore deep links, filters, URL sync, no-results recovery; no-JS Explore and search; geometry lab drag and keyboard; calculus and physics labs' numbers; ARIA tabs; theme cookie shared with /settings/; mobile menu; no sideways scrolling; report dialog focus handling; feedback validation; subject pages; existing URLs and anchors; launching a simulation from a card |
| Accessibility | `tests/e2e/a11y.spec.mjs` | axe-core WCAG 2.0/2.1/2.2 A and AA on every new page in light and dark (homepage at all three sizes), each lab tab, visible focus on every header tab stop |
| Feedback | `tests/e2e/feedback.spec.mjs`, `tests/unit/feedback.test.mjs` | report and survey with a mock Firestore: exact fields, one write per send, repeat clicks, invalid input, server refusal and retry, SDK blocked, offline, slow ("still sending" → "not confirmed" → late success), staging; real SDK 10.12.2 smoke test |
| CSP | `tests/e2e/csp.spec.mjs` | the meta policy on Explore and subject pages: present, strict for scripts, no violations, search/filters/theme/report work, injected inline script blocked |
| Staging | `tests/e2e/staging.spec.mjs` | a staging copy of all five sites on `*.knovay.localhost`: no request leaves the staging hosts, noindex everywhere, no ads, no production links, strip and search stay on staging, reports kept as test data |
| Analytics | `tests/unit/analytics.test.mjs`, `tests/e2e/analytics.spec.mjs` | off by default; only schema events with coarse buckets; typed words never recorded; no network |
| Shared nav | `tests/unit/shared-nav.test.mjs` | canonical strip, aria-current, drift detection, idempotent sync, legacy upgrade, switcher completeness |
| Secrets | `tests/unit/scan-secrets.test.mjs` | the CI scanner catches credential formats and allows public Firebase web config |
| Rules | `tests/rules/firestore-rules.test.mjs` | proposed rules: public create-only with limits, owner-only read/mark/delete, counter +1 only (emulator) |
| Visual | `tests/e2e/visual.spec.mjs` | screenshots of home (light and dark), Explore, Subjects and a subject page at three sizes, compared with `tests/e2e/__screenshots__` (1% pixel tolerance) |

Skipped tests are by design, not failures: the full accessibility matrix runs at desktop size only (the homepage runs at all three), keyboard-shortcut tests skip on touch devices, and the mobile-menu test skips on desktop.

## Updating visual references

After an intended design change: `npm run test:visual:update`, then review the changed images in the diff before committing. References are rendered on Linux Chrome; other platforms render fonts slightly differently, so regenerate rather than compare across machines.

## Manual checks automation does not cover

Do these before a production deploy (Milestone 1 status in the milestone report):

1. Keyboard only: Tab through the homepage; open search with "/", pick a result with arrows and Enter; drag-free use of the geometry lab with arrow keys; tabs with arrow keys; theme button; report dialog (Tab stays inside, Escape closes).
2. Screen reader (VoiceOver or NVDA): search suggestions are announced; the geometry lab announces the angles after a move; lab tab panels are announced.
3. Real phone and tablet: touch-drag the triangle; sliders; menu.
4. Feedback and report forms: the staging copy keeps them as test data by design; one deliberate test report on
   production after release (marked "TEST" in the message) confirms the live path. Full manual accessibility list:
   docs/accessibility/MANUAL-CHECKS.md.
5. 200% browser zoom and the Settings "125%" size.
