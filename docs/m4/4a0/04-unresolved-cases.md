# 4A.0 — the unresolved cases, investigated and reconciled

`verify:calc3d` reports **eight** unresolved results. Four are divergence-related, arising from **two** root
causes: a solid's total flux is unresolved whenever one of its faces is, so each root cause is reported twice.

**Nothing was changed to make a case pass.** No budget was raised and no tolerance was weakened.

## Correction to the previous version of this report

The earlier version said there is "no budget at which this resolves". That overstated what was measured. What
was measured is that the default budget and approximately 2.67, 6.67 and 20 times it, all fail to confirm, taking up to 208
seconds. Whether some larger finite budget would succeed was **not** established, and nothing here establishes
it. The claim is withdrawn and replaced by the measurements below.

## The sign reconciliation

The development notes recorded ≈ −π/2 and +π/4; the summary recorded +π/2 and −π/4. **Both are correct, and
they differ by orientation.** They were not labelled, which is the defect.

The cone's slanting side is parameterized r(u, v) = (u cos v, u sin v, u). Its parameterization normal is

```latex
r_u \times r_v = (-u\cos v,\; -u\sin v,\; u)
```

At (u = 1, v = 0) that is (−1, 0, 1): its radial part points **towards** the axis, so the parameterization
normal points **inward**. The face therefore carries `reversed: true`, and the outward flux the divergence
theorem needs is the negative of the parameterization integral.

| Field | Parameterization integral | Outward flux (what the engine reports) |
|---|---|---|
| F = (x², y², z²) | **+π/2** | **−π/2** |
| F = (xy, yz, zx) | **−π/4** | **+π/4** |

The outward column is confirmed independently, by the divergence theorem rather than by the same
parameterization again:

| Field | ∭ div F dV over the solid cone | Flux through the top disc | Difference = slanting side |
|---|---|---|---|
| F = (x², y², z²) | π/2 | π | **−π/2** |
| F = (xy, yz, zx) | π/4 | 0 | **+π/4** |

So the engine's reported values, −1.5707963 and +0.7853982, are right in both magnitude and sign, and the
`reversed` flag on that face is correct. From here on, every figure in this file is **outward flux**, and says
so.

## The eight cases

### 1 and 2 — cone, F = (x², y², z²), the slanting side (and the total that needs it)

| | |
|---|---|
| Exact input | F = (x², y², z²) |
| Parameterization | r(u, v) = (u cos v, u sin v, (h/R)u), u ∈ [0, R], v ∈ [0, 2π], at R = h = 1 |
| Orientation | parameterization normal points inward; face flagged `reversed`, so outward = −(integral) |
| Independent reference | **−π/2 = −1.5707963267948966** (SymPy; confirmed again by the divergence theorem) |
| Computed approximation | **−1.57080**, agreeing with the reference to every digit the engine prints |
| Why confirmation fails | The adaptive cubature reaches its tolerance by concentrating points. The confirmation step refines the whole rectangle uniformly and must match that tolerance; at this integrand's degree, in two dimensions, it exhausts the budget first |
| Exact computation supported? | **Not today. Demonstrated as feasible** — the existing exact engine returns π/2 for the parameterization integral in 6 ms. See `10-exact-surface-integration.md` |
| Does a learner see it? | **Yes.** D8 shows this preset's slanting side, and its total, as unresolved, with the engine's explanation |

### 3 and 4 — cone, F = (xy, yz, zx), the slanting side (and its total)

| | |
|---|---|
| Exact input | F = (xy, yz, zx) |
| Parameterization | as above |
| Orientation | as above: `reversed` |
| Independent reference | **+π/4 = +0.7853981633974483** (SymPy; confirmed by the divergence theorem) |
| Computed approximation | **+0.785398**, agreeing to every digit printed |
| Why confirmation fails | as above |
| Exact computation supported? | **Not today. Demonstrated as feasible** — exact in 2 ms through the existing engine |
| Does a learner see it? | **Yes**, on D8, as unresolved with its explanation |

### What was measured about the budget

At R = h = 1, F = (x², y², z²):

| Budget (evaluations) | Result | Time |
|---|---|---|
| 1,500,000 (the default) | unresolved | 4.9 s |
| 4,000,000 | unresolved | 18.8 s |
| 10,000,000 | unresolved | 51.2 s |
| 30,000,000 | unresolved | 207.9 s |

Four points, each unresolved, with the time growing roughly in proportion to the budget. **That is the whole
of what was established.** It shows that raising the budget within any time a learner would wait does not help;
it does not show that no finite budget would, and no such claim is made.

Two further facts bear on the cause, and neither depends on the budget:

- **It is not the apex.** Integrating from u = 0.001, 0.01 and 0.1 — away from the singular point of the
  parameterization — is still unresolved.
- **It is the degree of the integrand.** On the same surface, F = (0, 0, 1) confirms (approx, 3.141593) and
  F = (x, y, z) is exact (0). Both quadratic fields are unresolved. The flat top face of the same cone, whose
  integrand is linear in u, confirms with every field tried.

### 5 — potential not found: the vortex

| | |
|---|---|
| Exact input | F = (−y, x)/(x² + y²) on the plane without the origin |
| Reference | **No single-valued potential exists** on that domain |
| Why | Correct mathematics, not a limitation. This is the standard example of a closed field that is not exact, and it is the point of the example on D3 |
| Exact computation supported? | Not applicable: there is nothing to find |
| Does a learner see it? | Yes, and D3 explains why there is none |

### 6 — potential not found: the inverse-distance field

| | |
|---|---|
| Exact input | F = (x, y)/(x² + y²) |
| Reference | A potential **does** exist: ln(x² + y²)/2, on the whole domain |
| Why | The engine's exact arithmetic is built over K = Q(√2, √3)[π] and has no logarithm, so it cannot express the answer. It declines rather than approximating |
| Exact computation supported? | No, and not proposed: adding logarithms is a different piece of work from the one in `10-exact-surface-integration.md` |
| Does a learner see it? | Yes — and **D3 states the potential in words and names it**, so the page is not misleading |

**A labelling point.** Cases 5 and 6 produce the same engine message — *"the first component could not be
integrated with respect to x here"* — and mean opposite things: in one there is nothing to find, in the other
there is something the engine cannot write down. The sentence is true in both and claims neither, so nothing
published is wrong, but only each page's own prose separates them.

### 7 — unresolved antiderivative

| | |
|---|---|
| Exact input | x/(x² + y²), integrated with respect to x |
| Reference | ln(x² + y²)/2 |
| Why | Same scope limit as case 6: no logarithms in the exact arithmetic |
| Exact computation supported? | No |
| Does a learner see it? | Yes, as an unresolved step, with the reason given |

### 8 — Green's area integral, the vortex inside a disc

| | |
|---|---|
| Exact input | the vortex field, over a disc containing the origin |
| Reference | Not applicable: Green's hypotheses fail, because the field is undefined at an interior point |
| Why | The engine refuses to compare the two sides. Correct by design — D4 exists partly to show that the two sides of a theorem must not be compared when its hypotheses do not hold |
| Exact computation supported? | Not applicable |
| Does a learner see it? | Yes, with the hypothesis failure named |

## Mathematical errors versus conservative unresolved results

**None of the eight is a mathematical error.** Every one is the engine declining to assert something it has
not established:

| Kind | Cases | What it means |
|---|---|---|
| Correct mathematics, correctly reported | 5, 8 | There is genuinely nothing to compute or compare |
| A stated scope limit of the exact arithmetic | 6, 7 | The answer exists and is known; the engine cannot express it |
| Conservative: right answer, unconfirmed | 1–4 | The estimate matches an independent reference to every digit printed, and is withheld because the confirmation step did not complete |

In cases 1–4 the engine's unpublished estimate was checked against SymPy and, separately, against the
divergence theorem. The numbers are right. What is missing is the engine's own confirmation of them, and that
is the thing it will not pretend to have.

## The named-case reporting is kept

`Checker.unresolved` records each case's detail and `finish()` prints every one by name. Before 4A.0 the
checker counted them and discarded which they were, so a report could say `unresolved divergence face: 2`
without naming either. That improvement stays.
