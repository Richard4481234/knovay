# 3C.3: why C7 measured 19.7 frames per second, and the device check's fix

**Status: merged.** Approved by you on 15 December 2026 ("yes, go ahead and merge"). Merged into `main` as `9d4dcac`
(parents `660d093` and the branch head `2830b60`, CI run 49702294173 success); GitHub Pages run 49704498022 success.
It changes only the device check (`dev/device-test/3c/`) and this note, both of which `_config.yml` keeps out of the
published site, so no file served from knovay.com differs. To undo: `git revert -m 1 9d4dcac`, then push `main`.

## The finding

In the second device run (see `../3c2/README.md`), C7 turned at 19.7 frames per second without being marked, while a C7
frame costs about 1 ms on the same laptop. The cause is in the check, not in C7:

- The claude.ai copy of the check runs inside a frame from another site, and it opens each page in a frame of its own.
- A browser stops drawing a frame that is scrolled out of view when the page around it comes from another site. The
  page's timers keep running, so the hidden-tab test added in 3C.2 does not see it.
- The results table is below that frame. Scrolling down to read it while the last 3D page (C7) is being checked stops
  C7's frames until the frame is back in view.

Reproduced here in headless Chromium, with the check inside a frame from another origin:

| | Turning C7 |
|---|---|
| Frame in view throughout | 60.2 frames/s |
| Frame scrolled out of view (old check) | frames stop completely (the view's frame count stays fixed for 30 s) |
| Scrolled away for 2 s during the turn, detection only | 34.6 frames/s overall, 59.9 otherwise; marked "not valid" |
| Same scrolling with the fix | 60.4 frames/s, not marked |

19.7 frames/s over 160 frames is 8.1 s against the usual 2.7 s: a stop of about 5.4 s. The first run's "no first
picture in 30 s, 2.1 frames/s" on C7 fits the same cause. This is inferred from the reproduction, not observed on the
laptop: a repeat of C7 there (`#only-c7`) is the confirmation.

## What changed in the check

- **The page being checked stays in view.** During the automatic checks its frame is fixed to the bottom of the
  window, so the rest of the check can be scrolled freely.
- **Out-of-view time is recorded** (IntersectionObserver) and marks the page "not valid", like a hidden tab.
- **Turning reports stops.** It records the time between frames: the overall rate as before, the rate at the median
  frame time, and any stop of 0.25 s or more. A stop of 0.4 s or more with no long task in it marks the page.
- The summary's version is now 3C.3.

## Third run, with the fixed check (15 December 2026, same laptop, all pages)

- **C7: 60.7 frames/s, not marked.** First picture 0.30 s, examples answered in 17 ms, rapid taps ended on the last
  example in 0.47 s, no long tasks. With the frame kept in view, the 19.7 frames/s did not recur.
- **C2, C4, C5, C6: clean**, 60.4–60.6 frames/s on the 3D pages. C4's slowest calculation took 0.58 s.
- **The new stop report worked on C3:** marked for 3.0 s, "frames stopped 1 time (2.0 s in all), 60.2 frames/s
  otherwise" (34.4 overall). The frame was in view, so the tab or window was hidden or covered for that moment.
- **C1 marked for 45.5 s:** its 7 s calculation and 9 s rapid taps fall in that time and are not valid.
- **Canvas fallback:** 60 frames/s except C5 at 30.3 (7.9 ms of JavaScript per frame; the rest is the browser painting
  the semi-transparent solid). Usable, not smooth; WebGL is what this laptop uses.

The by-hand checks were not answered in this run.
