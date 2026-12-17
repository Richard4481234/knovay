# Known limitations: Linearia after Milestone 2D

What Linearia does not do, or does only partly, at the end of 2D. Problems that were found and fixed are in
`numerics.md`, `accessibility.md` and `CHANGELOG.md`; this file is about what remains.

## Scope

- **Not a complete course.** Thirteen explorers and nine Linearia activities along a fourteen-step pathway. Not
  covered: general n × n eigenvalue problems, complex vector spaces, abstract vector spaces, Jordan forms beyond 2 × 2,
  iterative methods, and proofs. The hub lists the main gaps.
- **Sizes are small on purpose**: Gram–Schmidt and QR up to 4 × 4; the SVD explorer up to 3 × 3; least squares up to
  12 points (geometry view up to 5 × 3); low-rank matrix mode up to 4 × 4 and pictures up to 128 pixels on the longer
  side; 3D determinants 3 × 3. Exact row reduction stays limited to 8 × 9.
- **Pictures are drawn only for ℝ² and ℝ³.** Larger spaces are described with numbers.

## Mathematics and numerics

- **Exact singular values** are given only when AᵀA or AAᵀ is 2 × 2; for 3 × 3 they are approximate. Singular vectors
  are always approximate, with a stated sign convention, and are not unique when singular values repeat.
- **Square-free simplification** of √N is complete in a stated range (always for the unfactored part below 10¹⁸); beyond
  it, results are marked "simplified as far as checked".
- **Floating-point results** are as accurate as double precision allows. Near a rank threshold the numerical rank is a
  judgement, and the pages say so.
- **Low-rank pictures**: the approximation is shown with values clipped to the display range (stated on the page); the
  storage figure is a count of numbers, not a file size.
- **The SVD stops after 80 sweeps.** No test case has needed more, but if one did the page says the iteration did not
  converge and does not present the result as reliable. Entries beyond about 1.8 × 10³⁰⁸ cannot be represented and are
  refused with a message.
- **Condition numbers** are reported by kind (inversion, least squares, minimum norm, effective). They describe
  sensitivity to small changes in the data, measured in the 2-norm; they are not error bounds for a particular input.
- **Total least squares** is shown only for comparison (a line through the mean point); it is not a full explorer.

## Learning design

- **No learner has used the 2D pages or activities.** The activities' tasks, hints and mastery checks are untested with
  students (`usability-testing-protocol.md`).
- **No human has reviewed the mathematics by hand** (`verification.md` §6).
- Mastery checks are short (a few questions with new numbers each time) and say nothing about long-term learning.
- Progress is stored only in the learner's browser: it does not follow them to another device, and clearing the
  browser's data removes it.

## Accessibility

- No screen-reader user has tried the pages (`accessibility.md` §5).
- Pictures (the low-rank images, 3D views) can only be described in words, not reproduced.
- Long sliders in the activities are slow with arrow keys; the number boxes beside them are faster.

## Performance and measurement

- Measurements were made on emulated phones (CPU slowed 4×, slow 4G), not on real devices.
- The CPU slow-down applies to the page; it may not apply to the Web Worker that computes a picture's SVD, so the
  worker's measured time (about 0.1 s for the built-in picture) may be optimistic for a real slow phone. The page stays
  responsive either way, because the work is off the main thread, and the learner can stop it.
- One earlier measurement (the first 2D load run, before the layout-shift fixes) was overwritten; its values are
  quoted in `benchmarks.md` from the notes taken at the time.

## Navigation

- On phones the strip's Search is an icon (Option B, release review). At 320 and 360 px the strip still scrolls
  sideways; everything stays reachable by swiping or with Tab, and a focused link is scrolled wholly into view.
- If the strip's font (Source Sans 3, from Google Fonts on the lab sites) cannot load, a wider fallback font is used
  and the desktop strip can overflow between 741 px and about 885 px (measured with DejaVu Sans, the widest likely
  fallback); links stay reachable by swiping and with Tab.
- The strip and switchers on the other four sites change only when their branches are merged after knovay.

## Name

- "Linearia" is a working name until the official trademark search is done (`docs/release-2.1/trademark-checklist.md`).
  Web searches are not a trademark clearance. The descriptive name "Knovay Linear Algebra Lab" is prepared as an option.

## Pictures (low-rank approximation)

- A picture is reduced to at most 128 pixels on its longer side before the SVD; that limit stays until the page has
  been tried on real phones. Files over 40 MB or 50 million pixels are refused.
- Decoding uses the browser's own image support: JPEG, PNG, GIF and WebP everywhere; other formats only where the
  browser decodes them. Animated pictures use their first frame.
- Without Web Workers the SVD runs on the page in short slices at 64 pixels; it is slower, and the page says so.
- Pictures are processed only in the browser: not uploaded, not stored, not counted in analytics.
