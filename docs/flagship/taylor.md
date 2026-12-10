# Taylor approximation (Calculo)

`https://calculo.knovay.com/taylor_series.html`

## Background

Near a point a, a smooth function is approximated by the polynomial
P_n(x) = Σ_{k=0}^{n} c_k (x − a)^k with c_k = f^{(k)}(a)/k!. Inside the radius of convergence the error shrinks as
n grows; outside it the polynomials diverge, however many terms are added. The page lets students choose the
function, the centre a (−2.5 to 2.5), the degree n (0 to 14) and a probe point x, and shows the curve, the
polynomial and the error.

## Coefficients the page uses

| f | c_k about a | radius of convergence |
|---|---|---|
| eˣ | eᵃ / k! | ∞ |
| sin x | sin(a + kπ/2) / k! | ∞ |
| cos x | cos(a + kπ/2) / k! | ∞ |
| ln(1+x) | ln(1+a) for k = 0; (−1)^{k−1} / (k (1+a)^k) | 1 + a |
| 1/(1−x) | 1 / (1−a)^{k+1} | |1 − a| |
| √(1+x) | (½ choose k) (1+a)^{½−k} | 1 + a |

Lagrange remainder: |f(x) − P_n(x)| ≤ max|f^{(n+1)}| · |x − a|^{n+1} / (n+1)! between a and x.

## Numerical verification

| Check | Result |
|---|---|
| All coefficients for the 6 functions, centres a = 0, 0.5, −0.4, k = 0…10 (198 values), against an independent route: Cauchy's integral formula c_k = (1/2π) ∮ f(a + r e^{iθ}) e^{−ikθ} dθ / r^k evaluated numerically on the complex plane | max relative difference **2.9·10⁻¹⁰** |
| ln(1+x) about 0, error at n = 4, 8, 16, 32 | inside the radius (x = 0.8): 0.040, 0.009, 7.6·10⁻⁴, 1.1·10⁻⁵; outside (x = 1.3): 0.36, 0.54, 2.29, 77 |
| eˣ at x = 1 vs the bound e/(n+1)! | holds for n = 1…12 |

## Interactive examples

1. sin x about 0: add terms one at a time and watch the polynomial hug the curve over a wider stretch.
2. ln(1+x) about 0 and move x past 1: more terms make it worse, the hallmark of the radius of convergence.
3. Move the centre a: the radius for ln(1+x) and √(1+x) grows to 1 + a.
4. 1/(1−x) about 0 is the geometric series: compare the error with |x|^{n+1}/(1−x).

## Limitations

- Floating point limits very high degrees far from the centre (k! and (x − a)^k overflow for extreme inputs); the
  slider stops at n = 14, where this does not occur in the offered ranges.
- Complex singularities that set the radius (for example ±i for arctan) are not shown; the functions offered have
  their singularities on the real axis.
