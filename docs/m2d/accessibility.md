# Accessibility: Linearia, Milestone 2D (brief §15)

What was built and checked for the six new explorers, the four new activities and the hub. This is a record of
automated checks and of design decisions, **not a conformance claim**: no person using assistive technology has
tried these pages yet (§5).

## 1. Results

| Check | Scope | Result |
|---|---|---|
| axe-core, every severity (WCAG 2.0, 2.1, 2.2 A and AA rules) | 11 pages (hub, 6 explorers, 4 activities) × desktop and phone × light and dark = 44 runs | **0 violations** (`benchmarks/axe.json`) |
| axe in the browser suite, serious and critical | 18 pages and states in light and dark, desktop and phone, including linked states (dependent vectors, rank-deficient fits, rectangular SVDs) | 0 |
| Contrast of text drawn inside the SVG pictures, measured in pixels against what is actually behind each label | 428 labels on the new pages, light and dark | lowest ratio **4.77 : 1**; all at least 4.5 : 1 (`benchmarks/svg-label-contrast.txt`) |
| Keyboard walk with Tab from the top of each page to the end | 11 pages | every control reached, no trap, focus visible everywhere (`benchmarks/tabwalk.txt`; see the note on cards below) |
| Unique ids and resolvable aria references | all new pages and activities | 0 duplicates, 0 broken references (browser test) |
| No sideways scrolling | new pages and activities at 412, 360 and 320 px | none (browser test) |

### Fixed during this check

| Problem | Where | Fix |
|---|---|---|
| A second `<title>` with the same id as the page paragraph that names the 3D drawing (axe "needs review: duplicate-id-aria") | activity *When volume disappears* | the 3D view no longer writes a title when the named element is outside the drawing; a browser test now checks unique ids on every new page |
| Two SVG label colours below 4.5 : 1 on some backgrounds (orange and grey labels, about 4.2 : 1) | projections, least squares | darker label colours (#7C2D12, #334155): lowest ratio now 4.77 : 1 |
| A button below the 24 × 24 px target size | least squares (link to the geometry view) | standard button classes |
| Left-out terms shown faded with opacity, which axe could not measure and which lowered contrast | low-rank matrix mode | dashed borders instead of opacity |
| Hub quick-launch text in dark mode below 4.5 : 1 | hub | the group cards use the page's paper colour |

### "Needs review" items left by axe

axe leaves 408 colour-contrast items as "needs review" across the 44 runs. They are SVG text labels (axis numbers,
vector names) whose background axe cannot determine because they sit over drawn shapes. These are exactly what the
pixel measurement above covers: every one of them was measured, and the lowest is 4.77 : 1.

### Focus on cards

The "Keep going" cards at the bottom of each page show focus with a ring around the whole card
(`.kv-card:focus-within`) rather than on the link itself. The keyboard walk reports these links as "no ring" because
it looks at the focused element only. This is the shared card style from earlier milestones, unchanged.

## 2. What was built for accessibility in 2D

- **Keyboard**: every draggable thing has a keyboard equivalent. Vector tips and data points are focusable handles
  moved with the arrow keys (Shift for bigger steps); Delete removes a data point; 3D views turn with the arrow keys
  and have Front, Side, Top and Reset view buttons; Gram–Schmidt and the SVD steps have Next, Previous and Play
  buttons; sliders are native range inputs with number boxes next to them.
- **Matrix inputs**: every cell has a label that says its row and column (for example "Row 2, column 3 (a₃, entry 2)"
  on the determinants page), and is described by the help text that explains what may be typed and by the message
  line where input errors appear.
- **Spoken mathematics**: radicals and symbolic values have a spoken form ("the square root of 6, over 3"); matrices of
  radicals are read cell by cell.
- **Text equivalents**: each drawing has a title and a description that is rewritten as it changes (for example the
  projection's description says where p is and that r is perpendicular), and every number in a drawing is also in
  the readouts. Changes are announced through a polite live region, once per change, not on every frame of a drag.
- **The low-rank pictures**: the original, the approximation and the error each have a text description with the
  rank, the energy kept and the relative error; the spectrum has a description with the range of singular values.
- **Reduced motion**: with the system setting on, the SVD's steps jump to each stage instead of animating, and Play
  waits longer between steps (Gram–Schmidt 2.6 s instead of 1.5 s; the SVD 2 s instead of 1.5 s). Nothing on the pages
  moves on its own otherwise.
- **Light and dark**: all new colours were measured in both. Drawing panels stay light in dark mode, as in 2B and 2C.
- **Small screens and touch**: one column below 960 px; secondary readouts collapse on phones (the main ones never);
  each handle's touch area is a circle about two and a half times the size of the drawn ring; touch gestures on a
  drawing go to the drawing (no accidental page scroll while dragging), and the page scrolls from anywhere outside it.

## 3. Phone and touch measurements

From the slow-phone benchmark (`benchmarks.md` §2): dragging a vector tip or a data point by touch draws the next frame
within 39 ms at the 95th percentile, with the CPU slowed 4×. Dragging a 3D view by touch: 29 ms.

## 4. Known limits

- Pictures cannot be fully described in words: a learner who cannot see the low-rank pictures gets the numbers (energy,
  errors) and a description, not the picture itself.
- The 3D views are projections onto the screen; depth is shown by shading and by the numbers. Someone who relies on
  the drawing alone may misjudge depth; the camera buttons and the readouts are there for that.
- Spoken forms cover the symbolic values Linearia produces (fractions, square roots, ±). They are not a general
  MathML reader.
- The guided activities' sliders use the steps of their models (quarters, whole degrees), so a screen-reader user
  hears each step; long sliders are tedious with arrow keys, and the number box next to each slider is the faster way.

## 4a. The lab strip on phones (release review)

At 740 px and below the strip's "Search all labs" link shows a magnifying-glass icon instead of words. Its accessible name is
still "Search all labs" (from the link's `aria-label`, which matches the words shown on wider screens, so screen readers
and voice control use the same name at every width), its destination is unchanged, its focus ring is drawn inside the link so the strip's edge cannot clip it,
and its target is about 28 × 43 px. Browsers scroll a focused element into view only when it is entirely hidden, so
a strip link that was partly hidden stayed partly hidden when focused (in 2.0 too); the strip's head script now
scrolls the list so that a focused link is wholly visible. Browser tests at 320, 360, 390, 430, 701, 717, 740, 741,
768 and 1280 px, in the strip's real font on any machine, check the name, the destination, the visible focus ring,
the target size, that every link is wholly in view when reached with Tab or Shift+Tab, and that nothing is hidden at
390 px and wider. Not yet checked: VoiceOver and TalkBack on real phones
(`docs/release-2.1/beta-testing-checklist.md` items 6–7).

## 5. Checklist for a person who uses a screen reader (not yet done)

To be run by someone who uses a screen reader daily (NVDA with Firefox or Chrome on Windows, VoiceOver with Safari on
macOS or iOS, TalkBack with Chrome on Android):

1. On *Orthogonality and projections*, type v = (2, 3) and s₁ = (3, 1). Can you find p, r and the distance from v to
   the line without looking at the drawing? Is the right-angle check understandable?
2. On *Gram–Schmidt and QR*, step through three vectors with Next. Is each step's announcement enough to follow what
   was subtracted? Are Q and R with square roots read correctly?
3. On *Least squares*, move a data point with the arrow keys. Do you hear the new fit without being flooded? Delete a
   point.
4. On *The singular value decomposition*, choose a 3 × 2 preset. Are the singular values and the "before and after"
   description understandable?
5. On *Low-rank approximation*, change the rank. Do the energy and error descriptions tell you how good the picture
   is?
6. On *Determinants and volume*, choose "Flattened into a plane". Is it clear that the volume is 0 and why?
7. In *When volume disappears*, make one prediction and complete one task. Is it clear when a task is done?

Record what was hard, not only what failed. No results exist yet.
