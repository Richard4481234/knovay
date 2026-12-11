# Test results (Milestone 1.6)

Full regression on the final Proposal C design, with all five repositories on `knovay-2.0/milestone-1.6`. The
design-proposal branches' own tests were not relied on.

## Summary

| Suite | Command | Result |
|---|---|---|
| Registry validation | `npm run check` | 247 items, 240 counted, 0 errors, 0 warnings |
| Generated files up to date | `npm run verify` | up to date |
| Unit and content tests | `npm test` | **84 passed**, 0 failed (75 in 1.5; new: Proposal C structure, ads switch in both settings, About privacy, technology page vs simulation code) |
| Browser tests (Playwright, desktop / tablet / phone) | `npx playwright test` | **213 passed, 0 failed, 168 skipped**; 127 distinct tests, every one of which ran on at least one screen size |
| Shared navigation | `npm run nav:check` | 185 lab pages and 5 lab switchers, 0 problems |
| Secret scan | `node knovay/tools/scan-secrets.mjs knovay geoproof physica calculo uil` | 706 files, 0 possible secrets |
| Mathematical verification | `node tools/flagship/verify.mjs` | **21 passed**, 0 failed (19 in 1.5; new: black-hole readouts) |
| Firestore rules (emulator, CI only) | CI job "Proposed Firestore rules" | **17 passed**, 0 skipped (5 in 1.5; new: 12 client-compatibility tests) |
| Accessibility sweep (axe-core, light and dark) | `harness-detail.js axe` | 252 lab pages + 21 knovay.com pages: 0 serious or critical after fixes (`accessibility.md`) |
| CI | GitHub Actions, all five repositories | green on the first 1.6 push; final status in the report |

## What the browser tests cover

Simulations (controls, keyboard operation, units, Firebase failure, 3-D pages), search (suggestions, typos, planned
topics, keyboard), registry-driven counts, mathematics on the homepage demos, cross-domain navigation (strip, labs
switchers, "Search all labs"), responsive layouts (no sideways scrolling at 8 widths on 6 pages), accessibility
(axe on the platform pages at three sizes and both themes, sampled lab pages, focus visibility), theme switching,
Math Games, UIL Practice (new: cards, levels, answering and scoring, guide and mock views, layout shift ≤ 0.1),
feedback and issue reports against a Firestore mock (success, duplicates, invalid input, refusal, offline, slow
network, staging), staging isolation, the Content Security Policy, analytics off, the new header and Labs menu,
the hero, lab panels, flagship cards and "Behind the mathematics" links, and the feedback invitation.

## The 168 skipped cases, reviewed

Every skip is a deliberate screen-size choice: the test runs on one or two of the three sizes and is skipped on the
others, with the reason in the code. No test is skipped everywhere, and none is skipped because it fails.

| Skipped instances | File | Reason |
|---|---|---|
| 48 | labs.spec.mjs | the lab-page accessibility matrix runs on desktop (lab pages also get the full axe sweep) |
| 32 | staging.spec.mjs | host and request behaviour does not depend on the viewport |
| 24 | a11y.spec.mjs | full page matrix on desktop; the homepage on every size |
| 20 | feedback.spec.mjs | form logic does not depend on the viewport; runs on desktop |
| 12 | csp.spec.mjs | policy behaviour does not depend on the viewport |
| 8 | labs.spec.mjs | control semantics checked on desktop |
| 4 | analytics.spec.mjs | does not depend on the viewport |
| 4 | a11y.spec.mjs | hidden tab panels and header tabbing checked on desktop |
| 4 | home.spec.mjs | Labs dropdown exists only on desktop; on small screens the labs are in the open menu |
| 2 | home.spec.mjs | the eight widths are set inside the test, so one project is enough |
| 2 | home.spec.mjs | touch-target sizes checked at phone size |
| 1 | home.spec.mjs | the menu button exists only on tablet and phone sizes |
| 2 | feedback.spec.mjs | SDK loading does not depend on the viewport |
| 2 | labs.spec.mjs | Firebase resilience does not depend on the viewport |
| 2 | site.spec.mjs | the `/` keyboard shortcut is a desktop feature |
| 1 | site.spec.mjs | the menu button only shows on small screens |

Nine skips without a stated reason (new home-spec tests and two older a11y-spec tests) were given reasons during this
review.

## Failures found and fixed during the regression (five iterations at most per package; none needed more than two)

| Iteration | Failure | Fix |
|---|---|---|
| 1 | 22 failures: homepage tests looked for the old subject list, count table and featured cards; visual baselines showed the old design; the focus test reached the hero search box | tests rewritten for the new sections; baselines regenerated after reviewing the screenshots; the focus test accepts the search box's focus ring (shown on its container) |
| 2 | Explore page 474 px wide on 320–430 px screens | filter chips wrap (a real bug from Milestone 1, found by the new width test) |
| — | (precaution) lazily laid-out homepage sections could make anchor jumps land in the wrong place | sections are laid out in full when the address targets one of them; a scripted check confirmed `/#paths`, `/#teachers` and `/#feedback` land at the header offset on phone and desktop |

## Not covered by automated tests

Screen-reader output, real touch devices, production Firebase rules, production AdSense, and the UIL generator
(`known-limitations.md`).
