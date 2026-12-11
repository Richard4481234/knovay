# UIL Practice: layout shift while loading (Milestone 1.6)

Target: cumulative layout shift (CLS) of 0.1 or lower on representative UIL pages, without changing any question,
answer, scoring rule, timed practice, team feature, sign-in or URL.

**Result: met on every UIL page measured** — see "Measurements" below. Before: up to 1.151 (Number Sense, desktop).

## Causes found

Measured with Chrome's layout-shift entries and their source elements (`m15/tools/diag.js`), plus a frame-by-frame
trace of the page's top-level boxes.

1. **The contest bar grew, then shrank (all 39 pages).** `nav.contests` becomes a flex row only when
   `uil-sync.js` (a module script, so it runs late) injects its style. Earlier, `uil-labs.js` had already inserted the
   search and settings icons; without flex they stacked under the contest links, so the bar grew from 44 to 80 px,
   pushing the whole page down, and shrank back when the flex rule arrived. Together: about 1.1 on desktop.
2. **The header grew when the question bank arrived (36 contest pages).** The page's header shows its description
   and score table only on the "home" view, but `<body data-v>` is set only after `bank.json` (up to 360 KB) has
   loaded and the router has run. Until then the compact header showed, and it grew by about 200 px at that moment:
   0.20 to 0.33 on a throttled phone, 0.11 to 0.15 on desktop.
3. **The start page drew its cards after the first paint.** The contest cards are drawn by an inline script that
   follows a parser-blocking script (`uil-plan.js`); Chrome sometimes painted the page before that script ran, with an
   empty grid, so the "Practice offline" box and the notes below jumped down when the cards appeared (0.18 on
   desktop, intermittently). The offline box also changed height as it went from empty to "Loading…" to its final form.

Fonts, images and Firebase start-up were checked and were not significant causes (each under 0.01).

## Fixes

| Cause | Fix | Where |
|---|---|---|
| 1 | The contest bar is a flex row from the first paint: one CSS rule in each page's inline style, and the same rule injected by `uil-labs.js` before it adds the icons | 39 generated pages; `knovay/uil-labs.js` |
| 1 | `main` keeps at least a screen's height while the bank loads, so the footer cannot ride up and down | 39 generated pages |
| 2 | A two-line inline script right after `<body>` sets the starting view from the address using the same rule as the page's router: no hash → "home", `#test-guide` (and `#shortcuts` where it exists) → "guide"; any other hash is left to the router as before | 36 contest pages |
| 3 | The start page carries a first-paint copy of the contest cards exactly as the script draws them for a new visitor; the script then redraws them with the visitor's own progress | `index.html` |
| 3 | A tiny inline script shows the remembered level (high school or grades 2–8) before the first paint | `index.html` |
| 3 | The offline box has a fixed placeholder, identical to its "loading" and final closed states | `index.html`; `knovay/uil-offline.js` |

Rejected alternatives: moving `uil-plan.js` into the `<head>` (reliable, but it delayed the first paint on a phone by
about 130 ms); preloading it (unreliable: one of two runs still shifted 0.18).

## Measurements

Same benchmark as Milestone 1.5 (`m15/tools/bench.js`): desktop 1440×900, and a phone at 412×915 with 4× CPU slowdown
and a 1.6 Mbps / 150 ms network; cold loads, three runs, median. "Before" is the final Milestone 1.5 code re-measured
now under identical conditions.

MEASUREMENTS_TABLE

Returning-visitor cases, checked separately (`tests/e2e/uil.spec.mjs` and a scripted check): remembered grades 2–8
level 0.002 to 0.006; `#grades-2-8` 0.0001 to 0.001; Number Sense opened at `#test-guide` or `#mock` 0.008 to 0.017;
Mathematics home 0.008 to 0.011.

## Function kept intact

`tests/e2e/uil.spec.mjs` (new) checks, at three screen sizes: all 17 high-school contest cards and the grades 2–8
cards, the level tabs, practising by topic (an answer is graded and counted in the totals), the guide and mock-test
views opened from their addresses, and that loading shifts the page by no more than 0.1. The existing UIL tests
(labs menu, report button, accessibility in light and dark) also pass.

## Important: the generator

UIL Practice's pages are produced by `build_web.py`, which is not in the repository. These fixes were made directly
in the generated pages, so **regenerating the site would undo them**. Before the next regeneration, port them to the
generator:

1. Append to every page's inline `<style>`:
   `nav.contests{display:flex;align-items:stretch}nav.contests .wrap{flex:1;min-width:0}main.band{min-height:calc(100vh - 44px)}`
2. On contest pages, emit right after `<body>`:
   `<script>(function(h){var g=["#test-guide"],v=g.indexOf(h)>=0?"guide":(h===""||h==="#")?"home":"";if(v)document.body.dataset.v=v})(location.hash)</script>`
   with `g` listing the same hashes as that page's `route()` guide test.
3. On the start page: write the cards into `#cards` and `#cards-ap` at build time (the same markup `render()`
   produces with no saved progress), add the level script before the offline section, and emit the offline box's
   closed `<details>` placeholder.

Each change is marked `kv-cls` in the generated files.
