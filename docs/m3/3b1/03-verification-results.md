# 3. Independent verification and test results

Every result below was produced in this workspace on the final state of the two branches (report 1). "Pass" means the
named check ran and reported no failure. Nothing here is a physical-device result, a human mathematical review, or an
accessibility certification.

## 3.1 The new scaling checks (`npm run verify:calc3b1`)

**Export.** `tools/verify/calc3b1-export.mjs` runs the pages' own modules on problems with known answers, multiplied by
factors.

- The factors are 10⁻¹⁴, 10⁻¹⁰, 10⁻⁷, 10⁻³, 1, 10³, 10⁷, 10¹⁰ and 10¹⁴, and their negatives.
- They are applied to f alone, to g and c together, to both equally, and in seven mixed pairs (10⁻¹⁴ with 10¹⁴, and
  so on).

**Check.** `calc3b1_check.py` (SymPy and mpmath) shares no code with the engine.

| Area | What is checked | Cases |
|---|---|---|
| s7 Lagrange | SymPy solves each unscaled system exactly. Each solution, with λ·a/b, must satisfy the scaled system exactly (by substitution in rational arithmetic). The engine must list exactly those solutions as valid: positions within 10⁻⁹, λ = λ₀a/b within 10⁻⁹ relative, f = a·f₀. It must have no uncertain entry, the exact singular points, kinds from the bordered Hessian, λ as the rate of the optimum, the search along the curve on it, and the review case by name. Residuals are recomputed at 50 digits, normalised independently | 7 problems × 61 factor pairs = 427 |
| s7x | a curve of solutions (f = x on xy = 0) reported once and never confirmed; x² + y² = 10⁻¹³: both solutions kept apart, λ = ±1/(2r), the origin never a point of the constraint | 2 |
| s6 regions | the largest and smallest values at the exact extremes of a·f (exchanged when a < 0), the same ties, grid flags and candidates for every a; the open disc's verdicts | 5 problems × 18 factors |
| s5 Hessian | the exact critical points (SymPy) and the determinant test's kinds, with maximum and minimum exchanged for a < 0; x⁴ + y⁴ inconclusive | 5 × 18 |
| s4, s3 | the chain rule agrees with the direct derivative at every scale; D_u f and ∇f · u agree where f is differentiable and disagree at x²y/(x⁴ + y²)'s origin, at every scale | 72 + 72 |
| s1 | the difference quotient's cancellation flag against the digits the two values share (mpmath); exact quotients carry no flag | 216 |
| se | the evaluator decides the signs of small nonzero constants (10⁻¹⁴√2, 1/(10⁻¹⁴x) at x = 0.5); its values at 40 digits; 1/(x − 0.1) at x = 0.1000000000001 stays unresolved | 10 |
| siso | the same level surface for every scale; no surface through the pole of 1/x at any scale | 36 |

**Result:** 6,728 exact checks, 5,092 floating-point checks, 3 unresolved by the engine (allowed, counted),
**0 failures**.

**Planted errors** (`calc3b1_planted.py`): **28 of 28 caught.** Each copies one case, changes it the way the defect or a
regression would, and runs the checker on that case alone; the unchanged case must pass and the changed one fail.
Among the mutations:

- the review case answered by the delivered 3B solver itself (169 solutions, 121 singular points), taken from
  `tools/verify/legacy/optkit-3b.mjs`;
- λ not transformed, or transformed by b/a;
- a solution moved by 10⁻⁴, or dropped at a large scale;
- maxima and minima not exchanged for a < 0;
- a curve of solutions reported as confirmed;
- two close solutions merged;
- the origin of x² + y² = 10⁻¹³ called a singular point of it;
- every candidate of a small f tied;
- 10⁻¹⁴(x² − y²) called inconclusive;
- the absolute floors in B3, B1 and the evaluator;
- a value off in its 5th digit reported as decided;
- a level surface through a pole.

## 3.2 The existing checks, rerun on the corrected code

| Check | Result |
|---|---|
| 3B (`verify:calc3b`) | 7,224 exact, 1,853 floating-point, 180 heuristic, 4 unresolved, **0 failures**; planted errors **54 of 54** |
| 3A (`verify:calc3a`) | 30,392 exact, 46,531 floating-point, 176 heuristic, 1 unresolved, **0 failures**; planted errors **27 of 27** |
| 3A.0 (`verify:calc3a0`) | 66,425 exact, 101 floating-point, **0 failures**; planted errors **24 of 24** (none missed). The evaluator's sign decisions changed (report 2, §2.3), and none of these checks changed |
| Linearia (`verify:linearia`, `verify:planted`) | **0 failures** (2C and 2D, seed 20261213); planted errors **4 of 4** and **8 of 8** |
| Unit and content tests (`npm test`) | **270 pass, 0 fail** (13 new tests in `tests/unit/calc3b1-scaling.test.mjs`, one new content test for the Calculo 3D card) |
| Build check (`npm run check`) | registry and lessons valid; no changes on a rebuild |

## 3.3 Browser tests

**Full suite, local, three screen sizes (desktop, phone, tablet).**

| Branch, commit | Passed | Failed | Skipped |
|---|---|---|---|
| hardening, `30deabd` | 551 | 0 | 532 |
| release candidate, `19d9a42` | 550 | 0 | 533 |

- A skipped test is written to run at one screen size only (most run once, on desktop), or applies only to the other
  configuration (for example, tests of the published `/calculo-3d/` pages run only in the release candidate).
- **After the last change** (B7 clears its map, graph and readouts while it calculates; commit `b7dc461`), the tests
  that touch it were run again locally: the 3B tests and the B7, accessibility (axe) and device-check tests in the
  hardening branch (125 passed, 0 failed), and the 3B, site and home-page tests in the release candidate (102 passed, 0
  failed). The full suite runs on both final commits in CI (report 1, §1.2).
- New browser tests in 3B.1:
  - the review case, with exactly two solutions and no singular point;
  - "Calculating…" while a worker computes, and only the newest request's result shown;
  - B6 and B7 with workers turned off: the same results on the page;
  - the device check: it runs its automatic checks, saves locally, and produces the summary and the file.
- Two existing browser tests changed, and neither was loosened:
  - the device-test page test now checks the new device check, and still opens the old library test at its new
    address (`dev/device-test/libraries/`);
  - in the release candidate, the home-page test still requires exactly six lab panels, and now also requires the
    Calculo 3D card right after Calculo's, linking to `/calculo-3d/`.

## 3.4 What the corrected solver changes on unscaled problems

I ran the delivered 3B solver and the corrected one on 120 random unscaled problems: 14 objectives, 12 constraints,
c ∈ {0, ±1, 2, 1/2}. In 101 of them the constraint lies in the window.

- **In 92 the valid solutions are identical.**
- **In the other 9, 3B listed spurious solutions.** These were dozens of near-duplicate iterates around a degenerate
  solution, accepted before converging. For example, f = x⁴ + y on x⁴ + y⁴ = 1 gave about 90 points near (0, ±1). The
  corrected solver lists the true solutions once each. In one of the 9 (f = x on xy = 0) it reports a curve of
  solutions, unconfirmed.

Every point 3B listed lies within 10⁻³ of a point the corrected solver lists, except one. That one is (−0.0027,
7·10⁻⁶) for cos(xy) on y = x²: an unconverged iterate next to the degenerate solution at the origin, not a solution.

An earlier draft of the correction did miss solutions where ∇f = 0 on the
constraint (λ = 0). That draft normalised stationarity by |∇f| alone; the window's scale now covers that case
(report 2, §2.2).

## 3.5 Workers: the same results as on the page

- The worker and the page run the same function, `runOptJob` (`optkit.js`).
- A unit test checks that its result is plain data that survives being sent to and from a worker (`structuredClone`).
  It also checks that, without workers, only the newest request's result is delivered.
- Browser tests check B6 and B7 with workers turned off (`window.Worker = undefined`): the same results.
- The map worker calls `sampleGraph` and `contours` with the same arguments as the page did.

## 3.6 Published pages and the live About release

- **Private-preview configuration (`knovay-3/3b1-release-hardening`).** Every published page, the registry and the
  sitemap are byte-identical to 3B's (`fdfe4dc`): 58 of 58 published HTML, XML and JSON files. 3B's own comparison with
  production found only version-token differences in 13 lesson pages, so the same holds here.
  - The Calculo 3D card and its styles are generated only when the lab is public.
  - The hub sections and the wording are under `dev/`, which is not deployed.
- **The live About release** (`f0c7d55`, 2.2.1) is contained unchanged in both 3B.1 branches. `about/index.html` is
  identical to production.

- **Release-candidate configuration (`knovay-3/3b1-public-beta-rc`, `d12937f`), against the 3B release candidate
  (`8a5de85`):**
  - **Registry:** the same 292 item ids. The only field that changed is `thumbnail`, for the 20 Calculo 3D items
    (Calculo's mark replaced by Calculo 3D's). The only other change is the multivariable-calculus subject's
    introduction, which is now your wording.
  - **Sitemap:** byte-identical.
  - **Search:** the top five results are identical for "lagrange", "calculo 3d", "gradient", "multivariable",
    "partial derivative", "saddle", "tangent plane", "calculus", "derivative" and "contour".
  - **Pages that differ:** the home page (the Calculo 3D card), the explore page and the subject pages (the new
    thumbnail), the 16 Calculo 3D pages (the corrected code, the new hub sections and the principal-curvature
    paragraph), and five activity pages (version tokens only). No other published page changed.
  - **Home page:** six lab panels as before, plus the Calculo 3D card right after Calculo: "Multivariable calculus",
    "Public beta", **"15 explorers and 5 guided activities"**, your introduction word for word, three examples and the
    link `/calculo-3d/`. Calculo keeps **"23 labs"** and is labelled "Single-variable calculus". The counts come from
    the registry at build time; a content test fails if they disagree with it.
  - **Routes:** every Calculo 3D page and activity, the hub, the subject page and the device check open without a
    page error at all three screen sizes (browser suite).
- **Lab sites (GeoProof, Physica, Calculo, UIL):** checked out next to Knovay locally and in CI; the browser tests
  that cover them pass. None of their repositories was changed.

## 3.7 What these checks do not establish

- They are tests on chosen and seeded cases, not proofs for every expression a learner can type.
- The browser runs use software WebGL in headless Chrome. They show behaviour, not how a phone performs.
- The axe scans find no violations of the rules they test. They do not replace the manual checklist (report 8).
