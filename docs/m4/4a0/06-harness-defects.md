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

## A related reporting weakness, also fixed

`Checker.unresolved` in `tools/verify/kvcheck.py` counted unresolved cases and discarded which ones they were.
The report could say `unresolved divergence face: 2` without naming either, and a count cannot be investigated
or tracked between runs. The checker now keeps each case's detail and prints every one by name. That is how the
eight cases in `04-unresolved-cases.md` were identified.
