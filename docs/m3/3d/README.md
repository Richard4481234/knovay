# Milestone 3D — vector calculus

Eight explorers, three guided activities, and the verification and reports for them. **Nothing here is merged or
deployed.** The work is on `knovay-3/3d3-surfaces-and-flux`, which contains all four packages.

## The eighteen deliverables you asked for

| | Deliverable | Where |
|---|---|---|
| 1 | Updated source code and commit information | §Commits below; the branch |
| 2 | Eight functioning vector calculus explorers | `/calculo-3d/` D1–D8; `01`–`04` package notes |
| 3 | Three guided activities | `/learn/` A1–A3; `02`, `04` |
| 4 | Working private preview | `10-preview.md` + the zip |
| 5 | Mathematical specifications | `11-mathematics.md` |
| 6 | Numerical algorithm documentation | `12-numerical-algorithms.md` |
| 7 | Independent mathematical verification | `13-verification-results.md` |
| 8 | Complete regression results | `14-regression-results.md` |
| 9 | Accessibility report | `07-accessibility-report.md` |
| 10 | Performance and memory benchmarks | `06-performance-report.md` |
| 11 | Desktop and mobile screenshots | 48 pictures: every page, both sizes, light and dark |
| 12 | Human mathematical review worksheet | `16-human-review-worksheet.md` |
| 13 | Updated device-testing checklist | `08-device-testing.md`; the kit in `dev/device-test/3d/` |
| 14 | Known limitations | `15-known-limitations.md` |
| 15 | Complete Calculo 3D learning pathway | `17-pathway.md` |
| 16 | Knovay 2.5 release checklist | `18-release-checklist.md` |
| 17 | Rollback instructions | `19-rollback.md` |
| 18 | Proposed next academic development milestone | `20-next-milestone.md` |

Also here: `05-public-wording.md`, the four pieces of public text that still say vector calculus is planned, each
with a proposed replacement, **awaiting your approval**, and `09-screen-reader-checklist.md` for the human
testing that is still outstanding.

## In one line each

| | Page | What it is for |
|---|---|---|
| D1 | Vector fields, divergence and curl | what the two numbers measure, with fields that have one and not the other |
| D2 | Line integrals and work | work changes sign when you turn round; arc length does not |
| D3 | Conservative fields and potentials | zero curl is not enough when the domain has a hole |
| D4 | Green's theorem | both forms, with the hypotheses tested rather than assumed |
| D5 | Parametric surfaces | the cross product that measures area, and a singular parameterization of a smooth surface |
| D6 | Surface integrals and flux | the one that needs a side and the one that does not |
| D7 | Stokes' theorem | two surfaces, one edge, one answer; and a closed surface giving zero |
| D8 | The divergence theorem | what is made inside has to leave, and every piece must face out |
| A1 | Where does the fluid go? | divergence and curl as flux and circulation per unit area |
| A2 | Does the path matter? | path independence, and the loop that breaks it |
| A3 | The boundary tells the story | one circle, many surfaces, and what changes when it closes |

## The numbers

| | |
|---|---|
| Independent verification | 5,865 exact comparisons, 890 floating-point, **0 failures** |
| Planted errors caught | **63 of 63** |
| Unit and content tests | 353 passing |
| Browser tests | 463 desktop, 188 phone, 84 tablet |
| Registry | 312 items, 0 warnings; 43 lab explorers, 22 lessons |
| Main-thread blocking on D5–D8 | 0 ms (the work runs in a worker) |

## Commits

| | |
|---|---|
| `6f09493` | Part 3: checkpoints, baselines, the architecture audit |
| `9f3e9a3` … `e37d241` | **3D.1** engine, D1, D2, verification (28 planted errors) |
| `ccaf065` … `039b234` | **3D.2** potentials, Green's theorem, D3, D4, the first two activities (44) |
| `a83568d` | **3D.3** the surface engine, D5, D6 (51) |
| `7650ef7` | **3D.4** Stokes, the divergence theorem, the third activity (63) |
| `940fa74` | pathway and cross-explorer integration; the public wording proposed |
| `9525e1a` | the surface and theorem integrals moved off the page |
| `5358db4` | readouts fit a 320-pixel screen; the measuring tools |

## What is still open, and what only you can close

1. Read the eight explanations as a teacher (`16`). Nothing I can run replaces this.
2. Approve the public wording (`05`): four strings.
3. One phone run of the device check (`08`) — and the 3C checklist, still unanswered.
4. A screen-reader pass (`09`), about twenty minutes.
5. The production Firestore security review, tracked separately and **not** complete.
