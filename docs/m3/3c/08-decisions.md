# 8. Decisions for you

Nothing below has been done. Each item needs your answer.

## 1. The Calculo 3D introduction (changed text you had approved)

The hub's introduction and the subject page's introduction (`lab.json` `intro`, `data/curation.json`) are texts you
approved for the 3A + 3B beta. With multiple integrals added they would be wrong. On this branch they read:

| | Text |
|---|---|
| Approved (live) | Explore multivariable calculus through interactive 3D visualizations, mathematical experiments, and guided activities. The current public beta covers three-dimensional geometry, space curves, partial derivatives, gradients, and optimization. Multiple integrals and vector calculus are planned for future releases. |
| On the branch | Explore multivariable calculus through interactive 3D visualizations, mathematical experiments, and guided activities. The current public beta covers three-dimensional geometry, space curves, partial derivatives, gradients, optimization, and multiple integrals. Vector calculus is planned for a future release. |

The hub's note and last fact changed in the same way ("these twenty-two explorers cover … multiple integrals. Vector
calculus is planned and not available yet"; "Public beta: vector calculus comes later").

**Decide:** approve this wording, or give another.

## 2. C6 and the "flagship" label

The proposal calls C6 the flagship of 3C. On the hub, a flagship explorer gets a badge and the line "New here? Start
with a flagship". C6 is intermediate and assumes B4's Jacobian, so pointing newcomers to it would mislead. On this branch
C6 is **not** marked as a flagship (commit messages still say "flagship", after the proposal).

**Decide:** leave C6 unmarked (recommended), or mark it.

## 3. The Linearia link (§9.11 of the proposal)

C6 already links to Linearia's *Determinants and volume* for linear maps. The link back is a one-line change to a
published Linearia page. It is prepared as `docs/m3/3c/linearia-link.patch` and **not applied**. It adds, at the end of
the "Why it works" section:

> **Beyond linear maps.** A map that is not linear stretches each small square by the determinant of its Jacobian
> matrix, its best linear approximation at that point: see *The Jacobian and changes of variables* in Calculo 3D.

**Decide:** apply it with the release, change it, or leave Linearia unchanged.

## 4. The rule used for estimates (a departure from the proposal's wording)

The proposal described the estimate as the difference between Gauss and Kronrod rules, through iterated
one-dimensional quadrature. The engine uses a cubature rule over the whole region (Genz–Malik, degree 7 with an
embedded degree 5) instead, for the reasons in `02-mathematics.md` §2.6. The labels, their wording and the checks are
the proposal's.

**Decide:** accept the departure, or ask for iterated quadrature.

## 5. Performance figures outside the 3B.1 targets

After the work moved into the worker (`04-performance-report.md`), the remaining figures above 3B.1's levels are listed
in §4.5 of that report. None blocks the page while an integral is computed.

**Decide:** accept them, as you accepted 3B.1's exceptions, or ask for more work on them first.

## 6. A physical-device check

The 3C pages have been measured only in this workspace's headless Chrome. 3B's device test
(`docs/m3/3b1/06-device-testing.md`, artifact d26e1b53…) could be repeated for C1–C7 before the release.

**Decide:** test on your devices first (recommended for C4 and C5, the slowest), or release without.

## 7. Merging and deploying

Releasing 3C means merging `knovay-3/3c-integrals` into `main`. GitHub Pages then publishes the seven explorers, the
two activities and the new hub group at once.

- Rollback: `git revert -m 1 <merge commit>` on `main`, as for 3A and 3B.
- The release checklist of 3B.1 (`docs/m3/3b1/10-release-checklist.md`) applies, with the 3C checks added:
  `npm run verify:calc3c` passes, and `tests/e2e/calc3d-3c.spec.mjs` passes in CI. Both already pass on the branch
  (CI run 49253542824); CI now runs the 3C verification on every push.

**Decide:** approve the merge and deployment when you are ready. Nothing will be merged or deployed before you say so.
