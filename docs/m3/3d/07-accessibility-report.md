# 7. Accessibility (Milestone 3D)

**Automated only.** No screen reader was used, no physical device, no disabled tester. Automated checks find a
minority of real accessibility problems, so nothing here should be read as compliance. Human screen-reader testing
on the vector-calculus pages remains outstanding, and the checklist for it is in `09-screen-reader-checklist.md`.

Two tools: the axe scans in `tests/e2e/calc3d-explorers.spec.mjs` (light and dark, desktop and phone, on every
explorer, the hub and every activity), and `tools/perf/a11y-audit-3d.mjs`, which goes further — tab order, focus
indicators, reflow at 320 and 640 CSS pixels, reduced motion, forced colours, live regions and touch targets.
Raw results: `a11y-3d.json` and the forced-colour screenshots beside it.

## 7.1 axe

**No serious or critical violation**, in light or dark, on any of the eight explorers, the three activities or the
hub — 190 passing checks on desktop and 114 on the phone project, with one skipped. axe tests about a third of WCAG
success criteria mechanically; it cannot judge whether a description is useful, whether an announcement comes at the
right moment, or whether a drawing can be understood without seeing it.

## 7.2 Keyboard and focus

| | tab stops | without a visible indicator | focusable but off the page |
|---|---|---|---|
| D1 | 107 | 0 | 0 |
| D2 | 104 | 0 | 0 |
| D3 | 87 | 0 | 0 |
| D4 | 85 | 0 | 0 |
| D5 | 102 | 0 | 0 |
| D6 | 105 | 0 | 0 |
| D7 | 95 | 0 | 0 |
| D8 | 97 | 0 | 0 |

The order follows the page: the site's navigation, the drawing (one stop, as an `application` region with its own
label), the view's buttons, the panel's controls in reading order, the investigations, then the explanation. Every
3D view is reachable and operable from the keyboard with the same keys as the earlier explorers.

## 7.3 Reflow (WCAG 1.4.10)

All eight pages fit at **320** and **640** CSS pixels wide — the widths of a 1280-pixel window at 400% and 200%
zoom — with no sideways scrolling.

This found one real failure: conservative fields came out 357 pixels wide at 320, because a readout's name and its
value sat side by side however little room there was. Below 420 pixels every readout now puts its value under its
name. Fixed in `5358db4`, and the measurement above is after the fix.

## 7.4 Movement

With "reduce motion" on, no CSS animation or transition is running after an example is chosen, on any of the eight.
The 3D views do not animate by themselves; they move only while the person is turning them.

## 7.5 Forced colours (Windows high contrast)

A screenshot of each page's top and its drawing was taken with forced colours emulated (`D1-forced-colours.png` …
`D8-forced-colours.png`). The text, the controls and the panel follow the forced palette. **The drawings do not**:
a WebGL canvas is a picture, and forced colours cannot recolour it, so a surface coloured by its contribution keeps
its own colours there. That is the same for every 3D page on the site, it is not something this milestone changed,
and the pages do not rely on colour alone — every quantity a colour shows is also written out in the readouts and in
the figure's description.

## 7.6 What a screen reader is offered

Recorded as the live regions actually changed, in order. On D6, choosing an example gives five announcements: the
figure's description, the integral, the comparison integral, the notes, and the example's own sentence. Typing an
expression that cannot be read gives one, assertively: *Unknown name "x"; the variables here are u and v*. Starting
a long calculation and cancelling it gives, in order: *Still calculating. The Cancel button stops the calculation.*
— *Cancelled.* — *Cancelled. Nothing was computed for these settings; change a setting or choose an example to start
again.* Focus then moves to the status line, which says what happened, rather than being lost with the button that
has just disappeared.

Every page follows the same pattern, and the status line that changes many times a second during a calculation is
deliberately **not** a live region, so that a screen reader is not made to read every change.

## 7.7 Touch targets

| | under 24 × 24 | under 44 × 44 |
|---|---|---|
| D1 | 1 | 26 |
| D2 | 0 | 24 |
| D3 | 0 | 8 |
| D4 | 1 | 8 |
| D5 | 0 | 22 |
| D6 | 1 | 20 |
| D7 | 1 | 18 |
| D8 | 0 | 18 |

The four "under 24" items are the same thing: a checkbox drawn 18 × 18, inside a label that is 152–333 wide and
**48 tall**. The label is the target, it is what a tap hits, and it is above both the 24 × 24 minimum (WCAG 2.5.8)
and the 44 × 44 enhanced size. Counted by their labels, no control on any of the eight pages is under 24 × 24.

The "under 44" counts are the view's own small buttons (Reset, Front, Side, Top, turn, tilt, zoom — 36 to 56 pixels
tall) and D1's probe marker, which are the site's existing controls from 3A and 3B, unchanged here. They meet the
24 × 24 minimum and not the enhanced size.

## 7.8 What has not been checked

- **A screen reader.** Nothing here was heard. The twelve-step checklist in `09-screen-reader-checklist.md` is for
  a person with NVDA, JAWS or VoiceOver, and about twenty minutes.
- **A physical device.** Touch sizes and reflow were emulated, not tapped.
- **Colour vision.** The surfaces' colouring uses the site's sequential ramp with red for negative contributions.
  That pairing was chosen so the two cases differ in lightness as well as hue, but it has not been tested with
  anyone who has a colour vision deficiency, and the readouts carry the same information in words.
- **Cognitive load and reading level.** Not assessed.
