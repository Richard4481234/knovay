# Rollback instructions: Milestone 2D and the Knovay 2.1 public beta

Nothing from Milestone 2D is merged or deployed. These steps cover three situations: abandoning 2D work before
release, undoing the release after it happened, and restoring a branch from the backup.

## 1. Before release: nothing to roll back in production

Production is `main` in each repository, untouched by this milestone. To discard 2D:

- **knovay**: the 2C head is `598132c` on `knovay-2.1/milestone-2c` (unchanged since your approval). Work can resume
  from there; the 2D branch can be left as it is or deleted (deleting it needs your approval).
- **geoproof, physica, calculo, uil**: the `knovay-2.1/milestone-2d` branches only add the navigation change; their
  `main` branches are untouched. Leave or delete them.

## 2. After release: undo the release

GitHub Pages republishes `main` after every change, usually within a few minutes.

**Undo the four lab merges first** (otherwise their strips would link to a Linearia page that is about to disappear):

```sh
# in each of geoproof, physica, calculo, uil
git switch main && git pull
git revert -m 1 <merge commit of knovay-2.1/milestone-2d>   # a new commit that undoes the merge; history is kept
git push origin main
```

**Then undo knovay:**

```sh
cd knovay
git switch main && git pull
git revert -m 1 <merge commit of knovay-2.1/milestone-2d>
npm ci && npm run verify && npm test        # generated files and tests for the restored 2.0 state
git push origin main
```

If only one part is wrong (for example one explorer), prefer a small fix on a branch over a full revert; Linearia's
pages are independent of the rest of the site.

Notes:

- `git revert` keeps history; no force-push and no history rewrite is needed or wanted.
- Learners' progress is in their own browsers. Reverting does not delete it; if Linearia comes back later with the
  same explorer ids, their progress reappears. Knovay 2.0 ignores the `kv-learn` key.
- Shared links to `/linear-algebra/…` and `/learn/…` would return 404 again after a full revert; the sitemap goes
  back to 19 URLs with the revert.
- If a merge was made with "squash" or "rebase" instead of a merge commit, revert the resulting commits instead, newest
  first.

## 3. Restoring a branch from the backup

Before 2D began, a complete Git bundle of the 2C branch was made and verified:
`knovay-milestone-2c-598132c.bundle` (kept with the review package, outside the repository).

```sh
git bundle verify knovay-milestone-2c-598132c.bundle
git fetch knovay-milestone-2c-598132c.bundle knovay-2.1/milestone-2c:restored-2c
git log --oneline -1 restored-2c          # 598132c
```

The 2B bundle (`knovay-milestone-2b-6763647.bundle`) from the previous milestone is kept the same way.

## 4. What rollback does not need

No DNS, Firestore, analytics, advertising or licensing change was made, so none needs undoing.
