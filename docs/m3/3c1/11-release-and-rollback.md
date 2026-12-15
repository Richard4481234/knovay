# 11. Release and rollback checklist

Nothing here has been done. Merging into `main` deploys to knovay.com, so every step below waits for your explicit
approval. No history is rewritten and nothing is force-pushed at any point.

## 11.1 State today

| | Commit | Notes |
|---|---|---|
| `main` (live site) | `7279d20` | Knovay 2.3: Calculo 3D public beta with 15 explorers and 5 activities |
| `knovay-3/3c-integrals` | `fcce37d` release candidate, plus documentation commits | 3C (seven explorers C1–C7, two activities, the hub group "Integration") and 3C.1. Based on `7279d20`: `main` has not moved, so a merge has no conflicts |

What a merge publishes:

- `/calculo-3d/` gains the group "Integration" with C1–C7 (22 explorers in all) and the updated introduction;
- two activities under `/learn/` (turn-the-order-around, unwrap-the-disc);
- the registry, search and sitemap entries for these pages;
- Linearia's determinant page gains the "Beyond linear maps" paragraph;
- shared assets that change: `assets/kv/calc/` (the engine), `assets/kv/calc3d/` (pages, workers, styles), and the
  Linearia page.
- Not published: `dev/` (the device checks), `docs/`, `tests/`, `tools/` (all excluded by `_config.yml`).

## 11.2 Before the merge

| # | Step | Who |
|---|---|---|
| R1 | Physical-device results received and reviewed; anything they find fixed on the branch, with CI green again | you (testing), me (fixes) |
| R2 | Decisions D1–D6 in `10-outstanding-decisions.md` | you |
| R3 | Optional: spot-check values on the pages against `docs/m3/3c/07-human-review-worksheet.md` | you |
| R4 | CI green on the branch head to be merged (it runs every check, including the 3C mathematical verification) | automatic |
| R5 | Confirm `main` is still `7279d20`. If it has moved, merge `main` into the branch first and let CI run again | me |

## 11.3 The release

| # | Step |
|---|---|
| M1 | Merge `knovay-3/3c-integrals` into `main` with a merge commit (no squash, so the 3C and 3C.1 commits stay readable): `git checkout main && git merge --no-ff knovay-3/3c-integrals` |
| M2 | Push `main` (only with your explicit approval in that message) |
| M3 | Wait for the GitHub Pages deployment to finish (Actions → "pages build and deployment") |
| M4 | Optional, by you: a tag or GitHub release (tags cannot be pushed from this workspace) |

## 11.4 Checks on the live site, right after the merge

| # | Check |
|---|---|
| L1 | `/calculo-3d/` shows "Integration" with seven explorers and the new introduction; the counts say 22 explorers and 7 activities |
| L2 | Each of C1–C7 opens, draws, and shows a result for its first example; one typed integrand on C2; Cancel on C1 with `sin(50x)*cos(50y)*exp(x*y)` |
| L3 | C2's lens example shows "Estimate, with a conditional interval bound" for the dx dy order; no page says "certified" |
| L4 | C6: "A fold" says "Orientation change detected" and "Here T folds the square along v = 0"; a typed map with a sign change does not say "fold" |
| L5 | `/linear-algebra/determinants-volume/` shows "Beyond linear maps" once, and its link opens C6 |
| L6 | The two activities open and record progress only in this browser (no network request to the database) |
| L7 | Search for "Jacobian" and "triple integral" finds the new pages; `/sitemap.xml` lists them |
| L8 | An old Calculo 3D link (for example `/calculo-3d/gradient-directional/` with its `#` settings) still opens as before |
| L9 | The home page, Linearia, UIL and the other labs load as before |
| L10 | Two days later: no new error reports in the feedback inbox about these pages |

## 11.5 Rollback

**Everything at once.** With `<merge>` the merge commit on `main`:

```
git revert -m 1 <merge>
git push origin main
```

GitHub Pages redeploys the previous site within minutes. Links to the new pages then show the site's 404 page; the
older Calculo 3D pages, Linearia and everything else return exactly to Knovay 2.3. Progress that learners saved in the
two new activities stays in their browsers and is simply unused. Nothing was written anywhere else.

**Only the Linearia paragraph.** Revert the one change to `content/linear-algebra/determinants-volume.html` with a new
commit, rebuild (`node tools/build.mjs`), and push. The patch is `docs/m3/3c/linearia-link.patch` (`git apply -R` it).

**Only one explorer**, if one page has a serious fault: say which, and I will prepare a commit that hides it from the hub
and the pathway (its page remains, with a note), for your approval. This is slower than a full revert. Use the full
revert if in doubt.

**After a revert**, the branch stays as it is. A fixed release is a new merge, with CI green again.
