# 7. Human mathematical review worksheet (Milestones 3B and 3B.1)

**For a human reviewer, such as a mathematics teacher.** No human review has been done yet, and nothing in this
milestone claims one. This is the 3B worksheet with the 3B.1 changes: item 19 asks about the corrected paragraph on
principal curvatures, and items 31–37 (new) cover the Lagrange scaling defect, the same kind of defect elsewhere, and the
hub's new statements about how results are reported and checked.

**How to use it.** Each item asks you to work something out yourself, then compare it with the page. Please work each
item before reading the worked solutions, which are in a separate file (`07-worked-solutions.md`). For each item,
record **Agrees / Disagrees / Unclear**, and what you saw.

**Opening the preview.** In the review package, go to `preview/` and run `python3 -m http.server 8000` there, then
open `http://localhost:8000/dev/calculo-3d/`.

## The corrections (A, B, C)

1. On *Contour maps* (A4), type f = 0.00000001*(x^2+y^2). How many critical points does f have on the window, and of
   what kind? Then type x^4+y^4: what does the second-derivative test say at the origin, and what is the point really?
2. On *Cylindrical and spherical coordinates* (A8), convert (r, θ, z) = (1, −0.000000000001, 0) and
   (1, 2π − 0.000000000001, 0). What should θ normalise to in each case, and does the page agree?
3. On *Velocity, acceleration and curvature* (A7), type r(t) = (t, abs(t)^3, 0) at t = 0. What are the speed, the
   curvature and r‴(0)? Then type (t, 1e-13*t^2, 0) at t = 0: what is κ, and is there a unit normal?

## B1. Partial derivatives

4. For f = x²y + y³ at (1, 2), compute f_x, f_y, and the difference quotient [f(1.1, 2) − f(1, 2)]/0.1 exactly.
5. For f = |x| + y² at (0, 1), does f_x exist? Does f_y?
6. For f = xy(x² − y²)/(x² + y²) with f(0, 0) = 0, compute f_x(0, y) for y ≠ 0 and f_y(x, 0) for x ≠ 0. Then compute
   f_xy(0, 0) and f_yx(0, 0) from the definition. Does the page's explanation of why Clairaut's theorem is not
   contradicted match yours?

## B2. Tangent planes and linearization

7. For f = x² + y² at (1, 1), write the tangent plane and estimate f(1.1, 0.95). What is the error?
8. For f = √|xy|, show that f_x(0, 0) = f_y(0, 0) = 0 but f is not differentiable at the origin. Compute the error
   ratio (f − L)/r along the direction 45°, and compare with the page's exact table.
9. For f = √(x² + y²) at the origin: is there a tangent plane? Why does the page call this "proved"?

## B3. The gradient and directional derivatives

10. For f = 4 − x² − 2y² at (1, 1/2), compute ∇f and the directional derivative along v = (3, 4) (normalise v first).
    In which direction is the slope steepest, and what is that slope?
11. For f = x²y/(x⁴ + y²) with f(0, 0) = 0, compute D_u f(0, 0) from the definition for u = (cos θ, sin θ) with
    sin θ ≠ 0. Compare with ∇f(0, 0) · u. Why does the formula D_u f = ∇f · u fail here?

## B4. The chain rule

12. For f = x² + y² along r(t) = (2 cos t, 2 sin t), what is d/dt f(r(t))? Why?
13. For f = √(x² + y²): along r(t) = (t, 0), does d/dt f(r(t)) exist at t = 0? Along r(t) = (t², 0)? Is the chain rule
    applicable in either case?
14. With g(u, v) = (u cos v, u sin v) and f = x² + y², compute D(f∘g) at (2, π/3) as the product Df · Dg, and directly.
15. On the folium x³ + y³ = 3xy, find dy/dx at (3/2, 3/2). What happens at (0, 0)?

## B5. The Hessian and critical points

16. For f = x² + kxy + y², for which k is the origin a minimum, a saddle, or a point where the test is inconclusive?
    Give the eigenvalues as functions of k.
17. For f = x³ − 3x + y², find and classify the critical points.
18. For f = x⁴ + y⁴ and f = x⁴ − y⁴, what does the test say at the origin, and what is each point actually?
19. Read the page's paragraph on eigenvalues and principal curvatures (corrected in 3B.1). It says that at a critical
    point the Hessian's eigenvalues are the principal curvatures of z = f(x, y) with the upward unit normal, that away
    from critical points they generally differ, and that they can still agree at some points. Is each part correct,
    and is anything claimed that the mathematics does not support?

## B6. Extreme values on a region

20. Find the absolute maximum and minimum of f = x² − 2xy + 2y on the rectangle 0 ≤ x ≤ 3, 0 ≤ y ≤ 2.
21. For f = √(x² + y²) − x/2 on [−1, 1]², where are the extremes? Which candidate would a gradient-only method miss?
22. Tick "open region" for x² + y² − 2x on the disc. Which extreme is no longer attained, and why?

## B7. Lagrange multipliers

23. Maximise and minimise xy on x² + y² = 2. Give the points and λ. Interpret λ as the rate of change of the maximum
    value with c, where the constraint is x² + y² = c.
24. Minimise x² + 2y² on x + y = 3. Is there a maximum?
25. Minimise x on y² = x³. Why does the Lagrange system have no solution, and where is the minimum?

## The activities

26. *Walk uphill fastest*: at P = (1, 0.5) on 6 − x² − 2y², what are the steepest-ascent direction (in degrees) and
    the slope there? In which two directions is the slope 0?
27. *Is it a saddle?*: for x² + kxy + y², at which values of k does the activity's verdict change?
28. *The best box on a budget*: for an open box (no lid) with surface area S = 12, find the dimensions of largest volume,
    and λ. Check that ∇V = λ∇g there.

## 3B.1: results that must not depend on the size of the numbers

31. On *Lagrange multipliers* (B7), type f = 1e-14*x, g = 1e-14*(x^2+y^2) and c = 1e-14 (this is x on the unit circle).
    How many solutions of the Lagrange system and how many singular points of the constraint should there be? What
    are λ and the largest and smallest values? Does the page agree? (The 3B version listed 169 and 121.)
32. Keep that g and c, and type f = -1000*x. What should happen to the points, to λ, and to which point is the maximum?
    Then type g = 1e7*(x^2+y^2) with c = 1e6 (the circle of radius √(1/10)): what are the solutions and λ?
33. Type f = x, g = x^2+y^2 and c = 1e-13. Is the origin a point of the constraint? Is it a singular point? How does the
    page describe it?
34. Type f = x, g = x*y and c = 0. What is the set of solutions of the Lagrange system? Does the page claim isolated
    solutions, or a confirmed point of a curve of solutions?
35. On *The Hessian and critical points* (B5), type 1e-14*(x^2-y^2): what kind of point is the origin? Then type
    x^4+y^4: what does the second-derivative test say at the origin?
36. On *Extreme values on a region* (B6), type 1e-14*(x^2 - 2*x*y + 2*y) on the rectangle 0 ≤ x ≤ 3, 0 ≤ y ≤ 2 (the
    region of item 20). Which candidates are the largest and smallest, and should any of them tie? Then multiply by
    −1 instead.
37. On the Calculo 3D hub, read "What each kind of result means" and "How the mathematics has been checked". Is each
    statement accurate, and is anything overstated or understated?

## General

29. Did any page state something as proved that you consider only evidence, or the reverse?
30. Was any wording misleading for a student meeting the topic for the first time?
