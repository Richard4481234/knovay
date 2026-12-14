# 11. Physical-device testing worksheet

**Status: pending. No physical device has been tested.** Every measurement in the other reports comes from this cloud
workspace, which has no graphics card: WebGL there is software-rendered (Mesa llvmpipe), and "4× CPU" is Chrome's
throttling of a server processor. Neither is a phone, a Chromebook or a laptop's integrated graphics. Physical-device
validation remains a release gate for Milestone 3A (your brief, Part 4).

## 11.1 The test page

`dev/device-test/` (also built as one self-contained file, `device-test.html`, in the review package) runs on the
device itself:

1. **This device:** the browser, screen, pixel ratio, processor threads, memory if reported, pointer type, and
   whether WebGL 1 and 2 are available, with the graphics renderer's name.
2. **Automatic tests** (one to two minutes): each of three scenes is drawn with OGL, three.js and the Canvas 2D
   fallback. The scenes are the saddle with its tangent plane, a dense arrow field, and the trefoil tube. Each turns
   once round in 90 frames. The page measures frames per second, the 95th-percentile frame time, JavaScript time per
   frame, picking time and recovery from a simulated graphics reset, and gives a verdict against the targets.
3. **Try it by hand:** the saddle and its tangent plane, with a draggable point.
4. **Checks:** eleven questions, each Works, Problem or Not tried, with notes.
5. **Results to send:** a text summary with a Copy button. Nothing is sent anywhere by the page.

Since report 14, the page also:
- **classifies the graphics:** hardware acceleration, likely hardware (renderer name hidden), software rendering, WebGL
  failed to start (with the browser's message), or unavailable (the browser, the device or the host);
- **measures dragging:** a drag step (moving a point and drawing to the next frame);
- **measures cleanup:** five create-draw-destroy cycles, with JS heap growth where the browser reports it.

Its Canvas rows now draw as the pages draw without WebGL; its WebGL rows stay full-detail stress tests.

Targets used on the page:
- at least 30 frames per second;
- at most 8 ms of JavaScript per frame (median);
- picking, and each drag step, within 100 ms;
- recovery from a graphics reset within 1.5 s.

These come from the proposal's performance requirements (`../11-performance-accessibility.md`).

## 11.2 How to open it on a device

- **Easiest:** the private claude.ai page made from `device-test.html` (link in the final report). Open it on each
  device while signed in to claude.ai; only you can see it. It runs inside claude.ai's sandboxed viewer, which can
  make timings slightly worse than on a normal web page, never better. **Whether that viewer gives pages WebGL could
  not be confirmed from here.** If the page shows a yellow "No WebGL here" note on a device that normally shows 3D web
  pages, the host is the cause, not the device: use one of the two ways below on that device, and note which one.
  The summary records where the page was opened ("openedFrom").
- **Without claude.ai:** copy `device-test.html` to the device and open it in the browser. This works on laptops and
  Chromebooks. Phones may not run local files with scripts.
- **From your computer:** run `python3 -m http.server 8000` in the review package's `preview/` folder (or a copy of the
  repository on this branch), then open `http://<your computer's address>:8000/dev/device-test/` from a device on the
  same Wi-Fi. This is the closest to how the real site will load, and works on phones and iPads.

## 11.3 Devices (your decision 6)

| Device | Browser | Done | Result |
|---|---|---|---|
| Windows laptop with integrated graphics | Edge and Chrome | pending | |
| School Chromebook (a managed one if possible) | Chrome | pending | |
| Older Android phone (about four years old) | Chrome | pending | |
| Recent iPhone | Safari | pending | |
| iPad, if available | Safari | pending | |

For each device, record:
- the Results text;
- anything the Verdict column marks "over budget" or "WebGL unavailable";
- each check answered "Problem", with its notes.

## 11.4 The checks by hand

1. The surface, the translucent plane and the axes appear. The plane crosses the surface along two straight lines
   through P.
2. Dragging turns the view smoothly.
3. Pinching, or the + and − buttons, zooms.
4. Reset, Front, Side and Top work and are easy to tap.
5. The orange point can be dragged and stays on the surface.
6. With a keyboard, Tab reaches the view and the point. Arrows turn the view and move the point. 0 resets.
7. With a screen reader (VoiceOver, TalkBack or NVDA), the view's name and description are read, and the point's
   position is announced as it moves.
8. Portrait and landscape both work.
9. 200% zoom or the largest text size cuts nothing off.
10. Switching away and back leaves the view drawn.
11. After the automatic tests, the device is not uncomfortably hot and the page responds.

## 11.5 What the results decide

The rendering choice is provisional until these results are in. Report 4 says what would change it.
