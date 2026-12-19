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
| Automatic benchmarks on a computer | 18 pages (+ 12 on the Canvas fallback) | **measured**, on one Windows laptop | `13-first-device-run.md` |
| By-hand questions, 3C | 17 | **untested** | Dashboard, section 4 |
| By-hand questions, 3D | 21 | **untested** | Dashboard, section 4 |
| Mathematical review | 51 steps over 15 pages | **untested** | Dashboard, section 5 |
| The four closing questions | 4 | **unanswered** | Dashboard, section 5 |
| Screen-reader pass | 8 representative items | **untested** | Dashboard, section 6 |
| Production Firestore rules | — | **not supplied** | `05-firestore-rules-how-to-send.md` |

## What was measured, and on what

**One computer.** Every result received since 3C reports the same configuration — Chrome 156 on Windows, a
1536 × 864 screen, Intel integrated graphics — which the 3D reports describe as a Windows laptop
(`docs/m3/3d/08-device-testing.md`, 8.5).

| When | Check | Result |
|---|---|---|
| 16 Dec 2026 | The 3D.3 device check | Every page passed |
| 19 Dec 2026, 02:02 UTC | This dashboard | 17 passed, 1 failure that was the check's fault, not the page's. `13-first-device-run.md` |

**Corrected 19 December.** This file first listed these as two machines, "a Windows laptop with a discrete
GPU" and "a Windows desktop". That was my error. Neither export says any such thing, and the two report the same
graphics hardware. The dashboard's export does not say what kind of computer it ran on, and nothing in it
differs from the laptop's. The physical-device evidence for Calculo 3D is therefore **one Windows laptop**, as
`12-report.md` says — not two machines.

**It is not a phone or a tablet.** The gap that has stood since 3C is unchanged, and the 3D brief's
instruction not to generalize Windows laptop measurements to phones is kept: no document in this milestone
states a phone figure.

The dashboard run's one useful warning: **C5 on the Canvas fallback measured 30.3 fps**, the slowest figure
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
