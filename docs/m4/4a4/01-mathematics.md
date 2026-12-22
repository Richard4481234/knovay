# Calculo 4A.4 · Systems and phase portraits

## Model and limits

E8 solves the autonomous, homogeneous system \(u'=Au,\ u=(x,y)^T\) for a constant real two by two matrix. Each coefficient ranges from −6 to 6. Initial coordinates range from −5 to 5 and −4 to 4 respectively. All six inputs accept hundredths. The graph uses equal length units. The time inspector provides 481 states from 0 to 6, including both endpoints. Moving the initial point leaves the matrix unchanged.

Linearia's rational parser, exact linear algebra and two-dimensional eigensolver supply the trace \(T\), determinant \(D\), discriminant \(\Delta=T^2-4D\), eigenvalues and eigenspaces. A zero row means the corresponding derivative vanishes everywhere. Otherwise the perpendicular to the row spans its nullcline. Stationary states make up the intersection of the two nullclines. The highlighted equilibrium line can coincide with a nullcline and an eigenline.

## Decisions at the origin

| Condition | Geometry | Stability |
| --- | --- | --- |
| Zero matrix | Plane of equilibria | Lyapunov stable without attraction |
| Rank one and zero trace | Nilpotent shear with a line of equilibria | Unstable through linear drift |
| Rank one and negative trace | Attracting line of equilibria | Lyapunov stable without attraction to the origin for every nearby state |
| Rank one and positive trace | Repelling line of equilibria | Unstable |
| Negative determinant | Saddle | Unstable despite one contracting direction |
| Positive determinant and negative discriminant | Center at zero trace, otherwise a spiral | Lyapunov stable at zero trace, asymptotically stable for negative trace, unstable for positive trace |
| Positive determinant and positive discriminant | Node with two real eigendirections | Asymptotically stable for negative trace, unstable for positive trace |
| Positive determinant and zero discriminant | Star when scalar, otherwise defective | Same sign rule as a node |

All asymptotically stable origins are also Lyapunov stable. A trajectory can grow temporarily in a stable system. A bounded orbit alone does not prove that all nearby trajectories remain close. The matrix classification holds for all forward times, even when the trajectory has left the finite plot.

## Evaluation

Put \(\alpha=T/2\) and \(B=A-\alpha I\). Cayley–Hamilton gives \(B^2=(\Delta/4)I\). For nonzero discriminant let \(\beta=\sqrt{|\Delta|}/2\).

| Sign of Δ | Formula for \(\exp(tA)/\exp(\alpha t)\) |
| --- | --- |
| Negative | \(I\cos(\beta t)+B\sin(\beta t)/\beta\) |
| Zero | \(I+tB\) |
| Positive | \(I\cosh(\beta t)+B\sinh(\beta t)/\beta\) |

For distinct real roots \(r>s\) the implementation uses the equivalent \(e^{rt}p+e^{st}q\), where \(p=(A-sI)u_0/(r-s)\) and \(q=u_0-p\). It computes each projection independently. Rational spectra use exact projections so that a seed exactly on a saddle's contracting line has no growing component. For small root separations it evaluates \(e^{st}(u_0+\operatorname{expm1}((r-s)t)p)\). A stationary seed is returned unchanged. Applying the solution to each standard basis column gives the displayed transition matrix. Rounding and cancellation can make multiplication by displayed entries inaccurate in a strongly expanding system.

The SVG and Canvas backends use the same clipped paths. Field glyphs represent direction only. The white ring tracks time at the chosen start. The selected curve is sampled every 1/80 time unit. Background paths are illustrative, with 241 samples per seed and a shorter interval for fast rotation. The worker yields repeatedly, and the common job runner cancels or rejects superseded results. With no worker available the same computation runs cooperatively on the page.

Linearia receives the matrix and vector via its existing URL format. Its transformation explorer evaluates \(Au_0\), the initial velocity. A zero vector has no direction, so the eigenvalue page gets only the matrix in this case.

## Guided investigations

1. **Predict the future** uses \(y'=ry(1-y/3)\), with time measured in years and population in thousands. The shared logistic formula has equilibria 0 and 3. For positive starts the solution is \(3/[1+(3/y_0-1)e^{-rt}]\). An empty pond remains empty. Varying the rate changes the slope field. Varying the start selects another solution in that field.
2. **Why smaller steps matter** uses \(y'=-ky,\ y(0)=1\). On a fixed horizon of 2, the six grids have \(h=2^{-1-j}\), \(0\le j\le5\). The two amplification factors are \(1+z\) and \(\sum_{n=0}^4 z^n/n!\), with \(z=-kh\). The readouts compare each final value to \(e^{-2k}\). Magnitude one is the stability boundary. The measurements round to six decimal places.
3. **Will the system recover?** uses \(x'=v,\ v'=-x-cv\). The initial state is a positive displacement at rest. The characteristic polynomial is \(\lambda^2+c\lambda+1\). Total energy has derivative \(-cv^2\). Students distinguish a center from a damped spiral, critical damping and negative damping. The endpoint is a finite observation at time 8.

The three activities use the site's lesson runtime. Each requires two predictions, four simulation tasks, paired measurements with one variable held constant, two correct practice answers and a randomized mastery check with at least three first-attempt successes out of four. The local Calculo ODE store records progress. It cannot synchronize between devices. A blocked storage environment supports work within the current page.

## Reproduction

Apply the source patches to the matching repositories first. Use a Node environment with the project's test dependencies, Chrome, and a Python environment containing SymPy and mpmath.

```sh
node tools/build.mjs --check
node tools/build.mjs --verify
node --test --test-concurrency=2 "tests/unit/*.test.mjs" "tests/content/*.test.mjs"
python -I -B tools/verify/ode4a1_check.py
python -I -B tools/verify/ode4a2_check.py
python -I -B tools/verify/ode4a3_check.py
python -I -B tools/verify/ode4a4_check.py
npx playwright test tests/e2e/ode4a1.spec.mjs tests/e2e/ode4a2.spec.mjs tests/e2e/ode4a3.spec.mjs tests/e2e/ode4a4.spec.mjs --workers=2 --timeout=60000
python -I -B tools/preview-ode.py Knovay-4A4.html
```

The earlier mathematical specifications are in the repository under `docs/m4/4a1` through `docs/m4/4a3`. The verification scripts in the review archive are reference copies. Their imports resolve from the source checkout.
