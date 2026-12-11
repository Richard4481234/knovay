# Double pendulum (Physica)

`https://physica.knovay.com/double_pendulum_simulator.html`

## Background

Two rigid, massless rods (lengths L₁, L₂) with point masses m₁, m₂, the second hanging from the first, swinging
in a vertical plane under gravity g = 9.8 m/s². It is the standard example of a simple mechanical system whose
motion is chaotic: deterministic, yet so sensitive to its starting angle that two releases 0.5° apart soon move
completely differently.

## Equations

Angles θ₁, θ₂ from the downward vertical, angular velocities ω₁, ω₂, and Δ = θ₁ − θ₂. From the Lagrangian
L = T − V with

- T = ½ m₁ L₁² ω₁² + ½ m₂ (L₁² ω₁² + L₂² ω₂² + 2 L₁ L₂ ω₁ ω₂ cos Δ)
- V = −(m₁ + m₂) g L₁ cos θ₁ − m₂ g L₂ cos θ₂

the Euler–Lagrange equations solved for the angular accelerations are (as in the page's `deriv`):

```
θ₁'' = [−g(2m₁+m₂) sin θ₁ − m₂ g sin(θ₁ − 2θ₂) − 2 sin Δ · m₂ (ω₂² L₂ + ω₁² L₁ cos Δ)] / [L₁ (2m₁ + m₂ − m₂ cos 2Δ)]
θ₂'' = [2 sin Δ · (ω₁² L₁ (m₁+m₂) + g (m₁+m₂) cos θ₁ + ω₂² L₂ m₂ cos Δ)]           / [L₂ (2m₁ + m₂ − m₂ cos 2Δ)]
```

Total energy E = T + V is conserved when damping is zero.

## Assumptions

Rigid massless rods, point masses, frictionless pivots, uniform gravity, motion in a plane. The optional damping
multiplies both angular velocities by (1 − c·h) each step: a simple, non-physical-law drag meant to show energy
loss, not a model of air resistance.

## Implementation

- State [θ₁, θ₂, ω₁, ω₂]; classical fourth-order Runge–Kutta (`rk4`).
- Each animation frame (≈ 1/60 s) is split into 8 RK4 substeps (h ≈ 2.1 ms).
- The "chaos twin" integrates a second pendulum released 0.5° further, with the same steps.
- The trace draws the lower mass's path.

## Interactive examples

1. Start at 20°: the motion is nearly periodic; turn on the chaos twin and the two stay together.
2. Start at 120° with the twin: they agree for a few seconds, then separate completely.
3. Set m₁ = 4, m₂ = 0.5: the upper pendulum barely notices the lower one, which behaves like a driven pendulum.
4. Add damping 0.2 and watch the energy drain and the motion settle.

## Numerical verification (`tools/flagship/verify.mjs`)

| Check | Result |
|---|---|
| `deriv` against an independent derivation (2×2 mass-matrix solve of the Euler–Lagrange equations), 2,000 random states, masses and lengths | max relative difference **1.9·10⁻¹⁴** |
| Energy conservation, 60 s from 120° (chaotic), the page's own step | max ΔE = **1.8·10⁻⁷** of the energy scale (m₁+m₂)gL₁ + m₂gL₂ |
| Small oscillations, m₁ = m₂, L₁ = L₂ = 1: normal modes ω² = (g/L)(2 ∓ √2) | slow 2.3959 vs 2.3960 rad/s, fast 5.7833 vs 5.7844 rad/s |
| Sensitivity: twins 0.5° apart after 20 s | |Δθ₂| = 15 rad at 120°, 0.008 rad at 10° |

## Limitations

- RK4 is not symplectic: over very long runs energy drifts slowly (here negligible over minutes).
- Damping is a velocity rescaling, not a physical drag law.
- Because the motion is chaotic, any two computers (or step sizes) will eventually disagree on the exact path;
  that is the physics, not an error, and the page says so.
