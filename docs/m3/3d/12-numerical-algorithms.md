# 12. The numerical methods, and what they promise

Every number a 3D page shows comes from one of six places. This says which, what each guarantees, what tolerance it
works to, and what it does when it cannot keep its promise. Nothing here is new to Milestone 3D except where it
says so: the methods are the engine's, and 3D's contribution is the surfaces and the two theorems built on them.

## 12.1 Exact arithmetic (`calc/poly.js`, `calc/ratfun.js`)

Values live in K = Q(√2, √3)[π]: rationals with √2, √3 and powers of π, held exactly, never as floating point. A
polynomial integral over a box is computed term by term in K, so "2π" and "1/6" are the answers themselves rather
than roundings. `ratfun` writes an expression as one quotient of polynomials over K without cancelling, which is
how "is this identically zero?" is settled exactly for rational expressions.

**Promise**: when a page says *exact*, the value is right in K and its written form is that value.
**When it cannot**: the expression is not rational over K (a square root of a non-constant, a trigonometric
function, an exponential). Then the integral falls to quadrature below, and the page says *estimate*.

## 12.2 One-dimensional quadrature (`calc/quad.js`)

Adaptive Gauss–Kronrod on an interval, with a relative tolerance of 1e-10 and an evaluation budget (20,000 by
default). It can be given breakpoints and interval enclosures for narrow features.

**Promise**: the value with an error estimate, or nothing.
**When it cannot**: if the tolerance is not reached inside the budget, or an enclosure shows the integrand may be
much larger between the samples than at them, it returns *unresolved* and says which of the two happened. It does
not return the best guess it had.

## 12.3 Cubature over regions (`calc/cubature.js`, `calc/regions.js`)

Genz–Malik on boxes, refined where the error estimate is largest, then **confirmed by a uniform refinement**: every
live piece is split once more, chosen without looking at the estimates, and the result must agree with the previous
one to the tolerance. A piece whose halves disagree with it keeps that disagreement as its error, so a piece whose
estimate was too optimistic is found rather than trusted.

Default evaluation budget: 1,500,000 in two dimensions, 3,000,000 in three. Interval enclosures (`calc/enclose.js`)
are used to decide whether the integrand is defined over a box and to find features the samples would miss.

**Promise**: a value with an error bound, and the refinement that confirms it.
**When it cannot**: *unresolved*, with which stage ran out — the tolerance not reached, the confirming refinement
unaffordable, a feature found but not settled, or a piece that cannot be divided further in floating point. Two of
the 56 divergence-theorem cases end here; see `15-known-limitations.md` §2.

## 12.4 Flow lines (`calc/fieldline.js`)

Runge–Kutta 4 in arc length with step doubling: each step is taken once at h and twice at h/2, and the difference
sets the next step. Absolute tolerance 1e-8 plus a relative 1e-6 of the current position, minimum step 1e-6. The
domain is tested over the **whole box a step spans**, not only at its ends, so a line cannot step across a hole in
the field's domain.

A line stops for a named reason: it closed, it reached a rest point, the field became undefined, it left the box,
or it ran out of steps or length. The page reports which.

**Promise**: a polyline whose tangent is parallel to the field at every point it reports, within the tolerance.
**When it cannot**: the line stops and says why; it is not continued through a region where the field is not
defined.

## 12.5 Surface integrals (`calc/surfint.js`, new in 3D.3)

A surface integral is reduced to a double integral over the rectangle of parameters and handed to the same region
machinery as the multiple-integral explorers: the parameters are renamed x and y and the integrand is substituted
**as an expression**, never written out as text and read back. A flux integrand is a dot product of polynomials
when the field and the surface are polynomial, so it is often exact; a scalar integrand carries ‖r_u × r_v‖, a
square root, and is usually an estimate.

## 12.6 The two theorems (`calc/stokes.js`, new in 3D.4)

Neither side is derived from the other, and neither from the theorem:

- Stokes: the left side is the flux of SymPy-independent curl through the surface, by §12.5; the right is four
  line integrals by §12.2, one per edge of the rectangle of parameters, summed.
- Divergence: the left is a triple integral over the solid by §12.3; the right is a sum of surface integrals by
  §12.5, one per boundary piece.

The two are then compared by `green.compare`, which allows for **four times** the error each side reported, plus a
relative floor of 1e-9 of the larger. It returns *agree* or *differ*, with the difference and the tolerance, and it
says in words that agreement of two numbers is not a proof of the theorem.

## 12.7 Where the work happens

D5–D8 compute in a worker (`calc3d/vector-worker.js`), one per page, newest request wins, with progress and a
Cancel that ends it. Results cross as plain data — numbers, strings and arrays — and the integrand crosses back
**sampled on a grid** rather than as an expression. D1–D4 compute on the page; see `06-performance-report.md` §6.5
for what that costs.

## 12.8 The tolerances, in one place

| | tolerance | budget | reports |
|---|---|---|---|
| Polynomial integral in K | exact | – | the value and its written form |
| 1-D quadrature | 1e-10 relative | 20,000 evaluations | value + error, or unresolved |
| Cubature, 2-D | 1e-9 relative | 1,500,000 evaluations | value + error + a confirming refinement, or unresolved |
| Cubature, 3-D | 1e-9 relative | 3,000,000 evaluations | as above |
| Flow line | 1e-8 + 1e-6·‖p‖ | 20,000 steps | the polyline and why it stopped |
| Domain decisions | interval arithmetic, depth 10 | – | inside, outside or meets |
| Comparing two sides | 4 × each side's error, floor 1e-9 | – | agree or differ, with both numbers |
