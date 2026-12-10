# Continuous integration

GitHub Actions runs on every pull request, on pushes to `knovay-2.0/**` development branches, and on demand.
It only reads and tests. It never deploys: GitHub Pages still publishes `main` through its own
"pages build and deployment" workflow, which these files do not touch, and the token is `contents: read`.

## knovay (`.github/workflows/ci.yml`)

| Job | Checks |
|---|---|
| Registry, unit, navigation, secrets, dependencies | `npm run check` (registry validation: ids, duplicates, subjects, levels, URLs, thumbnails, curation references); `npm run verify` (generated pages, Explore, subject pages, sitemap and homepage regions are up to date); `npm test` (search, math, registry, content and metadata, links in generated pages, feedback validation, shared-nav logic, analytics schema, secret scanner); `npm run nav:check` (185 lab pages and 5 lab switchers); secret scan of all five repositories; `npm audit --audit-level=high` |
| Browser, accessibility, links, CSP, feedback | Playwright on desktop, tablet and phone: navigation and deep links across the five sites, search, axe audits (light and dark), keyboard focus, Content Security Policy, feedback reliability (mock and real SDK), analytics privacy, staging copy, visual snapshots |
| Proposed Firestore rules (emulator only) | `tests/rules` against the Firestore emulator with project id `demo-knovay` (cannot reach production) |

## Lab repositories (`geoproof`, `physica`, `calculo`, `uil`)

One job: checks out the lab (the pull request), then clones the other four repositories next to it, the
same-named branch when it exists, otherwise `main`, so a change spanning several repositories is tested
together. Runs the lab's own strip checker, `nav:check`, a secret scan of the lab, the registry checks and the
full Playwright suite from the knovay checkout.

## Cross-repository checkouts

All five repositories are public, so the read-only `GITHUB_TOKEN` (or no token) can clone them. If any becomes
private, create a fine-grained personal access token with **read-only Contents** access to the five
repositories, store it as a repository secret (for example `KNOVAY_READ_TOKEN`) and pass it to the clone
step; do not widen the workflow `permissions`.

## Dependencies

- Dependabot (`.github/dependabot.yml`) opens weekly pull requests for npm tooling and GitHub Actions.
- The Firebase SDK is not a dependency of the site; the real-SDK test installs the exact CDN version into
  `.cache/` (`npm run test:sdk-setup`), because its Node-only dependencies carry advisories that do not apply
  to the browser build served from gstatic.
- Actions are pinned to major versions (`@v4`). Pinning to commit SHAs is a further hardening step.

## Results of the first runs (Milestone 1.5 branch)

- First push: the checks job failed on the secret scanner flagging a sample string in its own test, and the
  browser job failed because the new Content Security Policy blocked the inline axe injection in
  `a11y.spec.mjs`. Both were fixed in the next commit (the test now builds its sample at run time; the axe
  audit bypasses CSP, while `csp.spec.mjs` tests the policy without any bypass).
- Second push (`554c25b`): all three jobs passed: unit 71/71, browser 134 passed / 97 skipped / 0 failed,
  rules 5/5 on the emulator.
- Lab repositories ran before the knovay fix and failed on the same CSP issue; they are re-run by the next push.
