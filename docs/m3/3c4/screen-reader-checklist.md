# A short screen-reader check for Calculo 3D (decision D6)

**No screen-reader testing has been done.** Nothing in the accessibility work has been confirmed with an actual
screen reader, and the automated checks (axe, focus, contrast, reflow) do not establish that the pages work with one.
This checklist exists so that a first pass can be made in about twenty minutes, on three pages that stand for the
other four, rather than all seven. The longer per-reader instructions stay in `../3c1/06-accessibility.md` §6.4 and
are not replaced by this.

## Before you start

- One screen reader is enough for a first pass: **NVDA with Firefox** (Windows, free from nvaccess.org),
  **VoiceOver with Safari** (Mac or iPhone), or **TalkBack with Chrome** (Android).
- Use the live pages on knovay.com, or the private claude.ai copy (`../3c1/07-device-testing.md`).
- Write what you hear only where it differs from "Expect". Anything unclear, repeated, or silent is worth noting even
  if it is not wrong.
- Keys: NVDA moves with the arrow keys, **H** jumps between headings, **Insert+Tab** says where the focus is.
  VoiceOver moves with VO+Right Arrow (**VO+Cmd+H** for headings) and reports focus with **VO+F3**. On a phone, swipe
  right to move and double-tap to press; the rotor or reading controls set to Headings give the headings.

## The twelve checks

Three pages: **C2** `/calculo-3d/iterated-integrals/`, **C4** `/calculo-3d/triple-integrals/`,
**C6** `/calculo-3d/jacobian-transformations/`.

| # | Page | What to do | Expect | Heard |
|---|---|---|---|---|
| 1 | C2 | Move through the headings from the top | The title, then each section in the order they appear on screen, none skipped and none out of place | |
| 2 | C2 | Tab to the integrand box | It is named ("f(x, y)" or similar), and its current contents are read | |
| 3 | C2 | Type `x*y+1`, wait a second | The new result is read **once**, beginning with what kind it is ("Exact", "Estimate, with an interval bound") | |
| 4 | C2 | Type `x*` and wait | "Incomplete expression", read once; the bounds box that is wrong is reported as invalid when you reach it | |
| 5 | C2 | Tab to the examples, press Enter on "Fubini's counterexample" | The example's note, then the results, then "Not computed" with its reason | |
| 6 | C2 | Move to the figure of the region | A description naming the region, the hatching, and the orange slice | |
| 7 | C4 | Set the bounds to a ball (z from `-sqrt(1-x^2-y^2)` to `sqrt(1-x^2-y^2)`, y from `-sqrt(1-x^2)` to `sqrt(1-x^2)`, x from −1 to 1) | After about a second and a half: "Still calculating. The Cancel button stops the calculation", **once**, and not the progress text over and over | |
| 8 | C4 | Tab to Cancel and press Enter | "Cancelled. Nothing was computed…", once | |
| 9 | C4 | Ask where the focus is (Insert+Tab, VO+F3) | The status line, not "document": the focus is moved there when Cancel disappears | |
| 10 | C4 | Tab through the page without a mouse | Every control can be reached, each is named, and the order follows the page | |
| 11 | C6 | Read the two figures' captions | Each names its map, the hatching of D, the cross-hatched square, which way its boundary is traced (↺ or ↻), and any point covered twice | |
| 12 | C6 | Type your own map, for example `u + v^2` and `v` | The page stays usable while it decides the sign of det J, and the sign is read when it is settled | |

If you have a 3D view in front of you (C1, C3, C4, C5, C7), one more: move to the view and expect its name and a
description of what it shows; the buttons below it turn and zoom it, since the drag gesture belongs to the screen
reader.

## What a failure means

Anything heard twice, not at all, or out of order is worth reporting even if the page looks right. Write it down with
the page, the step number and the screen reader, and I will fix it. Until this is done, the pages' accessibility is
tested automatically only, and I will not describe it as more than that.
