# 4A.0 corrections and verification

20 December 2026 · Windows · Source snapshot `e466301`

**Recommendation — keep Calculo 3D in public beta.** The dashboard can collect new evidence. The physical-device and human checks in [07-human-testing-status.md](07-human-testing-status.md) are still open. No change was pushed, merged or deployed. Work on 4A.1 has not started.

## 1. Keep the testing record intact

The form now includes all 51 worksheet steps, their notes and the four closing questions. The tally counts each scored answer once and reports open closing questions separately. Both exports use the same answers. When storage is unavailable, the dashboard warns the tester to export before leaving. A missing worksheet file no longer lets the next change erase the saved worksheet.

C1 changes a real input, checks that cancellation actually started, and verifies that no answer comes back later. A missing cancellation measurement prevents a pass. The primary rendering mode and Canvas fallback now have separate results. A failed or invalid Canvas result appears in the summary and can be retried on its own. The JSON preserves the original measurements and failure details. The older 3C and 3D kits only import answers that can be attributed to the right kit.

**Evidence**

- A synthetic review with 51 problems, a note and four closing answers survived export and reload. A real C1 cancellation stayed cancelled. A synthetic 801 ms failure kept its original measurement after a successful retry.
- A partial review retained one worksheet problem, a note and one closing answer through reload and a simulated worksheet outage. The other 50 steps stayed untested. With storage denied, an on-screen warning appeared and JSON export still worked.
- The extracted kit served 102 static files. All 18 pages opened at an emulated phone size. Chrome reported no script errors, missing resources or outside requests. Tests used disposable profiles. None of the synthetic entries counts as a human review.

**For testers** — Copy any unsaved answers still visible in the older dashboard before leaving it. The corrected copy cannot recover text that has already disappeared or read answers from another address. Export JSON separately on each device and keep the first export before a retry. Record the homepage and Calculo 3D hub screen-reader item on the full site because the offline kit includes only the 18 test pages and the dashboard.

## 2. Prevent a previous answer from looking current

Surface Integrals, Stokes’ Theorem and the Divergence Theorem now clear dependent readouts after cancellation, invalid input or failure. This includes comparisons, breakdowns and cached answers. If an earlier drawing stays visible, a message identifies it. An invalid edit stops older work from filling the page after the fact. The parametric surface explorer also handles worker failure and uses a single status element.

The browser tests cancel an active calculation, check again after 2.5 seconds and test an invalid edit followed by recovery. The six cases passed on each of the three screen sizes. Separate simulated worker failures cleared the affected results on all four pages.

## 3. Make the newest calculation responsive

The runner checks the worker and request identity before changing the active job. Cancellation and disposal also stop scheduled work on the page. Workers release cancelled request IDs. During rapid edits the runner prefers an 800 ms gap between worker replacements, but the last edit now has a 375 ms waiting limit before the forced handoff, leaving time for scheduling inside the 500 ms dispatch target.

All 24 runner tests passed. Before the change, the second of two successive replacements on Surface Integrals took about 698 ms to dispatch. Three repeats after the change took 384, 384 and 391 ms. Those times measure dispatch on this computer. The new calculation still needs time to finish.

## 4. Verify Green’s theorem independently

The checker determines whether the field has a singularity in the specified region. It distinguishes a disc containing the vortex from an annulus that excludes it. For a pole outside the disc it uses a separate analytical integral. A missing independent reference now fails the comparison. Both defects that slipped through the original checker are detected, including a wrong curl-area value and a false warning on an annulus.

The production mathematics, tolerances and evaluation budgets are unchanged. The cost reports now use the correct 1.5 million default evaluations. The 4, 10 and 30 million comparisons were about 2.67, 6.67 and 20 times that budget. The [eight unresolved cases](04-unresolved-cases.md) remain documented, including the sign convention for flux out through the side of a cone.

## 5. Verification record

The source used for the local Git baseline matched all 1,155 files in the handoff byte for byte. The 209 omitted review screenshots are outside the changes. Release checks compared against local main at `0880e27`. GitHub and npm could not be reached during this run.

| Check | Passed | Failed | Skipped | Scope |
|---|---:|---:|---:|---|
| Unit and content tests | 393 | 0 | 15 | Combined corrections and search change. The four companion repositories were unavailable. |
| Dashboard | 49 | 0 | 2 | Desktop, emulated tablet and phone |
| Visual regression | 55 | 0 | 8 | Same three sizes |
| Performance and cancellation | 40 | 0 | 2 | Same three sizes |
| Worker lifecycle | 45 | 0 | 0 | Same three sizes, excludes axe scans |
| Calculo 3D behavior and activities | 55 | 0 | 0 | 3B, 3C and 3D on desktop, one worker |
| Homepage, search and navigation | 60 | 0 | 9 | Desktop, emulated tablet and phone |
| **Targeted browser total** | **304** | **0** | **21** | Final runs of eight test files. Excludes unit tests and duplicate retries. |

The four 4A.0 browser suites ran against the core fixes. The additional explorer and site runs used the combined build with the separate search change. The eight test files cover the affected features. The totals exclude any earlier CI runs.

**Mathematics** — The independent run completed 5,867 exact and 892 floating-point comparisons with no failures and no skipped comparisons. The previous run had 5,865 exact, 890 floating-point and one skipped comparison. The additional checks come from Green’s theorem. The same eight entries remain unresolved. Four cover two cone faces and their dependent totals, two require logarithms outside the current symbolic engine, one concerns the absence of a global vortex potential and one concerns the singularity inside a disc.

The checker caught all 65 deliberately planted errors, up from 63 out of 63 in the original suite. The two new cases exercise a false singularity warning on a ring and a wrong area value for an exterior pole. The checker reports the eight unresolved cases separately from the numerical comparisons and the planted errors.

The 12 skips in the four 4A.0 browser suites were duplicates of desktop-only checks at the other screen sizes. The site suite skipped six cross-site cases and three cases that only apply to certain viewports. The local browser used Chrome 159 with Playwright 1.62.1 on Windows. The project pins Playwright 1.66. The local runs did not include the automated axe scans, the full CI matrix or a human screen-reader review.

**Two issues during the additional browser runs**

1. With two browser workers, the triple-integral unit-ball case reached the 60-second result wait while still calculating. The page showed progress on its final item. With one browser worker the same test passed alone in 55.3 seconds and again in 52.0 seconds in the full explorer group. Both times it displayed the expected unresolved result and hint. No timeout, numerical tolerance or budget was increased. A slow or busy runner may still hit this limit.
2. The homepage projectile test assumed reduced motion while Chrome was still animating. On both the original handoff and the corrected code, normal motion reached the correct landing point and reduced motion placed the projectile there immediately. The test now enables that preference before navigation and asserts it took effect. The simulation and its tolerance are unchanged.

**Site checks** — The registry contained 312 entries with zero warnings. Generated files were up to date. All 104 prior page paths and 89 sitemap URLs remained. Release checks reported zero problems. The source scan reported no possible secrets. The production Firestore rules remain a separate open review.

## Separate search change

The core-only run had 391 passes, 15 skips and one search speed failure. That failure also occurred on the 2.5 comparison copy. The separate change keeps scores for up to 16 recent queries per index in memory. It still applies the current filters and produces new result and highlight objects on every call. The original one-second CPU limit remains.

For the same 200 searches over eight queries, median CPU time across three local runs was 1,390 ms before the change and 313 ms afterward. All returned results agreed. Another comparison used 200 different titles and found the same results. The original and updated implementations also matched on 624 title and filtered-prefix cases.

The 95 generated HTML pages changed only in the version token for the search script. The Linearia preservation test validates the current script hash and then compares the rest of the page against the frozen 2.2 content. The search change is separately applicable. It is outside the numerical routines and the device dashboard.

## Evidence still needed

Run the corrected kit on a physical phone and, when available, a tablet. The prior laptop evidence in [13-first-device-run.md](13-first-device-run.md) remains the only physical-device record. Repeat the laptop Canvas measurements on C5 and C7 if possible. The 38 manual questions, 51 worksheet steps, four closing responses and eight screen-reader items still need human observations. Leave untried items unanswered.

The full project environment should rerun the pinned browser suite, including axe, with the four companion repositories and the real test SDK. Neither a browser viewport nor a synthetic answer establishes how a person experienced a physical device.
