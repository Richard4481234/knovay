# 5. Accessibility

## 5.1 Automated scans

axe-core was run against WCAG 2.0, 2.1 and 2.2 A and AA rules, failing on serious or critical violations. It covered
each of the seven 3C explorers, the Calculo 3D hub and the two new activities:

- in light and dark mode;
- at desktop and phone sizes;
- in `tests/e2e/calc3d-explorers.spec.mjs`, the same suite as the fifteen older explorers.

All pass (§3.5 of the verification report has the final run). The same suite checks that no 3C page scrolls sideways
at phone width (Pixel 7).

## 5.2 Keyboard

Every control is a native input, select, button or radio button, in reading order. The browser tests take these paths
by keyboard:

| Explorer | Path tested |
|---|---|
| C1–C7 | An example chosen with Tab and Enter |
| C2 | The order tabs (dy dx, dx dy) with the arrow keys |
| C3 | The polar cell's ring with the arrow keys, and the cell's description updates |
| C5 | The coordinate-system tabs with the arrow keys |
| C6 | The square's side with the arrow keys, and the measured ratio updates |
| all | Cancel, which appears only while an integral is computed, is a real button in the tab order |

The 3D views are the existing ones from 3A and 3B (`role="application"`, with their key list announced): the arrow keys
turn the view, + and − zoom, and 0 resets it.

## 5.3 What a screen reader is given

- **Every result in words.** Each integral readout has an accessible name that states the value and its kind, such as
  "The integral, dy dx: 1/24 (exact)" or "≈ 3.1415927 (numerical: estimated error 2.9 × 10⁻¹⁰; certified to lie
  between 3.1410903 and 3.1425966)". The kind is never carried by colour alone: the visible label says *Exact*,
  *Estimate*, *Estimate, with a certified bound*, *Unresolved* or *Not computed*.
- **Progress.** "Calculating (2 of 5): integrating, 96,050 evaluations on 2,833 pieces (1.7 s)." is in a status
  region.
  Cancel reports "Cancelled. Nothing was computed for these settings".
- **Pictures.**
  - Each 3D view has a text description, rewritten after every change: the surface or solid, the region, the columns
    of C1 and how many hang below the plane, the cell of C3 or C5.
  - C6's two maps and the activities' drawings are SVG images, each with a title and a caption. C6's caption names
    the fold curve (solid red) and the singular curve (dotted purple), so colour is not the only cue; the line styles
    differ as well.
- **Changes announced.** Choosing an example, or moving a cell or a square, is announced in a polite live region,
  as in 3A and 3B.

## 5.4 Colour and contrast

- The result-kind labels, the region fills and outlines, and the fold and singular curves have dark-mode variants.
  axe's contrast checks pass in both modes.
- The fold and singular curves differ by line style (solid, dotted) as well as by colour (red, purple).

## 5.5 Not tested

- **No session with a real screen reader** (VoiceOver, NVDA, TalkBack). The accessible names and descriptions above
  were read from the page, not heard.
- Zoom to 200% and 400%, Windows high-contrast mode, and voice control were not tested for 3C.
- The physical-device check of 3B (touch, phones, tablets) has not been repeated for the 3C pages.
