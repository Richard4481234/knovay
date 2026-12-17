# 8. Physical-device testing: the kit and instructions (Milestone 3D)

**No physical device has been tested for 3D, and this package contains no device results.** Every figure in
`06-performance-report.md` comes from headless Chrome on Linux with software WebGL.

The 3C checklist is still outstanding too: its seventeen by-hand items have never been answered, and no phone run
has been made. Those are tracked separately and are not replaced by this.

## 8.1 Two ways to open the check

| Way | What it is | Use it for |
|---|---|---|
| **The local package** | The whole site as it would be after release, with `README-LOCAL.txt` (see `10-preview.md`) | The truest preview: the real pages, served from your computer to the computer itself and to phones on the same Wi-Fi |
| **The repository** | `dev/device-test/3d/` on the branch | The same check, for a developer serving the checkout |

Neither is the production site; nothing is deployed. `dev/` is excluded from GitHub Pages by `_config.yml`. The 3B.1
and 3C kits and their artifacts are unchanged.

## 8.2 What the check does by itself

For each of D1–D8 and the three activities in turn, in a frame that stays in view (the 3C.3 fix: a browser stops
drawing a frame that has been scrolled out of sight, which is what made C7 look slow):

| Measured | Target on a phone |
|---|---|
| First picture, and again on a second visit from the browser's cache | within 3 s |
| Long tasks while loading: count, longest, total blocking. Chrome, Edge and Samsung Internet report these; Safari and Firefox do not, and the check says so | reported |
| Turning (120 steps) and zooming (40 steps) the 3D view: frames per second, and the rate at the median gap | 30 frames/s or more |
| Every example: the time from the tap to the next picture, and to the end of its calculation; the slowest named | tap within 0.2 s |
| All examples tapped in quick succession: the page must end showing the last one | must hold |
| Whether anything is wider than the screen | must fit |
| The 3D view after a simulated graphics reset | back within 1.5 s |
| Errors the page reported while it was checked | none |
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

## 8.4 Two things worth measuring deliberately

1. **D1 on a phone.** This workspace shows a 0.8 s block at 4× when an example changes, caused by rebuilding 729
   arrows (`06-performance-report.md` §6.5). A real phone with a GPU may do better or worse, and the number from the
   check settles it.
2. **D6 and D8 with the worker.** Their integrals run off the page here. The check reports whether the browser used
   a worker at all; if a browser falls back to running on the page, these are the two pages where that will show.

## 8.5 What a run gives back

One JSON result to paste back, as in 3C: the device, the measurements, the by-hand answers, and anything the page
reported as an error. Nothing is sent anywhere; the check runs entirely in the browser and shows you the text to
copy.
