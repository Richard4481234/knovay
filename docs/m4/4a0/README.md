# Milestone 4A.0 — hardening

The first package of Milestone 4A. Its purpose is to pay the testing debt carried since 3C, not to add
mathematics. **Nothing here was merged or deployed**; production serves Knovay 2.5 (`a78f208`), unchanged.

**Start with [`08-report.md`](08-report.md)** — it has the findings, the deliverables and the recommendation on
leaving public beta.

| File | What it holds |
|---|---|
| [00-baselines.md](00-baselines.md) | Heads, the rollback reference, and every baseline suite before any change |
| [01-testing-dashboard.md](01-testing-dashboard.md) | The dashboard: what it covers, the five states, what it refuses to do |
| [02-regression-added.md](02-regression-added.md) | The 58 new checks, and the two proved against real 3D defects |
| [04-unresolved-cases.md](04-unresolved-cases.md) | All eight unresolved verification cases, named and diagnosed |
| [05-firestore-rules-how-to-send.md](05-firestore-rules-how-to-send.md) | How to send the production rules safely, and what never to send |
| [06-harness-defects.md](06-harness-defects.md) | Defects found in the testing kit itself |
| [07-human-testing-status.md](07-human-testing-status.md) | What is still outstanding. Every item is untested |
| [09-milestone-4a-spec.md](09-milestone-4a-spec.md) | The 4A specification as authorized. **Dormant** |

## The one-line summary

379 unit tests and 861 browser tests pass, the mathematics is untouched and verifies identically, five defects
were found and three fixed — and every piece of human evidence the lab needs is still outstanding, because I
have no phone, no tablet and no screen reader, and I will not record a verification that did not happen.
