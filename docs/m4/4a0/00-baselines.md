# 4A.0 — baselines, heads and the rollback reference

Recorded before any change, on branch `knovay-4/4a0-hardening`, cut from `origin/main` at `0880e27`.

## Heads

| What | Commit | Notes |
|---|---|---|
| Production (what GitHub Pages serves) | `0880e27` | Deployment succeeded 2026-12-17 20:25 UTC |
| `origin/main` | `0880e27` | Identical to production: nothing unpublished |
| Knovay 2.5 (the released state) | `a78f208` | Tag `knovay-2.5`, on GitHub |
| This branch at its start | `0880e27` | `knovay-4/4a0-hardening` |

The six commits between `a78f208` and `0880e27` are the CHANGELOG entry, the release-tag notes, and six
dependency bumps (five GitHub Actions majors and `@playwright/test` 1.63 → 1.66). **No published file differs
between `a78f208` and `0880e27`**, so production serves the 2.5 release byte for byte.

## The rollback reference

`knovay-2.5` → `a78f208bf47afc2606b16c05c83f85cc6de538dc`, an annotated tag now on GitHub. This is a stronger
reference than 3D had: a tag cannot be lost to a branch moving. The rollback procedure in
`docs/m3/3d/19-rollback.md` is unchanged and still correct; it may now name the tag instead of the hash.

## Baseline suites

All run on this branch at `0880e27`, before any 4A.0 change. Every number matches the figures recorded at the
2.5 release: **no drift**.

| Suite | Result |
|---|---|
| `npm run check` | registry ok, 312 items, 283 counted, **0 warnings**; 43 lab explorers; 22 lessons |
| `npm test` (unit + content) | **353 passed, 0 failed, 0 skipped** |
| `npm run verify:calc3d` | **5,865 exact, 890 floating-point, 0 heuristic, 8 unresolved, 0 failures**; **63 of 63** planted errors caught |
| `npm run test:e2e` | **736 passed, 0 failed**, 689 skipped (the per-viewport skips) |
| `npm run scan:secrets` | 1,069 files, **0 possible secrets** |

### The eight unresolved cases, by kind

`verify:calc3d` reports eight results the engine declines to decide. The authorization asked about "the two
unresolved divergence-theorem cases"; the actual breakdown is **four** divergence-related, in two distinct
categories, plus four others:

| Kind | Count |
|---|---|
| unresolved divergence boundary side | 2 |
| unresolved divergence face | 2 |
| unresolved potential not found | 2 |
| unresolved antiderivative | 1 |
| unresolved green area | 1 |

Investigated in `04-unresolved-cases.md`. None is a failure: each is the engine reporting that it cannot
stand behind a number, which is the designed behaviour.

## Playwright note

The browser suite ran on `@playwright/test` 1.66 against the sandbox's pinned Chromium (revision 1243) rather
than 1.66's own (1259), because `cdn.playwright.dev` is outside this environment's network allowlist. CI
downloads the correct browsers and ran all five jobs green on this commit. Local browser numbers in this
milestone carry that caveat; CI is the authority.
