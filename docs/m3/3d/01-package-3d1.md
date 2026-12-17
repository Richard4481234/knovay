# Work package 3D.1: fields and paths

**On branch `knovay-3/3d1-fields-and-paths`. Not merged, not deployed.**

## What it adds

| | |
|---|---|
| **D1 Vector fields, divergence and curl** | `/calculo-3d/vector-fields/` |
| **D2 Line integrals** | `/calculo-3d/line-integrals/` |
| New group on the hub | "Vector calculus" |

### The engine (shared, and the base for 3D.2 to 3D.4)

| Module | What it does |
|---|---|
| `calc/vector.js` | a field in the plane or in space; the Jacobian; the divergence as its trace; the curl from its antisymmetric part; the symmetric and antisymmetric parts; whether the field is defined on a box |
| `calc/ratfun.js` | an expression as one quotient of polynomials over K = Q(√2, √3)[π], so that "is this identically zero?" is **decided exactly** where it can be read, and reported as open where it cannot |
| `calc/fieldline.js` | flow lines by Runge–Kutta in arc length with step doubling, bounded by steps, length, box and domain |
| `calc/lineint.js` | ∫ f ds and ∫ F · dr, exact where the integrand and both ends are polynomials over K, otherwise quadrature with its error |

Nothing in the existing engine was replaced; `sym.js`, `poly.js`, `quad.js`, `curves.js`, `sample.js`, `enclose.js`
and the whole of `view3d/` are used as they are.

## The mathematics the pages are careful about

- **Curl is not the curvature of a flow line.** The shear field (y, 0) has straight flow lines and curl −1; the
  vortex (−y, x)/(x² + y²) has circular flow lines and curl 0 wherever it is defined. Both are examples on the page,
  and the explanation says so in those words.
- **Positive divergence is not "arrows out of one centre".** (x, 0) has divergence 1 everywhere and points along one
  axis. The page says this too.
- **The vortex's zero curl is proved, not sampled.** `ratfun.js` writes the curl as one quotient and finds the
  numerator to be exactly the zero polynomial. Where an expression cannot be read that way — an inverse-square field
  in space, whose divergence carries a (…)^(3/2) — the page says the question could not be settled, and does not call
  it zero on the strength of samples.
- **A flow line never crosses a hole in the domain.** The domain is tested over the whole box a step spans, not at
  its ends, and a step that does not fit is halved and retried before the line stops and says why.
- **Orientation.** Reversing the curve changes the sign of ∫ F · dr and leaves ∫ f ds alone, because ds is a length.
  Both are on the page, and the "Travel the other way" button shows which readout moves.
- **Exactness is not claimed loosely.** ∮ (−y, x) · dr round the unit circle is exactly 2π, and the length of the
  circle is exactly 2π; the mass of the wire (x + y) along (t, 2t) is 3√5/2, which the engine reports numerically
  because √5 is not one of the numbers it holds exactly, and says so.

## Known limits of this package

- The inverse-square field's divergence in space cannot be read as a quotient of polynomials, so "is it 0 everywhere?"
  is left open there. It is open, not answered.
- The engine treats `x^0` as requiring x ≠ 0, so a field written with a zero exponent is undefined on that axis.
  That is the existing convention of `sym.js`, not something 3D changes.
- Flow lines are integrated on the main thread. They are fast (a few milliseconds each) but they are not yet a worker
  job; if a later package needs many more of them, they will become one.

## Checks

| Suite | Result |
|---|---|
| `npm test` | 319 of 319, including 11 new unit tests for the engine |
| `npm run verify:calc3d` | **1,825 exact checks, 30 floating-point, 0 failures; 28 of 28 planted errors caught** |
| `npm run check` | clean: 303 items, 277 counted, 0 warnings, 37 lab explorers |
| Browser tests | 119 of 119 in the Calculo 3D suite (axe on both new pages, light and dark, three widths), plus 8 new tests for D1 and D2 |

The independent check differentiates the fields again from the component strings as typed, reaches the divergence and
the curl by two routes, settles "identically zero?" with SymPy's `simplify` where the engine uses quotients of
polynomials, works out every line integral again from the curve and the field, and tests each flow line as a
**solution of the differential equation** rather than reintegrating it. Orientation and reparameterization are
compared with the independent value, never with the engine's other answer.

## Waiting for you

The hub's and the subject's public wording still says vector calculus is "planned for a future release". That wording
was approved by you, so it is unchanged here. It has to be rewritten and approved before 3D is released.
