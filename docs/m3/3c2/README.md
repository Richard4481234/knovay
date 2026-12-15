# 3C.2: fixes from the first physical-device test

**Status: on branch `knovay-3/3c2-device-fixes`, not merged.** The live site is still `main` as released in 3C.1
(`e9c3b00`, plus a documentation commit). Merging publishes this branch's changes and waits for your approval.

## The device run (15 December 2026)

One run of the 3C.1 device check (the private claude.ai copy) on a Windows laptop: Chrome 156, integrated Intel
graphics (WebGL in hardware), 14 processor threads. Only the automatic checks were run; the by-hand checks were not
answered. The raw summary is not in this public repository.

| | Result |
|---|---|
| First picture | 0.39–0.78 s on C2–C6. C1 took 2.9 s, as the first page, while the browser fetched the shared files; on a second visit it took 0.38 s |
| Long tasks at load | four on C1 (longest 113 ms), at most one on the others (53–140 ms); none while turning the view, and one of 59 ms during an example (C7) |
| Turning and zooming (WebGL) | 60 frames per second on C1–C5, with 0.4–0.6 ms of JavaScript per frame |
| Picture after a tap on an example | under 16 to 34 ms |
| Slowest calculation | 1.8 s (C4, the exponential over the tetrahedron); the page responded meanwhile |
| Cancel (C1) | stopped at once |
| Fits the window (835 px wide) | yes, every page |
| Graphics reset | back within 42–126 ms |
| Canvas fallback (C1) | 60 frames per second |
| Errors | none |

Three results looked wrong:

1. **C7: no first picture within 30 s, 2.1 frames per second while turning.** JavaScript took only 1.1 ms per frame,
   and the same graphics drew C1–C5 at 60 frames per second. C7's second visit drew in 0.66 s, and C1 drawn with Canvas
   afterwards ran at 60 frames per second. On this evidence the browser stopped drawing the page for a while: the tab
   was hidden or covered. Browsers do this, and also slow timers to about once a second.
2. **C6: rapid taps took 9 s to settle**, against about 0.5 s here. Seven taps 40 ms apart become about seven seconds
   when timers run once a second, so this matches the same period: the end of C6 and the start of C7.
3. **C7: "does not end showing the last example".** Partly the same cause, but it also exposed a real flaw (below).

## What was fixed

- **"Not busy" before the results were shown (C2, C7).** These two pages finish their results after an await: exact
  sums over pieces, and the centres of mass as exact ratios. The job helper cleared the page's busy mark before that,
  so for a moment the page reported that it was idle while its results were still empty. The device check read that
  moment. At 4× CPU slowdown here, this happened every time (56 of 56 example pairs on C7). The mark now stays until the
  results are shown (`intkit.integrals`).
- **An older completion could have written over newer inputs (C2, C7; also C4's table of orders and C3's exact check).**
  If an example was chosen while the previous one's exact sums were being made, nothing stopped the older one from
  finishing afterwards. It never happened in 56 pairs here, but now each page builds those results into new objects and
  stops if newer inputs arrived meanwhile.
- **The device check** now records when its tab is hidden, or the browser holds back its timers, and marks every page
  checked during such a time as not valid, naming the pages to repeat (`#only-c6-c7` at the end of the address). It also asks the tester to keep
  the tab in front.

## Checks on this branch

- `npm test`: 308 of 308.
- `npm run verify:calc3c`: 0 failures; 59 of 59 planted errors caught.
- Browser tests: 630 passed, 0 failed. They include two new ones, which tap the examples as fast as possible at 4× and
  record every idle moment; both fail on the released code and pass here.
- CI: run 49672695305, success.

The private claude.ai copy of the device check was updated to this branch, so a repeat of C6 and C7 tests the fix.
