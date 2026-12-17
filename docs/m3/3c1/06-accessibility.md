# 6. Accessibility review

**No assistive technology was used.** Everything in §6.1–6.3 was measured by automated scripts in headless Chrome.
No screen reader, switch device or real phone was involved. §6.4 gives instructions for testing with NVDA, VoiceOver
and TalkBack; those tests have **not** been performed.

Scripts: `tools/perf/a11y-audit-3c.mjs` (raw output: `a11y-3c.json`, screenshots in `screenshots/a11y/`) and the axe
scans in `tests/e2e/calc3d-explorers.spec.mjs` (WCAG 2.0, 2.1 and 2.2 A and AA rules, light and dark themes, every
explorer; results in `05-verification-results.md`).

## 6.1 Results

| Check | C1 | C2 | C3 | C4 | C5 | C6 | C7 |
|---|---|---|---|---|---|---|---|
| Tab stops from the top of the page (whole page / inside main) | 93 / 60 | 88 / 55 | 89 / 56 | 90 / 57 | 91 / 58 | 81 / 48 | 87 / 54 |
| Focused controls without a visible indicator | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Fits at 320 CSS px wide (400% zoom of a 1280 px window), no sideways scrolling | yes | yes | yes | yes | yes | yes | yes |
| Fits at 640 CSS px (200% zoom) | yes | yes | yes | yes | yes | yes | yes |
| Animations or transitions running with "reduce motion" | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Controls under 24 × 24 CSS px on a phone (WCAG 2.5.8) | 5 ¹ | 0 | 0 | 0 | 0 | 0 | 0 |
| Controls under 44 × 44 (the enhanced size, 2.5.5, AAA) | 18 | 21 | 18 | 18 | 21 | 8 | 19 |

¹ C1's three radio buttons and two checkboxes are 15 × 15, but each sits inside a label that activates it: the radio
labels are 120–190 × 40 px pills, the checkbox labels 149–159 × 24. Whether the label counts as the target is a
judgment; the styles are shared with the 3A pages and were not changed.

The controls under 44 px are mainly the 3D view's buttons (Reset, Front, Side, Top, turn, tilt, zoom), 36 px high, and
the example chips, 36 px high. These are shared with 3A and 3B and meet the 24 px minimum.

**Focus order.** On every page: breadcrumb, the 3D view (one stop; arrows turn it), the view's buttons, the integrand,
the bounds in reading order (outer variable first, as the integral reads), the examples, the options, the results'
details, the link button, the explanation, the pathway links, and the list of explorers. C6 has no 3D view; its order
starts with the map's two formulas and D's four ends. No control was outside the page or invisible when focused.

**Forced colours** (Windows high contrast, emulated): text, inputs, buttons and the result badges follow the system
colours. The SVG maps and the 3D view keep their own colours, as browsers do for SVG and canvas, so the drawings look
the same as without forced colours: legible, but not in the user's chosen colours. Screenshots:
`screenshots/a11y/C*-forced-colours.jpg`.

**Reduced motion.** The 3C pages have no animation: camera moves are instant and drawing happens only when something
changes. Nothing ran with "reduce motion" on.

## 6.2 What a screen reader is offered while the page works

Logged from every change of a live region (polite unless marked):

- **Choosing an example.** The example's own note (from the page's live region), then the result readouts as they
  arrive (for example "Exact 1/24 ≈ 0.041666667", then its notes as a list). C3 and C5 also update the selected cell's
  description. C6 announces "Deciding the sign of det J on D…" and then the sign.
- **A typo in f.** One alert: "Incomplete expression".
- **A long calculation (3C.1 change).** The status line ("Calculating (2 of 3): integrating, 120,000 evaluations
  (0.8 s)") is **no longer a live region**. It changes several times a second, so a screen reader would have read
  every change. Now the page's polite region announces "Still calculating. The Cancel button stops the calculation."
  once, if the calculation is still running after 1.5 s.
- **Cancel (3C.1 change).** Announced once: "Cancelled. Nothing was computed for these settings; …". The result
  readouts say "Cancelled.". Before 3C.1 the focus was lost when the Cancel button disappeared. It now moves to the
  status line, which says what happened. Checked by `calc3d-3c.spec.mjs`.
- **Failure.** "The calculation failed: …", announced once.
- **C6, changing only f or the point (3C.1 change).** The sign of det J and the overlap search are no longer
  recomputed, so their texts are not announced again.

**Not verified:** how each screen reader groups or interrupts these announcements. Polite announcements may be read
after the user's current speech, or merged. That is what §6.4 is for.

## 6.3 Touch

Phone-sized window (Pixel 7, touch): every control is reachable without hovering; the 3D views turn with one finger and
zoom with two (3A's view, unchanged); nothing is wider than the screen. Real-finger use is in the device check
(`07-device-testing.md`, by-hand items "touch" and "buttons").

## 6.4 Testing with a screen reader (not performed; instructions for you or a tester)

Use the release candidate locally or the private claude.ai copy (`07-device-testing.md`). About 20 minutes per screen
reader. Write down what you hear where it differs from "Expect".

### NVDA with Firefox or Chrome (Windows)

1. Start NVDA (free from nvaccess.org). Open `…/calculo-3d/iterated-integrals/`.
2. Press **H** repeatedly. Expect the page's headings in reading order, starting with its title, and none skipped or
   out of place.
3. Press **Tab** to the integrand box (NVDA switches to focus mode). Type `x*y+1` and wait one second. Expect the new
   result to be read once ("Exact …" or "Estimate, with an interval bound …"), not the progress text.
4. Type `x*` and wait. Expect "Incomplete expression" once.
5. Press **Tab** to the examples and **Enter** on "Fubini's counterexample". Expect the example's note, then the
   results, then "Not computed …" with the reason.
6. Open `…/calculo-3d/triple-integrals/`, set the bounds to a ball in Cartesian coordinates (z from
   `-sqrt(1-x^2-y^2)` to `sqrt(1-x^2-y^2)`, y from `-sqrt(1-x^2)` to `sqrt(1-x^2)`, x from −1 to 1). Expect "Still
   calculating. The Cancel button stops the calculation." once, after about a second and a half.
7. Tab to **Cancel** and press Enter. Expect "Cancelled. Nothing was computed…" once. Then press **Insert+Tab** (NVDA's
   "where am I"). Expect the focus on the status line, not on "document".
8. Open `…/calculo-3d/jacobian-transformations/` (two flat maps, no 3D view) and read the two figures' captions with
   the **down arrow** in browse mode. Expect a description of D and of T(D), including the image fill and any point
   covered twice.

### VoiceOver with Safari (Mac or iPhone/iPad)

- **Mac:** Cmd+F5 starts VoiceOver. Use VO+Right Arrow to read, VO+Space to press. Repeat steps 2–8 above (headings:
  VO+Cmd+H).
- **iPhone/iPad:** Settings → Accessibility → VoiceOver. Swipe right to move, double-tap to press. Use the rotor (two
  fingers turning) set to Headings for step 2. On the 3D view, expect its label and description to be read. Turning it
  uses the buttons below it with VoiceOver on (the drag gesture belongs to VoiceOver). Typing a formula uses the
  on-screen keyboard: check that the result is announced after you stop typing.

### TalkBack with Chrome (Android)

Settings → Accessibility → TalkBack. Swipe right to move, double-tap to press; reading controls (swipe up then down) set
to Headings for step 2. As for VoiceOver, use the view's buttons to turn the 3D view. Check steps 3, 6 and 7 in
particular: that the progress text is **not** read repeatedly, that "Still calculating" is read once, and that after
Cancel the focus is on the status line.

**Report back:** the screen reader and browser with versions, the step, what you heard, and what you expected.
