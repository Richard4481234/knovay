# 7. Worked solutions for the human review worksheet (Milestone 3B)

**Please work each item of `08-human-review-worksheet.md` before reading this.** These solutions were written for the
review by the same process that built the pages, so they are not an independent check. Where the engine also computed
a number, that is said, so a reviewer can tell agreement from repetition.

## Corrections

1. **0.00000001(x² + y²).**
   - ∇f = 2·10⁻⁸(x, y) is 0 only at the origin, and H = 2·10⁻⁸ I is positive definite. So there is one critical point,
     a minimum, and the page should say so.
   - For x⁴ + y⁴, H(0, 0) = 0, so D = 0 and the test is **inconclusive**. Yet f > 0 = f(0, 0) elsewhere, so the origin
     is a strict global minimum. The page should say "inconclusive", not "no critical point" and not "minimum by the
     test".
2. **The angles.**
   - −10⁻¹² + 2π = 2π − 10⁻¹², which lies in [0, 2π).
   - 2π − 10⁻¹² is already in [0, 2π). Both normalise to 2π − 10⁻¹², with turns −1 and 0.
   - (The engine computes these; the unit tests and the SymPy check agree.)
3. **The two curves.**
   - **(t, |t|³, 0).**
     - r′ = (1, 3t|t|, 0), so r′(0) = (1, 0, 0) and the speed is 1.
     - r″ = (0, 6|t|, 0), so r″(0) = 0 and κ(0) = |r′ × r″|/|r′|³ = 0.
     - r‴(0) would be the derivative of 6|t| at 0, which does not exist.
     - Torsion is undefined there anyway, since κ = 0.
   - **(t, 10⁻¹³t², 0).**
     - r′(0) = (1, 0, 0) and r″(0) = (0, 2·10⁻¹³, 0), so κ(0) = 2·10⁻¹³.
     - This is nonzero, so N = (0, 1, 0) exists.

## B1

4. **x²y + y³ at (1, 2).**
   - f_x = 2xy = 4 and f_y = x² + 3y² = 13.
   - f(1.1, 2) = 2.42 + 8 = 10.42 and f(1, 2) = 10, so the quotient is 0.42/0.1 = 21/5.
   - The page shows 4, 13 and 21/5.
5. **|x| + y² at (0, 1).** The quotient (|h| + 1 − 1)/h = |h|/h has one-sided limits ±1, so f_x does not exist. f_y = 2y
   = 2 exists.
6. **The Clairaut counterexample.**
   - For y ≠ 0, f_x(0, y) = −y, and for x ≠ 0, f_y(x, 0) = x (from the quotient formula, or by differentiating).
   - f_x(0, 0) = lim [f(h, 0) − 0]/h = 0, and likewise f_y(0, 0) = 0.
   - So f_xy(0, 0) = lim [f_x(0, k) − f_x(0, 0)]/k = lim (−k)/k = −1, and f_yx(0, 0) = lim [f_y(h, 0) − 0]/h = 1.
   - Clairaut's theorem needs the mixed partials to be continuous near the point. Away from the origin they are given
     by a rational formula whose value at (t, t) and (t, 0) differs as t → 0, so they are not continuous at the
     origin.

## B2

7. **x² + y² at (1, 1).**
   - L = 2 + 2(x − 1) + 2(y − 1), so L(1.1, 0.95) = 2 + 0.2 − 0.1 = 2.1.
   - f(1.1, 0.95) = 1.21 + 0.9025 = 2.1125, so the error is 0.0125.
8. **√|xy|.**
   - On the axes f = 0, so both partials are 0 and L = 0.
   - Along y = x, f(t, t) = |t| and r = √2|t|, so (f − L)/r = 1/√2 for every t ≠ 0. It does not tend to 0, so f is
     not differentiable at the origin.
   - The page's table shows √2/2 (exact) for every r.
9. **√(x² + y²) at the origin.** f(h, 0) = |h|, so f_x(0, 0) does not exist. No plane can be built, and f is not
   differentiable. That is a proof, not evidence: a differentiable function has partial derivatives.

## B3

10. **4 − x² − 2y² at (1, 1/2).**
    - ∇f = (−2x, −4y) = (−2, −2).
    - u = (3, 4)/5, so D_u f = (−6 − 8)/5 = −14/5.
    - The steepest slope is |∇f| = 2√2, in the direction ∇f/|∇f| = (−1, −1)/√2, that is 225°.
11. **x²y/(x⁴ + y²) at the origin.**
    - [f(su₁, su₂) − 0]/s = s²u₁²·su₂/(s(s⁴u₁⁴ + s²u₂²)) = u₁²u₂/(s²u₁⁴ + u₂²), which tends to u₁²/u₂ for u₂ ≠ 0.
    - f is 0 on both axes, so ∇f(0, 0) = (0, 0) and ∇f · u = 0.
    - The formula needs f to be differentiable at the point, and it is not. Along y = x², f = 1/2, so f is not even
      continuous there.

## B4

12. f(r(t)) = 4 for every t, so the derivative is 0. The path is a level curve, and ∇f · r′ = (4 cos t, 4 sin t) ·
    (−2 sin t, 2 cos t) = 0.
13. **Through the cone's tip.**
    - Along (t, 0), f(r(t)) = |t|, which has no derivative at 0.
    - Along (t², 0), f(r(t)) = t², whose derivative at 0 is 0.
    - The chain rule applies in neither case, because f is not differentiable at the origin. The composite can still be
      differentiable, as the second case shows.
14. **The polar map.**
    - g(2, π/3) = (1, √3) and Df = (2x, 2y) = (2, 2√3).
    - Dg = [[cos v, −u sin v], [sin v, u cos v]] = [[1/2, −√3], [√3/2, 1]].
    - The product is (1 + 3, −2√3 + 2√3) = (4, 0).
    - Directly, f∘g = u², so D = (2u, 0) = (4, 0).
15. **The folium.**
    - F = x³ + y³ − 3xy, F_x = 3x² − 3y and F_y = 3y² − 3x. At (3/2, 3/2): F_x = 27/4 − 9/2 = 9/4 and F_y = 9/4, so
      dy/dx = −1.
    - At (0, 0), F_x = F_y = 0. That is a singular point: the theorem does not apply, and the curve crosses itself
      there.

## B5

16. **x² + kxy + y².**
    - H = [[2, k], [k, 2]], with eigenvalues 2 − k and 2 + k.
    - |k| < 2 gives a minimum and |k| > 2 a saddle.
    - At k = ±2 the test is inconclusive, and f = (x ± y)² ≥ 0 has a line of non-strict minima.
17. **x³ − 3x + y².**
    - ∇f = (3x² − 3, 2y) = 0 at (±1, 0).
    - H = diag(6x, 2): at (1, 0) it is diag(6, 2), a minimum; at (−1, 0) it is diag(−6, 2), a saddle.
18. **x⁴ ± y⁴.** Both have H = 0 at the origin, so the test is inconclusive. x⁴ + y⁴ has a minimum there. x⁴ − y⁴ has a
    saddle there: it rises along x and falls along y.
19. **Eigenvalues and principal curvatures** (the 3B.1 wording).
    - Take the upward unit normal n = (−f_x, −f_y, 1)/√(1 + |∇f|²). The first fundamental form of the graph is
      I + ∇f∇fᵀ, and the second is H/√(1 + |∇f|²). The principal curvatures are the eigenvalues of the shape operator
      (I + ∇f∇fᵀ)⁻¹ H / √(1 + |∇f|²).
    - At a critical point ∇f = 0, so the shape operator is H itself: the principal curvatures are exactly the Hessian's
      eigenvalues. With the downward normal both change sign.
    - Elsewhere the shape operator involves ∇f, so the two sets of numbers generally differ. They can still agree: on
      a tilted plane z = ax + by both are 0 everywhere, though ∇f ≠ 0. The page says "generally differ" and gives that
      example. The 3B solutions said they coincide "only where ∇f = 0", which was too strong.

## B6

20. **x² − 2xy + 2y on the rectangle.**
    - Interior: ∇f = (2x − 2y, −2x + 2) = 0 at (1, 1), with f = 1.
    - Edges:
      - y = 0: f = x², with values from 0 to 9.
      - x = 3: f = 9 − 4y, from 9 down to 1.
      - y = 2: f = x² − 4x + 4 = (x − 2)², with minimum 0 at x = 2.
      - x = 0: f = 2y, from 0 to 4.
    - The maximum is 9, at (3, 0). The minimum is 0, at (0, 0) and at (2, 2).
21. **√(x² + y²) − x/2 on [−1, 1]².**
    - f ≥ |x| − x/2 ≥ 0 at every point, with f = 0 only at the origin. So the minimum is 0 at the origin, a point
      where f is not differentiable, which a gradient-only method misses.
    - The maximum is at the corners (−1, ±1), where f = √2 + 1/2.
22. **The open disc.**
    - x² + y² − 2x = (x − 1)² + y² − 1 has its minimum −1 at the interior point (1, 0), so the minimum is still attained.
    - The maximum on the closed disc is 8, at (−2, 0), on the boundary. On the open disc f approaches 8 but never
      reaches it, so the maximum is not attained.

## B7

23. **xy on x² + y² = 2.**
    - The equations are y = 2λx, x = 2λy and x² + y² = 2. They give x = ±y.
      - y = x: (±1, ±1) with λ = 1/2.
      - y = −x: (1, −1) and (−1, 1) with λ = −1/2.
    - The maximum is 1 and the minimum −1.
    - On x² + y² = c, the maximum of xy is c/2, whose derivative with respect to c is 1/2 = λ.
24. **x² + 2y² on x + y = 3.**
    - The equations are 2x = λ and 4y = λ, so x = 2y. Then 3y = 3 gives (2, 1), with λ = 4 and f = 6.
    - The line is unbounded and f → ∞ along it, so there is a minimum (6) and no maximum.
25. **x on y² = x³.**
    - g = y² − x³ has ∇g = (−3x², 2y), which is 0 at (0, 0), and (0, 0) is on the curve.
    - ∇f = (1, 0) is never λ∇g there. The Lagrange system has no solution at all: from 2λy = 0, either λ = 0 (which
      contradicts 1 = −3λx²) or y = 0, which forces x = 0 and then 1 = 0.
    - On the curve x = y^(2/3) ≥ 0, so the minimum is 0, at the singular point (0, 0).

## Activities

26. **The hill at (1, 0.5).**
    - ∇f = (−2, −2), at the angle atan2(−2, −2) = 225°, and the slope there is |∇f| = 2√2 ≈ 2.828.
    - The slope is 0 at 135° and 315°, perpendicular to ∇f.
27. The verdict changes at k = ±2: a minimum inside (−2, 2), inconclusive at ±2, and a saddle outside.
28. **The best box for S = 12.**
    - V = xyz with xy + 2xz + 2yz = 12. By Lagrange (or symmetry, then one variable), x = y and z = x/2.
    - The constraint becomes x² + 2x² = 3x² = 12, so x = y = 2 and z = 1, with V = 4. λ = x/4 = 1/2.
    - Check: ∇V = (yz, xz, xy) = (2, 2, 4) and ∇g = (y + 2z, x + 2z, 2x + 2y) = (4, 4, 8) = 2∇V, so ∇V = (1/2)∇g.

## 3B.1: scale

31. **x on the unit circle, scaled.**
    - Multiplying f by a ≠ 0 and g, c by b ≠ 0 does not change the solutions of ∇f = λ∇g, g = c: ∇(af) = λ'∇(bg) is
      ∇f = (λ'b/a)∇g. So λ' = λa/b.
    - Here a = b, so the solutions are those of x on x² + y² = 1: (1, 0) with λ = 1/2, and (−1, 0) with λ = −1/2.
    - ∇g = 0 only at the origin, which is not on the constraint, so there are no singular points.
    - The largest value is 10⁻¹⁴ at (1, 0), and the smallest −10⁻¹⁴ at (−1, 0).
32. **Negative and large factors.**
    - f = −1000x with g = 10⁻¹⁴(x² + y²) = 10⁻¹⁴: the same two points. From −1000 = λ·2·10⁻¹⁴·x, λ = −5·10¹⁶ at
      (1, 0) and 5·10¹⁶ at (−1, 0); that is λ₀·a/b with λ₀ = ±1/2, a = −1000, b = 10⁻¹⁴. The maximum, 1000, is now at
      (−1, 0), and the minimum, −1000, at (1, 0).
    - g = 10⁷(x² + y²) = 10⁶ is the circle x² + y² = 1/10. For f = −1000x the points are (±√(1/10), 0), with
      λ = −1000/(2·10⁷·x) = ∓5·10⁻⁵·√10 ≈ ∓1.58·10⁻⁴. The maximum, 1000·√(1/10) ≈ 316.2, is at (−√(1/10), 0).
33. **A tiny circle.**
    - x² + y² = 10⁻¹³ is a circle of radius about 3.2·10⁻⁷.
    - The origin is not on it (g(0, 0) = 0 ≠ 10⁻¹³), so it is not a singular point of the constraint, though ∇g = 0
      there.
    - At the window's scale floating point cannot easily tell the origin from the circle. The page should say the
      origin is unconfirmed, never that it is a point of the constraint.
    - The Lagrange solutions are (±3.2·10⁻⁷, 0), two distinct points.
34. **A curve of solutions.**
    - On xy = 0, ∇g = (y, x). The system 1 = λy, 0 = λx, xy = 0 is solved by every (0, y) with y ≠ 0, λ = 1/y.
    - f = x is constant (0) along that branch, so these solutions are not isolated, and the Jacobian of the system is
      singular there.
    - The origin is a singular point of the constraint (∇g = 0 and g = 0).
    - The page should report a curve of solutions, unconfirmed point by point, and the singular point.
35. **Small Hessians.**
    - 10⁻¹⁴(x² − y²) has H = 10⁻¹⁴·diag(2, −2), with eigenvalues of opposite signs: a saddle, whatever the factor.
    - For x⁴ + y⁴, H = 0 at the origin: the test is inconclusive (the point is a minimum).
36. **A scaled region problem.**
    - Multiplying f by a > 0 multiplies every candidate's value by a: the same points are largest and smallest, and the
      same ties as in item 20 (the minimum 0 at (0, 0) and (2, 2)).
    - With a < 0, the maximum and minimum exchange places.
37. **The hub's statements.** They should match what you saw in items 1–36. Exact results are exact. Approximations
    are marked with ≈ and say how they were obtained. Searches never claim to be complete. Unresolved and unconfirmed
    results are shown as such. The checks are automated (an independent SymPy/mpmath program, planted errors, browser
    tests), and no independent human review has been done.

