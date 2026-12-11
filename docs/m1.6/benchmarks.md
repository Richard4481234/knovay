# Benchmarks (Milestone 1.6)

Same method as Milestone 1.5 (`docs/PERFORMANCE.md`, `m15/tools/bench.js`): one Chrome build; desktop 1440×900 without
throttling, and a phone at 412×915 (2.625×) with 4× CPU slowdown and "slow 4G" (1.6 Mbps down, 750 kbps up, 150 ms
round trip) applied to every request; a fresh browser context for every run (cold cache); Google Fonts and the
Firebase SDK served locally with real files so they cost bytes and time; AdSense and analytics blocked for every
version. Median of three runs.

"1.5" is the final Milestone 1.5 code (knovay `20c246d`, geoproof `72717f5`, physica `f03acca`, calculo `0c752b0`,
uil `1ebb8c1`) **re-measured now**, side by side with 1.6, so both columns share the same machine and conditions.
Numbers differ slightly from the Milestone 1.5 report for that reason.

LCP = largest contentful paint; CLS = cumulative layout shift while loading; TBT = total blocking time; KB =
transferred, first and third party; Requests = first party + third party.

## Pages present in both versions

| Page | Profile | LCP ms, 1.5 | LCP ms, 1.6 | CLS 1.5 | CLS 1.6 | TBT ms 1.5 | TBT ms 1.6 | KB 1.5 | KB 1.6 | Requests 1.5 | Requests 1.6 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| home* | desktop | 212 | 216 | 0.0049 | 0.0009 | 0 | 0 | 109 | 154 | 25+0 | 20+0 |
| home* | mobile | 588 | 640 | 0.0072 | 0.009 | 0 | 0 | 101 | 104 | 17+0 | 12+0 |
| explore | desktop | 380 | 408 | 0.0034 | 0.003 | 0 | 0 | 130 | 132 | 31+0 | 31+0 |
| explore | mobile | 660 | 708 | 0 | 0.002 | 95 | 77 | 124 | 126 | 22+0 | 21+0 |
| subject-geometry | desktop | 184 | 192 | 0.0129 | 0.0161 | 0 | 0 | 89 | 94 | 29+0 | 33+0 |
| subject-geometry | mobile | 708 | 668 | 0.0011 | 0 | 0 | 0 | 84 | 86 | 21+0 | 22+0 |
| geoproof-hub | desktop | 244 | 224 | 0.0068 | 0.0061 | 0 | 0 | 284 | 283 | 5+9 | 5+9 |
| geoproof-hub | mobile | 508 | 548 | 0.0672 | 0.0672 | 2 | 13 | 284 | 283 | 5+9 | 5+9 |
| physica-hub | desktop | 168 | 164 | 0.0506 | 0.0506 | 0 | 0 | 381 | 380 | 2+9 | 2+9 |
| physica-hub | mobile | 500 | 556 | 0.102 | 0.102 | 0 | 0 | 381 | 380 | 2+9 | 2+9 |
| calculo-hub | desktop | 204 | 200 | 0.0593 | 0.0597 | 0 | 0 | 278 | 278 | 4+9 | 4+9 |
| calculo-hub | mobile | 544 | 532 | 0.0548 | 0.0827 | 0 | 0 | 278 | 278 | 4+9 | 4+9 |
| uil-hub | desktop | 192 | 180 | 0.8702 | 0.0016 | 0 | 0 | 373 | 378 | 8+10 | 8+10 |
| uil-hub | mobile | 488 | 464 | 0.2165 | 0.0011 | 23 | 10 | 373 | 378 | 8+10 | 8+10 |
| uil-number-sense | desktop | 156 | 180 | 1.1505 | 0.0084 | 0 | 0 | 581 | 581 | 8+9 | 8+9 |
| uil-number-sense | mobile | 412 | 464 | 1.1121 | 0.0115 | 93 | 150 | 516 | 566 | 8+9 | 8+9 |
| uil-mathematics | desktop | 164 | 192 | 1.4287 | 0.0081 | 0 | 0 | 716 | 716 | 8+9 | 8+9 |
| uil-mathematics | mobile | 416 | 436 | 1.1144 | 0.0111 | 54 | 40 | 651 | 701 | 8+9 | 8+9 |
| uil-science | desktop | 184 | 156 | 1.5625 | 0.0075 | 0 | 0 | 1046 | 1046 | 8+9 | 8+9 |
| uil-science | mobile | 448 | 424 | 1.1291 | 0.0091 | 151 | 123 | 981 | 1031 | 8+9 | 8+9 |
| uil-aplus-number-sense | desktop | 180 | 176 | 0.4924 | 0.0077 | 0 | 0 | 579 | 579 | 8+8 | 8+8 |
| uil-aplus-number-sense | mobile | 3188 | 448 | 0.8866 | 0.0281 | 119 | 42 | 529 | 579 | 8+8 | 8+8 |
| privacy | desktop | 96 | 88 | 0 | 0 | 0 | 0 | 8 | 7 | 1+0 | 1+0 |
| privacy | mobile | 320 | 280 | 0 | 0 | 0 | 0 | 8 | 7 | 1+0 | 1+0 |

\* Homepage: five runs each, measured after the final homepage changes (styles inlined, off-screen sections laid out
lazily). The other columns of that row come from the three-run table run before those changes.

## New pages (1.6 only)

| Page | Profile | LCP ms | CLS | TBT ms | KB | Requests |
|---|---|---|---|---|---|---|
| math-games | desktop | 144 | 0 | 0 | 401 | 3+3 |
| math-games | mobile | 1476 | 0 | 0 | 401 | 3+3 |
| geoproof-law-of-cosines | desktop | 188 | 0.0018 | 0 | 235 | 6+6 |
| geoproof-law-of-cosines | mobile | 484 | 0 | 28 | 235 | 6+6 |
| physica-projectile | desktop | 232 | 0.044 | 0 | 428 | 2+13 |
| physica-projectile | mobile | 540 | 0.0102 | 0 | 413 | 2+12 |
| calculo-newtons-method | desktop | 244 | 0.0042 | 0 | 316 | 5+11 |
| calculo-newtons-method | mobile | 528 | 0.0111 | 0 | 301 | 5+10 |
| about-technology | desktop | 176 | 0.0011 | 0 | 113 | 11+0 |
| about-technology | mobile | 712 | 0 | 0 | 113 | 11+0 |


## Reading the results

- **UIL Practice:** layout shift fixed everywhere it was measured (0.87–1.56 → under 0.03), the goal of this
  milestone's performance work (`uil-cls.md`).
- **Homepage:** the Proposal C homepage carries more content (lab panels, eight previews, guided-path details) and its
  first paint is 4 ms later on desktop and 52 ms later on the throttled phone than 1.5 (216 vs 212 ms, 640 vs 588 ms;
  five-run medians). Two changes recovered most of the first measurement's gap (716 ms on the phone): the homepage's
  styles are inlined, and sections below the hero use `content-visibility: auto`, so they are laid out only as they
  approach the screen (but fully, at once, when the address targets one of them, so `/#paths` and `/#feedback` land
  exactly). Previews and tiles load lazily, so transferred bytes barely changed on the phone (101 → 103 KB).
- **Hubs:** unchanged within noise, apart from the ad code removed in the ad-free candidate. Physica's hub measures
  CLS 0.102 on the phone in both versions; it is just over the 0.1 "good" threshold and pre-dates Milestone 1.6
  (open item for Milestone 2). Calculo's hub varied between 0.055 and 0.083 across runs of the same code.
- **Explore and subject pages:** within noise; the new header is no heavier than the old strip plus header.
- **Advertising:** with ads blocked in every run, the ad-free change shows up only as one fewer blocked request on the
  pages that carried the loader. What AdSense actually downloads could not be measured here
  (`advertising-comparison.md`).

Raw results: `m16/results/bench-m16.log`, `bench-m15rerun.log`, and the per-page JSON files, in the deliverables.
