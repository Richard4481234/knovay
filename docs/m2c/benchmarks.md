# Benchmarks: Linearia, Milestone 2C

Measured 11 December 2026 with the same profiles as Milestone 2B (`docs/m2b/benchmarks.md`), served locally with
every outside host blocked. "Phone" is 390 × 844 with slow 4G and the CPU slowed 4×. Raw results are in
`benchmarks/`. Commands are at the end.

## 1. Page load

Medians of three runs (`tools/perf/harness.js perf tools/perf/pages-la2c.json`). **After** the fixes in §2:

| Page | Profile | LCP ms | CLS | TBT ms | Transfer KB | Requests |
|---|---|---|---|---|---|---|
| Linearia hub | desktop | 172 | 0 | 0 | 98 | 11 |
| | phone | 812 | 0 | 0 | 98 | 11 |
| Matrix transformations | desktop | 180 | 0 | 0 | 140 | 20 |
| | phone | 844 | 0 | 0 | 140 | 20 |
| Vectors and span | desktop | 176 | 0.001 | 0 | 125 | 20 |
| | phone | 816 | 0 | 2 | 125 | 20 |
| Gaussian elimination | desktop | 180 | 0 | 0 | 118 | 18 |
| | phone | 816 | 0 | 0 | 118 | 18 |
| **Four fundamental subspaces** | desktop | 176 | 0 | 0 | 129 | 21 |
| | phone | 828 | 0 | 30 | 129 | 21 |
| **Eigenvalues and eigenvectors** | desktop | 184 | 0 | 0 | 143 | 21 |
| | phone | 812 | 0 | 6 | 143 | 21 |
| **Composition and inverses** | desktop | 176 | 0 | 0 | 120 | 20 |
| | phone | 788 | 0 | 12 | 120 | 20 |
| **Change of basis** | desktop | 188 | 0.006 | 0 | 128 | 22 |
| | phone | 820 | 0 | 8 | 128 | 22 |
| Lesson: matrices as transformations | desktop | 180 | 0.005 | 0 | 174 | 29 |
| | phone | 696 | 0.005 | 0 | 175 | 30 |
| **Activity: where does the dimension go?** | desktop | 168 | 0.037 | 0 | 176 | 30 |
| | phone | 684 | 0.002 | 0 | 177 | 31 |
| **Activity: discover an eigenvector** | desktop | 192 | 0.010 | 0 | 174 | 29 |
| | phone | 692 | 0.006 | 0 | 175 | 30 |
| Linear algebra subject page | phone | 588 | 0 | 0 | 94 | 17 |
| *Calculus subject page (comparison)* | phone | 592 | 0 | 0 | 86 | 20 |

All are inside the "good" thresholds (LCP under 2.5 s, CLS under 0.1, TBT under 200 ms).

### What the first run showed, and what changed (§2 of this report)

The first 2C run (`benchmarks/perf-before-fixes.log`) **missed the CLS threshold on three pages**:

| Page | Profile | CLS before | Cause | Fix | CLS after |
|---|---|---|---|---|---|
| Four fundamental subspaces | desktop / phone | **0.155 / 0.208** | both drawings were hidden until the script chose 2D or 3D, so the matrix editor below them jumped down | the default 3D views are in the page from the start (hidden only when scripts are off) | 0 / 0 |
| Change of basis | phone | **0.110** | the two web fonts arrived after the first paint on slow 4G and the lede gained a line, pushing the page down | Linearia pages preload their two fonts (22 KB and 17 KB) with the HTML | 0 |
| Vectors and span | phone | **0.111** | the same font swap (the new "Linearia" eyebrow changed where lines break) | the same | 0 |

**Trade-off:** preloading the fonts moved the phone LCP of Linearia pages from about 0.68–0.72 s to 0.79–0.84 s,
because the fonts now share the slow connection with the stylesheets before the first paint. Both are well inside
the 2.5 s threshold; the layout no longer jumps. Pages outside Linearia are unchanged (no preload there). Measured
2B values for comparison: the 2B pages had LCP 0.64–0.82 s on the phone and CLS at most 0.033.

## 2. Code size

| File | Bytes | gzip | 2B bytes |
|---|---|---|---|
| `rational.js` | 11 209 | 4 098 | 10 484 |
| `linalg.js` | 17 569 | 6 017 | 16 166 |
| `numeric.js` (new) | 7 223 | 3 136 | |
| `spaces.js` (new) | 4 017 | 1 702 | |
| `eig2.js` (new) | 11 772 | 4 502 | |
| `space3.js` (new, the 3D view) | 9 611 | 3 847 | |
| `share.js` (new, links) | 3 422 | 1 587 | |
| `shapes.js` (new) | 943 | 470 | |
| `ui.js` | 8 711 | 3 736 | 7 542 |
| `plane.js` | 10 491 | 4 279 | 9 301 |
| `transform.js` (flagship) | 26 724 | 9 062 | 19 398 |
| `span.js` | 20 727 | 6 999 | 23 410 |
| `rref.js` | 25 305 | 8 611 | 24 896 |
| `four.js` (new) | 25 716 | 8 703 | |
| `eigen.js` (new) | 25 460 | 8 447 | |
| `compose.js` (new) | 16 659 | 5 977 | |
| `basis.js` (new) | 20 157 | 6 949 | |
| `la.css` | 33 877 | 7 838 | 20 692 |
| Activity simulations `subspaces23.js`, `eigen2.js`, `compose2.js`, `basis2.js` (new) | 6 295 / 7 467 / 5 136 / 6 036 | 2 455 / 3 186 / 2 187 / 2 566 | |

An explorer page loads its own script and the shared modules it imports, about 40 to 50 KB compressed in all
(transfer sizes above include HTML, CSS and fonts). No new dependency: no 3D library, no math library.

## 3. Responsiveness on the slow phone

`tools/perf/la2c-sims.js` (new explorers and activities) and `tools/perf/la-sims.js` (2B explorers, re-run on the
2C branch). Latency is from the input event to the next painted frame. Raw: `benchmarks/sims-2c.json`,
`benchmarks/sims-2b-pages.json`.

| Explorer or activity | Action | Median ms | 95th percentile ms | Worst ms |
|---|---|---|---|---|
| Four subspaces | turning the 3D domain with the arrow keys (30 steps) | 17 | 21 | 22 |
| | dragging the 3D domain (30 moves) | 17 | 31 | 35 |
| | typing an entry (6 values) | 46 | 61 | 61 |
| | preset click to painted frame (tall, rank-4 4 × 5, wide, default) | 55, 45, 35, 42 (one action each) | | |
| Eigenvalues | arrow keys on v (30 steps) | 24 | 30 | 39 |
| | dragging v (30 moves) | 25 | 37 | 42 |
| | angle slider, arrow keys (unit-circle mode) | 23 | 28 | 32 |
| | sweep animation | 59 frames per second, 95th percentile frame 16.8 ms | | |
| | irrational preset, click to frame | 27 | | |
| | link with 40-character entries, load to symbolic result | 48 (after the isqrt fix; it froze before) | | |
| Composition | Play (staged animation) | 60 frames per second, 95th percentile frame 16.8 ms | | |
| | preset click to frame (rotations, collapse, inverse) | 59, 45, 45 | | |
| | typing an entry | 43 | 60 | 60 |
| Change of basis | arrow keys on b₁ | 31 | 41 | 42 |
| | dragging b₁ | 28 | 37 | 38 |
| | grid morph | 60 frames per second, 95th percentile frame 16.7 ms | | |
| | "Use the eigenvectors of A as the basis", click to frame | 31 | | |
| Activity: where does the dimension go? | arrow keys on the 3D view | 15 | 21 | 23 |
| Activity: discover an eigenvector | arrow keys on the direction slider | 16 | 24 | 26 |
| Activity: does order matter? | choosing a map (12 changes) | 17 | 23 | 23 |
| Activity: a new coordinate system | arrow keys on a slider | 19 | 24 | 26 |
| *2B, re-run:* matrix transformations | arrow keys on a column tip | 25 | 31 | 35 |
| | dragging a column tip | 29 | 39 | 44 |
| | widest zoom, nearly singular (196 SVG elements) | 30 | 36 | 36 |
| *2B, re-run:* vectors and span | arrow keys (2D) / turning the 3D view / dragging it | 23 / 12 / 12 | 34 / 23 / 25 | 35 / 30 / 25 |
| *2B, re-run:* Gaussian elimination, 6 × 7 fractions | "Do the suggested step" (12 steps) | 51 | 58 | 58 |
| | "Finish automatically" (36 steps) | 79 (one action; 115 in 2B) | | |
| | Undo | 70 | | |
| *2B, re-run:* matrices lesson | arrow keys on a slider | 16 | 21 | 25 |

Every interaction measured responds within 100 ms on the slowed phone; animations hold 60 frames per second. The 2B
explorers did not get slower. (The 2B "Finish automatically" figure of 115 ms was a single measurement; this run
measured 79 ms. Single measurements of one action vary by tens of milliseconds between runs, so treat both as
"about 0.1 s".)

## 4. The engine

`node tools/perf/la-engine-bench.mjs` (Node 22, no slowdown; roughly ×4 on the slow phone). Raw:
`benchmarks/engine.txt`.

| Operation | Time per call |
|---|---|
| RREF of a random 8 × 9 matrix of fractions | 0.9 ms |
| Exact determinant / inverse of the 8 × 8 Hilbert matrix | 0.18 ms / 0.66 ms |
| Four subspaces of a random 4 × 5 matrix, exact / rank 2 / approximate | 0.16 / 0.08 / 0.14 ms |
| 2 × 2 eigenvalues: rational, Q(√f), 30-digit fractions, approximate | 0.01 / 0.01 / 0.05 / 0.01 ms |
| Diagonalization with P·D⁵·P⁻¹ (exact) | 0.03 ms |
| Coordinates and P⁻¹AP (exact) | 0.02 ms |
| Singular values of the 8 × 8 Hilbert matrix | 0.15 ms |
| `svd2` (the flagship's conditioning readout) | under 0.01 ms |

Exact computation is never the slow part of an interaction; drawing is.

## Commands

```
python3 tools/perf/serve.py tools/perf/sites.json 8443 &
node tools/perf/harness.js perf tools/perf/pages-la2c.json <outDir>
node tools/perf/la2c-sims.js <out.json>
node tools/perf/la-sims.js <out.json>
node tools/perf/learn-axe.js tools/perf/pages-la2c-axe.json <out.json>
node tools/perf/la-engine-bench.mjs
node tools/verify/la2c-numerics-table.mjs
```
