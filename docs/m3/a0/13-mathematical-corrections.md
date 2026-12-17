# 13. Mathematical corrections after your independent testing

**Status: both reported issues reproduced and corrected on `knovay-3/3a0-groundwork`. Not merged, not deployed.**

Your brief arrived cut off in issue 5, at "Grid:". These corrections cover issue 4 in full, and issue 5 as far as
it arrived. For issue 5, I reproduced the failure on grids of my own: 1 to 32 cells per side, at six levels. Please
send the rest of the brief, including the grid you used, so that I can confirm that case and take up any later
issues.

## 13.1 Issue 4: discontinuity and domain sampling

### Reproduced

On the engine as it was (`3d529ad`):

| Case | Result before the correction |
|---|---|
| `continuousOn` for f = (x − 0.5)/(x − 0.5), edge (0, 0) → (1, 0) | `true`, although f(0.5, 0) is undefined (f = 1 at both ends) |
| (x − 0.25)/(x − 0.25), one cell over [0, 1]² | the cell was drawn |
| 1/(x − 0.5)² on the edge [0, 1] (found while reproducing) | accepted: the values at the ends are equal (4 and 4), with a pole between them |

I also ran the old engine through the new independent check (§13.3). It failed in two ways:
- **Surfaces:** it drew 11 cell boxes across x = 1/4 for (x − 0.25)/(x − 0.25), at 1, 3 and 7 cells per side. At
  2 and 48 cells per side, a grid point or the cell's centre happens to land on x = 1/4, so those grids were not
  affected.
- **Contours:** it drew 2 contour segments across x = 1/4 for (x − 0.25)·y/(x − 0.25).

### Cause

- An edge whose end values were close was accepted at once.
- Otherwise the test bisected towards the half with the larger change. Next to a pole that is not symmetric, the
  larger change can be on the side away from the pole, so the test followed the wrong half.
- The expression's domain conditions are recorded from the typed expression, but the sampler never used them. It
  saw only values of f, and simplification had made f equal to 1 on both sides of the hole.

### Correction

| What you required | What was done |
|---|---|
| Do not accept an edge on its end values alone; evaluate interior points | Without conditions, `edgeCheck` samples every edge at 16, 64 and then 256 points. It accepts the edge only if the largest change between neighbouring samples shrinks as the samples get closer: across a jump it stays the same, and across a pole it grows |
| Reuse the recorded domain conditions; check them independently of f's simplified value | With conditions (every Calculo 3D expression has them), each cell is tested as a closed box by `domainDecider` (new `enclose.js`). The conditions come from the expression as typed: (x − 0.5)/(x − 0.5) keeps x ≠ 1/2 although its value is 1. f's value is not used |
| Locate excluded boundaries analytically or by reliable, bounded root-finding | **Inside the domain:** interval enclosures of each condition prove that it holds on the whole box. **Meets the excluded set:** shown by a point that violates a condition, or by a quantity that must not be 0 taking both signs (by continuity it is 0, or undefined, between them). **Curves:** where a chord meets the excluded set, the piece continues towards the boundary by up to 30 bisections of the parameter, each step proved by enclosure. A curve now stops within about 10⁻¹¹ of the parameter of a hole (measured: (t, (t − 0.5)/(t − 0.5), 0)), not a whole chord short |
| Adaptive subdivision, without unbounded subdivision; preserve budgets | When an enclosure cannot decide a box, the box is split in half along each axis, at most 4 times (256 pieces in 2D). A shared budget of max(20,000, 12n²) enclosure evaluations applies to each graph. A box that is still undecided is "unresolved" and not drawn. The edge sampling uses at most 333 evaluations per edge. Every measured case is now faster than before (§13.4) |
| Distinguish clipped, excluded, unresolved and sampling limitations | Every cell gets one kind: drawn, excluded (`domainEdge` counts the excluded cells that touch defined values, where the surface stops up to one cell short of the domain's edge), unresolved, clipped (outside the window, or a value that overflowed), or broken (a jump found by sampling, without conditions). Separately, `underResolved` counts drawn cells where an enclosure shows f may go more than 5% of the picture's height beyond the cell's corner values (a narrow peak, a fast oscillation). The surface page states each count in words (`gridNotes` in `devlab.js`) |
| Replace unconditional claims | The claims are now qualified in: `sample.js`, `meshes.js`, the proposal's principles (`../05-vector-calculus-principles.md`), and reports 1, 2, 5 and 12. The pages now say "a cell is drawn only where f is shown to be defined throughout it, but the picture is built from samples, so detail between grid points can be missed" |

The contour-map and tangent-plane pages also pass the domain. The space-curve page passes the curve's conditions.

### Regression examples (`tests/unit/calc-sampling.test.mjs`)

Every test checks the geometry actually generated (the mesh's triangles from `meshes.gridSurface`, contour segments,
and curve chords with their parameters), against the excluded set worked out by hand.

| Example | Grids | Checked |
|---|---|---|
| (x − 0.5)/(x − 0.5), (x − 0.25)/(x − 0.25) | 1, 2, 3, 7, 47, 48 and 64 cells per side, with and without conditions | no triangle touches the excluded line; the single cell over [0, 1]² is excluded |
| 1/(x − 0.5)², 1/(x − 0.4)², 1/\|x − 0.37\| | sampling only | poles between equal or unequal end values are found |
| x²/x², 1/(x − 0.3), 1/(x + 1/3), (x − 1/7)/(x − 1/7) | 47 and 48 | no triangle touches the excluded line; at least one column excluded |
| tan(x) | 47 and 48 | no triangle touches x = ±π/2 |
| ln(x − y) | 47 and 48 | every vertex has x > y (the region is convex, so every triangle lies in it) |
| √(x² + y² − 1) | 47 and 48 | no triangle enters the open unit disc |
| Excluded interior curves: 1/(x² + y² − 2), 1/(y − x²) | 48 | no triangle meets the circle or the parabola |
| Small components: √(0.01 − (x − 0.31)² − (y − 0.27)²) | 48 (too coarse: nothing drawn, and the page says why), 64 on [0, 1]² | every triangle within the disc |
| Disconnected components: √(sin 3x · sin 3y) | 48 | every triangle within one square of the checkerboard |
| Steep but continuous: atan(200(x − 0.3)), atan(50x), e^(3x), x⁹ | 48 | every cell drawn, with and without conditions |
| Narrow peak exp(−2000((x − 0.31)² + (y − 0.27)²)), oscillation sin(40x) | 48 | drawn in full; the peak's cells and every sin(40x) cell flagged as possibly under-resolved; sin 5x cos 5y, x² − y², 4 − x² − y² not flagged |
| Budget | 1/(x² − 2x + 2) at 4 cells per side | decided by splitting; with no budget, left unresolved, not guessed |
| Enclosures | 8 expressions, 2,400 random boxes, 48,000 points | every defined value inside its enclosure |
| Curves | (t, (t − 0.5)/(t − 0.5), 0), (t, tan t, 0), (t, ln t, 0), the helix | no chord spans an excluded parameter; the gap at t = 1/2 is narrower than 10⁻⁶ |

## 13.2 Issue 5: contour refinement

### Reproduced

For x³⁰ on [0, 1]², the old refinement left vertices far from their level curves on coarse grids:

| Cells per side | Level | Worst \|f − c\| at a vertex |
|---|---|---|
| 1 | 0.001 | 1.0 × 10⁻³ |
| 1 | 0.1 | 0.222 |
| 2 | 0.1 | 0.223 |
| 4 | 0.001 | 1.98 × 10⁻² |
| 8 | 0.1 | 0.223 |

The new independent check found 102 such vertices in the old engine's output.

### Cause

- False position on a very convex function keeps one end of the bracket fixed, so the bracket shrinks only slowly.
- After 40 steps the old code returned the midpoint of the remaining bracket without checking it.
- It could also return a point where f was undefined.

### Correction

`crossing()` in `sample.js` now works as follows:
- **Method:** Illinois-modified false position, with a bisection step whenever the bracket has not halved over two
  steps, and at most 100 evaluations.
- **Acceptance:** a result is accepted only if |f − c| ≤ 10⁻⁹ · max(1, |c|) there. Otherwise its bracket must be at
  most 10⁻¹² · max(1, edge length) long; f is continuous on a drawn cell, so a crossing then lies within that distance.
- **Refusal:** otherwise it returns nothing. The crossing is counted as unresolved and its segment is not drawn. The
  contour page states how many.
- **Undefined points:** a point where f is undefined is never returned.
- **Shared edges:** each edge's crossing is computed once per level, so neighbouring cells share the same vertex.

**Evidence:**
- **Unit test:** x³⁰ at 1, 2, 3, 4, 5, 8, 16 and 32 cells per side and six levels (10⁻⁶ to 0.999); every vertex
  meets the tolerance, with no unresolved crossings.
- **Independent check:** 1,096 contour vertices across 44 cases, every one with |f − c| ≤ 10⁻⁹ at 40 digits.

## 13.3 The independent check now examines the geometry

`tools/verify/calc3a0_geometry.py` is new and shares no code with the engine.

**Domain conditions:** it derives each expression's conditions itself, from the expression as typed (SymPy without
automatic simplification, decimals read exactly).

**Tests on what is drawn** (mpmath's interval arithmetic, outward rounding):
- **Surface triangles:** every box covered by a drawn triangle, in the float32 coordinates sent to the graphics card.
- **Excluded cells:** every cell the engine calls excluded.
- **Contours:** every contour vertex and segment.
- **Curve chords:** every chord's parameter interval.

| Area (35 surfaces, 44 contour cases, 7 curves) | Checks | Failures |
|---|---|---|
| Drawn triangles lie inside the domain as typed | 45,567 boxes | 0 |
| Cells called excluded meet the excluded set | 15,724 cells | 0 |
| Contour vertices on their level curves (≤ 10⁻⁹) | 1,096 | 0 |
| Contour segments inside the domain | 8 | 0 |
| Curve chords inside the domain | 969 | 0 |
| Boxes the checker could not decide | 0 | (would be reported as skipped, never as passed) |

**The same checker on the engine as it was:** 115 failures. These are the 11 surface boxes and 2 contour segments
across x = 1/4, and the 102 contour vertices of x³⁰ (§13.1, §13.2).

**Four new planted errors, all caught:**
- the reported cell drawn over [0, 1]²;
- a cell of a function defined everywhere called excluded;
- the old refinement's unchecked x³⁰ vertex;
- two pieces of (t, tan t) joined across the pole.

The checker now catches 16 of 16 planted errors.

## 13.4 Cost

The cost of sampling is the median of 9 runs, in Node on the same machine, before and after the correction:

| Case | Cells per side | Before (ms) | After (ms) |
|---|---|---|---|
| sin x cos y | 48 / 16 / 64 | 3.6 / 0.3 / 5.2 | 2.1 / 0.1 / 1.3 |
| 1/(x² + y²) | 48 / 16 / 64 | 2.9 / 0.2 / 3.0 | 2.1 / 0.1 / 1.6 |
| ln(x − y) | 48 / 16 / 64 | 2.5 / 0.2 / 4.1 | 1.2 / 0.2 / 1.6 |
| √(9 − x² − y²) | 48 / 16 / 64 | 3.5 / 0.4 / 5.6 | 2.0 / 0.2 / 3.3 |
| tan x | 48 / 16 / 64 | 2.7 / 0.2 / 4.5 | 1.1 / 0.1 / 1.8 |
| Two peaks and a saddle (contour preset) | 48 / 16 / 64 | 6.1 / 0.9 / 9.8 | 3.6 / 0.4 / 5.8 |
| Its contours, 21 levels | 64 | 9.0 | 7.4 |
| Trefoil curve | — | 2.9 | 0.8 |
| (t, tan t, 0) | — | 3.6 | 3.4 |

It is faster because a cell whose conditions are proved needs no sampled continuity test: every supported function
is continuous on its domain. Sampling runs when an expression changes, not on every frame, so frame times
(report 7) are unaffected. The reference pages' browser tests pass.

## 13.5 What is still not guaranteed

- **Enclosure reliability.** The JavaScript enclosures widen every bound by a relative 2⁻⁴⁶, because JavaScript's
  Math functions are accurate but not guaranteed to be correctly rounded. They are reliable in practice, not a
  formal proof. The independent check uses exact outward rounding.
- **Edges of the domain.**
  - A cell that touches the edge of the domain is not drawn, so the surface stops up to one cell short of it
    (`domainEdge`).
  - A cell that touches a boundary it never crosses cannot be decided by enclosures, so it is unresolved and not
    drawn. Examples: √(x² + y² − 1) leaves 8 such cells at 48 cells per side, and √(sin 3x · sin 3y) leaves 86.
  - Drawing to the exact boundary would need cells fitted to it. That is a 3A question.
- **Small components.** A component of the domain smaller than a cell is not drawn. The page says so and suggests a
  finer mesh.
- **Detail between grid points.** A narrow peak or a fast oscillation can still be misrepresented. The
  `underResolved` count says where: it flags every drawn cell where f goes more than 5% of the picture's height
  beyond the corner values (as far as enclosures are reliable). It may also flag cells that are fine, and it does not
  flag detail that stays within the corner values.
- **Plain functions without conditions** (used only in tests, never in the pages):
  - Sampling can miss an undefined point or a jump narrower than 1/256 of an edge.
  - A continuous function steeper than that resolution, or with a root of order 8 or more, can be taken for a jump.
    It is then left out, not bridged.
- **Vector fields** are values at single points. An arrow bridges nothing, and no arrow is drawn where the field is
  undefined.
- **Coverage.** The independent check covers the listed cases, not every expression.
