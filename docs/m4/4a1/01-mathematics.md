# Calculo · Differential equations · Milestone 4A.1

## Scope and placement

The private hub is `/dev/calculo/differential-equations/` in the main Knovay checkout. This package covers E1, E2 and E3. The existing Slope Fields lab remains available. No shared solver or published course, lesson, database, analytics, registry or deployment configuration changes here. The generator permits an extra path segment on development labs when the first segment matches the product. Public lab paths retain the single-segment check. All four preview pages are generated under `dev` and carry noindex.

The local review branch is `knovay-4/4a1-differential-equations`, based on `d2fdb2f4a35eb728050bf37d5e2511ce4ac86ff3`. The packaged manifest supplies the final source commit, tree and patch order.

## Explorer contracts

### E1 · Direction fields and solution curves

For each real right side f, use the vector field (1, f). Its integral curves where defined have dy/dx = f. The arrows are represented by 285 possible short tangent marks. Segments that cannot be certified in the expression domain are omitted. The drag grid uses tenths. Number inputs allow hundredths within −5 ≤ x ≤ 5 and −4 ≤ y ≤ 4. A and B have separate starting values.

A constant y = c is a solution on an interval when f(x, c) vanishes identically and is defined there. The check tests every half unit in the displayed vertical range and each selected height. It requires interval containment across the horizontal window and an exact zero after substitution. This deliberately finite search can miss other roots. A zero right side without restrictions admits every constant.

The smoothness check recognizes compositions of smooth elementary functions and integer powers on a certified neighborhood. Continuity establishes local existence and a continuous partial derivative in y is sufficient for local uniqueness. The app leaves other cases open unless a direct example settles them. For y′ = 2√|y| at (a, 0), both y = 0 and y = max(0, x − a − 1)² solve the IVP. The delayed solution is differentiable at departure with derivative zero. Nonzero seeds use the explicit branch u|u|, where u = x − a + sign(b)√|b| for start (a, b). Local uniqueness away from the axis does not imply a unique extension through the axis.

For y′ = (y + 1)/x the two sides of x = 0 are separate. A blank or clipped part of the graph never establishes that a solution ceases to exist.

### E2 · First-order equations

Let y(a) = b, t = x − a and s = (x² − a²)/2. The page covers eight families. Rates k and capacities K are positive. Linear coefficients p can be negative or zero.

| Model | Initial-value solution | Constants retained |
| --- | --- | --- |
| y′ = ±ky | b exp(±kt) | 0 |
| y′ = ky(1 − y/K) | K / [1 + (K/b − 1) exp(−kt)] for b ≠ 0 | 0 and K |
| y′ + py = q | q/p + (b − q/p) exp(−pt) | q/p |
| y′ + py = x | H(x) + [b − H(a)] exp(−pt), H(x) = x/p − 1/p² | None |
| y′ + pxy = qx | q/p + (b − q/p) exp(−ps) | q/p |
| y′ = xy | b exp(s) | 0 |
| y′ = y² | b / (1 − bt) | 0 |

Growth and decay occupy separate choices. At p = 0 the three linear rows reduce to b + qt, b + s and b + qs respectively. When both p and q vanish, all constant solutions survive in the constant input and variable coefficient families. The integrating factors are exp(px) for constant coefficients and exp(px²/2) for the variable coefficient. At b = 0 and b = K the logistic solution is returned directly.

For y′ = y² and b ≠ 0 the pole is a + 1/b. For logistic growth with b outside [0, K], the pole is a + ln(1 − K/b)/k. The probe follows the interval containing a. The other branch is inaccessible even when evaluating the algebraic expression there would produce a finite number.

The checker differentiates g(x), forms g′ − f(x, g(x)) and independently evaluates g(a) − b. It retains the original domain including cancelled factors. The shared rational normal form can prove a zero numerator after replacing identical exponential subexpressions with the same auxiliary variable. Failure to prove zero in this larger polynomial ring is inconclusive. An exact verdict requires both identities, recognized smooth syntax and an interior neighborhood. Point tests may exhibit a numerical mismatch at relative scale 10⁻⁸. They cannot certify an identity. Equivalent formulas outside this bounded method can remain unresolved. No claim of a full domain for an arbitrary proposed expression is made.

### E3 · Exact differential equations

Given M dx + N dy = 0, compare Mᵧ and Nₓ and test potentials with the shared gradient verifier. In the smooth full-plane case, equality suffices for global exactness. On other open domains equality gives local potentials. An explicit single-valued potential verified on the whole domain can establish global exactness even on a punctured plane.

The presets include x² + y², x²y + x + y², sin(x) + y² and ln(x² + y²)/2. The last has a puncture at the origin. The vortex (−y, x)/(x² + y²) has matching mixed partials away from zero. On the counterclockwise unit circle it pulls back to dt. The integral is 2π, ruling out a single-valued global potential. Adaptive Gauss–Kronrod quadrature cross-checks that analytic result. The two punctured-plane shortcuts are specific to the indicated inputs. Algebraically equivalent custom expressions may receive only a local or unresolved classification.

The displayed tangent (N, −M) is orthogonal to (M, N). When a potential F is verified, this follows a component of F = F(a, b), including vertical tangents. At a critical point a regular curve cannot be inferred. When no potential is verified, the page only labels a tangent trace. The graph does not enumerate all connected components.

## Implementation and bounds

- `assets/kv/ode/equations.js` uses Calculo's symbolic expressions, exact rationals, domain checks, rational identities, potential construction and numerical quadrature. The input limit is 110 characters per formula, five powers, up to nine consecutive digits and 65 simplified expression nodes. The parser retains its own limits.
- `geometry.js` uses the existing normalized flow solver. Steps are by arc length. Per direction the initial step is 0.04, minimum 10⁻⁵, maximum 0.075, maximum 600 accepted steps or 32 units. Absolute and relative local targets are 10⁻⁹ and 10⁻⁸. These local targets give no global error guarantee. An extra enclosure check bounds E3 steps near zero tangents and domain holes. Return near the start is numerical evidence only.
- `worker.js` runs a generator in short slices between stages. The shared job runner coalesces edits, drops old responses and handles cancellation and local fallback. A single symbolic or flow stage is synchronous. Slices are cooperative, with no promise of a hard real-time deadline.
- `drawing.js` reuses Calculo's planar transform and path builder. SVG and `?renderer=canvas` render identical world coordinates. The existing OGL and Canvas 3D backends are unchanged. These are two-dimensional explorers.
- `guide.js` holds examples, explanations and three small investigations. `explorer.js` connects the drawing to native inputs and the lab progress store. Only local investigation progress is recorded under `kv-learn:lab:calculo-ode`. Typed formulas are not stored. The three full guided activities and pathway belong to 4A.4.
- `tools/preview-ode.py` packages a portable copy of the three pages and their local modules and fonts. It uses an in-file worker bootstrap for local browser origins. Its navigation is limited to the three explorers. The full preview carries the surrounding Knovay site.

## Verification commands

Use the main checkout with the sibling handoff repositories present. Python needs SymPy and mpmath for the independent reference checks only. Browser tests need Playwright and Chrome. The private preview launchers need only the Python standard library.

```sh
npm run build
npm run check
npm run verify
npm test
python -I -B tools/verify/ode4a1_check.py
npx playwright test tests/e2e/ode4a1.spec.mjs --workers=2
node tools/scan-secrets.mjs .
python -I -B tools/preview-ode.py Knovay-4A1.html
```

The independent checker exports the actual equations, answers and sampled points and checks them with SymPy and 50-decimal mpmath. The tested absolute limits are 10⁻⁷ radians for direction, 4 × 10⁻⁶ for interior trajectories and level values, 10⁻⁹ for probes, 10⁻¹¹ for circulation and 10⁻¹² for the other explicit quantities. A four-step-size refinement of y′ = y must reduce its error by a factor greater than ten at each halving. This one check is evidence for this smooth example. Interpolated clipping endpoints are excluded from RK4 pointwise comparisons. The checker lists their count. Ten deliberate mutations are applied to copies of the outputs and must fail the intended checks.
