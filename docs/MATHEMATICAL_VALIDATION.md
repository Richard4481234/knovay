# Mathematical validation

Correctness comes before looks. Every computation added in Milestone 1 lives in a pure function (`assets/kv/kv-math.js`) with tests in `tests/unit/math.test.mjs`. Run them with `npm test`.

## The homepage figure

### Geometry: triangle angle sum

- Angle at each vertex from the dot product, clamped to [−1, 1] before `acos` to absorb rounding.
- Display: whole degrees by the largest-remainder method, so the three shown values always add to exactly 180 while each stays within 1° of the true value. The caption says the angles are rounded and that the full explorer works to machine precision.
- A corner may not be dragged to make the triangle's area < 900 px², so the figure never degenerates.

Tests: angle sum equals π within 1e-9 for 10,000 random triangles; equilateral and 3-4-5 cases; rounded degrees always integers summing to 180 and within 1° (10,000 cases); a degenerate corner returns NaN rather than a wrong angle.

### Calculus: Riemann sums

Model, stated on the page: f(x) = 0.125x³ − 0.9x² + 1.4x + 1.5 on [0, 4], exact area 6 from the antiderivative. This function was chosen so that f′(0) ≠ f′(4). (The first candidate had f′(0) = f′(4), which makes the trapezoid and midpoint rules exact for a cubic at every n; the demo would have claimed zero error and taught the wrong lesson. The tests caught it.)

Tests: hand-computed left, right and trapezoid sums at n = 4 (6.3, 5.5, 5.9); (2·midpoint + trapezoid)/3 equals Simpson's rule and is exact for cubics at n = 1, 2, 3, 8, 17; left/right errors shrink like 1/n and midpoint like 1/n²; midpoint and trapezoid are exact for linear functions; invalid n, interval or method throw.

### Physics: ideal projectile

Model, stated on the page: launch from ground level, uniform g = 9.81 m/s², no air resistance; both axes drawn at the same scale. R = v² sin 2θ / g, H = v² sin² θ / 2g, T = 2v sin θ / g. The page points to Physica for drag and launch height.

Tests: closed forms at 45°; complementary angles give equal range and 45° is the maximum (θ = 5…85°); the path lands at R after T and peaks at H at T/2; mechanical energy is conserved along the path; zero speed gives zero range; non-positive g and negative v throw.

## Checks on content numbers

Counts shown on the site are computed from the registry, and `tests/unit/registry.test.mjs` cross-checks them against the files in each lab repository. `tests/content/pages.test.mjs` fails if a stale hard-coded count appears outside a generated region.

## For the labs (Milestone 2 onward)

The audit did not change simulation code. The plan for each lab is the same pattern: move the model into pure functions, then test identities (e.g. Ptolemy's equality on random cyclic quadrilaterals), conservation laws (energy in the pendulum and orbit sims), boundary and degenerate cases, invalid input, and numerical tolerances against closed forms or high-resolution reference runs. Each simulation page should state its model, assumptions, units and numerical method.
