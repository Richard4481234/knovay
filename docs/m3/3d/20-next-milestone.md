# 20. Proposed next academic development milestone

**Status: a proposal. Nothing in it has been started, and nothing should be until you authorize it.**

Multivariable calculus is now complete as a first course: thirty explorers from a point in space to the divergence
theorem, with ten guided activities. The question is what Knovay does next, and there are three honest answers.
I recommend the first.

---

## Option A — Milestone 4: Differential equations (recommended)

**Why this one.** It is the course most students take beside or straight after Calculus III, it reuses almost
everything 3A–3D built, and it is the subject where an interactive page earns its keep most obviously: a direction
field with a solution curve through it is a picture that a textbook cannot move.

**What exists already that it would use**: exact arithmetic over K, symbolic differentiation with domains, the
flow-line integrator (RK4 with step doubling, which is already a numerical ODE solver), the field drawing and
sampling, the region machinery, the worker runner, the activity runtime, and the verification pattern.

**What it would need that does not exist**: a solver for the standard solvable families (separable, linear
first-order, exact, second-order constant-coefficient), a series solver, the Laplace transform as a symbolic
operation, and phase-plane machinery for systems.

A possible shape, eight explorers:

| | Explorer | Core |
|---|---|---|
| E1 | Direction fields and solution curves | slope fields, existence and uniqueness, where solutions stop |
| E2 | Separable and linear first-order equations | the two methods, the integrating factor, and when each applies |
| E3 | Exact equations and integrating factors | ∂M/∂y = ∂N/∂x — the same test as a conservative field, which D3 already taught |
| E4 | Euler's method and its error | the step, the error, and why halving it halves the error once but not twice |
| E5 | Second-order constant coefficients | the characteristic equation, the three cases, resonance |
| E6 | Series solutions | the recurrence, the radius, and what an ordinary point is |
| E7 | The Laplace transform | the transform as a table and as an integral, and discontinuous forcing |
| E8 | Systems and the phase plane (flagship) | eigenvalues of a 2 × 2 system, the six portraits, nullclines — straight from Linearia |

Three activities: *Where does the solution go?* (E1), *How wrong is Euler?* (E4), *Read the phase plane* (E8).

**The strongest argument for it**: E3 and E8 are already half-built. E3 is D3's curl test with the letters changed,
and E8 is Linearia's eigenvector laboratory applied to a flow. The subject connects two of Knovay's existing labs
rather than starting a third thing from nothing.

---

## Option B — Consolidate: Calculo 3D 1.0

**What it is.** No new mathematics. Take Calculo 3D out of public beta: the physical-device testing that is still
outstanding from 3C and 3D, human screen-reader testing, the Firestore security review, a proper look at the first
five minutes a new student spends on the site, and the two pages that still block the main thread.

**Why it might be right.** The lab is thirty explorers deep and has never been opened on a phone by anyone but
you. "Beta" has been true for three milestones. There is more value in making what exists trustworthy than in
adding a thirty-first page, and the outstanding items are the ones no automated check can close.

**Why it might not.** It is maintenance, and it adds nothing a student can see.

---

## Option C — Breadth: a first probability and statistics lab

**What it is.** The other subject a Calculus III student usually meets, and the one where Knovay has nothing.
Distributions, the central limit theorem as something you can watch happen, estimators, confidence intervals,
hypothesis tests and what a p-value does and does not say.

**Why it might be right.** It reaches the largest number of students, and the misconceptions are famous and
specific — exactly what the predict-experiment-explain activity format is for.

**Why it might not.** It shares the least with what exists: a new engine for distributions and sampling, new
drawing, and a new verification approach, since the answers are probabilistic. It is the most work for the least
reuse.

---

## My recommendation

**A, with the first package of B folded into it.** Differential equations next, but with the device and
screen-reader testing of Calculo 3D as the first work package rather than a separate milestone — so the thing that
has been outstanding since 3C is finished before another thirty pages are added on top of it.

If you would rather do B alone first, that is a defensible choice and I would not argue against it. C is the one I
would do third.

**Whatever you choose, nothing starts until you say so**, and I would want a brief like the 3D one: scope, the
boundaries, and what counts as done.
