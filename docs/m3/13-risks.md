# 13. Known technical risks

**Status: proposal.** Each risk with what would show it early and what limits its damage.

| # | Risk | Likelihood | Impact | Early sign | Mitigation |
|---|---|---|---|---|---|
| 1 | WebGL is slow or unavailable on some learners' devices (older phones, managed school Chromebooks, hardware acceleration off) | medium | high | the 3A.0 real-device measurements | Canvas 2D fallback; default mesh sizes small; descriptions and readouts independent of the picture; the gate in 3A.0 |
| 2 | The prototypes' measurements do not transfer to real GPUs (this workspace has none) | medium | medium | 3A.0 device tests | the decision gate after 3A.0; `view3d` keeps the library replaceable |
| 3 | The WebGL library becomes unmaintained or changes its interface | low–medium | medium | upstream activity, breaking releases | vendored at a pinned version; used only behind `view3d`; three.js as the fallback choice |
| 4 | The symbolic engine grows into a general computer algebra system | high | high | requests for integrals or simplifications outside the stated scope | a written scope (derivatives, simplification of the presets' forms, polynomials); everything else numerical and marked ≈; SymPy only in verification |
| 5 | Numerical methods fail quietly on hard cases (singular integrands, oscillation, stiffness) | medium | high | verification skips and failures; error estimates that do not cover the true error | error estimates checked against mpmath; refusals with reasons; adversarial cases (§10.3) |
| 6 | Learners expect exact answers that the subject rarely gives | high | medium | feedback, the worksheet | the exactness rule stated on every page; how each approximation was obtained shown beside it |
| 7 | Generalising the build to several labs changes Linearia's pages | medium | high | the byte-for-byte comparison test | that test, run before and after |
| 8 | Raising the progress cap loses or corrupts saved progress | low | high | compatibility tests on stored samples | format kept at version 1; old files load unchanged; tests with progress written by the production code |
| 9 | 32 explorers is more than can be built and checked to the standard of Linearia | medium | high | 3A taking much longer than its size | per-package gates; the smaller first release (§12.2) |
| 10 | 3D pictures cannot be made fully accessible | high (for the pictures themselves) | medium | screen-reader sessions | descriptions generated from the mathematics, tables, keyboard control, every value in text; honest statements of what a description cannot convey |
| 11 | Pictures mislead (sampling misses features, colour scales exaggerate, arrows' lengths rescaled) | medium | medium | the worksheet, review | warnings where features are smaller than the mesh; equal-length arrows labelled; symmetric scales around 0; numbers never taken from the picture |
| 12 | Product identity: Calculo on two addresses (option A) | medium | low | confusion in feedback | Calculo's name, colour and breadcrumbs on every page; links both ways; one entry in menus |
| 13 | Typed expressions as an attack surface | low | high | security review | the existing parser (no `eval`, no property access, limits on size and depth), with syntax trees; fuzz tests |
| 14 | CI time grows with SymPy-heavy verification | medium | low | job duration | seeded case counts per package; heavy checks on a schedule as well as on pull requests if needed |
| 15 | Cross-repository changes (Calculo's home page links) drift | low | low | the existing navigation checks | one small, checked change per package; the content tests already run in Calculo's CI |
| 16 | No human review of the mathematics before release | high (today) | high | — | the worksheet and testing checklist per package; reports say plainly what has and has not been done |
| 17 | The Unlicense (OGL) is unfamiliar or unwanted | low | low | your review | three.js (MIT) as the alternative; either is compatible with the site's current state of no repository licence |
