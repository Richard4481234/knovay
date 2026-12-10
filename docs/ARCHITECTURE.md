# Architecture

## Shape of the platform

```
knovay.com            this repo: home, /explore/, /subjects/, /games/, /settings/, /privacy.html, data/registry.json, assets/kv/*
geoproof.knovay.com   repo geoproof   77 explorers, quiz, guided paths
physica.knovay.com    repo physica    67 experiments in six fields
calculo.knovay.com    repo calculo    23 labs, quiz
uil.knovay.com        repo uil        36 UIL contests, search, coach view
```

All five are static GitHub Pages sites. There is no server of our own; Firebase (sign-in, sync, feedback) and AdSense are the only services.

## What Milestone 1 added, and why this way

**A content registry generated from the labs, not typed by hand.** `tools/extract.mjs` opens each lab's hub in headless Chrome exactly as published and reads its cards (title, blurb, section, search words, illustration), then reads each page's own title, description and canonical URL. `tools/build.mjs` merges that with `data/curation.json` (subjects, levels, featured picks, synonyms) into `data/registry.json`.
*Why:* the audit found counts and descriptions drifting between pages. Extracting from the hubs keeps one source of truth per lab (the hub the author already maintains) while giving the platform a single index. No lab repository had to change to be registered.

**Generated regions inside a hand-written homepage.** `index.html` is ordinary HTML; only the parts between `<!--kv:name-->` and `<!--/kv:name-->` (header, footer, counts, subject index, featured cards, paths, catalogue table, script tags) are rewritten by the build.
*Why:* keeps the page editable without a template engine, and keeps every number on the page derived from the registry. A test fails if a stale count appears outside a generated region.

**Static pages for subjects and Explore.** Every subject page and the Explore page are rendered to plain HTML with all resources listed, then enhanced by script.
*Why:* search engines and no-JS visitors get real content and links; the site still needs no server.

**Client-side search.** `assets/kv/kv-search.js` indexes the registry in the browser (≈29 KB gzipped, fetched only when someone starts to search). It handles synonyms, abbreviations, plurals, typos, prefixes, filters and planned topics. 200 searches over the full registry take well under a second in tests.
*Why:* at 247 resources a search server would add cost and a failure point for no gain. Revisit above roughly 5,000 resources or if full-text search inside question banks is wanted.

**One stylesheet and a few small scripts.** `assets/kv/kv.css` (design tokens and components), `kv-ui.js` (header, theme, search palette, combobox), `kv-feedback.js` (report and survey, Firebase loaded only on send), `hero-lab.js` + `kv-math.js` (homepage figure), `explore.js`.
*Why:* the existing labs are framework-free; adding a framework for the home site would be the only build step in the ecosystem. Total first-party JavaScript on the homepage is about 20 KB gzipped.

**Unified navigation without a migration.** The "Knovay labs" strip already existed on GeoProof, Physica and Calculo pages; knovay.com now uses the identical strip, and `tools/patch-product-nav.mjs` adds "Search all labs" to it (185 pages) and to the UIL and Math Games switchers. The script is idempotent and changes nothing else.
*Why:* the brief asks not to migrate to a monorepo for appearance. A later step can load the strip from one shared file (see ROADMAP).

## Data flow

```
lab hubs (published HTML) ──extract──▶ data/extracted.json ─┐
data/curation.json (editorial) ─────────────────────────────┴─build─▶ data/registry.json
                                                                       ├─▶ index.html regions, /explore/, /subjects/*, sitemap.xml
                                                                       └─▶ fetched by the browser for search
```

## Cross-site conventions kept

- `kv_look` cookie on `.knovay.com` for theme and zoom (the new theme button writes the same cookie as /settings/).
- `knovay-bridge.html` in each lab for settings export/erase (unchanged).
- Feedback and survey documents in Firestore `geoproof-a2db0` with the same fields.
- All existing URLs, anchors (`#labs`, `#feedback`) and sitemaps.

## Files

```
index.html                     homepage (hand-written + generated regions)
explore/, subjects/            generated pages
data/extracted.json            facts read from the labs (generated)
data/curation.json             editorial layer (hand-edited)
data/registry.json             the registry (generated; read by the site)
assets/kv/                     design system, scripts, fonts, thumbnails
tools/                         extract, build, product-nav patch
tests/                         unit, content, e2e, accessibility, visual
docs/                          this documentation, audit, milestone reports
_config.yml                    keeps tools/tests/docs off the public site
```
