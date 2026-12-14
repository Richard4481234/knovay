# 6. Physical-device status

**No physical device was tested in Milestone 3B.** Every result in these reports comes from this workspace: headless
Chrome on Linux with software WebGL (SwiftShader), no GPU, at simulated phone and tablet sizes. A simulated size is not
a phone, and software WebGL does not behave like a phone's graphics hardware.

## 6.1 What exists from earlier milestones

- **Windows desktop.** Your physical-device results for 3A were reported in the 3A review: one Windows desktop. Their
  raw results file did not arrive with either of your two 3A messages, so the 3A report could only state what your
  message said.
- **No other device results** exist for Calculo 3D.

## 6.2 Required before the public beta

Representative mobile testing is a public-beta requirement (your authorization: "Actual mobile testing remains a
public-beta requirement"). The release checklist (report 11) lists it as a blocking item. The minimum suggested:

| Device class | Browser | What to check |
|---|---|---|
| iPhone, recent iOS | Safari | every explorer draws (OGL) or falls back cleanly; turning and dragging by touch; B5's k slider and B7's point on the constraint; the activities' sliders; no page wider than the screen |
| iPhone, older (2–3 years) | Safari | the same, and the time to the first frame, with A4's level surfaces and B6/B7's searches on a typed function |
| Android, mid-range | Chrome | the same; whether WebGL context loss recovers after switching apps |
| Android, low-end | Chrome | whether the Canvas fallback is reached, and whether its pictures are understandable |
| iPad or Android tablet | Safari or Chrome | the two-column layout; the keyboard, if one is attached |
| Windows or macOS laptop | Chrome, Firefox, Safari | keyboard routes; a screen reader on one explorer and one activity |

The device-test page (`/dev/device-test/`) reports the renderer, WebGL version and a short timing. Its results can be
pasted into a message, which is how the 3A Windows results were meant to arrive.

## 6.3 What the workspace can and cannot say

- **It can say** that every page works in Chrome with software WebGL and with the Canvas fallback, at desktop, tablet
  and phone widths. It can also say that the pages pass the accessibility scans, and how the main-thread work compares
  before and after this milestone's changes.
- **It cannot say** how fast a real phone is, whether a phone's WebGL driver draws these meshes correctly, how touch
  feels, or how a screen reader announces the 3D views.
