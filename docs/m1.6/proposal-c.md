# Proposal C: the final design (Milestone 1.6)

Proposal A ("Lab bench") is the foundation; Proposal B contributes the five coloured product panels and the Labs
menu. Both proposals were built in Milestone 1.5 on branches that predate the Milestone 1.5 fixes, so nothing was
merged from them: the pieces were ported by hand onto the Milestone 1.6 branch, keeping every 1.5 change
(accessibility, performance, Firebase failure handling, CSP, analytics off).

Screenshots of the working pages, and side-by-side comparisons with A and B, are in the deliverables
(`screenshots/`). The page order and contents below follow the brief.

## What came from where

| Element | Source | Notes |
|---|---|---|
| Navy header, logo once, gold underline for the current section | A | single row; A's secondary "labs" row is gone (see below) |
| Labs menu (dropdown) | B | navy button, light panel with each lab's mark and a one-line description; on small screens the five labs are listed inside the open menu |
| Navy graph-paper hero, serif headline, gold primary button | A | headline and copy exactly as briefed; secondary "Browse Subjects" as an outlined button |
| Hero counts | A | generated from the registry: simulations, math games, UIL contest categories, subjects |
| Tabbed lab with instructions and a link to the full simulation | A | tabs carry each lab's mark; the instruction line above each demo is new in A; a one-time demonstration (a corner glides, rectangles refine, a ball launches) runs when each demo first scrolls into view, never under reduced motion |
| "Five labs, one platform" panels | B | counts from the registry; 2–3 representative resources each; on phones the panels stack and every link stays visible (no carousel) |
| Flagship simulations | new | eight, introductory first; previews are captured from the simulations themselves (`tools/previews/`); five link to their case study on the technology page |
| Subject tiles grouped by Mathematics, Physics, Academic competitions | A | colours per subject; counts from the registry; the planned subjects appear only as one "Coming next" line |
| Guided paths with goals and prerequisites | new | written from each path's steps (`data/curation.json` → `pathInfo`); no time estimates, because there is no data to base them on |
| Daily challenge and teacher tools | M1 | the teacher list now has seven items, all existing features |
| About Knovay | new | a short mission and two links; no count table |
| Feedback as an invitation | new | a one-line `<details>` box that opens into the full form; `/#feedback` links open it |
| Footer | M1 | navy; a "Knovay" column with About, How it's built, For teachers, Feedback, Report an issue, Privacy, Settings |

## Decisions

**No permanent secondary lab row.** A's light row under the header made the five labs visible at all times, but it
cost 52 px on every page, repeated what the homepage panels say, and pushed the hero down on phones. The Labs menu
keeps the labs one click away on every knovay.com page, the homepage panels show them in full, and the lab pages
keep their own "Knovay labs" strip. This is the choice the brief anticipated ("evaluate whether a permanent secondary
lab row is still needed").

**One navigation language across the ecosystem.** knovay.com pages use the navy header; every GeoProof, Physica
and Calculo page keeps the slim navy "Knovay labs" strip from `shared/kv-strip/`, with the same five labs in the same
order and the same logo. UIL Practice keeps its graphite contest bar with the Knovay labs menu. The two bars are not
identical: a lab page needs its own product header, and replacing 185 lab headers was out of scope for a
release-preparation milestone.

**Teacher tools that exist.** "Classroom presentation" is described as what exists: GeoProof diagrams have zoom
buttons, and Settings offers larger text on UIL Practice and Knovay's own pages. There is no full-screen presentation
mode, so none is advertised.

**Flagships that do not intimidate.** The section opens with three introductory or intermediate simulations and says
so; every card shows its level with the same three-step marker used everywhere else. "Behind the mathematics"
appears only on the five with a case study.

**Ads off in this candidate.** With `site.ads` false the homepage carries the same Content Security Policy as the
generated pages. Turning ads back on is one switch (see `docs/m1.6/advertising-comparison.md`).

## Responsive behaviour

Checked at 320, 360, 390, 430, 768, 1024, 1440 and 1920 px (`tests/e2e/home.spec.mjs` checks that no page scrolls
sideways at any of them).

- Phones: one hero demonstration at a time, switched by full-width tabs; at 320 and 360 px the two buttons stack and
  the tab icons hide. The search box and the first demonstration are on the first screen at 390 px.
- Lab panels stack into compact rows (mark, name, count, one sentence, then the example links, wrapped).
- Flagship cards become rows with the preview on the left.
- Subject tiles stay two per row.
- Guided paths show their steps as numbered stops; the step names remain available to screen readers, and the
  start link names the first one.
- The header collapses into a menu that lists every destination, the five labs and Settings included.

## Remaining weaknesses

- The phone homepage is long (about 10,700 px at 390 px). Every section the brief asks for is there, and nothing
  educational was cut to shorten it; the longest section is the eight guided paths.
- The hero search placeholder is cut off at 390 px ("Search a concept, theor…").
- Subject tiles use the existing SVG thumbnails, which are simpler than the flagship previews.
- The lab pages' strip and the knovay.com header are related but not identical (see above).
- The Labs menu opens on click, not on hover, by design (hover menus are hard to use on touch screens and with
  keyboards); some visitors may expect hover.
