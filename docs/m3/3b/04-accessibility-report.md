# 4. Accessibility report

**Automated and keyboard checks only.** No screen-reader user, switch user or other person has tested these pages,
and no assistive technology was run. Those tests remain to be done (report 6 lists them for the device round).

## 4.1 Automated scans (axe-core 4.x)

Every Calculo 3D page was scanned with the WCAG 2.0, 2.1 and 2.2 A and AA rules plus axe's best-practice rules, at
every impact level:
- the hub, the 15 explorers and the 5 activities, so 21 pages;
- at desktop (1440 × 900) and phone (390 × 844) sizes;
- in the light and dark themes;
- with reduced motion on.

| Pages | Scans | Violations |
|---|---|---|
| hub, A1–A8, B1–B7, five activities | 84 | **0, of any impact** |

The browser suite runs the same scan (serious and critical impacts) on every build and every project, and checks
that no page is wider than a phone's screen. Both pass.

**Found and fixed.** Calculo's pathway step numbers were white on #0E8A67, a contrast of 4.3:1, below the 4.5:1 that
text of that size needs. axe had passed the one-digit numbers 1–9, but flagged 10–15 once the pathway grew. The
circles are now #0A6E52 (6.3:1) in both themes. Linearia's step numbers were not affected.

## 4.2 Keyboard

The browser tests check a keyboard route on every new explorer and activity:

| Page | Keyboard route tested |
|---|---|
| B1 | the step h by the arrow keys on its slider |
| B2 | the zoom slider |
| B3 | the direction (radio buttons, typed angle and vector) |
| B4 | the tabs (Enter on a focused tab) |
| B5 | the k slider, eight steps from k = 1 to k = 3 |
| B6 | typed functions and regions |
| B7 | the point moving along the constraint |
| Activities | their number inputs, sliders and choices (3A's runtime) |

Every 3D view keeps 3A's keyboard controls: the arrows turn it, + and − zoom, 0 resets, and draggable points move by
Tab and the arrows. Investigations, links and examples are ordinary buttons and links.

## 4.3 Text alternatives and announcements

- **Descriptions of the 3D view.** Each 3D view has a text description, updated with the state. It says what is
  drawn and the key values: for example, the surface, the trace and the tangent line in B1, and which points are
  Lagrange solutions in B7.
- **Maps and plots.** Each SVG map and plot has a title and a description.
- **Announcements.** Results that change on their own (verdicts, the existence of derivatives, search results) are in
  live regions or tied to the control that changed them.
- **No answers in hidden text.** An activity does not reveal an answer in hidden text. *The best box on a budget*
  hides the best volume and λ while its task asks for them, both in the readouts and, after a fix found by the
  screenshots, in the 3D view's description, which had said "the best possible is 4". A browser test checks both.

## 4.4 Motion and layout

- **Motion.** Nothing moves on its own. Animations of the view follow `prefers-reduced-motion`, and a browser test
  draws three of the new explorers with reduced motion.
- **Layout shift.** The 3D view's place is kept before it is built. Layout shift is at most 0.024 (it was 0.16–0.19),
  so content does not jump while a page loads (report 5).
- **Canvas fallback.** In the Canvas 2D fallback, curves are drawn as thick lines with a white halo, so they stay
  visible against the surface, as in 3A.

## 4.5 Not tested

- **Screen readers:** VoiceOver on iOS and macOS, TalkBack on Android, NVDA or JAWS on Windows.
- **Other input and display settings:** switch access, voice control, 200% and 400% zoom on a real device, and
  forced-colours (high-contrast) mode.
- **People.** No student or teacher with a disability has used these pages.
