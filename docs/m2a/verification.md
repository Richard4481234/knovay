# Verification of Milestone 2A

What was checked, how, and what it does and does not show. All results are from runs on 11 December 2026 in
the development container: Node 22, Chrome stable with Playwright, the five sites served locally over HTTPS under
their production host names. They are not from production and not from real users.

## 1. Independent checks of the mathematics (`tests/unit/learn-models.test.mjs`, 6 tests)

Each model is compared with a method that shares no code with it. Random cases use the lesson framework's seeded
generator with a fixed seed (20261211), so every run tests the same cases and a failure can be reproduced.

| Model | Independent method | Cases |
|---|---|---|
| Triangle: $c$ from the law of cosines | Place the vertices with coordinates and measure the distance | 2000 random triangles; plus exact Pythagorean triples, angle sum 180°, sign of $c^2 - (a^2+b^2)$ against $C$, area against the shoelace formula |
| Projectile: closed-form $T$, $H$, $R$ | Integrate the equations of motion with 4th-order Runge–Kutta | 300 random launches including heights; agreement within relative $10^{-6}$ |
| Best angle $\tan\theta^* = v/\sqrt{v^2+2gh}$ | Brute-force search over angles | Random $v$, $g$, $h$; 45° on level ground; complementary angles tie; $R \propto v^2$ and $\propto 1/g$ |
| Exact areas | Composite Simpson's rule (with $x = u^2$ for $\sqrt{x}$, whose derivative is unbounded at 0) | All six functions |
| Riemann sums | A separate summation loop, and the area of the drawn shapes | 2000 random (function, $n$, method) cases; $x^2$ sums against their closed forms |
| Over/under rules | Direct comparison for $n = 1 \dots 200$ | Increasing/decreasing and concave up/down functions |
| Error rates | Ratios of errors at $n$ and $2n$ | About 2 for left/right and 4 for midpoint/trapezoid on smooth functions; the stated exceptions ($\sin x$ and the cubic, where $f(a) = f(b)$: 4; $\sqrt{x}$ midpoint and trapezoid: $2^{1.5}$) |
| Function shapes in the table | Finite-difference signs of $f'$ and $f''$ on a 199-point grid | All six |
| Numbers quoted in the lessons | Computed directly | 1.75; $n$ = 400/399 for the left sum; 9/8 and 12/11 thresholds; 16 trapezoids ≈ 0.005; 33/4 |

What this shows: the code computes what the formulas say, and the formulas agree with independent numerical
methods over thousands of cases. What it does not show: it is not a proof. The formulas are standard results
(law of cosines, ideal projectile motion, error bounds for Riemann sums) and are stated as such in the lessons.

### Found and fixed during verification

- The cubic's exact area was 27/4 in the first draft; it is 33/4.
- The first Riemann lesson draft claimed "16 trapezoids give an error below 0.003" and "left and right sums need
  about 200 pieces". Computed values: about 0.0052 and 400. The text now quotes the computed values.
- A projectile test expected 22.94 m for $v = 15$, $\theta = 30°$; the correct range is 19.86 m. The test was wrong.
- In review, the explanation "left and right errors shrink like $1/n$" turned out to be false for two of the
  simulation's own functions ($\sin x$ on [0, π] and the cubic, whose end values are equal) and the $1/n^2$
  statement false for $\sqrt{x}$. The lesson now says so, and two questions state their assumption.
- The projectile's best-angle readout was shown in the explore and experiment stages, which gave away the answer
  to the 45° investigation; a lesson's readout settings were applied after the simulation's own rule. The order is
  fixed and the browser test checks the readout stays hidden.

## 2. Framework (`tests/unit/learn-framework.test.mjs`, 11 tests)

- Expressions: arithmetic, precedence, functions, implicit multiplication, degrees; hostile input
  (`alert(1)`, `constructor`, `__proto__(1)`, `fetch("/")`, `window`, `this`, `eval(1)`, property access,
  assignment, arrow functions, strings, over-long and deeply nested input) is refused, and inherited names such as
  `hasOwnProperty` are not variables.
- Reading typed numbers and expressions; answer checking with tolerances, misconceptions and choices.
- Seeded parameters: the same seed gives the same numbers, `reject` works, templates fill completely.
- Text: HTML escaped, mathematics rendered, only Knovay links become links.
- Schema: a minimal complete lesson passes; unsafe or broken lessons (script-like text, foreign links, unknown
  keys, missing quality-bar parts, out-of-range settings, unknown names in expressions) are refused.
- Progress: activity, attempts, predictions, measurements, mastery, bookmarks and resume survive a reload; damaged,
  hostile, newer-version and throwing storage never break the page; export, merge and replace import, and reset.

## 3. Lesson content (`tests/content/lessons.test.mjs`, 6 tests)

- The three lessons validate against the registry.
- Each meets the quality bar (all eight stages, objectives, prerequisites, misconceptions, at least three tasks, a
  measurement table, concept and computation questions, a mastery pool larger than one test).
- Every question template, over 300 seeds each: the answer is a finite number, no `{…}` is left unfilled, and
  misconception answers differ from the correct one in at least 90 % of draws. (This test found that the $\Delta x$
  question could draw $a = 0$, where the "used $b$ instead of $b - a$" misconception equals the right answer; those
  draws are now rejected.)
- No experiment task is already complete when its stage's simulation settings are applied (computed with the models).
- Generated pages contain every stage and no inline scripts other than the site's existing theme snippet; the
  sitemap lists every lesson.

## 4. Browser tests (`tests/e2e/learn.spec.mjs`, plus lesson pages added to `csp.spec.mjs`)

Desktop (1440 × 900), tablet (820 × 1180) and phone (Pixel 7, 412 px wide) projects; tests that only make sense on one
are skipped on the others.

- **Pythagorean walk-through** from first stage to mastery: predictions; explore tasks by number boxes and by
  keyboard; a non-3-4-5 triple; four recorded rows; the second simulation slot; obtuse and acute angles; reveals;
  the evidence question; practice with a misconception answer, a hint, an expression answer, an invalid entry and
  new numbers; a mastery attempt that fails, then one that passes; after reload the lesson shows Completed with its
  measurements, and the bookmark and /learn/ status persist.
- **Projectile**: the range readout (19.86 m), launches and kept paths, the angle table (30° and 60° tie at 35.31 m,
  45° gives 40.77 m), the best angle hidden until the height experiment, then 45.0° and 31.1° from 20 m.
- **Riemann**: 1.750000 for the left sum with 4 pieces, exact area 8/3, the trapezoid task, error −0.009992 at
  $n = 400$, the function locked during the measured experiment.
- **Progress**: damaged storage is set aside with a notice and a backup; export, erase, import (merge), the summary
  line and a refused foreign file.
- **Accessibility**: axe (WCAG 2.0–2.2 A/AA) light and dark on desktop and on a phone; a keyboard-only walk; reduced
  motion; no sideways scrolling at 412, 390, 360 and 320 px.
- **Content Security Policy**: /learn/ and the three lessons declare the policy and load without violations.
- **Staging copy** (`staging.spec.mjs`): /learn/ and a lesson open from the staging hosts only, marked noindex, and
  the projectile lesson runs there (its link to another lab is rewritten to staging, which the in-page check now
  accepts on a staging copy only).
- Every test also fails on any console error or page error.

## 5. Results

| Suite | Result |
|---|---|
| `npm test` (all unit and content tests, including Milestone 1 tests) | 112 passed, 0 failed |
| — of which new in 2A | 23 (11 framework, 6 models, 6 content) |
| `npx playwright test` (whole browser suite, three projects) | 240 passed, 0 failed, 198 skipped by design |
| `node tools/build.mjs --check` and `--verify` | registry and 3 lessons valid; generated files up to date |
| `npm run nav:check` | 185 lab pages, 5 switchers, 0 problems |
| `node tools/scan-secrets.mjs` | 0 possible secrets |
| Links on the lesson and subject pages | 591 checked, 0 broken |
| axe, 10 stage URLs × light/dark × desktop/phone (`tools/perf/learn-axe.js`) | 0 violations (raw output: `benchmarks/axe.json`) |

## 6. Limits of this verification

- Numerical agreement is evidence, not proof; the lessons present the proofs and theorems as mathematics, not as
  something the tests established.
- No real learners have used the lessons. Nothing here measures whether they teach well; that needs classroom
  trials or user research, which this milestone did not include.
- Screen readers were not tested with a person; the accessibility checks are automated plus keyboard scripts.
- Performance figures are from emulation (see [benchmarks.md](benchmarks.md)), not from field data.
