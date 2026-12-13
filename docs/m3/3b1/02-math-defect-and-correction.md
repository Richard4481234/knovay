# 2. The Lagrange scaling defect and its correction

## 2.1 The defect, reproduced

**Your case.** Extremize f(x, y) = 10⁻¹⁴x subject to g(x, y) = 10⁻¹⁴(x² + y²) = 10⁻¹⁴. This is "x on the unit
circle". The answer is:

- exactly two stationary points, (1, 0) and (−1, 0);
- no singular points of the constraint (∇g = 0 only at the origin, which is not on it);
- largest value 10⁻¹⁴ at (1, 0), smallest −10⁻¹⁴ at (−1, 0).

**What 3B returned.** The delivered solver is kept unchanged as `tools/verify/legacy/optkit-3b.mjs` (the code at
`fdfe4dc`). On this case it returns:

- 169 "solutions", one for every Newton start;
- 121 "singular points", one for every start of the singular-point search.

I reproduced this in this workspace before changing anything.

**The cause: absolute floors, and residuals in mixed units.**

- `newtonLagrange` stopped as soon as |(f_x − λg_x, f_y − λg_y, g − c)| ≤ 10⁻¹²·max(1, s), where s was the largest of
  |∇f|, |∇g| and |g − c| on a grid.
  - The max(1, ·) made the tolerance an absolute 10⁻¹² whenever f and g are small.
  - The single norm mixed two quantities in f's units with one in g's.
  - Here every residual is about 10⁻¹⁴ at the very first iterate, so every start was "converged" where it began.
- `singularNumeric` accepted a point when |∇g| < 10⁻¹³ and |g − c| < 10⁻⁹·max(1, |c|). Both are absolute. With
  g of size 10⁻¹⁴ both hold everywhere.

The same kind of defect was not only a scaling problem. On ordinary, unscaled problems with a degenerate solution
(f = x⁴ + y on x⁴ + y⁴ = 1, f = xy² on y = x², f = cos(xy) on x² − y² = 0), the 3B solver also accepted dozens of
near-duplicate iterates that had not converged. They were listed as separate solutions (report 3, §3.4).

## 2.2 The correction (`assets/kv/calc3d/optkit.js`)

**Newton's method runs until its step is negligible.**

- It stops when the step is below 10⁻¹⁵ of the window in (x, y), and below 10⁻¹⁵ of |λ| + Λ in λ, or after 60 steps.
- It never stops merely because a residual looks small.
- The iteration (Cramer's rule on the 3 × 3 system) is unchanged by scaling the equations. A problem multiplied by a
  and b therefore takes the same steps.

**Every end point is validated before it is displayed**, with three quantities.

1. *Stationarity*, normalised by f's sizes:

   ρs = |∇f − λ∇g| / (|∇f| + |λ|·|∇g| + 10⁻³·F)

   F is the largest |∇f| on a 25 × 25 grid of the window.
2. *Feasibility*, normalised by g's sizes, separately from stationarity:

   ρf = |g − c| / (|∇g|·W + 10⁻³·Gv)

   W is the window's width, and Gv the largest |g − c| on the grid. Where ∇g ≠ 0, ρf is about the distance to the
   curve as a fraction of the window.
3. *The final Newton correction*: in x and y as a fraction of W, and in λ relative to |λ| + Λ, where Λ = F/G is λ's
   own scale on the window.

The window terms in ρs and ρf matter only where the gradients themselves are about 0, for example at λ = 0 on a
critical point of f that lies on the constraint. There, rounding in a quantity that should be 0 is measured against
f's or g's size on the window, not against itself.

**Three outcomes.**

| Status | Condition | What the page shows |
|---|---|---|
| valid | ρs ≤ 10⁻⁹, ρf ≤ 10⁻¹⁰ and both corrections ≤ 10⁻⁹ | a solution; only these take part in the comparison with the search along the curve, in "local maximum / minimum", and in any global claim |
| uncertain | ρs ≤ 10⁻⁵ and ρf ≤ 10⁻⁶, but not all of the above | a row marked "(unconfirmed)" in italics, a dashed marker on the map, "λ?" in the 3D view, and the count in the table's caption. Never a solution |
| rejected | anything else | nothing; counted in the statistics |

**Duplicates.** Two end points are the same solution if they are within 10⁻⁹ of the window. They are also the same if
they are within 10⁻⁶ of it and their λ agree to 10⁻⁶. Two solutions of a constraint far smaller than the window can be
closer than 10⁻⁶·W, but their λ differ: x² + y² = 10⁻¹³ has its two solutions 6·10⁻⁷ apart, and both are kept.

**Curves of solutions.** Where f is constant along a piece of the constraint (f = x on xy = 0, along x = 0), every
point of that piece solves the system, and the Jacobian is singular there.

- Three or more such points chained within 2.5 start-cells of each other are reported once, as a curve, with how many
  points were found on it.
- The curve is always "uncertain": no single point of it can be confirmed.
- 3B listed about 90 separate "solutions" here.

**Singular points.**

- Candidates are the critical points of g from the shared search in `critical.js`. That search was already corrected
  for scale in 3B: it is relative to g's own gradient on the window.
- Each candidate is then tested against g = c with an outward-rounded interval enclosure of g over a small box around
  it. The box's half-width, δ = 4·|Newton correction| + 4ε·max(W, |p|), covers the remaining error in position.
  - *valid*: c lies in that enclosure.
  - *uncertain*: it does not, but |g − c| ≤ 10⁻⁸·Gv. It is too close to decide in floating point whether the point lies
    on the constraint.
  - Otherwise the point is not on the constraint.
- Example: for x² + y² = 10⁻¹³ the origin is reported as an unconfirmed singular point, never as a point of the
  constraint.

**The search along the curve, the rate of λ, and the page.**

- The projection onto g = c used by the independent search stopped when |g − c| ≤ 10⁻¹⁵·max(1, |c|), which is
  absolute. It now stops when its step is below 10⁻¹⁵ of the window, a length that scaling cannot change. A point that
  could not be projected is labelled as such.
- An extreme found along the curve is matched to the nearest solution. The match must be within 10⁻⁵ of the window
  (10⁻³ for a singular point), and within a quarter of the distance to the next solution.
- λ as a rate:
  - `followSolution` stopped when the combined residual was below an absolute 10⁻¹⁴, so for small f and g it never
    moved. It now uses the same Newton and validation, and returns nothing unless the end point is valid.
  - The step in c was 10⁻⁴·max(1, |c|), absolute for small c. It is now 10⁻⁴ of max(|c|, g's typical size / 100).
    The examples' steps are unchanged.
- The page:
  - "∇g = 0 here" was |∇g| < 10⁻⁹; it is now relative to g's largest gradient on the window.
  - The investigations "Parallel gradients" and "What the method misses" also used absolute thresholds. "λ is a rate"
    used max(1, |λ|). All three are now relative.
  - The explorer still accepts typed numbers up to 10⁶ in size: that is the input policy of all explorers. The module
    is checked beyond it (to 10¹⁴).

**Result on your case.** Exactly (−1, 0) with λ = −1/2 (a local minimum, f = −10⁻¹⁴), and (1, 0) with λ = 1/2 (a
local maximum, f = 10⁻¹⁴); no singular points; the two methods agree; λ = 1/2 matches the rate of the optimum. The same
holds, with λ multiplied by a/b, for every factor in the checks (report 3).

## 2.3 The same review in the other mathematics modules

I searched every module for tolerances of the form `10^-k * max(1, |value|)`, absolute comparisons with a residual,
and size-mixed norms. What I found and changed:

| Where | What was wrong | Now | Checked by |
|---|---|---|---|
| B6 (`optkit.extremeSummary`, moved from the page) | ties, "no maximum on the open region" and "the grid beats the candidates" were 10⁻¹²·max(1, \|v\|), 10⁻⁹·max(1, \|v\|) and 10⁻⁶·max(1, \|v\|): for a small f every candidate tied | relative to V, the largest \|value\| on the region | s6, planted |
| B5 `hessianAt` | an eigenvalue counted as 0 below 10⁻⁹·max(1, larger): 10⁻¹⁴(x² − y²) was "inconclusive", not a saddle. The comment already said "of the larger eigenvalue" | relative to the window's Hessian scale (the search's own Hscale) for numerically found points. x⁴ + y⁴ stays inconclusive at an approximate location next to its degenerate minimum | s5, planted |
| B4 `chainPath`, `chainJacobian` | "the chain rule and the direct derivative agree" within 10⁻¹²·max(1, \|value\|): any two small rates agreed | `agreeRel`: within 10⁻¹² of the values and of the sizes of the chain rule's terms | s4, planted |
| B3 page | "∇f · u is NOT D_u f" used the same absolute floor, so the mismatch at a non-differentiable point went undetected for a small f | `agreeRel` | s3, planted |
| B4 implicit slope, projection and investigation | "near the curve" was 10⁻⁹·max(1, \|c\|); the projection onto the curve stopped at \|F − c\| < 10⁻¹³; "level all the way" tested \|rate\| ≤ 10⁻⁶ | relative to \|c\|, \|F\| and \|∇F\|·W; a step length; f's typical slope | unit tests |
| B1 `quotient` | the cancellation flag compared h with max(1, \|f\|), mixing units; the rounding estimate had max(1, \|f\|) | `cancels(v0, v1)`: the two values share more than 7 digits; the rounding estimate uses the values' size | s1, unit test, planted |
| B2 page | the "rounding floor" line of the error-ratio plot used max(1, \|f\|) | the values' own size | (drawing only) |
| `isosurface.js` | a closed bracket counted as a jump when \|f − c\| > 10⁻⁶·max(1, \|c\|): small jumps of a small f were drawn as surface, crossings of a large f were dropped | relative to \|f − c\| at the edge's ends | siso, planted |
| `evaluate.js` `signOf` and float conditions | a constant below 10⁻⁹ (10⁻¹⁴√2), or a condition value below 10⁻¹² at a floating-point point (10⁻¹⁴x at x = 0.5), was "unresolved" | an outward-rounded interval enclosure decides the sign when it excludes 0. A value decided this way is reported only if its own enclosure is narrow (10⁻⁹): 1/(x − 0.1) at x = 0.1000000000001 keeps its sign but not its digits, so it stays unresolved | se, planted, 3A.0 verification (66,425 exact checks, unchanged) |
| `diffkit.rangeOf` | a plot's range below 10⁻⁹ was padded by ±1, so a small f was drawn flat in the 2D plots | relative to the values' size | (drawing only) |

**Reviewed and left as they are, with the reason:**

- `critical.js`: already relative since 3B (Gscale, Hscale).
- `sample.js` `crossing`: its residual tolerance is absolute, but a crossing is never accepted on the residual alone.
  The bracket must also be at most 10⁻⁹ of the edge, so positions are accurate at any scale; only the "how accepted"
  label can change.
- Coordinate conversions (`coords.js`): their tolerances apply to coordinates, which are lengths in the window, not
  function values.
- Positional tolerances in B6 and B7: deduplication, matching, and "on the curve" at W/300. These are lengths in a
  fixed window, so scaling f or g cannot affect them.
- The investigations' pedagogical thresholds, such as "where it bends most" in B5 (|λ₁ − λ₂| > 0.1). These are
  conditions for awarding an investigation on the examples, not mathematical claims.
- The 3D views' z-window has a minimum height (`windowAround`), so a function whose values vary by much less than 0.1
  is drawn flat in 3D. This is a drawing limit, listed in the known limitations. The numbers are unaffected.

## 2.4 What this correction does not claim

- The Lagrange solver is still a search, from 169 starts: a solution between starts can be missed, and the page says
  so.
- "Valid" means the residuals and the last Newton step are small relative to the problem's own scales. It is not a
  proof that an exact solution lies within any stated distance.
- The independent checks (report 3) cover the review case and six other problems, each at 61 combinations of scale
  factors (427 cases), two edge cases, and the earlier 3B cases. They are tests, not a proof for every expression a learner can type.
