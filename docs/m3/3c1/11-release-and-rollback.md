# 11. Release and rollback checklist

**Update, 14 December 2026: released.** You approved with "accept and merge". The release candidate's branch was merged
into `main` with a merge commit, `e9c3b00` (parents `7279d20` and `9c992af`, the branch head, whose CI run 49425888559
passed all five jobs). GitHub Pages deployed it (run 49428431191, success). The live checks are in §11.6. No history
was rewritten and nothing was force-pushed.

Done at release: R4, R5, M1–M3, L1–L9. Not done before release: R1 (physical devices), R2 (decisions D3–D6 are still
open; D1 and D2 are settled by your approval), R3 (optional), M4 (a tag, yours to make), L10 (in two days).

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

**Everything at once.** The merge commit is `e9c3b00`:

```
git revert -m 1 e9c3b00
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

## 11.6 Live checks, 14 December 2026 (in the built-in browser on your computer)

| # | Result |
|---|---|
| L1 | `/calculo-3d/` shows "Integration" with C1–C7 and "22 explorers and 7 guided activities"; the home page's card says the same |
| L2 | Every page's first example shows its result: C1 32/3 exactly, C2 1/24, C3 π, C4 1/24, C5 2π, C6 π, C7 (0, 4/(3π)). Each 3D view draws when asked: the browser pane was hidden, so the page drew only on request, as browsers do for background pages. A typed integrand on C2 (`x*y + 1`) gives 5/24 exactly. On C1, `sin(50x)*cos(50y)*exp(x*y)` started, was cancelled, and stayed "Cancelled." |
| L3 | C2's other order shows "Estimate, with a conditional interval bound". No page checked contains "certif" |
| L4 | C6's fold example says "Orientation change detected" and "folds the square along v = 0". A typed map with a sign change (u, v² + uv) says "Orientation change detected" and "this page does not prove a fold for a typed map" |
| L5 | Linearia's determinant page has "Beyond linear maps" once, with your wording; its link is `/calculo-3d/jacobian-transformations/` |
| L6 | "Unwrap the disc" opens with its simulation; no request to any other host and none to the database |
| L7 | Search: "Jacobian" finds C6 first; "triple integral" finds C4 then C5; `/sitemap.xml` lists all nine new pages |
| L8 | An old Calculo 3D link (`/calculo-3d/gradient-directional/#f=x^2 - y^2`) opens with that function |
| L9 | The home page loads with its video and the monthly-users badge |
| L10 | Not yet: check the feedback inbox in two days |

Timings were not measured on the live site: the browser pane was hidden, which slows a page's timers.
