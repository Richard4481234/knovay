# 12. Rollback instructions

Nothing from Milestone 3B is merged or deployed, so there is nothing to roll back today. These instructions are for
after you approve a merge or the public beta. Every step uses ordinary commits: no history is rewritten and nothing is
force-pushed.

## 12.1 If the 3B development branch is merged into `main`

The branch `knovay-3/3b-explorers` changes:

- the Calculo 3D engine (`assets/kv/calc/`, `assets/kv/calc3d/`, `assets/kv/view3d/`);
- the private preview's pages (`content/calculo-3d/`, `dev/`);
- the lesson runtime's simulations (`assets/kv/learn/sims/`);
- three development lessons, tests, tools and documents.

Linearia's files are not changed. On the deployed site, the effects of a merge would be:

- `dev/` is excluded from deployment by `_config.yml`, so no Calculo 3D page appears.
- Shared assets get new version tokens: the lesson runtime's simulation manifest, and `view3d` if any published page
  uses it (none does in 3B).
- One shared stylesheet changes: `calc3d.css`, which only Calculo 3D pages load.

To undo the merge, with `<merge>` the merge commit on `main`:

```
git revert -m 1 <merge>
git push origin main
```

Then wait for the Pages deployment to finish, and check `https://knovay.com/` and one lesson page.

## 12.2 If the public-beta release candidate is merged (and so deployed)

The release candidate branch (`knovay-3/3b-public-beta-rc`, report 11) makes Calculo 3D public: `/calculo-3d/`, five
activities under `/learn/`, registry, search and sitemap entries, and the multivariable-calculus subject marked
available.

**Fastest full rollback.** Revert the release merge as above. All of these return to their earlier state:

- the lab and its activities: their pages are no longer generated or deployed;
- the registry, search index, sitemap and subject page;
- the "available" status.

Bookmarks to `/calculo-3d/...` then answer 404 until the beta returns.

**Partial rollback, keeping the code: hide the lab again.**

1. In `content/calculo-3d/lab.json`, set `pages.visibility` back to `"development"` and restore `devLabel` and
   `devNote` (copy them from the 3B branch).
2. In `data/curation.json`, set `multivariable-calculus` back to `"planned"`.
3. Run `node tools/build.mjs`, run `npm test`, commit, and push to `main`.

The build then removes the lab from the registry, search and sitemap, and writes its pages only under `dev/`, which is
not deployed.

**The Calculo link.** If it was added to calculo.knovay.com (the separate calculo repository), revert that commit there
too. Otherwise Calculo's home page would link to a missing page. Revert the Calculo link first, then Knovay.

## 12.3 What a rollback does not need

- **No data migration.** Calculo 3D writes nothing to Firestore or any server.
- **Learners' progress** stays in their own browsers, under `kv-learn:lab:calculo-3d` and
  `kv-learn:lessons:calculo-3d`. It is harmless if the lab is hidden, and it is used again if the lab returns.
- **No DNS, advertising, licensing or Firestore rule changes** were made, so none need reverting.

## 12.4 The About 2.2.1 maintenance

This is already in production (`f0c7d55`) and is not part of 3B. If it ever needs undoing:

```
git revert -m 1 f0c7d55
git push origin main
```

The 3B branch contains this maintenance because `main` was merged into it, so do not revert it inside the 3B branch.
