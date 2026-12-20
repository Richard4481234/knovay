# Milestone 4A.0 — hardening

The first package of Milestone 4A. Its purpose is to pay the testing debt carried since 3C, not to add
mathematics. **Nothing here has been merged or deployed**; production serves Knovay 2.5 (`a78f208`), unchanged.

**Start with [`12-report.md`](12-report.md)**, the report on the final hardening, then
[`13-first-device-run.md`](13-first-device-run.md), the first real run of the dashboard. `08-report.md` is the
earlier report on the first half of the package; it is kept as the record of what was reviewed, and
`12-report.md` supersedes it wherever the two differ.

| File | What it holds |
|---|---|
| [00-baselines.md](00-baselines.md) | Heads, the rollback reference, and every baseline suite before any change |
| [01-testing-dashboard.md](01-testing-dashboard.md) | The dashboard: what it covers, the five states, what it refuses to do |
| [02-regression-added.md](02-regression-added.md) | The visual, performance and harness checks of the first half, and the two proved against real 3D defects |
| [04-unresolved-cases.md](04-unresolved-cases.md) | All eight unresolved verification cases: input, orientation, reference value, why — with the signs reconciled |
| [05-firestore-rules-how-to-send.md](05-firestore-rules-how-to-send.md) | How to send the production rules safely, and what never to send |
| [06-harness-defects.md](06-harness-defects.md) | Defects found in the testing kit itself, including the one the first device run found |
| [07-human-testing-status.md](07-human-testing-status.md) | What a person still has to do. One Windows laptop has been measured; no phone, no tablet, no answers yet |
| [08-report.md](08-report.md) | The first report (17 December). Superseded in part by `12-report.md` |
| [09-milestone-4a-spec.md](09-milestone-4a-spec.md) | The 4A specification as authorized. **Dormant** until 4A.1 is authorized separately |
| [10-exact-surface-integration.md](10-exact-surface-integration.md) | The exact engine can already integrate the cone's flux: demonstrated, and deferred |
| [11-what-each-check-measures.md](11-what-each-check-measures.md) | Which checks read drawn pixels, which read geometry or state, and what only a person can judge |
| [12-report.md](12-report.md) | **The current report**: the calculation-lifecycle fix (29.7 s to 1.2 s), its tests, and everything above in summary |
| [13-first-device-run.md](13-first-device-run.md) | 19 December: the dashboard's first run, on a Windows computer: 17 passed, and one failure that was the check's fault |

There is no `03`: the visual and performance checks were first planned as two documents and written as one.

## Where it stands

401 unit tests pass, and so does the browser suite: 917 tests, across three viewports. A local run shows one
fewer unless `npm run test:sdk-setup` has been run first, because one test needs the real Firebase SDK. The
mathematics verifies exactly as it did at the 2.5 release: 5,865 exact and 890 floating-point comparisons,
0 failures, 63 of 63 planted errors caught.

The automated half of this package was reviewed and approved on 18 December. The final hardening that review
asked for is done and reported in `12-report.md`, and awaits review. **The human-testing gate is still open**:
no phone or tablet has been measured, and the 38 by-hand questions, 51 worksheet steps and 8 screen-reader items
are unanswered. Nothing has been recorded as verified that was not.
