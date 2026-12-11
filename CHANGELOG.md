# Changelog

## Knovay 2.1 — Milestone 2B: Linear Algebra Lab, first three explorers (branch `knovay-2.1/milestone-2b`, not yet deployed)

### Added
- The Linear Algebra Lab (working name) at `/linear-algebra/`, with three of its planned explorers; the lab says on
  every page that it is not complete. Review package: `docs/m2b/README.md`.
  - **Matrix transformations** (flagship): drag where î and ĵ land or type the entries; transformed grid, shapes,
    A·v, det, area factor, orientation, rank, kernel, image, inverse, one-to-one and onto; presets from identity to
    singular and nearly singular; honest drawings for singular and nearly singular matrices.
  - **Vectors, span and linear combinations**: 2D and 3D, exact weights, span, independence with the dependency,
    basis, dimension, plane equation, targets solved exactly.
  - **Gaussian elimination and RREF**: the learner does the row operations (undo, redo, explanations), with echelon
    checks, pivots, free variables, solutions, null, column and row spaces, inverses, and optional suggested or
    automatic steps.
- An exact linear algebra engine (`assets/kv/la/`): BigInt rationals, exact expressions, Gauss–Jordan with recorded
  steps, determinants, rank, inverses, spaces, systems; an approximate mode that marks every value with ≈; limits
  on input and on number size.
- A guided lesson, "Matrices as transformations of the plane" (`/learn/matrices-as-transformations/`), whose
  simulation uses the lab's engine and drawing code.
- Lab progress (explorers visited, investigations done by the learner) in the same browser-only store as lessons.
- Registry, search, Explore, the linear algebra subject page, Labs menu, footer, homepage panel, sitemap and
  structured data include the lab.
- Lesson maths can write matrices as `[[a, b], [c, d]]`, drawn as a bracketed grid with a spoken reading.
- Tests: an independent engine suite (13 tests, seeded random cases), display, content and browser tests (drawing
  versus numbers, keyboard, phones, axe); benchmarks `tools/perf/la-sims.js`, `tools/perf/la-engine-bench.mjs`,
  page and axe configurations for the lab.

### Changed
- The four guided lessons are now in the registry, so they appear in search and on Explore (the filter group
  "Guided paths" is now "Guided lessons and paths"); search weighs a lesson slightly below a simulation that
  matches equally well.
- Homepage sections rendered on demand keep placeholders close to their real heights (fixes the guided-path links
  being overlapped on phones once a 14th subject was added).
- Lesson cards on /explore/ use a text colour that passes contrast in dark mode.

## Knovay 2.1 — Milestone 2A: Interactive Learning Framework (branch `knovay-2.1/milestone-2a`, not yet deployed)

### Added
- Guided lessons at `/learn/`: a lesson framework (validated JSON lessons, static rendering, a small runtime) and
  three pilot lessons: the Pythagorean theorem (evidence versus proof), projectile motion (why 45°, and when not),
  and Riemann sums (four methods, error rates, the integral as a limit). Review package: `docs/m2a/README.md`.
- Stages: introduction, prediction, exploration, experiment, observation, explanation, practice, mastery.
  Experiment tasks complete only after the learner changes something; a lesson is completed only by passing its
  mastery check.
- Lesson simulations (right triangle, projectile, Riemann sums) built on tested models in
  `assets/kv/learn/models.js`; the original lab simulations are unchanged and linked from each lesson.
- Progress kept only in the browser: resume, bookmarks, measurements, attempts, mastery, download and load
  (merge or replace), erase, and recovery from damaged data. Nothing is sent to Firebase.
- "Guided lessons" on the geometry, mechanics and calculus subject pages; lessons in the sitemap with
  `LearningResource` structured data.
- Tests: framework, models (independent methods, seeded random cases), lesson content, browser walk-throughs,
  keyboard, reduced motion, axe on desktop and phone, CSP, staging. Lesson benchmarks
  (`tools/perf/learn-sims.js`, `tools/perf/learn-axe.js`).
- `docs/LESSON_AUTHORING_GUIDE.md` rewritten for the framework; `docs/m2a/` with the architecture, mathematical
  specifications, verification, accessibility, benchmarks and the post-release maintenance check.

### Changed
- `tools/build.mjs` validates lessons and writes the lesson pages; `pageShell()` accepts module scripts (only the
  lesson pages use them, so other generated pages are byte-for-byte unchanged).
- CI also runs on pushes to `knovay-2.1/**` development branches.

## Knovay 2.0 — Milestone 1 (branch `knovay-2.0/milestone-1`, not yet deployed)

### Added
- Content registry (`data/registry.json`) of all 247 resources across the five labs, extracted from the labs' own hubs and merged with an editorial layer (`data/curation.json`); validated on every build.
- Global search: suggestions as you type on the homepage, a search palette on every page (header button, `/`, Ctrl/⌘ K), and a full Explore page with subject, lab, kind and level filters, highlighted matches, related searches, recent searches kept in the browser, and a plain "planned, not available yet" notice for topics like eigenvectors.
- Subject pages for 13 subjects and a Subjects index; two planned subjects shown as planned.
- New homepage: "Don't just learn it. Experience it."; a live figure with three working labs (triangle angle sum, Riemann sums with exact error, ideal projectile) that state their models; subject index; featured simulations; GeoProof guided paths; today's challenge; tools for teachers; a catalogue table with generated counts.
- Design system (`assets/kv/kv.css`): tokens, light and dark themes, components, reduced-motion support; self-hosted Source Sans 3 and Source Serif 4.
- Theme button in the header that shares the `kv_look` cookie with /settings/.
- "Search all labs" in the navigation of every GeoProof, Physica and Calculo page, and in the UIL Practice and Math Games lab switchers.
- Structured data, generated sitemap, test suite (unit, math, content, browser workflows, accessibility, visual), documentation and the Milestone 0 audit.

### Changed
- The Firebase SDK is loaded only when someone sends feedback or a report (previously on every homepage view).
- The knovay.com top strip now matches the strip on the lab pages.
- The footer "Report an issue" is a real button; the report dialog keeps and returns keyboard focus.
- Homepage counts come from the registry (the old UIL figure of "18,940 questions from 317 past tests" and "eleven contests" was out of date).

### Fixed
- The labs strip's home link had no accessible name on phones (all 185 strip pages).
- Dark-mode search highlights lacked contrast.

### Kept
- Every existing URL, the `#labs` and `#feedback` anchors, the feedback survey, the report widget, the AdSense slot, /settings/, /games/, /privacy.html.

## Final release preparation (same branch, after the release authorization)

- Phones: the hero search says "Search a concept…" at 560 px and narrower; at 360 px and narrower the hero is
  tightened so the live demonstration starts on the first screen (320×568: from y=606 to y=476). Wider layouts unchanged.
- The owner's email address is no longer written in public client code (inbox, settings, GeoProof responses page):
  the owner is recognised by a hash of the sign-in email; the Firestore rules still decide access.
- Privacy policy: removed the cdnjs row (three.js has been self-hosted since 1.5); says where the Firebase code loads from.
- GeoProof, Physica and Calculo hub footers link "About Knovay" and "How it's built"; UIL Practice's footer links
  "About Knovay".
- UIL Practice: `tools/uil/postgen.mjs` re-applies Knovay's changes to the generated pages after a regeneration
  (`build_web.py` is not in any repository); `npm test` fails if they are missing. Procedure: `docs/m1.6/uil-cls.md`.
- Advertising remains reversible: `docs/m1.6/restore-ads-privacy.patch` restores the privacy page's ad text on top of
  the later correction (tested by `npm test`).
- **Fixed before release:** GitHub Pages (Jekyll) would not have published `assets/kv/thumbs/*/_mark.svg`, the
  fallback thumbnails of 43 resources on the homepage, Explore and subject pages. Renamed to `mark.svg`;
  `tests/content/publish.test.mjs` now fails on any file Pages would leave out, and staging leaves them out too.
- Search fields hide the browser's clear button while empty, so the 320 px placeholder is no longer cut off.
- GeoProof, Physica and Calculo describe how they are made accurately: AI-assisted programming, with mathematical
  validation and automated testing of selected simulations (replacing "hand-built", "checked by a human" and
  GeoProof's unsupported fuzz-testing and "provably equal" claims).
- Staging on a phone: `tools/staging/build.mjs --lan <IP>` and `serve.mjs --bind 0.0.0.0` (docs/STAGING.md).
- Rules tests for cross-team access, members reading each other, and an unverified account claiming the owner's email.

## Milestone 1.6 — final design and release preparation (branch `knovay-2.0/milestone-1.6`)

- **Design (Proposal C):** one compact navy header on every knovay.com page with a Labs menu and About; homepage
  with the navy graph-paper hero ("Don't just learn it. Experience it."), Explore Simulations / Browse Subjects,
  generated counts and the tabbed lab with instructions; five coloured lab panels; eight flagship simulations with
  previews captured from the simulations; subject tiles grouped by Mathematics, Physics and Academic competitions,
  with planned subjects as one "Coming next" line; guided paths with goals and prerequisites; teacher tools that
  exist today; About Knovay; feedback as an invitation that opens into the form. The count table is gone; `#labs`
  now marks the lab panels.
- **New pages:** `/about/` (no personal details; `noindex` until approved) and `/about/technology/` with five case
  studies whose check tables come from the verification script's latest run.
- **UIL Practice:** layout shift while loading from up to 1.15 to about 0.01 (contest bar, starting view, start-page
  cards, offline box); new end-to-end tests. Generated files patched; the generator must be updated.
- **Mathematics:** black-hole page separates exact readouts from the schematic picture and fixes "~3 km across";
  double pendulum, orbital, ε–δ and Taylor pages qualify claims about accuracy; verification script 19 → 21 checks.
- **Advertising:** ad-free candidate in separate commits; `site.ads` switch; homepage CSP when ads are off.
- **Firebase:** owner checklist and client inventory; client-compatibility rules tests; the proposed counter rule
  fixed (it would have stopped four labs' counters). Nothing deployed.
- **Accessibility:** Settings and Inbox brand links, footer touch targets, Explore filters on phones.

## Milestone 1.5 — release readiness (branch `knovay-2.0/milestone-1.5`)

- Accessibility across all five sites: 416 controls named with units, GeoProof diagrams keyboard-described, text
  contrast to AA in light and dark; automated serious/critical findings on 252 pages: 1,767 → 0 (light),
  1,221 → 0 (dark). Manual checks still to do.
- Feedback reliability (validation, offline, timeouts, no duplicates, staging test data); Physica works without
  Firebase; proposed Firestore rules with emulator tests (not deployed).
- Shared navigation from one source with drift checks; CI in all five repositories; staging copy; CSP on
  generated pages; three.js self-hosted; secret scan; privacy-first analytics layer (off).
- Performance: no font preloading (homepage mobile LCP 852 → 636 ms); Math Games CLS 0.23 → 0.
- Correctness: ε–δ largest δ fix; orbital softening warning; 19 numerical checks of five flagship simulations.
- Metadata: written level criteria, 13 levels revised, "contest categories".
- Docs: Firebase, staging, shared navigation, CI, metadata, analytics, advertising, security, performance,
  deployment checklist and rollback, accessibility report, flagship write-ups, Milestone 1.5 report.
