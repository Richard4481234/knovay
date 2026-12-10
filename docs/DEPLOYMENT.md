# Deployment, release checklist and rollback

All five sites deploy from their `main` branch through GitHub Pages ("pages build and deployment", branch
deploy, custom domain from `CNAME`). Nothing is built on the server: generated files are committed. Pushing any
other branch does not deploy (verified: the Milestone 1 and 1.5 branch pushes created no Pages runs or deployments).

## Branches

| Repo | Release branch | Contains |
|---|---|---|
| knovay | `knovay-2.0/milestone-1.5` | Milestone 1 (homepage, Explore, subjects, registry, search, design system) + Milestone 1.5 |
| geoproof, physica, calculo, uil | `knovay-2.0/milestone-1.5` | Milestone 1 strip change + Milestone 1.5 fixes |

`knovay-2.0/milestone-1.5` was branched from `knovay-2.0/milestone-1`, so releasing 1.5 releases both.
The homepage design proposals live on `knovay-2.0/m1.5-design-a` and `-b` (knovay only); neither is merged into
1.5 until a direction is chosen.

Rollback points on GitHub (branches, because the proxy used refused tag pushes):
`knovay-2.0/rollback-pre-2.0` in every repository, pointing at the `main` commit before any Knovay 2.0 change
(knovay a6bbffd, geoproof a6ba574, physica 696d338, calculo 50a7f4c, uil b656fe0).

## Production release checklist

Before merging (all must be true):

- [ ] Owner approval to release (and, if wanted, the chosen homepage design merged first and re-tested).
- [ ] CI green on the five `knovay-2.0/milestone-1.5` branches (Actions tab).
- [ ] Locally, with the five repositories side by side on the release branch:
      `npm ci && npm run check && npm run verify && npm test && npm run nav:check && npx playwright test`
      and `node tools/flagship/verify.mjs` — all passing.
- [ ] Staging copy reviewed (docs/STAGING.md): home, search, Explore, a subject page, each lab, Math Games, UIL,
      theme switching across sites, report dialog (test data).
- [ ] Manual accessibility checks recorded (docs/accessibility/MANUAL-CHECKS.md), at least keyboard and one screen
      reader.
- [ ] Firebase console checks done (docs/FIREBASE.md, "What to check"); the proposed rules **not** deployed unless
      reviewed and approved separately.
- [ ] AdSense decision recorded (docs/ADVERTISING.md); no AdSense setting changed without approval.
- [ ] Pull requests reviewed (diff of each repository).

Release order (each step: merge the pull request, wait for "pages build and deployment" to finish, smoke-test):

1. **knovay** first (the labs link to `/explore/`, which exists only after this): https://knovay.com/,
   /explore/?q=pendulum, /subjects/geometry/, /games/#hanoi, report dialog opens.
2. **geoproof**: hub, Law of Cosines (drag, dark mode), Platonic Solids (3-D loads from the site itself).
3. **physica**: hub, Projectile (light and dark), Orbital (ledger), Labs menu.
4. **calculo**: hub, ε–δ ("largest δ"), Riemann sums.
5. **uil**: hub, Number Sense, report dialog.
6. Send one real report from knovay.com with "TEST — release check" in the message; confirm it arrives in
   `/inbox/` and mark it done.
7. Resubmit `https://knovay.com/sitemap.xml` in Search Console.

After release, watch for a week: Search Console (coverage and Core Web Vitals), the inbox for reports, AdSense
reports for unexpected changes.

## Rollback

Prefer reverting (no history rewrite; you asked for no force pushes on production history):

```sh
# in the repository to roll back, after a pull-request merge
git checkout main && git pull
git revert -m 1 <merge-commit-sha>
git push origin main          # Pages redeploys in about a minute
```

On GitHub you can also press **Revert** on the merged pull request and merge the revert pull request.

- Roll back **labs before knovay.com** if rolling back everything (the labs' "Search all labs" link needs
  knovay.com/explore/). Rolling back only knovay.com leaves that link 404 until the labs are rolled back.
- The pre-2.0 state of each repository is the branch `knovay-2.0/rollback-pre-2.0`; a revert restores exactly
  that content because the 2.0 work was merged on top of it.
- Resetting `main` to the rollback branch (`git push --force-with-lease`) rewrites history: only as a last resort,
  and only with your explicit approval.

## Infrastructure and cost

Milestones 1 and 1.5 add no servers, accounts or paid services. GitHub Actions minutes for public repositories are
free. The optional remote staging options (docs/STAGING.md) need your approval.
