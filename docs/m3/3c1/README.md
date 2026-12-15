# Milestone 3C.1: final corrections and release readiness — review package

**Status: released.** Approved by you on 14 December 2026 ("accept and merge"), merged into `main` as `e9c3b00` and
deployed by GitHub Pages the same evening. The checks on the live site are in `11-release-and-rollback.md` §11.6.
Physical-device testing and a screen-reader test were not done before the release (`10-outstanding-decisions.md`).

- Branch `knovay-3/3c-integrals`, release candidate **`fcce37d`**, based on `main` at `7279d20`.
- Scope: your brief "Milestone 3C.1: Final Corrections and Release Readiness". Milestone 3D is a proposal only and was
  not implemented.
- Physical-device testing has not been done: the kit is ready (`07-device-testing.md`).
- No screen reader was used: automated accessibility checks only, with instructions for a real test (`06-accessibility.md`).

## The eleven items you asked for

| # | Item | Where |
|---|---|---|
| 1 | Summary of corrections | `01-summary-of-corrections.md` |
| 2 | Guarantees and limitations | `02-guarantees-and-limitations.md` |
| 3 | Before/after performance | `03-performance.md` |
| 4 | Raw benchmarks | `bench/*.json` (with `bench/summarize.py`), `logs/benchmarks/`, `a11y-3c.json` |
| 5 | Verification results and failure logs | `05-verification-results.md`, `logs/release-candidate/`, `logs/development/` |
| 6 | Accessibility report | `06-accessibility.md` (with screen-reader test instructions) |
| 7 | Device-testing kit and instructions | `07-device-testing.md`; the kit is `dev/device-test/3c/`, the private claude.ai copy, and the local package |
| 8 | Final screenshots | `screenshots/` (desktop and phone, light and dark), `screenshots/a11y/` (320 px and forced colours) |
| 9 | Release-candidate commit and CI | `09-release-candidate.md`, `05-verification-results.md` §5.4 and §5.6 |
| 10 | Outstanding decisions | `10-outstanding-decisions.md` |
| 11 | Release and rollback checklist | `11-release-and-rollback.md` |
| — | Milestone 3D proposal | `12-milestone-3d-proposal.md` |

## In one paragraph

Interval bounds are no longer called "certified". They are rigorous only under a stated assumption about the
browser's functions, and "conditional" when they depend on a condition that was only sampled. Polynomial conditions
are now proved exactly where possible, and narrow invalid regions are found and refused. Improper integrals are
refused without implying divergence. C6 says "orientation change detected" for typed maps, and "fold" only for its
fold example. Every piece of numerical evidence is called evidence.

The Linearia link is in, with your wording. One performance pass brought the median load blocking time under 200 ms on
every page at 4× slowdown (single trials up to 238 ms). Single long tasks of 54–188 ms remain, and the Canvas fallback is slow at 4×; both wait on the device
test. Visual cues, announcements and focus were improved.

The release candidate passes the mathematical verification (0 failures, 59 of 59 planted errors caught), the unit
tests, the full browser suite and CI. Two flaky tests were found and fixed: a wall-clock timing test and a race in a
Linearia test.

## How to run the checks yourself

```bash
npm run check && npm test
npm run verify:calc3c                                  # about 4 minutes; needs Python 3 with SymPy and mpmath
npx playwright test                                    # the full browser suite (about 12 minutes here)
KV_BASE=http://127.0.0.1:8766 node tools/perf/integrals-bench.mjs out.json 3        # with a local static server
KV_MODE=rapid KV_CPUS=4 KV_BASE=… node tools/perf/integrals-bench.mjs out.json 2    # also: KV_RENDERER=canvas, KV_NET=slow4g, KV_CACHE=warm
KV_BASE=… node tools/perf/a11y-audit-3c.mjs out.json shots/
```
