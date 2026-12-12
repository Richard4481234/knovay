# Performance: Linear Algebra Lab and the matrices lesson (Milestone 2B)

Measured 11 December 2026 with the repository's harness (`tools/perf/harness.js perf tools/perf/pages-la.json`)
and two new scripts (`tools/perf/la-sims.js` in the browser, `tools/perf/la-engine-bench.mjs` in Node). The five
sites were served locally over HTTPS with gzip, as GitHub Pages serves them; Chrome for Testing 158, headless;
every third-party request blocked (none were made by these pages). Median of 3 runs. These are lab measurements
under emulation, not field data from real visitors.

Profiles:

- **desktop**: 1440 × 900, no throttling.
- **phone, slow 4G, 4× CPU**: 390 × 844, CPU slowed 4×, 150 ms latency, 1.6 Mbit/s down, 750 kbit/s up.

## Page load

| Page | Profile | LCP ms | CLS | TBT ms | Transfer KB | Requests |
|---|---|---|---|---|---|---|
| Lab hub /linear-algebra/ | desktop | 216 | 0.002 | 0 | 80 | 13 |
| Lab hub | phone, slow 4G, 4× CPU | 824 | 0 | 0 | 80 | 13 |
| Matrix transformations | desktop | 204 | 0.033 | 0 | 126 | 18 |
| Matrix transformations | phone, slow 4G, 4× CPU | 680 | 0 | 0 | 126 | 18 |
| Vectors and span | desktop | 196 | 0.001 | 0 | 111 | 17 |
| Vectors and span | phone, slow 4G, 4× CPU | 644 | 0 | 0 | 111 | 17 |
| Gaussian elimination and RREF | desktop | 196 | 0.003 | 0 | 107 | 16 |
| Gaussian elimination and RREF | phone, slow 4G, 4× CPU | 684 | 0 | 0 | 107 | 16 |
| Lesson: matrices as transformations | desktop | 212 | 0.008 | 0 | 156 | 26 |
| Lesson: matrices as transformations | phone, slow 4G, 4× CPU | 656 | 0.005 | 0 | 157 | 27 |
| Linear algebra subject page | phone, slow 4G, 4× CPU | 600 | 0 | 0 | 74 | 12 |
| *Calculus subject page (for comparison)* | phone, slow 4G, 4× CPU | 604 | 0 | 0 | 86 | 20 |

All within the "good" thresholds (LCP under 2.5 s, CLS under 0.1, no blocking time). Raw results:
`benchmarks/pages.json`.

### Layout shift: what was fixed, and what remains

The first run measured CLS 0.075 on the row-reduction page and 0.036 on the span page (desktop). The editor and
the readouts are filled by the script after the first paint, so the content below them jumped. The stylesheet now
holds their space while scripts are running and the explorer has not drawn yet (`@media (scripting: enabled)`,
released by a class the script sets after its first render, so a smaller matrix chosen later leaves no gap, and a
visitor without JavaScript sees no empty space). Both pages are now at 0.003 or less.

The remaining 0.033 on the transformations page (desktop only) happens when the web font replaces the fallback
font and the preset buttons wrap onto one more line. It is the site's normal font loading and is well inside the
limit, so it was left alone.

## Code size

| File | Bytes | gzip |
|---|---|---|
| `rational.js` (exact numbers, parsing) | 10 484 | 3 786 |
| `linalg.js` (the engine) | 16 166 | 5 464 |
| `ui.js` (shared display helpers) | 7 542 | 3 177 |
| `plane.js` (drawing) | 9 301 | 3 745 |
| `transform.js` (flagship) | 19 398 | 6 590 |
| `span.js` | 23 410 | 7 831 |
| `rref.js` | 24 896 | 8 427 |
| `la.css` | 20 692 | 5 040 |
| `learn/sims/matrix2.js` (lesson simulation) | 5 576 | 2 416 |

An explorer page loads its own script, the shared modules (`rational.js`, `linalg.js`, `ui.js`, and `plane.js` on the
two drawing pages), the stylesheet, and two small modules reused from the lesson framework (the approximate
expression reader, 3 KB, and the progress store, 4 KB, loaded after the page is drawn): about 33 to 36 KB
compressed in all. No new dependencies: the exact arithmetic uses the browser's built-in `BigInt`. (The page-load figures
above were measured before the last small fixes, which added under 1 KB compressed.)

## Responsiveness of the explorers on the slow phone

`tools/perf/la-sims.js`: 390 × 844, CPU slowed 4×. "Latency" is from the input event to the next painted frame.
Raw results: `benchmarks/explorers.json`.

| Explorer | Action | Median ms | 95th percentile ms | Worst ms |
|---|---|---|---|---|
| Matrix transformations | 30 arrow-key steps on a column tip | 22 | 43 | 50 |
| | touch-style drag of a column tip (30 moves) | 31 | 42 | 54 |
| | heaviest drawing: widest zoom, nearly singular matrix (196 SVG elements), 20 key steps | 33 | 43 | 43 |
| | the slide animation of a preset | 60 frames per second, 95th percentile frame 16.8 ms | | |
| Vectors and span | 30 arrow-key steps on a vector tip (2D) | 24 | 43 | 44 |
| | 30 arrow-key turns of the 3D view | 10 | 16 | 17 |
| | dragging the 3D view (30 moves) | 14 | 24 | 27 |
| Gaussian elimination | 6 × 7 matrix of fractions: "Do the suggested step", click to frame (12 steps) | 48 | 85 | 85 |
| | "Finish automatically" on the same matrix (36 steps in all) | 115 (one action) | | |
| | Undo | 76 (one action) | | |
| Lesson simulation | 30 arrow-key steps on a slider | 17 | 27 | 27 |

Every interaction except one responds within 100 ms on the slowed phone. The exception is "Finish automatically" on the largest matrix the page accepts, which took 115 ms (36 exact steps at once). *(Corrected in Milestone 2C: this line first said that everything responded within 100 ms, which the table contradicted.)*

## The engine at its limits

`node tools/perf/la-engine-bench.mjs` (Node 22, no slowdown; multiply by roughly 4 for the slow phone):

| Task | Time per call |
|---|---|
| RREF of a random 8 × 9 matrix of fractions | about 1.1 ms |
| Determinant of the 8 × 8 Hilbert matrix, exactly (1/365356847125734485878112256000000) | about 0.15 ms |
| Inverse of the 8 × 8 Hilbert matrix, exactly | about 0.4 ms |
| Solving an 8 × 8 integer system exactly | about 0.9 ms |
| Null space of a rank-4 8 × 9 matrix (dimension 5) | about 0.5 ms |
| Everything the flagship shows for a 2 × 2 matrix | about 0.02 ms |

Exact arithmetic is not the bottleneck at these sizes; drawing is.

## How to run

```
python3 tools/perf/serve.py tools/perf/sites.json 8443 &
node tools/perf/harness.js perf tools/perf/pages-la.json <outDir>
node tools/perf/la-sims.js <out.json>
node tools/perf/learn-axe.js tools/perf/pages-la-axe.json <out.json>
node tools/perf/la-engine-bench.mjs
```
