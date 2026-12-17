# Public beta: human usability and accessibility checklist

**Status: not done.** This is a short, prioritized list for the owner (and later, volunteers) to work through on
real devices before or soon after the public beta opens. It complements, and does not replace, the fuller protocols in
`docs/m2d/usability-testing-protocol.md` (student sessions) and `docs/m2d/accessibility.md` §5 (screen readers).
Record only what was actually observed; no results exist yet.

Priority: **1** = before publication if at all possible; **2** = in the first week; **3** = when someone is available.

| # | Pri | Check | How | Pass when |
|---|---|---|---|---|
| 1 | 1 | **Physical phone**, iPhone (Safari) and Android (Chrome) | open the hub, one flagship, one activity; turn the phone sideways and back | nothing overflows sideways; text readable without zoom; controls reachable with a thumb |
| 2 | 1 | **Touch dragging** | drag a vector tip (projections), a data point (least squares), the 3D view (determinants) | the drawing moves, the page does not scroll by accident, the numbers follow |
| 3 | 1 | **Matrix entry on a phone keyboard** | type `-3/4`, `0.25`, `2` and `sqrt(2)` into the SVD page | fractions stay exact; `sqrt(2)` is marked ≈; a typo gets a clear message |
| 4 | 1 | **Image upload and cancellation** on a phone | choose a photo from the camera roll in low-rank approximation; press Stop during the computation; choose the built-in picture again | the photo is shrunk and processed; Stop stops; nothing leaves the phone (the page says so) |
| 5 | 1 | **Desktop keyboard only** (no mouse) | Tab through the hub, Gram–Schmidt (Next step, Play), least squares (move a point with arrows, Delete), the 3D view (arrows, camera buttons) | every control reachable, focus always visible, no trap |
| 6 | 1 | **Lab strip on a phone** | open GeoProof, Physica and Calculo on a phone | the strip shows Linearia and the search icon (on 390 px or wider without swiping); the icon opens Search |
| 7 | 2 | **Screen reader** (VoiceOver on iPhone or Mac; NVDA or Narrator on Windows) | follow items 1–3 and 7 of the screen-reader checklist in `docs/m2d/accessibility.md` §5 | the main result of each page is understandable without the picture |
| 8 | 2 | **Fraction and root pronunciation** | with the screen reader, read the projection distance (7√10/10) and Q in Gram–Schmidt | heard as "7 times the square root of 10, over 10", not as symbols |
| 9 | 2 | **SVG descriptions** | with the screen reader, move to each drawing on two explorers | the description says what is drawn and changes after an edit |
| 10 | 2 | **Light and dark modes** | switch the theme (header button) and the device setting | every page readable in both; drawing panels stay light; nothing disappears |
| 11 | 2 | **Guided activity progression** | complete one activity (for example *Undo the tilt*) start to finish, including the mastery check | tasks complete only from your own actions; Next stage works; mastery gives new numbers on retry |
| 12 | 2 | **Local progress persistence** | complete a task, close the browser, reopen the activity and the hub | progress and "Continue where you left off" are there; in a private window they are not |
| 13 | 3 | **3D camera controls** | Front, Side, Top, Reset view; drag; arrow keys | the view turns predictably; labels stay readable |
| 14 | 3 | **Slow connection** | on a phone with a weak signal, open the hub and the SVD page | the page is usable in a few seconds; no layout jumps |
| 15 | 3 | **Older browser** (a phone a few years old) | open low-rank approximation | either the picture computes, or the page explains that it computed a smaller version |

## Record

| # | Device and browser | Assistive technology | Date | Result | Notes |
|---|---|---|---|---|---|
| | | | | | |

Student and teacher feedback after publication should follow `docs/m2d/usability-testing-protocol.md` (consent, no
personal data, counts not percentages). No participants, feedback or improvements exist yet, and none should be
reported until they do.
