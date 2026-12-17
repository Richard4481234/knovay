# Public beta release checklist: Knovay 2.1 with Linearia (brief §19)

**The release candidate is prepared and must not be merged or deployed until you approve it explicitly.**
Updated for the release review; the release report with exact commits, CI runs, deployment and rollback steps is
`docs/release-2.1/README.md`, which replaces §5 below.
It contains everything since Knovay 2.0: the 2A learning framework, and Linearia from 2B, 2C and 2D, on the knovay
branch `knovay-2.1/milestone-2d`, plus the navigation branches in the four lab repositories
(`integration-plan.md`).

Legend: **Done** = checked on the release candidate, with where the evidence is. **Owner** = needs your decision or
action. **At release** = can only be done during or after the release itself.

## 1. Content and labelling

| # | Item | Status | Evidence or action |
|---|---|---|---|
| 1.1 | Linearia is labelled as a public beta, a developing interactive learning laboratory | Done | "Public beta" badge on the hub; every explorer page says "Linearia is in public beta: a developing interactive learning laboratory, not a complete course"; the homepage panel and the subject page say public beta |
| 1.2 | No claim of curriculum completeness | Done | the hub's "What Linearia does not cover" section; the pathway is described as a sequence, not a course; content test `the lab says plainly that it is not complete` |
| 1.3 | No claim of educational outcomes, no invented users, testimonials or statistics | Done | text reviewed; the usability protocol is marked "not run"; `docs/m2d/README.md` §5 |
| 1.4 | Exactness claims are true | Done | reviewed in `numerics.md` §1 and again in the release review (exactness, rank, SVD, orthogonality, projection, least-squares uniqueness, minimum norm, conditioning, low-rank optimality, reconstruction; `CHANGELOG.md`) |
| 1.5 | Name "Linearia" cleared for public use | **Owner** | official trademark registers not yet searched; checklist in `docs/release-2.1/trademark-checklist.md`; the descriptive name "Knovay Linear Algebra Lab" is prepared and tested (`tools/rename-lab.mjs`), URLs unchanged |

## 2. Site integration (knovay.com)

| # | Item | Status | Evidence or action |
|---|---|---|---|
| 2.1 | Global search finds every explorer and activity | Done | registry: 13 explorers and 12 activities (`npm run release:check` §5); search unit tests; browser test of the Explore page |
| 2.2 | Resource registry valid | Done | `npm run check`: 272 items, 0 warnings |
| 2.3 | Subject page | Done | `/subjects/linear-algebra/` available, intro updated (it used to say orthogonality and the SVD were "still to come") |
| 2.4 | Homepage panels | Done | Linearia panel with 13 explorers and examples |
| 2.5 | Navigation: Labs menu, footer, strip, switchers | Done (prepared) | same six labs in the same order in all of them (`release:check` §6; `nav:check` 0 problems); strip Option B on phones (`integration-plan.md` §4) |
| 2.6 | Sitemap | Done | 47 URLs; every production URL kept; every page listed (`release:check` §2) |
| 2.7 | Canonical URLs | Done | 47 of 47 pages name themselves (`release:check` §3) |
| 2.8 | Existing deep links | Done | all 22 production pages exist at the same paths (`release:check` §1); 2B and 2C explorer links with `#matrix=` fragments still open (browser tests) |
| 2.9 | Local progress compatibility | Done | storage keys only added (`kv-learn`), none renamed or removed (`release:check` §7); the progress format (`kv-learn`, version 1) has only gained an optional `labs` field since 2A (in 2B, room for 20 explorers; 13 exist), and 2C and 2D did not change it; unreadable stored data is set aside, not lost (browser test); progress is never sent to any server |
| 2.10 | No new outside hosts | Done | pages load nothing from other hosts (`release:check` §4); CSP unchanged (`script-src 'self'`); the image worker is same-origin |

## 3. Quality

| # | Item | Status | Evidence or action |
|---|---|---|---|
| 3.1 | Mathematical correctness | Done (automated) | cross-checks: 2C 1800 cases; 2D 3312 cases, 26 965 checks (16 675 exact, 10 290 floating point), 0 failures, 361 skips with reasons; 12 planted errors caught; run in CI (`verification.md`); unit and browser tests |
| 3.2 | Human review of the mathematics | **Owner** | not done; recommended before or soon after the beta opens (a teacher or mathematician reading the explanations and trying the presets) |
| 3.3 | Accessibility | Done (automated) | axe 0 violations in 44 runs; SVG label contrast at least 4.77 : 1; keyboard walk (`accessibility.md`) |
| 3.4 | Screen-reader session | **Owner** | checklist in `accessibility.md` §5; not done |
| 3.5 | Performance | Done | every new page within the "good" thresholds on the slow-phone profile (`benchmarks.md`) |
| 3.6 | All test suites pass on the final commit, and CI is green | Done | `README.md` §3 |
| 3.7 | Usability sessions with students | **Owner** | protocol ready (`usability-testing-protocol.md`); not run; not required for a beta |
| 3.8 | Personal mathematical review | **Owner** | worksheet prepared (14 examples, all 13 explorers); not done |
| 3.9 | Human testing on real devices | **Owner** | `docs/release-2.1/beta-testing-checklist.md` (15 items, prioritized); not done |
| 3.10 | Picture safety | Done (automated) | size, format, damaged-file, repeated-file, rapid-switching, cancellation, no-worker and failing-worker cases tested in the browser; nothing leaves the device |

## 4. Production compatibility

| # | Item | Status | Evidence or action |
|---|---|---|---|
| 4.1 | Static GitHub Pages site; no build step on the server | Done | generated files are committed (`npm run verify`: up to date) |
| 4.2 | Firestore rules unchanged; no new database reads or writes; no new data collected | Done | `firebase/` is identical to production; Linearia and the activities store progress only in the browser. This does **not** verify production data security: the production Firestore rules review is still outstanding and tracked separately |
| 4.3 | Analytics and advertising unchanged | Done | `kv-analytics.js` and `ads.txt` are identical to production; Linearia pages load the same analytics script as every other knovay.com page and add no events of their own; they carry no ad slots |
| 4.4 | No DNS, licensing or attribution change | Done | none in this branch |
| 4.5 | Secrets | Done | secret scan: 0 findings in knovay and the four labs |
| 4.6 | Rollback ready | Done | `rollback.md`; Git bundles of the 2C head and of all five 2D branches with the `knovay-2.0` tag kept outside the repository |

## 5. Release steps (only after your approval)

1. Confirm CI is green on the final knovay commit and on the four lab branches.
2. Open a pull request `knovay-2.1/milestone-2d` → `main` in knovay; review; merge (a merge commit, so it can be
   reverted as one).
3. Wait for GitHub Pages to publish; open `https://knovay.com/linear-algebra/`, one explorer, one activity, the subject
   page and Explore. Check the Labs menu.
4. Merge the four lab branches (`integration-plan.md` §3); open one page of each and check the strip and the switcher.
5. Submit the updated sitemap in the search consoles you use (optional).
6. Watch for script errors and feedback for a few days; `rollback.md` if anything is wrong.

## 6. Still open from earlier milestones (not part of this release)

The production Firestore rules review, the founder questionnaire, the licensing review, and the UIL email (drafted,
to be sent by you).
