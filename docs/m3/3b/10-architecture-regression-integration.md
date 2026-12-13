# 10. Architecture, regression and integration

## 10.1 Architecture changes

**Engine (`assets/kv/calc/`)**

- `critical.js`:
  - Rewritten with relative thresholds, a pseudo-inverse Newton step, residual acceptance and eigenvalue
    classification.
  - Inconclusive points and curves of critical points are recognised.
  - Search statistics are returned (report 2, A).
- `coords.js`: the angle normalisation decides the number of turns exactly, with BigInt turns and no tolerance (B).
- `curves.js`:
  - Each formula carries only the conditions of the derivatives it uses.
  - New `derivativesAt`, `accelerationAt`, and a status for `frame` (C).
  - r undefined at t now means every quantity is undefined there (D).
- `diffat.js`:
  - New rules for |u|²ᵐ, for products that vanish to total order greater than 1, and for partial derivatives by
    substituting the held variables.
- `sample.js`: a zero-length chord is no longer split at every pass (performance; the same curves otherwise).

**Explorer computations (`assets/kv/calc3d/`)**

- New `diffkit.js` holds the tools shared by B1–B7:
  - functions with a separately defined value at a point, and exact partial derivatives at points;
  - exact difference quotients and exact symmetric 2 × 2 eigenvalues (with Linearia's `sqrtQ`);
  - SVG maps and plots, and windows around a point.
- New `diffcalc.js` (B1–B5) and `optkit.js` (B6, B7) hold the explorers' computations, without page code. The pages
  and the verification import the same functions.
- New `contour-worker.js` traces A4's contour lines in a worker. `levels.js` gains `contourRunner`: one request in
  flight, newest wins.

**View (`assets/kv/view3d/`)**

- `view3d.js`:
  - New `view.reset(opts)` gives a fresh view (bounds, label, description, camera; no objects, labels, handles or
    listeners) on the same canvas and WebGL context.
  - `explorerView(el, opts, reuse)` uses it, in 14 explorers.
- `backend-ogl.js`: one compiled program per kind of object, shared, instead of compiling shaders for every object.

**Pages**

- Seven new explorers and three new activity simulations (`uphill`, `saddle`, `box`) in the lesson runtime's
  manifest.
- `calc3d.css` keeps the space for the 3D view before it is built, to stop layout shift.
- Calculo's step numbers use #0A6E52 for contrast.

**Verification**

- New `tools/verify/calc3b-export.mjs`, `calc3b_check.py` and `calc3b_planted.py`.
- The 3A checker's undecided comparisons are now made at 40 digits.
- New CI steps and `npm run verify:calc3b`.

**Unchanged:**
- the module boundaries of 3A.0 and 3A, OGL as the primary renderer, three.js as a comparison backend only;
- no third-party runtime CDN, no `eval`;
- no new database operations, no accounts, no paid services.

## 10.2 Regression

| Check | 3B branch | Release candidate |
|---|---|---|
| Unit and content tests (`npm test`) | 256 pass, 0 fail | 256 pass, 0 fail (tests updated for the public state, report 11) |
| Browser suite (`npm run test:e2e`, desktop, tablet and phone) | 548 passed, 0 failed, 526 skipped | 547 passed, 0 failed, 527 skipped |
| Build check (`npm run check`) | passes | passes |
| 3A.0 engine verification | 0 failures; 24 of 24 planted errors caught | (same engine) |
| 3A explorers verification | 0 failures; 27 of 27 planted errors caught | (same engine) |
| 3B verification | 0 failures; 54 of 54 planted errors caught | (same engine) |
| Linearia 2C and 2D verification | 0 failures in every area; 4 of 4 and 8 of 8 planted errors caught | (unchanged) |

- **Skipped tests.** These are tests that apply to another screen size, the visual tests' other projects, and tests
  that need the product repositories beside this one. The same tests are skipped on `main`.
- **A flaky test.** One reference-lab test (3A.0's tangent plane in Canvas) failed once on the release candidate while
  the machine was busy, and passed on rerun and in the next full run.

**Published pages against production.** These were compared on the 3B branch's build against production `main`
(`f0c7d55`), ignoring asset version tokens:
- The 13 published lesson pages differ **only** in the version token of the lesson runtime. Its simulation manifest
  gained the three new simulations.
- `index.html`, `data/registry.json` and `sitemap.xml` are byte-identical to production.
- No other published page changed.

The changed shared assets (the lesson runtime's manifest and the new simulations, the view, `calc3d.css`) are loaded
only by Calculo 3D pages. The exception is the manifest, which every lesson page loads to know the simulations' names.
Linearia's lessons were run in the browser suite and pass.

## 10.3 Integration (preview)

- Calculo 3D stays a development lab:
  - its pages are built under `dev/calculo-3d/`, with `noindex` and the label "Private preview, not published";
  - it is not in the registry, search, sitemap or menus;
  - `dev/` is excluded from deployment.
- The three new activities are built under `dev/learn/`, are not in the lesson index, and keep progress in
  `kv-learn:lessons:calculo-3d`.
- The pathway has 15 steps, and the hub has five groups.
- B4 links to Linearia's *Composition and inverse transformations*, and B5 to *Eigenvalues and eigenvectors*. These
  are links only; Linearia's pages are unchanged.
- The release candidate that makes all of this public is described in report 11.
