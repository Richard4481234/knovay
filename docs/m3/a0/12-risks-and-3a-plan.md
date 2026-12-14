# 12. Updated technical risks and the Milestone 3A implementation plan

## 12.1 Risks after 3A.0

The proposal's risk list (`../13-risks.md`), updated with what 3A.0 showed. "Lower" means the 3A.0 work has reduced it.

| # | Risk | Now | What 3A.0 showed or did |
|---|---|---|---|
| 1 | WebGL slow or unavailable on learners' devices | **open, the release gate** | Canvas fallback works and is tested (no WebGL, never-restored context). Real devices untested: report 11 |
| 2 | Workspace measurements do not transfer to GPUs | open | All figures are software rendering; main-thread JavaScript per frame is the comparable figure (report 7) |
| 3 | Library unmaintained or changes its interface | lower | Each backend is about 50 lines of code behind a five-function interface; swapping is a day's work |
| 4 | Symbolic engine grows into a CAS | lower | Scope fixed in `sym.js`'s header and tested; one trigonometric identity, no integration, solving or limits |
| 5 | Numerical methods fail quietly | lower | Six kinds of result; unresolved instead of a number; estimate checked against mpmath (report 5) |
| 6 | Learners expect exact answers | lower | Exact at typed and snapped decimal points; approximations always say how they were obtained |
| 7 | Multi-lab build changes Linearia | **closed for 3A.0** | 28 pages pinned to 2.2's hashes |
| 8 | Progress lost on upgrade | **closed for 3A.0** | Separate stores; rollback tested |
| 9 | 32 explorers more than can be done well | open | Unchanged; your decision to release 3A and 3B together first helps |
| 10 | 3D pictures not fully accessible | open | Descriptions, keyboard, focusable points and announcements exist; screen-reader sessions on devices pending |
| 11 | Pictures mislead | lower | Cells and chords are drawn only where the domain conditions provably hold (report 13); sampling can still miss detail finer than the grid, and pages say where it may; arrow scale stated; equal-length arrows say colour shows size |
| 12 | Calculo on two addresses | open | Unchanged; to be handled in 3A's navigation |
| 13 | Typed expressions and links as an attack surface | lower | Limits, refusals and hostile-input tests (report 9) |
| 14 | CI time | low | The new verification job runs in about a minute of checking (46 s locally) |
| 15 | Cross-repository changes drift | open | Calculo's home page will need links in 3A |
| 16 | No human review of the mathematics | **open** | Unchanged: none has been done |
| 17 | (new) Software-only test rendering | open | Browser tests run WebGL in software (`--enable-unsafe-swiftshader` in CI); behaviour is tested, speed is not |
| 18 | (new) Two libraries in the branch | low | Whichever is not chosen should be removed before 3A ships, with its backend file and vendor folder |
| 19 | (new) Simplifier rules and the derivative-at-a-point theorem | low | The rule that a simplified derivative formula gives f′ where it is defined rests on continuity and the mean value theorem (documented in `sym.js`); the checker found no counterexample |

## 12.2 Milestone 3A: the plan, if you approve

**Scope** (your decision 4): the eight 3A explorers (`../08-math-specs-3a.md`) and the 3A activities, released
together with 3B after review.

1. **Choose the library** from report 4 and remove the other (backend file, vendor folder, benchmark rows kept in the
   report).
2. **Real-device round** (report 11) on the 3A.0 pages, before any explorer is built on `view3d`. If a device fails
   the targets, adjust mesh sizes or the fallback threshold first.
3. **Lab data:** turn `content/calculo-3d/lab.json` into the public lab definition (visibility stays "development"
   until release), with the 3A explorers, thumbnails, pathway steps and activities.
4. **Explorers A1–A8**, each with its specification's presets as exact tests, its verification cases added to the
   export, and its accessibility checks. The engine gains what 3A needs and no more: point-in-region tests for A2,
   quadric traces for A3, level surfaces (marching tetrahedra, in a worker) for A4.
5. **Activities** *Read the mountain* and *Ride the helix* in the shared lesson framework, with progress in the
   Calculo 3D lab store.
6. **Navigation:** the hub at `/calculo-3d/`; links from Calculo's home page (calculo repository); "Multivariable
   calculus" becomes an available subject; menus unchanged (Calculo 3D stays under Calculo).
7. **Review package:** verification, accessibility, performance, screenshots, preview, worksheet, as for Linearia.
   Nothing merged or deployed without your approval.

3B (differentiation) follows the same steps on the same groundwork. The combined 3A + 3B release waits for your
review and the device results.

**Update after report 14:**
- **Risk 1** (WebGL slow or unavailable on learners' devices) is still open and still the release gate. The Canvas
  fallback is now much faster in this workspace (report 14 §14.8), but no device has been measured.
- **Risk 11** (pictures mislead) is lower:
  - contour vertices are certified;
  - integrals report their sample gap;
  - estimates are kept apart from bounds;
  - derivative existence is kept apart from the derivative formula;
  - the simplified fallback drawing states its occlusion limits.
- **Risk 16** (no human review of the mathematics) is still open. Report 16 is a worksheet for one.

## 12.3 Decisions for you now (3A.0; your answers came with the continuation brief)

1. Approve the 3A.0 groundwork as built, or ask for changes.
2. Confirm the rendering library (report 4 recommends one, with the condition that real devices confirm it).
3. Confirm the separate progress stores (report 9) in place of raising Linearia's cap.
4. Run the device test on the devices you have (report 11), or say when you can.
