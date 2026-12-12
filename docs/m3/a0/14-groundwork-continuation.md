# 14. Groundwork continuation: brief parts 1 and 2 (sections 5–13)

**Status:**
- **3A.0 branch:** `knovay-3/3a0-groundwork`; CI passed (§14.7).
- **About maintenance:** its own branch from production, `knovay-2.3/about-maintenance` (§14.9).
- **Not done:** nothing merged or deployed; no Firestore rules, DNS, advertising, licensing or attribution changed.
- **Blocker:** part 3 (the eight explorers) has **not** been started. The physical-device rendering decision is still
  pending (§14.8), and your brief makes it the gate.

## 14.1 Commits and rollback references

| What | Where |
|---|---|
| Production (Knovay 2.2) | `main` at `bdd0fd3`, unchanged. Its rollback: `git revert -m 1 bdd0fd3` returns to 2.1 (`b77c1e7`) |
| 3A.0 as first reviewed | `3d529ad` |
| 3A.0 corrected checkpoint (report 13, approved) | `6ebe0ff`, preserved in the branch history |
| Section 5, original contour case; sections 6 and 7, quadrature and orientation | `4171aaf` |
| Section 8, derivative existence | `e602853` |
| Section 9, Canvas fallback | `6b3bc5b` |
| Section 10, device test page | `54e324b` |
| These reports | the branch head (see the package's `git/commits.txt`) |
| About maintenance (separate) | `knovay-2.3/about-maintenance`: `0414213` (About page), `0b4587c` (technology page), on `bdd0fd3` |

Every commit on the 3A.0 branch can be reverted on its own. None touches Linearia's 28 generated pages, which are
still pinned by test, or its progress record.

## 14.2 Section 5: the original contour regression

**Your exact case:** f(x, y) = x³⁰ on [0, 1]², one cell, level 0.01.

| | Vertices | Error against 0.01^(1/30) | Residual f − c | How accepted |
|---|---|---|---|---|
| Old engine (`3d529ad`) | x = 0.6655141207 at y = 0 and y = 1 | −0.192 | −9.995 × 10⁻³ | not checked (the midpoint after 40 steps) |
| Corrected | x = 0.8576958985908941 at y = 0 and y = 1 | 7.4 × 10⁻¹⁸ (40-digit reference) | 2.6 × 10⁻¹⁸ | by residual, with a crossing certified within 1.1 × 10⁻¹⁶ of the vertex; 19 evaluations |

This case is now in the unit tests (`calc-sampling.test.mjs`) and in the independent check, as its own regression.

**Further changes to `crossing()` and `contours()`:**
- **Acceptance by residual** now needs |f − c| ≤ 10⁻⁹ · max(1, |c|) and a bracket of at most 10⁻⁹ of the edge. A
  small residual alone does not pin the position where f is flat: (x − 0.5)⁹ is below 10⁻⁹ as far as 0.1 from its
  root. Test: the vertex lies within its bracket of 0.5, on three edges.
- **Acceptance by bracket** needs a bracket of at most 10⁻¹² of the edge. The residual may then be large where f is
  steep. Test: atan(10⁸(x − 0.3)) = 0.5, where a 10⁻⁹ residual cannot be reached in floating point.
- **Counting:** each vertex reports how it was accepted: endpoint, exact, residual or bracket. The independent check
  counts 7 bracket acceptances, all on the steep case, and confirms a sign change within 2 × 10⁻¹² of each.
- **Iteration limit:** at most 100 evaluations. A false-position step that does not halve the bracket is followed at
  once by a bisection, so each halving costs at most two evaluations. The old safeguard bisected too rarely: the flat
  case needed 110 evaluations.
- **Other cases, each tested:**
  - the bracket always keeps its sign change;
  - undefined points are refused;
  - unresolved crossings are counted once per edge;
  - shared-edge vertices are reused;
  - degenerate segments (a curve touching a corner) are dropped and counted;
  - plateaus (f = c on a whole cell) are reported, and the contour page no longer says "f does not take this value";
  - roots exactly at a corner are found;
  - saddle cells are resolved by the centre value.
- **Vertices are not the curve.** Straight chords between accurate vertices are not the level curve. The independent
  check reports, as information, the worst |f − c| at a segment midpoint: 0.278 relative, on the one-cell saddle. The
  code and the reports say so.
- **The rendered gap around an excluded line is whole cells wide.** For (x − 0.25)/(x − 0.25) on [−3, 3]:
  - at 48 cells per side, x = 1/4 lies on a grid line, so the gap is two cells (0.25) wide;
  - at 47 cells per side, it is one cell (0.128) wide.

  The mathematical exclusion is a line of width zero. The pages say that a cell is drawn only where f is shown to be
  defined throughout it.
- **float32 does not close the gaps.** Checked on the triangles exactly as drawn (float32), both in a unit test and
  in the independent check (45,567 boxes).
- **Qualified language** for the JavaScript enclosures and for finite sampling stays, as in report 13 §13.5.

## 14.3 Section 6: numerical quadrature

**The original example:** ∫₀¹ exp(−(x − 0.12345)²/10⁻⁸) dx = √(π · 10⁻⁸) ≈ 1.7724538509055 × 10⁻⁴ (the whole peak lies
inside [0, 1]).

| Method | Result | Estimated error | Evaluations |
|---|---|---|---|
| Plain sampling (unchanged, reproduced) | ≈ 0, **missed** | 10⁻¹⁵ | 15 |
| Breakpoint at 0.12345, pieces graded towards it | 1.77245385090552 × 10⁻⁴ | 5.8 × 10⁻¹⁴ | 750 |
| Breakpoint at 0.1234, half a peak-width away | 1.77245385090557 × 10⁻⁴ | 2.1 × 10⁻¹³ | 750 |
| Breakpoint in the wrong place (0.5) | missed | — | 750 |
| 1,000 initial pieces | 1.77245385090565 × 10⁻⁴ | 4.2 × 10⁻¹¹ | 15,090 |
| The typed expression, with `integrate()` | 1.77245385105763 × 10⁻⁴; enclosure [1.9 × 10⁻⁵, 3.8 × 10⁻⁴] | 1.5 × 10⁻¹¹ | 405 |

**What changed:**
- **Every quadrature result reports its sample gap**, the widest distance between samples: 0.104 for the plain case.
  `describe()` then says that a feature narrower than that could be missed.
- **A zero is never claimed.** An estimate that cannot be told from 0 is described as "0 within its estimated error
  but not shown to be exactly 0".
- **Breakpoints and initial subdivisions** are supported. Pieces are graded geometrically towards each breakpoint,
  because Gauss–Kronrod never samples the ends of a piece. Without grading, a breakpoint at the peak still missed it.
- **`integrate()` for typed expressions** works in three steps:
  1. It checks the domain on the closed interval with the expression's own conditions.
  2. If the integrand is defined throughout (every supported function is continuous on its domain), the integral is
     proper. It is computed by Gauss–Kronrod, and interval enclosures look for gross misses, which found the peak by
     themselves.
  3. Otherwise the integral is improper, or does not exist. It is never computed as an ordinary integral. A power of
     the variable alone goes to the exact power integral; anything else is unresolved, with its reason.
- **Estimate versus bound.** The result keeps the error estimate (kind "estimate") apart from an enclosure of the
  integral (a bound, as reliable as the enclosures). The independent check confirms that every enclosure contains
  mpmath's value: 15 of 15.

**Limits** (in the code and here; no promise to find arbitrary narrow peaks):
- Enclosures over-estimate. To stay usable, a piece is suspected only when its enclosure goes beyond its samples by
  more than 4 times their spread and by more than 5% of the largest value seen.
- A peak 1% of the height of its background is missed. This is tested, and the result reports its sample gap.
- Arc length now goes through `integrate()` as well. A curve whose speed is unbounded at an end, such as (t, √t) at 0,
  is reported as improper and not computed. Before, it was quietly given a number.

Not built, as your brief directs: multidimensional integration (Milestone 3C).

## 14.4 Section 7: reversed integration bounds

| Case | Before | After |
|---|---|---|
| ∫₀¹ e^(10x) dx | 2202.5465794806714, estimate 2.7 × 10⁻⁹ | the same |
| ∫₁⁰ e^(10x) dx | **unresolved** ("the interval could not be divided further") | −2202.5465794806714, estimate 2.7 × 10⁻⁹ |
| ∫₁⁰ −e^(10x) dx | unresolved | +2202.5465794806714 |
| ∫₂² sin x dx | approximately 0 | exactly 0 |
| ∫₀⁰ dx/x | approximately 0 | undefined: 1/x is not defined at the only point |
| ∫₃⁰ x² dx (exact) | undefined ("the interval must have a < b") | −9 |
| ∫₁⁰ x^(−1/2) dx (exact) | undefined | −2 |
| ∫₁⁰ dx/x (exact) | undefined | divergent |
| Length of the helix from t = 4π down to 0 | undefined | √17·π ≈ 12.953 (a length is not oriented) |

**What changed:**
- The bounds are normalised before subdivision and the sign is restored afterwards. Error estimates stay non-negative,
  and enclosures are reversed with the value.
- **Tested:**
  - positive and negative integrands, both orientations;
  - equal endpoints;
  - a case that needs subdivision (3 pieces);
  - exact power integrals, both orientations;
  - lengths, which are not oriented.
- **Independent check:** the sign follows the orientation in 14 of 14 cases; reversed and equal-endpoint power
  integrals agree with SymPy's oriented integrals.

## 14.5 Section 8: derivative existence versus the derivative formula

`derivativeAt()` (new `diffat.js`) gives one of five answers:
- **function undefined:** f is not defined at the point.
- **exists:** by the formula, a conservative identity, a proved rule, or term by term.
- **one-sided:** at the edge of the domain.
- **proved not to exist.**
- **not decided.**

A formula that does not apply proves nothing, and is never read as "does not exist". The identities keep f's
original conditions, so its domain is preserved.

| Function, at x = 0 | Formula applies? | Answer | How |
|---|---|---|---|
| √(x⁴) | no (needs x ≠ 0) | exists, 0 | identity √(u²ᵐ) = \|u\|ᵐ, then \|u\|²ᵏ = u²ᵏ: f = x² |
| \|x\| | no | proved not to exist | one-sided derivatives +1 and −1 |
| \|x\|^(3/2) | no | exists, 0 | rule: \|u\|^p with p > 1 at a zero of a differentiable u |
| √x | no | proved not to exist | the difference quotient grows without bound from inside the domain |
| x^(3/2) | yes | one-sided, 0 | the formula, at the edge of the domain |
| ∛x | no | proved not to exist | vertical tangent |
| ∛(x³) | no | exists, 1 | identity (uⁿ)^(1/n) = u for odd n |
| x·\|x\| | no | **not decided** | no rule applies; the derivative is in fact 0 |
| 1/x | — | function undefined | |
| \|x\| + y, at (0, 1/2), ∂/∂x | no | proved not to exist | term by term: one term has none, the other has one |

**On the pages:**
- The surface and derivatives pages show partial derivatives by existence.
- The derivatives page has a live table of these cases.
- The Hessian says "not decided" where a first-derivative formula does not apply.
- **The tangent-plane page draws a plane only when f is shown to be differentiable:** both partial derivative formulas
  must apply on a whole neighbourhood of P, so the partial derivatives are continuous there. Otherwise it says which
  of three things holds:
  - f is undefined at P;
  - a partial derivative does not exist;
  - differentiability is not decided.

  It also says that partial derivatives existing at a point do not make a function differentiable. A browser test
  covers |x| + y and √(x⁴) + y.

**Independent check from the definition:** SymPy takes the one-sided limits of the difference quotient, only on the
sides where the expression as typed is defined. **28 of 28 claims agree:**
- 10 that exist, with exact values;
- 13 that do not exist;
- 3 where the function is undefined;
- 2 that are one-sided.

**Not decided by the engine,** counted separately (the definition's verdict in brackets):
- x·|x| at 0 (exists);
- √(x² + y²) at the origin (does not exist);
- e^|x| at 0 (does not exist);
- |x| + |2x| at 0 (does not exist).

A floating-point coordinate makes the evaluation approximate, so these rules then decline rather than decide on
approximate evidence. The pages pass exact coordinates.

Deferred to 3A, as your brief says: partial versus directional derivatives, differentiability and continuity as
explorer content.

## 14.6 Independent verification: totals

The independent check is run by `npm run verify:calc3a0` and the CI job "Calculo 3D mathematical verification". It
uses seed 20261212, SymPy 1.14.0 and mpmath 1.3.0, and takes about 2 minutes 15 seconds with the planted errors.

| Kind | Count | Failures |
|---|---|---|
| Exact (symbolic, exact rational, or mpmath interval arithmetic) | 66,417 | 0 |
| Floating point (40 digits, with a stated tolerance) | 101 | 0 |
| Heuristic, checked as such (a missed peak must report a sample gap wider than the peak) | 1 (inside the exact count) | 0 |
| Information only (the chord deviation of contour segments) | 1 note | — |
| Unresolved by the engine, no claim to check (derivative existence) | 4 | — |
| Skipped, with reasons (undecided domain samples, the xʸ convention, one refused expression) | 26 | — |
| Planted errors | 22, all caught | — |

The six new planted errors cover the new checks:
- an unchecked contour vertex;
- a sign lost on reversal;
- an enclosure that misses the integral;
- a missed peak without its gap;
- a reversed power integral;
- two existence claims (|x| at 0 said to exist; √(x⁴) said not to, because its formula fails).

No numerical test suite is a proof for all expressions. These checks cover the listed cases.

## 14.7 Automated tests on the branch

| Suite | Result |
|---|---|
| Unit and content (`npm test`) | 236 passed, 0 failed |
| Browser, all projects (desktop, tablet, mobile), on `6b3bc5b` | 371 passed, 0 failed, 418 skipped (tests limited to one project by design) |
| Device page browser test, after `54e324b` | passed |
| CI on `6b3bc5b` | all five jobs passed |
| Site checks: registry, generated files, secrets, navigation | 0 warnings, up to date, 0 findings, 0 problems |

## 14.8 Section 9: the Canvas 2D fallback

**Where the time went.** Turning a surface page without WebGL spent most of its frame filling triangles at pixel
ratio 2, each one filled and then stroked to hide seams. That time does not show up as JavaScript time. Curves and
arrows were drawn as hundreds of small tubes and cones.

**What changed** (Canvas 2D only: the WebGL backends and the five-function backend interface are unchanged):
- **Less work per frame:** colours are cached, primitives are sorted through typed arrays, and runs of one style are
  drawn as one path.
- **Seams:** opaque triangles are grown by 0.4 px instead of being stroked.
- **While turning:** the view is drawn at half the pixel ratio, and drawn again in full 200 ms after it stops. The
  hint travels in the view matrix.
- **Contour lines** on the surface are drawn over it in one pass. **Disclosed on the page:** lines behind a hill
  show through. The floor copy stays depth-sorted.
- **Curves** are drawn as lines in runs sorted by depth, each with a white edge, so the strand in front shows at a
  crossing. Frame arrows are lines.
- **Field arrows** are lines, with the same lengths, directions and colours. The page says so.
- **Readouts:** no mathematical readout changes.

**Measured** in this workspace (software rasterisation, CPU slowed 4×, pixel ratio 2, the same profile before and
after, in one session; before = `e602853`; data in `fallback-v2-results.json`):

| Page | JS, the 3A.0 method (median / p95), before → after | JS while turning | Frame interval while turning | One settled frame, JS | Settled frame, to paint |
|---|---|---|---|---|---|
| Surface | 5.4 / 9.7 → 2.1 / 9.1 | 2.2 → 2.5 | 35.4 → 16.6 | 9.0 → 8.8 | 36.5 → 21.1 |
| Tangent plane | 6.4 / 12.9 → 4.2 / 10.2 | 5.9 → 5.1 | 43.3 → 16.7 | 8.8 → 8.0 | 42.2 → 25.0 |
| Contour map | 11.1 / 16.0 → 6.5 / 15.0 | 10.3 → 6.6 | 59.7 → 18.1 | 14.3 → 9.9 | 54.9 → 31.3 |
| Space curve | 12.1 / 16.7 → 0.7 / 4.4 | 11.8 → 0.4 | 54.9 → 16.7 | 16.8 → 2.0 | 58.5 → 10.8 |
| Vector field | 8.9 / 16.7 → 0.3 / 4.8 | 8.3 → 0.4 | 72.5 → 16.6 | 13.0 → 2.1 | 74.4 → 13.8 |

(All times are in ms. The 3A.0 report's medians were 6.0, 8.3, 13.1, 13.4 and 9.2. Today's "before" is lower,
because measurements vary between sessions, which is why both sides were measured together.)

**Still short of target:**
- The one full-resolution frame drawn when a surface page settles takes 8.0–9.9 ms of JavaScript, partly because the
  canvas switches its resolution back.
- p95 JavaScript on the contour map is 15 ms.

None of this is a device measurement, and JavaScript time is not frame rate.

## 14.9 Section 10: physical-device testing and the rendering decision (pending: the blocker)

**No physical-device results have been received, and none are claimed.** OGL stays provisionally approved, not
finally selected. Both comparison backends remain. Nothing is removed until devices decide.

The device page and the local preview remain. Changes to the page:
- It now classifies graphics, with its uncertainty: hardware acceleration, likely hardware (the browser hides the
  renderer's name), software rendering, WebGL failed to start (a driver or browser failure, with its message), or
  unavailable (the browser, the device or the host).
- It now measures a drag step and five create-draw-destroy cycles (with heap growth where reported).
- Its Canvas rows now draw as the pages draw without WebGL.

In this workspace it reports "software rendering (llvmpipe)", as it should.

When you send results, I will investigate failures and propose safe reductions. Devices you cannot test will stay
marked untested.

## 14.10 Sections 11–13

- **About page (section 11):** a separate branch and report (`about-maintenance-report.md` in the package). It
  presents two commits for approval: the authorised fix, and a second commit for the technology page, which the new
  scan found. Nothing is deployed.
- **Tags (section 12):** a push of the `knovay-2.1` tag was attempted once from this session and was blocked by its
  permissions. The owner-side commands, with checks, are in `15-owner-tag-commands.md`. No tag was overwritten or
  forced.
- **Still tracked, none resolved (section 13):**
  - production Firestore security; production data security is not verified;
  - Linearia trademark review;
  - founder questionnaire;
  - software licensing;
  - UIL redistribution permission;
  - UIL offline mode;
  - human accessibility testing;
  - human review of the mathematics. The worksheet in `16-human-review-worksheet.md` is ready for a reviewer; no one
    has used it.

## 14.11 What happens next

1. You run the device page on the devices you have and send the copied summaries.
2. I investigate any failures, and we settle the rendering library.
3. Only then, on a new branch, Milestone 3A (brief part 3): the eight explorers A1–A8 and the two activities.
