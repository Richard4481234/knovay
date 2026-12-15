# Milestone 3C: multiple integrals — review package

> **Superseded in part by Milestone 3C.1 (`docs/m3/3c1/`).** This package is kept as the record of 3C. Where they
> differ, 3C.1 is current: "certified bound" is now "interval bound" (conditional where a check was only sampled); the
> Linearia link is applied, with your wording; C6 says "orientation change detected" for typed maps; and the slowest
> example's timing is reconciled (`docs/m3/3c1/02-guarantees-and-limitations.md` §2.4).

**Status: implemented on a branch, not merged, not deployed.** Nothing here is live on knovay.com. Merging and
deploying need your approval (§7 of `08-decisions.md`).

- Branch: `knovay-3/3c-integrals`, based on `main` at `7279d20`.
- Scope: as approved in principle in `docs/m3/3b1/09-milestone-3c-proposal.md` and authorized by your "go ahead". That
  means the seven explorers C1–C7, the two activities, pathway steps 16–22 in a new hub group "Integration", and the
  verification, accessibility, performance, screenshots and worksheet.
- Not in scope, and not done: vector calculus (3D/3E), any change to the Calculo repository, Firestore, analytics,
  licensing or founder attribution.

## What to read, in order

| File | What it holds |
|---|---|
| `08-decisions.md` | **The decisions that need you**: the changed lab introduction, C6 and the flagship label, the Linearia link, the release itself |
| `01-implementation-report.md` | What was built: the engine, the seven explorers, the activities, the hub, the tests |
| `02-mathematics.md` | How each kind of answer is obtained (exact, estimate, certified bound, refused), and what each label promises |
| `03-verification-results.md` | The independent SymPy/mpmath check (2,401 comparisons, 0 failures), 48 planted errors (all caught), unit and browser tests |
| `04-performance-report.md` | Measurements in this workspace's headless Chrome (not a device), before and after moving work into the worker |
| `05-accessibility.md` | Automated scans, keyboard paths, what a screen reader is given, and what was not tested |
| `06-known-limitations.md` | What the pages cannot do, and what they say when they cannot |
| `07-human-review-worksheet.md` | Values to check by hand on each page, with worked solutions |
| `linearia-link.patch` | The one-line "Beyond linear maps" link for Linearia's determinant lab: prepared, **not applied** |
| `screenshots/` | Each explorer and activity on a desktop and a phone, light and dark |
| `bench-results.json`, `bench-before.json` | The raw performance measurements (after, before) |

## How to run the checks yourself

```bash
npm run check                 # build, registry, lessons
npm test                      # unit and content tests
npm run verify:calc3c         # export → SymPy/mpmath check → planted errors (about 2–3 minutes)
npx playwright test tests/e2e/calc3d-3c.spec.mjs tests/e2e/calc3d-explorers.spec.mjs
KV_BASE=http://127.0.0.1:8766 node tools/perf/integrals-bench.mjs out.json 2   # with a local static server
```

The verification needs Python 3 with SymPy and mpmath, as the 3A and 3B checks do.

## Commits on the branch

`0086f26` engine (exact polynomials, cubature) · `3fd5b27` regions · `14d6441` rewrites, splitting, integral jobs ·
`fb29757` C1 · `05953d4` C2 · `596edb4` C3 · `31b5d77` C4 · `3efa38d` C5 · `e834c2f` C6 · `08a1934` C7 ·
`de1e292` activities · `f45949b` lab texts and tests · `0063efe` and `d17b9c1` shared computations ·
`fc078d2` verification and unit tests · `18ca50a` browser tests, Cancel fix, Linearia patch · `d97ea6e` C6 in the
explorer suite, benchmark · `e3ba590` and `7ee98ee` work moved into the worker · `1f6f8f2` styles scoped to the 3C
pages · `ddaab8e` and `618b531` captions, marker words, this package · then the analytics test and CI's 3C
verification step. CI on the branch: all jobs pass (run 49253542824).

Commit messages on the branch describe C6 as "(flagship)" because the proposal named it so. It is **not** marked as a
flagship in `lab.json`; see `08-decisions.md` §2.
