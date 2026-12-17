# 3. Accessibility report (Milestone 3A)

**Not a claim of full accessibility.** Everything below was checked by automated tools and scripted browser tests in
this workspace. No screen-reader user, keyboard-only user, switch user or person with low vision has used these pages,
and no assistive technology was run. Those are listed as untested in 3.5, and they matter most for a 3D tool.

## 3.1 Automated audit (axe-core)

- **What:** the eight explorers, the hub and both activities (11 pages), light and dark themes, at desktop width
  (1440 px) and phone width (390 px), with reduced motion: 44 scans, rule sets WCAG 2.0, 2.1 and 2.2 A and AA plus
  axe's best practices.
- **Result: no violations of any impact** (critical, serious, moderate or minor) in any of the 44 scans.
- The browser test suite repeats the WCAG scans (serious and critical) on every run, on desktop and mobile, in both
  themes (`tests/e2e/calc3d-explorers.spec.mjs`).
- axe cannot judge whether a description is accurate or useful, whether focus order makes sense, or whether a 3D
  scene is understandable without sight. Passing it is a floor, not evidence of accessibility.

## 3.2 What each page provides

**On every explorer** (shared through `explorer.js` and the 3D view):
- **Keyboard camera:** with the view focused, arrows turn it, + and − zoom, 0 resets; buttons do the same for pointer
  and touch users. The keys are written under the view.
- **Text alternative for the drawing:** a description under the view that is rebuilt whenever the drawing changes
  (what is drawn, the window, the colours' meaning, what is left out and why), and readouts with the numbers the
  drawing shows. The view itself is a focusable, labelled region pointing to that description and to the keys; the
  canvas and its SVG labels are hidden from assistive technology in favour of them. Drag handles are buttons whose
  names include the point's current coordinates.
- **Tables of values** where the drawing shows values (A2 and A4: f at whole-number points; A5–A7: r(t) and the
  quantities at nine values of t), in a closed `<details>` with a caption and row and column headers.
- **Announcements:** results of a learner's action (a new example, a completed investigation, a point moved by
  keyboard) are announced in a polite live region; routine redraws are not.
- **Themes:** light and dark for the page; maps and insets have dark colours. The 3D view's own background stays white
  in both themes (as in 3A.0), with its lines and surfaces drawn for that background.
- **Reduced motion:** nothing moves by itself. A7's Play becomes a Step button; the camera does not animate.
- **Focus:** visible focus rings on every control, including the view and the drag handles.
- **Layout:** one column on phones; no page scrolls sideways at 320 or 390 px (checked by a script on all 11 pages,
  and by a browser test at the mobile project's width since the fix in 3.4).

**Per explorer, the keyboard route through the main task** (each is exercised by a browser test):

| Explorer | Keyboard route |
|---|---|
| A1 | type P and Q, or Tab to a point's handle and move it with the arrows (Shift with up and down moves it in z); the box, the distance and the investigations update |
| A2 | type f or choose an example; the domain is written as conditions and in words, not only shaded |
| A3 | the sign buttons and the plane controls; the trace's equation and type are text |
| A4 | focus the map and move the probe with the arrows; Enter sets the level to f at the probe; the critical points and the saddle's level are text; the level-surface tab's grid, level, progress and Cancel are ordinary controls |
| A5–A7 | the t slider and number box; reparametrization buttons; Play or Step; T, N, B, κ, τ are text, with "not defined" where they are |
| A8 | three tabs (arrow keys between them, as tabs should); every conversion in a table; "undefined" spelled out on the z-axis and at the origin; the region's bounds are number boxes |
| Activities | every task is done with sliders, buttons and choices; the stage list is navigable; feedback is text |

## 3.3 Touch

Drag handles are 32 × 32 px; the view's buttons are at least 40 × 36 px. One-pointer turning and two-pointer pinch
zoom are tested on the 3A.0 reference pages, which use the same view (emulated touch, not a real device).

## 3.4 Issues found and fixed in this review

- **Pages wider than a phone.** A1, A6 and A7 scrolled sideways at 390 px (A1 only at 320 px): display formulas used
  Knovay's inline-mathematics style, which never breaks a line. Display formulas on Calculo 3D pages may now break at
  their spaces (`calc3d.css`; Knovay's shared style is unchanged). A browser test now checks all 11 pages at phone
  width; it fails without the fix.
- **Numbers only at one point.** A2 and A4–A7 showed values only at the probe point or the current t. Each now has a
  table of values (whole-number points, or nine values of t) with a caption and row and column headers.

## 3.5 Untested (needs people and devices)

- Screen readers: NVDA, JAWS, VoiceOver on macOS and iOS, TalkBack. Whether the descriptions and readouts are enough
  to follow a 3D explorer without sight is the main open question.
- Keyboard-only use of a whole investigation by someone who works that way, and switch access.
- Real touch devices (iPhone Safari above all), large text settings, and browser zoom to 200 % and 400 %.
- Windows High Contrast / forced-colors mode (not checked; the 3D view would keep its own colours).
- Colour-vision deficiencies: not tested, with simulations or with people. Colour is never the only carrier of a
  value (every coloured quantity has a readout), but whether the drawings stay readable is unknown.
- Cognitive load and reading level of the explanations.
