# 3C.4: tap targets and cues beyond colour (decisions D4 and D5)

**Status: released.** Approved by you on 16 December 2026. Merged into `main` as `ce6f5f9` (parents `2b52a27` and the
branch head `1d5039c`, whose CI run 49726414011 passed all five jobs); GitHub Pages run 49870645490 succeeded, and
the live site was checked afterwards (see §Live checks). To undo: `git revert -m 1 ce6f5f9`, then push `main`. Decision D6's checklist is beside this file; D3's changelog and tag instructions went
to `main` as documentation (`CHANGELOG.md`, `docs/release-2.4/tags.md`).

## D4. C1's small inputs

C1's three radio buttons and two checkboxes sat in labels 40 px and 24 px high, with 15 px controls.

- Each label is now a **44 px high box** (48 px where the browser reports a coarse pointer), and each control is
  **18 px**. The labels wrap their own controls, so the whole box activates the control.
- The rules are scoped to a new class `.c3-tap`, which only C1 carries. `.c3-radio` and `.c3-check` are shared with
  five 3A and 3B explorers; none of them changes.
- Checked at **320, 390 and desktop** widths: every label 44 px, no sideways scrolling at 320 px, and sixteen clicks
  per width at the labels' own edges, each activating that label's control. `tools/perf/tap-targets.mjs` runs that
  check; `tests/e2e/calc3d-3c.spec.mjs` keeps it.

Not changed: the 3A and 3B explorers' own radios and checkboxes. If you want them too, say so and I will apply the
same class there, with the same check at the three widths.

## D5. Not by colour alone

The mathematical colours are unchanged. What a colour said is now also said by the drawing:

| What | Before | Now |
|---|---|---|
| An integration region (C2, C3, C6) | green fill | green fill **hatched** one way |
| The highlighted cell (C3, both maps; C6's square) | orange fill | orange fill **cross-hatched** |
| A fold, where det J = 0 and changes sign (C6) | red line | a **thick red line in a white casing** |
| Singular points without a sign change (C6) | purple dotted | the same, **thinner**: weight now separates the two |
| Orientation (C6) | said in words only | an **arrow in the square**: ↺ where the boundary is traced anticlockwise, ↻ where T reverses it, taken from the signed area the readout already reports |
| A bound that cannot be read | red border | red **dashed** border, with the message under the form |

The figure descriptions say the same in words, so a screen reader gets it too.

A dash pattern cannot mark the fold: both curves are drawn as many short segments, and a dash pattern starts again at
each one, which is why the casing is used instead.

**Not done, and why.** C1 and C7 draw their regions as 3D surfaces, where shape and shading already separate them;
C6's image map keeps its plain translucent fill, because the overlap of those fills is what shows a part of the plane
covered twice, and hatching them would hide it. C7's centre of mass and centroid were already two different marks
(● and ○) with their names beside them.

## Checks

- Unit and registry: 308 of 308, build check clean.
- Independent verification `npm run verify:calc3c`: 1,689 exact, 1,275 float, 22 heuristic, 19 unresolved, **no
  failures**; all 59 planted errors caught. (The mathematics is untouched; this confirms it.)
- Browser tests: the 3C spec (12 tests) and the Calculo 3D explorer, hub and accessibility specs — 301 passed on
  desktop and tablet, with three new tests for D4 and D5.
- One pre-existing flake: on the mobile project, "phone width: no Calculo 3D page is wider than the screen" fails
  with `net::ERR_ABORTED` when the whole project runs at once in this two-processor workspace, and passes when run
  alone. It fails the same way on `main` without these changes, so it is the workspace, not this work. CI, which has
  more processors, is the check that counts.
- Screenshots of the new textures, in colour and in greyscale, are in `shots/`.

## Rollback

Not merged, so there is nothing to roll back. If it is merged and you want it undone: `git revert -m 1 <the merge>`,
then push `main`.


## Live checks on knovay.com, after the deployment

Run through the built-in browser on your laptop, 16 December 2026:

| | |
|---|---|
| C1's five labels | all 44 px high, each control 18 px, no sideways scrolling at a 1024 px window |
| C1's far label edge | clicking the right-hand end of the third choice, vertically centred, selected that choice (the link in the address bar changed to `s=ur`) |
| C3's two maps | each carries two textures — hatch on the region, cross-hatch on the cell — and each pattern is defined inside its own map |
| C3's bad integrand | the box is marked with a dashed border as well as the colour |
| C6's fold | one casing path under one fold path; the curve of singular points is 1.6 px, thinner than the fold |
| C6's domain | hatched, with the square cross-hatched |
| C6's orientation arrow | ↺ in D throughout; in the image ↺ at v₀ = 1/2 and ↻ at v₀ = −1/2, matching the readout's "traced clockwise: orientation reversed" |
