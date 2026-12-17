# 7. Physical-device testing: the kit and instructions

**No physical device has been tested for 3C or 3C.1, and this package contains no device results.** Every figure
measured here comes from headless Chrome on Linux with software WebGL. Your acceptance of the performance exceptions
(brief §1) waits on this test.

## 7.1 Three ways to open the check

| Way | What it is | Use it for |
|---|---|---|
| **The private claude.ai copy** | Your artifact "Calculo 3D device test: multiple integrals (3C.1)", private to you: https://claude.ai/artifact/NgXGxcWkJAqf1EdaRpFGFX. It holds the device check and a copy of the seven pages as they are in the release candidate `fcce37d` | A phone or tablet without setting anything up. It runs inside claude.ai, so times can differ a little from the real site, and the site's own fonts and feedback button are left out of the copy |
| **The local package** | `knovay-3c1-rc-fcce37d-local.zip`: the whole site as it would be after release (without docs, tests and tools), with `README-LOCAL.txt` | The truest preview: the real pages, served from your computer to the computer itself and to phones on the same Wi-Fi |
| **The repository** | `dev/device-test/3c/` on the branch | The same check, for a developer serving the checkout |

None of these is the production site; nothing is deployed. `dev/` is excluded from GitHub Pages by `_config.yml`.
The 3B.1 check (`dev/device-test/`) and its artifact are unchanged.

## 7.2 What the check does

**By itself**, for each of C1–C7 in turn, in a frame on the page:

| Measured | Target on a phone |
|---|---|
| First picture (3D view, or C6's first readout), and again on a second visit (from the browser's cache) | within 3 s |
| Long tasks while loading (moments when the page cannot respond): count, longest, total blocking. Reported by Chrome, Edge and Samsung Internet; Safari and Firefox do not report them, and the check says so | — (reported) |
| Turning (120 steps) and zooming (40 steps) the 3D view: frames per second, JavaScript per frame | 30 frames/s or more |
| Every example: time from the tap to the next picture, and to the end of its calculation; the slowest one named | tap: within 0.2 s |
| All examples tapped in quick succession: the page must end showing the last one, with its own results | must hold |
| C1: a long calculation started and cancelled: it must stop, say "Cancelled", and never report a result afterwards | within 0.5 s |
| Whether anything is wider than the screen | must fit |
| The 3D view after a simulated graphics reset | back within 1.5 s |
| Errors the page reported while it was checked | none |
| Optionally (ticked by default): C1–C5 and C7 again with the simpler Canvas drawing: first picture, frames per second | as above |

It also describes the device (browser, system, screen, touch, 3D graphics in hardware or software, background
calculations, processor threads, memory where reported) and records turning the device between portrait and
landscape.

**By hand**, the tester tries one or two things on each page (listed under each page in the check), then answers Works,
Problem or Not tried, with a note, for each page and for ten common checks:

- touch turning and pinching;
- tap targets;
- readable text and results with nothing cut off;
- 200% zoom;
- portrait and landscape;
- switching apps and coming back;
- C4, C5 and C6 staying responsive while calculating;
- Cancel on C1;
- rapid example taps ending on the last one;
- the device's temperature.

**It gives back** a plain-text diagnostic summary (**Copy the results**: timings, browser, drawing mode, long tasks,
frame rate, errors, and the by-hand answers) and a JSON file (**Download the results file**). Nothing is sent anywhere.

## 7.3 Instructions for the tester

About 15 minutes per device. Please test, if you can:

1. one **iPhone or iPad** with Safari;
2. one **Android phone** with Chrome, ideally not a new one;
3. one **Chromebook or laptop**, for example a school device.

On each device:

1. Open the check: the private claude.ai link, or the local package (below).
2. Type a name for the device ("my iPhone 12").
3. Press **Start the automatic checks** and wait five to eight minutes with the screen on. Do not switch apps.
4. Open each page from step 4 of the check, try what it says, and answer.
5. Press **Copy the results** and paste the text into a message to me (or **Download the results file** and attach it).

**With the local package, on a computer:** unzip it, open a terminal in `knovay-3c1-rc/`, run
`python3 -m http.server 8000`, and open `http://localhost:8000/dev/device-test/3c/`.

**On a phone, from the computer:** run `python3 -m http.server 8000 --bind 0.0.0.0` instead. Find the computer's Wi-Fi
address (macOS: System Settings → Wi-Fi → Details; Windows: `ipconfig`, "IPv4 Address"; for example `192.168.1.23`),
and open `http://192.168.1.23:8000/dev/device-test/3c/` on the phone. Allow the firewall prompt for private networks
only, and stop the server with Ctrl+C afterwards. School and guest Wi-Fi often block this; a home network or a phone's
hotspot usually works.

Notes:

- On a plain `http://` address some browsers refuse **Copy the results**. The page then selects the text for copying by
  hand, and the download still works.
- **Please do not use the site's "Report an issue" button in the local package.** It is part of the site and would
  send a real report to Knovay's feedback inbox. The claude.ai copy leaves it out.
- The local package is served uncompressed, so its first load is heavier than knovay.com's.

## 7.4 What the results will decide

- Whether the remaining long tasks (§3.4) are acceptable on real devices, which closes your conditional acceptance of
  the performance exceptions.
- Whether the Canvas fallback is fast enough on the devices that need it (§3.3).
- Any layout, touch or readability problem on a real screen, fixed before release if found.

## 7.5 Checked here (not a device result)

The check was run in this workspace's headless Chrome on all seven pages, both from the repository and from the
packaged claude.ai copy before it was published, to make sure it works:

- first pictures 0.15–0.5 s;
- every example's picture within 0.04 s;
- rapid taps ended on the last example on every page;
- Cancel stopped at once and stayed cancelled;
- every page fit the window;
- the graphics came back within 0.15 s;
- no errors.

These show that the check runs. They say nothing about phones.
