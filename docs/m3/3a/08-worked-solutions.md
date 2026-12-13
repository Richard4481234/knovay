# 8. Worked solutions for the human review worksheet (Milestone 3A)

**Please work each item of `08-human-review-worksheet.md` before reading this.** These solutions were written for the
review, by the same process that built the pages; they are not an independent check. Where a number was also computed
by the engine, that is said, so a reviewer can tell agreement from repetition.

## A1

1. Δ = (3 − (−1), −2 − 2, 7 − 0) = (4, −4, 7), so |PQ|² = 16 + 16 + 49 = 81 and |PQ| = 9. The box's edges are
   |Δx| = 4, |Δy| = 4, |Δz| = 7.
2. x² − 2x = (x − 1)² − 1 and z² + 4z = (z + 2)² − 4, so (x − 1)² + y² + (z + 2)² = 4 + 1 + 4 = 9: centre (1, 0, −2),
   radius 3. The origin: (0 − 1)² + 0² + (0 + 2)² = 5 &lt; 9, so it is **inside**.
3. y = 0, so (−2, 0, 5) lies in the xz-plane and is in **no octant**.

## A2

4. ln(x − y) needs x − y &gt; 0: the open half-plane y &lt; x. The line y = x is not in the domain; on the page it is the
   boundary between the green (defined) and grey (undefined) regions. (Red curves are drawn only for zeros of
   denominators.) The range is all of ℝ, since x − y takes every positive value.
5. Along the x-axis (y = 0, x ≠ 0) the value is 1; along the y-axis it is −1; along y = x it is 0. Different limits
   along different paths, so no limit at the origin.
6. √(xy) needs xy ≥ 0: the closed first and third quadrants, including both axes. The map shades the first and third
   quadrants; the axes are their boundaries.

## A3

7. x = 1: 1 + y² − z² = 1, so y² = z²: **two lines** z = ±y crossing at (y, z) = (0, 0). x = 2: 4 + y² − z² = 1, so
   z² − y² = 3, z²/3 − y²/3 = 1: a **hyperbola** opening along z, vertices at z = ±√3.
8. Two sheets need two minus signs with right side 1. From x² + y² − z² = 1, change the sign of x² (or of y²):
   −x² + y² − z² = 1 is a hyperboloid of two sheets along the y-axis. With one minus sign, every slice across the axis
   (z = k) is an ellipse x² + y² = 1 + k², never empty, so the surface is connected. With two minus signs, the slice
   y = k gives x² + z² = k² − 1, empty for |k| &lt; 1: a gap separates two sheets.
9. z = 0: y² − x² = 0, **two lines** y = ±x. y = 1: z = 1 − x², a **parabola** opening downward (toward −z).

## A4

10. With g₁ = 2e^(−((x−1)²+y²)), g₂ = 2e^(−((x+1)²+y²)): f_x = −2(x − 1)g₁ − 2(x + 1)g₂ and f_y = −2y(g₁ + g₂). At the
    origin g₁ = g₂ = 2/e, so f_x = 2·(2/e) − 2·(2/e) = 0 and f_y = 0. Second derivatives at the origin:
    f_xx = (4(x−1)² − 2)g₁ + (4(x+1)² − 2)g₂ = 2·(2/e) + 2·(2/e) = 8/e &gt; 0; f_yy = (4y² − 2)(g₁ + g₂) = −8/e &lt; 0;
    f_xy = 0. D = f_xx f_yy − f_xy² = −64/e² &lt; 0: a **saddle**, at height f(0, 0) = **4/e ≈ 1.47152**. (The engine
    finds it by Newton's method; the verification compares its height with 4/e to 10⁻¹⁴.)
11. At (1/2, 1/2): g₁ = 2e^(−1/2) ≈ 1.21306 and g₂ = 2e^(−5/2) ≈ 0.16417. f_x = −2(−1/2)g₁ − 2(3/2)g₂ = g₁ − 3g₂
    ≈ 1.21306 − 0.49251 = 0.72055; f_y = −2(1/2)(g₁ + g₂) = −(g₁ + g₂) ≈ −1.37723. So |∇f| ≈ 1.5543, and levels 0.25
    apart in height are about 0.25/1.5543 ≈ 0.161 apart on the map.
12. c = 1: x² + y² = z² + 1, a hyperboloid of one sheet (one piece). c = 0: the double cone x² + y² = z², one connected
    piece meeting at the apex. c = −1: z² = x² + y² + 1, a hyperboloid of two sheets (two pieces, z ≥ 1 and z ≤ −1).
    (In this workspace the engine's grid of 48 found 1, 1 and 2 pieces.)

## A5

13. (cos 2t, sin 2t, 2t/4) = (cos 2t, sin 2t, t/2) on [0, 2π]: substituting 2t for t, the interval [0, 4π] becomes
    [0, 2π]. The page's "Twice as fast: t → 2t" button makes that substitution and halves the interval's ends.
14. t + t² + t³ = 1. The left side increases on [0, 1] from 0 to 3, so there is one root; bisection gives
    t ≈ **0.54369** (0.543689…).

## A6

15. r′ = (1, 2t, 2t²), |r′|² = 1 + 4t² + 4t⁴ = (1 + 2t²)², so |r′| = 1 + 2t² and L = ∫₀¹ (1 + 2t²) dt = 1 + 2/3 = 5/3.
16. r′(t) = (2t, 3t², 0), so r′(0) = (0, 0, 0): the point stops. T = r′/|r′| is **not defined** at t = 0, and the
    curve has a cusp there.
17. A straight chord is never longer than the arc between its ends, and splitting a chord into two can only lengthen
    the polygon (triangle inequality), so Lₙ increases with refinement and stays at most L. For the helix on [0, 4π]
    (L = √17·π ≈ 12.9531): L₁ = π ≈ 3.1416 (the chord from (1, 0, 0) to (1, 0, π)); L₄ = 4√(4 + π²/16) ≈ 8.5948;
    L₁₆ ≈ 12.6424; L₆₄ ≈ 12.9335.

## A7

18. r′ = (−a sin t, a cos t, b), r″ = (−a cos t, −a sin t, 0), r‴ = (a sin t, −a cos t, 0). |r′| = √(a² + b²).
    r′ × r″ = (ab sin t, −ab cos t, a²), |r′ × r″| = a√(a² + b²). κ = |r′ × r″|/|r′|³ = a/(a² + b²);
    (r′ × r″)·r‴ = a²b sin²t + a²b cos²t = a²b, so τ = a²b/(a²(a² + b²)) = b/(a² + b²). With a = 1, b = 1/4:
    κ = 1/(17/16) = 16/17 and τ = (1/4)/(17/16) = 4/17.
19. r′ = (−2t sin t², 2t cos t², 0), speed 2t, so a_T = d(2t)/dt = **2**. The path is the unit circle, κ = 1, so
    a_N = κ·speed² = 4t² = **4** at t = 1.
20. r″ = 0, so κ = 0: the direction of turning is not defined, so neither N nor B is; τ's formula divides by
    |r′ × r″|² = 0, so τ is not defined either.

## A8

21. r = √(1 + 3) = 2, θ = 2π/3 (the point is in the second quadrant of the xy-plane), z = 0; ρ = 2, φ = π/2.
22. x = 2 sin(π/6) cos(π/3) = 2·(1/2)·(1/2) = 1/2, y = 2·(1/2)·(√3/2) = √3/2, z = 2 cos(π/6) = √3.
23. 0 ≤ ρ ≤ 2, 0 ≤ θ ≤ 2π, 0 ≤ φ ≤ π/6.
24. θ is undefined on the z-axis (x = y = 0); φ is undefined only at the origin (ρ = 0). On the z-axis away from the
    origin φ is 0 (above) or π (below).

## The activities

25. Along the x-axis f(x, 0) = h(e^(−(x−d)²) + e^(−(x+d)²)) = 2h·e^(−x²−d²)·cosh(2dx). Its second derivative at 0 is
    2h·e^(−d²)(4d² − 2), positive exactly when d² &gt; 1/2. Along the y-axis f(0, y) = 2h·e^(−d²−y²) always has a maximum at
    0. So the origin is a saddle exactly when **d &gt; 1/√2**; for d &lt; 1/√2 it is the top of a single merged peak (and at
    d = 1/√2 the second-derivative test along x gives 0).
26. Yes: the step from one level to the next is about Δc/|∇f| when Δc is small enough that |∇f| hardly changes over
    the step; the page writes "s ≈ Δc / |∇f|" and "about".
27. a_N = κ|v|² is the standard decomposition a = (d|v|/dt)T + κ|v|²N. For the speeding parametrization
    u = t²/2, the speed is |r′(u)|·du/dt = √(a² + b²)·t, so a_T = √(a² + b²).
