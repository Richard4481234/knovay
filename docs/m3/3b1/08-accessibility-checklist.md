# 8. Manual accessibility checklist (Calculo 3D public beta)

**Not an accessibility certification.** The automated scans (axe, 21 pages in four configurations) find no violations
(report 3), but they cannot judge what a person using a keyboard or a screen reader experiences. This checklist is for
a person to work through. Nothing in this milestone claims that it has been done.

**Pages:** the eight pages of the testing route (report 6, §6.3) and the Calculo 3D hub. **Record** Pass / Fail /
Not tested for each item, with the browser, the assistive technology and a note.

## 8.1 Keyboard only (no mouse, no touch)

1. Tab from the top of an explorer: the order follows the page (examples, inputs, the 3D view, its buttons, the map,
   the readouts), with nothing skipped or trapped.
2. Every control works from the keyboard:
   - example chips (Enter, Space);
   - inputs (typing, then Enter or leaving the field);
   - sliders (arrows, Page Up and Down, Home, End);
   - the region type and the "open region" checkbox (B6).
3. The 3D view: with focus on it, the arrow keys turn it, + and − zoom, 0 resets, and the keys are listed under the
   view.
4. Draggable points (B3's point on the map, the views' handles): Tab reaches each, and the arrow keys move it by a
   stated step.
5. The focus indicator is visible everywhere, in light and dark themes, including on the coloured example chips and on
   the home page's Calculo 3D card.
6. Activities: each step can be completed from the keyboard, the "Bring the simulation back here" buttons work, and
   focus does not jump unexpectedly when a step changes.

## 8.2 Screen readers (VoiceOver on iOS or macOS, TalkBack on Android, NVDA on Windows)

7. Each page has one h1, and the headings and landmarks describe its structure.
8. The 3D view is announced with its name ("3D view") and a description in words of what it shows. The description
   changes when the example changes.
9. The contour map has a title, and the text beside it gives its window and what its colours mean.
10. Tables (candidates in B6, solutions in B7, critical points in B5) are read with their captions and column headers.
    Unconfirmed rows say "(unconfirmed)" in words, not only in italics.
11. Exact values are read sensibly ("square root of 2 over 2", fractions, ≈ for approximations). Note any symbol read
    as a meaningless character.

## 8.3 Focus management and dynamic announcements

12. Choosing an example announces its name once, through the page's polite live region, without moving the focus.
13. B6 and B7: while a calculation runs, the results area says "Calculating…" (and is marked busy). When the results
    arrive they replace it, and the verdict is announced once, not repeatedly.
14. Errors in typed input (an unreadable function, a number out of range) are announced and stay next to their field;
    the focus stays in the field.
15. An investigation completed is announced once.
16. Nothing announces itself repeatedly while a slider is dragged or the view turns.

## 8.4 The Canvas fallback (no WebGL)

To force it: open an explorer with `?renderer=canvas` at the end of the address, or use a browser with WebGL turned
off.

17. The page says it is drawn without WebGL, and what the simpler drawing leaves out (for example, curves over the
    surface drawn on top of it).
18. The 3D view's description in words is the same as with WebGL, so nothing is lost to a screen reader.
19. The view's buttons, keyboard turning and draggable points still work.

## 8.5 Display settings

20. At 200% browser zoom (and at the largest text size on a phone), nothing overlaps or is cut off, and no page scrolls
    sideways, except tables inside their own scroll area.
21. With "reduce motion" on, nothing animates by itself.
22. In the dark theme, every text and control keeps readable contrast, the map and plot included.

## 8.6 Reporting

Send the results with the device results (report 6). A failure here is listed in the release checklist as a blocking
item until you decide otherwise.
