# Orbital mechanics (Physica)

`https://physica.knovay.com/orbital_simulator.html`

## Background

A small body launched near a massive star follows a conic section — circle, ellipse, parabola or hyperbola —
decided entirely by its starting position and velocity. The page lets students set the star's mass, the launch
distance, the launch speed (as a multiple of circular speed) and the launch angle, and shows the resulting orbit
and its elements.

## Equations

In units with G = 1, μ = M:

- acceleration: **a** = −μ **r** / |r|³
- circular speed v_c = √(μ / r₀); specific energy ε = v²/2 − μ/r; angular momentum h = |r × v|
- eccentricity vector **e** = ((v² − μ/r) **r** − (r·v) **v**) / μ, e = |**e**|
- semi-major axis a = −μ / (2ε); periapsis p/(1+e), apoapsis p/(1−e) with p = h²/μ
- period (bound orbits) T = 2π √(a³/μ) — Kepler's third law
- classification: e < 0.01 circular, < 0.99 elliptical, ≈ 1 parabolic, > 1 hyperbolic

## Assumptions

Two bodies, the star fixed (its mass ≫ satellite), Newtonian gravity, no relativity, no drag. To avoid dividing
by zero the integrator **softens** gravity: |r|² is replaced by |r|² + s² with s = 3 units.

## Implementation

- Velocity Verlet (kick–drift–kick), a symplectic method: energy errors oscillate instead of accumulating.
- Simulation speed is set so one reference period takes six seconds; each frame uses 80 substeps.
- The elements above are computed once from the launch state (exact Kepler formulas).

## Interactive examples

1. Speed 1.00 × v_c, angle 0°: a circle.
2. Speed 0.80: an ellipse with the launch point at apoapsis; read e and the period.
3. Speed √2 ≈ 1.41: the parabolic escape threshold (e ≈ 1).
4. Keep the speed and tilt the launch angle: same energy, so the same period and semi-major axis, different shape.

## Numerical verification

| Check | Result |
|---|---|
| Circular orbit (v = v_c), 10 orbits | radius stays within 0.135 units of 200 (the softening shifts it slightly) |
| Default ellipse (M = 1200, r₀ = 200, 0.8 v_c): period vs T = 2π√(a³/μ) | 324.1 vs 323.5 (0.19%; the softening makes the force slightly weaker near periapsis) |
| Periapsis and apoapsis vs elements | r_min 94.2 vs 94.1, r_max 200.0 vs 200.0 |
| Energy drift over 10 orbits | max 0.14% |
| Extreme settings (M = 5000, r₀ = 60, 0.2 v_c) | Keplerian periapsis 1.2 units, inside the 3-unit softening: the drawn path departs from the displayed elements |

## Change made in Milestone 1.5

When the computed periapsis is within 4 softening lengths of the centre, the page now adds: "passes within … u
of the centre: gravity is smoothed there, so the drawn path only approximates this ideal orbit". Previously the
page showed exact Kepler elements for an orbit it could not draw exactly.

## Limitations

- Softening (above); a real satellite at those settings would hit the star.
- The star does not move (no reduced-mass correction), fine for satellite ≪ star.
- Newtonian gravity only: no perihelion precession from general relativity.
