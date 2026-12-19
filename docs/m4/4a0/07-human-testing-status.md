# 4A.0 — the status of the human testing

**Nothing in this file is a result. Every item below is outstanding.** No device check was run, no question was
answered, no page was reviewed and no screen reader was used during 4A.0: I have no phone, no tablet and no
screen reader, and I will not record a human verification that did not happen.

What 4A.0 did was remove every obstacle between you and doing these, and make sure that when you do, the
results are recorded in a form that cannot be misread.

| Item | Count | Status | Where it now lives |
|---|---|---|---|
| Physical-phone automatic benchmarks | 18 pages (+ Canvas) | **untested** | Dashboard, section 3 |
| Tablet benchmarks | 18 pages | **untested** | Same, when a device is available |
| Desktop automatic benchmarks | 18 pages (+ 11 Canvas) | **done twice**, both Windows | `13-first-device-run.md` |
| By-hand questions, 3C | 17 | **untested** | Dashboard, section 4 |
| By-hand questions, 3D | 21 | **untested** | Dashboard, section 4 |
| Mathematical review | 51 steps over 15 pages | **untested** | Dashboard, section 5 |
| The four closing questions | 4 | **unanswered** | Dashboard, section 5 |
| Screen-reader pass | 8 representative items | **untested** | Dashboard, section 6 |
| Production Firestore rules | — | **not supplied** | `05-firestore-rules-how-to-send.md` |

## What was measured, and on what

Two machines, both desktops:

| When | Machine | Result |
|---|---|---|
| 17 Dec 2026 | A Windows laptop with a discrete GPU | The 3D.3 run: every page passed |
| 19 Dec 2026 | A Windows desktop, Chrome 156, Intel integrated graphics | 17 passed, 1 failure that was the check's fault, not the page's. `13-first-device-run.md` |

**Neither is a phone or a tablet.** The gap that has stood since 3C is unchanged, and the 3D brief's
instruction not to generalize desktop measurements to phones is kept: no document in this milestone states a
phone figure.

The second run's one useful warning: **C5 on the Canvas fallback measured 30.3 fps**, the slowest figure
anywhere and sitting on the 30 fps target rather than above it. A phone without WebGL would be slower.

## What is needed to close each one

1. **A phone.** Open the dashboard on it, name the device, press "Run what is outstanding", keep the tab in
   front, then export the JSON and send it. Fifteen minutes or so.
2. **A tablet,** the same way, when one is to hand.
3. **The 38 by-hand questions.** They are on the same page as the benchmarks, so they can be answered while the
   automatic run works through the route. Leave anything untried as "Not tried".
4. **The 51 worksheet steps.** These need the mathematics read, not just the pages used, so they are the slowest
   of the set. The working is hidden behind a disclosure for each page so your judgement comes first.
5. **A screen-reader pass.** VoiceOver on iOS or macOS, NVDA on Windows, TalkBack on Android — any one of them,
   on the eight items. If this is not something you can do, say so and it stays recorded as outstanding rather
   than being quietly dropped.
6. **The Firestore rules**, copied from the console per `05-firestore-rules-how-to-send.md`.

## The honest position until then

Calculo 3D is thirty explorers and ten guided activities, live in public beta, verified mathematically to
5,865 exact and 890 floating-point comparisons with zero failures and 63 of 63 planted errors caught — and
measured on one laptop. Its accessibility has been checked by axe on every page in light and dark, which is not
the same as a person using a screen reader, and no document claims otherwise. Its production data security is
not verified.
