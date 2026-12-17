# 14. Regression results (Milestone 3D)

Everything below was run on the branch head in this workspace. The same five jobs run in CI on every push, and the
run on the branch head is green.

## 14.1 The whole suite

| | result |
|---|---|
| `npm run check` — registry, links, counts | 312 items, 283 counted, **0 warnings**; 43 lab explorers; 22 lessons |
| `npm test` — unit and content | **353 passing**, 0 failing |
| `npm run verify:calc3d` — Calculo 3D mathematics | 5,865 exact, 890 floating-point, **0 failures**; 63 of 63 planted errors caught |
| `npm run verify:la` — Linearia mathematics | passing (unchanged by this milestone) |
| Browser, desktop | **463 passing**, 11 skipped |
| Browser, phone | **188 passing**, 286 skipped (tests that are desktop-only) |
| Browser, tablet | **84 passing**, 390 skipped |
| Firestore rules (emulator) | passing (unchanged by this milestone) |

## 14.2 What is new in the suite

| file | tests | what they cover |
|---|---|---|
| `tests/unit/calc3d-vector.test.mjs` | 12 | fields, the exact zero decision, flow lines, line integrals (3D.1) |
| `tests/unit/calc3d-green.test.mjs` | 10 | potentials and both forms of Green's theorem (3D.2) |
| `tests/unit/calc3d-surface.test.mjs` | **12** | the surface engine: tangent vectors, stretch, areas, flux, orientation, singular verdicts, double covering (3D.3) |
| `tests/unit/calc3d-stokes.test.mjs` | **11** | the four edges and their verdicts, Stokes on four caps and two closed surfaces, the divergence theorem on five solids × four fields, outward orientation, the hypotheses test (3D.4) |
| `tests/e2e/calc3d-3d.spec.mjs` | **27** | all eight explorers and the three activities in a browser, including the values the verification also checks |
| `tests/content/lessons.test.mjs` | extended | the three activities' structure, and that no task starts already satisfied |
| `tests/e2e/calc3d-explorers.spec.mjs` | extended | the two new explorers and the new activity added to every page-wide check: page structure, links, CSP, and axe in light and dark |

## 14.3 Nothing earlier was broken

The suites that existed before this milestone all pass unchanged. Two things were changed in earlier packages' code
during 3D.4, and both are covered:

- **`green.js`'s evaluation budget** now reaches the integrator (it was passed under a name the integrator ignores).
  D4's own browser tests and the 81 exact Green's-theorem checks in the verification pass unchanged, and the budget
  slider now does what the page says.
- **`lab.json`'s `lessonSims`** now lists the three activity simulations, so their lesson pages load the lab's
  stylesheets. The activities' browser tests and the axe scans pass unchanged; what changed is that the figures are
  now drawn rather than solid black.

## 14.4 One known flake, and what was done about it

`calc3d-explorers.spec.mjs` → "phone width" failed intermittently with `net::ERR_ABORTED` partway through a run of
43 navigations, in this two-CPU workspace and on `main` alike. It is the harness aborting a navigation while the
previous page is still settling, not a page defect. The test now retries such a navigation once and has a timeout
that matches the number of pages. It has passed on every run since, including in CI.

## 14.5 On real hardware

A Windows laptop with Chrome 156 and an Intel GPU ran the device check over all eleven pages, with and without
WebGL, on 16 December: everything passes, with no error reported on any page. The figures are in
`06-performance-report.md` §6.7. That run also confirmed the fallback-drawing fix made after the first run.

## 14.6 What the suite does not cover

- Any browser other than Chromium: this workspace has no Safari or Firefox, and the laptop run was Chrome.
- Any phone or tablet: the phone and tablet projects here are emulated viewports, and the machine in §14.5 is a
  laptop with a mouse.
- A screen reader: the axe scans are mechanical.
- The production Firestore rules: the emulator job tests the **proposed** rules. The production security review is
  tracked separately and is **not** complete.
