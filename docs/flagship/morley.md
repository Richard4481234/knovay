# Morley's trisector theorem (GeoProof)

`https://geoproof.knovay.com/Morley-Visual.html`

## Background

Frank Morley (around 1899): in any triangle, the points where adjacent angle trisectors meet form an
equilateral triangle. It is surprising because angle trisection is impossible with straightedge and compass,
and because the result holds for every triangle, however obtuse or flat.

## Statement and formula

For triangle ABC with angles A, B, C and circumradius R, let P be the intersection of the trisectors of B and C
nearest side BC, and Q, R likewise for the other sides. Then PQR is equilateral with side

**s = 8R · sin(A/3) · sin(B/3) · sin(C/3).**

## Implementation

- `trisectDir(V, W, U)`: the unit direction from V toward W, rotated by one third of the *signed* angle
  ∠WVU (`atan2(cross, dot)`), so it works for either orientation of the triangle.
- `rayIntersect`: intersection of two lines in point–direction form (2×2 cross-product solve).
- P, Q, R from the six trisectors; the page draws them, the Morley triangle, and its three side lengths, and
  shows "✓ equilateral" when the sides agree within 5% (they always agree to floating-point precision).

## Interactive examples

1. Drag any vertex: the inner triangle rotates and resizes but stays equilateral.
2. Make one angle nearly 180°: the Morley triangle becomes tiny (sin of a third of a small angle) but stays
   equilateral.
3. Compare with Napoleon's theorem (equilateral triangles built on the sides): another hidden equilateral.

## Numerical verification

| Check | Result |
|---|---|
| 19,914 random triangles (all shapes, both orientations; near-degenerate ones skipped) | max (longest − shortest)/mean side **2.5·10⁻¹¹** |
| Side length vs 8R·sin(A/3)sin(B/3)sin(C/3) | max relative difference **2.7·10⁻¹¹** |
| A very flat triangle (two 0.5° angles) | sides 0.8369, 0.8369, 0.8369 |

## Limitations

- The page demonstrates the theorem; it does not prove it. The about panel names the classical proofs
  (trigonometric, and the "backwards" construction from an equilateral triangle).
- Only the interior trisectors are used; Morley's extended theorem (18 equilateral triangles from the six
  trisectors of interior and exterior angles) is not shown.
