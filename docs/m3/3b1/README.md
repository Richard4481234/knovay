# Milestone 3B.1: public-beta release hardening (review package)

**Status.** Completed and not merged or deployed. Milestone 3C has not been started. Representative physical-device
testing, a manual accessibility check and a human mathematical review are still required before the public beta
(report 10).

| # | Report | What it answers |
|---|---|---|
| 1 | [Implementation report](01-implementation-report.md) | what was done; branches, commits, CI; limitations; decisions for you |
| 2 | [The Lagrange scaling defect and its correction](02-math-defect-and-correction.md) | the cause, the fix, and the same review of every other module |
| 3 | [Independent verification and test results](03-verification-results.md) | every check and test, with its result |
| 4 | [Performance: before and after](04-performance-report.md) | the back-to-back comparison with 3B, all fifteen explorers, the remaining budget failures |
| 5 | `bench-ab.json`, `bench-results.json`, `bench-b7-final.json` | the raw benchmark data (back to back; all fifteen explorers; B7 after its last change) |
| 6 | [Physical-device testing](06-device-testing.md) | the device check page, how to open it on a phone, the testing route |
| 7 | [Review worksheet](07-human-review-worksheet.md) and [worked solutions](07-worked-solutions.md) | the 3B worksheet, updated with the scaling defect and the principal-curvature wording |
| 8 | [Manual accessibility checklist](08-accessibility-checklist.md) | keyboard, screen readers, focus, announcements, the Canvas fallback |
| 9 | [Milestone 3C proposal, revised](09-milestone-3c-proposal.md) | the unchanged scope, plus quadrature errors, folds, injectivity, Fubini and Tonelli, workers, Linearia |
| 10 | [Updated release checklist](10-release-checklist.md) | what the updated release candidate contains, and what remains before release |
| 11 | [Rollback instructions](11-rollback.md) | how to undo each possible merge |
| — | `screenshots/` | desktop (1440 × 1000) and phone-sized (390 × 844) screenshots of the release candidate, taken in headless Chrome in this workspace: the home-page card, the hub's new sections, B7's review case and its results, B7 while it calculates (the worker held back 6 s on purpose), a curve of solutions, B6's scaled example, B5's principal-curvature paragraph, the subject tile, and the device check. They are not device screenshots |
| — | `calculo-link.patch` | the cross-link for the separate Calculo repository, kept as a patch (from 3B); applied and live in calculo `main` `81343d5` |

**In the review package** (`Knovay-3B1-review.zip`) these documents are in `docs/`, beside two builds:

- `preview/`, the private preview;
- `preview-public-beta/`, the updated release candidate.

To try either, run `python3 -m http.server 8000` in its folder and open `http://localhost:8000/`. Useful addresses:

- the private preview: `/dev/calculo-3d/`;
- the release candidate: `/calculo-3d/` (its home page shows the Calculo 3D card);
- the device check: `/dev/device-test/`.

Links in the pages that go to `https://knovay.com/...` (for example the home-page card) lead to the live site, where
Calculo 3D is not published: open the addresses above directly instead.
