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

- On 390 px phones the shared lab strip no longer shows "Search" without a swipe once Linearia is added (decision for
  the owner in `integration-plan.md` §4).
- The strip and switchers on the other four sites change only when their branches are merged after knovay.

## Name

- "Linearia" is a working name until the official trademark search is done (`docs/m2c/branding.md`).
