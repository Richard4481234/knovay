# Knovay 2.6 release candidate

This is the local candidate for the Calculo Differential Equations public beta. The deployed site has not changed. The earlier private review is preserved at `4bc7405`. Publication requires separate owner approval.

## Release notes for learners

Follow a field of slopes, test whether a proposed solution fits its initial value, and study when a loop can rule out a global potential. Compare numerical methods, tune a spring, build series approximations, work with Laplace transforms and trace a system in the phase plane.

Three guided activities ask for predictions and measurements before a mastery check. Learn shows your bookmarks, progress and most recent lesson across the standard lessons, Calculo 3D and Differential Equations. Progress stays in this browser. Use the progress download to move it to a different browser.

## Review routes

| Entry | What to check |
| --- | --- |
| `/` | Labs lists Calculo, Calculo 3D and Differential Equations together. The Calculo card still counts the 23 original labs. |
| `/calculo/differential-equations/` | The two logistic curves correspond to the initial conditions in Direction fields. All eight explorers are open. |
| `/subjects/differential-equations/` | Three topic groups, eight explorers and three guided activities. |
| `/explore/?subject=differential-equations` | Eleven resources. Search for ODE, RK4, Laplace or phase portrait. Slope Fields retains the original first result. |
| `/courses/differential-equations/` | Eight ordered investigations followed by review and applications. Compare opens separate instances of the same explorer. |
| `/learn/` | Predict the future, Why smaller steps matter and Will the system recover? use the lab's activity runtime. Check resume, download, erase and restore with a disposable browser profile. |
| Calculo home | The topic links lead to both Calculo extensions. The original Slope Fields page and the AP Calculus AB and BC review routes still work. |

The generated site has 323 registry entries, 291 counted resources, 51 explorers and 25 guided lessons. The old development copies of these twelve pages are absent in this candidate. The separate 3D reference lab remains under `dev/`, excluded by the Pages configuration.

## Validation and release

1. Run `node tools/previews/ode-thumbs.mjs` when changing the diagrams. Run `node tools/build.mjs` and `node tools/build.mjs --verify`. Inspect the generated changes and run `node tools/release-check.mjs BASE` against the desired baseline. The shared strip contains the six products. The full menu must contain these six products in order plus the two Calculo destinations.
2. Run the unit and content suites and the Playwright cases for `rc26`, `ode4a`, home, site, study and learning. The multi-tab regression checks actual stored predictions from overlapping windows. Storage access and Web Locks depend on browser support. The two-tab test is a stress sample and does not guarantee atomic saves in all browsers.
3. Use the existing manual worksheet in `docs/m4/4a4/02-review.md` with the candidate routes above. Retest on physical phones, Safari, Firefox and assistive technology. Complete the mathematical and accessibility reviews and run the full pinned CI suite against the final upstream trees.
4. Compare the supplied repository snapshots with upstream. Verify the paired Calculo home change against the candidate hub before release. No tag, merge, push or deployment is included in this work.
5. After explicit approval, record the deployed revisions and rollback points. Make the hub available before directing Calculo visitors to it. For rollback, restore the previous Calculo links and the previous Knovay tree together. Preserve existing learner storage keys.
