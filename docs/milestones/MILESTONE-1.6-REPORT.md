# Knovay 2.0 — Milestone 1.6 report: final design, portfolio presentation, release preparation

Nothing was merged into `main`, deployed, or changed in DNS, Firestore rules or AdSense. No personal information was
published. The release candidate is the branch `knovay-2.0/milestone-1.6` in all five repositories, pushed, with draft
pull requests; it is waiting for your explicit approval.

## Decisions needed from you

1. **Approve (or not) merging and deploying Knovay 2.0** (`docs/DEPLOYMENT.md` has the checklist, order and rollback).
2. **Advertising:** the candidate is ad-free, in one separate commit per repository (knovay `e5fd12d`, geoproof
   `2437fdc`, physica `9f3d27e`, calculo `6579c20`). To keep ads, revert those before merging and set `site.ads`
   (`docs/m1.6/advertising-comparison.md`). The deciding number is your AdSense revenue.
3. **About page wording:** the public candidate names no one and is `noindex`. Review the private attribution draft
   and preview, confirm or correct each row, and tell me the wording to publish (`docs/m1.6/about-and-attribution.md`).
4. **Firebase:** send the console information in `docs/m1.6/firebase-owner-checklist.md` (privately), so the
   production rules can be compared and a merged candidate tested. Production rules stay unchanged meanwhile.
5. **UIL generator:** port the layout fix into `build_web.py` before the site is next regenerated (`docs/m1.6/uil-cls.md`).

## What was done

| # | Brief section | Result | Details |
|---|---|---|---|
| 1–3 | Proposal C homepage and navigation | Built and tested at 8 widths; A's foundation, B's panels and Labs menu; no secondary lab row | `docs/m1.6/proposal-c.md` |
| 4 | About page | `/about/` public version without personal details (`noindex`); private named preview and attribution draft | `about-and-attribution.md`; deliverables `about-private/` |
| 5 | Technical showcase | `/about/technology/`: five case studies with screenshots, MathML equations, method, checks (inserted from the latest verification run), limits; Derived vs Measured labelled; tests tie the text to the code | `content/technology.html`, `tests/content/technology.test.mjs` |
| 6 | Private portfolio | two-page overview, technical portfolio, screenshots, architecture diagram, verification summary, timeline, 90-second storyboard; contribution and impact sections marked for your input | deliverables `portfolio/` only |
| 7 | UIL layout shift | at most 0.028 on every UIL page measured (from up to 1.56); functions intact; generator note | `docs/m1.6/uil-cls.md` |
| 8 | Black hole and flagships | exact vs schematic labelled; three inaccuracies fixed; four other flagships' claims qualified; 2 new checks | `docs/m1.6/math-clarifications.md` |
| 9 | Ads | ad-free candidate, comparison, restore instructions; privacy page without the loader | `docs/m1.6/advertising-comparison.md` |
| 10 | Firebase | owner checklist, full client inventory, 12 client-compatibility tests (CI emulator: 17/17); the 1.5 proposal's counter rule would have stopped four labs' counters, now fixed | `docs/m1.6/firebase-owner-checklist.md` |
| 11 | Accessibility | axe: 0 serious/critical on 252 lab pages + 21 knovay.com pages, light and dark; scripted keyboard, reduced-motion, 200% zoom, structure and touch checks; checklist for a person | `docs/m1.6/accessibility.md` |
| 12 | Foundations kept | registry, search, shared nav (185 pages), subject pages, sitemaps, math checks, a11y fixes, CI, staging, Firebase failure handling, self-hosted three.js, analytics off; every canonical URL and old anchor kept | tests in `tests/content`, `tests/e2e` |
| 13 | Screenshots | 58 working-page screenshots plus A/B/C comparisons (first screen and full page, desktop and phone) | deliverables `screenshots/` |
| 14 | Testing | unit 84/84; browser 213 passed, 0 failed, 168 skipped (all reviewed: screen-size choices); verification 21/21; rules 17/17 | `docs/m1.6/test-results.md` |
| 14 | Performance | same method as 1.5, both versions re-measured together; homepage within 4 ms (desktop) and 52 ms (phone) of 1.5 | `docs/m1.6/benchmarks.md` |
| 15 | Repositories | 1.6 branches pushed; 1.5 branches, design branches and rollback branches preserved; deployments rechecked: every repository's recent Pages deployments are from `main` only, at the production commits, none from the 1.6 pushes; `CNAME` files unchanged (the Pages settings page itself is not reachable from this environment: please confirm Settings → Pages shows "Deploy from a branch: main / (root)", the custom domain and "Enforce HTTPS"); rollback updated to the merge strategy | `docs/DEPLOYMENT.md` |
| 16 | Deliverables | `knovay-m1.6-deliverables.zip` | index below |
| 17 | Milestone 2 | proposal: learning framework + Linear Algebra lab | `docs/m1.6/m2-proposal.md` |

## Branch heads (release candidate)

| Repository | `knovay-2.0/milestone-1.6` | Commits since 1.5 | Production `main` (unchanged) |
|---|---|---|---|
| knovay | see the pull request (last docs commit) | 14 | `a6bbffd` |
| geoproof | `2437fdc` | 1 (ad-free hub) | `a6ba574` |
| physica | `9f3d27e` | 2 (clarifications, ad-free hub) | `696d338` |
| calculo | `411359f` | 3 (clarifications, ε–δ message, ad-free hub) | `50a7f4c` |
| uil | `916bc32` | 1 (layout-shift fix) | `b656fe0` |

## Problems found along the way

- The Milestone 1.5 Firestore proposal was incompatible with four labs' visit counters (never deployed; fixed).
- The Explore page overflowed on phones since Milestone 1 (filter chips; fixed).
- Settings and Inbox had a link whose accessible name did not match its text (fixed).
- The ε–δ success message and three black-hole statements overstated accuracy (fixed).

## Known limitations

`docs/m1.6/known-limitations.md`. The main ones: production Firebase rules unseen; AdSense's real cost unmeasured;
no screen-reader testing by a person; the UIL fix lives in generated files; the phone homepage is long.

## Deliverables (ZIP)

| # | Item | Path in ZIP |
|---|---|---|
| 1 | Source and diffs | `diffs/` (patch per repository, 1.5 → 1.6 and main → 1.6 stat) |
| 2 | Branches | `branches.md` |
| 3 | Proposal C | `docs/m1.6/proposal-c.md` |
| 4 | Screenshots | `screenshots/` |
| 5 | About draft | `about-private/` (private) and `docs/m1.6/about-and-attribution.md` |
| 6 | Technical showcase | `showcase/technology.pdf` and the page source |
| 7 | Private portfolio | `portfolio/` (private) |
| 8 | UIL CLS report | `docs/m1.6/uil-cls.md` |
| 9 | Math clarification report | `docs/m1.6/math-clarifications.md` |
| 10 | Ad comparison | `docs/m1.6/advertising-comparison.md` |
| 11 | Firebase owner checklist | `docs/m1.6/firebase-owner-checklist.md` |
| 12 | Accessibility report | `docs/m1.6/accessibility.md`, `results/a11y-*` |
| 13 | Test results | `docs/m1.6/test-results.md`, `results/playwright-m16.json` |
| 14 | Benchmarks | `docs/m1.6/benchmarks.md`, `results/bench-*` |
| 15 | Documentation | `docs/` (all project docs as of 1.6), `CHANGELOG.md` |
| 16 | Known limitations | `docs/m1.6/known-limitations.md` |
| 17 | Release checklist | `release-checklist.md` (from `docs/DEPLOYMENT.md`) |
| 18 | Rollback | `rollback.md` (from `docs/DEPLOYMENT.md`) |
| 19 | Milestone 2 proposal | `docs/m1.6/m2-proposal.md` |
