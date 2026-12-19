# 4A.0 — defects found in the testing harness itself

Milestone 3D lost two device-check runs to defects in the kit rather than in the site. Nothing tested the kit,
so nothing could have caught them. `tests/unit/device-check-kit.test.mjs` now has 26 tests, one per way the
harness has failed or could fail. Writing them found two more defects.

## Already known, from 3D, now pinned by tests

| # | Defect | Effect | Test |
|---|---|---|---|
| 1 | Activities opened under the lab's path | A1–A3 measured a 404 page | activity URLs go under `/learn/`, at `#explore` |
| 2 | Tap-detection timeout ran before the calculation timing | D3 reported 5,069 ms where the page took 53 ms | the two run together |
| 3 | Activities measured nothing | No presets and no 3D view to find | activities measured by their simulation |
| 4 | Two by-hand questions named 3C's pages | The cancellation check never ran on any 3D page | every page a question names exists in that milestone's route |
| 5 | "graphics reset: fail" for pages never drawn | A verdict where there was no evidence | hidden time is counted and the result marked invalid |

## Found in 4A.0

### A. Two kits shared one localStorage key

`dev/device-test/3d/device-check-3d.js` stored under `kv-device-check-3c1` — **the same key as the 3C kit**. It
was copied from the 3C kit and the key was never changed.

Either kit silently overwrote the other's saved results and answers on the same device. Had the 17 outstanding
3C questions ever been answered, running the 3D kit would have destroyed them.

Fixed: the 3D kit has its own key, `kv-device-check-3d1`, and still reads the old shared key when nothing has
been saved under the new one, so nothing already answered is lost. It never writes back to the old key. The
4A.0 dashboard uses a third key of its own and imports from all three.

A test now asserts that no two shipped kits declare the same key.

### B. The Canvas variant's query string landed after the fragment

The extracted `urlOf` built the Canvas URL as `…/#explore?renderer=canvas`, where the page never sees the
parameter, so a "Canvas" measurement of an activity would silently have measured the normal renderer.

Caught before it shipped, by writing the test first. Now ordered file, then query, then fragment, with a test
for each form.

### C. A flat page was treated as a 3D explorer, and reported as broken

**Found by the first physical device run, on 19 December 2026.** It reported C6 — The Jacobian and changes of
variables — as **failed on both renderers**, with no first picture.

C6 is not a 3D page. It draws two SVG frames, `#c3-dom` and `#c3-img`, and has no 3D view at all. The route
called it a 3D explorer, so the check waited thirty seconds for a frame that could never arrive, called a
working page broken, and then spent a second measurement doing the same thing again in Canvas mode.

The page itself is fine. Opened directly: 25 drawn elements in each frame, π reported exactly, `det J ≥ 0 on D
(proved exactly)`, fits the screen, seven presets, no script errors.

Three of the eighteen route pages are flat — C6, D3 and D4. D3 and D4 were flagged; C6 was missed.

Fixed in two ways, because the flag alone is the kind of thing that drifts:

- **The runner detects it.** Whether a page has a 3D view is read off the page once it has loaded, not taken
  from the route, so a wrong flag can no longer turn a working page into a failure. The same detection decides
  whether to turn the view and whether to test a graphics reset.
- **The Canvas pass is added only where there is a view to switch**, after the page has been measured once,
  instead of being guessed from the route beforehand.
- **A test pins the route against the pages**: every entry marked flat must have no 3D view in its source, and
  every other explorer must have one. Reverting C6's flag makes it fail with the reason.

## A related reporting weakness, also fixed

`Checker.unresolved` in `tools/verify/kvcheck.py` counted unresolved cases and discarded which ones they were.
The report could say `unresolved divergence face: 2` without naming either, and a count cannot be investigated
or tracked between runs. The checker now keeps each case's detail and prints every one by name. That is how the
eight cases in `04-unresolved-cases.md` were identified.
