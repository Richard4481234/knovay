# Knovay 2.2.1: About page maintenance release record

**Status: released to production on 2026-12-13 (UTC), with your approval of 12 December 2026.**

- Production is now knovay `f0c7d55`. The previous production was `bdd0fd3` (Knovay 2.2).
- This release contains only the two About maintenance commits. No Calculo 3D file, no development page and no
  Milestone 3A code went out.

## What was released

| Commit | Change |
|---|---|
| `0414213` | The About page's architecture diagram is now generated from the product list. It shows all six labs, the content registry, knovay.com and optional Firebase. It is a focusable, labelled region that scrolls sideways on narrow screens. The accessibility browser test now covers `/about/` and `/about/technology/` at every screen size. |
| `0b4587c` | The 13 equations on the technology page are focusable groups. Each has the label "Equation (scrolls sideways on narrow screens)", so keyboard users can scroll the ones that overflow. |
| `f0c7d55` | A `--no-ff` merge of `knovay-2.3/about-maintenance` onto `bdd0fd3`. It changes 7 files: `about/index.html`, `about/technology/index.html`, `assets/kv/about.css`, `content/about.html`, `content/technology.html`, `tests/e2e/a11y.spec.mjs` and `tools/build.mjs`. |

Nothing about ads, analytics, accounts, Firestore, DNS, licences, attribution or the Proposal C design changed. The
About page is still `noindex`, as it was in 2.2; its wording still awaits your approval.

## Checks before release

| Check | Result |
|---|---|
| Production unchanged before release | The live files hashed equal to `bdd0fd3`. The last Pages deployment was `bdd0fd3`. |
| `npm run build` | No changes. The built files in the commit are up to date. |
| `npm test` | 174 of 174 passed. |
| `npm run check`, `npm run verify` | Registry valid, 0 warnings. Generated files are up to date. |
| Secrets scan | 597 files, 0 findings. |
| Navigation check | 185 pages, 0 problems. |
| `npm run release:check` | 0 problems. |
| CI on the candidate (all four jobs) | Passed: run 49048074966. |
| Full browser suite, run locally | 332 passed and 1 failed. The failure was `[tablet] staging.spec.mjs:75`, `EADDRINUSE 127.0.0.1:18471`: two parallel workers tried to use the same port. All 20 staging tests then passed when run on their own. This known flake is unrelated to the About change; the fix (a port per worker) is on the 3A.0 branch and will reach main with a later release. |
| Calculo 3D excluded | No path under `content/calculo-3d`, `assets/kv/calc3d`, `assets/kv/view3d` or `dev/` changed. |

## Deployment

- `main` was fast-forwarded from `bdd0fd3` to `f0c7d55`. There was no force push, and no history was rewritten.
- GitHub Pages deployment: run 49048771564, success, 2026-12-13T01:00:57Z.

## Checks on the live site after release

All checks ran in the built-in browser against https://knovay.com, with caching bypassed.

| File | Live SHA-256 (first 16 hex digits) | Expected at `f0c7d55` |
|---|---|---|
| `/about/index.html` | `74b4b1b56fc49bc3` | same (was `a7d7e406c69ac5b7`) |
| `/about/technology/index.html` | `7f7531531321fad1` | same (was `76a09a2bd79468be`) |
| `/assets/kv/about.css` | `ee7ed4a480fb0e24` | same (was `99917aaa8ef98d2d`) |
| `/index.html` | `21e49161ff473b74` | same, unchanged |
| `/linear-algebra/index.html` | `efb3efe63e30171f` | same, unchanged |
| `/sitemap.xml` | `39b51531f4ccdc3a` | same, unchanged |
| `/robots.txt` | `4aae23676735332a` | same, unchanged |

- **About page at 375 px:**
  - The diagram names all six labs (GeoProof, Physica, Calculo, Linearia, Math Games, UIL Practice), the content
    registry and Firebase (optional).
  - Tab reaches the diagram, which shows the 3 px gold focus ring. It scrolls sideways inside its frame, and the page
    itself is not wider than the screen.
  - The page is `noindex` and has no ad code.
- **Technology page at 375 px:** all 13 equations are focusable groups with a label. 10 of them scroll sideways at
  that width, and the page is not wider than the screen. There is no ad code.
- **Development and internal files are not served:**
  - `/dev/calculo-3d/` returns 404.
  - `/docs/m3/README.md` returns 404.
- **Accessibility scan:** axe was not run against the live pages, because the site's CSP does not allow injecting
  it. Instead, the live files were shown above to be byte-identical to the commit. The CI accessibility job scanned
  that commit at every screen size, including `/about/` and `/about/technology/`, and passed with 0 serious or
  critical findings.

## Rollback

If anything is wrong, run:

```
git revert -m 1 f0c7d55
git push origin main
```

Then confirm that the next `pages-build-deployment` run succeeds. Hash the live `/about/index.html` and check that it
is `a7d7e406c69ac5b7`, the `bdd0fd3` version. Reverting removes only the two About commits; nothing else depends on
them.

## Tag (owner-side)

This session cannot push tags. To tag the release yourself:

```
git fetch origin
git tag -a knovay-2.2.1 f0c7d55 -m "Knovay 2.2.1: About page maintenance"
git push origin knovay-2.2.1
```

The earlier tags still waiting are listed in `docs/m3/a0/15-owner-tag-commands.md` on the 3A.0 branch.

## Where this record lives

This record is on `knovay-2.3/release-candidate`, in the commit after `f0c7d55`. It was deliberately not pushed to
`main`, so that production stays exactly at the released commit. It will reach `main` with the next approved release.
