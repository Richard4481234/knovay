# 6. Physical-device testing: instructions and route

**No physical device was tested in Milestone 3B.1, and this report contains no device results.** Representative
testing on real phones and tablets is still required before the public beta (release checklist, item B2). Everything
measured in this workspace comes from headless Chrome on Linux with software WebGL: a simulated phone is not a phone.

## 6.1 The device check page

`dev/device-test/` was rewritten for a tester who is not technical. It is a developer page: it is never deployed, and
it is included in both builds of the review package.

**What it does by itself**

1. *Describes the device*:
   - browser and version, system, screen and window size, touch or mouse;
   - 3D graphics: WebGL with the graphics hardware, WebGL in software, or none (then Calculo 3D uses its simpler
     Canvas drawing), with the renderer's name when the browser reveals it;
   - whether background calculations (workers) can run.
2. *Checks the eight pages of the testing route*, one after another, in a frame on the page. For each it measures:
   - the time to the first 3D picture;
   - the time from a tap on another example to the next picture;
   - for B6 and B7, how long the background calculation takes;
   - whether anything is wider than the screen, naming the widest elements if so;
   - whether the 3D view comes back after a simulated graphics reset;
   - for the activities, whether answering the first question gives feedback.

   Targets are shown beside the results: first picture within 3 s, an answer to a tap within 0.2 s, graphics back
   within 1.5 s.
3. *Records turning the device* between portrait and landscape while the page is open, and whether the page still
   fits afterwards.

**What it asks the tester to do by hand**

- A link to each of the eight pages, with one or two things to try on it.
- Then, for each page and for seven common checks, an answer (Works, Problem, Not tried) with a note:
  - touch turning and pinching;
  - tap targets;
  - readable text with nothing cut off;
  - portrait and landscape;
  - switching apps and coming back;
  - B6 and B7 staying responsive while "Calculating…";
  - the device's temperature.

**What it gives back**

- A plain-text summary, with **Copy the results**.
- A JSON file, with **Download the results file**.

Nothing is sent anywhere by the page. Answers are kept in the browser's own storage (if it allows) until the page is
reset.

The 3A.0 library comparison (OGL, three.js and Canvas) is kept at `dev/device-test/libraries/`.

## 6.2 How to open it on a phone (about 5 minutes, on your computer)

The pages must come from a computer on the same Wi-Fi as the phone. The device check needs the Calculo 3D pages next
to it.

1. Unzip `Knovay-3B1-review.zip`. Open a terminal in `knovay-3b1-review/preview-public-beta/`, the release
   candidate's build, which includes `dev/device-test/`.
2. Run `python3 -m http.server 8000 --bind 0.0.0.0`.
3. Find the computer's address on the Wi-Fi:
   - macOS: System Settings → Wi-Fi → Details → IP address;
   - Windows: `ipconfig`, "IPv4 Address".

   For example `192.168.1.23`.
4. On the phone, open `http://192.168.1.23:8000/dev/device-test/`.
5. Allow the computer's firewall prompt for private networks only. Stop the server (Ctrl+C) when you are done.

Notes:

- On a plain `http://` address, some browsers refuse **Copy the results**. The page then selects the text so it can be
  copied by hand, and **Download the results file** still works.
- School and guest Wi-Fi often stop devices from reaching each other; a home network or a phone's hotspot usually works.
- The private-preview build (`preview/`) works the same way: the page finds its pages under `dev/`.
- `tools/staging/build.mjs --lan <address>` (see `docs/STAGING.md`) serves a fuller copy of all five sites, if you
  prefer.

A private claude.ai artifact, like the 3A.0 device test, would need no computer. It would only be a copy of the pages
on another host, and workers and some measurements may behave differently there. I have not published one: that is
for you to decide (report 1, decision D5).

## 6.3 The testing route

| Step | Page | Address in the release candidate | What it exercises |
|---|---|---|---|
| A4 | Contour maps and level surfaces | `/calculo-3d/contour-maps/` | the heaviest 3A page: surface, contour lines in a worker, level surfaces in 3D |
| B3 | The gradient and directional derivatives | `/calculo-3d/gradient-directional/` | dragging a point on the map, the map's levels in the background |
| B5 | The Hessian and critical points | `/calculo-3d/hessian-critical-points/` | the critical-point search, the k slider |
| B6 | Extreme values on a region | `/calculo-3d/extreme-values/` | the region search in a worker ("Calculating…"), a typed function |
| B7 | Lagrange multipliers | `/calculo-3d/lagrange-multipliers/` | the Lagrange solving in a worker, the point on the constraint, a typed constraint |
| Activity | Walk uphill fastest | `/learn/walk-uphill-fastest/` | a 3D simulation inside a guided activity |
| Activity | Is it a saddle? | `/learn/is-it-a-saddle/` | predictions and the k slider |
| Activity | The best box on a budget | `/learn/best-box-on-a-budget/` | sliders and a constraint |

## 6.4 Which devices

The minimum is the 3B plan (report 6 of 3B), unchanged:

- a recent iPhone with Safari;
- an iPhone two or three years old with Safari;
- a mid-range Android phone with Chrome;
- a low-end Android phone with Chrome (to see whether the Canvas fallback is reached);
- an iPad or an Android tablet;
- a Windows or macOS laptop with Chrome, Firefox or Safari, with a keyboard route and one screen reader (checklist,
  report 8).

## 6.5 What to send back

For each device, send the JSON file (or the copied summary) and anything the notes did not capture. I will record the
results as you send them, without changing them, in the release checklist. A device that was not tested will be listed
as not tested.
