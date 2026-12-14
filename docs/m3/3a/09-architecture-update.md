# 9. Architecture after Milestone 3A

This updates `../a0/02-architecture.md` (the shared engine after 3A.0). The layers and their contracts are unchanged:
pages use the 3D view, the mathematics engine and the learning infrastructure, and nothing in those three is specific
to Calculo. This report lists only what 3A added or changed.

## 9.1 Rendering: OGL first, Canvas as the fallback

- **Decision (yours, from the physical-device result in report 5):** OGL is the primary backend and Canvas 2D the
  fallback. Explorer pages ask `createView3d` for `backend: 'auto'`, which tries OGL and falls back to Canvas when
  WebGL is unavailable, fails to start, or loses its context and cannot restore it. A reader can force the fallback
  with `?renderer=canvas`; no other value is accepted on explorer pages.
- **three.js is kept, but only for comparison.** `backend-three.js` and the vendored three.js stay in the repository
  and are loaded only when a page asks for them by name, which only the 3A.0 reference pages (`dev/calculo-3d-reference/`)
  and the device-test page do. No explorer, activity or hub page imports three.js; a browser test checks, on each of the eight
  explorers, that no request for it is made. Its vendored copy is `assets/kv/vendor/three/`; within this
  repository nothing else imports it. Other Knovay products that use three.js (outside this repository) are not
  touched by anything in 3A, and nothing in 3A removes a three.js dependency.
- **The abstraction is unchanged**: a backend still implements `add`, `remove`, `render`, `resize`, `dispose`.

## 9.2 The mathematics engine (`assets/kv/calc/`)

New modules, each used by at least one explorer and each checked by the verification (report 2):

| Module | Gives | Exact or approximate |
|---|---|---|
| `space.js` | distances as simplest square roots, octants, midpoints, spheres from x² + y² + z² + Dx + Ey + Fz + G = 0 with the completing-the-square steps, inside / on / outside | exact on rational input |
| `quadrics.js` | the centred quadrics and paraboloids from their sign pattern, their kind, the trace in x, y or z = k with its type and standard form, parametrizations | exact; the parametrized surfaces are drawn approximately |
| `coords.js` | the six conversions; θ in [0, 2π) as the azimuth and φ from +z; special angles exact (checked against a table); "undefined" angles on the z-axis and at the origin; reconstruction | exact where the input is a special value, else to double precision |
| `isosurface.js` | marching tetrahedra for f(x, y, z) = c on a bounded grid (at most 64 per side, 300 000 triangles, a time budget), edges located by the contour solver, jumps across a pole marked unresolved, connected pieces counted | approximate; components smaller than the grid can be missed |
| `critical.js` | critical points of f(x, y) by Newton's method on the symbolic gradient, classified by the Hessian; level crossings | approximate (Newton), with residuals reported |

`curves.js` gained the components of acceleration: a_T = (v·a)/|v| and a_N = √(|a|² − a_T²). The second form is used
because the simplifier can reduce it where |v × a|/|v| stays unsimplified. The verification compares the engine's a_N
with SymPy's |v × a|/|v| and checks that a_T T + a_N N rebuilds a.

## 9.3 Workers

`assets/kv/calc3d/level-worker.js` is a module worker that runs `isosurface.js`. `levels.js` owns it:
one job at a time, numbered; a new job ends the old worker, and any message whose number is not the current job's is
ignored, so a stale result cannot be shown; progress and Cancel are reported to the page; a 30-second limit stops a
job. If the worker cannot be created or fails to load, the job runs on the page itself in slices of at most 8 ms, with
the grid capped at 32 a side, and the page says so ("computed on this page … because background computation is not
available"). An error that the computation itself reports is shown as an error, not retried.

## 9.4 Pages and the build

- **Two development labs.** `content/calculo-3d/` (the eight explorers, path `/calculo-3d/`) and
  `content/calculo-3d-reference/` (the six 3A.0 reference pages, moved there unchanged). Both have
  `pages.visibility: "development"`, so the build writes them only under `dev/`, with `noindex`, and leaves them out of
  the registry, sitemap, search and menus. Changing Calculo 3D's visibility to public is the one change needed to
  release it, and is not made.
- **Activities of a development lab.** A lesson with `"lab": "calculo-3d"` is built under `dev/learn/<id>/`, never in
  `/learn/`, the lesson index or the sitemap. `pages.lessonWord: "activity"` names them "guided activities" on the hub.
- **Page helpers** (`assets/kv/calc3d/explorer.js`): the view with the fallback, expression and number inputs,
  investigations, link state, chips, the condition tester, value tables, the description region. Every explorer uses
  them, so the keyboard and description behaviour is the same on all eight.

## 9.5 Learning infrastructure (`assets/kv/learn/`)

- **The lesson runtime loads a simulation by name** (`import('./sims/<name>.js')` for a name the lesson schema allows)
  instead of from a fixed list. Linearia's simulations are still in the list and load the same way as before. This
  changed the runtime file and therefore its version token in the nine Linearia lesson pages (report 10).
- **Activity progress has its own store.** A lesson that names a lab (`"lab"`) keeps its progress in
  `kv-learn:lessons:<lab>` through `labstore.js`, not in Linearia's `kv-learn`. `progress.js` is unchanged (its hash is
  pinned by a test). `exportAll`, `importAll` and `eraseAll` include these stores, so one export file still holds
  everything and "erase my progress" still erases everything.
- Nothing is sent anywhere: the stores are this browser's `localStorage`. No Firebase call, read or write, was added.

## 9.6 Verification

`tools/verify/calc3a-export.mjs` (seed 20261213) writes the engine's answers for every 3A module;
`calc3a_check.py` checks them with SymPy and mpmath and counts exact, floating-point, heuristic and unresolved results
separately; `calc3a_planted.py` makes 27 deliberate errors and confirms each is caught. All three run in CI in the
Calculo 3D verification job, beside the 3A.0 checks, which are unchanged.
