# Milestone 0 — Audit of the existing Knovay platform

Audit date: 9–10 December 2026. Everything below was inspected in the source, measured in a browser, or is marked as a limitation. Nothing was changed before the rollback point in §1 was taken.

## 1. Scope, sources and rollback point

| Site | Repository | Commit audited (= rollback point) |
|---|---|---|
| knovay.com (home, Math Games, settings, inbox, privacy) | `Richard4481234/knovay` | `a6bbffd05d516c14578fea17433bab1ee5e383f0` |
| geoproof.knovay.com | `Richard4481234/geoproof` | `a6ba574db0a13db58e12168950a0b09a5679af86` |
| physica.knovay.com | `Richard4481234/physica` | `696d3388e615e5c0ab13b94b9819a3525cd66f10` |
| calculo.knovay.com | `Richard4481234/calculo` | `50a7f4cc7d66f205f6f2c1d11226d0c5e716df1e` |
| uil.knovay.com | `Richard4481234/uil` | `b656fe02f6dc770f74e4ea45856c4fb14443c8f1` |

Each repository was tagged `pre-knovay-2.0` locally and saved as a git bundle (see `DEPLOYMENT.md` for restoring). Older repositories on the same account (`physics-simulator`, `Mini-Game-Compilation`, `in-range`, `school-lost-and-found`) are not served by any Knovay domain and were not audited.

**Limitations of this audit**

- The live sites could not be reached from the build environment (network allow-list). The repositories were served locally under their real URLs for all lab measurements, which is equivalent for first-party code because GitHub Pages serves these files as they are. One live page load of knovay.com was measured in the owner's desktop-app browser (§6).
- Firestore security rules, the Firebase console, AdSense settings and DNS/GitHub Pages settings are not in any repository and were not inspected. Statements about data security therefore stop at what the client code does.
- No analytics history exists to report (see §8), so there is no usage baseline.

## 2. Architecture and technology

- **Hosting:** five static sites on GitHub Pages with custom domains (`CNAME` files); branch deploys, no CI, no build step. knovay.com is processed by Jekyll (no `.nojekyll`); GeoProof disables Jekyll.
- **Code:** hand-written HTML, CSS and JavaScript, one self-contained file per simulation (canvas/SVG). No framework, bundler or package manager. three.js r128 from cdnjs on four GeoProof 3-D pages.
- **Shared services:** Firebase (project `geoproof-a2db0` for sign-in, UIL progress sync, feedback, survey and visitor counters; project `physica-69f62` for Physica's visitor counter). Google AdSense on knovay.com, Math Games and the GeoProof, Physica and Calculo hubs. Google Fonts (Source Sans 3) on most pages.
- **Cross-site plumbing:** a `kv_look` cookie on `.knovay.com` carries theme and zoom to every site; each lab has a hidden `knovay-bridge.html` that answers `postMessage` requests from knovay.com/settings only (origin-checked) so the settings page can show, export and erase each lab's local data.
- **Accounts:** optional sign-in (13+) for GeoProof, Calculo and UIL high-school practice; UIL coach teams; grades 2–8 pages have no accounts. Everything else needs no account.

## 3. Content inventory

The full inventory is in `inventory.csv` (247 resources: title, product, subject, topic, URL, educational objective as written on the lab's own hub, page metadata status, word count, unlabeled inputs, status, source file) and `other-pages.csv` (26 supporting pages: hubs, field pages, sign-in, bridges, redirect, 404, privacy, settings, inbox).

| Lab | Resources | How counted |
|---|---|---|
| GeoProof | 77 geometry explorers (+ quiz, 8 guided paths) | `*-Visual.html` pages, excluding one redirect |
| Physica | 67 experiments in 6 fields (+ 1 heat-transfer overview) | cards on the hub = experiment pages |
| Calculo | 23 calculus labs (+ quiz) | cards on the hub |
| Math Games | 37 games (+ daily challenge) | games registered by the app at runtime |
| UIL Practice | 36 contests: 16 high school, 20 UIL A+ (grades 2–8) (+ search, coach view) | `offline.json` manifest |

All 240 counted resources are implemented and published; none are placeholders. Difficulty and grade level are **not recorded anywhere** in the existing sites, except GeoProof's "Beginner" tag on one guided path; the levels shown in Milestone 1 are an editorial first pass (see `CONTENT_REGISTRY.md`).

## 4. Duplicate, broken, outdated or inconsistent

| Finding | Where | Severity |
|---|---|---|
| Homepage claimed UIL Practice has "18,940 questions from 317 past tests" for "eleven" contests; UIL now covers 16 high-school contests plus 20 A+ contests | knovay.com home, meta description | Outdated (fixed in M1: counts now generated) |
| Physica README says 64 simulators and 4 fluids experiments; there are 67 and 7 | physica/README.md | Outdated |
| Hard-coded counts repeated in several places (hub heroes, meta descriptions, OG images, homepage cards) | all sites | Inconsistent by design; drifts |
| The "Knovay labs" strip (HTML + CSS) is copied into 185 pages; the lab switcher exists in five diverging versions (`site-chrome.js` 50 KB, `physica-app.js`, `calculo-switcher.js`, `uil-labs.js`, `games-labs.js`); the report widget and theme head script are copied into every page | all sites | Duplication |
| Physica experiments use a dark glass UI with a different heading face; GeoProof and Calculo use the light hub style | Physica | Inconsistent look |
| Footer "Report an issue" link was `href="#"` driven by script | knovay.com | Minor (fixed in M1) |
| `LawOfSines-Visual.html` is a meta-refresh redirect with no description | GeoProof | OK (GitHub Pages cannot send 301s) |
| Math Games is one 822 KB page; games live at `#/id` hash routes with no static text and no `<h1>` until script runs | knovay.com/games | SEO gap |
| Only GeoProof has per-page social images; Physica and Calculo pages share their hub image | Physica, Calculo | Sharing gap |
| No broken internal links were found in static HTML across all five sites (only the `#` placeholders noted above) | all sites | — |

## 5. Accessibility (WCAG 2.2 AA, automated + static scan)

axe-core on representative pages (serious/critical only; full output in `baseline/axe.json`):

| Page | Violations |
|---|---|
| knovay.com home | label-content-name-mismatch ×1 |
| GeoProof hub | color-contrast ×1, label-content-name-mismatch ×1, link-in-text-block ×1 |
| Physica hub | link-in-text-block ×1 |
| Calculo hub | label-content-name-mismatch ×1, link-in-text-block ×1 |
| UIL hub, Math Games | none |
| GeoProof Pythagorean explorer | aria-hidden-focus ×1, color-contrast ×3, label-content-name-mismatch ×1, link-in-text-block ×1 |
| Physica projectile | **label (critical) ×6**, color-contrast ×5 |
| Calculo Riemann sums | **label (critical) ×3**, label-content-name-mismatch ×2 |

Static scan of every page: **366 form controls without an accessible label on 68 Physica pages and 50 on 23 Calculo pages** (sliders and their paired number boxes). The shared strip's home link has no accessible name on phones (its text is hidden below 700 px) on all 185 strip pages. Reduced-motion preferences are respected on knovay.com; not checked page by page in the labs.

## 6. Performance baseline

Lab method: Chrome 158 headless, pages served locally with gzip under their real URLs, third parties blocked; median of 3 cold loads; "mobile" = 390×844, 4× CPU slowdown, 1.6 Mbps / 150 ms. Raw data: `baseline/perf.json`.

| Page | LCP desktop | LCP mobile | CLS | First-party transfer |
|---|---|---|---|---|
| knovay.com | 104 ms | 308 ms | 0 | 18 KB |
| GeoProof hub | 124 ms | 316 ms | 0 | 48 KB |
| Physica hub | 120 ms | 312 ms | 0 | 76 KB |
| Calculo hub | 108 ms | 324 ms | 0 | 43 KB |
| UIL hub | 128 ms | 308 ms | 0.20 (desktop) | 72 KB |
| Math Games | 152 ms | 1,520 ms | 0.23 (desktop) | 268 KB |

These lab numbers **exclude** third parties. One real load of knovay.com in the owner's browser (Windows, 1024×768, 9 Dec 2026; `baseline/live-sample-2026-12-09.json`) showed:

- 268 KB transferred in 15 requests, of which about **248 KB was advertising** (AdSense, ad-quality and DoubleClick); the ad slot was unfilled.
- **CLS 0.30** ("poor" is > 0.25) from a single shift at about 0.75 s that moved the header and nav — consistent with the Google Fonts swap of Source Sans 3 at a width where the menu wraps.
- The homepage also imports the Firebase SDK on every visit only to power the feedback form: `firebase-app.js` + `firebase-firestore.js` 10.12.2 are 538 KB of JavaScript (≈134 KB gzipped), measured from the published package.

Frame rate (rAF cadence, headless, `baseline/fps.json`) was a steady 60 fps on the three sample simulations; headless Chrome on a server is not a student laptop, so this is a smoke test, not evidence of real-device smoothness. Real-device measurement remains open.

## 7. SEO

- Titles, meta descriptions and canonical URLs exist on almost every page (`page-metadata-baseline.csv`); one duplicate title (the redirect page). JSON-LD only on the homepage (Organization).
- knovay.com's sitemap listed 3 URLs; the labs have their own sitemaps (GeoProof 81, Physica 76, Calculo 25, UIL 38 URLs).
- Explanatory text exists on simulation pages (median visible words: Physica 465, GeoProof 328, Calculo 103 — Calculo pages are thin). Math Games has no crawlable text (see §4).
- Nothing organised content by subject across labs; a student searching "electric field" or "Riemann sum" had no Knovay page that gathered the relevant labs.

## 8. Analytics and progress

- No third-party analytics. Visitor counters per lab are kept in Firestore (`stats/site.*`), counting each browser once via a local guard; Calculo's hub sums three counters.
- Progress: favourites, quiz statistics, notes and visited markers in each lab's `localStorage`; UIL high-school progress optionally synced to Firebase for signed-in users. Export/erase of local data via knovay.com/settings.
- No event-level data (opens, interactions, searches) exists, so no engagement baseline can be reported.

## 9. Security and privacy

- No `eval` or `new Function` anywhere. `innerHTML` is used heavily (≈1,700 assignments across sites, 1,108 in UIL), mostly with static templates; UIL renders question text this way — worth a focused review before any user-generated content is added.
- No Content-Security-Policy on any page (GitHub Pages cannot send headers; a `<meta>` CSP is possible but must allow AdSense, Firebase and fonts).
- three.js is loaded from cdnjs **without Subresource Integrity** on four GeoProof pages.
- Firebase web API keys appear in client code; these are public project identifiers by design, and security depends entirely on Firestore rules, which were not available to audit.
- The bridge pages check `event.origin` before answering; good.
- Privacy: AdSense and Google Fonts send visitors' IP addresses to Google on every page view; accounts are restricted to 13+; grades 2–8 pages are account-free.

## 10. Testing

There were no automated tests, no CI and no linting in any repository.

## 11. Architectural risks

1. **Copy-paste sharing** across five repositories (strip, switcher, theme script, report widget, Firebase config) means every cross-site change is a 185-file edit; drift has already happened.
2. **Counts typed by hand** in many places go stale (§4).
3. **No tests** for simulations whose selling point is mathematical correctness.
4. **Advertising dominates page weight** and is the only significant third-party cost.
5. **Single 822 KB Math Games page** is slow on phones (1.5 s LCP in the lab) and invisible to search.

## 12. Prioritised plan (as executed in Milestone 1, then proposed)

Milestone 1 (done on branches, awaiting approval): content registry with validation; generated counts; shared design system; new homepage; global search; subject pages; Explore page; unified "Search all labs" entry in every lab's navigation; SEO foundations (sitemap, structured data); self-hosted fonts and deferred Firebase; accessibility fixes on new pages and the shared strip; test suite.

Next, in order: label the 416 unlabeled lab controls (mechanical, high value); add SRI to three.js; static titles/text for Math Games routes; per-page social images for Physica and Calculo; then Milestone 2's simulation-page standard and lesson framework.
