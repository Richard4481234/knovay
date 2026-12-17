# 7. Human review worksheet

For each item: do what the first column says on the page (on a local build of the branch), compare with the second
column, and tick or note. The worked solutions are there so that you can check the mathematics, not only the page.
The independent check (`03-verification-results.md`) computes the same values with SymPy; this sheet is for a person.

Start a local server in the branch's checkout (`python3 -m http.server 8766`) and open
`http://127.0.0.1:8766/calculo-3d/`.

## C1 Double integrals as volume

| Do | The page should show | ✓ / note |
|---|---|---|
| Open the page (first example: x² + y² over [0, 2]², 4 × 4 columns, midpoints) | Riemann sum 21/2; integral 32/3, labelled Exact; difference −1/6 (exact) | |
| Choose "A plane: 6 − x − 2y" | Sum 8, integral 8, difference "0 exactly" | |
| Choose 1 × 1 columns, then the lower-left corners | The sum changes; the integral does not | |

- Midpoints at 0.25, 0.75, 1.25, 1.75: Σ x² = 5.25 per row. So Σ (x² + y²) over the 16 points is 4 · 5.25 + 4 · 5.25
  = 42, and the sum is 42 · ¼ = 21/2.
- ∫₀² ∫₀² (x² + y²) dy dx = 2 · (8/3 · 2) = 32/3, and 21/2 − 32/3 = −1/6.
- The plane: ∫₀² ∫₀¹ (6 − x − 2y) dy dx = ∫₀² (5 − x) dx = 8. A plane's value at a rectangle's midpoint is its average
  over the rectangle, so every midpoint sum is exact.

## C2 Iterated integrals and the order of integration

| Do | The page should show | ✓ / note |
|---|---|---|
| Open the page (xy between y = x² and y = x) | dy dx: 1/24, Exact; dx dy (x from y to √y): ≈ 0.041666667 with a certified bound; "The same region" | |
| Choose "A mistake: swapping the letters" | "Different regions", with a point inside one description and not the other | |
| Choose "Fubini's counterexample" | dy dx: Not computed, with the reason (f undefined at the corner); the box with π/4 and −π/4 | |

- ∫₀¹ ∫_{x²}^{x} xy dy dx = ∫₀¹ x(x² − x⁴)/2 dx = ½(¼ − ⅙) = 1/24.
- With x inside, y ≤ x ≤ √y: ∫₀¹ y(y − y²)/2 dy = ½(⅓ − ¼) = 1/24.
- The swapped letters (x from y² to y) describe the mirror image in the line y = x, a different region.
- Fubini: ∂/∂y [y/(x² + y²)] = (x² − y²)/(x² + y²)², so the inner integral is 1/(1 + x²), and ∫₀¹ dx/(1 + x²) = π/4.
  By symmetry the other order gives −π/4. ∬|f| = ∞, so neither Fubini nor Tonelli applies.

## C3 Double integrals in polar coordinates

| Do | The page should show | ✓ / note |
|---|---|---|
| Open the page (the unit disc, f = 1) | π, Exact; without r: 2π; the Cartesian description ≈ 3.1415927 | |
| Choose "Cardioid" | 3π/2, Exact | |
| Look at the cell description (8 × 8 grid, 6th ring, 2nd wedge) | r from 0.625 to 0.75: area ≈ 0.0675, ratio to Δr Δθ 0.6875 | |

- ∫₀^{2π} ∫₀¹ r dr dθ = π; without r, ∫₀^{2π} ∫₀¹ dr dθ = 2π (the area of the unwrapped rectangle).
- ½ ∫₀^{2π} (1 + cos θ)² dθ = ½(2π + 0 + π) = 3π/2.
- The cell: (r + Δr/2) Δr Δθ = 0.6875 · 0.125 · π/4 ≈ 0.0675, and its ratio to Δr Δθ is r + Δr/2 = 0.6875.

## C4 Triple integrals

| Do | The page should show | ✓ / note |
|---|---|---|
| Open the page (x over the tetrahedron x, y, z ≥ 0, x + y + z ≤ 1) | 1/24; volume 1/6; the table of six orders, all 1/24 | |
| Choose "A wedge: z" | "All 6 orders give exactly 1/3" | |

- The tetrahedron's volume is 1/6, and its centroid has x̄ = 1/4, so ∭ x dV = 1/24.
- The wedge 0 ≤ z ≤ y ≤ 1, 0 ≤ x ≤ 2: ∫₀² ∫₀¹ ∫₀^y z dz dy dx = 2 ∫₀¹ y²/2 dy = 1/3.

## C5 Cylindrical and spherical integrals

| Do | The page should show | ✓ / note |
|---|---|---|
| Open the page (the cylinder r ≤ 1, 0 ≤ z ≤ 2) | 2π, Exact; without the factor: 4π | |
| Choose "Ice-cream cone" | 16π/3 − 8√3π/3 ≈ 2.2447659, Exact; the same solid in cylindrical coordinates ≈ 2.2447659, with a certified bound | |

- ∫₀^{2π} ∫₀¹ ∫₀² r dz dr dθ = 2π · ½ · 2 = 2π; without r, 2π · 1 · 2 = 4π.
- ∫₀^{2π} ∫₀^{π/6} ∫₀² ρ² sin φ dρ dφ dθ = 2π · (1 − cos π/6) · 8/3 = (16π/3)(1 − √3/2) = (16 − 8√3)π/3.

## C6 The Jacobian and changes of variables

| Do | The page should show | ✓ / note |
|---|---|---|
| Open the page (polar coordinates, (u₀, v₀) = (1/2, π/4)) | det J = 1/2; "det J ≥ 0 on D (proved), and it is 0 somewhere"; ∬ \|det J\| = π | |
| Choose "A linear map" | det J = 5; the shrinking squares' ratio near 5; a link to Linearia's determinant lab | |
| Choose "A fold: (u, v²)" | det J takes both signs; an overlap found; ∬ \|det J\| = 4; the direct integral 2, "a ratio of 2" | |
| Choose "Singular, no fold: (u³, v)" | ≥ 0 with zeros: "singular points but does not fold" | |

- Polar: x = u cos v, y = u sin v, so det J = u cos² v + u sin² v = u, which is 1/2 at the point.
- The linear map (2u + v, u + 3v): det J = 2·3 − 1·1 = 5.
- The fold (u, v²) on [−1, 1]²: det J = 2v.
  - ∫₋₁¹ ∫₋₁¹ |2v| dv du = 2 · 2 = 4.
  - T(D) = [−1, 1] × [0, 1] has area 2: every point of it has two preimages, (u, ±√y).
- (u³, v): det J = 3u² ≥ 0, zero on u = 0, and u ↦ u³ is one-to-one: singular, no fold.

## C7 Volume, mass and centre of mass

| Do | The page should show | ✓ / note |
|---|---|---|
| Open the page (the half disc, density 1) | Centre (0, 4/(3π)) ≈ (0, 0.42441); the symmetry statement for x ↦ −x | |
| Choose "Half ball" | z̄ = 3/8 | |
| Choose "Triangle, density x" | (3/4, 3/8); no symmetry statement | |

- Half disc: mass π/2; ∫₀^π ∫₀¹ (r sin θ) r dr dθ = ⅓ · 2 = 2/3, so ȳ = (2/3)/(π/2) = 4/(3π).
- Half ball: volume 2π/3; ∭ z dV = ∫₀^{2π} ∫₀^{π/2} ∫₀¹ ρ cos φ · ρ² sin φ dρ dφ dθ = 2π · ½ · ¼ = π/4, so
  z̄ = (π/4)/(2π/3) = 3/8.
- The triangle 0 ≤ y ≤ x ≤ 1, density x:
  - the mass is ∫₀¹ x · x dx = 1/3;
  - ∬ x · x dA = ∫₀¹ x³ dx = 1/4, so x̄ = 3/4;
  - ∬ y · x dA = ∫₀¹ x · x²/2 dx = 1/8, so ȳ = 3/8.

## The activities

| Do | The page should show | ✓ / note |
|---|---|---|
| *Turn the order around*: choose y ≤ x ≤ √y in the experiment | The bounds match the region; its area 1/6 | |
| *Unwrap the disc*: choose the middle radius | The strips add up to exactly πR², for any number of rings | |

- The region 0 ≤ x ≤ 1, x² ≤ y ≤ x is, with x inside, y ≤ x ≤ √y; its area is ∫₀¹ (x − x²) dx = 1/6.
- n rings of width Δr = R/n, strips as long as the middle circumference:
  Σₖ 2π(k − ½)Δr · Δr = πΔr² Σₖ (2k − 1) = πΔr² n² = πR².

## Overall

| Question | ✓ / note |
|---|---|
| Does any page give a number without saying how it was obtained? | |
| Does any page give a confident number where you expected a refusal? | |
| Are the explanations ("Why it works") correct and at the right level? | |
| Anything confusing, too long, or missing? | |
