# 4. Performance

**These are not device measurements.** All figures come from this workspace's headless Chrome. It has software-rendered
WebGL (no GPU) and two CPU cores, and was served locally without compression, cache off. "4×" is Chrome's CPU
throttling, standing in for a slow phone, as in 3B.1. The 3C pages have not been measured on a phone or tablet
(`08-decisions.md` §6).

## 4.1 What matters for 3C

An integral can take seconds: the slowest example, the exponential over a tetrahedron in C4, takes about 2.5 s here and
2.9 s at 4×. What matters is that the page stays usable meanwhile:

- the integrals run in a worker (§9.12 of the proposal);
- the page shows "Calculating…" with progress, and has Cancel;
- the main thread is free for the view and the controls.

So `tools/perf/integrals-bench.mjs` measures:

- **loading:** first frame (C6: its first readout), LCP, CLS, and total blocking time until 3 s later;
- **every example in turn:** the time until its results are shown (the worker's computation included), and the long
  tasks (over 50 ms) on the main thread meanwhile;
- **turning the view:** JavaScript time per frame (not C6, which has no 3D view).

Two trials each, at 1× and 4×, OGL only (`bench-results.json`).

## 4.2 What changed after the first measurement

The first full run (`bench-before.json`) showed long tasks of up to 1.7 s on the page at 4× (C4 and C7). Their cause was
work done on the page before or beside the integrals:

| Moved into the worker or made cheaper | Explorers | Cost on the page before (1×) |
|---|---|---|
| The region check (interval decisions over the region, the same check the integrals make) | C3, C4, C5, C7 | up to 0.43 s for a 3D region |
| C7's symmetry test (9,409 or 12,167 test points) | C7 | about 50 ms |
| C6's area counted once (a 400 × 400 picture of 128 × 128 cells) | C6 | about 50 ms |
| C2's same-region comparison (14,641 test points), made twice per change | C2 | about 25 ms each |
| C2's Fubini illustration (800 adaptive slices) | C2 | about 35 ms |
| C1's table of sums on finer grids: floating point instead of exact (it shows 8 digits) | C1 | about 70 ms |

Within a job, the region is now checked once and the check is shared by every integral over it. The answers are
unchanged: the verification (2,401 comparisons) and the unit tests run the same functions, and they pass.

## 4.3 Before and after, 4× CPU (medians of two trials)

| Explorer | Load TBT (ms) | Longest task while loading | Longest task during an example | Slowest example, to results shown |
|---|---|---|---|---|
| C1 | 665 → 156 | 378 → 139 | 143 → 85 | 259 → 223 |
| C2 | 478 → 264 | 298 → 194 | 328 → 191 | 491 → 295 |
| C3 | 286 → 236 | 185 → 200 | 174 → 166 | 785 → 720 |
| C4 | 1783 → 272 | 1717 → 186 | 1682 → 96 | 5105 → 2854 |
| C5 | 182 → 216 | 160 → 176 | 570 → 71 | 1062 → 557 |
| C6 | 305 → 154 | 355 → 202 | 304 → 204 | 359 → 353 |
| C7 | 269 → 180 | 198 → 147 | 1525 → 110 | 3843 → 446 |

C1 and C2 were measured again after their last changes, in the same session. Figures vary by tens of milliseconds
between runs: C3 and C5's small rises at load are within that variation (their load code did not change).

## 4.4 After, all figures

**4× CPU** (medians of two trials; examples: all of each page's examples in both trials):

| Explorer | First frame | LCP | CLS | Load TBT (longest task) | Example to results: median / slowest | Longest task during an example | JS per frame p95 | Heap |
|---|---|---|---|---|---|---|---|---|
| C1 | 788 | 242 | 0.025 | 156 (139) | 114 / 223 | 85 | 5.2 | 3.1 MB |
| C2 | 905 | 236 | 0.066 | 264 (194) | 218 / 295 | 191 | 3.2 | 3.3 MB |
| C3 | 895 | 274 | 0.046 | 236 (200) | 230 / 720 | 166 | 4.9 | 3.0 MB |
| C4 | 982 | 292 | 0.064 | 272 (186) | 444 / 2854 | 96 | 5.8 | 3.0 MB |
| C5 | 914 | 310 | 0.065 | 216 (176) | 247 / 557 | 71 | 6.0 | 3.0 MB |
| C6 | 760 | 272 | 0.057 | 154 (202) | 212 / 353 | 204 | – | 2.8 MB |
| C7 | 952 | 256 | 0.044 | 180 (147) | 146 / 446 | 110 | 6.8 | 3.0 MB |

**1× CPU:** load TBT 0–20 ms; longest task at load 0–70 ms; longest task during an example 0–56 ms; slowest example
2.5 s (C4); JavaScript per frame ≤ 2.8 ms p95.

Transfer: 625–659 KB per page, uncompressed and with the cache off. Each worker also fetches its own copy of the
modules it imports, as noted in 3B.1. GitHub Pages compresses these files; the compressed size was not measured here.

## 4.5 Figures over 3B.1's budgets, reported as measured

Against the budgets of your 3B.1 brief (at 4×: TBT ≤ 200 ms, JavaScript per frame ≤ 8 ms, LCP ≤ 2.5 s, CLS ≤ 0.1,
tasks ≤ 50 ms):

1. **TBT at load over 200 ms:** C2 (264), C3 (236), C4 (272), C5 (216). The remaining time is the first build of the
   3D view and the region drawing, as for the 3A and 3B explorers. B4's TBT was 267 ms in 3B.1.
2. **Long tasks over 50 ms** remain on every page, at load (139–202 ms) and during examples (71–204 ms). These are the
   drawing of the region or solid, the views' meshes, and C6's sign decision and overlap search, which are kept on the
   page because the drawing needs them at once.
3. **Not measured for 3C:** the Canvas fallback's JavaScript per frame (over budget for most 3B explorers at 4×), and
   slow 4G loads.

Within budget: JavaScript per frame with OGL (≤ 6.8 ms), LCP (≤ 0.31 s), CLS (≤ 0.066), at 4×. At 1×, everything is within
budget except long tasks of 51–70 ms on C1, C2 and C6.

**Accept these figures or ask for more work: `08-decisions.md` §5.**
