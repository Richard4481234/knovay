# Mathematical clarification report (Milestone 1.6)

Brief: make clear, on the pages themselves, what is an exact analytic quantity, what is a numerical approximation,
what is a schematic illustration, which physical model is assumed, and where it stops being accurate. Do not present
illustrative graphics as physically exact.

## Black hole and gravitational lensing (Physica)

Before this milestone the page's picture and its numbers were presented together without distinction, and three
statements were inaccurate.

| Item | Before | Now |
|---|---|---|
| Legend | "shadow (event horizon)" | "shadow (edge ≈ 2.6 r_s, outside the horizon)": the shadow's edge is at the critical impact parameter (3√3/2) r_s, not at the horizon |
| Explainer | "The image is a schematic … but it captures the real geometry" | the picture "shows these features in the right order and proportions to one another, but it is not a ray-traced image" |
| Explainer | "the mass of our Sun would be just ~3 km across" | "a horizon radius of about 3 km (about 6 km across)"; r_s ≈ 2.95 km is a radius |
| r_s constant | 2.95 km per solar mass | 2.95325 km per solar mass, from GM☉ = 1.32712440 × 10²⁰ m³/s² |
| Readouts | rounded to whole kilometres (the page showed "30 km" next to a static "29.5 km") | three significant figures |
| Under the picture | nothing | a note: exact = the numbers, schematic = the picture, with a link to the table |
| New table "What is exact and what is drawn" | — | six rows: exact formulas (r_s, photon sphere, ISCO; clock rate and redshift for a static clock), schematic (shadow size on a logarithmic display scale; orbit markers drawn without lensing), approximate model (point-mass weak-field lens equation with a display-chosen Einstein radius; no higher-order images), illustration (disk, Doppler brightening, lensed arcs, streaks) |
| Model stated | — | non-rotating (Schwarzschild) black hole; real ones spin (Kerr), which moves the ISCO |

The exact readouts are now checked by the verification script (2 new checks: r_s, photon sphere and ISCO against
2GM/c² for 1 to 10⁶ solar masses; clock rate and 1 + z at four radii). The picture is not checked, because it is
labelled as a schematic.

## Other flagship simulations reviewed

| Page | Issue found | Change |
|---|---|---|
| Double pendulum | "The Energy readout barely budges, confirming the simulation is faithful" | Energy is a check, not a guarantee: in a chaotic regime the drawn path departs from the exact path after some seconds even when energy holds. The page now says so. |
| Orbital mechanics | "a symplectic method that conserves energy beautifully" | Velocity Verlet does not conserve energy exactly; its error oscillates instead of accumulating. Also says the readouts come from Kepler's formulas at launch (exact for an unsoftened point mass). The softening warning added in M1.5 stays. |
| Epsilon–delta | "Largest δ possible"; success message "You could go as wide as δ = … and still succeed" | "Largest δ found", a note that it is a sampled search in steps of 0.005 (an estimate, not a proof; example 0.260 vs exact 0.2649), and a success message that says the true largest δ may be a little larger. |
| Taylor approximation | hint said the error "keeps shrinking" for entire functions (false at large \|x − a\|: for sin x at x = 10 the error first grows), "more terms mean a smaller error" inside the radius, and a point exactly on the radius was called "inside" | hints now say the error tends to zero (not necessarily at every step), that it can grow first far from the centre, and a point on the radius gets its own message (convergence there depends on the function and the side) |
| Projectile motion | none: "no air resistance" is stated in the description and the explainer | — |
| Area under the curve (Riemann) | none: the exact value comes from a closed-form antiderivative and is labelled "Exact" | — |
| Pythagorean theorem | none: the comparison is exact for the displayed values | — |
| Morley's theorem | none: the construction is exact up to floating point and the theorem is a theorem; the verification compares to 10⁻¹¹ | — |

## Where this is documented for readers

`/about/technology/` explains, for five of these simulations, the equations, the method, the checks with their
measured results (inserted from `data/verification.json` by the build), and the limits, with each statement marked
**Derived** or **Measured**. `tests/content/technology.test.mjs` fails if any code fact quoted there (step sizes,
sample counts, constants, integrators) no longer matches the simulation files.

## Not done

- No other Physica page was audited line by line in this milestone; the review covered the flagships and the
  black-hole page. Pages with similar "schematic" pictures (for example optics and relativity visualisations) should
  get the same exact-versus-drawn treatment in Milestone 2.
- The black hole's picture was not made more accurate (for example by ray tracing); only its labelling changed.
