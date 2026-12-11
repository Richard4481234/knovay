# Interactive Learning Framework (Milestone 2A): architecture

Branch `knovay-2.1/milestone-2a` in the `knovay` repository. No other repository changes in 2A. No new
dependencies, no framework, no build step beyond the existing `tools/build.mjs`.

## 1. The four separated concerns

The brief asks for educational content, mathematical computation, visualization and assessment to be separate.
Each lives in its own files, and the dependencies run one way:

```
 content/lessons/*.json          educational content (data only: text, settings, conditions, question templates)
        │  validated by schema.js (build and browser)
        ▼
 render.js ──► learn/<id>/index.html     the whole lesson as static HTML, readable without JavaScript
        │
 runtime.js  (enhances the page)  ── uses ──►  progress.js   local progress (no network)
        │                         ── uses ──►  check.js      assessment: answer checking, parameters, templates
        │                         ── uses ──►  expr.js       safe expression evaluator (no eval)
        ▼
 sims/<sim>.js  visualization (SVG, controls, readouts) ── uses ──► models.js  mathematics (pure functions, no DOM)
```

| File | Lines | Role |
|---|---|---|
| `assets/kv/learn/models.js` | 93 | The mathematics: triangle from two sides and the included angle, ideal projectile, Riemann and trapezoid sums with exact areas. Pure functions, unit tested against independent methods. |
| `assets/kv/learn/expr.js` | 159 | Tokenizer and recursive-descent parser for answers, conditions and templates. Fixed function table, no `eval`, no `Function`, no property access. |
| `assets/kv/learn/check.js` | 71 | Numeric answer checking with tolerance and misconception matching, choice checking, seeded parameter drawing, template filling. |
| `assets/kv/learn/schema.js` | 241 | Strict validator for lesson files, including the quality bar. |
| `assets/kv/learn/render.js` | 145 | Lesson JSON → HTML (escaped text, math markup, static figures, question markup). Runs at build time; `inline()` is reused in the browser. |
| `assets/kv/learn/progress.js` | 158 | localStorage progress with sanitizing, size limits, damaged-data recovery, export, import (merge or replace), reset. |
| `assets/kv/learn/runtime.js` | 337 | Stage navigation, simulation slots, tasks, predictions, measurement tables, questions, mastery, bookmark, resume. |
| `assets/kv/learn/index.js` | 66 | The /learn/ page: per-lesson status, resume, download, load, erase. |
| `assets/kv/learn/sims/*.js` | 448 | Three lesson simulations and shared controls (`common.js`), and the manifest of their controls and state. |
| `assets/kv/learn/learn.css` | 237 | Layout and components, using the Knovay 2.0 tokens only. |

## 2. Pages and URLs

| URL | What it is |
|---|---|
| `/learn/` | Lesson list with status from this browser, and the progress tools. |
| `/learn/pythagorean-theorem/` | Geometry, introductory, about 30 minutes. |
| `/learn/projectile-motion/` | Mechanics, intermediate, about 40 minutes. |
| `/learn/riemann-sums/` | Calculus, intermediate, about 40 minutes. |

Stage links are fragments (`/learn/riemann-sums/#explain`), so a shared link opens that stage. All new URLs;
no existing URL changes. The geometry, mechanics and calculus subject pages gain a "Guided lessons" section; the
sitemap lists the four pages; each lesson page has `LearningResource` structured data and a canonical URL.

The pages use the existing page shell (header, footer, theme, CSP). Scripts are ES modules from the same origin,
so the existing `script-src 'self'` policy covers them; the lesson data is an inert
`<script type="application/json">` block.

## 3. Stages and how the page behaves

Stage kinds: `intro`, `predict`, `explore`, `experiment`, `observe`, `explain`, `practice`, `mastery`; a lesson uses
any subset. Without JavaScript all stages are visible as one long page. With JavaScript one stage shows at a time,
with a stage list (sidebar on wide screens, horizontal scroller on phones) and Back/Next buttons. Moving to a
stage moves keyboard focus to its heading.

Completion rules (the brief: no mastery for opening a simulation or clicking through):

- A reading stage (`intro`, `explain`) counts as visited when the learner moves on from it.
- A `task` completes only when its condition becomes true **after a change the learner made** (the adapter counts
  learner changes; arriving at a stage with preset values never completes a task).
- A practice question completes only with a correct answer. Revealing the solution is recorded separately.
- A lesson is "Completed" only when the mastery check is passed.

## 4. Simulation adapter

Each lesson simulation returns the same small interface, which is all the runtime knows about it:

```js
{ el,                        // the root element (moved between stage slots)
  get(),                     // current state: inputs, derived values, and a `changes` counter of learner actions
  set(values, fromUser),     // apply control values; fromUser=false for lesson presets
  lock(keys), unlock(keys),  // controls the learner may not / may change
  hide(keys), show(keys),    // readout rows
  onChange(fn),              // called after every update with the new state
  update(fromUser) }
```

Each simulation keeps every value visible as numbers (readout table) as well as drawn; every slider has a
number box; changes are announced in words through a polite live region (debounced to 700 ms); the SVG has a
title and a description. The original simulations in GeoProof, Physica and Calculo are untouched: the lesson
simulations are new, small components that use the same models, and each lesson links to the full lab under
"Related simulations".

## 5. Safety of lesson definitions

- Lessons are JSON; the validator rejects unknown keys, so nothing unexpected reaches the renderer.
- No lesson field is ever executed. Expressions go through `expr.js`, which only knows numbers, the listed
  functions and constants, and the names a lesson declares; names are looked up in null-prototype tables, so
  `__proto__`, `constructor` or `toString` are unknown names, not object properties. Input length, token count and
  nesting depth are capped.
- Text is escaped; the only markup is `$math$`, `**bold**`, `*emphasis*` and links to knovay.com. `<` and `>` are
  rejected by the validator.
- The simulation is chosen from a fixed allowlist (`SIM_MODULES`), never from a path in the lesson.
- Unit tests feed hostile inputs to all of this (`tests/unit/learn-framework.test.mjs`).

## 6. Local progress

Stored in `localStorage` under `kv-learn`, version 1, in this browser only. Nothing is sent anywhere: apart from
loading their own files from knovay.com, the lesson scripts make no network requests (no `fetch`, beacon or
socket), and none of this touches Firebase (no change to Firestore rules, no new writes, no new data collected).

```
{ v: 1, last: { lesson, stage, at }, bookmarks: [ids],
  lessons: { <id>: { stage, started, updated, stages: {id: time}, activities: {id: time},
                     predictions: {id: value}, attempts: {qid: {n, correct, last}},
                     records: {table: [ {key: value} ]}, mastery: {passed, best, tries, at} } },
  labs: { <explorer>: { visited, done: {investigationId: time} } } }      // added in Milestone 2B
```

`labs` (Milestone 2B) records which Linear Algebra Lab explorers were opened and which of their investigations the
learner completed by their own actions (examples and automatic steps never count). It is optional, so files
saved before 2B still load; limits are 20 explorers and 50 investigations each, sanitized like the rest, merged
on import, and erased with everything else. /learn/ counts it in its one-line summary.

- Every read is sanitized: unknown keys dropped, ids checked against `^[a-z0-9][a-z0-9-]{0,63}$`, numbers
  clamped, text cut to 120 characters, and limits of 50 lessons, 40 rows a table, 8 columns.
- Unreadable data (bad JSON, wrong shape) is copied to `kv-learn:unreadable`, progress starts fresh, and the page
  says so. If storage is blocked, progress works for the visit and the page says it will not be kept.
- Export downloads a `knovay-learning-progress` JSON file; import merges or replaces, refuses other formats and
  files over 500 KB, and sanitizes like a read. Erase asks for confirmation.
- Resume: /learn/ offers the last lesson and stage; a lesson page says where the learner stopped and links there.
- Bookmarks are per lesson and shown on /learn/.

## 7. What the brief listed, and where it is

| Component | Where |
|---|---|
| Lesson navigation | Stage list, Back/Next, fragment links, focus management (`runtime.js` `show`) |
| Learning objectives, prerequisites | Sidebar, from the lesson file |
| Mathematical explanations | `math` and `callout` blocks, static described figures (`render.js` `FIG`) |
| Prediction questions | `predict` blocks; the learner's prediction is shown again beside the matching `reveal` |
| Experiment instructions and completion conditions | `task` blocks with conditions; `record` tables |
| Simulation state adapters | §4 |
| Numerical answer checking, multiple choice | `check.js` |
| Hints, mathematical feedback, misconceptions | Question `hints`, `solution`, `misconceptions`; lesson-level misconceptions section |
| Progress tracking, mastery | `progress.js`, the mastery block |
