# 10. Regression report (Milestone 3A)

**Branch `knovay-3/3a-explorers` against production (`origin/main`, `f0c7d55`, Knovay 2.2.1).** Nothing on this branch
is deployed. This report says what a merge would change in the published site, and what was run to show that the
rest still works.

## 10.1 Published files that would change

Every file that differs from production, outside `dev/`, `docs/`, `tests/`, `tools/` and `content/` (none of which is
deployed; `_config.yml` excludes them):

| What | Change | Effect on published pages |
|---|---|---|
| The 13 lesson pages under `/learn/` (12 lessons, 9 of them Linearia's, and the lesson index) | one line each: the version token in the URL of `runtime.js` (lessons) or `index.js` (index) | none in content; browsers fetch the new runtime once |
| `assets/kv/learn/runtime.js`, `index.js`, `schema.js`, `expr.js` | 3A.0 and 3A: simulations loaded by name, lessons that name a lab, the shared expression reader | lessons behave as before (lesson tests and browser tests pass); `progress.js` is unchanged and its hash is pinned by a test |
| `assets/kv/learn/labstore.js`, `sims/manifest.js`, `sims/mountain.js`, `sims/helix.js` | new | used only by Calculo 3D pages and activities |
| `assets/kv/calc/`, `assets/kv/calc3d/`, `assets/kv/view3d/`, `assets/kv/vendor/` | new (3A.0 and 3A) | loaded only by `dev/` pages |
| `_config.yml` | `dev` added to `exclude` | keeps the private preview out of the deployed site |
| `.github/workflows/ci.yml`, `package.json`, `.gitignore` | verification jobs and scripts | none |
| `about/index.html`, `about/technology/index.html`, `assets/kv/about.css` | **not changed by 3A**: they differ because production has the About 2.2.1 release, which this branch (started from the 3A.0 checkpoint) does not contain | a merge must bring the About release in, not revert it (11.3) |

**Unchanged, byte for byte:** the home page, every subject page, Explore, the games, every Linearia lab page under
`/linear-algebra/` (28 pages), `sitemap.xml`, `robots.txt`, `ads.txt`, `privacy.html`, `data/registry.json` and the
Firebase configuration.

The three non-Linearia lessons (Pythagorean theorem, projectile motion, Riemann sums) use the same runtime as
Linearia's nine, so their token changes too. In all thirteen pages only the token changes (checked line by line
against production).

## 10.2 Tests run on this branch (after the last code change)

| Suite | Result |
|---|---|
| Unit and content tests (`npm test`) | 245 of 245 pass |
| Full browser suite (`npx playwright test`, desktop, tablet and mobile projects: 930 test entries) | **458 passed, 0 failed**, 472 skipped (6.0 min). Skipped entries are tests limited to one or two of the three projects (for example the phone-width test runs only on mobile). |
| Calculo 3D explorer tests, rerun after the phone-width fix (a stylesheet change on Calculo 3D pages only) | 87 passed, 0 failed, on all three projects, including the new phone-width test (which fails without the fix); the A4 test repeated 4 times, 4 passed |
| Linearia mathematical verification (CI) | pass |
| Calculo 3A.0 and 3A mathematical verification (CI and local) | pass: 0 failures, 27 of 27 planted errors caught (report 2) |
| Proposed Firestore rules (emulator only, CI) | pass; the production rules are untouched and not reviewed (the separate security review is still open) |

The browser suite includes Linearia's 28 pages and 9 lessons (their own specs, unchanged), the home page and site
navigation, search, the labs, the lessons, analytics consent, feedback, the Content Security Policy, UIL practice, the
staging check, visual snapshots and accessibility scans.

## 10.3 Specific checks from section 25 of the brief

- **Linearia:** the 28 lab pages are unchanged; a golden-hash test compares every built Linearia page with the 2.2
  hashes and passes (lesson pages with the runtime token normalised). Linearia's progress key `kv-learn` is untouched:
  browser tests confirm that an activity writes only `kv-learn:lessons:calculo-3d` and an explorer's investigation
  only Calculo 3D's own store, never `kv-learn`.
- **URLs:** no published URL is removed or moved. The 3A.0 reference pages moved within `dev/` (from
  `dev/calculo-3d/<page>/` to `dev/calculo-3d-reference/<page>/`); they were never published.
- **Counts:** the registry has the same 272 items; the home page and subject counts are unchanged.
- **Calculo's original simulations:** in the separate calculo repository, which this milestone does not change.
- **Ad-free configuration:** no Calculo 3D page loads an advertising script; `ads.txt` is unchanged; no AdSense
  setting was touched.
- **Firebase:** no new Firebase call, read or write, anywhere; the new code makes no network requests other than
  loading its own scripts (checked by searching for `fetch`, `XMLHttpRequest`, `sendBeacon` and `WebSocket`).
- **Other products** (GeoProof, Physica, UIL, the games): unchanged; their pages in this repository are byte-identical.
- **No paid infrastructure, attribution change or redesign.**

## 10.4 Defects found by the regression run and fixed

1. **A destroyed 3D view reacted to its own context loss** (shared `view3d.js`, present since 3A.0). Destroying a view
   frees its WebGL context, and the browser reports the loss after `destroy()` had returned; the view then started its
   3-second recovery and, on time-out, switched to Canvas and told the page, which redrew. In A4 this restarted the
   level-surface computation 3 seconds after a tab switch and could undo a Cancel. Found because the A4 browser test
   failed under load; fixed so that a destroyed view ignores context events, drops its listeners and does not start a
   backend. The A4 test now passes repeatedly (4 of 4 in a repeat run, and in every full run since); the context-loss tests on
   live views still pass. The benchmark (report 4)
   ran before the fix; its A4 measurements were taken before any tab switch, except the worker timings and the
   recovery test, which finished within the 3 seconds.
2. **Pages wider than a phone** (A1, A6, A7): see report 3, section 3.4.

## 10.5 Before any merge

- Bring in production's About 2.2.1 commits (`0414213`, `0b4587c`, merge `f0c7d55`), which touch only the About pages,
  and rerun the suite.
- The lesson-page token change ships with any release of this branch; it is harmless but should be expected.
- Release of Calculo 3D itself follows report 11.3 and requires representative mobile testing (report 5).
