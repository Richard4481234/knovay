# Milestone 3D, Part 3: checkpoints, baselines and the architecture audit

Written before any 3D code. Nothing here changes a page.

## 1. Checkpoints preserved

| What | Commit | Note |
|---|---|---|
| Production (what knovay.com serves) | `896a285` | Knovay 2.4: 3C, 3C.1, 3C.2. Unchanged by anything in 3D |
| `main` at the start of 3D | `2b52a27` | 3C.3's device check, plus D3's changelog and tag instructions |
| Awaiting your approval | `knovay-3/3c4-targets-and-cues` | D4 and D5: tap targets and cues beyond colour |
| 3D's work | `knovay-3/3d*` branches | Not merged, not deployed |

Rollback for anything already live is in `../3c1/11-release-and-rollback.md` and `../3c2/README.md`.

## 2. Baseline suites, before 3D

Run on `main` at `2b52a27`, and again on the 3C.4 branch:

| Suite | Result |
|---|---|
| `npm run check` (registry, counts, lessons) | clean: 301 items, 275 counted, 0 warnings, 35 lab explorers, 19 lessons |
| `npm test` (unit and content) | 308 of 308 |
| `npm run verify:linearia` (2C and 2D) | no failures |
| `npm run verify:calc3a0`, `:calc3a`, `:calc3b`, `:calc3b1` | no failures |
| `npm run verify:calc3c` | 1,689 exact, 1,275 float, 22 heuristic, 19 unresolved, 0 failures; 59 of 59 planted errors caught |
| `npm run verify:planted` (Linearia) | no failures |
| Browser tests, Calculo 3D and accessibility | 301 passed on desktop and tablet; one pre-existing flake on the mobile project under load in this two-processor workspace (`phone width`, `net::ERR_ABORTED`), which fails the same way on `main` |

These are the numbers 3D must not make worse.

## 3. What 3D reuses

**It does not need a second mathematical engine.** Everything below already exists and is verified.

### Symbolic and exact (`assets/kv/calc/`)

| Module | What 3D uses it for |
|---|---|
| `sym.js` | expressions, `diff`, `gradient`, `hessian`, domains and conditions, pretty and spoken forms. **Divergence and curl are sums of `diff`**, as the reference page already shows |
| `poly.js` | exact arithmetic over Q(√2, √3) with π; `iterated`, `polygon`, `polytope`, `simplex` |
| `evaluate.js` | `valueAt`, `signOf`, exact where the inputs are exact |
| `result.js` | the kinds a result can be (exact, approx, estimate, bound, unresolved, …): 3D's results use the same vocabulary |
| `quad.js` | one-dimensional quadrature: the heart of a line integral |
| `cubature.js` | Genz–Malik with an error estimate: the heart of a surface or volume integral |
| `regions.js` | planar and spatial regions by their bounds in five systems, with `decide()` saying how each condition was established: Green's region, the divergence theorem's solid |
| `enclose.js`, `bernstein.js` | interval arithmetic and exact sign proofs: where a field is defined, where a denominator vanishes |
| `curves.js` | parametric curves, derivatives, the Frenet frame, arc length: **D2's curves are already here** |
| `sample.js` | `sampleField` (a field on a grid, with its scale and a count of undefined points), `sampleCurve`, `contours` |
| `quadrics.js` | `parametrization` and `lift`: a starting point for D5's surfaces |
| `space.js`, `coords.js` | dot products, distances, the five coordinate systems |

### Rendering (`assets/kv/view3d/`)

`meshes.js` already builds **`arrows`**, `arrowLines`, `tubes`, `paramSurface`, `patch`, `polylines`, `segments`,
`columns` and `gridSurface`; `view3d.js` keeps the backend abstraction, with `backend-ogl.js` (OGL, as released) and
`backend-canvas.js` (the fallback). 3D adds no renderer and replaces neither.

### Work off the main thread

`jobs.js` (the job runner), `integral-jobs.js` (the kinds of job) and `intkit.js`'s `integrals()` — with the 3C.2
rule that a page stays busy until its results are on screen, and that an older result never overwrites a newer one.
3D's new job kinds join the same runner.

### Progress

`learn/labstore.js` and `progress.js`: on the learner's own device only. 3D adds no database write and collects
nothing.

### A prototype that already exists

`dev/calculo-3d-reference/vector-field/` (developer-only, from 3A.0) draws a field in space with its divergence and
curl, a draggable probe, proportional or equal arrows, and no arrow where the field is undefined. D1 grows from it.

## 4. What 3D adds

Separated as Part 3 asks — the mathematics apart from the algorithms, apart from the geometry, apart from the
drawing, apart from the teaching text:

| New module | Holds |
|---|---|
| `calc/vector.js` | fields as symbolic triples; divergence, curl, the Jacobian; where a field is defined; the test for a conservative field and its potential |
| `calc/fieldline.js` | streamline integration with a bounded step, stationary points, singularities, leaving the domain, step limits and cancellation |
| `calc/lineint.js` | ∫ f ds and ∫ F · dr along a curve, exact where the engine can, otherwise quadrature with a stated error |
| `calc/surfint.js` | r(u, v), r_u × r_v, ‖r_u × r_v‖, scalar surface integrals and oriented flux |
| `calc3d/vectorkit.js` | what the new pages share, as `intkit.js` does for 3C |
| `calc3d/vector-jobs.js` | the new job kinds for the worker |

## 5. Boundaries kept

No second engine; no new renderer; OGL and the Canvas fallback both kept; exact and symbolic computation preserved
where it already applies; every existing URL and resource untouched; no new database write; no new paid service; no
change to the production Firestore rules, whose security review stays open and unverified.
