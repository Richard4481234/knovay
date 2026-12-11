# Performance

Targets (for real users): LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1.

## Milestone 1.5: comparable benchmarks

The Milestone 1 report compared versions under conditions that were not identical (third parties were blocked,
which hid the original homepage's Google Fonts and Firebase downloads). Milestone 1.5 repeats every measurement
for three versions under exactly the same conditions:

- **Versions:** *Original* (the `main` branches before Knovay 2.0), *Milestone 1* (`knovay-2.0/milestone-1`),
  *Milestone 1.5* (`knovay-2.0/milestone-1.5` at knovay `1bdad3a`, geoproof `b661d6b`, physica `f03acca`,
  calculo `0c752b0`, uil `1ebb8c1`).
- **Browser:** the same Chrome build for all, headless, same flags; HTTPS server with gzip impersonating the five
  hosts (`tools/perf/serve.py` + third-party stand-ins).
- **Profiles:** desktop 1440×900, no throttling; mobile 412×915 at 2.625× DPR, **4× CPU slowdown, 1.6 Mbps down /
  750 kbps up / 150 ms RTT** applied by Chrome DevTools Protocol to every request, third parties included.
- **Cache:** cold: a new browser context for every load. **Runs:** 3 per page and profile, median.
- **Third parties:** Google Fonts and the Firebase SDK are served by the same local server from real files (fonts
  from @fontsource with the same families and weights; the exact Firebase SDK builds 10.12.2 and 12.15.0 from npm),
  so they cost bytes and bandwidth as in production. **AdSense and any analytics are blocked for every version**
  (they cannot be reproduced offline); see ADVERTISING.md.
- **Metrics:** LCP, CLS, total blocking time (TBT), main-thread JavaScript execution (CDP `ScriptDuration`, under the
  same throttling), first- and third-party transfer, request counts, JS heap after load, lab interaction latency
  (pointer input → next painted frame on a representative control), and simulation frame rate (desktop, 3 s).
- **Field data (INP, real LCP):** none exists. Knovay has no real-user monitoring; Search Console's Core Web Vitals
  report needs enough traffic. Nothing here is field data.

Harness: `tools/bench.js`, `tools/serve3p.py`, `tools/diag.js` in the Milestone 1.5 deliverables (`perf/`).

### Mobile (4× CPU, Slow 4G) — median of 3 cold loads

| Page | LCP ms (orig / M1 / M1.5) | CLS | TBT ms | JS exec ms | 1st-party KB | 3rd-party KB | Requests 1p+3p |
|---|---|---|---|---|---|---|---|
| home | 528 / 852 / **636** | 0.002 / 0.000 / 0.007 | 0 / 0 / 0 | 108 / 60 / 62 | 18 / 99 / 101 | 194 / 0 / 0 | 1+7 / 17+0 / 17+0 |
| explore | — / 912 / **716** | — / 0 / 0 | — / 48 / 122 | — / 33 / 36 | — / 118 / 124 | — / 0 / 0 | — / 20+0 / 22+0 |
| subject: geometry | — / 820 / **624** | — / 0 / 0 | — / 0 / 0 | — / 20 / 27 | — / 79 / 84 | — / 0 / 0 | — / 20+0 / 21+0 |
| Math Games | 1476 / 1520 / 1496 | 0.065 / 0.065 / **0.000** | 0 / 0 / 0 | 87 / 102 / 101 | 235 / 235 / 236 | 165* / 165* / 165* | 3+3 / 3+3 / 3+3 |
| GeoProof hub | 572 / 576 / 552 | 0.066 / 0.067 / 0.067 | 19 / 20 / 0 | 105 / 116 / 116 | 48 / 48 / 50 | 234 / 234 / 234 | 5+9 / 5+9 / 5+9 |
| GeoProof Law of Cosines | 472 / 452 / 512 | 0 / 0 / 0 | 32 / 24 / 0 | 135 / 112 / 118 | 31 / 31 / 32 | 203 / 203 / 203 | 6+6 / 6+6 / 6+6 |
| Physica hub | 512 / 540 / 552 | 0.102 / 0.102 / 0.102 | 2 / 31 / 0 | 77 / 89 / **49** | 76 / 76 / 78 | 303 / 303 / 303 | 2+9 / 2+9 / 2+9 |
| Physica Projectile | 608 / 512 / 608 | 0.074 / 0.074 / **0.010** | 97 / 68 / **16** | 174 / 126 / **91** | 26 / 26 / 28 | 385 / 385 / 385 | 2+12 / 2+12 / 2+12 |
| Calculo hub | 528 / 552 / 508 | 0.081 / 0.083 / 0.083 | 0 / 0 / 0 | 115 / 116 / 140 | 44 / 44 / 44 | 234 / 234 / 234 | 4+9 / 4+9 / 4+9 |
| Calculo Newton's method | 532 / 548 / 512 | 0.011 / 0.011 / 0.011 | 0 / 0 / 0 | 130 / 155 / 121 | 27 / 27 / 27 | 274 / 274 / 274 | 5+10 / 5+10 / 5+10 |
| UIL hub | 492 / 472 / 464 | **0.216** / 0.216 / 0.216 | 19 / 8 / 0 | 148 / 138 / 155 | 72 / 72 / 72 | 301 / 301 / 301 | 8+10 / 8+10 / 8+10 |
| UIL Number Sense | 440 / 424 / 424 | **1.112** / 1.112 / 1.112 | 57 / 58 / 58 | 83 / 92 / 91 | 297 / 297 / 297 | 219 / 219 / 219 | 8+9 / 8+9 / 8+9 |

\* Math Games' "third-party" figure includes its inline `data:` font (33 KB, already inside the document) as
measured by Chrome; the real third-party transfer is the Firebase SDK, 132 KB.

### Desktop (no throttling) — median of 3 cold loads

| Page | LCP ms (orig / M1 / M1.5) | CLS | JS exec ms | 1st-party KB | 3rd-party KB |
|---|---|---|---|---|---|
| home | 200 / 236 / 220 | **0.127** / 0.000 / 0.005 | 39 / 32 / 27 | 18 / 106 / 109 | 194 / 0 / 0 |
| explore | — / 260 / 424 | — / 0 / 0.003 | — / 7 / 14 | — / 122 / 130 | — / 0 / 0 |
| subject: geometry | — / 200 / 200 | — / 0 / 0.013 | — / 4 / 10 | — / 84 / 89 | — / 0 / 0 |
| Math Games | 164 / 180 / 140 | **0.231** / 0.231 / **0.000** | 28 / 25 / 27 | 235 / 235 / 236 | 165* |
| GeoProof hub | 212 / 212 / 232 | 0.006 | 27 / 28 / 30 | 48 / 48 / 50 | 234 |
| GeoProof Law of Cosines | 172 / 196 / 160 | 0.004 / 0.002 / 0.004 | 40 / 34 / 33 | 31 / 31 / 32 | 203 |
| Physica hub | 164 / 196 / 204 | 0.050 / 0.053 / 0.051 | 23 / 27 / 26 | 76 / 76 / 78 | 303 |
| Physica Projectile | 260 / 268 / 280 | 0.055 / 0.044 / 0.044 | 33 / 38 / 31 | 26 / 26 / 28 | 400 |
| Calculo hub | 200 / 184 / 212 | 0.056 / 0.065 / 0.059 | 40 / 43 / 34 | 44 | 234 |
| Calculo Newton's method | 244 / 244 / 224 | 0.003 / 0.004 / 0.004 | 43 / 49 / 46 | 27 | 289 |
| UIL hub | 180 / 204 / 192 | **0.871** / 0.870 / 0.870 | 52 / 57 / 57 | 72 | 301 |
| UIL Number Sense | 168 / 176 / 176 | **1.151** / 1.151 / 1.151 | 31 / 29 / 25 | 297 | 284 |

### Interaction, memory, frame rate (desktop)

| Page | Interaction latency ms (orig / M1 / M1.5) | JS heap MB | Frame rate | p95 frame |
|---|---|---|---|---|
| GeoProof Law of Cosines (reference button) | 8 / 9 / 5 | 3.7 / 3.7 / 3.7 | 60 fps all | 16.8 ms |
| Physica Projectile (velocity slider) | 20 / 11 / 13 | 4.8 / 4.8 / 3.5 | 60 fps all | 16.8 ms |
| Calculo Newton's method (Step) | 7 / 6 / 5 | 3.6 / 3.6 / 3.7 | 60 fps all | 16.8 ms |
| home / Math Games / UIL Number Sense | — | 2.4→1.3 / 4.1 / 5.6 | — | — |

Frame rates are headless desktop Chrome: a smoke test, not a student-device measurement.

## What the numbers say

**The first-party size increase is real but the total went down.** The original homepage was 18 KB of its own but
also downloaded 194 KB of third-party code and fonts on every visit (Google Fonts 62 KB, the Firebase SDK 132 KB).
Milestone 1 self-hosted the fonts (54 KB), added its scripts (20 KB), stylesheet (9 KB) and thumbnails, and stopped
loading Firebase on page view: total transfer fell from 212 KB to about 100 KB, and third-party requests from 7 to 0.

**The LCP increase came from font preloading.** Diagnosis (`diag.js`, mobile): in Milestone 1 the two preloaded web
fonts (37 KB, high priority) competed with the render-blocking stylesheet on the slow connection, so first paint
waited for them (LCP 852 ms vs 528 ms). Milestone 1.5 removes the preloads: the fonts load after first paint and
swap into metric-matched fallbacks. Mobile LCP is **636 ms** (–25% vs Milestone 1) with CLS 0.007; Explore and subject
pages gain about 200 ms likewise. The remaining gap to the original's 528 ms is the larger document and stylesheet
of a much richer page; all are far inside the 2.5 s target.

**Layout stability.** The original homepage shifted (CLS 0.127 desktop); Milestone 1 fixed it. Math Games shifted
by 0.23: the page is drawn by script with an inline web font, laid out first with a fallback font and then reflowed
(buttons rewrapped). It now waits for that font (at most 500 ms) before showing: CLS 0. Physica Projectile's dark
background stopping at the first screen (and its reflow) is fixed: 0.074 → 0.010.

**Physica:** loading Firebase in the background cut main-thread JavaScript on the hub (89 → 49 ms) and Projectile
(126 → 91 ms) and TBT on Projectile (68 → 16 ms).

**Explore TBT rose (48 → 122 ms, mobile)**: the page builds its search index and renders 247 cards on load; the
increase is within run-to-run variation of a 3-run median on a throttled CPU but is worth watching; it stays well
below a level that hurts input responsiveness (INP target 200 ms).

**Not caused by Knovay 2.0, still to fix:** UIL pages have very large layout shifts (Number Sense CLS 1.1, hub
0.87 on desktop). Diagnosis: the shared Labs script adds two icons to the contest bar, which wraps to a second line
(header pushed down 36 px), then the app renders the chosen view and the main area grows from 192 to 562 px while
the footer moves. Fixing this belongs in UIL's page generator (reserve the bar's width; render the initial view in
the HTML or give `main` a minimum height) — Milestone 2. Physica, Calculo and GeoProof hubs sit at 0.05–0.10.

## Math Games (823 KB single page)

Composition: 663 KB inline JavaScript, 158 KB inline CSS (including a 33 KB inline font), almost no static HTML —
the whole interface is drawn by script. Gzipped transfer 229 KB; mobile LCP ≈ 1.5 s, dominated by downloading the
document on a slow connection (1.27 s to finish the HTML).

| Option | Benefit | Risk | Decision |
|---|---|---|---|
| Wait for the inline font before showing | CLS 0.23 → 0 | very low | **done** |
| Move JS/CSS to cached files | repeat visits only; first visit unchanged (the page needs the script to show anything) | low | not worth it alone |
| Code-split per game (load a game's code when its `#hash` is opened) | first load ~60–70% smaller (hub code + shared helpers only) | **medium–high**: 37 games share helpers inside one script; needs careful extraction and per-game tests | Milestone 2 |
| Pre-render the hub as static HTML | LCP without waiting for 600 KB of script; content for no-JS and search engines | medium: must match the script's output exactly to avoid shifts | Milestone 2 |
| Static landing pages `/games/<id>/` | each game indexable and shareable with its own title and preview; hash URLs keep working | low for SEO pages; adds an extra click unless they redirect | Milestone 2, with the code split |
| Load Firebase (visit counter) after idle | frees 132 KB of bandwidth during load on slow connections | low | recommended for Milestone 2 with a measurement |

Existing `#hash` URLs (`/games/#hanoi`) must keep working in every option.

## Decisions kept from Milestone 1

- No framework, no bundler; total first-party JavaScript on the homepage is about 23 KB gzipped.
- Fonts self-hosted (Latin subset), metric-matched fallbacks; **no preloading** (Milestone 1.5).
- Thumbnails are small SVGs, lazy-loaded, fixed aspect ratio.
- Firebase is imported on first send on knovay.com; Physica now loads it in the background.
- Search index fetched on first use of a search box.
