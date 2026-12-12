# Milestone 3A.0: groundwork for Calculo 3D

**Status: on branch `knovay-3/3a0-groundwork`, for review. Not merged, not deployed. No Milestone 3A explorer has
been started. Physical-device testing is pending.**

| # | Deliverable (brief Part 5) | File |
|---|---|---|
| 1 | Groundwork implementation report | `01-implementation-report.md` |
| 2 | Updated shared-engine architecture diagram | `02-architecture.md`, `architecture.svg` (`architecture.png`) |
| 3 | OGL versus three.js feature-equivalent comparison | `03-ogl-vs-three.md` |
| 4 | Rendering library recommendation supported by measurements | `04-rendering-recommendation.md` |
| 5 | Mathematical verification report | `05-verification-report.md` |
| 6 | Linearia backward-compatibility report | `06-linearia-compatibility.md` |
| 7 | Performance and memory benchmarks | `07-performance-memory.md`, `bench-results.json`, `fallback-detail-results.json` |
| 8 | Accessibility report | `08-accessibility.md` |
| 9 | Security and storage compatibility report | `09-security-storage.md` |
| 10 | Reference implementation screenshots and runnable preview | `10-reference-implementation.md` (screenshots and preview in the review package) |
| 11 | Physical-device testing worksheet | `11-device-testing-worksheet.md`, `dev/device-test/` |
| 12 | Updated technical risks and Milestone 3A plan | `12-risks-and-3a-plan.md` |
| — | Mathematical corrections after your independent testing | `13-mathematical-corrections.md` |

The Knovay 2.2 release record is in the review package (`release-2.2/`).

## In short

- **Shared groundwork in place:**
  - several labs in one build, with Linearia byte-identical to 2.2;
  - a 3D view with three interchangeable drawing backends;
  - a symbolic and numerical engine with six kinds of result;
  - per-lab progress storage that never touches Linearia's record;
  - an independent SymPy/mpmath check with planted errors in CI.
- **Rendering:** OGL and three.js are equivalent in features and in main-thread cost. OGL is recommended for the two
  measured differences that reach learners: it draws on WebGL 1 devices, and its view loads about 0.6 s sooner on slow
  4G. This is provisional until real devices confirm it.
- **The Canvas fallback** works and now uses lighter meshes. It meets the 8 ms target for surfaces, not yet for dense
  contours and tubes.
- **Verification:** 65,043 exact and 101 floating-point checks, 0 failures, 16 of 16 planted errors caught. That
  includes the geometry actually drawn, added after your independent testing found two faults (report 13). No human
  review of the mathematics yet.
