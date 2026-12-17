# 19. Rollback instructions

Nothing from Milestone 3D is merged or deployed, so **there is nothing to roll back today**. This is for after a
merge. Every step is an ordinary commit: no history is rewritten and nothing is force-pushed.

## 19.1 Where everything is

| Branch | Head | What it is |
|---|---|---|
| `main` | `056b0ba` | the deployed site: Knovay 2.4, Calculo 3D through Milestone 3C |
| `knovay-3/3d3-surfaces-and-flux` | `5358db4` | Milestone 3D complete: the eight explorers, three activities, verification and this documentation |

The earlier milestone branches are untouched checkpoints and remain as they were.

## 19.2 Before you merge, write down two things

1. **The commit `main` is on now** — today `056b0ba`. This is what you go back to.
2. **The merge commit's hash**, once the merge exists.

## 19.3 To undo the whole release

With `<merge>` the merge commit on `main`:

```sh
git checkout main
git pull
git revert -m 1 <merge>          # one new commit that undoes the merge
git push origin main
```

GitHub Pages rebuilds from the new head within a few minutes. The site returns to exactly what it served before,
because the revert restores every published file to its previous content. Watch the "pages build and deployment"
run for the revert commit.

To go forward again later, revert the revert (`git revert <revert>`): the branch itself is never changed by any of
this.

## 19.4 To take down only the new pages, keeping everything else

If one explorer is wrong and the rest are fine, the smallest change is to remove that explorer from
`content/calculo-3d/lab.json`, rebuild and commit. The page's folder disappears from the published site, the
registry and the sitemap; its URL returns the site's 404. Nothing else moves.

To take down **all** of vector calculus but keep the rest of 2.5, remove the eight explorers and three activities
from `lab.json` and `content/lessons/`, restore the previous public wording, rebuild and commit.

## 19.5 What a rollback does not undo

- **Links people have shared.** A URL that worked and then stops working returns the site's 404 page. If any of
  these pages has been shared widely, prefer §19.4 over §19.3 and leave a page in place that says what happened.
- **Progress saved in a learner's browser.** It is theirs, it is local, and a rollback neither reads nor removes
  it. If the explorers return later, their progress is still there.
- **A tag**, if one was pushed. `git push --delete origin knovay-2.5` removes it; the commit stays.
- **Anything outside this repository.** Nothing in this milestone touches DNS, AdSense, Firebase, the production
  Firestore rules or the separate Calculo repository, so there is nothing there to undo.

## 19.6 If the deployment itself fails

A failed "pages build and deployment" leaves the **previous** deployment serving: the site does not go down. Read
the run's log, fix the cause on a branch, and merge the fix. Do not force-push `main` to clear a failed build.
