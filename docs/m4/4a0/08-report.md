# Milestone 4A.0 — hardening: the report

> **This is the first report, of 17 December 2026, kept as the record of what was reviewed.** The review asked
> for further work, and [`12-report.md`](12-report.md) reports it. Where the two differ, `12-report.md` is
> current: in particular the superseded-calculation delay described below as not fixed **has since been
> fixed**, the test counts have grown, and one claim made here about evaluation budgets was withdrawn.

Branch `knovay-4/4a0-hardening`, cut from `main` at `0880e27`. **Nothing was merged and nothing was deployed.**
Production still serves Knovay 2.5 (`a78f208`), unchanged.

## What was asked, and what happened

| § | Asked | Done |
|---|---|---|
| 1 | Preserve the release; branch; baselines | Heads verified, rollback reference is now the `knovay-2.5` tag, all five baseline suites recorded with no drift |
| 2 | One testing dashboard | `dev/device-test/4a0/`: 18 pages, 38 questions, 51 worksheet steps, 8 screen-reader items, two exports |
| 3 | Visual and performance regression; test the harness | 58 new checks; two proved against real 3D defects; two harness defects found and fixed |
| 4 | Investigate the unresolved cases | All eight named and diagnosed; no budget raised, no tolerance weakened |
| 5 | Address human testing findings | **Nothing to address: no results have been supplied** |
| 6 | Production security | Instructions written; no credentials requested; production untouched |
| 7 | Deliverables, ≤ 5 iterations | Below; three implementation-review-repair rounds used |

## The numbers

| Suite | At the start | Now |
|---|---|---|
| `npm run check` | 312 items, 0 warnings | **unchanged** |
| `npm test` | 353 passed | **379 passed, 0 failed** (+26 harness tests) |
| `npm run test:e2e` | 736 passed | **861 passed, 0 failed** (+125 across viewports) |
| `npm run verify:calc3d` | 5,865 exact / 890 float / 0 fail / 63 of 63 planted | **unchanged** |
| `npm run scan:secrets` | 0 possible secrets | **0 possible secrets** (1,086 files) |
| `npm run release:check` | 0 problems | **0 problems** |

The mathematics is untouched: identical verification figures before and after. Everything added is test and
tooling, plus two corrections inside the device-check kit.

## What was found

Five things, none of them from running a test that already existed.

1. **Two kits shared a localStorage key.** The 3D kit stored under the 3C kit's key, so either silently
   destroyed the other's saved answers. Had the 17 outstanding 3C questions ever been answered, running the 3D
   kit would have wiped them. Fixed, with migration so nothing already saved is lost.
2. **A visual check that passed on broken code.** The first flat-colour check sampled the whole canvas and did
   *not* catch the planted D6 defect, because the axes and background keep the colour count up. Replaced by one
   that reads the surface's own vertex colours and does catch it.
3. **A cancellation test that skipped silently.** It looked for D6's input box and skipped on D7 — the same
   shape of gap that left 3D's cancellation check pointed at 3C's pages and never executed. No skips now.
4. **A superseded calculation is left running.** Changing the input while a heavy integral runs does not
   terminate it; the new request waits behind it. Measured: **29.7 s** of "Calculating…" for an answer then
   discarded. Correctness holds throughout — the stale result is never shown. Not fixed here; see below.
5. **The verifier discarded which cases were unresolved.** It counted them and threw the detail away. Fixed, and
   that is how all eight were identified.

## The unresolved cases: the short version

The full investigation is in `04-unresolved-cases.md`. In summary: of the eight, two are correct mathematics
reported correctly, two are a stated scope limit of the exact arithmetic (no logarithms), and four are two
instances of one real limitation — the confirmation step cannot confirm a quadratic field's flux through the
cone's slanting side.

For those four the engine **has the right answer** — its estimate agrees with an independent SymPy computation
to every digit it prints — and declines to publish it unconfirmed. Raising the budget does not help: twenty
times the default, over three minutes, still unresolved. **No budget was raised and no tolerance was weakened.**

## Two things I recommend, and did not do

Both are real improvements. Neither is hardening, and both touch code every explorer in the lab shares, so
neither belonged in a package whose purpose is to establish that the lab is stable.

1. **An exact path for surface integrals.** Every flux in the lab is computed numerically, including ones whose
   integrand is a low-degree polynomial with an elementary answer. These integrands are polynomials in *u* times
   trigonometric polynomials in *v* over a rectangle, a family with a closed form. An exact path would turn the
   four unresolved cases into *known* rather than *confirmed*. It needs its own verification pass and its own
   planted errors, because it would change the result of every surface integral in the lab.
2. **Terminate a superseded job.** `jobs.js` leaves an abandoned calculation running. A contained fix is for a
   new request to terminate the one in flight rather than queue behind it, at the cost of restarting the worker.
   It affects every explorer in 3B, 3C and 3D, so it wants its own package and its own device check.

## Deliverables (§7)

| Asked for | Where | State |
|---|---|---|
| Unified testing dashboard | `dev/device-test/4a0/` | **Done** |
| Current physical-device report | `07-human-testing-status.md` | **None exists.** One Windows laptop, from 3D. No phone, no tablet |
| Manual review results | `07-human-testing-status.md` | **Not supplied** |
| Mathematical review status | `07-human-testing-status.md` | **Untested**: 51 steps, none answered |
| Screen-reader testing status | `07-human-testing-status.md` | **Untested**: 8 items, none answered |
| Visual and performance regression results | `02-regression-added.md` | **Done**: 32 checks, 0 failing |
| Hardening changes and test results | this file, `06-harness-defects.md` | **Done**: 379 unit, 861 browser, 0 failing |
| Remaining limitations | below | **Done** |
| Beta graduation recommendation | below | **Done** |

## Remaining limitations

- **No phone or tablet has ever been tested.** Three milestones of Calculo 3D rest on measurements from one
  Windows laptop with a real GPU.
- **38 by-hand questions, 51 worksheet steps and 8 screen-reader items are untested.** Not failed: never done.
- **Production Firestore rules have never been seen.** Production data security is not verified.
- Four verification cases end unresolved, by design, with the engine's unpublished estimate independently
  confirmed to agree.
- A superseded calculation leaves the page busy for as long as the abandoned work takes.
- The hypotheses tests are interval arithmetic over a grid: evidence, not proof. The pages say so.
- Local browser figures in this milestone were measured on Playwright 1.66 against the sandbox's pinned
  Chromium rather than 1.66's own, because `cdn.playwright.dev` is outside this environment's allowlist. CI
  downloads the correct browsers; CI is the authority.

## Recommendation: is Calculo 3D ready to leave public beta?

**No. Not yet — and the gap is no longer in the software.**

What would support graduating is largely in place. The mathematics is verified to 5,865 exact and 890
floating-point comparisons with zero failures and every one of 63 planted errors caught, by a checker that
shares no code with the engine. 861 browser tests pass across three viewports, including axe scans in light and
dark on every page. The presentation defects that got through 3D now have regression checks, two of them proved
against the real defects. The harness that lost two device-check runs now has 26 tests of its own.

What is missing is entirely human evidence:

- **no phone has ever opened these pages under measurement** — and the one defect class that reached production
  in 3D, the Canvas fallback drawing six times its geometry, was invisible to every automated check and visible
  immediately on real hardware;
- **38 questions about whether the pages make sense** are unanswered;
- **51 worksheet steps** asking whether the mathematics is explained correctly, rather than computed correctly,
  are unanswered;
- **no screen reader has been used on the lab**, and axe passing is not the same claim;
- **production data security is unverified.**

"Beta" has been accurate for three milestones precisely because of this list, and shipping a thirty-first page
would not shorten it. My recommendation is to graduate Calculo 3D to 1.0 when, and only when:

1. the dashboard reports a phone run with no failures, or with its failures fixed and re-measured;
2. the 38 by-hand questions are answered, with any problems addressed;
3. the 51 worksheet steps are answered, with any mathematical corrections made;
4. a screen-reader pass is done, or the decision is explicitly recorded that it will not be and 1.0 ships with
   that stated as a known limitation;
5. the production Firestore rules have been read and reported on.

Items 1–4 are perhaps an afternoon of your time plus whatever the findings need. Item 5 is ten minutes of
copying text. None of it needs another milestone of mine first.

## What I need from you

- Run the dashboard on a phone and send me the JSON.
- Answer what you can of the 38 questions and the 51 steps.
- Send the production Firestore rules, per `05-firestore-rules-how-to-send.md`.
- Then approve or reject this package. **4A.1 does not start until you approve it**, and nothing merges or
  deploys without your explicit word.
