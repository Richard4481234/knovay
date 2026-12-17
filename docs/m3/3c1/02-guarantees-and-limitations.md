# 2. Guarantees and limitations

This replaces the meaning of the labels in `docs/m3/3c/02-mathematics.md` §2.3–2.4 where they differ; the rest of
that document still describes the method.

## 2.1 What each label promises

| Label on the page | What it guarantees | What it does not guarantee |
|---|---|---|
| **Exact** | The iterated integral **as written** was computed in exact arithmetic (rationals, √2, √3, π). No rounding anywhere. | That the bounds describe a region. That is reported on its own line: proved exactly, proved with interval arithmetic, or checked at sample points only |
| **Estimate, with an interval bound** | The integral lies in the interval shown, **provided** the browser's built-in functions are accurate to 64 units in the last place, and every condition the bound relies on was proved (exactly or by interval arithmetic). | Anything if the browser's functions are less accurate than that. JavaScript does not promise their accuracy. The estimate itself is not guaranteed to be within its estimated error |
| **Estimate, with a conditional interval bound** | As above, **and** additionally assumes the named condition (for example "that the lower bound for x is below the upper one") in thin cells where it was checked only at sample points | That no narrow failure hides between those samples. The dip search makes one less likely; it does not rule it out |
| **Estimate** | What the method believes: two cubature rules agree, and a uniform refinement confirms it | No bound (the enclosures were not finite everywhere) |
| **Not computed** | The integrand or a bound fails at the point shown, which the verification checks. If the integrand fails, the integral is improper and is not evaluated | Anything about whether an improper integral converges. Some converge, some diverge; the page says neither |
| **Unresolved** | Nothing: no number is given | — |

Words that are evidence and never proof, and are always called so on the pages:

- "No difference found" between two descriptions of a region (C2, typed regions): a test on 14,641 points and the two
  areas.
- "Numerically detected overlap" (C6): two points with the same image, refined by Newton's method.
- "No overlap was found among the images of 32 × 32 cells" (C6).
- "checked at sample points only" (any page): a condition in thin cells.
- The area of T(D) counted once (C6): measured from a 400 × 400 picture.

Proofs that are written in words on the pages are for the examples only: the same-region proofs in C2 and C4, and the
one-to-one, covering-twice and fold statements in C6. A typed region or map never inherits them.

## 2.2 Hypotheses stated with results

- **Fubini (C2).** The theorem, its hypothesis (∬ |f| finite, or f continuous on a bounded region), and the computed
  agreement are three separate lines. For the counterexample the page shows that the hypothesis fails.
- **Change of variables (C6).** It needs T one-to-one and continuously differentiable on D (apart from a set of area
  zero). The multiplicity statement, ∬_D |det J| = area of T(D) with each point counted once per preimage, is the area
  formula for continuously differentiable T.
- **Orientation (C6).** A sign change of det J proves that T is not one-to-one on D: a continuously differentiable
  one-to-one map of a connected open set keeps one orientation. This is the only "not one-to-one" claim the page makes
  for a typed map without an example's proof.

## 2.3 Limitations

**Unresolved by design.** Each case says "unresolved" and gives no number:

- spheres and hemispheres in Cartesian coordinates in 3D (square-root edges on two sides). In 3C.1 the page now points
  to the cylindrical-and-spherical explorer, where the same solid has constant bounds;
- fast oscillation, such as sin 50x · cos 50y on [0, 1]²;
- |det J| for a map that folds along a slanted curve (one of the verification's random maps).

**Undecided sign proofs.** The Bernstein test gives up after its budget (15 of 47 test polynomials). The page then
falls back to interval arithmetic, and then to sampling, and says which was used.

**The numerical assumption.** See §2.1. It is stated on every interval bound.

**Narrow invalid regions.** A failure narrower than the finest cell and missed by both the samples and the dip search
would go undetected. Results that depend on such a check are labelled conditional, never proved. In the adversarial
set, discs of radius 10⁻⁵, a thin strip and a narrow ball were all found and refused.

**Not built:** improper integrals, line and surface integrals (Milestone 3D, proposal in `12-milestone-3d-proposal.md`),
and a proof assistant for typed regions. A typed region's equivalence or injectivity is never proved.

**Measurement.** Every performance figure in this package comes from this workspace's headless Chrome (two cores,
software-rendered WebGL). None is from a phone. Physical-device results are pending (`07-device-testing.md`).

**Assistive technology.** No screen reader was used. Automated checks only (`06-accessibility.md`).

## 2.4 The older figures reconciled

`docs/m3/3c/06-known-limitations.md` §6.4 said the slowest example (C4, the exponential over the tetrahedron) took
"about 3 s in this workspace and about 5 s at 4× CPU". Its own performance report measured 2.85 s at 4× and about
2.5 s at 1×, so the 5 s figure was wrong when written. In 3C.1 the same example takes 0.79 s at 1× and 0.97–1.06 s at 4×
(worst of 3 trials; `03-performance.md`). The difference comes from the 3C.1 mathematics commit, not from the
performance pass, whose before and after figures are the same within noise. Measured directly in the engine, the 3C
commit and the release candidate one after the other (`03-performance.md` §3.7): the tetrahedron's region check took
325 ms in 3C and takes 1 ms now, because its conditions (all polynomials) are proved exactly by Bernstein coefficients
instead of by interval arithmetic over subdivided cells. The page's job checks the region of each of the six orders.
