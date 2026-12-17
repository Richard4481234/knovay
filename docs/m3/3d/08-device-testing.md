# 8. Physical-device testing: the kit and instructions (Milestone 3D)

**A Windows laptop has now been measured** (§8.5 and `06-performance-report.md` §6.7). **No phone or tablet has**,
and the twenty by-hand questions have not been answered. Everything else in `06-performance-report.md` comes from
headless Chrome on Linux with software WebGL.

The 3C checklist is still outstanding too: its seventeen by-hand items have never been answered, and no phone run
has been made. Those are tracked separately and are not replaced by this.

## 8.1 Three ways to open the check

| Way | What it is | Use it for |
|---|---|---|
| **The private claude.ai copy** | "Calculo 3D device test: vector calculus (3D)", private to you: <https://claude.ai/artifact/SZoB7xnhZGzJoLmmp44bZi>. It holds the check and a copy of the eleven pages as they are at commit `3317ebe` | **A phone or tablet with nothing to set up.** It runs inside claude.ai, so times can differ a little from the real site, and the site's own fonts and feedback button are left out of the copy |
| **The local package** | The whole site as it would be after release, with `README-LOCAL.txt` (see `10-preview.md`) | The truest preview: the real pages, served from your computer to the computer itself and to phones on the same Wi-Fi |
| **The repository** | `dev/device-test/3d/` on the branch | The same check, for a developer serving the checkout |

The claude.ai copy is 82 files and about 1.5 MB. I have run it end to end in a browser, locally and in the real
viewer: it opens, the eleven pages load inside it, and the twenty checks finish with no errors.

Neither is the production site; nothing is deployed. `dev/` is excluded from GitHub Pages by `_config.yml`. The 3B.1
and 3C kits and their artifacts are unchanged.

## 8.2 What the check does by itself

For each of D1–D8 and the three activities in turn, in a frame that stays in view (the 3C.3 fix: a browser stops
drawing a frame that has been scrolled out of sight, which is what made C7 look slow):

| Measured | Target on a phone |
|---|---|
| First picture — a frame for a 3D view, a filled readout or a drawn map for a flat page, the simulation itself for an activity — and again on a second visit from the browser's cache | within 3 s |
| Long tasks while loading: count, longest, total blocking. Chrome, Edge and Samsung Internet report these; Safari and Firefox do not, and the check says so | reported |
| Turning (120 steps) and zooming (40 steps) the 3D view: frames per second, and the rate at the median gap | 30 frames/s or more |
| Every example: the time from the tap to the next picture, and to the end of its calculation; the slowest named | tap within 0.2 s |
| All examples tapped in quick succession: the page must end showing the last one | must hold |
| Whether anything is wider than the screen | must fit |
| The 3D view after a simulated graphics reset | back within 1.5 s |
| Errors the page reported while it was checked | none |
| For each guided activity: whether its simulation is there, how many controls and readouts it has, and how fast one step of a control is answered | within 0.2 s |
| The device: browser, system, screen, touch, whether 3D graphics are in hardware, processor threads, memory where reported | reported |

## 8.3 What the tester does by hand

Two things on each of the eleven pages, listed under that page in the check itself, then **Works / Problem / Not
tried** with a note. The ones that matter most:

- **D1** Tap "Singular vortex" and read what the page says about its curl and where it is defined.
- **D3** Tap "The vortex": the two paths give different answers and the red dot marks what is missing.
- **D4** Move the work slider to its lowest setting: an answer should become an estimate or be reported as
  unresolved, never silently wrong.
- **D5** Set the point to u = 0 on the sphere: the page should say the parameterization is singular there and the
  surface is not.
- **D6** Tick "Turn the surface the other way out": the flux changes sign and the scalar integral does not.
- **D7** Choose each of the first four surfaces in turn: the flux of the curl should not move.
- **D8** Choose the cylinder and read which pieces had to be turned over to face out.
- **A3** Move the bulge k and watch the flux of the curl stay where it is.

And ten common checks on every page: pinch and turn with one finger, rotate the device, text at 200%, dark mode,
the link button, the browser's back button, no sideways scrolling, the page after the screen locks and wakes, a
second visit, and anything that felt slow.

## 8.4 The kit has been run end to end — on this machine, not on a device

Before handing it over I ran the whole thing headlessly against the release candidate: 20 checks (the eleven pages,
then nine of them again with the simpler Canvas drawing), about nine minutes, **no errors and nothing missing**.
That is a check of the *instrument*, not a device result: the figures below are this cloud machine's.

It found three defects in the check itself, all now fixed, and all of which would have wasted a phone run:

1. **The three activities were being opened at the wrong address.** The route carried them as `/calculo-3d/<slug>/`
   where they live at `/learn/<slug>/`, so the check was measuring the site's 404 page for three of the eleven
   pages — and reporting that it loaded quickly and fitted the screen. The 3C route had no activities in it, which
   is why this had never shown. Each page's address now follows what kind of page it is.
2. **A flat page's calculations were reported as taking seconds.** The check noticed a tap by watching a readout
   change, and waited up to five seconds for that before timing the calculation — so two examples that left the
   same text in the readout it watched produced "slowest calculation 5069 ms" where the page had taken 53 ms. The
   two measurements now run together, and the readouts it watches are the ones these pages actually use.
3. **Activities measured nothing at all.** They have no examples and no 3D view, so every column came back blank.
   The check now opens a lesson at the stage that holds its simulation, says whether the simulation is there and
   how many controls and readouts it has, and steps one control to see how fast it answers.

What the dry run reported, for the record (this machine, software WebGL, two cores):

| | first picture | second visit | slowest example | longest task during one | frames/s |
|---|---|---|---|---|---|
| D1 | 230 ms | 109 ms | 166 ms | 0 ms | 60.5 |
| D2 | 126 ms | 92 ms | 48 ms | 0 ms | 60.4 |
| D3 | 120 ms | 46 ms | 53 ms | 0 ms | flat |
| D4 | 81 ms | 57 ms | — | — | flat |
| A1–A3 | 77–145 ms | — | one control step answered in under 16 ms on each | | |

All eleven fit the screen; the graphics reset passed on every 3D page; no page reported an error.

## 8.5 The runs on real hardware, 16 December

A Windows laptop through the claude.ai copy: Chrome 156, Intel integrated graphics, 14 threads, 16 GB, window
835 × 682. Two runs.

**The first run is not usable.** The window was in the background for much of it, and the check said so for nine of
the twenty pages — 62 minutes of it on D5 alone. A page that is hidden or scrolled out of view is not drawn, and its
timers are slowed to about one tick a second, which is where "settled in 93998 ms" and "slowest calculation
1003 ms" came from. It did one useful thing: its Canvas figures were unaffected, and they found the defect below.

**The second run, with the window in front, carries no such warning on any page, and everything passes.** The
figures are in `06-performance-report.md` §6.7. In short: every page drew inside 1.4 s, turned at 60 frames a
second, fitted the screen, came back from a simulated graphics reset inside 31 ms, and reported no errors; D6's
Cancel stopped a calculation in under 16 ms; all three activities' simulations answered a control in under 16 ms.

### One defect in the pages, found by the first run and confirmed fixed by the second

Without WebGL, D5 turned at **23 frames a second** with 13.4 ms of JavaScript a frame. All four new pages were
asking the drawing profile for a key that does not exist, so they drew six times the triangles they should have.
Fixed; the second run gives D5 **60.6 frames a second at 1.1 ms a frame**, and every page is now at 60 without
WebGL.

### Three defects in the check itself, all fixed between the runs

1. **Two of the twenty by-hand questions still named 3C's pages** ("On C4, C5 and C6…", "On C1, Cancel…"), which
   are not in this route. They now name D6, D7 and D8, and the Cancel question is phrased so that "it was always
   too quick for the button to appear" is a valid answer.
2. **The Cancel check never ran.** It was written for C1's input and no page in the 3D route asked for it. It now
   runs on D6, typing a surface hard enough to take a moment and pressing Cancel. It passes on both machines.
3. **"graphics reset: fail" was reported for pages that were hidden.** Coming back from a reset needs a frame, and a
   page that is not being drawn cannot produce one, so the verdict said nothing about the page. It now reports
   "not valid" with the time the page was held back. In the second run every reset passes.

### Still outstanding

The twenty by-hand questions have not been answered in either run, and **no phone or tablet has been tried**. Those
are the two things the check exists for that no automatic measurement can replace.

## 8.6 Two things worth measuring deliberately

1. **D1 on a phone.** This workspace shows a 0.8 s block at 4× when an example changes, caused by rebuilding 729
   arrows (`06-performance-report.md` §6.5). A real phone with a GPU may do better or worse, and the number from the
   check settles it.
2. **D6 and D8 with the worker.** Their integrals run off the page here. The check reports whether the browser used
   a worker at all; if a browser falls back to running on the page, these are the two pages where that will show.

## 8.7 What a run gives back

One JSON result to paste back, as in 3C: the device, the measurements, the by-hand answers, and anything the page
reported as an error. Nothing is sent anywhere; the check runs entirely in the browser and shows you the text to
copy.
