# 8. Human mathematical review worksheet (Milestone 3A)

**For a human reviewer, such as a mathematics teacher.** No human review has been done yet; nothing in this milestone
claims one. Each item asks you to work something out yourself, then compare it with the page. The worked solutions are
in a separate file (`08-worked-solutions.md`): please work each item before reading them.

Open the private preview (review package, `preview/`: run `python3 -m http.server 8000` there and open
`http://localhost:8000/dev/calculo-3d/`). For each item record **Agrees / Disagrees / Unclear**, and what you saw.

## A1. Coordinates and distance in space

1. Choose the example "(−1, 2, 0) and (3, −2, 7)". Compute |PQ| by hand. Does the page agree, and is the box drawn with
   edges 4, 4 and 7?
2. Choose "The sphere x² + y² + z² − 2x + 4z = 4". Complete the square yourself. Are the page's steps, centre and
   radius right? Is the origin inside, on or outside the sphere?
3. Type P = (−2, 0, 5). Which octant, if any, is it in? What does the page say?

## A2. Functions of two variables

4. For f = ln(x − y), state the domain and the range. Compare with the page's domain map (is the line y = x shown as
   excluded?) and its stated range.
5. For f = (x² − y²)/(x² + y²), is the page right that f has no limit at the origin? Give two paths that show it.
6. Type f = sqrt(x*y). Sketch its domain. Does the shaded map agree, including the axes?

## A3. Traces and quadric surfaces

7. For x² + y² − z² = 1, find the traces in x = 1 and in x = 2. Compare the types and standard forms with the page.
8. Starting from x² + y² − z² = 1, change one sign to get a hyperboloid of two sheets. Which sign, and why does the
   number of sheets depend on it?
9. For z = y² − x², what is the trace in z = 0? In y = 1?

## A4. Contour maps and level surfaces

10. For the example "Two peaks and a saddle", f = 2e^(−((x−1)²+y²)) + 2e^(−((x+1)²+y²)), show that the origin is a
    saddle and find its height exactly. Does the page's critical-point list agree?
11. Contour lines 0.25 apart: near the probe point (1/2, 1/2), estimate their spacing on the map from |∇f|. Does the
    page's "Steepness" line agree?
12. In the level-surface tab, x² + y² − z² = c for c = 1, 0 and −1: what surface is each? Does the page draw and
    describe them correctly (one piece, a cone, two pieces)?

## A5. Curves in space

13. For the helix (cos t, sin t, t/4), what parametrization traces the same set twice as fast, and on what interval?
    Press "Twice as fast": does the page do what you expect?
14. Find the t in [0, 1] where the twisted cubic (t, t², t³) crosses the plane x + y + z = 1, to three decimals.

## A6. Tangent vectors and arc length

15. Show that the length of (t, t², (2/3)t³) on [0, 1] is 5/3. Does the page agree, and does its quadrature?
16. For the cusp (t², t³, 0), what is r′(0)? Is the unit tangent defined at t = 0? What does the page say?
17. Why is Lₙ, the inscribed polygon's length, never larger than L? Check Lₙ for n = 1, 4, 16, 64 on the helix.

## A7. Velocity, acceleration and curvature

18. For the helix (a cos t, a sin t, bt), derive κ = a/(a² + b²) and τ = b/(a² + b²). Check the page at a = 1, b = 1/4
    (κ = 16/17, τ = 4/17).
19. For "Speeding up round a circle", (cos t², sin t², 0), compute a_T and a_N at t = 1. Compare with the page.
20. For the line (t, 1 + 2t, 3 − t), the page says N and B are not defined. Do you agree? What about τ?

## A8. Cylindrical and spherical coordinates

21. Convert (−1, √3, 0) to cylindrical and spherical coordinates. Does the page agree, including φ = π/2?
22. Enter the spherical point (2, π/3, π/6). What are its Cartesian coordinates?
23. Describe the solid inside the sphere ρ = 2 and inside the cone φ = π/6 by bounds, then enter it. Is the region
    drawn what you expect?
24. Where is θ undefined? Where is φ undefined? Does the page say "undefined" there (never 0)?

## The activities

25. Read the mountain: for which d does the mountain have a saddle? Is the page's threshold 1/√2 right?
26. Read the mountain, Explain stage: is the statement "spacing ≈ Δc/|∇f|" stated with the right caveat (it is an
    approximation for small steps)?
27. Ride the helix: is the claim "a_N = κ·speed²" right, and is the speed-up parametrization's a_T = √(a² + b²) right?

## General

28. Are any statements on these pages mathematically wrong, misleading, or claimed more strongly than shown
    (for example, a sampled picture presented as exact, or a count of pieces presented as complete)?
29. Are the conventions (right-handed axes; φ from the positive z-axis; θ in [0, 2π)) stated clearly enough on each page
    that uses them?
30. Anything else a student is likely to misread?
