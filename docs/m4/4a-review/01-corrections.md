# Calculo differential equations | 4A correction pass

This note updates the numerical and learning behavior described in the four milestone specifications. The lab stays in the private preview. The public registry, search entries, and navigation are unchanged.

## Numerical corrections

**E1 and E3.** At each seed the symbolic engine substitutes one coordinate into the corresponding component of the direction field. Only an identity in the remaining variable certifies a zero component along the line. The original field still checks its domain and regularity. A hole, a critical point or an inconclusive identity cannot justify extending a regular curve. The explicit waiting branches of the nonunique example take precedence.

**E2.** For a verified initial-value solution the graph and the probe evaluate the same expression. Sampling follows the connected interval through the seed, splits at zero and the probe when visible, and stops at the first window crossing. Bisection refines the boundary. Unverified expressions still use the bounded numerical solver. For the variable-coefficient equation with p = 3 and q = 3.3 through (−5, 1.1), every point must stay at 1.1.

**E5.** For distinct rational roots r and s the unforced equation uses exact fractions for both modal coefficients. They are (v − su)/(r − s) and (ru − v)/(r − s), where u and v are the initial position and velocity. Only the final modal evaluation needs floating point. This preserves exact cancellation while allowing a nearby trajectory to diverge. With roots 4 and −0.8 and initial state (3, −2.4), the position at time 12 is about 0.000203186. Increasing the velocity to −2.39 makes the position about 1.462 × 10¹⁸.

**E5 and E8.** For an unforced repeated root, each coordinate has the form (a + bt) exp(rt). Evaluate a + bt using fractions at the decimal time before applying the common exponential. The tests compare the coordinates separately at a zero and one time tick to either side. A large companion coordinate cannot hide an error in the smaller one. The phase portrait also withdraws both outgoing Linearia links and the classification while a new matrix is pending.

## Progress and evidence

The lab adapters keep the existing version 1 records, keys and export format. They reread the latest saved state before applying an edit. Where Web Locks are available they serialize overlapping writes by storage key and replay the edits against the latest stored record. Tabs keep their local view while a write is pending. A page leaving with unsaved work attempts to flush it. Storage events refresh the lesson and pathway. The original Linearia progress module is unchanged.

Browsers without Web Locks can reuse the latest saved state for sequential edits, but simultaneous writes there cannot be guaranteed. A browser that blocks storage keeps a temporary session. These mechanisms cannot restore work that was already overwritten in an earlier build.

The three activities require a matching comparison. Hold start fixed in A1, rate in A2 and displacement in A3. Change rate, step size and damping respectively. The evidence task, stage indicator and mastery prerequisite use that same rule. A locked explanation cannot earn reading credit. Removing the only matching pair withdraws provisional completion and keeps any existing mastery history. New measurements retain numerical precision, with scientific notation for small nonzero values that would round to zero. Old rounded rows keep their original values.

## Regression cases

Run from the main repository with the normal test dependencies available.

```sh
node --test tests/unit/ode4a-review.test.mjs
npx playwright test tests/e2e/ode4a-review.spec.mjs
```

The unit tests construct 56 E1 inputs, 166 E2 inputs and 1,190 E5 inputs with known invariant solutions. They also exercise singular boundaries, genuine growth, repeated roots, two open stores, resets and deletion. The browser tests cover all three viewport profiles, including two overlapping writers, a valid comparison followed by deletion, and an A2 reload. Test inputs are intentionally challenging and do not estimate how often a learner will encounter them.
