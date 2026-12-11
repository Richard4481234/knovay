# UIL Practice: layout shift while loading (Milestone 1.6)

Target: cumulative layout shift (CLS) of 0.1 or lower on representative UIL pages, without changing any question,
answer, scoring rule, timed practice, team feature, sign-in or URL.

**Result: met on every UIL page measured** — at most 0.028, against up to 1.56 before (Science, desktop). See "Measurements" below.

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

| Page | Profile | CLS before (1.5) | CLS after (1.6) | LCP before ms | LCP after ms |
|---|---|---|---|---|---|
| uil-hub | desktop | 0.8702 | 0.0016 | 192 | 180 |
| uil-hub | mobile | 0.2165 | 0.0011 | 488 | 464 |
| uil-number-sense | desktop | 1.1505 | 0.0084 | 156 | 180 |
| uil-number-sense | mobile | 1.1121 | 0.0115 | 412 | 464 |
| uil-mathematics | desktop | 1.4287 | 0.0081 | 164 | 192 |
| uil-mathematics | mobile | 1.1144 | 0.0111 | 416 | 436 |
| uil-science | desktop | 1.5625 | 0.0075 | 184 | 156 |
| uil-science | mobile | 1.1291 | 0.0091 | 448 | 424 |
| uil-aplus-number-sense | desktop | 0.4924 | 0.0077 | 180 | 176 |
| uil-aplus-number-sense | mobile | 0.8866 | 0.0281 | 3188 | 448 |

All ten page/profile pairs are at or below 0.03, against a target of 0.1. LCP moved by less than 60 ms either way,
except A+ Number Sense on the phone, whose largest paint had waited for the header to grow (3.2 s → 0.45 s).

Returning-visitor cases, checked separately (`tests/e2e/uil.spec.mjs` and a scripted check): remembered grades 2–8
level 0.002 to 0.006; `#grades-2-8` 0.0001 to 0.001; Number Sense opened at `#test-guide` or `#mock` 0.008 to 0.017;
Mathematics home 0.008 to 0.011.

## Function kept intact

`tests/e2e/uil.spec.mjs` (new) checks, at three screen sizes: all 17 high-school contest cards (16 contests; Computer
Science has two) and the grades 2–8 cards, the level tabs, practising by topic (an answer is graded and counted in the totals), the guide and mock-test
views opened from their addresses, and that loading shifts the page by no more than 0.1. The existing UIL tests
(labs menu, report button, accessibility in light and dark) also pass.

## Important: the generator

UIL Practice's pages are produced by `build_web.py`, which is not in any Knovay repository (searched: all five
repositories and their full history, and the other repositories on the account). The fixes above were made directly in
the generated pages, so **regenerating the site with an unchanged `build_web.py` would undo them**. Until they are
ported into the generator, a post-generation script puts them back.

### Regenerating UIL Practice (required procedure)

1. Regenerate as usual with `build_web.py` into the `uil` checkout.
2. From the `knovay` checkout next to it (after `npm ci`, with Chrome available: `npx playwright install chrome` or
   `CHROME_PATH=/path/to/chrome`):

   ```
   node tools/uil/postgen.mjs ../uil          # puts every change back; changes nothing if they are already there
   node tools/uil/postgen.mjs ../uil --check  # must report only "ok"
   ```
3. `git diff --stat` in `uil`: only the regenerated content and the lines marked `kv-cls` (plus the footer's
   "About Knovay" link) should differ. If `build_web.py` also rewrote `knovay/*.js`, keep the repository versions of
   those files (`git checkout -- knovay/`) unless the regeneration was meant to change them: the script reports
   earlier Knovay 2.0 changes in them that it does not re-apply.
4. `npm test` and `npx playwright test tests/e2e/uil.spec.mjs` here, then commit both repositories.

What the script does, in each file it finds (each change marked `kv-cls` in the output):

| Change | Files | How it is placed |
|---|---|---|
| Contest bar is a flex row; `main` keeps a screen's height | every page with the contest bar (39) | appended to the inline `<style>` that closes the `<head>` |
| Starting view set before the first paint | contest pages (those that set `window.UIL_PAGE`; 36) | right after `<body>`; guide hashes per page as that page's router uses them (`#test-guide`; also `#shortcuts` on both Number Sense pages, `#list` on Music Memory, `#terms-2026-27` on Social Studies) |
| First-paint copy of the contest cards | `index.html` `#cards`, `#cards-ap` | the start page is opened in headless Chrome with empty storage; the markup its own `render()` draws for a new visitor is copied in, so it follows whatever the generator produces (it is refreshed when the cards change) |
| Remembered level before the first paint | `index.html` | the `kv-cls level` script, just before the offline section |
| Offline box placeholder | `index.html` | the closed `<details>` box in place of the empty section |
| "About Knovay" in the footer | `index.html` | before the Privacy link in "Part of the Knovay learning labs" |
| Flex rule before the icons go in; same-size "Loading…" box | `knovay/uil-labs.js`, `knovay/uil-offline.js` | only if missing |

It stops with "CANNOT PLACE" (and changes nothing in that spot) when a page no longer has the anchor it needs, and it
warns about a contest page that did not exist in M1.6 or whose router no longer uses a listed guide hash.

**Validation.** `tests/content/uil-postgen.test.mjs` (part of `npm test`, so it runs in every repository's CI,
including `uil`'s) fails if any change is missing; the browser half, in `tests/e2e/uil.spec.mjs`, fails if the start
page's first-paint cards differ from what the page draws.

**Tested.** On a copy of the site with all 41 files rolled back to the generator's output from before the fixes
(`916bc32^`), the script restored every change and the result was byte-for-byte identical to the committed pages;
a second run changed nothing. With a contest's problem count changed in the generated data, the check failed and the
apply refreshed the first-paint copy.

### Porting to `build_web.py` (when it is available)

Emit the same output directly, then the script finds nothing to do:

1. Append to every page's inline `<style>`:
   `nav.contests{display:flex;align-items:stretch}nav.contests .wrap{flex:1;min-width:0}main.band{min-height:calc(100vh - 44px)}`
2. On contest pages, emit right after `<body>`:
   `<script>(function(h){var g=["#test-guide"],v=g.indexOf(h)>=0?"guide":(h===""||h==="#")?"home":"";if(v)document.body.dataset.v=v})(location.hash)</script>`
   with `g` listing the same hashes as that page's `route()` guide test.
3. On the start page: write the cards into `#cards` and `#cards-ap` at build time (the same markup `render()`
   produces with no saved progress), add the level script before the offline section, and emit the offline box's
   closed `<details>` placeholder.

The exact strings are in `tools/uil/postgen.mjs`; running `node tools/uil/postgen.mjs ../uil --check` after the
port confirms the generator's output matches.
