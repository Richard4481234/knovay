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

{{BRANCHES}}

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
- A "Calculating…" state with `aria-busy` on B6's and B7's results.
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
- The benchmark accepts `KV_PORT` and `KV_CPUS`, for back-to-back comparisons.

## 1.4 Tests passed

See report 3 for the details.

{{TESTS}}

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

## 1.7 Decisions requiring your approval

| # | Decision | My recommendation |
|---|---|---|
| D1 | Approve 3B.1 as built (the corrections, workers, wording and card) | — |
| D2 | The home page: a seventh card for Calculo 3D under "Six labs, one platform" (Calculo 3D is part of Calculo), Calculo's card labelled "Single-variable calculus", the card's deeper green | keep "Six labs": Calculo 3D is not a separate product |
| D3 | Accept the remaining performance exceptions for the beta (report 4, §4.5), or ask for the Canvas fallback to draw less, or for B4 and A2 to get the same treatment | accept for the beta; revisit with device results |
| D4 | Representative physical-device testing (report 6) and the manual accessibility check (report 8) before the public beta | required |
| D5 | Whether you want the device check also published as a private claude.ai artifact (no computer needed; it would be a copy of the pages on another host) | your choice |
| D6 | Release without a human mathematical review (the hub now says none has been done), or wait for one | your choice |
| D7 | Merge the release candidate and deploy; then the Calculo link patch | after D1–D4 |
