# Knovay 2.1 — Milestone 2A review package: Interactive Learning Framework

Branch `knovay-2.1/milestone-2a` in `knovay`, from `main` at a9ea207 (the 2.0 release). Not merged, not deployed.
No other repository changed. Milestone 2B (Linear Algebra Lab) has not been started and waits for approval.

## What was built

- A lesson framework: lessons are validated JSON (no code), rendered to static pages, enhanced by a small
  runtime, with content, mathematics, drawing and assessment in separate modules
  ([framework.md](framework.md)).
- Eight stage kinds (intro, predict, explore, experiment, observe, explain, practice, mastery), any subset per lesson.
- Reusable parts: stage navigation, objectives and prerequisites, formulas and described figures, predictions
  that come back beside the result, experiment tasks with completion conditions, measurement tables, simulation
  adapters, numeric answers (numbers or expressions) and multiple choice, hints, worked solutions, misconception
  feedback, progress and a mastery check.
- Three pilot lessons: [the Pythagorean theorem](https://knovay.com/learn/pythagorean-theorem/) (evidence versus
  proof), [projectile motion](https://knovay.com/learn/projectile-motion/) (why 45°, and when not), and
  [Riemann sums](https://knovay.com/learn/riemann-sums/) (four methods, errors and rates, the integral as a limit,
  and how the function changes the behaviour). These URLs exist on the branch only.
- Local progress: completed stages and activities, attempts, predictions, measurements, mastery, bookmarks,
  resume, erase, download and load (merge or replace), with damaged data set aside. Nothing is sent to Firebase
  or anywhere else.
- A /learn/ page, "Guided lessons" on the geometry, mechanics and calculus subject pages, sitemap entries and
  structured data.
- The original simulations in GeoProof, Physica and Calculo are untouched; each lesson links to its full lab.

## Screenshots

| | |
|---|---|
| ![Lessons page, desktop](img/learn-index-desktop.jpg) | ![Lessons page, phone](img/learn-index-mobile.jpg) |
| ![Pythagorean experiment, desktop](img/pythagoras-experiment-desktop.jpg) | ![Pythagorean experiment, phone, dark](img/pythagoras-experiment-mobile-dark.jpg) |
| ![Projectile experiment, desktop](img/projectile-experiment-desktop.jpg) | ![Projectile experiment, phone](img/projectile-experiment-mobile.jpg) |
| ![Riemann explore, desktop, dark](img/riemann-explore-desktop-dark.jpg) | ![Riemann explore, phone](img/riemann-explore-mobile.jpg) |
| ![Riemann explanation, desktop](img/riemann-explain-desktop.jpg) | ![Riemann mastery, phone](img/riemann-mastery-mobile.jpg) |

The full set (26 screenshots: every lesson at several stages, desktop and phone, light and dark) is in the review
package sent with this report.

## Documents

| Document | Contents |
|---|---|
| [maintenance.md](maintenance.md) | Part 1: deployments, public pages, thumbnails, canonicals, the UIL service worker |
| [framework.md](framework.md) | Architecture, the simulation adapter, safety of lesson files, progress storage |
| [../LESSON_AUTHORING_GUIDE.md](../LESSON_AUTHORING_GUIDE.md) | How to write a lesson |
| [math-specs.md](math-specs.md) | Models, formulas, assumptions and quoted facts for the three lessons |
| [verification.md](verification.md) | Independent checks, test suites, what they do and do not show |
| [accessibility.md](accessibility.md) | Results, what the pages do, known gaps |
| [benchmarks.md](benchmarks.md) | Page load, code size and simulation responsiveness on an emulated phone |

## Results

| Check | Result |
|---|---|
| Unit and content tests (`npm test`) | 112 passed, 0 failed (23 new) |
| Browser tests (`npx playwright test`, desktop, tablet, phone) | 240 passed, 0 failed, 198 skipped by design (tests that apply to one viewport only) |
| Build check and generated-file check | lessons valid; generated files up to date |
| Navigation check, secret scan, links on new pages | 0 problems, 0 secrets, 0 broken links of 591 |
| axe (WCAG 2.0–2.2 A/AA), 10 URLs × 2 themes × 2 widths | 0 violations |
| Lesson pages, phone with slow 4G and 4× slower CPU | LCP 0.68–0.71 s, CLS ≤ 0.003, TBT ≤ 3 ms |
| Slider response inside lessons, same phone profile | median 18–19 ms, worst 38 ms |
| CI on the pushed branch (GitHub Actions run 48726757574) | all three jobs passed: 112 unit and content tests, 240 browser tests (198 skipped by design), 20 tests of the proposed Firestore rules in the emulator |

## Limitations

- **No hosted preview on knovay.com.** GitHub Pages serves only `main`. The lessons can be tried in a private
  preview page made from this branch (link in the report; the progress download and header search do not work
  there), or with the repository's local staging copy (`node tools/staging/build.mjs` then
  `node tools/staging/serve.mjs`, see `docs/STAGING.md`).
- **Three lessons, three subjects.** The schema accepts only geometry, mechanics and calculus until more lessons
  exist; adding a subject is a one-line change.
- **Lessons are not in search or Explore yet.** They are reachable from /learn/, the three subject pages and the
  sitemap; registry and search integration was planned with 2B's integration work.
- **The lab pages do not link to the lessons yet**, to keep 2A inside `knovay`; adding a link from Physica's
  projectile page, GeoProof's Pythagorean page and Calculo's Riemann page is a small change in those repositories.
- **Mastery can be retried without limit.** Each attempt draws new questions and numbers, and answers are shown
  only after an attempt, but a determined learner could retry until they pass. A lesson's status shows the best
  score and the number of tries are stored.
- **Reading stages count as visited when the learner moves on.** This affects only the "x of 8 stages" display;
  "Completed" requires passing mastery.
- **Progress lives in one browser.** Clearing site data erases it; moving devices needs the download and load
  buttons. That is the trade for collecting nothing.
- **No learner has used these lessons.** Their teaching value is untested; see recommendations.
- English only. Mathematics is HTML, not MathML (see accessibility.md for what that means for screen readers).
- The projectile's best-angle readout follows the simulation's own switch; a lesson hides it by locking the switch
  off, not with the general `hide` setting (documented in the authoring guide).

## Recommendations

1. Try one lesson with a few students or a teacher before writing more; watch where they stop or guess.
2. A short screen-reader session on one lesson; spoken labels for inline formulas.
3. Add the three lessons to the registry and search, and link them from their labs (part of 2B integration).
4. Write the next lessons for the most-used simulations once privacy-respecting usage counts exist; the framework
   needs only a lesson file and, for a new simulation, one small adapter module.
5. Keep the mastery threshold at three quarters and consider a short wait or a different item set after two failed
   attempts, if retry-until-pass turns out to be common.

## Boundaries kept

Development branch only; nothing merged into `main` or deployed. Production Firestore rules unchanged; no new
database writes; no student accounts; no new data collection. No DNS or paid services. No new dependencies. The
Proposal C design is kept (existing tokens and components only). The licensing proposal branches remain local
and unpushed. Git history was not rewritten.

## Waiting on you

- Review of this package, and approval before Milestone 2B starts.
- For 2B, when you are ready: your choice of name for the Linear Algebra Lab (Matrix, Linearia, VectorLab,
  AlgebraLab, or another).
- Still open from the 2.0 release: the production Firestore rules for review, the founder questionnaire, the
  licensing review, and sending the UIL email yourself.
