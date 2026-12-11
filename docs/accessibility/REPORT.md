# Accessibility report — Milestone 1.5

**Scope:** every page Knovay lists — 5 hubs plus every registry URL: 252 pages (knovay.com homepage, 80 GeoProof,
69 Physica, 25 Calculo, 38 Math Games views, 39 UIL Practice) — in **light and dark** themes, desktop 1440×900.
**Tool:** axe-core 4.x, WCAG 2.0/2.1/2.2 A and AA rules, counting *nodes* with serious or critical impact.
**This is not a claim of WCAG 2.2 AA conformance.** Automated tools test a subset of the success criteria; the
manual checks in MANUAL-CHECKS.md have not been performed yet.

## Before and after

Both runs use identical conditions, including a local copy of the Firebase SDK so that scripts which depend on it
run as in production (see "How it was measured").

| Theme | Before (Milestone 1 code) | After (Milestone 1.5) |
|---|---|---|
| Light: pages with serious/critical findings | 176 of 252 | 0 of 252 |
| Light: critical / serious nodes | 406 / 1,361 (1,767) | 0 / 0 (0) |
| Dark: pages with findings | 179 of 252 | 0 of 252 |
| Dark: critical / serious nodes | 406 / 815 (1,221) | 0 / 0 (0) |

Before, by rule (light): color-contrast 871, label 404, label-content-name-mismatch 333, link-in-text-block 83,
aria-hidden-focus 73, select-name 1, aria-required-children 1, svg-img-alt 1.

After: **no serious or critical violations on any of the 252 pages in either theme** (and no moderate or minor
ones). Per-site tables: `axe-after-light.txt`, `axe-after-dark.txt` in the deliverables. The final sweep ran on the
Milestone 1.5 code; GeoProof's dark theme was re-swept after the last two GeoProof fixes (status badges, two grey
labels), which the first pass of the final sweep had found (10 nodes on 5 pages).

axe also reports "incomplete" items that need a human to decide (for example text over gradients or images); those
are not counted above and are part of the manual review.

## What was fixed

| Issue (WCAG) | Where | Fix |
|---|---|---|
| Unlabelled sliders and number inputs (1.3.1, 4.1.2) — 404 critical | Physica 68 pages, Calculo 23 | `tools/a11y/label-controls.py` reads each control's visible label and unit and adds `aria-label` ("Initial velocity, meters per second") and `data-unit`; sliders then announce "25 meters per second" (`aria-valuetext`). Units are spoken words (Schwarzschild radii, times the circular-orbit speed, millinewtons per meter…). Math unchanged. |
| Focusable handles inside `aria-hidden` SVGs (4.1.2) — 73 | GeoProof | diagrams are labelled groups with keyboard instructions; handles were already keyboard-movable |
| Text contrast (1.4.3) — 871 light | GeoProof (303 text colours), Physica light theme, Calculo | `tools/a11y/text-contrast.py` darkens only CSS `color` (never fills or strokes): greys to #66666c, semantic colours to darker shades of the same hue; Physica's light theme darkens any mid-tone text colour (same hue) to ≥4.5:1 on every light surface |
| Contrast in dark mode (1.4.3) | GeoProof readouts, legends, badges, 3-D fallback, Archimedes page, Math Games tiles, Calculo Step button | dark-theme rules map each light-theme shade back to a readable shade of the same hue; badges with their own light background keep dark text |
| Visible label not in accessible name (2.5.3) — 333 | lab switch buttons (all labs), theme button, Calculo prev/next and brand link, Physica copy/account, Hanoi | names now contain the visible words |
| Links distinguished only by colour (1.4.1) — 83 | GeoProof footer, lab hub footers, paths page | underlined |
| Grid with button children (1.3.1) | Minesweeper | labelled group; each cell says "Row r, column c: …" |
| SVG image without name (1.1.1) | Eyeball | `aria-label` and `<title>` per round |
| Select without name | Physica photoelectric | labelled by the label tool |

Also: Physica's light theme, Labs menu and slider announcements no longer depend on Firebase loading.

## How it was measured

`work/tools/harness-detail.js axe` with the page list in `axe-all-after.json`; pages served by a local HTTPS server
impersonating the five hosts; ads blocked; Firebase SDK served from local copies of the exact versions; dark theme via
the shared `kv_look=dark` cookie (the labs follow the cookie, not only `prefers-color-scheme`).

An earlier "before" sweep at the start of Milestone 1.5 reported 1,106 nodes (light only). It blocked Firebase, which
prevented Physica's app script from running at all (no light theme), so it under-counted Physica's contrast problems.
The figures above replace it.

## Regression protection

- `tests/e2e/a11y.spec.mjs`: platform pages, light and dark (homepage at three sizes).
- `tests/e2e/labs.spec.mjs`: 12 lab pages in light and dark (serious/critical must be zero), slider units,
  keyboard drag, Firebase-blocked Physica.
- `tests/content/labs.test.mjs`: every slider and number input on all 185 lab pages has a name; units are words.

## Remaining work (not automatically detectable, or larger changes)

- Manual screen-reader, keyboard and real-device checks (MANUAL-CHECKS.md).
- Live regions so that readouts are announced after a drag (GeoProof, Physica, Calculo).
- Text alternatives for the state of canvas simulations beyond the existing readouts.
- Math notation: readouts use Unicode (θ, ², √); verify with screen readers; consider MathML for formulas.
- Touch target size (2.5.8) is not checked by these axe rules; check on phones.
