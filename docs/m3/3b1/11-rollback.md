# 11. Rollback instructions

Nothing from Milestones 3B or 3B.1 is merged or deployed, so there is nothing to roll back today. These instructions
are for after you approve a merge or the public beta. Every step uses ordinary commits: no history is rewritten and
nothing is force-pushed.

## 11.1 The branches and what each contains

| Branch | Head | Contains |
|---|---|---|
| `knovay-3/3b-explorers` | `fdfe4dc` | Milestone 3B (private preview); kept unchanged as a checkpoint |
| `knovay-3/3b-public-beta-rc` | `8a5de85` | the 3B public-beta release candidate; kept unchanged as a checkpoint |
| `knovay-3/3b1-release-hardening` | see report 1 | 3B plus the 3B.1 corrections, still a private preview (`dev/`) |
| `knovay-3/3b1-public-beta-rc` | see report 1 | the 3B.1 hardening merged with the 3B release candidate: the updated release candidate |

Each 3B.1 branch is built on its 3B checkpoint. Going back to 3B means using the 3B branch: nothing needs undoing.

## 11.2 If `knovay-3/3b1-release-hardening` is merged into `main`

On the deployed site this changes almost nothing that is visible:

- `dev/` is not deployed (`_config.yml`), so Calculo 3D stays unpublished.
- The published pages are byte-identical to the 3B branch's, apart from asset version tokens (report 3, §3.6). The home
  page's Calculo 3D card and its styles are generated only when the lab is public.
- Shared assets that change: the Calculo 3D modules (`assets/kv/calc3d/`, `assets/kv/calc/`), `home-sublab.css`
  (unused until the lab is public), and new files: two workers, `jobs.js`, the thumbnail and the mark.

To undo, with `<merge>` the merge commit on `main`:

```
git revert -m 1 <merge>
git push origin main
```

## 11.3 If the 3B.1 release candidate is merged (and so deployed)

This publishes Calculo 3D: `/calculo-3d/`, the five activities under `/learn/`, the registry, search and sitemap
entries, the multivariable calculus subject, and the home page's Calculo 3D card.

**Fastest full rollback.** Revert the release merge as in §11.2. Everything returns to its earlier state, including the
card and the subject tile. Bookmarks to `/calculo-3d/...` then answer 404 until the beta returns.

**Partial rollback, keeping the code: hide the lab again.**

1. In `content/calculo-3d/lab.json`, set `pages.visibility` back to `"development"`, `stage` back to "Private preview",
   and restore `note`, `devLabel` and `devNote`. Copy them from `knovay-3/3b1-release-hardening`.
2. In `data/curation.json`, set `multivariable-calculus` back to `"planned"`, with its earlier intro.
3. Run `node tools/build.mjs` and `npm test`, commit, and push to `main`.

The build then:

- removes the lab from the registry, search and sitemap;
- removes the home page's card and its styles;
- writes the pages only under `dev/`.

**Only the home page card.** To keep the lab public but remove its card, delete `pages.panel` from
`content/calculo-3d/lab.json` and rebuild. The Calculo panel then loses its "Single-variable calculus" label too.

**The Calculo link.** The patch `docs/m3/3b/calculo-link.patch` is live in the calculo repository (merge `81343d5`,
13 December 2026). Revert it there first, with `git revert -m 1 81343d5 && git push origin main` in the calculo repository.
Otherwise Calculo's home page would link to a missing page.

## 11.4 What a rollback does not need

- **No data migration.** Calculo 3D writes nothing to Firestore or any server.
- **Learners' progress** stays in their browsers, under `kv-learn:lab:calculo-3d` and `kv-learn:lessons:calculo-3d`.
  It is harmless if the lab is hidden.
- **No DNS, advertising, licensing, founder attribution or Firestore rule changes** were made, so none need
  reverting.

## 11.5 The live About 2.2.1 maintenance

It is in production (`f0c7d55`) and is part of neither 3B nor 3B.1. Both 3B.1 branches contain it unchanged, because
`main` was merged into 3B before. Do not revert it inside a 3B or 3B.1 branch. If it ever needs undoing on its own:

```
git revert -m 1 f0c7d55
git push origin main
```

## 11.6 The live homepage video (2.2.2)

Published on 13 December 2026 at your request (`main` = `dbefd19`, merging `knovay-2.3/home-intro-video`). It is part
of neither 3B nor 3B.1; both 3B.1 branches now contain it, because `main` was merged into them afterwards. Do not
revert it inside a 3B.1 branch. If it ever needs undoing on its own:

```
git revert -m 1 dbefd19
git push origin main
```

## 11.7 The live monthly-active-users badge (2.2.3)

Published on 13 December 2026 at your request (`main` = `bd43325`, merging `knovay-2.3/home-monthly-users`), and merged
into both 3B.1 branches the same way as the video. To undo it on its own: `git revert -m 1 bd43325`, then push `main`.
To change the figure or its note, edit `site.monthlyUsers` in `data/curation.json` and rebuild.
