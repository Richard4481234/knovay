# Calculo · Milestone 4A.2

## Scope

The main Knovay repository now serves five private explorers under `/dev/calculo/differential-equations/`. The local branch `knovay-4/4a2-numerical-oscillators` starts from the 4A.1 handoff `e2e63883ae1d3bab86c98e42f927ab390b06be8f`. The manifest records both new commits and the tree used to assemble the package.

### Three first-order comparisons

- E1 has a waiting-time slider for y′ = 2√|y|. From (a, 0), y = 0 and y = max(0, x − a − d)² agree in value and derivative until x = a + d. At departure both derivatives are zero. Afterward y′ = 2(x − a − d) on the second branch. The delay can range from 0 to 4. Moving off the axis prompts a return to the equilibrium.
- E2 checks exp(x/2) and 2 exp(x/2) independently against y′ = y/2 and y(0) = b. Both residuals vanish. Their initial values are 1 and 2. The comparison buttons change b. The original candidate entry remains available.
- E3 preserves the selected point while switching between the radial and vortex forms. The gold counterclockwise circle is an integration path. The teal trace follows (N, −M). On (cos t, sin t), the radial form pulls back to 0 and the vortex form to dt. The radial logarithmic potential is single-valued off the origin. One zero loop integral alone would be inconclusive. The vortex loop integral 2π rules out a single-valued global potential. Both integrals receive an independent quadrature check in the explorer.

## E4 · Numerical ODE methods

### Time grid and error definitions

The interval is 0 ≤ t ≤ 4 and h is one of 1/64, 1/32, 1/16, 1/8, 1/4, 1/2 and 1. This fixes the endpoint when comparing resolutions. Up to 256 steps are taken per method. Let Φ(t, y, h) be the result of a single method step.

| Method | Update |
| --- | --- |
| Euler | y + h f(t, y) |
| Improved Euler, also called Heun | With a = f(t, y) and b = f(t + h, y + ha), use y + h(a + b)/2 |
| Classical RK4 | Use the two half-time stages and the end stage with weights (1, 2, 2, 1)/6 |

The shared RK4 stage code lives in `assets/kv/calc/fieldline.js`. Earlier field lines still supply normalized directions, a step-doubling controller and domain enclosures. E4 supplies the ordinary vector (1, f) with a fixed time step. No arc-length normalization enters the time comparison.

At node n, local error is |Φ(tₙ₋₁, y(tₙ₋₁), h) − y(tₙ)|. This convention uses the unscaled one-step error. Global error is |Yₙ − y(tₙ)| with Y₀ = y(0). Local error is undefined at n = 0. Global error starts at zero. The log plots group zero and errors below 10⁻¹⁵ on the bottom line. The table gives the untransformed numbers. Values use floating-point arithmetic and comparisons near roundoff can lose accuracy.

| Family | Analytic reference, b = y(0) |
| --- | --- |
| y′ = λy | b exp(λt) |
| y′ = λ(y − cos t) − sin t | cos t + (b − 1) exp(λt) |
| y′ = y(1 − y/3) | 3b / [b + (3 − b) exp(−t)], including the equilibria 0 and 3 |
| y′ = y² | b/(1 − bt) before the pole at 1/b for b > 0. At b = 0 the solution is constant. |

The six presets include two exponential decay step regimes, a forced fast mode, exponential growth, logistic growth and finite escape. Inputs use up to two decimal places. The supported b range is 0 through 4. Decay rates lie in [−40, −0.01] and growth rates in [0.01, 2]. Computation stays on the initial branch. If a method exceeds magnitude 10⁸ or becomes nonfinite, the page stops that sequence and its global error. Other methods and exact-start local checks continue. Each interval on a graph joins computed nodes. The optional reference zoom clips lines at the display boundary.

### Stability

For the decaying linear mode, z = hλ and the perturbation multiplier R is the Taylor polynomial of exp(z) through degree 1, 2 or 4 respectively. The comparison with |R| = 1 uses rational arithmetic. At equality, the perturbation persists. Its sign alternates for negative R. At λ = −5 and h = 1/2, the multipliers are −3/2, 13/8 and 83/128. Halving h puts all three inside the stable range. Stability says how a perturbation changes. The error panel says how close the values are to the exact solution. The example with a smooth forced response shows how a fast decay mode can still constrain the steps.

The independent growth refinement measures the three expected orders on a smooth IVP. It provides evidence for that example only. Singularities, regularity, stiffness and rounding still matter.

## E5 · Second-order equations

### Homogeneous basis

The spring equation is m x″ + c x′ + k x = F₀ cos(Ωt). In the general homogeneous example the coefficients a, b, d multiply y″, y′, y and either of the last two coefficients may be negative. The leading coefficient stays positive. A general equation with a negative leading coefficient can be rescaled. The root decision uses the exact decimal discriminant D = c² − 4mk and α = −c/(2m).

| D | Basis |
| --- | --- |
| Positive | exp(r₁t) and exp(r₂t) |
| Zero | exp(αt) and t exp(αt), including the double zero root |
| Negative | exp(αt)cos(βt) and exp(αt)sin(βt), where β = √(−D)/(2m) |

For distinct real roots the second root is obtained from the product k/m to avoid subtracting close quantities. For a repeated root, x = [x₀ + (v₀ − αx₀)t] exp(αt). For complex roots the code uses sin(βt)/β = t sinc(βt). The displayed velocity is the derivative of the solution. The unitless general case allows growing modes. Its two scales are independent.

### Driven response

For c > 0, write Δ = k − mΩ² and H = Δ² + (cΩ)². A particular solution is A cos(Ωt) + B sin(Ωt), with A = F₀Δ/H and B = F₀cΩ/H. The homogeneous part starts at (x₀ − A, v₀ − ΩB). Its steady displacement amplitude is F₀/√H. For c² < 2mk the positive-frequency amplitude peak is √(k/m − c²/(2m²)). Otherwise the maximum over nonnegative frequencies is at zero.

For c = 0, the zero-start forced displacement is F₀[cos(Ωt) − cos(ω₀t)]/[m(ω₀² − Ω²)], where ω₀ = √(k/m). The implementation evaluates the difference through a sine product and sinc to remain well behaved near resonance. At exact resonance it becomes F₀ t sin(ω₀t)/(2mω₀). Matching the frequency locks Ω to ω₀ algebraically. The visible approximation is never used to determine exact matching. Positive damping makes the response bounded. Switching to a nonzero force by using the match button chooses 2 N when the previous force was zero.

The 12-second trace has 961 samples spaced 1/80 s apart, including t = 0. The plotted spring is schematic with displacement normalized to the largest sampled excursion. The force arrow represents direction and relative magnitude. Playback uses the same samples as the keyboard and pointer cursor. It starts only on request and stops after a change of settings or when the tab becomes hidden.

### Limits and connections

Spring ranges are mass 0.5–5 kg, stiffness 0.1–100 N/m, damping 0–30 N·s/m, force 0–10 N, directly entered drive 0.1–12 rad/s, position −5 to 5 m and velocity −8 to 8 m/s. The frequency lock follows √(k/m) over the full physical range. The general example also accepts first derivative coefficients down to −4 and position coefficients down to −10. This bounded family does not model nonlinear springs.

Physica accepts a narrower set of mass, stiffness and damping values and drive frequency in Hz. The link uses its existing setup parameters m, k, c and fd. It rounds Ω/(2π) to hundredths of a hertz. Physica uses a 2 N drive and its own initial state. If the setup cannot be represented, the explorer labels the link as the default Physica lab. The ZIP launcher routes the link to the local copy. In the standalone HTML, opening Physica is an explicit external navigation.

## Code and verification

`assets/kv/ode/methods.js` and `oscillator.js` compute results. `timeline.js` prepares plotted coordinates for the common SVG and Canvas renderer in `drawing.js`. `dynamics-guide.js` contains teaching copy, examples and the two local investigations. `dynamics.js` connects native controls, time inspection and playback to the existing worker lifecycle, stale-result protection and learning store. The two new investigations do not claim to complete the full guided activities scheduled for 4A.4.

From the main checkout with the siblings present, run the following commands. Playwright requires Chrome. Python's verification environment needs SymPy and mpmath. The launchers use only the standard library.

```sh
npm run check
npm run verify
node --test --test-concurrency=2 "tests/unit/*.test.mjs" "tests/content/*.test.mjs"
python -I -B tools/verify/ode4a1_check.py
python -I -B tools/verify/ode4a2_check.py
npx playwright test tests/e2e/ode4a1.spec.mjs tests/e2e/ode4a2.spec.mjs --workers=2
python -I -B tools/preview-ode.py Knovay-4A2.html
```
