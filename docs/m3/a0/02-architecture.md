# 2. The shared engine after Milestone 3A.0

![Knovay’s shared engine after Milestone 3A.0: pages at the top use the 3D view, the mathematics engine and the learning infrastructure; the 3D view has three drawing backends over vendored libraries; the build, the independent verification and the tests sit below.](architecture.svg)

(`architecture.svg`, drawn by `architecture-diagram.py`; `architecture.png` is the same picture.)

## 2.1 Layers and their contracts

**Pages** use three shared layers and nothing else. A future Calculo, Linearia or Physica page that needs 3D or
symbolic mathematics imports the same modules; nothing in them is specific to Calculo.

**The 3D view (`assets/kv/view3d/`).**
- `createView3d(element, { bounds, label, describe, backend, camera })` returns a view with `set(id, mesh,
  { pickable })`, `remove`, `labels`, `handles`, `setCamera`, `on('pick' | 'camera' | 'render' | 'backend')`,
  `describe`, `project`, `pick`, `renderNow`, `useBackend`, `destroy`, `info`, `stats`.
- Meshes come from `meshes.js`: `gridSurface`, `patch`, `tubes`, `arrows`, `segments`, `polylines`, `axesAndFloor`.
- A backend implements five functions: `add(id, mesh)`, `remove(id)`, `render(viewMatrix, order)`,
  `resize(w, h, dpr)`, `dispose()`. OGL, three.js and Canvas 2D each do this in about 50 lines of code. Replacing the
  library means writing one such file.
- The core owns the camera (same conventions as Linearia's SVG view), input, text, picking, scheduling, context-loss
  recovery and the fallback.

**The mathematics engine (`assets/kv/calc/`).**
- `sym.fromText(src, variables)` gives `{ expr, conditions, tree }`.
- `sym.derivative`, `gradient` and `hessian` work on it; `sym.compileFloat` gives a fast evaluator that returns NaN
  outside the domain.
- `evaluate.valueAt(F, point)` returns a result of one of the six kinds in `result.js`. `describe(result)` is the only
  way a page turns one into words.
- `sample.js` makes surfaces, contours, curves and fields. A cell or chord is drawn only if the expression's domain
  conditions provably hold on all of it (`enclose.js`, interval enclosures); without conditions it is tested by
  sampling, which can miss features narrower than its spacing. Report 13 has the details and limits.
- `enclose.js` bounds an expression's values over a box (interval arithmetic) and decides whether its domain
  conditions hold there: inside, meets the excluded set, or unresolved.
- `quad.js` integrates with an error estimate and gives exact power integrals.
- `curves.js` gives speed, curvature, torsion, the frame and length (estimate plus guaranteed lower bound).
- `link.js` reads shared links as untrusted input.

**Learning infrastructure (`assets/kv/learn/`).**
- `progress.js`, unchanged, keeps lessons and Linearia.
- `labstore.js` keeps each newer lab. `exportAll`, `importAll` and `eraseAll` cover both in one file format.
- `expr.js` is the one expression reader for lessons and for the engine.

**Build.** `content/<lab>/lab.json` declares a lab; one set of templates makes every lab's pages. `pages.visibility`
decides whether a lab is part of the site or only generated under `dev/`.

**Verification.**
- `calc3a0-export.mjs` writes the engine's answers on seeded cases.
- `calc3a0_check.py` checks them with SymPy and mpmath.
- `calc3a0_planted.py` proves the checker catches errors.
- `kvcheck.py` is the shared bookkeeping for future checks.

## 2.2 What changed from the proposal (`../02-architecture.md`)

| Proposal | Built | Why |
|---|---|---|
| Raise the progress cap inside `kv-learn` (format 1) | A separate store per newer lab; `kv-learn` untouched | Safer: nothing every published page reads is rewritten, rollback loses nothing (report 9) |
| `poly.js`, `ode.js`, `newton.js`, `geometry.js` | Not yet; `curves.js` and `quad.js` cover what 3A.0's reference pages need | The brief limits 3A.0 to groundwork; the rest are 3A and 3B work |
| `view3d` with WebGL, SVG overlay, Canvas fallback | As proposed, with both WebGL libraries behind it | Validation needed both (report 3) |
| Calculo 3D hosted at `knovay.com/calculo-3d/` | The lab is declared with that path; in 3A.0 it is generated only under `dev/calculo-3d/` | Not to be published in 3A.0 |
