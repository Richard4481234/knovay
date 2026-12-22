# Calculo 4A.3 · Series solutions and Laplace transforms

The two new pages sit under `/dev/calculo/differential-equations/` in the main Knovay checkout. Branch `knovay-4/4a3-series-laplace` starts at the reviewed 4A.2 snapshot `3e509bb6f67e458502c74fe1314c536336021948`. The archive manifest records the implementation revision and tree.

## E6 · Building a power series

Write z = x − a, y = Σ cₙzⁿ, c₀ = y(a), and for second-order equations c₁ = y′(a). Use c₋₁ = 0. Differentiating term by term gives coefficients (n+1)cₙ₊₁ for y′ and (n+1)(n+2)cₙ₊₂ for y″. Denote the latter by Dₙ. Matching equal powers for n ≥ 0 gives the following recurrences.

| Equation | Coefficient relation | Reference |
| --- | --- | --- |
| y″ + y = 0 | Dₙ = −cₙ | b cos z + v sin z |
| (1−x)y′ = y | (1−a)cₙ₊₁ = cₙ | b(1−a)/(1−x) |
| (1+x²)y′ + 2xy = 0 | (1+a²)cₙ₊₁ = −2a cₙ − cₙ₋₁ | b(1+a²)/(1+x²) |
| y″ = xy | Dₙ = a cₙ + cₙ₋₁ | Independent numerical trajectory |
| (1−x²)y″ − 2xy′ + 6y = 0 | (1−a²)Dₙ = 2a(n+1)²cₙ₊₁ + [n(n+1)−6]cₙ | Linear combination of P₂ and Q₂ |
| y′ = y | (n+1)cₙ₊₁ = cₙ | b exp z |
| y″ + y = x² | Dₙ = fₙ − cₙ | x² − 2 + (b−a²+2)cos z + (v−2a)sin z |

Here b = y(a), v = y′(a) and the nonzero forcing coefficients can occur at indices 0, 1 and 2 with values a², 2a and 1. For Legendre's equation use P₂(x) = (3x²−1)/2 and Q₂(x) = P₂(x) log(abs((1+x)/(1−x)))/2 − 3x/2. Their Wronskian is 1/(1−x²). The two initial conditions determine the combination on each ordinary interval.

For Airy's equation the comparison uses Knovay's existing RK4 stages on (x,y,v)′ = (1,v,xy). It starts at the center and integrates separately in both directions with eight substeps per plotted interval. The independent Python checks use the Airy functions Ai and Bi.

### Radius and domain

A real center from −2 through 2 in increments of 0.25 is supported. The initial data range from −5 to 5 with two decimal places. The truncation order N ranges from 1 through 24, including all N+1 coefficients even when some vanish. The shared Q arithmetic reduces fractions exactly. The 481 plotted samples use double precision and Horner evaluation.

- A vanishing leading coefficient rejects the center even if a special solution continues through it.
- For the nonzero geometric family the pole at 1 gives R = abs(1−a). For the other rational family the poles at ±i give R = √(1+a²). A zero initial value in either first-order family gives the zero polynomial.
- For Legendre's equation, (3a²−1)v = 6ab identifies multiples of P₂. Their series terminates. Otherwise the explorer reports convergence for distances strictly below the nearer singularity and leaves the exact radius unresolved.
- The remaining equations have entire coefficients after normalization and entire forcing. These solutions have infinite radius. The radius calculation never consumes the truncation order or the observed coefficient ratios.

Analytic reference curves stop at the ends of the initial ordinary interval. The finite polynomial remains available outside it. Sampled values are clipped only for rendering. The logarithmic difference view groups differences below 10⁻¹⁴ on its bottom line. Differencing close floating-point samples can lose relative accuracy.

## E7 · One-sided transforms

The explorer uses the integral of exp(−st)g(t) from zero to infinity. The horizontal coordinate of both graphs is time. The lower plot is the real integrand for the slider's value of s. The finite shaded area uses the existing adaptive Gauss–Kronrod quadrature over the active part of [0,8]. The signal is zero before a delay. The infinite result comes from the supported transform rules.

### Supported expressions

`transform-rules.js` uses the existing symbolic parser, differentiation, substitution and rational-polynomial identity checks. It combines like terms with exact rational coefficients. For a single term put u = s−a.

| Signal | Transform |
| --- | --- |
| exp(at)tⁿ, 0 ≤ n ≤ 6 | n!/uⁿ⁺¹ |
| exp(at) sin(ωt), ω > 0 | ω/(u²+ω²) |
| exp(at) cos(ωt), ω > 0 | u/(u²+ω²) |
| H(t−d)g(t−d) | exp(−ds)G(s) |
| f′(t) | sF(s)−f(0) |
| f″(t) | s²F(s)−s f(0)−f′(0) |

A delay is applied after any differentiation. The step uses its right-hand value at zero. The derivative controls act on the smooth input. Differentiation of jumps and distributional terms is outside this model.

The convergence half-plane is Re(s) > max a over surviving terms. A zero result has no poles and converges for every complex s. Exact cancellation can change the boundary after differentiation or inversion. The real slider ranges from −2 to 6. The infinite integral is withheld at or left of the boundary, even when substitution in a rational continuation would return a finite value.

Inverse recognition accepts sums of supported proper rational fractions. A quadratic is completed to (s−a)² + δ. Positive δ with rational square root gives a sine/cosine pair. Zero gives a repeated pole. Negative δ with rational square root of −δ gives two real exponentials. Constant numerators over a repeated linear factor through order seven are supported. A common exp(−ds) factor may be included. The reconstructed rational image must agree exactly by cross multiplication. Removable holes are interpreted by continuous extension.

Input has a 120-character limit. The bounded basis allows up to twelve combined terms, rates from −6 to 2, angular frequencies through 10, and nonnegative delays through 4 in quarter steps. Simple rational coefficients have magnitude at most 10,000 and denominators at most 1,000,000. Parser and algebra budgets may reject an expression sooner. An unsupported input such as `sin(t^2)` or `1/(s^2+2)` returns an explanation and clears prior results. These are rule recognitions. There is no general symbolic integration claim.

### Initial-value problems

For y′ + ky = A with y(0) = b, solve (s+k)Y = b + A/s. If k = 0 the solution is b + At. Otherwise it is A/k + (b−A/k)exp(−kt).

For y″ + 2ry′ + (r²+ω²)y = 0 with starting values b,v, solve [(s+r)²+ω²]Y = bs + v + 2rb. For ω > 0 the answer is exp(−rt)[b cos(ωt) + (v+rb)sin(ωt)/ω]. For ω = 0 it is exp(−rt)[b+(v+rb)t].

Rates k and r lie in [0,4], ω in [0,6] and starting values and constant input in [−5,5]. The browser checks the rational identity, differentiates the recovered function, tests its equation and evaluates the initial data before displaying a verified answer. A separate Python suite repeats the mathematical checks independently.

## Integration and reproduction

The shared generator in `assets/kv/ode/geometry.js` dispatches E6 and E7 to `series.js` and `laplace.js`. `analysis-plot.js` builds numeric paths for the existing SVG and Canvas renderer. `analysis-guide.js` holds examples and teaching notes. `analysis-lab.js` connects the worker runner, local progress, native controls and accessible inspection. These small investigations are separate from the three guided activities planned for 4A.4.

With the main repository and sibling checkouts in place, the verification commands are as follows. Browser checks use local Chrome and Playwright. The independent checks use Python with SymPy and mpmath.

```sh
npm run check
npm run verify
node --test --test-concurrency=2 "tests/unit/*.test.mjs" "tests/content/*.test.mjs"
python -I -B tools/verify/ode4a1_check.py
python -I -B tools/verify/ode4a2_check.py
python -I -B tools/verify/ode4a3_check.py
npx playwright test tests/e2e/ode4a1.spec.mjs tests/e2e/ode4a2.spec.mjs tests/e2e/ode4a3.spec.mjs --workers=2
python -I -B tools/preview-ode.py Knovay-4A3.html
```
