# 11. The mathematics of Milestone 3D

What each explorer computes, in what form, and what it refuses to compute. Everything here is checked independently
in `13-verification-results.md`; this is the specification, not the evidence.

Throughout, **exact** means a value in K = Q(√2, √3)[π] with its own written form ("2π", "1/6", "√3/2"), and
**estimate** means a number from quadrature with the error the method itself reports. Every page says which it has
given, and a value that cannot be obtained is reported as unresolved with the reason — never guessed.

## 11.1 Fields (D1, `calc/vector.js`)

A field is F = (P, Q) in the plane or (P, Q, R) in space, each component an expression in the variables.

- **Jacobian** J[i][j] = ∂Fᵢ/∂xⱼ, each entry carrying the conditions of the component it came from.
- **Divergence** div F = tr J = ∂P/∂x + ∂Q/∂y + ∂R/∂z.
- **Curl** in space: (∂R/∂y − ∂Q/∂z, ∂P/∂z − ∂R/∂x, ∂Q/∂x − ∂P/∂y). In the plane, the single number
  ∂Q/∂x − ∂P/∂y, which is the z component of the curl of (P, Q, 0).
- **The parts of J**: the symmetric part (J + Jᵀ)/2, which stretches and shears, and the antisymmetric part
  (J − Jᵀ)/2, whose independent entries are the curl's components halved.
- **Is an expression identically zero?** Decided exactly where it can be: the expression is written as one quotient
  of polynomials over K (`calc/ratfun.js`) and its numerator compared with zero. Where that fails, the page samples
  and says it is sampling; a sample never licenses the word "zero".

A field with straight flow lines can have nonzero curl (shear) and a field with circular flow lines can have zero
curl (the vortex). The page is built around that pair.

## 11.2 Curves and line integrals (D2, `calc/curves.js`, `calc/lineint.js`)

A curve is r(t) with its derivatives; speed is ‖r′(t)‖.

- **Work** ∫_C F · dr = ∫ₐᵇ F(r(t)) · r′(t) dt. Changes sign when the curve is reversed; unchanged by
  reparameterization.
- **Scalar** ∫_C f ds = ∫ₐᵇ f(r(t)) ‖r′(t)‖ dt, with the bounds taken in increasing order. Does **not** change sign
  when the curve is reversed; arc length is the case f = 1.
- Both are exact when the integrand and both ends are polynomial over K; otherwise adaptive quadrature.
- The function's **conditions** are substituted along with the function. (They were not in the first version of
  3D.2, which is why a conditioned integrand could not be compiled in t; see `02-package-3d2.md`.)

## 11.3 Conservative fields (D3, `calc/potential.js`)

- **The curl test**: curl F = 0 is necessary for F = ∇φ, and sufficient only on a region with no holes.
- **Holes**: the points the field's own conditions exclude, found from the conditions rather than assumed.
- **A potential**, when one can be built: the textbook construction, integrating P in x and correcting with the
  remaining variables. `antiderivative` handles powers, sums, products with one dependent factor, 1/v → ln|v|, and
  sin, cos and exp of a variable.
- **Verifying a potential** — the learner's or the page's — in three steps: are the texts identical; are ∇φ and F
  the same quotient of polynomials; and if neither settles it, do they agree at many sample points. The three
  verdicts are *verified*, *wrong*, and *evidence*, and the page never calls the third one proof.

## 11.4 Green's theorem (D4, `calc/green.js`)

For a region D with positively oriented boundary ∂D,

∮_∂D P dx + Q dy = ∬_D (∂Q/∂x − ∂P/∂y) dA  (circulation form),
∮_∂D F · n ds = ∬_D (∂P/∂x + ∂Q/∂y) dA  (flux form).

Four region shapes: rectangle, disc, annulus and triangle, each with its boundary parameterized by hand and its
area integral set up through the same region machinery as the multiple-integral explorers. The hypotheses are
tested, not assumed: if the field is undefined anywhere inside, the page says the theorem does not apply and
refuses to compare the two sides.

## 11.5 Surfaces (D5, `calc/surfint.js`)

A surface is r(u, v) with r_u, r_v, r_u × r_v, ‖r_u × r_v‖² and ‖r_u × r_v‖ as expressions.

- **The area element**: a rectangle Δu by Δv becomes a patch of area about ‖r_u × r_v‖ ΔuΔv. The explorer measures
  that patch from the surface and compares it with the prediction, and the two agree to more figures the smaller
  the rectangle — the statement is first order, and the page shows it being first order.
- **Singular parameterization vs singular surface.** r_u × r_v = 0 says the description fails there, not the
  surface. The sphere's poles and the flat disc's centre are singular parameters of smooth surfaces; a cone's tip
  is a singular parameter of a surface that really has a point. The test cannot tell them apart and the page says
  so, in the readout and in the explanation.

## 11.6 Surface integrals (D6)

∬_S f dS = ∬ f(r(u, v)) ‖r_u × r_v‖ du dv — no orientation; reversing changes nothing, since a length is never
negative. With f = 1 it is the area of **what the parameterization covers**, counting a piece covered twice twice
over.

∬_S F · dS = ∬ F(r(u, v)) · (r_u × r_v) du dv — needs a side. Swap u and v and the cross product flips, so the
integral changes sign. The unit normal n = (r_u × r_v)/‖r_u × r_v‖ and the vector area element
dS = (r_u × r_v) du dv are kept distinct, since confusing them is the usual slip.

A flux of zero means one of two things — nothing crosses, or as much crosses one way as the other — and the page
distinguishes them by colouring each piece's contribution.

## 11.7 Stokes' theorem (D7, `calc/stokes.js`)

∬_S (curl F) · dS = ∮_∂S F · dr, with ∂S traced so the surface stays on the left.

The boundary is **the boundary of the rectangle of parameters**, traced anticlockwise and carried onto the surface
by r. That is what makes the orientations match the normal r_u × r_v. Each of the four edges is one of:

- an ordinary edge, with its own ∫ F · dr;
- **a single point** — every component free of t, so nothing is travelled along it (a sphere's pole);
- **a seam** — this edge and the one opposite trace the same curve in opposite directions, so the two cancel.

A surface all of whose edges are points or seams is closed: the right-hand side is 0 because there is nothing to
integrate along, and so the left-hand side is 0 however large the curl.

## 11.8 The divergence theorem (D8)

∭_E (div F) dV = ∯_∂E F · dS, the boundary taken outward.

Five solids — box, ball, cylinder, cone, half-ball — each described **twice and independently**: once as a region
for the triple integral (Cartesian, cylindrical or spherical) and once as a list of parameterized boundary pieces,
each with the flag that turns it outward. Neither description is derived from the other, which is what makes the
comparison between the two sides worth making.

Whether r_u × r_v points outward depends only on how a piece was parameterized, so each piece is checked and turned
if necessary, and the page shows which. The verification checks each of those sixteen choices geometrically: step a
little way along the chosen normal and you must leave the solid.

## 11.9 What is deliberately not claimed

- Agreement between two numbers is a check, not a proof of a theorem. Every page that compares two sides says this
  where it reports the comparison.
- The hypotheses test is interval arithmetic over a grid of boxes. It can say no box it checked contains a point
  the field misses; it cannot prove there is none.
- A sampled verdict is called evidence, never proof.
