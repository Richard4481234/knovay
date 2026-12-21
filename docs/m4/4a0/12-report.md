# Milestone 4A.0 final hardening — the report

Branch `knovay-4/4a0-hardening`, pushed. **Nothing merged, nothing deployed.** Production serves Knovay 2.5
(`a78f208`) unchanged, and the `knovay-2.5` tag is untouched.

## Branch and commits

| | |
|---|---|
| Branch | `knovay-4/4a0-hardening`, on GitHub |
| Cut from | `main` at `0880e27`, which is what production serves |
| Checkpoint pushed | `e7059d6` — the eight commits approved in the 4A.0 review, unchanged |
| Rollback reference | tag `knovay-2.5` → `a78f208`, unchanged |
| Privacy scan before pushing | no credentials, paths, emails, IP addresses, device models or personal details in the branch diff; `scan:secrets` clean. The only device description anywhere is "one Windows laptop with a real GPU" |

## 1. Responsiveness: before and after

Measured on the same machine, same build, same conditions: load D6, set the surface to `sin(60*u)*cos(60*v)`,
wait 500 ms, then replace it with the trivial surface `u`, and time until the page is no longer calculating.
Three runs each.

| | Before | After |
|---|---|---|
| Superseding a heavy calculation | **29,700 ms** | **1,237 ms** (1,215 / 1,237 / 1,266) |
| The trivial calculation alone, from idle | — | 769 ms (749 / 769 / 787) |
| **Detach overhead** (supersede − trivial alone) | ≈ 28,900 ms | **468 ms** |

The authorization's target was to cancel or detach from obsolete work within 500 ms, not to finish the
mathematics within 500 ms. **468 ms**, inside it. Overall the wait is **24 times shorter**.

**These figures do not describe a phone.** They come from a browser rendering in software on a shared machine
and are reported as a before-and-after under identical conditions, which is what they are good for.

No tolerance was weakened and no budget was raised. The mathematics is untouched: `verify:calc3d` returns
identical figures.

## What changed

**`jobs.js`** — latest-request-wins, with four mechanisms:

- **Coalescing.** Requests made while something is running are merged over a 50 ms window. A request on an
  idle runner starts after the current tick instead, so a burst made in one go still collapses to one
  calculation but a single change is not charged the window.
- **Cooperative stop.** A superseding request asks the worker to stop. A worker that can answer frees itself
  and the next calculation runs on the same worker, with nothing terminated.
- **A deadline.** A worker that cannot answer — one inside a single numerical step — is terminated after
  120 ms and replaced. Measured: starting a fresh worker costs about 100 ms, so waiting longer buys nothing.
- **Two brakes on churn.** A job younger than 500 ms is waited out rather than terminated, because a short one
  finishes sooner than a replacement could start; and a worker is replaced at most once per 800 ms however
  long interaction continues.

**The workers** — `vector-worker.js` and `integral-worker.js` now yield to the event loop every 50 ms, so a
stop request can be read mid-calculation. The same generator, the same steps, in the same order: no
mathematical change.

**The pages** — while a calculation runs, the readouts still hold the previous settings' numbers, so they are
dimmed and labelled "(previous settings)". The 3D view is deliberately left in place: blanking it on every
change makes the page worse to use.

**Five states** — `pending`, `calculating`, `cancelled`, `completed`, `failed`, reported through `onState`.

## 2. Worker cancellation regression results

**21 unit tests** (`tests/unit/jobs-lifecycle.test.mjs`) with a stub worker, and **15 browser tests**
(`tests/e2e/worker-lifecycle.spec.mjs`) against the real thing.

| Required case | Covered by |
|---|---|
| Heavy superseded by simple, incl. the 29.7 s reproduction | both; the browser test fails above 10 s |
| Rapid consecutive parameter changes | sustained-change test, driven from inside the page |
| Repeated cancellation | both |
| Worker termination and recreation | both, via `spawns` / `terminations` |
| A cancelled job returning a result | unit: a result and an error delivered after cancelling are ignored |
| Switching between presets | browser |
| Navigating away during computation | browser, both leaving and returning |
| Worker initialization failure | unit: construction throws, and no `Worker` at all — both fall back to the page |
| Memory and resource cleanup | browser: workers balanced, heap growth bounded over five supersedes |
| Every explorer sharing `jobs.js` | six pages across intkit and vectorkit |

### Three findings from writing them

1. **My change broke the Lagrange page, and the existing suite caught it.** `opt-worker.js` read the stop
   request as a job, computed on `undefined`, threw, and posted an error that cleared the real job — leaving
   the page saying "Calculating…" for ever. `opt-worker.js` and `map-worker.js` now ignore the request.
   `contour-worker.js` and `level-worker.js` are not reached through `jobRunner` and were left alone. A new
   test reads the source of every worker behind `jobRunner` and fails if one lacks the guard; removing the
   guard again makes it fail.
2. **A test that could not fail was deleted.** A tight-burst test passed with every protection stripped out of
   the runner, because the original runner already merged tight bursts by replacing the waiting request. It
   asserted something never at risk. The file says why, where the test used to be.
3. **The first rapid-change test was worthless too.** Driving changes through Playwright puts hundreds of
   milliseconds between them, which is not rapid interaction; it passed unprotected. Driven from inside the
   page it fails as it should: **14 workers for 16 supersedes** with the protections off, against a bound of 5
   with them on.

## 3. Exact surface integration

**Feasible, demonstrated, and deferred.** Full write-up in `10-exact-surface-integration.md`.

The existing exact engine already integrates a polynomial in one length variable and in the sine and cosine of
one angle over a rectangle — that is how 3C's polar integrals are exact. The cone's flux integrand is exactly
that shape. Run through the unmodified `parseRegion` + `integrate`:

| Case | Result | Time | Reference |
|---|---|---|---|
| cone, F = (x², y², z²) | **exact, π/2** | 6 ms | π/2 |
| cone, F = (xy, yz, zx) | **exact, −π/4** | 2 ms | −π/4 |

The first numerical example stayed unresolved after 4.9 seconds at the default budget and 207.9 seconds at 20 times that budget. Outside the family nothing is claimed: `exp(r)`
falls back to an estimate, `1/r` comes back unresolved.

Deferred because it needs an exact entry point that does not borrow a coordinate system's Jacobian, and
because it would turn `approx` into `exact` across every surface integral in a lab that is live in public
beta — which needs its own verification pass and its own planted errors. The authorization permits documenting
and deferring when it does not fit cleanly; it does not, and the deferral now rests on a working demonstration
rather than a guess.

## 4. The reconciled unresolved-case report

Full per-case documentation in `04-unresolved-cases.md`. In summary:

**The signs are reconciled.** Both sets were right and differed by orientation, which was not labelled. The
parameterization normal of the cone's slanting side points inward, so the face is `reversed` and the outward
flux is the negative of the parameterization integral: **+π/2 and −π/4 parameterization, −π/2 and +π/4
outward**. The outward values are confirmed independently by the divergence theorem (∭ div F over the solid,
minus the top disc), not by the same parameterization again. The engine reports the outward values and is
right in both magnitude and sign.

**A claim of mine is withdrawn.** The earlier report said there is "no budget at which this resolves". What
was measured is four budgets up to 20× the default, all unresolved, taking up to 208 s. Whether some larger
finite budget would succeed was never established. The claim is gone and the measurements stand in its place.

Each of the eight cases now records its exact input, parameterization and region, orientation, independent
reference, computed approximation, why confirmation fails, whether exact computation is supported, and whether
a learner sees it. **None of the eight is a mathematical error**: two are correct mathematics reported
correctly, two are a stated scope limit (no logarithms in the exact arithmetic), and four are the engine
declining to publish an estimate it has not confirmed — an estimate that matches an independent reference to
every digit it prints.

## 5. The verification infrastructure is preserved

The visual regression tests, their planted-defect checks, the Canvas mesh test and the surface-colour test are
all kept unchanged. `11-what-each-check-measures.md` records which checks look at drawn pixels (three of
thirty-two), which inspect geometry or application state, which are loose timing floors, and which are a
person's judgement that nothing automated replaces. The performance suite cannot silently skip a cancellation
check: a page that offers no cancellable calculation now fails instead of being skipped.

## 6. Full regression results

| Suite | Before 4A.0 | Now |
|---|---|---|
| `npm run check` | 312 items, 0 warnings | **unchanged** |
| `npm test` | 353 passed | **399 passed, 0 failed** |
| `npm run test:e2e` | 736 passed | **906 passed, 0 failed** |
| `npm run verify:calc3d` | 5,865 exact / 890 float / 0 fail / 63 of 63 planted | **unchanged** |
| `npm run scan:secrets` | 0 | **0** |
| `npm run release:check` | 0 problems | **0 problems** |

## 7. Human testing status

**Unchanged, and still entirely outstanding.** The dashboard was not touched, as instructed.

| Item | Count | State |
|---|---|---|
| Physical-phone benchmarks | 18 pages | **untested** |
| Tablet benchmarks | 18 pages | **untested** |
| By-hand questions (3C 17, 3D 21) | 38 | **untested** |
| Mathematical review steps | 51 | **untested** |
| Screen-reader items | 8 | **untested** |
| Production Firestore rules | — | **not supplied** |

Nothing was marked passed, no tester was invented, and no physical-device measurement was fabricated. The only
physical-device evidence for Calculo 3D remains one Windows laptop, from 3D.

## Remaining limitations

- **No phone or tablet has ever been measured.** The responsiveness improvement above was measured in a
  sandbox; what it feels like on a phone is unknown.
- 38 questions, 51 worksheet steps and 8 screen-reader items are untested — not failed.
- Production Firestore rules have never been seen; production data security is not verified.
- Four verification cases remain unresolved, with the engine's estimate independently confirmed to be right.
- Surface integrals are still numerical. The exact path is demonstrated, not built.
- A superseded calculation still costs ~470 ms to detach from, and a terminated worker's partial work is
  discarded rather than reused.
- `contour-worker.js` and `level-worker.js` do not guard against the stop request. They are not reached
  through `jobRunner`, so they cannot receive it; if either is ever put behind the runner, the new test fails.
- Local browser figures used Playwright 1.66 against the sandbox's pinned Chromium, because
  `cdn.playwright.dev` is outside this environment's allowlist. CI downloads the correct browsers.

## What I need from you

- Run the dashboard on a phone and send me the JSON.
- Answer what you can of the 38 questions and the 51 worksheet steps.
- Send the production Firestore rules, per `05-firestore-rules-how-to-send.md`.
- Then approve or reject this package. **4A.1 stays dormant until you authorize it separately**, and nothing
  merges or deploys without your explicit word.

## Added after this report, 19 December

Four things, recorded here so that the report you review is the current one. The last is a defect in this
package's own work, found after the report was written.

- **The device evidence was described wrongly, and is corrected.** `07-human-testing-status.md` and
  `13-first-device-run.md` had called the dashboard's first run "a Windows desktop" and a second machine. The
  exports do not support that: every result so far reports the same laptop configuration. Both files say what
  was wrong. The statement in section 7 above, one Windows laptop, was right and stands.
- **Two more checks in the performance suite could have skipped without saying so.** The rapid-taps check
  skipped if a page offered fewer than two examples, and the main-thread check skipped if D6's surface field
  was missing. Neither was skipping: both ran and passed. But either would have gone quiet, instead of failing,
  on exactly the breakage it exists to notice. Both now fail. Proved by renaming the examples and the field:
  four tests fail with the reason, where before they would have reported nothing. Section 5's statement about
  cancellation checks was true as written; this closes the same gap for the other two.
- **The Calculo 3D verification job's time limit in CI is raised from 30 minutes to 45.** The job took
  16.5 minutes on one run and 28.5 on the next, with every step slower by the same factor on a slower runner.
  Nothing about the verification changed between them. At 30, a correct branch was ninety seconds from failing
  for running out of time. No check is weakened by this.
- **The "previous settings" mark was too faint to read, and is fixed.** "What changed" above says the readouts
  are dimmed while a calculation runs. They were dimmed with opacity, and for as long as a calculation ran,
  every readout on the vector-calculus pages stood at **2.8:1** against the page in the light theme and
  **4.1:1** in the dark one. Text needs 4.5:1. The accessibility scans never saw it, because they look at a
  page once it has settled. It was found when one of them happened to run during a calculation, on a loaded
  machine, and failed.

  The mark now uses the design system's tertiary text colour and italics, with no opacity, and it replaces the
  85% fade those readouts already had while the page is busy: **5.4:1** in light and **7.4:1** in dark. New
  tests scan the pages in that state on purpose: during a real calculation on two pages, in both themes, on
  desktop and phone, and with the mark set on all eight pages. With the old rule put back, all of them fail,
  and report those ratios.

  This was on the branch only. Production has never had the mark, so no visitor met it.

With these, the suites stand at 401 unit tests and 917 browser tests passing.
