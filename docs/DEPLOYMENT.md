# Deployment and rollback

All five sites deploy from their `main` branch through GitHub Pages (branch deploy, custom domain from `CNAME`). Nothing is built on the server: generated files are committed.

## Milestone 1 changes live on these branches

| Repo | Branch | Change |
|---|---|---|
| knovay | `knovay-2.0/milestone-1` | new homepage, Explore, Subjects, registry, design system, search, tests, docs, "Search all labs" in Math Games |
| geoproof | `knovay-2.0/milestone-1` | strip: "Search all labs" + named home link (82 pages, one line each) |
| physica | `knovay-2.0/milestone-1` | same (77 pages) |
| calculo | `knovay-2.0/milestone-1` | same (26 pages) |
| uil | `knovay-2.0/milestone-1` | "Search all labs" in the Labs switcher (`knovay/uil-labs.js`) |

The lab changes only add a link to the existing knovay.com; they are safe to deploy before or after knovay.com, but the link leads to `/explore/`, which exists only after the knovay branch is live. **Deploy knovay first.**

## Staging

GitHub Pages serves one site per repository, so the simplest preview is a fork or a second repository (e.g. `knovay-staging`) with Pages enabled on its default domain (`<user>.github.io/knovay-staging/`). Pages there use root-relative paths (`/assets/...`), so stage at the root of a user/organisation site or under a custom staging subdomain such as `staging.knovay.com` (add a `CNAME` file and a DNS CNAME record). Check: homepage, search, a subject page, Explore, the feedback form actually arriving in Firestore, and the manual list in `TESTING.md`.

## Release steps

1. `npm ci && npm run extract && npm run build && npm run test:all` with all five repos checked out side by side.
2. Open pull requests from each `knovay-2.0/milestone-1` branch; review the diffs (lab diffs are one line per page).
3. Merge **knovay** first; wait for the Pages build (Actions tab → "pages build and deployment"); smoke-test https://knovay.com/, /explore/, /subjects/.
4. Merge geoproof, physica, calculo, uil.
5. Resubmit `https://knovay.com/sitemap.xml` in Search Console.

## Rollback

Each repo was tagged `pre-knovay-2.0` locally before any change; those base commits are the current `main` on GitHub and are listed in `docs/audit/AUDIT-M0.md` §1, so they stay available as rollback points.

- Fastest: on GitHub, revert the merge commit (`git revert -m 1 <merge-sha> && git push`). Pages redeploys in about a minute.
- Or reset to the tag: `git push --force-with-lease origin pre-knovay-2.0:main` (rewrites history; use only if the revert is not possible).
- If the tag is not on GitHub, use the commit SHA from the audit in place of `pre-knovay-2.0`.

The labs and knovay.com roll back independently; rolling back knovay.com alone leaves a "Search all labs" link that 404s until the labs are rolled back too.

## Infrastructure and cost

Milestone 1 adds no services, servers, accounts or paid infrastructure. Running cost is unchanged.
