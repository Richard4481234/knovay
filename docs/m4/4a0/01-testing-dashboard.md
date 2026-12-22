# 4A.0 — the testing dashboard

`dev/device-test/4a0/`, opened at `/dev/device-test/4a0/` on a served copy, or packaged for claude.ai with
`KIT=4a0 node tools/perf/device-check-artifact.mjs <root> <out>`.

It replaces three separate things — the 3C kit, the 3D kit, and two worksheets kept as markdown — with one page
that remembers what has been done.

## What it covers

| Section | Items |
|---|---|
| This device | browser, system, screen, pixel ratio, input, graphics, threads, memory, long-task support |
| Automatic benchmarks | 18 pages: C1–C7 and D1–D8, A1–A3; optionally each 3D page again on the Canvas fallback |
| Questions only a person can answer | **38**: 7 + 10 for 3C, 11 + 10 for 3D |
| Mathematical review | **51 steps** across 15 pages, with the working behind a disclosure |
| The questions I most wanted answered | 4, free text |
| Screen reader | 8 representative items |
| Export | plain text and JSON |

The authorization says 37 outstanding manual questions. The real count is 38 — 17 for 3C and 21 for 3D, one per
route page plus ten common ones per milestone. The dashboard asks all 38 and the test suite pins that number.

## The five states

Kept distinct everywhere, including in both exports:

| State | Meaning |
|---|---|
| passed | measured or answered, and met what was asked |
| failed | measured or answered, and did not |
| invalid | measured, but in conditions that make the measurement meaningless; **neither a pass nor a failure** |
| untested | never done on this device |
| skipped | not applicable on this device |

A roll-up reports the worst state present, so a failure can never hide behind passes, and an empty roll-up is
untested rather than passed.

## What it will not do

- **It will not answer for you.** Nothing is pre-filled. An unanswered question exports as `untested` with a
  null answer, and the caveats travel with the results, so a report cannot be mistaken for a clean run.
- **It will not ask you to repeat valid work.** "Run what is outstanding" skips every page that already has a
  passed or failed result; only invalid and untested pages are re-measured.
- **It will not lose a good measurement.** If a later run of the same page is invalid, the earlier valid
  measurement is kept and the attempt is recorded beside it as `supersededAttempt`.
- **It will not discard earlier kits' work.** Results saved on the same device by the 3B.1, 3C or 3D kits are
  read in and marked with the key they came from.
- **It will not show you the answer first.** Each worksheet page's working is behind "Show the working", so the
  page is judged before the derivation is visible. That is the separation the authorization asked for.
- **It will not claim an accessibility audit.** The screen-reader section says on its face that it is a
  representative pass.

## Repeating one test

Every row of the benchmark table has its own button, so a single page can be re-measured without running the
other seventeen. A page measured while the tab was hidden or scrolled out of view says so in the row and in
both exports, with how long it was held back.

## The worksheets stay the source of truth

`tools/perf/worksheet-to-json.mjs` reads `docs/m3/3c/07-human-review-worksheet.md` and
`docs/m3/3d/16-human-review-worksheet.md` into `dev/device-test/4a0/worksheet.json`, splitting each page's steps
from its working. The worksheets remain readable on their own and a correction to one reaches the dashboard by
re-running that script.

## Tested

13 browser tests in `tests/e2e/dashboard-4a0.spec.mjs`, covering: every question present and none pre-answered;
the working hidden until asked for; an answer remembered across a reload; a problem counted as a failure;
"Not tried" staying untested; the export carrying the five states, the legend and the caveats; the JSON marking
unanswered items untested with a null answer; a page actually measuring when run; and a recorded pass surviving.
