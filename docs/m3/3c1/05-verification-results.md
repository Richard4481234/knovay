# 5. Verification results

All figures in §5.1–5.4 are for the release candidate **`fcce37d`**, unless a section says otherwise. Logs:
`logs/release-candidate/`. Failures found during 3C.1 and their logs: §5.5 and `logs/development/`.

## 5.1 Mathematical verification (`npm run verify:calc3c`)

The pages' own code exports its results (`tools/verify/calc3c-export.mjs`). An independent program
(`calc3c_check.py`, SymPy and mpmath) recomputes and compares them. Then 59 planted errors test the checker itself
(`calc3c_planted.py`).

**Result: 0 failures; 59 of 59 planted errors caught.** Counted separately, as the brief asks:

| Kind of check | Count | What it means |
|---|---|---|
| **Exact** | 1,689 | Compared in exact arithmetic: SymPy's exact value, an exact witness, an exact sign, the label's wording |
| **Floating-point** | 1,275 | Compared with mpmath at 30 digits, within the page's own stated error (an estimate's error, an interval bound's ends) |
| **Heuristic** | 22 | C6's measured pictures (the area of T(D) counted once, from a 400 × 400 picture; the small squares' areas): loose tolerances, called approximate on the page |
| **Unresolved by the engine** | 19 | The page gave no number (said "unresolved" or "undecided"), so there is nothing to compare. Not failures |

By area:

| Area | Exact | Floating-point | Heuristic | Unresolved |
|---|---|---|---|---|
| Regions (shapes, trig, scale, random regions) | 332 | — | — | — |
| Adversarial integrals (new) | 97 | — | — | 2 ¹ |
| Improper examples (new) | 28 | — | — | — |
| Validity levels (new) | 82 | — | — | — |
| Bernstein sign proofs (new) | 72 | — | — | 15 ² |
| C1 | 156 | 36 | — | — |
| C2 | 62 | 3 | — | — |
| C3 | 58 | — | — | — |
| C4 | 42 | — | — | — |
| C5 | 58 | — | — | — |
| C6 | 189 | 4 | 22 | 2 ³ |
| C7 | 112 | — | — | — |
| Region checks | 5 | — | — | — |
| Activities | 396 | 1,232 | — | — |

¹ sin(50x) cos(50y) and atan(20(x − y)): fast change at the pages' tolerance. ² Bernstein's budget ran out; the page
then uses interval arithmetic or sampling and says which. ³ One random map whose det J vanishes on a slanted curve:
∬ |det J| and the change of variables are unresolved.

**New in 3C.1** (all passing): the 22 adversarial integrals and their witnesses; the 7 improper examples with SymPy's
classification and the neutral wording; 15 regions' validity levels; 47 Bernstein questions checked by an independent
Bernstein computation and by exact grids; that no result says "certified" (96 checks); that a bound is called
conditional exactly when a condition was sampled; C2's counterexample point and ∬ |f| = ∞; C6's exact witness signs;
that C6's sign from the worker job equals the direct computation (15 maps).

**New planted errors** (11, all caught; 48 in 3C, 59 now): a wrong witness sign; an unconditional label on a sampled region; the word
"certified"; a false validity claim; an improper integral said to diverge; an improper integral computed; a narrow
invalid region accepted; a false proof; an extreme-scale error; a near-zero error; a bound that misses the value; a
worker sign that differs from the direct one.

## 5.2 Unit and content tests (`npm test`)

308 of 308 pass on `fcce37d` (and on `84d8d43` and `13a9f17` before it). 3C.1 added 6 tests to `tests/unit/calc3c.test.mjs`, now 24 (Bernstein proofs; conditional
labels; narrow invalid regions with their witnesses; improper wording; 10¹⁵⁰ handled numerically; exact zeros in
enclosures) and changed one content test (the Linearia page equals Knovay 2.2's plus exactly the new paragraph).

## 5.3 Browser tests (`npx playwright test`, all 19 files, desktop, tablet and phone projects)

| Commit | Passed | Skipped ⁴ | Failed |
|---|---|---|---|
| `84d8d43` (first candidate) | 627 | 587 | 1: Linearia's "a link from row reduction opens the same matrix" (§5.5) |
| `13a9f17` | 628 | 587 | 0 |
| `fcce37d` (release candidate) | **628** | 587 | **0** |

⁴ Tests limited to one project by design (most 3C tests run on the desktop project only; the phone and tablet projects
run the layout, touch and axe tests).

The 3C spec (`calc3d-3c.spec.mjs`) has 10 tests, among them the 3C.1 additions:

- the visual cues (scale badge, C7's labels, C6's image fill, the ball's hint, result notes as a list);
- the C2 and C6 wording;
- announcements: the status line not live, "Still calculating" once, cancellation announced, focus kept.

The accessibility scans (axe, WCAG 2.0–2.2 A and AA, light and dark) of every Calculo 3D explorer are in
`calc3d-explorers.spec.mjs` and pass. The **visual regression** suite (`visual.spec.mjs`: home, explore, subject pages
at three widths, light and dark) passes. It has no baselines for the Calculo 3D pages, whose 3D drawings differ
between machines; their screenshots for human review are in `screenshots/`.

## 5.4 Continuous integration (GitHub Actions)

| Commit | Run | Result |
|---|---|---|
| `84d8d43` | 49414217798 | **success**: all five jobs (registry, unit, navigation, secrets, dependencies; browser, accessibility, links, CSP, feedback; Linearia verification; Calculo 3D verification; proposed Firestore rules in the emulator only) |
| `13a9f17` | 49417832472 | **success**, all five jobs |
| `fcce37d` | 49422530311 | **success**, all five jobs |

## 5.5 Failures found and investigated (logs kept)

| Where | What failed | Cause | Fix | Log |
|---|---|---|---|---|
| Verification, first 3C.1 run | 10 checks | A crash on 10¹⁵⁰; a narrow dip accepted as rounding; the quarter disc reported as sampled; a C6 |det J| mix-up; wording; and four checker bugs of my own (a shadowed variable, an over-strict wording check, a non-exact sum, random draws shifted by new cases) | Each fixed; the summary of corrections (§1.6) lists the page faults | `development/verify-calc3c-1.txt`, `verify-calc3c-check-2.txt` |
| Unit tests | 1 | The Linearia page test expected Knovay 2.2's page byte for byte | The test now allows exactly the approved paragraph, once | `development/unit-after-A.txt` |
| Unit tests under CPU load | "200 searches … in well under a second" failed in 7 of 8 runs (1.10–1.23 s) | Wall-clock time: 0.75 s of work against a 1 s budget, with test files running in parallel. **This is the timing-sensitive failure seen once in 3C** | The test measures the process's CPU time. Passed 6 of 6 under the same load | `development/unit-under-load-*.txt` |
| Browser tests on `84d8d43` | Linearia's link test, 1 of 1,215 | A race in the test: it read `window.__la.facts` after the address changed but before the new page defined `window.__la`, and the error ended the poll. Reproduced 3 times in 40 runs. The pages involved are byte-identical to `main`'s, where the test passed 50 of 50 | The poll guards `window.__la`. Passed 40 of 40 | `development/e2e-84d8d43.txt`, `linearia-flake-*.txt` |
| Earlier: verification on `0d74a51` | none, but the new planted error had not been registered (58 of 58) | My omission | Registered: 59 of 59 | `development/verify-calc3c-0d74a51.txt` |

## 5.6 Final runs on the release candidate `fcce37d`

All on the exact commit `fcce37d`, in this workspace unless marked CI:

| Check | Result | Log |
|---|---|---|
| `npm run check` (build, registry, lessons) | ok: 301 items, 0 warnings | — |
| `npm test` | 308 of 308 | `logs/release-candidate/unit-fcce37d.txt` |
| `npm run verify:calc3c` | 1,689 exact, 1,275 floating-point, 22 heuristic, 19 unresolved; **0 failures**; planted errors **59 of 59** caught | `logs/release-candidate/verify-calc3c-fcce37d.txt` |
| `npx playwright test` (19 files, 1,215 tests) | **628 passed**, 587 skipped by design, **0 failed** (11.7 min) | `logs/release-candidate/e2e-fcce37d.txt` |
| CI (GitHub Actions) run 49422530311 | **success**: all five jobs | GitHub |
| Accessibility audit (§6) | as reported in `06-accessibility.md` | `a11y-3c.json` |

The documentation commit that follows the candidate changes only `docs/`. CI runs on it too.
