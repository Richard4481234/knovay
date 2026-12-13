# 11. Combined public beta (3A + 3B): release candidate and checklist

**The release candidate is prepared and not deployed.** It is the branch `knovay-3/3b-public-beta-rc`:
- the 3B branch;
- the commit that renames B4's slug (also on the 3B branch);
- one release commit.

It has not been merged into `main`, so GitHub Pages has not published it. The Calculo link is a patch file, not a
change in the calculo repository.

## 11.1 What the release candidate changes

**The lab** (`content/calculo-3d/lab.json`)
- `pages.visibility` is `"public"` and `stage` is "Public beta".
- The development label and note are removed.
- The lab's note says what is covered and that multiple integrals and vector calculus are planned.
- One of the hub's facts, "Private preview…", becomes "Public beta: multiple integrals and vector calculus come
  later".

**What the build then generates**
- `/calculo-3d/`: the hub and 15 explorers, without `noindex`.
- `/learn/<id>/` for the five activities.
- Registry entries: 292 items, 268 counted, up from 272 and 253.
- The sitemap (16 Calculo 3D addresses plus 5 lessons), the search index, the lesson index, and a subject page
  `/subjects/multivariable-calculus/`.
- The stale `dev/calculo-3d/` and `dev/learn/` copies are removed. The 3A.0 reference pages stay in `dev/`.

**Subjects** (`data/curation.json`)
- Multivariable calculus is `"available"`, with an intro saying what exists.
- Calculo 3D's five sections are listed under it.
- Calculus keeps exactly its 23 single-variable labs and the quiz. Its rule now names Calculo's single-variable
  sections, because Calculo 3D's explorers are also product `calculo`.

**Search**
- The planned-topic notice becomes "Multiple integrals and vector calculus", for double, triple and iterated integrals,
  Stokes, divergence, Green, curl, vector fields, flux, line and surface integrals, and change of variables. Searches
  for what Calculo 3D covers find it instead of a notice.
- The synonym `"change of basis": ["coordinates"]` becomes `["basis", "coordinates"]`. Otherwise "change of basis"
  would rank Calculo 3D's coordinate explorers above Linearia's *Change of basis*.

**The home page**
- The Multivariable calculus tile replaces "Coming next: Multivariable calculus".
- The site's totals rise from 180 to 195 simulations and from 14 to 15 subjects.
- Calculo's panel still says **23 labs**: each panel now counts what is at its own address. For every existing panel
  this gives the same number as before. Without this change, Calculo's panel would have said 38 and linked to
  calculo.knovay.com, where only 23 are.

**Tests updated for the public state:**
- the development-only test becomes a release test: public, not `noindex`, in the sitemap and registry, subject
  correct, no stale copies, and the reference pages still development-only;
- the browser tests use `/calculo-3d/` and `/learn/`;
- the counts against product repositories compare items from those repositories;
- the homepage test expects the tile and Calculo's 23;
- the search tests cover what is now found.

**Found while preparing it, and fixed on the 3B branch.** B4's slug `chain-rule` would have had the registry id
`calculo/chain-rule`, which Calculo's single-variable lab already has. It is now `multivariable-chain-rule`.

## 11.2 Results on the release candidate

- **Unit and content tests:** 256 pass, 0 fail.
- **Browser suite** (desktop, tablet, phone): 547 passed, 0 failed.
  - The first run showed 11 failures, all of them tests that still expected the private preview or the old home page.
    These were updated, and the subjects page's screenshot was regenerated to show the new tile.
  - One wording was fixed on the way. The subjects page said "with more subjects planned" when none is now; it says so
    only when one is.
- **Planned-topic notice.** With the release candidate, the home page has no "Coming next" line, because no subject
  is planned. The planned-topic notice still answers searches for double integrals, Stokes and so on.
- **The subject tile** uses Calculo's mark as its picture. A picture of its own could be added later.

## 11.3 Checklist before release (each item needs your decision or action)

| # | Item | Status |
|---|---|---|
| 1 | Approve Milestone 3B as built | **open: you** |
| 2 | **Representative mobile testing** (report 6): at least an iPhone with Safari and a mid-range Android phone with Chrome, plus a tablet | **open: required, not done** |
| 3 | Human mathematical review (worksheet, report 8), or a decision to release the beta without one, with the beta label saying so | open: you |
| 4 | Decide how Calculo 3D appears on the home page: today only the Multivariable calculus tile, search, and the Calculo link point to it; Calculo's panel counts calculo.knovay.com only | open: you |
| 5 | Wording of the subject intro, the lab's beta note and the planned-topic notice (11.1) | open: you |
| 6 | Merge the release candidate into `main` (this deploys it); the merge is a normal merge commit | not done (needs your approval) |
| 7 | After it is live, apply `docs/m3/3b/calculo-link.patch` in the calculo repository and deploy Calculo; it adds a "Calculo 3D: multivariable calculus" section with one link, no script, and no group count | not done (needs your approval); `git apply --check` passes on calculo `d66df3d` |
| 8 | Check the live site: `/calculo-3d/`, one explorer per group, one activity, search for "gradient", the subject page, `/sitemap.xml` | after 6 |
| 9 | Tag the release (owner-side; tag pushes are blocked from this workspace) | after 6 |

Unchanged and not part of this release: Firestore rules, DNS, licensing, advertising (`site.ads` stays `false`), and
founder attribution. The Firestore security review is still open and tracked separately. Production data security
has not been verified.

## 11.4 Rollback

See report 12. In short:
- revert the release merge, which brings everything back;
- or set the lab's visibility back to `"development"` and the subject back to `"planned"`, then rebuild;
- revert the Calculo link first if it was applied.
