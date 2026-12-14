# 9. Proposed guided activities

**Status: proposal.** Eleven activities in the existing lesson framework (`assets/kv/learn/`): stages Predict,
Explore, Experiment, Explain, Practice and Mastery; tasks complete only from the learner's own actions; every number
an activity quotes is recomputed in a test; mastery questions use new numbers each attempt; progress stays in the
browser. Each has a simulation registered in `assets/kv/learn/sims/manifest.js`, built on the explorer's engine and
`view3d`. Every task's answer is checked exactly where the mathematics allows (as in Linearia's activities, where each
answer is the only one on its control's grid).

| Activity | Package | Explorers | Core question |
|---|---|---|---|
| Read the mountain | 3A | A4, A3 | Which surface does this contour map belong to? |
| Ride the helix | 3A | A6, A7 | Can you move at constant speed and still accelerate? |
| Walk uphill fastest | 3B | B3 | Which way is steepest, and how steep is it? |
| Is it a saddle? | 3B | B5 | What does the Hessian say, and when does it say nothing? |
| The best box on a budget | 3B | B7 | Where does a level curve just touch the constraint? |
| Turn the order around | 3C | C2 | How do the bounds change when the order changes? |
| Unwrap the disc | 3C | C3, C6 | Where does the r in r dr dθ come from? |
| Is this field conservative? | 3D | D4, D1 | Does the path matter, and does zero curl settle it? |
| Work against the wind | 3D | D3 | Which path costs least work, and why does direction matter? |
| Same boundary, different surfaces | 3E | E5 | Why is the flux of the curl the same through every cap? |
| What flows out | 3E | E6, E3 | Where does the flux through a closed surface come from? |

## 9.1 Read the mountain (3A)
- **Predict:** four contour maps and four surfaces; match two before seeing anything turn.
- **Explore:** drag the highlighted level up and down on a "mountain" with two peaks and a saddle; the slice moves on
  the surface and the curve on the map.
- **Experiment:** tasks: find the saddle's level (the two curves cross; checked from the level the learner sets, to the
  exact saddle value of the preset); find the steeper of two marked paths from the map alone.
- **Explain:** closely spaced contours mean steep, not high; contours meet only at critical levels.
- **Practice / mastery:** new mountains with new parameters; match maps to surfaces; identify a peak, a pit, a saddle.

## 9.2 Ride the helix (3A)
- **Predict:** a point moves round a helix at constant speed. Is its acceleration zero?
- **Explore:** play the motion with v and a drawn; change a and b.
- **Experiment:** find a moment when the speed is constant and a ≠ 0 (always, for a ≠ 0); make the curvature exactly
  1/2 with a = 1 (b = ±1); make a_T non-zero by switching to a parametrization with changing speed.
- **Explain:** a = (d|v|/dt) T + κ|v|² N; turning needs acceleration.
- **Mastery:** κ, a_T and a_N for new helices and a circle traced at changing speed.

## 9.3 Walk uphill fastest (3B)
- **Predict:** standing on a hill, is the steepest way up along the contour line, across it, or at an angle?
- **Explore:** turn a direction arrow at a point; the slope D_u f updates; the gradient is shown on demand.
- **Experiment:** find the direction of greatest slope (to within the control's step, checked against ∇f/|∇f|); find a
  direction with slope 0 (along the contour); find the greatest slope's value (|∇f|).
- **Explain:** D_u f = ∇f · u = |∇f| cos θ; why the gradient is perpendicular to the level curve.
- **Mastery:** gradients and directional derivatives at new points of new functions, exact answers.

## 9.4 Is it a saddle? (3B)
- **Predict:** classify three critical points from their surfaces alone.
- **Explore:** move between critical points; the quadratic approximation and the Hessian's eigenvectors appear.
- **Experiment:** find the parameter value where a minimum becomes a saddle (D changes sign, an exact value); meet
  x⁴ + y⁴ and x⁴ − y⁴, where D = 0 and the test says nothing.
- **Explain:** the second-derivative test as the signs of the Hessian's eigenvalues.
- **Mastery:** classify critical points of new polynomials, including an inconclusive case.

## 9.5 The best box on a budget (3B)
- **Predict:** a box with no lid uses 12 m² of material: guess the dimensions that hold the most.
- **Explore:** move along the constraint surface (reduced to two variables), with the volume's level curves.
- **Experiment:** find the optimum (x = y = 2, z = 1, volume 4: checked exactly from the controls' grid); find where
  ∇V and ∇g are parallel; change the budget and read λ as the change in the best volume.
- **Explain:** the level curve touching the constraint; why the method needs ∇g ≠ 0.
- **Mastery:** new budgets and a closed box, exact answers.

## 9.6 Turn the order around (3C)
- **Predict:** ∫₀¹ ∫ₓ¹ e^{y²} dy dx cannot be done in this order. Will the other order help?
- **Explore:** the triangle 0 ≤ x ≤ y ≤ 1 swept by vertical and by horizontal slices.
- **Experiment:** set the new bounds (0 ≤ x ≤ y, 0 ≤ y ≤ 1) on the controls; the integral becomes ∫₀¹ y e^{y²} dy =
  (e − 1)/2, computed exactly; a second region that must be split in one order.
- **Explain:** bounds come from the region, not from the numbers; Fubini's condition.
- **Mastery:** reverse the order for new regions.

## 9.7 Unwrap the disc (3C)
- **Predict:** a polar rectangle with Δr = 0.1 and Δθ = 0.1 near r = 3: is its area 0.01?
- **Explore:** move the polar rectangle outward and watch its area grow with r; switch to the Jacobian laboratory's view
  of the polar map.
- **Experiment:** find a cell whose area is exactly twice another's of the same Δr and Δθ (its middle radius twice as
  large: the exact area is Δr Δθ times the middle radius); compute the area of a disc with and without the factor r and
  see which is πR².
- **Explain:** det J = r for (r, θ) → (r cos θ, r sin θ).
- **Mastery:** polar integrals over new regions.

## 9.8 Is this field conservative? (3D)
- **Predict:** in the field (−y, x)/(x² + y²), is the work around the unit circle zero?
- **Explore:** draw two paths with the same ends and compare the two integrals.
- **Experiment:** find two paths with different integrals (one passing each side of the origin); check curl = 0 away
  from the origin; find the potential θ on a region that excludes a ray.
- **Explain:** the curl test needs a simply connected region.
- **Mastery:** decide for new fields and regions; find potentials where they exist.

## 9.9 Work against the wind (3D)
- **Predict:** in a steady wind, is the work the same along a straight path and a curved one?
- **Explore:** a non-conservative field; three paths; reverse a path.
- **Experiment:** find the path with the least work among a family; show that reversing flips the sign.
- **Explain:** ∫ F · dr as the sum of tangential components; work depends on the path unless F is conservative.
- **Mastery:** work along new paths.

## 9.10 Same boundary, different surfaces (3E)
- **Predict:** for F = (−y, x, 0), the flux of curl F through the flat unit disc is 2π. Through a hemisphere with the
  same edge?
- **Explore:** drag the cap's height; both sides of Stokes' theorem update.
- **Experiment:** make the surface's normal and the boundary's direction disagree and see the sign; find the field in the
  set for which the theorem does not apply, and the hypothesis it breaks.
- **Explain:** inner edges cancel; the orientation rule.
- **Mastery:** compute one side the easy way for new fields and surfaces.

## 9.11 What flows out (3E)
- **Predict:** the field r/|r|³ has divergence 0 away from the origin. What is its flux through a sphere around the
  origin?
- **Explore:** move and resize a sphere; flux through it and through small boxes.
- **Experiment:** find a sphere with flux 0 (one not enclosing the origin) and one with flux 4π; for (x, y, z) find the
  flux through a cube of side 2 (div = 3, flux 24).
- **Explain:** the divergence theorem and why the origin matters.
- **Mastery:** fluxes through new closed surfaces by the easier side.
