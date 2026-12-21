# Milestone 4A.0 — hardening

This package addresses testing gaps from 3C and 3D. **The corrections await review.** Nothing in this package has been merged or deployed.

**Start with [14-corrections-and-retest.md](14-corrections-and-retest.md)** for the fixes and their local test results. The [earlier hardening report](12-report.md) and [first device run](13-first-device-run.md) preserve the evidence available before these corrections.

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
| [12-report.md](12-report.md) | The earlier hardening report, including the calculation lifecycle change and its tests |
| [13-first-device-run.md](13-first-device-run.md) | 19 December: the dashboard's first run, on a Windows computer: 17 passed, and one failure that was the check's fault |
| [14-corrections-and-retest.md](14-corrections-and-retest.md) | Dashboard and explorer fixes, independent mathematical checks, local retest and open work |

There is no `03`: the visual and performance checks were first planned as two documents and written as one.

## Where it stands

The latest local runs are recorded in [14-corrections-and-retest.md](14-corrections-and-retest.md). The earlier CI results apply to the earlier branch. A full CI run of these corrections is still outstanding.

The [human checks](07-human-testing-status.md) remain open. There is one laptop record, no physical phone or tablet run, and no completed human worksheet or screen-reader review. The production Firestore rules still need a separate review. Calculo 3D remains in public beta.
