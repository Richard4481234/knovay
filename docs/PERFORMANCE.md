# Performance

Targets (from the brief, for real users): LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1.

## How we measure

- **Lab** (repeatable): `tools/perf/harness.js` (with `tools/perf/serve.py`); Chrome headless, pages served under their real URLs with gzip, third parties blocked, median of 3 cold loads. Profiles: desktop 1440×900 unthrottled; mobile 390×844 with 4× CPU slowdown and 1.6 Mbps / 150 ms. Interaction latency = pointer event to next painted frame. Lab numbers are not field data.
- **Field**: none exists yet. There is no real-user monitoring on Knovay. Search Console's Core Web Vitals report (needs enough traffic) or a privacy-respecting RUM beacon would provide it; see ROADMAP.

## Homepage, before and after Milestone 1 (lab)

| | Before | After |
|---|---|---|
| LCP desktop / mobile | 104 / 308 ms | 232 / 856 ms |
| CLS | 0 (lab) — **0.30 on a real load** | 0 (lab) |
| Total blocking time | 0 / 0 ms | 0 / 0 ms |
| Interaction latency (drag a corner) | 4 / 16 ms | 5 / 13 ms |
| First-party transfer | 18 KB | 105 KB desktop, 98 KB mobile |
| Web fonts | Google Fonts, 4 weights, 2 extra hosts (not counted above) | self-hosted: 54 KB, 3 files, preloaded, metric-matched fallbacks |
| Firebase SDK on page view | **≈134 KB gzipped / 538 KB of JavaScript** (not counted above) | none — loaded only when someone sends feedback |
| Advertising (unchanged) | AdSense ≈ 229 KB + ≈ 20 KB ad-quality on a real load | same |

How to read this: the "before" lab number looks small because the lab blocked Google Fonts and Firebase, which the real page loads. The new page carries its fonts, thumbnails and about 20 KB (gzipped) of its own scripts instead, and stops downloading the Firebase SDK on every visit. Lab LCP rose because the hero heading now waits for a preloaded web font; at 856 ms on a throttled phone profile it is well inside the 2.5 s target. The 0.30 layout shift seen on the live site came from the font swap; metric-matched fallback fonts are designed to prevent it, and the lab measured 0, but this needs confirming in the field.

Breakdown of the new homepage (mobile, gzipped transfer): document 11 KB, fonts 54 KB, scripts 20 KB, stylesheet 9 KB, thumbnails 4 KB (lazy, more as you scroll). The search index (29 KB) loads only when someone starts searching.

## Other new pages (lab)

| Page | LCP desktop / mobile | Transfer | TBT mobile |
|---|---|---|---|
| /explore/ (all 247 resources listed) | 340 / 916 ms | 121 KB | 38 ms |
| /subjects/geometry/ | 200 / 824 ms | 84 KB | 0 ms |

## Labs (unchanged code apart from the strip link)

Physica projectile 144 / 372 ms; GeoProof Pythagorean 188 / 656 ms; both 0 CLS. Frame cadence in headless Chrome was a steady 60 fps for the three sample simulations; that is a smoke test, not a student-device measurement.

## Decisions

- No framework, no bundler: total first-party JavaScript on the homepage is ~20 KB gzipped.
- Fonts self-hosted, subset to Latin, one variable sans file, two serif instances.
- Thumbnails are the labs' own SVG illustrations (≈2–5 KB each), lazy-loaded, fixed aspect ratio so they cannot shift layout.
- Firebase is imported dynamically on first send.
- Search index fetched on first focus of a search box, then cached for the page.

## Next

Math Games (822 KB single page; 1.5 s mobile LCP in the lab) is the slowest page on knovay.com: split games into separately loaded modules. Consider loading AdSense after first interaction or below the fold (affects revenue; owner's decision). Add Subresource Integrity to three.js on GeoProof's 3-D pages.
