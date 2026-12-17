# 10. Updated public-beta release checklist (3B.1)

**The updated release candidate is prepared and not deployed.** It is the branch `knovay-3/3b1-public-beta-rc`:

- the 3B.1 hardening branch (`knovay-3/3b1-release-hardening`);
- the 3B release candidate (`knovay-3/3b-public-beta-rc`, `8a5de85`) merged into it, with the conflicts resolved
  (report 1, §1.6).

Update, 13 December 2026: it was merged into `main` (`4ae55bc`) and is live. The Calculo link patch
`docs/m3/3b/calculo-link.patch` was then applied in the calculo repository and published there (calculo `main` = `81343d5`;
row B8).

## 10.1 What the updated release candidate adds to the 3B candidate

- Everything in 3B.1: the scaling correction and its checks, the workers and the split first computations, the device
  check, and the wording (report 1).
- **The home page's Calculo 3D card**, right after Calculo's:
  - its own mark (a surface with a gold tangent line, the 3D counterpart of Calculo's curve and tangent);
  - "Multivariable calculus" and a "Public beta" badge;
  - **15 explorers and 5 guided activities**, counted from the registry and the lessons;
  - the introduction in your words;
  - three examples;
  - the link `/calculo-3d/`.
- Calculo's card keeps **23 labs** and now says "Single-variable calculus". The heading stays "Six labs, one platform":
  Calculo 3D is part of Calculo (decision D2, report 1).
- **The subject tile** "Multivariable calculus" and Calculo 3D's search results use a thumbnail of their own: a saddle
  with its horizontal tangent plane. Before, they used Calculo's mark.
- **The subject page** and the hub's introduction use your wording exactly.
- **The hub** gains "What each kind of result means" and "How the mathematics has been checked" (automated checks
  only; no independent human review).

## 10.2 Results on the updated release candidate

Measured on `knovay-3/3b1-public-beta-rc` at `d12937f` (report 3 has the details):

| Check | Result |
|---|---|
| Independent mathematical checks (3A.0, 3A, 3B, 3B.1, Linearia) with planted errors | **0 failures**; every planted error caught |
| The review case, and 413 scaled cases | exactly (±1, 0); **0 mismatches** |
| `npm test` | **270 passed, 0 failed** |
| `npm run check` | passed |
| Full browser suite (local, `19d9a42`) | **550 passed, 0 failed**, 533 skipped (one screen size only, or the other configuration) |
| Browser tests after the last change (local, `d12937f`) | 3B, site and home-page tests: **102 passed, 0 failed** |
| CI on `d12937f` | run 49135581611: **success** (11 min 23 s; every job, the 3B.1 scaling checks included)|
| Registry ids, counts and sitemap against the 3B release candidate | same 292 ids and counts; sitemap identical; only the 20 thumbnails and the subject's introduction changed |
| Search ranking against the 3B release candidate | identical top five for the ten queries checked |
| Home page | Calculo 3D card: "15 explorers and 5 guided activities", "Public beta", your wording; Calculo "23 labs" |
| Performance (report 4) | within budget at 1×; the exceptions at 4× are listed in report 4, §4.5 (decision B6 below) |
| Physical devices, manual accessibility, human mathematical review | **not done** (B2–B4 below) |

## 10.3 Checklist before release (each item needs your decision or action)

| # | Item | Status |
|---|---|---|
| B1 | Approve Milestone 3B.1 as built | **approved by you, 13 December 2026** |
| B2 | **Representative physical-device testing** (report 6): at least an iPhone with Safari, a mid-range Android phone with Chrome, and a tablet, through the device check | **not done at release**: you chose to publish first (13 December 2026); the device test and `Calculo 3D launch checks` can still be run on the live site |
| B3 | Manual accessibility check (report 8) on at least one phone screen reader and one desktop screen reader | **not done at release** (your decision, as B2) |
| B4 | Human mathematical review (worksheet, report 7), or a decision to release without one; the hub already says that none has been done | **released without a human review** (your decision, 13 December 2026); the hub says none has been done |
| B5 | The home page's Calculo 3D card: its look, its place, and "Six labs" in the heading (decision D2) | released as built (D2: "Six labs" kept) |
| B6 | Remaining performance budget exceptions (report 4, §4.5): accept them for the beta, or ask for more work first | **accepted by you for the beta, 13 December 2026**; to be revisited with the device results |
| B7 | Merge the release candidate into `main` (this deploys it) | **done**: `main` = `4ae55bc` (Knovay 2.3), published on GitHub Pages 13 December 2026, at your request ("publish all of them") |
| B8 | After it is live, apply `docs/m3/3b/calculo-link.patch` in the calculo repository and deploy Calculo | done with your approval: calculo branch `knovay-3/calculo-3d-link` (`bf31450`), calculo CI run 49217073268 passed, merged to calculo `main` as `81343d5` and published by GitHub Pages; live check: calculo.knovay.com shows the section after "Volumes, Curves & Series", all 23 lab cards are still there, and the link opens https://knovay.com/calculo-3d/ |
| B9 | Check the live site: the home page's card, `/calculo-3d/`, B6 and B7 with a typed function, one activity, search for "gradient", the subject page, `/sitemap.xml` | **done** on the live site: the home page card (15 explorers, 5 activities, Public beta), `/calculo-3d/` (200), B7 with the review case (exactly (±1, 0), no singular point), 16 Calculo 3D addresses in the sitemap; `/dev/` and `/docs/` are not served (404) |
| B10 | Tag the release (owner-side; tag pushes are blocked from this workspace) | after B7 |

Not changed, and not part of this release: Firestore rules, DNS, licensing, advertising (`site.ads` stays `false`), and
founder attribution. The Firestore security review is still open and tracked separately; production data security has
not been verified.

## 10.4 Rollback

The public beta went live as the merge `4ae55bc`. To take it down again: `git revert -m 1 4ae55bc`, then `git push origin main`. The homepage video and badge (2.2.2, 2.2.3) stay, since they were on `main` before.


See report 11.
