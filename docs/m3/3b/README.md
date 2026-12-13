# Milestone 3B: Calculo 3D, multivariable differentiation and optimization

**Status.** This work is on branch `knovay-3/3b-explorers`. The branch starts from the 3A checkpoint `412066e`, with
production `main` merged in, so the About 2.2.1 maintenance is kept.

- Not merged and not deployed.
- Milestone 3C has not been started.
- Calculo 3D is still a private preview under `dev/`, with `noindex`, and is in no menu, search, registry or sitemap.
- The combined public beta (3A + 3B) is prepared as a separate release candidate, branch
  `knovay-3/3b-public-beta-rc`. It is also not deployed.

| # | Deliverable | File |
|---|---|---|
| 1 | Implementation report: the 7 explorers, 3 activities and integration, with iterations | `01-implementation-report.md` |
| 2 | Mathematical correction report (issues A, B, C, and one more found by the checks) | `02-mathematical-corrections.md` |
| 3 | Independent verification results | `03-verification-report.md` |
| 4 | Accessibility report | `04-accessibility-report.md` |
| 5 | Performance report (workspace, not devices) | `05-performance-report.md`, `bench-results.json` |
| 6 | Physical-device status: none tested; what the public beta needs | `06-device-status.md` |
| 7 | Known limitations | `07-known-limitations.md` |
| 8 | Human mathematical review worksheet, with separate worked solutions | `08-human-review-worksheet.md`, `08-worked-solutions.md` |
| 9 | Milestone 3C proposal (not started) | `09-milestone-3c-proposal.md` |
| 10 | Architecture, regression (unit and browser test results) and integration | `10-architecture-regression-integration.md` |
| 11 | Combined public beta: the release candidate and the release checklist | `11-public-beta-release-checklist.md`, `calculo-link.patch` |
| 12 | Rollback instructions | `12-rollback.md` |
| — | Desktop and mobile screenshots | `screenshots/` |

## In short

**Built**
- Seven explorers:
  - B1 partial derivatives;
  - B2 tangent planes and linearization;
  - B3 the gradient and directional derivatives;
  - B4 the chain rule;
  - B5 the Hessian and critical points;
  - B6 extreme values on a region;
  - B7 Lagrange multipliers.
- Three activities: *Walk uphill fastest*, *Is it a saddle?* and *The best box on a budget*. They have predictions,
  tasks completed only by the learner, explanations, practice and mastery checks, with progress kept only in the
  browser.
- The hub now has 15 explorers, 5 activities and a 15-step pathway.
- Rendering is unchanged: OGL, with the Canvas fallback; three.js is never loaded.

**Corrections.** The three review issues are fixed and tested:
- critical points: scale-aware, with an inconclusive test told apart from no critical point;
- the angle normalisation: exact, with no fixed tolerance;
- curve quantities: each needs only its own derivatives, and a small curvature is told apart from zero.

The checks found one more: curve quantities where r itself is undefined. It is fixed too.

**Mathematics checked**
- 3B: 7 223 exact and 1 853 floating-point checks against SymPy and mpmath, 0 failures, 54 of 54 planted errors
  caught.
- 3A, 3A.0 and Linearia: 0 failures on rerun.
- This is evidence for the cases tested, not a proof, and no human review has been done yet.

**Performance** (this workspace)
- A4's contours now run in a worker.
- A2's examples and A5's outlier are fixed.
- Layout shift is at most 0.024, and LCP is under 0.9 s on slow 4G.
- At 4× CPU, B6 and B7 still compute for 66–91 ms when an example changes, and five explorers have TBT above 200 ms
  at load.
- No device was tested; mobile testing is a public-beta requirement.

**Accessibility.** 84 axe scans of all 21 pages, in both themes, at two sizes, show 0 violations of any impact. One
contrast fix was made, and keyboard routes were tested. No assistive-technology testing has been done.

**Regression**
- Unit and content tests: 256 pass.
- Browser suite: 548 passed, 0 failed.
- Published pages are unchanged except for the version token of the lesson runtime in 13 lesson pages. The home page,
  registry and sitemap are identical to production.

**Release candidate.** It makes Calculo 3D public at `/calculo-3d/`, with the activities under `/learn/`, the
Multivariable calculus subject available, and search, registry and sitemap entries. Calculus keeps exactly its 23
labs. Its tests are 256 and 547 passing, 0 failing. It found and fixed a slug clash: B4 is now
`multivariable-chain-rule`.

**Not changed:** Firestore rules, DNS, licensing, advertising, founder attribution and the calculo repository. The
Calculo link is a patch only.

## Open for you

1. Review Milestone 3B.
2. Representative mobile testing (report 6), which the public beta requires.
3. The release decisions in report 11: approval, wording, how Calculo 3D appears on the home page, and the merge.
4. The human mathematical review, or a decision to release the beta without one.
5. Whether to begin 3C as proposed (report 9).

Still tracked separately: the Firestore security review (production data security is not verified), licensing, the
Linearia trademark review, the founder questionnaire, UIL permission, and the owner-side tags.

## Trying the preview

The review package's `preview/` folder holds the built site files the preview needs. From that folder run:

```
python3 -m http.server 8000
```

Then open `http://localhost:8000/dev/calculo-3d/` for the hub, or an explorer such as
`http://localhost:8000/dev/calculo-3d/lagrange-multipliers/`.

- Add `?renderer=canvas` to see the fallback.
- The new activities are at `/dev/learn/walk-uphill-fastest/`, `/dev/learn/is-it-a-saddle/` and
  `/dev/learn/best-box-on-a-budget/`.
- The review package's `preview-public-beta/` folder holds the release candidate's build. It works the same way, at
  `http://localhost:8000/calculo-3d/`.

## Screenshots

These were taken in this workspace's headless Chrome (software WebGL) on 13 December 2026, with reduced motion on; they
are not from a device.

- **Desktop (1440 × 900), light:** the hub, B1–B7, and the three activities.
- **Desktop, dark:** the hub, B3, B7.
- **Phone size (390 × 844, 2× pixels), light:** the hub, B1–B7, and the three activities.
- **Phone size, dark:** the hub, B3, B7.

File names: `<desktop|mobile>-<light|dark>-<page>.jpg`.
