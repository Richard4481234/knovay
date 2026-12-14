# 1. Implementation report: Milestone 3B.1, public-beta release hardening

## 1.1 Summary

**What was done.**

- **The Lagrange scaling defect is corrected and verified.** Your case (x on the unit circle, written at the scale
  10⁻¹⁴) now gives exactly (1, 0) and (−1, 0), no singular points, and largest and smallest values ±10⁻¹⁴. 3B gave
  169 and 121.
  - Every candidate is validated by independently normalised residuals and the last Newton step, and uncertain
    results are labelled as such.
  - The same kind of defect was found and corrected in B1, B3, B4, B5, B6, the level surfaces and the evaluator.
  - An independent check over scale factors from ±10⁻¹⁴ to ±10¹⁴ passes, with 28 planted errors caught (reports 2
    and 3).
- **Performance.** B6's search and B7's solving, and the maps' level curves, run in workers. The first computations
  of A4, B3, B5, B6 and B7 are split into tasks, and needless redraws are gone. Measured back to back with 3B at 4×
  CPU, total blocking time fell by 54–98% for these five explorers. Some budget failures remain (report 4, §4.5).
- **The home page's Calculo 3D card**, the thumbnail, the wording, and the hub's statements about result kinds and
  review status. All of these are generated only when the lab is public, so they appear in the release candidate.
- **A device check for a nontechnical tester**, with the testing route and instructions (report 6). No device was
  tested.
- **Documents:** the worksheet (with the corrected principal-curvature wording and new scale items), a manual
  accessibility checklist, the revised 3C proposal, the release checklist, the rollback instructions.

**What was not done, as instructed.** Nothing is merged into `main` or deployed. Milestone 3C is not started. The
Calculo repository, Firestore rules, DNS, licensing, advertising and founder attribution are unchanged. OGL is still
the renderer.

## 1.2 Branches, commits and CI

| Branch | Head | What it is | CI (GitHub Actions) |
|---|---|---|---|
| `main` | `f0c7d55`, then `dbefd19` | production. Unchanged by 3B.1. On 13 December 2026 the homepage video (2.2.2) was published on its own, at your request, and `main` was then merged into both 3B.1 branches | (not run by this work) |
| `knovay-3/3b-explorers` | `fdfe4dc` | the 3B checkpoint. **Unchanged** | — |
| `knovay-3/3b-public-beta-rc` | `8a5de85` | the 3B public-beta release candidate. **Unchanged** | — |
| `knovay-3/3b1-release-hardening` | `b7dc461` (code), then one commit that fills in these reports | 3B.1, private-preview configuration (Calculo 3D under `dev/`, not published) | run 49135363755: **success** (9 min 36 s; every job, the 3B.1 scaling checks included) |
| `knovay-3/3b1-public-beta-rc` | `d12937f` (code), then the merge of the reports | the updated public-beta release candidate (Calculo 3D published at `/calculo-3d/`) | run 49135581611: **success** (11 min 23 s; every job, the 3B.1 scaling checks included) |

- Earlier pushes of the same branches: hardening `30deabd` (CI run 49131971045: success, 17 min) and release
  candidate `19d9a42` (CI run 49131974722: success, 10 min).
- CI runs on `knovay-3/**` branches and never deploys. Each run: the site check, the independent verifications (3A.0,
  3A, 3B and the new 3B.1 checks, with their planted errors), `npm test`, the navigation and secrets scans, the
  dependency audit, and the full browser suite on desktop, phone and tablet sizes, with the four lab repositories
  checked out next to Knovay.
- The last commit on each branch only adds the filled-in reports. Its CI run is given in the hand-over message, since a
  report cannot name the run that tests it.
- Tags were not pushed (the environment blocks tag pushes).

## 1.3 Work completed

### Mathematics (report 2)

- `optkit.js`:
  - Newton's method runs to a negligible step. Each end point is validated by ρs (stationarity, against f's sizes),
    ρf (feasibility, against g's sizes) and the last Newton correction, and is valid, uncertain or rejected.
  - Singular points come from the shared, scale-relative critical-point search, with an enclosure test against g = c.
  - Curves of solutions are reported once, unconfirmed.
  - Close solutions of small constraints are kept apart.
  - The projection, matching and rate of λ are scale-free.
- `extremeSummary` (B6): ties and verdicts relative to the size of f on the region.
- `hessianAt` (B5): the zero test is relative to the window's Hessian scale.
- `agreeRel` (B3, B4): agreement is relative to the sizes of the terms.
- B4's implicit slope, projection and "Level all the way" investigation; B1's `cancels` and rounding estimate; B2's
  rounding floor.
- `isosurface.js`: the jump test is relative.
- `evaluate.js`: signs of small constants and of conditions at floating-point points are decided by interval
  enclosures. Values decided this way are reported only if their own enclosure is narrow.
- Pages: B7 shows the validation in its caption, marks unconfirmed rows and markers, and makes its investigations'
  thresholds relative. B5's paragraph on principal curvatures is corrected (report 7, item 19).

### Performance (report 4)

- `jobs.js` (newest request wins, a page fallback without workers), `opt-worker.js` (B6, B7) and `map-worker.js`
  (the maps of B3, B5, B6 and B7).
- A "Calculating…" state with `aria-busy` on B6's and B7's results. Until a new problem's constraint curve arrives,
  B7 also clears its contour map, its graph of f along the constraint and the readouts at P, so that the previous
  problem's drawings are never shown beside the new one.
- The first computations of A4, B3, B5, B6 and B7 run as separate tasks, and an overtaken update stops early.
- B6 and B7 redraw only what a result changes. B6's surface decides its domain by conditions.
- `sampleGraph` can skip its unreported fine-detail test. B7's constraint is drawn with 300 points.

### Home page, wording and hub (reports 10 and 7)

- `tools/build.mjs`:
  - a card for a published lab inside a product, after the product's card. Counts come from the registry and the
    lessons, and the mark from the lab's settings. Its styles (`home-sublab.css`) are inlined only when such a card
    exists;
  - a per-lab thumbnail for its registry items;
  - hub sections for `resultKinds` and `reviewStatus`.
- `content/calculo-3d/lab.json`: the introduction in your words, `thumb`, `panel`, `resultKinds`, `reviewStatus`.
- New files: the thumbnail `assets/kv/thumbs/calculo-3d/mark.svg`, drawn by `tools/previews/calculo-3d-thumb.mjs`,
  and the mark `icon.svg`.
- Release candidate only: the subject's introduction in your words (`data/curation.json`), and the tests for the card.

### Device check (report 6)

`dev/device-test/` was rewritten. The 3A.0 library test moved to `dev/device-test/libraries/`.

### Verification and tests (report 3)

- `tools/verify/calc3b1-export.mjs`, `calc3b1_check.py` and `calc3b1_planted.py`, and `npm run verify:calc3b1`.
- The delivered 3B solver is kept as `tools/verify/legacy/optkit-3b.mjs`, for the planted errors.
- `tests/unit/calc3b1-scaling.test.mjs` (13 tests), a content test for the card, and browser tests for:
  - the review case;
  - "Calculating…" and the newest request winning;
  - the fallback without workers;
  - the new device check.
- Two existing browser tests changed (report 3, §3.3): the device-test page test checks the new page, and the
  release candidate's home-page test also requires the Calculo 3D card. Neither was loosened.
- The benchmark accepts `KV_PORT` and `KV_CPUS`, for back-to-back comparisons.

### Fixed after your approval (13 December 2026)

- **A shared link could open an explorer at its first example instead.** CI found it after `main` was merged in: A2,
  opened from a link, showed its first example in 2 of 5 local runs. Each explorer read the link only after an
  `await`, and its first drawing, which writes the explorer's own state into the address, could finish first. 3B.1's
  faster first drawing made this likely; 3B was not affected in 10 of 10 runs. `readHash` (`explorer.js`) now reads the
  address as the page was opened. After the fix: 20 of 20 probes and 15 of 15 repeats of the test passed.

### The 3D surfaces' look (13 December 2026, at your request)

You found the 3D graphs "plastic". Three changes, in the shared 3D view, so every explorer and activity has them
(`screenshots/look-before-after.jpg`):

- **Colours.** The ramp still runs navy (low), green, gold (high), now through teal and yellow-green, blended in a
  perceptual colour space (OKLab) instead of straight RGB. It no longer passes through dark muddy olive, and its
  lightness rises evenly, so height also reads in greyscale.
- **Mesh lines.** Graphs and parametric surfaces carry thin lines along about 12 rows and 12 columns of their grid, in
  a darker shade of the surface's own colour, like the mesh on a printed figure. They are left off see-through surfaces
  and off A4's surface, whose contour lines already do this job. WebGL draws each surface a hair behind the lines on it
  (polygon offset), which also keeps curves drawn on a surface from flickering. The Canvas fallback leaves the mesh out
  while the view moves.
- **Light.** A softer, brighter matte light (more ambient), darkened a little where a surface turns away from the
  viewer, so its outline reads. The Canvas fallback uses the same formula.

Checked: unit tests (`tests/unit/view3d-look.test.mjs`), the Calculo 3D browser tests, and the 3A.0 and 3A
verifications (0 failures, the same counts). Measured on A2, B5 and A3 (two trials, 1× and 4×), every figure stays
within the earlier ranges; the Canvas fallback's blocking time on A2 at 4× rose from about 41 to 75 ms (budget 200),
from drawing the mesh once the view settles. The colours, the mesh and the light change no number or description.

## 1.4 Tests passed

See report 3 for the details.

| Check | Private preview (`knovay-3/3b1-release-hardening`) | Release candidate (`knovay-3/3b1-public-beta-rc`) |
|---|---|---|
| The review case (f = 10⁻¹⁴x, g = 10⁻¹⁴(x² + y²), c = 10⁻¹⁴) | exactly (±1, 0) with λ = ±1/2; no singular points; max 10⁻¹⁴, min −10⁻¹⁴ | same engine |
| Scale battery: 413 cases, f and g scaled separately and together by ±10⁻¹⁴ … ±10¹⁴ | **0 mismatches** | same engine |
| `verify:calc3b1` (new; independent SymPy/mpmath program) | 6,728 exact, 5,092 floating-point, 0 heuristic, 3 unresolved, **0 failures**; planted errors **28 of 28** | same engine |
| `verify:calc3b` | 7,224 exact, 1,853 floating-point, 180 heuristic, 4 unresolved, **0 failures**; planted errors **54 of 54** | same engine |
| `verify:calc3a`, `verify:calc3a0`, Linearia | **0 failures**; planted errors 27 of 27, 24 of 24, 4 of 4 and 8 of 8 | same engine |
| `npm test` (unit and content tests) | **270 passed, 0 failed** | **270 passed, 0 failed** |
| `npm run check` (registry, links, pages) | passed | passed |
| Full browser suite, local (before the last B7 change) | **551 passed, 0 failed**, 532 skipped | **550 passed, 0 failed**, 533 skipped |
| Browser tests after the last B7 change, local | 3B, B7, accessibility and device-check tests: **125 passed, 0 failed** | 3B, site and home tests: **102 passed, 0 failed** |
| Full browser suite and every check above, in CI on the final code | see §1.2 | see §1.2 |

A skipped browser test is one written to run at one screen size only (most run once, on desktop), or one that applies
only to the other configuration. No test was skipped or loosened to make it pass.

## 1.5 Known limitations

- **No physical device tested; no human mathematical review; no manual accessibility check.** All three are still
  open (release checklist B2–B4).
- **Remaining performance budget failures** (report 4, §4.5):
  - Canvas JavaScript per frame at 4× for A3, A4 and B2–B7;
  - time to drawn frame for A2 and B4 at 4×, and B4's TBT;
  - long tasks of 52–111 ms remain: view creation, one surface build, and a worker result's handling.
- **Transfer size.** With the cache off, the workers fetch their own copies of their modules: B6 and B7 load about
  470 KB instead of 244 KB, B3 and B5 about 348 KB.
- **The 3D view's z-window has a minimum height.** A function whose values vary by much less than 0.1 is drawn flat
  in 3D, though its numbers, maps and 2D plots are correct.
- **The explorers accept typed numbers up to 10⁶ in size** (the input policy). The engine is checked beyond it.
- **The Lagrange solver and B6's search are still searches.** They can miss a solution between starts, and the pages
  say so. "Valid" is a residual-based judgement, not a proof of a nearby exact solution.
- **Count wording.** The subject tile "Multivariable calculus" says "15 labs" (unchanged from 3B; the subject tiles
  use the lab's own word), while the home-page card says "15 explorers and 5 guided activities". Both come from the
  registry.
- **The device check's automatic measurements** run the pages in a frame on the same device. They are not a
  substitute for the tester's own observations, which the page also asks for.

## 1.6 Merging the 3B release candidate

The updated release candidate is the hardening branch with the 3B release candidate (`8a5de85`) merged into it. Three
files conflicted:

- `content/calculo-3d/lab.json`: the candidate's public settings, with 3B.1's introduction and new fields;
- `tools/build.mjs`: the candidate's count for a product's card (what lives at its address), with 3B.1's card for a
  lab inside a product;
- `calculo-3d/index.html`: generated, rebuilt.

`data/curation.json` takes the subject's introduction in your words.

The last hardening commit (`b7dc461`) was merged the same way (`d12937f`), without conflicts: Git applied its changes
to the `dev/` pages to the published copies, and a rebuild changed nothing further.

## 1.7 Decisions requiring your approval

| # | Decision | My recommendation |
|---|---|---|
| D1 | Approve 3B.1 as built (the corrections, workers, wording and card) | **approved by you, 13 December 2026** |
| D2 | The home page: a seventh card for Calculo 3D under "Six labs, one platform" (Calculo 3D is part of Calculo), Calculo's card labelled "Single-variable calculus", the card's deeper green | keep "Six labs": Calculo 3D is not a separate product |
| D3 | Accept the remaining performance exceptions for the beta (report 4, §4.5), or ask for the Canvas fallback to draw less, or for B4 and A2 to get the same treatment | **accepted by you for the beta, 13 December 2026**; revisit with device results |
| D4 | Representative physical-device testing (report 6) and the manual accessibility check (report 8) before the public beta | required |
| D5 | Whether you want the device check also published as a private claude.ai artifact (no computer needed; it would be a copy of the pages on another host) | **approved by you, 13 December 2026: published** in your artifact "Calculo 3D device test" (report 6, §6.2) |
| D6 | Release without a human mathematical review (the hub now says none has been done), or wait for one | your choice |
| D7 | Merge the release candidate and deploy; then the Calculo link patch | after D1–D4 |
