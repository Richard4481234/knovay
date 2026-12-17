# Milestone 3A: the Calculo 3D explorers

**Status: on branch `knovay-3/3a-explorers` (from the preserved 3A.0 checkpoint `550ebef`), for review. Not merged,
not deployed. Milestone 3B has not been started.** Calculo 3D is a private preview: it is built only under `dev/`,
with `noindex`, and is in no menu, search index, registry entry or sitemap.

| # | Deliverable | File |
|---|---|---|
| 1 | Implementation report: what was built, mapped to sections 14–26 of the brief, with iterations | `01-implementation-report.md` |
| 2 | Mathematical verification: exact, floating-point, heuristic and unresolved results; planted errors | `02-verification-report.md` |
| 3 | Accessibility report, with what is untested | `03-accessibility-report.md` |
| 4 | Performance benchmarks (workspace, not devices) | `04-performance-report.md`, `bench-results.json` |
| 5 | Physical-device report: your Windows results, and the untested devices | `05-physical-device-report.md` |
| 6 | Known limitations | `06-known-limitations.md` |
| 7 | Milestone 3B proposal (not started) | `07-milestone-3b-proposal.md` |
| 8 | Human mathematical review worksheet, with separate worked solutions | `08-human-review-worksheet.md`, `08-worked-solutions.md` |
| 9 | Architecture update | `09-architecture-update.md` |
| 10 | Regression report | `10-regression-report.md` |
| 11 | Integration with Calculo and Knovay (prepared, not released) | `11-integration.md` |
| — | Desktop and mobile screenshots | `screenshots/` (listed below) |

## In short

- **Built:** eight explorers, A1–A8, exactly as specified; two guided activities, *Read the mountain* and *Ride the
  helix*; the Calculo 3D hub with an eight-step pathway. OGL draws, with the Canvas 2D fallback; three.js is never
  loaded by these pages.
- **Mathematics:** 77 099 automated checks against SymPy and mpmath with 0 failures (30 392 exact), 1 unresolved case
  explained, 27 of 27 planted errors caught. Evidence for the cases tested, not a proof for all expressions. No human
  review yet.
- **Regression:** 245 unit and content tests and the full browser suite (458 passed, 0 failed) pass. Every published
  page is unchanged except the version token of the lesson runtime in 13 lesson pages.
- **Accessibility:** no axe violations of any impact on the 11 pages, in both themes, at desktop and phone widths;
  keyboard routes for every explorer. No assistive-technology or human testing.
- **Performance:** smooth in this workspace at normal speed; four budgets missed under 4× CPU throttling (A2, A4, A5;
  report 4). Your Windows result is the only device result; phones are untested.
- **Found and fixed in the final review:** a destroyed 3D view reacting to its own context loss (it could undo a
  Cancel in A4), and three pages wider than a phone.
- **Open for you:** review of this milestone; representative mobile testing (a public-beta requirement); human
  mathematical and accessibility review; whether to bring 3B forward as proposed. Still tracked separately: the
  Firestore security review, licensing, the Linearia trademark review, the founder questionnaire, UIL permission, and
  the owner-side tags.

## Trying the preview

The review package's `preview/` folder holds the built site files the preview needs. From that folder:

```
python3 -m http.server 8000
```

then open `http://localhost:8000/dev/calculo-3d/` (the hub), or an explorer such as
`http://localhost:8000/dev/calculo-3d/contour-maps/`. Add `?renderer=canvas` to see the fallback. The activities are at
`http://localhost:8000/dev/learn/read-the-mountain/` and `/dev/learn/ride-the-helix/`. Progress is kept in that
browser's local storage for `localhost:8000` only.

From the repository instead: `node tools/build.mjs`, then serve the repository root the same way.

## Screenshots

Taken in this workspace's headless Chrome (software WebGL) on 13 December 2026, reduced motion on; not from a device.
Desktop is 1440 × 900, mobile 390 × 844. Each explorer is shown scrolled to its 3D view; the activities at their
Explore stage.

| Page | Desktop | Mobile |
|---|---|---|
| Hub | `desktop-light-hub.jpg`, `desktop-dark-hub.jpg` | `mobile-light-hub.jpg`, `mobile-dark-hub.jpg` |
| A1 Coordinates and distance | `desktop-light-a1-coordinates-distance.jpg` | `mobile-light-a1-coordinates-distance.jpg` |
| A2 Functions of two variables | `desktop-light-a2-functions-of-two-variables.jpg` | `mobile-light-a2-functions-of-two-variables.jpg` |
| A3 Traces and quadrics | `desktop-light-a3-traces-quadrics.jpg` | `mobile-light-a3-traces-quadrics.jpg` |
| A4 Contour maps and level surfaces | `desktop-light-a4-contour-maps.jpg`, `desktop-dark-a4-contour-maps.jpg` | `mobile-light-a4-contour-maps.jpg`, `mobile-dark-a4-contour-maps.jpg` |
| A5 Curves in space | `desktop-light-a5-space-curves.jpg` | `mobile-light-a5-space-curves.jpg` |
| A6 Tangents and arc length | `desktop-light-a6-tangents-arc-length.jpg` | `mobile-light-a6-tangents-arc-length.jpg` |
| A7 Velocity and curvature | `desktop-light-a7-velocity-curvature.jpg`, `desktop-dark-a7-velocity-curvature.jpg` | `mobile-light-a7-velocity-curvature.jpg`, `mobile-dark-a7-velocity-curvature.jpg` |
| A8 Cylindrical and spherical | `desktop-light-a8-cylindrical-spherical.jpg` | `mobile-light-a8-cylindrical-spherical.jpg` |
| Read the mountain | `desktop-light-activity-read-the-mountain.jpg` | `mobile-light-activity-read-the-mountain.jpg` |
| Ride the helix | `desktop-light-activity-ride-the-helix.jpg` | `mobile-light-activity-ride-the-helix.jpg` |
