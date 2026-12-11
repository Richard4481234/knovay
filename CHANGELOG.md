# Changelog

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
