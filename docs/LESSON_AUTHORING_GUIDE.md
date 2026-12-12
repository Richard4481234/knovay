# Lesson authoring

**Status: framework built in Milestone 2A (branch `knovay-2.1/milestone-2a`), three pilot lessons, not yet deployed.**
Architecture: [`docs/m2a/framework.md`](m2a/framework.md). Mathematics of the pilots: [`docs/m2a/math-specs.md`](m2a/math-specs.md).

A guided lesson is one JSON file in `content/lessons/<id>.json`. It is data only: it names a simulation, sets its
controls, and describes what the learner reads, predicts, does and answers. It contains no code. The build
validates it (`node tools/build.mjs --check`), the page validates it again in the browser, and an invalid lesson
stops the build with a list of errors.

## 1. What a lesson must contain

The validator enforces the quality bar from the Milestone 2 brief. A lesson needs:

- `objectives` (what the learner will be able to do), `prerequisites`, and at least one `misconceptions` entry
  (a belief and its correction). The content tests ask for at least 3 objectives, 2 prerequisites and 3 misconceptions.
- an `intro` stage, the simulation in at least one stage, at least one experiment `task`,
  at least 2 practice `question`s and exactly one `mastery` check.
- The content tests (`tests/content/lessons.test.mjs`) add: all eight stage kinds, both concept and
  computation questions, at least 3 tasks, at least one `record` table, and a mastery pool larger than one test.

Stages may be any subset, in any order, of `intro`, `predict`, `explore`, `experiment`, `observe`, `explain`,
`practice`, `mastery`. The three pilots use all eight.

## 2. File outline

```json
{
  "id": "riemann-sums",                       // lower case, digits and hyphens; must equal the file name
  "title": "Riemann sums and the definite integral",
  "summary": "One or two sentences for the card and the page lede.",
  "subject": "calculus",                       // geometry, mechanics, calculus or linear-algebra (schema.js lists them)
  "level": "Intermediate",                     // Introductory, Intermediate or Advanced
  "minutes": 40,
  "sim": "riemann",                            // right-triangle, projectile, riemann, matrix2, subspaces23, eigen2, compose2 or basis2 (sims/manifest.js)
  "prerequisites": ["…"], "objectives": ["…"],
  "misconceptions": [{ "belief": "…", "correction": "…" }],
  "related": ["calculo-area-riemann"],         // optional: registry ids, shown as "Related simulations"
  "next": "pythagorean-theorem",               // optional: another lesson id
  "stages": [{ "id": "explore", "kind": "explore", "title": "Explore the four methods", "blocks": [ … ] }]
}
```

(Comments above are for this guide; JSON files cannot contain them. Use a top-level `"$comment"` string instead.)

Unknown keys are errors, so a typo cannot silently drop content.

## 3. Text

Every text field is plain text with three kinds of markup, and nothing else:

- `$…$` for mathematics: `$a^2 + b^2 = c^2$`, `$x_{i}$`, `$sqrt(41)$`. Single letters become italic variables;
  `sin`, `cos`, `ln` stay upright; `^` and `_` make superscripts and subscripts; ` * ` becomes ×.
  A run of letters is read as a word, so write a product of variables with a thin space (U+2009) between the
  letters, as in `$a d − b c$`, to set each letter in italic. A matrix is written row by row,
  `$[[a, b], [c, d]]$` (up to 4 × 4), and is drawn as a bracketed grid with a spoken reading ("the 2 × 2 matrix
  with rows a, b; then c, d"); rows of different lengths are left as typed.
- `**bold**` and `*emphasis*`.
- `[link text](/subjects/calculus/)` — only to knovay.com addresses or site-relative paths. Other links are
  rejected by the validator and printed as plain text by the renderer.

`<` and `>` are not allowed anywhere (write "less than", or use mathematics). Dollar signs must be balanced.

## 4. Blocks

| Block | Keys | What it does |
|---|---|---|
| `text` | `text` | A paragraph. |
| `list` | `items`, `ordered?` | A bulleted or numbered list. |
| `math` | `display`, `label?` | A displayed formula (written like `$…$` without the dollars). |
| `callout` | `kind`, `text`, `title?` | `misconception`, `assumption`, `note`, `proof` or `evidence`. |
| `figure` | `figure`, `caption` | One of the static, described figures: `pythagoras-rearrangement`, `projectile-components`, `riemann-methods`. |
| `sim` | `config?` | Where the simulation sits in this stage. See §5. |
| `predict` | `id`, `kind`, `prompt`, `options?`, `unit?` | A prediction (`number` or `choice`). Saved, never marked right or wrong. |
| `task` | `id`, `text`, `when`, `done`, `hint?` | An experiment goal. Completes when `when` becomes true **after the learner changes something**. |
| `record` | `id`, `text`, `columns`, `min?` | A table the learner fills by pressing "Record this measurement". |
| `reveal` | `text`, `prediction?`, `after?` | Text shown once the named tasks are done; with `prediction`, it shows the learner's own prediction beside it. |
| `question` | `question` | A practice question (§6). |
| `mastery` | `id`, `text`, `items`, `pass`, `pool` | The final check (§7). |

### Conditions (`when`)

```json
{ "expr": "abs(c - round(c))", "op": "<=", "value": 0.0001 }
{ "choice": "method", "equals": "trap" }
{ "records": "r-angle", "min": 5, "distinct": "theta" }
{ "all": [ … ] }   { "any": [ … ] }   { "not": { … } }
```

`expr` may use the simulation's numeric state names (listed in `sims/manifest.js`) and the functions in §8.
`op` is one of `<`, `<=`, `>`, `>=`, `=`, `!=`; `tol` (default 1e-9) widens `=`, `<=` and `>=`.

A task must not already be true when its stage opens with its `sim.config` — the content tests check this for
every task, by computing the starting state with the models.

## 5. Placing and configuring the simulation

There is one simulation per lesson. Each `sim` block is a slot. When a stage opens, the simulation moves into
that stage's first slot and the slot's `config` is applied:

```json
{ "type": "sim", "config": { "set": { "v": 20, "theta": 15, "showBest": false }, "lock": ["v", "g", "h", "showBest"], "hide": ["H"] } }
```

- `set`: control values (range-checked against the manifest).
- `lock` / `unlock`: controls the learner cannot / can change. Locked controls stay visible and say "(set by the lesson)".
- `hide` / `show`: readouts. Everything is shown unless hidden. (The projectile's best-angle readout also follows
  its "Show the best angle" switch; lock the switch off to keep the answer hidden.)

Other slots in the same stage get a button, "Set up the simulation for this step", that moves the simulation
there and applies that slot's config. The first slot's button reads "Bring the simulation back here".

Outside the lessons, every simulation keeps its original free-exploration page in its lab; nothing here changes them.

## 6. Questions

```json
{ "id": "q-hyp", "kind": "number", "type": "computation",
  "prompt": "A right triangle has legs {a} and {b}. How long is the hypotenuse?",
  "params": { "a": { "int": [2, 12] }, "b": { "int": [2, 12] } },
  "reject": "1 - min(abs(a - b), 1)",
  "answer": "sqrt(a^2 + b^2)", "tol": { "rel": 0.005 },
  "misconceptions": [{ "answer": "a + b", "feedback": "That adds the sides. Square them first, add the squares, then take the square root." }],
  "hints": ["Which side is the hypotenuse?", "$c^2 = {a}^2 + {b}^2 = {=a^2+b^2}$"],
  "solution": "$c = sqrt({a}^2 + {b}^2) = {=sqrt(a^2+b^2):3}$" }
```

- `params`: `{int: [lo, hi]}`, `{pick: [values]}`, `{step: [lo, hi, step]}` or `{expr: "…"}` (from earlier
  parameters). Values are drawn from a seeded generator, so a question shows the same numbers until the learner
  asks for new ones. `reject` is an expression; a non-zero value redraws (up to 200 times).
- Placeholders: `{a}` inserts a parameter, `{R:2}` with 2 decimals, `{=expr:3}` evaluates an expression.
- `answer` is an expression; the learner may type a number or an expression (`sqrt(41)`, `2pi/3`, `5^2`).
- Tolerance: default relative 0.005 (0.5 %) and absolute 1e-9. Give `tol` when rounding matters.
- `misconceptions`: wrong answers that come from a known mistake get specific feedback. The content tests check
  that they differ from the correct answer for at least 90 % of parameter draws.
- `choice` questions have `options`, `correct` (index) and, in practice, `feedback` (one per option).
- `type` is `concept` or `computation`. Use both in every lesson.

Hints open one at a time from the Hint button; after two wrong answers the feedback suggests one. The worked
`solution` can be opened at any time, but only a correct answer marks a practice question done.

## 7. Mastery check

```json
{ "type": "mastery", "id": "m-riemann", "text": "…", "items": 5, "pass": 4, "pool": [ six or more questions ] }
```

Each attempt draws `items` questions from `pool`, with fresh numbers. The learner answers each once, then sees
the score and the correct answers. `pass` must be at least three quarters of `items`. Mastery questions may not
have `hints` or `solution` (the validator rejects them); the practice questions are where those belong. **A lesson is "Completed" only when the mastery check is passed**; opening stages,
reading, or revealing solutions never completes it.

## 8. Expressions

The same safe evaluator (`assets/kv/learn/expr.js`) runs answers, conditions, record columns and placeholders.
It parses arithmetic and calls a fixed list of functions; it never runs JavaScript.

- Operators `+ - * / ^` (no comparisons: write a `reject` rule as a number that is non-zero to redraw, such as
  `1 - min(abs(a - b), 1)`), parentheses, implicit multiplication (`2pi`, `3(x+1)`), `√ × ÷ − ² ³`.
- Functions: `sqrt cbrt abs exp ln log sin cos tan asin acos atan sind cosd tand asind acosd atand floor ceil round sign min max hypot atan2` (trig in radians; the `…d` versions in degrees).
- Constants: `pi` (`π`) and `e`.
- Limits: 200 characters, 120 tokens, nesting depth 24.

## 9. Workflow

1. Write `content/lessons/<id>.json`.
2. `node tools/build.mjs` — validates every lesson and writes `learn/<id>/index.html`, `/learn/`, subject-page cards and the sitemap.
3. `npm test` — includes the content tests (every generated question, every task's starting state).
4. `npx playwright test tests/e2e/learn.spec.mjs` — the browser walk-throughs.
5. Check the facts the lesson quotes (numbers in `done` texts and reveals) with a unit test, as
   `tests/unit/learn-models.test.mjs` does for the pilots.

## 10. Adding a simulation

A lesson simulation is a module in `assets/kv/learn/sims/` that returns the adapter in `framework.md` §4, an
entry in `sims/manifest.js` (controls and state names, used by the validator), and a line in `SIM_MODULES` in
`runtime.js`. Its mathematics belongs in `models.js` (no DOM), with independent tests.

The `matrix2` simulation (Milestone 2B, used by "Matrices as transformations of the plane") shows how a lesson can
reuse a lab's code instead of copying it: `models.matrix2()` rounds the four entries to tenths and hands them to the
Linearia's exact engine (the Linear Algebra Lab, named Linearia in Milestone 2C) (`assets/kv/la/linalg.js`), so the determinant, rank and orientation the lesson
checks are exact fractions, the same numbers the lab shows; the drawing uses the lab's `plane.js`. Its controls are
`a`, `b`, `c`, `d` (−4 to 4, step 0.1) and `letter`; its state names are `a`, `b`, `c`, `d`, `det`, `area`, `rank`,
`orient` (1 kept, −1 reversed, 0 flattened) and `changes`. A lesson that uses it gets the lab's stylesheet
(`assets/kv/la/la.css`) added by the build.

### The four Linearia activity simulations (Milestone 2C)

All four compute with Linearia's exact engine through `models.js` (no DOM there, with fact tests in
`tests/unit/learn-la-activities.test.mjs`), draw with Linearia's `plane.js` or `space3.js`, and get `la.css` from the
build (`LA_SIMS` in `tools/build.mjs`).

| Simulation | Controls | State names | Notes |
|---|---|---|---|
| `subspaces23` | `a`…`f`, the entries of a 2 × 3 matrix, whole numbers −3 to 3 | `a`…`f`, `rank`, `nullity`, `rowDim`, `colDim`, `leftNullity`, `total` | the domain ℝ³ is drawn turnable (camera buttons; arrow keys on the drawing) |
| `eigen2` | `a`…`d` (halves, −3 to 3), `theta` (0° to 359°, whole degrees), `showDirs` | `ratio` = (A·v)·v, `off` = distance of A·v from v's line, `lenAv`, `trace`, `det`, `disc`, `realCount`, `l1`, `l2`, `swept` | v's tip is dragged round the unit circle or turned with the arrow keys; `swept` is the range of angles visited since the matrix last changed; test "on the line" as `off` ≤ 10⁻⁶; eigen-lines are drawn only when `showDirs` is on and real eigenvalues exist |
| `compose2` | `A`, `B` (choices: `rot90`, `shear`, `scale`, `stretch`, `reflect`, `proj`), `both` | `same`, `distinct`, `detA`, `detB`, `detAB`, `detBA`, `rankAB`, `rankBA`, `shown` | the second order (B·A) is drawn only when `both` is on: lock it off for a prediction first |
| `basis2` | `p`, `q` (b₁), `r`, `s` (b₂), halves −3 to 3; `map` (`sym`, `upper`, `shear`) | `detP`, `indep`, `c1`, `c2` ([v]_B for v = (3, 1)), `m11`…`m22` ([A]_B), `off`, `diag` | b₁ and b₂ can be dragged; a dependent pair reports `indep` 0 and no coordinates |

### The four Linearia activity simulations (Milestone 2D)

The same rules as the 2C simulations (exact models in `models.js`, fact tests in
`tests/unit/learn-la-activities-2d.test.mjs`, listed in `LA_SIMS` so the build adds `la.css` and preloads the fonts).
Every control moves on a grid (quarters, halves, whole degrees) and every task's answer lies on that grid, so tasks
are decided exactly, not to a tolerance. The fact tests check that each quoted answer is the *only* one on the grid.

| Simulation | Controls | State names | Notes |
|---|---|---|---|
| `fit2` | `view` (`line`, `fit`); `t` (−2 to 3, quarters); `data` (`A`, `B`, `C`); `c0`, `c1` (quarters); `showRes`, `showBest` | `dist2`, `dot`, `tBest`, `near` (1 at the closest point), `ssr`, `ssrBest`, `gap`, `best` (1 at the least-squares line), `b0`, `b1`, `sumRes`, `sumXRes`, `onLine`, `n`, `mx`, `my`, `changes` | everything is a fraction; lock `showBest` off until the learner has searched |
| `gs2` | `view` (`tilt`, `rounding`); `a1x`…`a2y` (halves); `c` (quarters); `s` (0 to 1, steps of 0.05); `swap`; `eps` (`e2`…`e10`, ε = 10⁻² to 10⁻¹⁰) | `w2x`, `w2y`, `dot`, `perp`, `cBest`, `len2`, `w2zero`, `firstLen2`, `slen2`, `unit`, `dep`, `epsv`, `cgs`, `mgs`, `hh` (each method's loss of orthogonality as a power of 10), `changes` | the rounding view computes in floating point on purpose, and says so |
| `svd2` | `view` (`turn`, `rank`); `a`…`d` (halves); `theta` (whole degrees); `showSV`, `showEig`; `pic` (`cross`, `stripes`, `face`); `k` (0 to 6) | `stretch`, `off`, `s1`, `s2`, `isMax`, `isMin`, `eigdir`, `realEig`, `ratio`, `rank`, `relErr`, `energy`, `exactK`, `store`, `full`, `sk1`, `swept`, `changes` | `isMax`/`isMin` are 1 only at the whole-degree directions closest to the true singular directions (checked by the fact tests) |
| `vol3` | `box` (`A`, `B`, `C`: the first two columns); `x`, `y`, `z` (a₃, halves); `s` (a₁ is multiplied by s) | `det`, `det1` (det at s = 1), `vol`, `sign`, `rank`, `a3zero`, `par` (a₃ on the line of a₁ or a₂), `changes` | drawn with `cubeImage`, so a flat box is drawn as its outline |

Feedback for a misconception may now use the question's placeholders (`{n}`), like prompts and hints.
