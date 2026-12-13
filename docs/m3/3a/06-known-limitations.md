# 6. Known limitations

What Milestone 3A does not do, or does only approximately, as built. Each is either stated on the page concerned or
recorded here for review. Nothing below has been hidden from the pages' own notes.

## 6.1 Release, devices and review

- **Not released.** Calculo 3D is a private preview under `dev/`, excluded from the deployed site, noindex, and in no
  menu, search result, sitemap or lesson index. Nothing was merged or deployed.
- **One physical device.** Only the owner's Windows/Chrome/Intel computer has been measured, on the 3A.0 device page,
  not on the 3A explorers (report 5). Every other device, including every phone and tablet, is untested.
  Representative mobile testing is a requirement for the public beta.
- **No human mathematical review** has been done. The worksheet (report 8) is ready for one.
- **No human accessibility testing**: no screen-reader session, switch or voice-control test, on any device (report 3).
- **No learners have used these pages.** Nothing here claims an educational outcome.
- **Performance budgets missed under 4× CPU throttling** in this workspace (report 4): a new example in A2 (up to
  about 260 ms to the next frame at the 95th percentile, against a 200 ms budget), a new level in A4 (about 72 ms of
  synchronous work at the 95th percentile, against 50 ms), an occasional slow step in A5 (151 ms at the 95th
  percentile with OGL), and A4's Canvas fallback while turning (10.8 ms of JavaScript per frame at the 95th percentile,
  against 8 ms). Whether real phones show the same is for the mobile testing to say. Load was measured only as time to
  first frame (1.8–2.2 s on slow 4G); largest contentful paint, layout shift and total blocking time were not measured.

## 6.2 Drawing

- **Sampled pictures.** Surfaces, contour lines, level surfaces and curves are drawn from samples. Detail narrower
  than a grid cell (a thin spike, a fast oscillation, a tiny loop of a level curve, a small piece of a level surface)
  can be missed, and two pieces closer than a cell can appear joined. Pages say so where it matters; counts of pieces
  are counts found, never guarantees.
- **Gaps at the edge of a domain.** A surface cell is drawn only if every domain condition provably holds on the whole
  cell, so the surface stops up to one cell short of a domain's edge (the hemisphere's rim, the line y = x for
  ln(x − y)). The gap is the grid's: an excluded curve or point has no thickness, and the pages say so.
- **Parametrized surfaces at the window.** Quadrics, coordinate surfaces and regions are cut at the window by leaving
  out cells, so their edge there is jagged by up to one cell. Graphs z = f(x, y) are cut cleanly at the z-window.
- **The Canvas 2D fallback** (no WebGL) sorts triangles by depth instead of using a depth buffer: where surfaces cross,
  the picture can be wrong, and lines drawn over a surface (level curves, traces) show through it. The fallback uses
  coarser meshes and lines instead of tubes. Every number and description is unaffected, and each page says so.
- **Translucent surfaces** (planes, spheres, coordinate surfaces, regions) are drawn in an order sorted by their
  centres, which can be wrong where two translucent surfaces interleave.
- **Labels** in the view can overlap each other or a surface; they are also given in text.
- **Single precision.** Drawn vertices are stored as 32-bit floats (about 7 significant digits). The verification
  allows exactly that rounding and no more.

## 6.3 Mathematics

- **The engine's simplifier is limited** (by design, report 13 of 3A.0): it knows sin² + cos² = 1 and exact values at
  multiples of π/6 and π/4, but not, for example, cos(arctan 2) = 1/√5. An exact result it cannot write briefly is
  shown by its decimal, marked ≈ "from an exact expression too long to show", and converting coordinates back is then
  reported as equal "to floating-point accuracy" rather than exactly.
- **Inverse trigonometric values** are recognised only from the table of multiples of π/6 and π/4, and only after the
  identity is checked exactly; other angles are written as arctan(·) or arccos(·), which are exact but not simplified.
- **Exact lengths** are given only for the five examples whose closed forms are worked out (and checked); every other
  length is a quadrature estimate with its error estimate and a guaranteed lower bound.
- **Critical points** are found by Newton's method from a grid of starting points; one between starting points can be
  missed (the page says so). Their positions and heights are approximations.
- **Level surfaces** are capped at 64 cubes a side and 300 000 triangles (40 000 in the fallback); a surface over the
  cap is cut off and the page says so. Without module workers the computation runs on the page in slices, at most 32
  cubes a side. A job is stopped after 30 seconds.
- **Quadrics** are axis-aligned only; rotated quadrics and cross terms are out of scope. Traces of a graph z = f(x, y)
  are drawn and written, but only quadric traces are classified.
- **A1 coordinates** are fractions and decimals only (so that every distance is an exact square root of a fraction);
  radicals such as √2 are accepted in A2, A8 and the curve explorers but not as A1 coordinates.
- **Ranges** of typed functions are sampled in the window and labelled "not the range".

## 6.4 Interaction and pages

- **Investigations are checked numerically where they cannot be checked exactly**: "a domain that is a disc" is
  compared with a disc on a 60 × 60 grid; "the steepest point" is within 90% of the largest sampled steepness; "the
  saddle's level" is within 0.005 of a numerically found saddle; "on the cylinder x² + y² = 4" is tested at 61 points.
- **Links** keep the main state of each explorer (points, functions, curves, intervals, levels), not every toggle (for
  example the vectors shown in A7, or a region in A8).
- **Play** in A7 moves t at a fixed rate; with reduced motion it becomes a Step button.
- **Tables of values** cover whole-number points from −2 to 2 (A2, A4) and nine values of t (A5–A7), not the whole
  sampled grid.
- **Dark theme**: the explorers' maps and insets have dark colours; the 3D view's own background stays light in both
  themes, as in 3A.0.

## 6.5 Integration

- **Calculo's home page** (a separate repository) does not link to Calculo 3D yet: the link is prepared as a snippet
  in report 11 and is to be added only at release.
- **The hub** is generated and works at `dev/calculo-3d/`; at release the lab's visibility becomes "public" and it moves
  to `/calculo-3d/`.
- **The three.js comparison backend** is still in the repository and on the 3A.0 reference pages; it is never loaded by
  an explorer page. It is to be removed, with its vendor folder, once representative mobile testing confirms OGL.
- **Lesson pages' runtime token.** The lesson runtime gained the lab activities, so the version token in the address
  of `runtime.js` changed on Linearia's nine activity pages (report 10). Everything else in those pages is unchanged.
