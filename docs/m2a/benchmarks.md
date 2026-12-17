# Performance of the lesson pages (Milestone 2A)

Measured 11 December 2026 with the repository's harness (`tools/perf/harness.js perf tools/perf/pages-learn.json`)
and a lesson-specific script (`tools/perf/learn-sims.js`). The five sites were served locally over HTTPS with gzip,
as GitHub Pages serves them; Chrome stable, headless; every third-party request blocked (none were made by these
pages). Median of 3 runs. These are lab measurements under emulation, not field data from real visitors.

Profiles:

- **desktop**: 1440 × 900, no throttling.
- **mobile-slow4g-cpu4x**: 390 × 844 phone, CPU slowed 4×, 150 ms latency, 1.6 Mbit/s down, 750 kbit/s up.

## Page load

| Page | Profile | LCP ms | CLS | TBT ms | Transfer KB | Requests |
|---|---|---|---|---|---|---|
| /learn/ | desktop | 168 | 0.001 | 0 | 82 | 12 |
| /learn/ | phone, slow 4G, 4× CPU | 604 | 0 | 0 | 82 | 12 |
| Pythagorean theorem | desktop | 184 | 0.006 | 0 | 137 | 22 |
| Pythagorean theorem | phone, slow 4G, 4× CPU | 700 | 0.001 | 0 | 137 | 23 |
| Projectile motion | desktop | 196 | 0.012 | 0 | 136 | 22 |
| Projectile motion | phone, slow 4G, 4× CPU | 680 | 0 | 0 | 137 | 23 |
| Riemann sums | desktop | 192 | 0.035 | 0 | 137 | 22 |
| Riemann sums | phone, slow 4G, 4× CPU | 708 | 0.003 | 3 | 137 | 23 |
| *Geometry subject page (for comparison)* | phone, slow 4G, 4× CPU | 672 | 0 | 0 | 85 | 21 |
| *Calculus subject page (for comparison)* | phone, slow 4G, 4× CPU | 616 | 0 | 0 | 86 | 20 |

All within the "good" thresholds (LCP under 2.5 s, CLS under 0.1, TBT near zero). A lesson page transfers about
50 KB more than a subject page: the lesson scripts (about 32 KB compressed) and the italic serif used for
mathematical variables. Raw results: `benchmarks/pages.json`.

### Layout shift: what was fixed

The first measurement showed CLS 0.10 on the Pythagorean lesson on a phone. Causes and fixes:

1. The "Bookmark this lesson" button and the /learn/ progress box were revealed by script and pushed content
   down. They now keep their space while hidden (`visibility: hidden` instead of `display: none`).
2. The level line ("Guided lesson, introductory, about 30 minutes") wrapped to two lines when the web font
   replaced the fallback at 390 px. It is shorter now ("Introductory level, about 30 minutes").
3. The /learn/ summary line has one line in both states ("Nothing is saved…" or "Saved in this browser: …").

What remains (0.035 at most, desktop Riemann sums) is the page switching from "all stages visible" to "one stage
visible" when the script starts; below the first screen on phones.

## Code size (gzip -9)

| | Compressed |
|---|---|
| Lesson runtime with validator, renderer, evaluator, checking, progress, models, shared sim controls | 28.7 KB |
| One simulation (right triangle / projectile / Riemann) | 2.9 / 2.9 / 2.6 KB |
| /learn/ page script with progress | 4.8 KB |
| Lesson stylesheet | 4.4 KB |

No libraries were added. The page validates its lesson again in the browser (schema, about 5 KB compressed) as a
second line of defence; that could be dropped later if size matters more than the double check.

## Simulation responsiveness on an emulated phone

`tools/perf/learn-sims.js`: 390 × 844, CPU slowed 4×. Each lesson opens its explore stage; 30 arrow-key steps on
the first slider, timing from the key press to the next painted frame.

| Lesson | Control | Median ms | 95th percentile ms | Max ms |
|---|---|---|---|---|
| Pythagorean theorem | Side a | 19 | 27 | 38 |
| Projectile motion | Launch speed v | 19 | 27 | 31 |
| Riemann sums | Number of pieces n | 18 | 23 | 32 |

- Projectile launch animation: 60 frames per second, 95th-percentile frame 16.8 ms.
- Riemann sums at $n = 1000$ with the four-method comparison on: 34 ms to recompute and redraw. All rectangles
  are drawn as one SVG path (22 SVG elements in total at any $n$), so drawing cost does not grow with $n$.
- In-page interaction latency from the harness (click on a stage link): 35–45 ms on the slow phone profile,
  4 ms on desktop.

Raw results: `benchmarks/sims.json`.

## How to rerun

```
python3 tools/perf/serve.py tools/perf/sites.json 8443 &
node tools/perf/harness.js perf tools/perf/pages-learn.json out/
node tools/perf/learn-sims.js out/sims.json
```
