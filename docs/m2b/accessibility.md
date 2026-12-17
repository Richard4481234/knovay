# Accessibility: Linear Algebra Lab and the matrices lesson (Milestone 2B)

Measured 11 December 2026 on the development branch, served locally. Automated tools catch only part of what
matters; this is not a claim of conformance with WCAG, and nobody who relies on assistive technology has used
these pages yet.

## Results

| Check | Scope | Result |
|---|---|---|
| axe-core, WCAG 2.0, 2.1 and 2.2 A and AA rules, every impact level (`tools/perf/learn-axe.js tools/perf/pages-la-axe.json`) | 11 URLs (hub, subject page, the three explorers, a system loaded by link, five lesson stages) × light and dark × 1440 px and 390 px = 44 runs | **0 violations** (`benchmarks/axe.json`) |
| axe inside the browser tests | the four lab pages, light and dark, desktop and phone | 0 serious or critical |
| Text contrast in the drawings, measured from rendered pixels (axe cannot see behind SVG text) | every text element in the drawings, default state plus singular, nearly singular, projection, zero matrix and the 3D view, light and dark | lowest ratio **5.5:1** (axis numbers on the shaded span); all at least 4.5:1 |
| Contrast of meaningful lines (WCAG 1.4.11, 3:1) | column arrows, v and A·v, kernel, image, span, sum, shape outline, axes, the "before" outline | all at least 3.3:1 on the paper and on the shading |
| Keyboard walk (Tab through every page) | hub, three explorers, lesson | every stop shows a focus mark; focus cycles back to the start; no trap |
| Phones | 412, 390, 360 and 320 px | no sideways scrolling; default examples fit their boxes |

### "Needs review" items left by axe, and what they are

- `color-contrast` on text over the drawings and on fractions drawn with CSS: axe cannot compute the background.
  Measured from pixels instead (row 3 above).
- `label-content-name-mismatch` on the zoom buttons: their visible text is a symbol (− and +) and their spoken
  names are "Zoom out" and "Zoom in"; WCAG 2.5.3 concerns text labels, not symbols.
- `th-has-data-cells` on the lesson's measurement table: it is empty until the learner records a row (the shared
  table from Milestone 2A).

### Fixed during this check

- The axis numbers sat at 4.49:1 on the span shading. They are darker now (#525D6E) with a thin paper-coloured
  outline: at least 5.5:1 on every shading the drawings use.
- The original axes (2.5:1) and the dashed "before" outline (2.9:1) are reference marks the learner uses; both are
  darker now (3.3:1 or better). The faint grid lines remain texture.
- Lesson cards on /explore/ in dark mode used navy text on a dark card (failed contrast); they now use the theme's
  secondary text colour.
- On the homepage on phones, the guided-path "Start" links were overlapped by the subject tiles above them,
  because the sections that are rendered only when they come into view kept a 900 px placeholder that the subjects
  section (now 14 subjects) outgrew. Each section now has a placeholder close to its measured height.

## What the pages do

- **Every drawing has a numeric alternative beside it.** The matrix, the columns, A·v, det A, area factor,
  orientation, rank, kernel, image and inverse (flagship); the vectors, weights, combination, span, basis and
  dimension (span); the current matrix as a table with row and column headers (row reduction). Nothing is shown
  only in the picture.
- **Drawings** are SVG with `role="group"`, a title and a description that is updated as the matrix changes. The
  draggable points are buttons with `aria-roledescription="draggable point"` and a spoken name with their
  coordinates; arrow keys move them by the chosen step. The 3D view turns with the arrow keys. The 2D/3D tabs follow
  the tab pattern (arrow keys switch).
- **Live announcements** (polite) after each change: the new matrix facts, the result of each row operation and the
  form reached.
- **Fractions** are drawn as stacked numbers by CSS, with a hidden plain-text version ("−3/4") that screen readers
  read and that is copied with the text. Matrices in tables have captions; matrices inside sentences and lesson
  questions have a hidden reading ("the 2 × 2 matrix with rows 2, −3; then 1, 4").
- **Approximate values** are marked with ≈ in text and in speech; there is no colour-only signal.
- **Targets**: drag handles have a hit circle of 46 px on desktop, 40 px on a 390 px phone and 32 px on a 320 px phone; buttons and selects
  use the site's controls.
- **Reduced motion**: "Play the transformation" jumps to the result; the row highlight after an operation does not
  fade.
- **Light and dark**: the pages follow the site theme. The drawing itself is light "paper" in both themes, as in
  the other labs, so its colours have one tested set of contrasts.
- **Without JavaScript** the explanations ("Why it works") are complete and the page says the explorer needs
  JavaScript.

## Known gaps

1. No session with a screen-reader user or a keyboard-only user yet. The live announcements may be too frequent
   while dragging; that needs a real user's judgement.
2. Mathematics is HTML, not MathML. Formulas read as text ("det A equals a d minus b c"), which is understandable
   but not navigable as structure.
3. The 3D view is a picture; its information is in the numbers beside it, but turning it gives a screen-reader user
   nothing new.
4. Dragging needs a pointer or the arrow keys; there is no "type the coordinates of this tip" field on the handle
   itself (the matrix entries serve that purpose).
5. English only.
