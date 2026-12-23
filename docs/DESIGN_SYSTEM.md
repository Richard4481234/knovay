# Knovay design system

## Atlas

Atlas brings the planet artwork, illustrated subject markers and a persistent study workspace to the main Knovay site. The original component tokens still support the lab pages. Use Source Sans 3 for the platform headings and the existing serif for mathematics. Keep illustrations outside interactive plotting areas and provide a text label for every subject. On desktop the sidebar occupies its own column from 1100 CSS pixels up. On smaller screens the menu moves to the top. Embedded experiments, presentations and printouts need the available width.

- `assets/kv/atlas.css` styles the shared shell and student pages. `assets/kv/atlas/` holds local WebP artwork and the navigation icon sheet. Settings uses the same font and artwork with its own immediate preference preview.
- `tools/atlas.mjs` builds the homepage subjects and experiment links from the registry. Edit the source styles in `assets/kv/atlas-home.css` and run `node tools/build.mjs` to refresh the inline styles, generated pages and asset versions.
- `assets/kv/atlas-home.js` creates the surface mesh when requested. Home can offer to resume a lab. Study resolves the most recent local record and gives an explicit shared link priority. Notes remain in the original browser storage.
- `assets/kv/atlas-pair.js` draws the two ideal projectile launches on shared axes from the two embedded Physica reports. A solid line identifies A and a dashed line identifies B. The table gives the corresponding measurements. Editing a control reloads only that side using the existing launch format.
- Run `node tools/build.mjs --verify` and `npx playwright test tests/e2e/atlas.spec.mjs tests/e2e/study.spec.mjs` with the product checkouts alongside this one. Check both themes and verify page screenshots after intentional design changes.

## Original lab components (v1)

Source: `assets/kv/kv.css`. Every value below is a CSS custom property, so products can adopt the tokens without the components.

### Original direction

Knovay is a lab, so the page should look like a working surface: **graph paper and a figure**. The one bold element on the homepage is a live, captioned figure ("Figure 1") on engineering-grid paper; everything else is quiet. Headings are set in a book serif, the way mathematics is typeset; variables in formulas are serif italic. Structure carries information: numbered markers appear only on guided paths (real sequences), level chips show one, two or three filled bars, and product colour identifies which lab a resource lives in.

Avoid: gradients as decoration, glows, oversized cards with one radius everywhere, all-caps eyebrow labels, decorative entrance animations.

## Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| `--kv-navy` | #12305A | — | brand, primary buttons |
| `--kv-gold` | #F2B632 | same | focus ring, drag handles, accent |
| `--kv-paper` / `-2` / `-3` | #FFFFFF / #F4F6F9 / #EAEEF4 | #0E1624 / #131E30 / #1A273C | backgrounds |
| `--kv-ink`, `--kv-text`, `-2`, `-3` | #0E1B2E, #1C2633, #485466, #5F6B7D | #F1F5FB, #E3E9F2, #B6C2D2, #98A6B9 | headings, body, secondary, tertiary |
| `--kv-line`, `--kv-line-strong` | #D8DEE7, #B4BFCD | #2A3850, #3E4F6B | borders |
| `--kv-grid`, `--kv-grid-major` | #E3E9F2, #CBD6E5 | #18243A, #22314B | graph paper |
| `--kv-link` | #1F5FAE | #8DB8F2 | links |

Product (subject) accents, each with a darker `-ink` variant that passes 4.5:1 on white and a `-tint` for figure backgrounds: GeoProof `#1F6FB2`, Physica `#6C46D6`, Calculo `#0E8A67`, Math Games `#A63D3D`, UIL `#8A6500`. Set `data-product="geoproof"` (etc.) on any element to get `--tint` and `--pcolor`.

Figures (thumbnails, the homepage lab) stay on light paper in dark mode, as the existing labs do, so their colours read correctly.

## Type

- **Source Sans 3** (variable, self-hosted, 22 KB): UI and body. Body 17 px / 1.6.
- **Source Serif 4** semibold (17 KB) for h1/h2, and italic (16 KB) for variables in formulas (`.kv-math var`).
- Scale: 13, 15, 17, 21, 24, 28–36 (section titles), 40–60 (hero). Tabular figures for any live number (`.kv-num`, `.kv-math`).
- Metric-matched fallback faces keep layout still while fonts load (the old homepage shifted 0.30 CLS on font swap).

## Space, shape, motion

- Spacing on a 4 px base: `--kv-s1`…`--kv-s9` = 4, 8, 12, 16, 24, 32, 48, 64, 96.
- Radii by hierarchy: controls 4 px, panels/cards 8 px, chips fully rounded. One elevation (`--kv-shadow-pop`) for things that float: menus, dialogs, the search popup.
- Motion only answers an action (opening, launching). 120/200 ms. `prefers-reduced-motion` turns transitions off and makes the projectile jump to its landing point.

## Components

| Component | Class | Notes |
|---|---|---|
| Labs strip | `.kv-strip` | identical markup to the strip on every lab page; current lab gets `aria-current` |
| Header | `.kv-header`, `.kv-nav`, `.kv-tools` | sticky; menu collapses under 900 px |
| Buttons | `.kv-btn--primary`, `--accent`, `--quiet`; `.kv-iconbtn` | 48 px min height (40 px icon buttons) |
| Form controls | `.kv-input`, `.kv-select`, `.kv-range`, `.kv-field` | labels always visible |
| Search field | `.kv-search`, `.kv-search-box` + `.kv-popup` / `.kv-results` | ARIA combobox |
| Search palette | `dialog.kv-palette` | opened by the header button, `/` or Ctrl/⌘ K |
| Chips | `.kv-chip`, `.kv-level[data-level]`, `.kv-toggle` (filter radio) | level chip shows 1–3 bars, not colour alone |
| Resource card | `.kv-card` | figure + title + description + lab, subject, level; becomes a compact row under 640 px |
| Subject index | `.kv-subjects`, `.kv-subject` | count from the registry; planned subjects hatched and unlinked |
| Guided path | `.kv-paths`, `.kv-route` | numbered stops (it is a sequence) |
| Figure | `.kv-figure`, `.kv-figure-tabs`, `.kv-stage`, `.kv-readout`, `.kv-model`, `.kv-figcaption` | the homepage lab; `.kv-model` states the model and its assumptions |
| Table | `.kv-table` | numbers right-aligned, tabular |
| Breadcrumbs | `.kv-crumbs` | |
| Notices | `.kv-notice` (+ `--planned`, `--error`), `.kv-loading` | empty, planned, error and loading states |
| Footer | `.kv-footer` | |
| Feedback form | `.kv-rate`, `.kv-form-msg`, `.kv-thanks` | |

## Accessibility rules built in

Visible 3 px gold focus ring on everything focusable; skip link; text contrast ≥ 4.5:1 in both themes (checked by axe in tests); level and product never shown by colour alone; every control labelled; dialogs trap and return focus; drag handles also move with arrow keys.

## Using it in a lab

Link `https://knovay.com/assets/kv/kv.css` and use the tokens (`var(--kv-navy)`, `var(--kv-sans)` …) — the components are opt-in by class name and do not restyle bare elements beyond `body`, headings and links. Adopting it in the labs is Milestone 2 work (simulation page standard).
