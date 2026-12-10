# Epsilon and delta (Calculo)

`https://calculo.knovay.com/epsilon_delta.html`

## Background

The rigorous definition of a limit: lim_{x→c} f(x) = L means that for every ε > 0 there is a δ > 0 such that
0 < |x − c| < δ implies |f(x) − L| < ε. The page turns the definition into a game: choose ε (a horizontal band
around L), then find a δ (a vertical window around c) whose part of the graph stays inside the band.

## What the page computes

- Functions: x², 2x + 1, sin x, √x, 1/x, and a jump function (x + 1 for x < 0, x − 1 for x ≥ 0).
- L: the average of f(c − 10⁻⁶) and f(c + 10⁻⁶) (the two one-sided values); a jump is detected when they differ.
- "Does this δ work?": samples the punctured window and checks |f(x) − L| ≤ ε (with a 10⁻⁹ tolerance).
- "Largest δ": increases δ in steps of 0.005 until a check fails.

Exact largest δ for comparison (c in the domain, f monotone near c): the distance from c to the nearest x with
|f(x) − L| = ε; e.g. for x² at c = 1, ε = 0.6: δ = min(√1.6 − 1, 1 − √0.4) = 0.2649.

## Bug found and fixed in Milestone 1.5

The sampling loop advanced s from −1 to 1 by adding 0.01 in floating point; after 200 additions s slightly
exceeds 1, so the last sample was s = 0.99 and the right-hand edge of the window was never checked. The page could
therefore call a δ "largest" when it was up to about 1% too big: for x² at c = 1, ε = 0.6 it reported
**δ = 0.265**, but at x = 1.2649…1.265 the function exceeds 1.6, so that δ **does not work**. The loops now use
integer counters (k = −200…200, and δ = i × 0.005), so both edges are always checked. The reported δ is now
0.260, which works, and is never more than one 0.005 step below the exact value.

## Numerical verification

| Check | Result |
|---|---|
| Every reported "largest δ" really works: 20 cases (x², 2x+1, √x, 1/x at five (c, ε) pairs), 200,001 points each | all safe (after the fix; 1 of 20 failed before) |
| Reported δ within one step below the exact largest δ | yes, all 20 cases |
| sin x at c = 1, ε = 0.1 | page 0.160, exact 0.1647 |
| Jump at 0, ε = 0.5 | no δ works (correctly: the limit does not exist) |

## Limitations

- δ is reported on a 0.005 grid, always slightly below the exact value (on purpose: a safe answer).
- The check samples 400 points; for the smooth functions offered this is sufficient, but it is not a proof.
