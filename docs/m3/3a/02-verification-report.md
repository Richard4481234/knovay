# 2. Mathematical verification report (Milestone 3A)

**Result: 0 failures** in 77 099 checks (30 392 exact, 46 531 floating point, 176 heuristic), 1 unresolved case
(explained below), and all 27 planted errors caught. This is evidence about the presets and the seeded cases that were
exported, **not a proof for all expressions**: a numerical test suite cannot be one, and the checker says so in its
own output. No human mathematical review has been done yet (worksheet in report 8).

## 2.1 How the check works

1. `tools/verify/calc3a-export.mjs` runs the engine itself (the same modules the pages import) on every explorer's
   presets and on seeded random cases (seed 20261213), and writes its answers, including the float32 vertices that
   the 3D view would draw, to a JSON file.
2. `tools/verify/calc3a_check.py` checks those answers with SymPy and mpmath at 40 digits. It shares no code with the
   engine, and where a quantity can be computed two ways it uses the other one: conic types from the determinant of
   the conic's matrix curvature from |dT/ds| (the engine uses the
   cross product), lengths by mpmath quadrature, roots by bisection.
3. `tools/verify/calc3a_planted.py` copies the engine's answers, plants one error the way a bug would, and confirms
   the checker catches it, for 27 different errors.

All three run in CI (the "Calculo 3D mathematical verification" job); the last CI run on this branch passed. A local
run takes about five minutes on two cores.

Every comparison is reported in one of five kinds, never merged:

| Kind | Meaning | Count |
|---|---|---|
| **Exact** | decided exactly: rational arithmetic, or SymPy simplifying a difference to 0 | 30 392 |
| **Floating point** | compared at 40 digits, or for drawn vertices within single-precision rounding, with the tolerance stated per check | 46 531 |
| **Heuristic** | depends on sampling (pieces of a level surface, critical points found from a grid of starting points, reconstructions the engine reports only to double precision) | 176 |
| **Unresolved** | the engine said it could not decide; checked to be a fair refusal where possible | 1 |
| **Skipped** | none in this run | 0 |

## 2.2 What is checked, by area

| Area | Main checks (count) |
|---|---|
| Distances (A1) | |PQ|² exactly, the root's simplest form, midpoint, octant (504 each) |
| Spheres (A1) | centre and R² by completing the square by hand, kind (real, point, empty), radius, inside / on / outside (183–201 each) |
| Quadrics (A3) | kind from the signs (306); every trace's type by the determinant method (306); semi-axes, hyperbola axes, parabolas, the slopes of crossing lines; trace points on the surface and the plane (1184); parametrized points on the surface (3912); drawn float32 vertices on the surface and inside the window (3800 each) |
| Surfaces (A2) | every drawn vertex satisfies the expression's domain conditions as typed (7104) and lies on the graph or on the cut at the z-window (10 780 float, 12 065 window) |
| Contours (A4) | contour vertices on their level (556) |
| Critical points (A4) | the gradient vanishes (12), the second-derivative test agrees (12), the value is f there; the mountain's saddle is 4/e |
| Level surfaces (A4) | every drawn vertex within the solver's tolerance plus float32 rounding (8215); an empty level gives nothing; no false sheet at the pole of 1/x; pieces counted for the presets (7, heuristic) |
| Curves (A5–A7) | r′ and r″ against SymPy symbolically (36 each) and on generated curves at 40 digits (4200 each); speed, a_T, a_N, κ, τ exactly where the engine simplifies (25–31 each) and at 40 digits otherwise (≈600 each); τ undefined exactly where r′ × r″ = 0; frames orthonormal and right-handed (464 each); a = a_T T + a_N N (464); κ against |dT/ds| (464) |
| Lengths (A6) | against mpmath quadrature (212); the five examples' exact lengths; unchanged by t → 2t and t → −t (12 each); inscribed polygons below the length and increasing (848) |
| Coordinates (A8) | each conversion identity exactly (r cos θ = x and the others, about 125 each); θ in [0, 2π) and φ in [0, π] from +z; θ undefined exactly on the z-axis, φ exactly at the origin (127 each); the special-angle table (56); reconstruction claims (86 exact, 168 to floating point only, counted as heuristic); refusals of negative r, negative ρ and φ outside [0, π]; 2000 round trips |
| Activities | the mountain's peak, peak height, saddle height 2h·e^(−d²), the threshold d &gt; 1/√2, spacings and path slopes; the helix's closed forms (speed, a_T, a_N, κ, τ, arc length) against the general formulas (30 each) |

## 2.3 The unresolved case

One level-surface case: f = 1/x at a level, on a grid that straddles the pole x = 0. Where f changes sign across a
tetrahedron edge by jumping through the pole rather than crossing the level, the engine leaves that tetrahedron out and
counts it as "unresolved" instead of drawing a false sheet along x = 0. The checker confirms that no vertex was placed
on the pole (that is an exact check, "no false surface at the pole x = 0") and records the engine's refusal as
unresolved. The page reports the count in words ("left out where the sign change looks like a jump or a pole").

## 2.4 Planted errors (27 of 27 caught)

A distance's radicand off by one (√14 written √15); a wrong octant; a sphere centre with its sign flipped; a trace type
swapped; a quadric's kind swapped; a semi-axis wrong; a parametrized point off its surface; a drawn vertex of ln(x − y)
moved outside the domain; a contour vertex moved by 10⁻⁶; a level-surface vertex moved; a false sheet at the pole of
1/x; a wrong saddle; a length off by a relative 10⁻⁸; κ = 16/17 off by a relative 10⁻⁹; a frame's a_N (hence κ) off by
a relative 10⁻⁹; a frame vector not normalised; a left-handed frame (B = N × T); a torsion given for a straight line;
a wrong derivative; a reparametrization that changes the length; φ measured from the xy-plane; θ off by π/12; θ printed
as 0 on the z-axis instead of undefined; a refusal dropped; a round trip that does not return; the mountain's saddle
height wrong; the helix's curvature as a/(a² − b²).

These include every planted error listed in the 3A specification (`../08-math-specs-3a.md` §8.9). During development
one of them was at first **not** caught: a frame's κ off by a relative 10⁻⁹ passed the original tolerance. The
tolerances were tightened, with reasons, to 10⁻¹¹ for κ and 10⁻¹² for rebuilding a from its components. Separately, the
checker's own reference length was wrong for a curve with a corner where the speed is 0; it now splits the interval at
speed minima. No tolerance was loosened to make a check pass.

## 2.5 Other automated checks

- **Unit tests** (`npm test`, 245 tests, all pass): the 3A engine modules (`tests/unit/calc3a.test.mjs`: distances and
  spheres, quadric traces, coordinates with special and undefined angles and refusals, marching tetrahedra on a sphere,
  two components, an empty set, a cone through its apex and a pole, and the caps; critical points; a_T and a_N), the
  lesson schema and both activities' task states, and the 3A.0 tests unchanged.
- **Browser tests** (`tests/e2e/calc3d-explorers.spec.mjs`, desktop, tablet and mobile): each explorer's main
  readouts against known values in the page as served, keyboard workflows, investigations completing only from what
  the learner sets, links that restore state, the worker's progress, Cancel and stale-result handling, both
  activities' stages and storage. Report 10 has the full regression run.

## 2.6 What is not covered

- Expressions other than those exported. The exported cases are: every explorer's presets; 500 random pairs of rational
  points and 200 random spheres (A1); 300 random quadrics with random planes (A3); twelve surfaces chosen for their
  domains (square roots, logarithms, denominators, arcsine) (A2); eight level-surface cases (A4); 200 random curves
  built from t, t², t³, sin, cos, exp and arctan, besides the presets (A5–A7); 120 points from special values and 1000
  random round trips (A8). A learner can type other expressions; those rely on the same engine and on the 3A.0 checks
  of the sampler and of exact evaluation, but are not checked here.
- Pieces of a level surface or critical points that the sampling grid misses: counted as heuristic, and the pages say
  "others may exist".
- The drawings' appearance (colours, labels, what a learner sees): checked only by the browser tests and the
  screenshots, not by the mathematical check.
- Human review of the mathematics and of the explanations on the pages: not done (report 8).
