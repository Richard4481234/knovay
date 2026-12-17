# 8. Accessibility report

**Automated:** axe-core (WCAG 2.0, 2.1 and 2.2, levels A and AA, every impact level) on the six reference pages and
the reference lab's hub: 0 violations in the light and dark themes on desktop, and in the light theme at phone size
(`tests/e2e/calc3d.spec.mjs`). The keyboard, touch, context-loss and fallback behaviours below are tested in the same
file.

**By people:** none yet. Screen-reader sessions (VoiceOver, TalkBack, NVDA) and touch on real devices are part of the
pending device round (report 11).

## 8.1 What the 3D view provides

| Need | How | Tested |
|---|---|---|
| Keyboard control of the view | The view is one focusable element (`role="application"`, described as a "3D view"). Arrows turn it 5° per press, + and − zoom, 0 or Home resets. Buttons do the same for Reset, Front, Side, Top, turning, tilting and zooming | yes: camera changes and announcements |
| Keyboard control of points | Each draggable point is a real `button` ("draggable point", named with its position). Arrows move it in x and y, and Shift with up or down in z. Focus stays on it while it moves | yes, including a regression found and fixed in 3A.0: focus was lost after each move |
| Screen readers | The view's name and a description written from the mathematics (not from pixels), updated with it. Every value in the picture is also text beside it. Moves and camera changes are announced through a polite live region | description and announcements automated; reading on devices pending |
| Touch | One finger turns, two pinch to zoom. The buttons and points are at least 32 px (points) and 36 × 40 px (buttons) | yes: synthetic two-pointer pinch, target sizes |
| Pointer without precision | Clicking the surface puts the probe there (picking), so a point does not have to be grabbed exactly | yes |
| Colour | Height is shown by shading and contour lines as well as colour. Arrows' scale is stated in words. Equal-length arrows say that colour shows size | by inspection |
| Motion | Nothing moves by itself. Camera presets jump rather than animate. Reduced-motion settings have nothing to stop | by design |
| Visible focus | The site's gold ring on the view, its buttons and its points | axe, by inspection |
| WebGL missing or lost | Drawn with Canvas 2D, with a note. The description and every number are unaffected | yes |
| Dark theme | The page follows the site's theme. The drawing area stays white, like a printed figure, so its colours keep their contrast | axe in both themes |

## 8.2 Findings fixed during 3A.0

- **A draggable point lost keyboard focus** whenever the page redrew it, so a second arrow press went nowhere. Points
  now keep their element and their focus.
- **The Calculo-coloured badge failed contrast in the dark theme** (light tint behind light ink). A dark tint was added
  (contrast 9 : 1).

## 8.3 Gaps for Milestone 3A

- **Data tables of sampled values** (the proposal's requirement) are not in the reference pages. Each explorer in 3A
  needs one, for example the surface's values on a coarse grid and the curve's points.
- **Descriptions are short.** For the explorers they should say what the surface does (where it rises, where it has a
  saddle), not only what is drawn. That is explorer content, written per explorer.
- **The contour map is a static picture** (`role="img"` with a description). Its probe is set from the 3D view and
  from text. A keyboard-operable map is a 3A question.
- **Spoken mathematics** exists (`sym.spoken`) and is used in the derivatives table. The other readouts give the
  printed form only.
