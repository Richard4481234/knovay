# 4A.0 — the unresolved cases, investigated

The authorization asked about "the two unresolved divergence-theorem cases". `verify:calc3d` reports **eight**
unresolved results, and four of them are divergence-related. This is what each one is.

**Nothing here was changed to make a case pass.** No budget was raised and no tolerance was weakened. One of the
findings below is that raising the budget would not have worked anyway.

## First, a reporting fix

The checker counted unresolved cases and threw away which ones they were, so the report could say
`unresolved divergence face: 2` without naming either. A count cannot be investigated or tracked between runs.
`Checker.unresolved` now keeps the detail and `finish()` prints every case by name. That is how the list below
was obtained.

## The eight cases

| # | Area | Case | What it is |
|---|---|---|---|
| 1 | divergence face | cone, F = (x², y², z²), the slanting side | Confirmation step exhausted — see below |
| 2 | divergence boundary side | cone, F = (x², y², z²) | Follows from 1: the total needs that face |
| 3 | divergence face | cone, F = (xy, yz, zx), the slanting side | Confirmation step exhausted |
| 4 | divergence boundary side | cone, F = (xy, yz, zx) | Follows from 3 |
| 5 | potential not found | the vortex | **Correct mathematics**: no single-valued potential exists |
| 6 | potential not found | the inverse-distance field | A potential exists; it needs a logarithm the engine cannot express |
| 7 | antiderivative | x/(x² + y²) in x | Needs a logarithm; outside the engine's exact arithmetic |
| 8 | green area | the vortex inside a disc | **Correct by design**: the hypotheses fail, so the two sides are not compared |

So the authorization's "two cases" is right in substance: **there are two root causes**, each reported twice
because a solid's total flux is unresolved whenever one of its faces is.

## The cone's slanting side (cases 1–4)

### The engine has the right answer and will not say so

SymPy, independently:

| Field | Flux through the slanting side |
|---|---|
| F = (x², y², z²) | πR²h²/2, which is **π/2 ≈ 1.5707963** at R = h = 1 |
| F = (xy, yz, zx) | −πR²h²/4, which is **−π/4 ≈ −0.7853982** at R = h = 1 |

The engine's own message: *"the cubature reached its tolerance (≈ −1.57080), but the budget of 1,500,000
evaluations ran out before a uniform refinement could confirm it."* Its adaptive estimate agrees with SymPy to
every digit it prints, with the sign carried by the face's `reversed` flag.

**These cases are conservative, not wrong.** The engine declines to publish a number it has not confirmed by a
second, independent method. That is the behaviour the design asks for.

### Raising the budget does not fix it

Measured, at R = h = 1, F = (x², y², z²):

| Budget | Result | Time |
|---|---|---|
| 1,500,000 (the default) | unresolved | 4.9 s |
| 4,000,000 | unresolved | 18.8 s |
| 10,000,000 | unresolved | 51.2 s |
| 30,000,000 | unresolved | 207.9 s |

Twenty times the budget and three and a half minutes still does not confirm it. The instruction not to raise
budgets costs nothing here: **there is no budget at which this resolves.**

### It is not the apex

The cone's tip is a singular point of the parameterization, which was the obvious suspect. It is not the cause.
Integrating away from it:

| u from | Result |
|---|---|
| 0 (the apex) | unresolved |
| 0.001 | unresolved |
| 0.01 | unresolved |
| 0.1 | unresolved |

### What it actually is: the degree of the integrand

Holding the surface fixed and varying only the field:

| Field on the slanting side | Result |
|---|---|
| F = (0, 0, 1) | approx, 3.141593 |
| F = (x, y, z) | **exact**, 0 |
| F = (x², y², z²) | unresolved |
| F = (xy, yz, zx) | unresolved |

Constant and linear fields confirm. Quadratic fields do not. On the slanting side a quadratic field produces an
integrand of degree three in u multiplied by a cubic trigonometric polynomial in v. The adaptive scheme reaches
the answer by concentrating its points; the confirmation step refines the whole rectangle uniformly and must
match the same tolerance, which in two dimensions is out of reach for an integrand of that degree at any budget
worth spending.

The flat top face of the same cone, with the same fields, confirms every time: its integrand is linear in u.

### What should be done, and what was not done

The right fix is **not** more evaluations and **not** a looser tolerance. It is that surface integrals have no
exact path at all. Every flux in the table above came back `approx` rather than `exact`, including the flat
top, whose integrand is a polynomial of low degree with an elementary answer. The only exact result in the
table is the one the zero-decision procedure caught.

These integrands are polynomials in u times trigonometric polynomials in v, over a rectangle. That family has a
closed form by elementary means, and an exact path for it would turn cases 1–4 from unresolved into exact —
not confirmed numerically, but *known*.

That is new mathematical capability in the engine, not hardening, so it was not built here. It is recommended
as a scoped piece of work in `08-report.md`, with the warning that it touches every surface integral in the
lab and so needs its own verification pass and its own planted errors.

## The potentials (cases 5 and 6)

These two are reported identically and mean opposite things.

- **The vortex**, F = (−y, x)/(x² + y²): there is genuinely no single-valued potential on its domain, the plane
  without the origin. The engine is right, and this is the point of the example rather than a shortcoming.
- **The inverse-distance field**, F = (x, y)/(x² + y²): a potential *does* exist, ln(x² + y²)/2, on the whole of
  its domain. The engine cannot express it, because its exact arithmetic is built over K = Q(√2, √3)[π] and has
  no logarithm.

The engine returns the same sentence for both — *"the first component could not be integrated with respect to x
here"*. That sentence is true in both cases and, importantly, does **not** claim that no potential exists; the
distinction is carried by each page's own words, and D3 says plainly that the inverse-distance field has a
potential and names it. So nothing published is wrong.

It is still worth recording that one engine message covers two situations of opposite mathematical meaning, and
that only the surrounding prose separates them. A reader who met the message without the prose could take
"could not be integrated" for "there is none".

## The antiderivative (case 7)

x/(x² + y²) integrated in x is ln(x² + y²)/2. Same limit as case 6: no logarithms in the exact arithmetic. The
engine declines instead of approximating, which is correct.

## Green's area integral (case 8)

The vortex inside a disc fails Green's hypotheses, because the field is undefined at the origin, which is inside
the region. The engine does not compare the two sides. That is the explorer working as intended: D4 exists partly
to show that the two sides of a theorem must not be compared when its hypotheses do not hold.

## Conclusion

Of the eight, **two are correct mathematics reported correctly** (5 and 8), **two are a stated scope limit of the
exact arithmetic** (6 and 7), and **four are two instances of one real limitation** (1–4): the confirmation step
cannot confirm a quadratic field's flux through a slanted surface, at any budget.

None of the eight is a wrong answer, and in the four that matter the engine's unpublished estimate agrees with
an independent SymPy computation to every digit it prints. The language the pages use around them was reviewed
and nothing was found that overstates what has been established.
