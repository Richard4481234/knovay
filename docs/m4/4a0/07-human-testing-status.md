# 4A.0 — the status of the human testing

One Windows laptop has been measured. No new physical-device evidence or human answers were collected during the local retest. The counts below distinguish the existing laptop record from the outstanding checks.

Use the corrected dashboard described in [14-corrections-and-retest.md](14-corrections-and-retest.md). Before leaving an older dashboard, copy any worksheet answers that are still visible. Export JSON after every session and keep the first measurements, including failed or invalid attempts.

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
anywhere and sitting on the 30 fps target rather than above it. Performance on a phone without WebGL remains unknown.

## What is needed to close each one

1. **A phone.** Open the dashboard on it, name the device, press "Run what is outstanding", keep the tab in
   front, then export the JSON and send it. Fifteen minutes or so.
2. **A tablet,** the same way, when one is to hand.
3. **The 38 by-hand questions.** Explore the pages after the benchmarks finish. Keep the benchmark tab in the foreground while measurements run. Leave anything untried as "Not tried".
4. **The 51 worksheet steps and four closing questions.** Compare the actual page with the expected mathematics before opening the worked solution. Save notes on anything unexpected. Check each closing response before export.
5. **A screen-reader pass.** VoiceOver on iOS or macOS, NVDA on Windows, TalkBack on Android — any one of them,
   on the eight items. If this is not something you can do, say so and it stays recorded as outstanding rather
   than being quietly dropped.
6. **The Firestore rules**, copied from the console per `05-firestore-rules-how-to-send.md`.

## How to read this record

The [local regression report](14-corrections-and-retest.md) separates automated results from physical-device evidence. The eight representative screen-reader items need a person using a reader. For the homepage and Calculo 3D hub navigation item, use the full site. The portable kit contains the dashboard and 18 test pages.

Calculo 3D remains in public beta. The security of the production data has not been verified.
