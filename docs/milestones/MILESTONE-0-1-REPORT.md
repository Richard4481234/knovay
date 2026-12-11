# Knovay 2.0 — Milestones 0 and 1: report and approval request

Status: **complete on branches, not merged, not deployed.** Nothing has been pushed to GitHub or published. Approval is needed before anything goes live.

## 1. Source code

Branch `knovay-2.0/milestone-1` in each of the five repositories (local; delivered as patches and git bundles in the ZIP). Base commits = rollback points (see `docs/audit/AUDIT-M0.md` §1).

| Repo | Files changed | Nature |
|---|---|---|
| knovay | homepage rewritten; new `explore/`, `subjects/` (14 pages), `assets/kv/` (CSS, 6 scripts, 3 fonts, 209 thumbnails), `data/`, `tools/`, `tests/`, `docs/`; one line in `games/lab/games-labs.js`; `sitemap.xml` regenerated | new platform foundation |
| geoproof | 82 pages, one line each | strip: "Search all labs" + named home link |
| physica | 77 pages, one line each | same |
| calculo | 26 pages, one line each | same |
| uil | 1 file, 1 line | "Search all labs" in the Labs switcher |

No simulation, game, quiz, contest, question or explanation was changed or removed.

## 2. What was implemented

**Milestone 0 — audit** (`docs/audit/AUDIT-M0.md`, `inventory.csv`, `other-pages.csv`, `baseline/`): architecture, full inventory of 247 resources, duplicated/outdated/inconsistent items, accessibility, performance (lab + one live sample), SEO, analytics, security, testing, risks, plan. Rollback tags and bundles made first.

**Milestone 1 — platform foundation**

| Feature | Status |
|---|---|
| Content registry (247 items) extracted from the labs, editorial layer, validation | Implemented |
| Design system: tokens, light/dark, components, reduced motion, self-hosted fonts | Implemented (used by knovay.com; labs adopt it in M2) |
| New homepage: hero with three working labs, search, subjects, featured, guided paths, daily challenge, teachers, catalogue with generated counts, feedback | Implemented |
| Global search: inline suggestions, palette on every new page (`/`, Ctrl/⌘ K), Explore page with filters, highlights, related searches, recent searches, typo/synonym/abbreviation handling, planned-topic notices | Implemented |
| Subject pages (13) + Subjects index; planned subjects shown as planned | Implemented |
| Unified navigation: identical labs strip on knovay.com, "Search all labs" in all five labs | Implemented |
| SEO: titles, descriptions, canonical, OG, JSON-LD (Organization, WebSite + SearchAction, BreadcrumbList, CollectionPage/ItemList), sitemap | Implemented |
| Performance: Firebase deferred to first send; fonts self-hosted; lazy thumbnails; search index on demand | Implemented |
| Accessibility: new pages pass axe AA (light and dark); strip home link named on 185 lab pages | Implemented |
| Difficulty levels on simulations | **Editorial draft** — please review `data/curation.json` |
| Courses, lessons, dashboard, accounts, AI, new subjects | **Not started** (later milestones); nothing on the site implies they exist |

Screenshots (`docs/milestones/img/`):

- `home-desktop-first-screens.jpg` — before / after, desktop
- `home-mobile-first-screens.jpg` — before / after, phone
- `product-strip.jpg` — the labs strip before / after on a Physica page
- `home-dark-desktop.jpg`, `explore-search-desktop.jpg`, `subject-geometry-desktop.jpg`, `subjects-mobile.jpg`

The "before" screenshots were rendered without Google Fonts (blocked in the test environment), so their type is a system fallback.

## 3. Automated test results (final run, 10 Dec 2026)

| Suite | Passed | Failed | Skipped |
|---|---|---|---|
| Unit, math, registry, product-nav, content (`npm test`) | 52 | 0 | 0 |
| Browser workflows, 3 sizes (`site.spec`) | 66 | 0 | 3 |
| Accessibility, axe WCAG 2.2 AA (`a11y.spec`) | 20 | 0 | 28 |
| Visual regression, 3 sizes (`visual.spec`) | 15 | 0 | 0 |
| **Total** | **153** | **0** | **31** |

All skips are by design (full accessibility matrix on desktop only; keyboard shortcut on touch devices; phone menu on desktop) and print their reason. No test was removed or weakened to pass. Tests that found real problems during the work: a demo function whose trapezoid error was identically zero, search ranking for "projectile trajectory", dark-mode highlight contrast, and an unnamed link on phones in the shared strip.

## 4. Mathematical verification

`docs/MATHEMATICAL_VALIDATION.md`. In short: triangle angle sum to 1e-9 on 10,000 random triangles and exact 180° display; Riemann sums checked against hand values, Simpson's identity (exact for cubics), and 1/n and 1/n² convergence; projectile closed forms, angle symmetry, maximum at 45°, landing point and energy conservation. Every hero model states its assumptions on the page.

## 5. Performance (lab; full method and caveats in `docs/PERFORMANCE.md`)

| Homepage | Before | After |
|---|---|---|
| LCP desktop / throttled phone | 104 / 308 ms* | 232 / 856 ms |
| CLS | 0.30 on a real load | 0 in the lab (needs field confirmation) |
| Interaction latency (drag) | 4 / 16 ms | 5 / 13 ms |
| Firebase SDK per visit | ≈134 KB gz (538 KB JS) | 0 until someone sends feedback |
| First-party transfer | 18 KB* | 98–105 KB incl. 54 KB fonts |

\*The before lab figure excludes Google Fonts and Firebase, which the lab blocked. All new pages are within the 2.5 s / 200 ms / 0.1 targets in the lab. There is no field data on Knovay to compare against.

## 6. Quality gates (§32)

| Gate | Result |
|---|---|
| Existing core functionality operational | Yes — tests open /games/, /games/#/daily, /settings/, /privacy.html, a simulation from a card; lab pages changed by one link only |
| No educational content removed | Yes |
| Existing URLs work | Yes — no URL moved; `#labs`, `#feedback` kept |
| Mathematical calculations accurate | Yes, for everything added (§4) |
| Works on desktop and mobile | Yes — 3 sizes in tests; real-device check still to do (manual list in `TESTING.md`) |
| Tests pass or failures documented | 153 passed, 0 failed |
| No serious accessibility or security regressions | None found; accessibility improved on the strip |
| Performance measured against baseline | Yes (§5) |
| Documentation complete | Yes — 15 documents listed in README |
| Decisions documented | `ARCHITECTURE.md` |

Review-repair iterations used: 5 of 5 (thumbnail loading and section layout; card headings, table and related searches; demo function and ranking; dark-mode contrast; strip link name). No important issue remains open from those passes.

## 7. Known limitations and open issues

1. **Firestore not tested end to end.** The feedback and report forms use the same collections and fields, now loading Firebase on first send; the test environment cannot reach Firebase. Check on staging that a survey and a report arrive.
2. **Levels are a draft.** Introductory/Intermediate/Advanced were assigned during the audit; no lab recorded them.
3. **No real-device or screen-reader pass yet** (manual checklist in `TESTING.md`).
4. **Live site not reachable from the build environment**; lab numbers come from local copies of the same files, plus one live sample.
5. Lab pages still have the audit's accessibility failures (416 unlabeled controls, contrast) — out of Milestone 1 scope, first on the proposed list.
6. Math Games remains a single 822 KB page with hash routes (SEO and phone speed).
7. Firestore rules, AdSense and DNS settings were not available to review.
8. The homepage now shows "Knovay" in both the labs strip and the header, the price of using the same strip everywhere.

## 8. Documentation

README, CHANGELOG, and in `docs/`: ARCHITECTURE, DESIGN_SYSTEM, CONTENT_REGISTRY, SIMULATION_DEVELOPMENT_GUIDE, LESSON_AUTHORING_GUIDE (status: not started), MATHEMATICAL_VALIDATION, TEACHER_RESOURCES, TESTING, PERFORMANCE, SEO, SECURITY, DEPLOYMENT, ROADMAP, the audit and this report.

## 9. Deployment and rollback

`docs/DEPLOYMENT.md`: stage first, merge knovay before the labs, resubmit the sitemap; roll back by reverting the merge commit, resetting to `pre-knovay-2.0`, or restoring from the delivered bundles. No new infrastructure or cost.

## 10. Recommendations for what comes next

1. Fix the lab accessibility failures (labels, contrast) and add SRI to three.js — small, high value.
2. Add privacy-respecting event analytics (simulation opened, first interaction, search performed, no-result searches) so Milestone 2's pilot lessons can be chosen from real use and measured.
3. Load the shared strip from one file instead of 185 copies.
4. Then Milestone 2: the simulation-page standard and 5–10 pilot lessons.

## Approval requested

- Push the five `knovay-2.0/milestone-1` branches to GitHub (no deploy; GitHub Pages builds only `main`).
- Set up a staging site and run the manual checks.
- Merge to production after staging, knovay first.
- Confirm or edit the draft difficulty levels.
