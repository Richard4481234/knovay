# Deployment, release checklist and rollback

Updated for Milestone 1.6. All five sites deploy from their `main` branch through GitHub Pages ("pages build and
deployment", branch deploy, custom domain from `CNAME`). Nothing is built on the server: generated files are
committed. Pushing any other branch does not deploy (checked again in 1.6: the branch pushes created no Pages runs).

## Branches

| Repo | Release candidate | Contains | `main` today (production) |
|---|---|---|---|
| knovay | `knovay-2.0/milestone-1.6` | M1 + M1.5 + M1.6 (Proposal C homepage and header, About and technology pages, accessibility fixes, Firebase checklist and tests, ad-free candidate commit) | `a6bbffd` |
| geoproof | `knovay-2.0/milestone-1.6` | M1 strip + M1.5 fixes + M1.6 ad-free hub commit | `a6ba574` |
| physica | `knovay-2.0/milestone-1.6` | M1 strip + M1.5 fixes + M1.6 black-hole and pendulum/orbital clarifications + ad-free hub commit | `696d338` |
| calculo | `knovay-2.0/milestone-1.6` | M1 strip + M1.5 fixes + M1.6 ε–δ/Taylor wording + ad-free hub commit | `50a7f4c` |
| uil | `knovay-2.0/milestone-1.6` | M1.5 changes + M1.6 layout-shift fix | `b656fe0` |

Each 1.6 branch was created from the final 1.5 commit, so releasing 1.6 releases 1 and 1.5 as well; `main` is an
ancestor of every 1.6 branch (no conflicts). Preserved, unchanged: `knovay-2.0/milestone-1`, `knovay-2.0/milestone-1.5`,
`knovay-2.0/m1.5-design-a`, `knovay-2.0/m1.5-design-b` (knovay), and the rollback branch below. The 1.5 draft pull
requests are superseded by the 1.6 ones and were left open as drafts, not merged.

Rollback points (branches, because the proxy refused tag pushes): `knovay-2.0/rollback-pre-2.0` in every repository,
pointing at the production `main` commit listed above.

### The advertising decision is a separate commit

The ad-free candidate is one commit per repository, so either decision can be released:

| Repo | Ad-free commit | To keep ads instead (before merging) |
|---|---|---|
| knovay | "Ad-free candidate: privacy page …" (`e5fd12d`) | `git apply docs/m1.6/restore-ads-privacy.patch` (the revert of `e5fd12d`, already reconciled with the later privacy-table correction, so it applies cleanly; `npm test` checks that it still does), update the "Last updated" date, then set `"ads": true` under `site` in `data/curation.json`, `npm run build`, commit |
| geoproof, physica, calculo | "Ad-free candidate: hub page …" | `git revert <that commit>` |

The exact commit hashes are in the Milestone 1.6 report.

## Merge strategy

Merge each pull request with **"Create a merge commit"** (not squash, not rebase). That keeps the milestone commits
for later investigation, and makes every release one commit on `main` that can be reverted with
`git revert -m 1 <merge commit>`.

## Production release checklist

Before merging (all must be true):

- [ ] Your explicit approval to merge and deploy Knovay 2.0.
- [ ] Advertising decision made, and the ad-free commits kept or reverted accordingly (above).
- [ ] About page: either the wording approved (`site.aboutPublished: true`, approved text in `content/about.html`,
      `npm run build`), or accepted as it stands in the candidate (no personal details, `noindex`).
- [ ] CI green on all five `knovay-2.0/milestone-1.6` branches and on the pull requests.
- [ ] Locally, with the five repositories side by side on the release branch:
      `npm ci && npm run check && npm run verify && npm test && npm run nav:check && npx playwright test`
      and `node tools/flagship/verify.mjs`, all passing.
- [ ] Staging copy reviewed (docs/STAGING.md): homepage at phone and desktop size, Labs menu, search, Explore, a subject
      page, About and technology pages, each lab, Math Games, UIL Number Sense, theme switching, report dialog.
- [ ] Manual accessibility checklist in `docs/m1.6/accessibility.md`, at least keyboard and one screen reader.
- [ ] Firestore rules: **not part of this release.** Production rules stay unchanged until you approve a merged
      candidate (`docs/m1.6/firebase-owner-checklist.md`).
- [x] UIL Practice generator: `build_web.py` is not in any repository. The layout-shift changes live in the generated
      files; after any regeneration run `node tools/uil/postgen.mjs ../uil` (CI fails until it is run). Procedure and
      porting notes: `docs/m1.6/uil-cls.md`.

Release order (each step: merge, wait for "pages build and deployment", smoke-test):

1. **knovay** first (the labs link to `/explore/`): homepage at phone and desktop size, Labs menu, /explore/?q=pendulum,
   /subjects/geometry/, /about/technology/, /games/#hanoi, report dialog opens, feedback box opens from /#feedback.
2. **geoproof**: hub (no ad slot if ad-free), Law of Cosines (drag, dark mode), Morley, Platonic Solids.
3. **physica**: hub, Projectile, Orbital, Black Hole ("What is exact and what is drawn"), Labs menu.
4. **calculo**: hub, ε–δ ("Largest δ found"), Taylor (hint on the radius), Riemann sums.
5. **uil**: hub (cards present at once, no jump), Number Sense, Mathematics, coach page, report dialog.
6. Send one real report from knovay.com with "TEST — release check"; confirm it arrives in `/inbox/`, mark it done.
7. Resubmit `https://knovay.com/sitemap.xml` in Search Console (it now lists /about/technology/).

After release, watch for a week: Search Console (coverage, Core Web Vitals), the inbox, and (if ads are kept) AdSense.

## Rollback

Prefer reverting (no history rewrite):

```sh
# in the repository to roll back
git checkout main && git pull
git revert -m 1 <merge commit of the 1.6 pull request>
git push origin main          # Pages redeploys in about a minute
```

On GitHub you can also press **Revert** on the merged pull request and merge the revert pull request.

- Roll back **labs before knovay.com** if rolling back everything (the labs' "Search all labs" link needs
  knovay.com/explore/). Rolling back only knovay.com leaves that link 404 until the labs are rolled back.
- Reverting the merge restores exactly the content of `knovay-2.0/rollback-pre-2.0`, because the 1.6 branch contains
  production `main` unchanged underneath. To check after a revert: `git diff knovay-2.0/rollback-pre-2.0 main`
  should be empty.
- To roll back only the ad-free decision after release: `git revert <ad-free commit>` on `main` in the affected
  repository (and, for knovay, set `site.ads` to true and rebuild).
- Resetting `main` to the rollback branch (`git push --force-with-lease`) rewrites history: only as a last resort, and
  only with your explicit approval.

## Infrastructure and cost

Milestones 1 to 1.6 add no servers, accounts or paid services. GitHub Actions minutes for public repositories are
free. The optional remote staging options (docs/STAGING.md) need your approval.
