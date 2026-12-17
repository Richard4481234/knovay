# Accessibility: Linearia, Milestone 2C

Measured 11 December 2026 on `knovay-2.1/milestone-2c`, served locally. Automated tools find only part of what
matters. **This is not a claim of WCAG conformance**, and nobody who relies on assistive technology has used these
pages yet; the checklist in §4 is for that.

## 1. Results

| Check | Scope | Result |
|---|---|---|
| axe-core, WCAG 2.0, 2.1 and 2.2 A and AA rules, every impact level (`node tools/perf/learn-axe.js tools/perf/pages-la2c-axe.json`) | 22 URLs (hub, subject page, all seven explorers including an ill-conditioned, a 2 × 2, a 4 × 5 and a complex example, nine stages of the four activities, /learn/) × light and dark × 1440 px and 390 px = **88 runs** | **0 violations** after the fixes below (`benchmarks/axe.json`) |
| axe inside the browser tests | the new explorers, hub and activities, light and dark, desktop and phone | 0 serious or critical |
| Text in the drawings, contrast measured from rendered pixels (axe cannot see behind SVG text) | 454 text elements in 16 states (all new explorers, presets including the Jordan block, the collapse and the eigenbasis, the 3D views, all four activity simulations), light and dark | lowest ratio **4.65:1**; smallest text **10.7 px** on screen (`benchmarks/svg-text-contrast.json`) |
| Keyboard walk (Tab through each page) | hub, the four new explorers, two activities, the flagship | every stop shows a focus mark (card links show it on the whole card); Tab reaches the end of each page; no trap |
| Phones | 412, 360 and 320 px | no sideways scrolling on any new page |

### Fixed during this check

- **Focus outlines that were never drawn** (an older defect, found here): three rules wrote
  `outline: 3px solid var(--kv-focus)`, but `--kv-focus` is a box-shadow value, so the outline was invalid and no
  focus mark appeared on lesson answer boxes, focused stage headings and the new collapsible summaries. They now use
  the gold focus colour.
- Dark mode: the subspace colour labels and the 3D camera buttons sit on the drawing's white panel but took
  dark-mode colours (contrast 1.1:1). They keep their light-mode colours on that panel now.
- Target size (WCAG 2.5.8): the task hint toggle in the activities was shorter than 24 px.
- Duplicate ids: the 3D view wrote a `<desc>` with the same id as the page paragraph it was pointed at; it now
  updates that paragraph instead.
- Small text: tick numbers in the activities' smaller drawings were 7.7 px on screen; now at least 10.7 px. In the
  composition activity the tick numbers are drawn above the shapes (they had dropped to 3.1:1 under the shaded F).
- The "other order hidden" placeholder in the composition activity used a dark-mode text colour on white.

### "Needs review" items left by axe

- `color-contrast` (68 runs): text over SVG drawings and fractions drawn with CSS, which axe cannot compute;
  measured from pixels instead (row 3).
- `label-content-name-mismatch` (20): the zoom buttons show − and + and are named "Zoom out" and "Zoom in".
- `th-has-data-cells` (8): an activity's record table before the learner records a row.

## 2. What was built for accessibility in 2C

- **Every drawing has a text equivalent**: an SVG title and a description that is rewritten after every change
  (for example, "Domain ℝ³. Row space: the plane through 0 spanned by (1, 0, −1) and (0, 1, 2). Null space: the line
  through 0 and (1, −2, 1). x = (1, 0, 0) splits as …"). The 3D views also describe their camera keys.
- **Matrices and numbers have spoken forms**: matrices as "the 2 × 2 matrix with rows 1, 2; then 3, 4", fractions
  as "minus 3 over 4", approximate values as "about 1.2 times 10 to the power minus 8". Symbolic eigenvalues are
  written as text, (3 + √5)/2 ≈ 2.62, which screen readers read symbol by symbol; a purpose-made spoken form is not
  there yet (see §3).
- **Keyboard**: every draggable point moves with the arrow keys (v in the activity turns round the circle by 1°,
  Shift for 10°); the 3D views turn with the arrow keys; camera presets and Reset view are buttons; Enlarge and Esc.
- **Live announcements are throttled**: an explorer speaks only after the learner pauses (700 ms), and only when
  something changed. While v is dragged or swept on the eigenvalue page, nothing is said until it rests on an
  eigen-direction ("On an eigenvector line, λ about 3.00"); the flagship says nothing during a drag and gives the
  full description when the drag ends. The activities' simulations announce at most once per pause.
- **Reduced motion**: Play, the grid morph and the sweep jump straight to the result.
- **Collapsible secondary content**: the flagship's secondary readouts and every page's "Why it works" are
  `<details>` with a summary that names what is inside; open on wider screens, closed at first on phones. The main
  readouts, the matrix and the drawing are never collapsed.

## 3. Known limits

- The 3D views are `role="application"` regions turned with the arrow keys; screen-reader users get the same
  information from the descriptions and the readouts, not from the picture.
- Dragging needs a pointer or the arrow keys; there is no voice input.
- Symbolic eigenvalues such as (3 + √5)/2 have no purpose-made spoken form; how they are read depends on the screen
  reader (checklist item 7).
- Automated contrast measurement samples pixels; text crossing several backgrounds at once is judged against the
  most common one.

## 4. Checklist for a person who uses a screen reader

To be done by people who use screen readers daily (for example NVDA with Firefox or Chrome on Windows, VoiceOver
with Safari on macOS and iOS, TalkBack with Chrome on Android). Record what happened, not just pass or fail.

**Hub and pathway**
1. Can you find the eight pathway steps as a list, and does each say what it builds on and what you will learn?
2. Can you reach every explorer from the hub, and tell which ones are guided activities?

**Each explorer** (matrix transformations, eigenvalues, subspaces, composition, change of basis)
3. Type a matrix. Is each entry announced with its row and column? Is an invalid entry explained?
4. After a change, do you hear what changed, once, after you stop? Is it too much, too little, or too often?
5. Can you understand the drawing from its description alone? What is missing?
6. Move a point with the arrow keys. Do you know where it is after each move?
7. Are fractions, negative numbers, ≈ values, "times 10 to the power", and √5 read clearly?
8. On the subspaces page, can you tell which subspace is which, and in which space (domain or codomain) it lives?
9. On the eigenvalue page, can you tell when v is an eigenvector, without the picture?
10. On the composition page, can you follow which map acts first?
11. On the change-of-basis page, is it clear that v itself does not move?
12. Do the collapsible sections, Reset, Enlarge and the camera buttons say what they do and whether they are open?

**Activities**
13. Can you make a prediction, do each task, record a row and answer a question without the mouse?
14. Do you know when a task is complete?
15. Does the mastery check tell you your score and the right answers?

**General**
16. Is there anything you could not do, or could only do with sighted help?
17. Is anything announced that you did not need?
