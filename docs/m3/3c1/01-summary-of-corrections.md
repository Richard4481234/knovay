# 1. Summary of corrections

Everything below is on the branch `knovay-3/3c-integrals`, release candidate `fcce37d`. Nothing is merged or deployed.
Your decisions from the 3C.1 brief (§1) are applied as written: the new Calculo 3D introduction stands; C6 is not
marked as a flagship and no badge system was added; the Linearia link uses your wording; Genz–Malik stays; the
performance exceptions were given one bounded pass (§3 of this package) and are left for your decision after the
device test.

## 1.1 Estimates, interval bounds and what is proved (brief §2A)

**Is the browser-function assumption guaranteed?** No. ECMAScript requires +, −, × and ÷ to be correctly rounded, but
it leaves the accuracy of Math.exp, Math.sin, Math.log and the other transcendental functions to each implementation
("implementation-approximated"); no accuracy is promised. The interval arithmetic (`enclose.js`) treats every built-in
function result, square roots included, the same conservative way: it widens it by 2⁻⁴⁶ relative (64 units in the
last place) plus a tiny absolute amount. A bound is therefore rigorous only if the browser's functions are at least
that accurate. Common browsers are far more accurate, but that is an observation, not a guarantee.

What changed:

| Before (3C) | After (3C.1) |
|---|---|
| "Certified bound" | **"Interval bound"**, with the sentence: rigorous only if the browser's built-in functions are accurate to within 64 units in the last digit; JavaScript does not guarantee that |
| A bound shown the same way whatever had been checked | **"Conditional interval bound"** when any condition the bound relies on (the region's bounds, the integrand's domain) was checked only at sample points in thin cells; the page names which condition |
| A region "checked" | Each condition says how it was established: **proved exactly** (rational arithmetic, Bernstein coefficients), **proved with interval arithmetic** (under the assumption above), or **checked at sample points only** |
| An exact result for any polynomial input | Still exact, now described as "the iterated integral as written was computed in exact arithmetic", with a separate line saying how it was established that the bounds describe a region |

The word "certified" no longer appears on any page. The verification fails if it does (96 checks in 15 groups), and a
planted error that puts it back is caught.

**Could sample-validated input receive an unjustified certified result?** Yes, in 3C. Two ways were found:

1. A region whose edge cells were only sampled still received a "certified" bound, although the bound relied on the
   sampled conditions. Now that bound is labelled conditional (above).
2. A narrow invalid region between the samples could pass. A dip of depth 10⁻¹⁰ below zero in a bound was accepted as
   rounding (the tolerance was 10⁻⁹). Now:
   - the tolerance is 10⁻¹²;
   - polynomial conditions are first tried exactly with Bernstein coefficients (`bernstein.js`): a proof or a
     refutation in rational arithmetic, without rounding;
   - in the finest edge cells, after the samples, a projected gradient descent from the worst sample looks for a dip,
     and a dip found becomes a witness (the integral is refused, with the point);
   - a condition "≠ 0" that changes sign is located by bisection, so the witness is a real point where it fails.

**Exact engine and validity.** The exact engine is unchanged. Its result is exact for the iterated integral as typed.
Whether those bounds describe a region (lower ≤ upper, the bounds defined) is reported separately, with how it was
established. An exact value can therefore sit beside "checked at sample points only" for the region, and the page says
so.

**Adversarial tests added** (22 integrals, all checked against mpmath or exact values by the independent verification):

- narrow singularities: a singular point on the sample grid and one between samples; a near-singular spike; a
  logarithmic spike;
- narrow invalid regions: discs of radius 10⁻³ and 10⁻⁵, a thin strip, a narrow invalid ball in 3D; tan across its pole
  (all refused, each with a verified witness);
- transcendental enclosures: exp(sin 10x) cos y, atan(20(x − y)), tan near its pole, asin reaching its edge;
- near-zero integrals and cancellation (two each);
- extreme scales: 10¹⁵⁰ and 10⁻¹⁵⁰ times an integrand; squares of side 10⁻⁶ and 10⁶.

Results: no confident wrong answer. Two are unresolved by design (fast oscillation: sin 50x cos 50y, and
atan(20(x − y)) at the page's tolerance); every refusal's witness was checked to be a point where the integrand or bound
really fails. Also new:

- 15 test regions, each reporting its validity level;
- 47 polynomial sign questions for the Bernstein test: 29 proved, 3 refuted, 15 left undecided within the budget,
  none wrong. Each proof is checked by an independent Bernstein computation in SymPy and on an exact grid, and each
  refutation by an exact negative value;
- exact zeros kept exact in the interval arithmetic, so a disc's √(1 − x²) at x = ±1 is now proved valid, not sampled.

## 1.2 The Linearia link (brief §2B)

Applied to `content/linear-algebra/determinants-volume.html` with your wording, verbatim, linking to the existing
destination `/calculo-3d/jacobian-transformations/`. A content test checks that the Linearia page equals Knovay 2.2's
with exactly this paragraph added, once. The patch is `docs/m3/3c/linearia-link.patch` (regenerated). It is part of the
release candidate, not published separately.

## 1.3 Jacobian classification (brief §2C)

| What the page can now say | When |
|---|---|
| det J > 0 (or < 0) on D, **proved exactly** / **proved with interval arithmetic** | Bernstein coefficients, or interval arithmetic |
| **Orientation change detected**: det J is negative at one point and positive at another (computed exactly at rational points beside them, where possible) | Both signs found. The page adds: T is not one-to-one on D, because a continuously differentiable one-to-one map of a rectangle keeps one orientation. It does **not** say "fold" |
| "Here T folds the square along v = 0" | Only for the example (u, v²), where the fold is established |
| det J ≥ 0 and reaches 0: **singular points**, with whether "≥ 0" was proved or sampled | One sign with zeros |
| **Numerically detected overlap**: two points of D with the same image, refined by Newton's method: "a numerical result, not a proof" | The overlap search |
| No overlap found: "evidence that T is one-to-one on D, not a proof" | Typed maps |
| A written proof of one-to-one (or of covering twice) | Examples only, each with its own proof text |

- ∬ |det J| replaces |det J| by ±det J only where the sign is proved. Otherwise the absolute value stays.
- The multiplicity statement (∬_D |det J| counts each point of T(D) once per preimage) is now stated with its hypothesis
  (T continuously differentiable; the area formula).
- The investigations were renamed "Change the orientation" and "Singular, without an orientation change". Their ids are
  unchanged, so saved progress is kept.

## 1.4 Improper integrals (brief §2D)

Still not evaluated. The refusal now reads: "…so this is an improper integral. Improper integrals can converge or
diverge; this page does not evaluate them, so no value is given. That says nothing about whether this one has a
value." An integrand that may be unbounded near the edge is described as possibly improper ("it might still converge").
Seven examples were added to the verification (convergent, divergent, removable). SymPy classifies each, and the
check confirms that the page refuses each one with the neutral wording.

## 1.5 Same-region evidence and Fubini (brief §2E)

- C2's examples carry written proofs that the two descriptions are the same region (or, for the swapped letters, a
  counterexample point, (1/2, 3/8), checked exactly by the verification). For typed regions the page says "No
  difference found … evidence … not a proof".
- C4's examples carry a written proof that each order describes the same solid ("Why these are the same solid").
- C2's Fubini box keeps three things apart: the theorem, its hypotheses, and what was computed. For the counterexample
  it shows why the hypotheses fail: ∬ |f| = ∞, via polar coordinates, and the verification checks that.

## 1.6 Visual improvements (brief §4; no redesign)

| Asked for | Done |
|---|---|
| Selected polar and spherical cells | C3: the selected cell has a stronger orange fill and a white halo on both maps. C5: the volume element is brighter, outlined by dark edges, and labelled "dV" on top of the drawing, and the solid is a little more transparent, so the element shows through it |
| C7's centroid and centre of mass | A larger orange disc for the centre of mass and a blue ring for the centroid, each labelled in its colour; one label "centre of mass = centroid" when they coincide. The description and conventions name the colours |
| C6's corresponding regions | T(D) is filled in D's colour, one translucent piece per grid cell, so a part covered twice is darker; D has its edge drawn; the square and its image have halos |
| Readability of results and errors | The notes under a result are a list, each led by its term in bold ("Exact:", "Interval bound:", "Conditional:"); the value is set in bold. On narrow screens a result goes under its name, so the explanation has the full width (`screenshots/13-c2-conditional-bound-mobile.jpg`) |
| Modified scales disclosed | When heights are drawn at another scale (C1, C2, C3), a badge on the drawing says "Heights × 1/4 (drawing only)", and the notes add "the numbers are not scaled". Screen readers get it from the description and the notes, not from the badge |
| Link from unresolved Cartesian spheres | An unresolved Cartesian integral with square-root bounds in x², y² or z² shows a note: in spherical or cylindrical coordinates (C5) or polar coordinates (C3) the bounds are constants, with a link (C2, C4, C7) |

## 1.7 Accessibility changes (brief §5; details in `06-accessibility.md`)

- The status line during a calculation is no longer a live region. "Still calculating" (after 1.5 s), cancellation and
  failure are announced once each.
- When Cancel disappears while focused, the focus moves to the status line instead of being lost.
- C6 no longer re-announces the sign of det J when only f or the point changes.

## 1.8 Other corrections found during 3C.1

- A coefficient of 10¹⁵⁰ crashed the exact engine (a rational power limit); it now falls back to the numerical method.
- C6 used det J where |det J| was meant when "det J ≥ 0" had only been sampled; fixed by the rule in §1.3.
- The C6 sign and overlap search moved to the worker (§3), with the verification taking them from the same worker job
  and checking that they equal the direct computation (a new planted error checks this check).
- A unit test failed under CPU load (the timing-sensitive failure seen once in 3C): the search speed test measured
  wall-clock time with a 25% margin. It now measures CPU time (§5).
- A Linearia browser test raced its page's start-up (3 failures in 40 runs here); its poll is now guarded (§5).
