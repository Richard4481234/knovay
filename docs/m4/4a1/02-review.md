# Review worksheet and release checklist

## Private preview

Use the offline HTML for a quick review. For the full Knovay page, extract the ZIP and start `Launch-Knovay.cmd` on Windows or run `python -I preview.py`. The launcher opens `/dev/calculo/differential-equations/` on loopback. A random port gives a fresh storage origin on a later launch. Set a stable port with `python -I preview.py --port 8769` to check return visits. Chrome's storage behavior for downloaded HTML can differ from a served page.

## Desktop and keyboard review

Record the browser version, operating system, zoom, light or dark theme, page, steps, expected and actual result. Record any unclear wording even if the computation is correct.

| Check | Expected behavior | Pass or notes |
| --- | --- | --- |
| E1 · Logistic growth | Drag B to y = 2 with A between 0 and 2. B stays horizontal and A rises. The investigation records completion. | |
| E1 · A singular line | Put A at x = 0. The slope becomes undefined and no curve crosses the excluded line. | |
| E1 · More than one solution | At (−2, 0) the delayed branch leaves at x = −1. Both branches have zero derivative there. | |
| E2 · Exponential growth | At k = 0.5 and (0, 1), enter `exp(x/2)`, `2*exp(x/2)` and `1+x`. Look for success, failed starting value, then failed substitution. | |
| E2 · Finite escape | At (0, 1), compare x = 0.5 with x = 1 and x = 2. Only the first probe returns a value, y = 2. | |
| E2 · Variable coefficient | With p = 0, q = 2 and (0, 0), the solution is x² and the integrating factor is 1. | |
| E3 · Circular levels | Swap (2, 1) to (1, 2). The same level 5 is selected. The origin has no regular tangent. | |
| E3 · Punctures | Compare the two punctured examples. One has the logarithmic potential. The other gives a loop integral near 6.28319. | |
| All pages | Navigate by Tab. Use native number inputs and arrows to reach the same state as dragging. Check the graph description, result announcements and visible focus using a screen reader. | |
| All pages | Try invalid text, reset, repeated fast edits, Stop, browser Back and a reload. Confirm no old answer replaces the newest one. Check saved investigations on the same origin. | |

## Physical phones

Status on December 20, 2026 — no physical phone result was available for these three new pages. Emulated phone and tablet coverage is recorded separately. Previous hardware results for other pages do not cover this package.

Use `python -I phone.py --lan` from the extracted folder on a trusted private Wi-Fi network. Select the host's Wi-Fi address. The displayed temporary URL serves only the self-contained review page. No inputs are uploaded. Press Ctrl+C on the host to stop. This opt-in mode is separate from the default loopback launcher.

For each phone, try all three pages in portrait and landscape. Drag both points near the edges, switch to the on-screen keyboard, enter negative values and decimal points, zoom to 200%, use the device screen reader, enable reduced motion, change presets quickly and reload. Record any scroll trapping, overlap, stale results, blurred lines or delayed responses. Include safe screenshots of failures without student information.

| Device and OS | Browser | E1 | E2 | E3 | Touch, zoom, keyboard, speech | Result and evidence |
| --- | --- | --- | --- | --- | --- | --- |
| iPhone | Safari | Pending | Pending | Pending | Pending | Pending |
| Android phone | Chrome | Pending | Pending | Pending | Pending | Pending |

## Knovay 2.6 release checklist

- [x] Keep E1–E3 in private Calculo development pages.
- [x] Exercise exact substitution, initial conditions, domain checks, equilibria, refinement, gradient checks and deliberately planted errors.
- [x] Check generated pages, public counts, worker cancellation, local fallback, saved progress, narrow layouts and visual baselines.
- [ ] Obtain physical phone observations and review the mathematical explanations and assistive technology behavior with people.
- [ ] Complete 4A.2, 4A.3 and 4A.4 with their independent mathematical checks before advancing between packages.
- [ ] Review the full pathway, activities, registry, search, release notes, licenses, deployment exclusions and rollback process on the release candidate.
- [ ] Repeat the complete release suite with project-pinned dependencies, accessibility audit, supported browsers and representative hardware.
- [ ] Obtain explicit final approval before merging or deploying. No publication is part of this package.
