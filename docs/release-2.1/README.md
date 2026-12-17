# Knovay 2.1 release report: Linearia public beta, release candidate

**Status: release candidate prepared. Not merged, not deployed.** Production (`main` in all five repositories, tag
`knovay-2.0`) is unchanged. Merging needs the owner's explicit approval; preparing the candidate was approved, merging
was not.

This report covers the narrow release review that followed the approval of Milestone 2D: no new explorers, no new
activities, no redesign. Earlier milestone reports remain in `docs/m2a` to `docs/m2d`.

## 1. What the release contains

Everything since Knovay 2.0, on branch `knovay-2.1/milestone-2d` in each repository:

- **knovay**: the 2A learning framework; Linearia from 2B, 2C and 2D (13 explorers, 9 Linearia activities among the 12
  guided activities, a 14-step pathway); the subject page; the release review below.
- **geoproof, physica, calculo**: the shared lab strip with Linearia, Option B on phones, and the focus fix.
- **uil**: Linearia in the lab switcher.

The exact head commit of each branch, and the CI run that passed on it, are in the report that accompanies this
release candidate (a document cannot name the commit that contains it). At the time of writing the last code change in
knovay is `20cc172`, and the lab heads are geoproof `121dae0`, physica `bd28e0f`, calculo `f5d8fad`, uil `7df01d5`.

## 2. What the release review changed

| Brief | Change | Evidence |
|---|---|---|
| §1 | Baseline verified (2D head 0496624, CI green in all five repositories); 2C rollback bundle verified; a verified checkpoint of all five 2D branches and the `knovay-2.0` tag | `../m2d/rollback.md`; checkpoint bundles outside the repository |
| §2 | Strip Option B: a magnifying-glass icon named "Search all labs" at 740 px and below; a focused strip link is scrolled wholly into view; desktop unchanged | `../m2d/integration-plan.md` §4, `../m2d/accessibility.md` §4a |
| §3 | Trademark search checklist; the descriptive name "Knovay Linear Algebra Lab" prepared and tested, not applied | `trademark-checklist.md` |
| §4 A | Condition numbers named by kind (inversion, least squares, minimum norm, effective); diag(2, 0) reads κ₂ = ∞ | `../m2d/math-specs.md`; unit and browser tests |
| §4 B | SVD: at most 80 sweeps, non-convergence reported, scaled rotations (no overflow or stall near 10±³⁰⁸), finite-input check; reconstruction and orthogonality measured; stale picture results never shown | `../m2d/math-specs.md` "SVD reliability"; tests |
| §4 C | The rank-2 image of a cube is a hexagon or a parallelogram, decided exactly; (1, 0, 0), (0, 1, 0), (1, 1, 0) gives a hexagon | `det3math.js` `flatShape`; tests |
| §4 D | Floating-point wording: smallest normal double, subnormals, smallest positive double, rounding to zero; correctly rounded conversion of fractions | `../m2c/numerics.md`, `../m2d/numerics.md` |
| §4 E | Claims review of the explorers, activities and hub | `../../CHANGELOG.md` |
| §5 | CI job `linearia-verification` | `../m2d/verification.md` "In CI" |
| §6 | Picture safety (§4 below) | `../m2d/known-limitations.md` "Pictures" |
| §7 | Personal review worksheet (Claude Doc, 14 examples, all 13 explorers, separate worked solutions, an empty results table) | linked in the accompanying report |
| §8 | Prioritized human testing checklist | `beta-testing-checklist.md` |
| §9 | Hub: the beta facts counted from the data, the three flagships named, low-rank approximation as the application | the hub |
| §10 | Public technical case study and private portfolio case study: drafts, outside the repository | the review package |
| §11 | Final checks (§3 below) | this report |
| §15 | Milestone 3 proposal (not implemented) | `milestone-3-proposal.md` |

## 3. Final checks on the release candidate

| Check | Result |
|---|---|
| Unit and content tests (`npm test`) | 170 of 170 passed |
| Browser tests, desktop, tablet and phone (CI) | 321 passed, 339 skipped (tests that run on one profile only), 0 failed |
| Mathematical verification (CI and local) | 2C: 1800 cases, 0 failures. 2D: 3312 cases, 26 965 checks (16 675 exact, 10 290 floating point), 0 failed, 361 comparisons skipped with reasons (24 rank, 95 non-unique rank-k approximation, 242 singular subspace). Planted errors: 8 of 8 (2D) and 4 of 4 (2C) caught |
| Accessibility, axe, every impact level | 60 runs (13 Linearia pages and states, 2 lab pages with the new strip; light and dark; desktop and phone): 0 violations. "Needs review": colour contrast over drawings and gradients, and label-in-name on the strip's search icon (an icon has no visible words, so the name cannot mismatch them) |
| Registry (`npm run check`) | 272 items, 0 warnings; 13 explorers; 12 lessons |
| Generated files (`npm run verify`) | up to date |
| Deep links, sitemap, canonical URLs, outside hosts, registry, navigation, storage keys (`npm run release:check`, against production) | 0 problems: 22 of 22 production pages at the same paths; sitemap 47 URLs (production 19), all production URLs kept; 47 of 47 canonical; no outside host added; 13 explorers and 12 activities in the registry; strip and Labs menu list the same 6 labs in the same order (the check now reads the menu from the built pages); storage keys only added (`kv-learn`) |
| Navigation consistency (`npm run nav:check`) | 185 lab pages and 5 switchers, 0 problems |
| Progress compatibility | `kv-learn` format 1 unchanged since 2B (optional `labs` field); unreadable data set aside, not lost (browser test) |
| Static hosting | plain files; no server step; every branch contains production `main` (merges are clean) |
| Secret scan | 0 possible secrets in all five repositories |
| Private files | no private, portfolio or founder material in any repository; the public case-study draft was moved out of the repository (see §6) |
| Responsive layout | no sideways page scrolling from 320 px (browser tests); the strip measured at ten widths |
| Performance (emulated slow phone: 4× CPU, slow 4G) | the 11 Linearia 2D pages and activities: largest contentful paint 0.83–0.90 s, layout shift 0, total blocking time ≤ 62 ms; desktop LCP ≤ 0.21 s (`benchmarks/perf.json`) |
| Database, advertising, analytics, DNS, licences, attribution | unchanged: no Firestore rules change, no new database reads or writes, no ad code, analytics unchanged and off by default, no DNS or licence file change, no attribution change |

## 4. Picture safety (brief §6)

Reviewed and tested in the browser: files over 40 MB and pictures over 50 million pixels are refused before decoding
where the file header gives the size; unsupported and damaged files get a message; choosing the same file twice works;
a newer choice cancels an older one and a result that arrives late is discarded, never shown over newer numbers;
Stop cancels; if the worker fails, or Web Workers are unavailable, the SVD runs on the page in slices of about 8 ms at
64 pixels (longest task 112 ms on the 4× slowed CPU), so the page does not freeze; the built-in picture stays usable
throughout. The 128-pixel limit is unchanged. Pictures are decoded and processed in the browser only: the code sends
nothing over the network, stores nothing, and analytics has no picture fields. Real-device testing is still to do
(`beta-testing-checklist.md` item 4).

## 5. Remaining limitations

In `../m2d/known-limitations.md`. The most important: Linearia is a public beta and not a complete course; matrix
sizes are small on purpose; exact singular values only where AᵀA or AAᵀ is 2 × 2; measurements are on emulated, not
real, phones; if the strip's web font cannot load, the desktop strip can overflow between 741 and about 885 px (still
reachable); **no human verification has been done** (no mathematician, teacher, learner or screen-reader user has used
the pages, and the owner's worksheet and testing checklist are not yet done).

## 6. Product name and the case study draft

- **Linearia** remains the working name. It has **not** been cleared: no official trademark register has been searched,
  and web searches are not a clearance (`trademark-checklist.md`). If the search is not done before release, the
  descriptive name can be applied first: `node tools/rename-lab.mjs --name "Knovay Linear Algebra Lab" …` changes every
  public mention (lab data, product entry, strip, switchers) and no URL. Retested on scratch copies of the release
  candidate: unit, registry and Linearia browser tests pass; the longer name needs the phone label "Lin. Alg." and the
  strip's narrow layout raised from 740 to 800 px (`trademark-checklist.md` §5).
- The public technical case study was drafted in `docs/release-2.1/` and pushed with commit `1903e7a`, then moved out
  of the repository because it states who did what before the owner has approved that wording. It remains in that
  commit's history on the public branch; the history has not been rewritten (that needs the owner's request).

## 7. Deployment, after explicit approval only (brief §13)

Order: **knovay, then geoproof, physica, calculo, uil.** Stop at any critical failure and roll back (§8).

For each repository:

1. Verify the production commit (`git rev-parse origin/main` matches the table below), the release branch head (as
   approved), and that CI passed on that head.
2. Merge with a merge commit so the release can be undone as one: `git switch main && git pull && git merge --no-ff
   knovay-2.1/milestone-2d -m "Knovay 2.1: Linearia public beta" && git push origin main` (or a pull request merged
   with "Create a merge commit").
3. Wait for the GitHub Pages deployment of the new `main` to finish, and check that it succeeded.
4. Smoke test (below). A critical failure stops the sequence.

| Repository | Production `main` now (= tag `knovay-2.0`) |
|---|---|
| knovay | `a9ea207` |
| geoproof | `3692124` |
| physica | `923c6a0` |
| calculo | `04c9ae8` |
| uil | `82768aa` |

**After knovay, before any lab:** the Linearia hub; all 13 explorers; all 12 guided activities (each opens and its
first task responds); the linear algebra subject page; search for "eigenvalue", "singular value" and "least squares";
the Labs menu; one 2.0 page from each section (homepage, Explore, a subject, a game); no script errors in the console.

**After each lab:** its home page and one inner page; the strip lists six labs and Search; the Linearia link opens the
hub; the switcher (where present) lists Linearia.

## 8. Rollback

Undo in reverse order (labs first, then knovay), with `git revert -m 1 <merge commit>` and a push; no force-push and no
history rewrite. Full steps: `../m2d/rollback.md` §2. Backups outside the repositories: the 2C bundle, the verified
2D checkpoint (all five branches and the `knovay-2.0` tag) and a bundle of the release candidate heads. Learners'
progress is in their browsers and is not affected by a rollback.

## 9. After release (brief §14)

Check the pathway from step 1 to 14; links between explorers carrying exact values; progress saved and continued;
readouts on the presets (including diag(2, 0) and the hexagon); picture upload and Stop; navigation from every product
and back; no advertisements on Linearia pages; `https://knovay.com/sitemap.xml` lists 47 URLs and pages name
themselves canonical; no private material is served. Then: the deployed commit of each repository, a short release
report, and the Search Console steps in `search-console.md` (for the owner).

## 10. Tracked separately, not part of this release

- **The production Firestore rules review is still outstanding.** Production data security has not been verified;
  this release neither changes nor tests the production rules.
- The founder questionnaire, the licensing review (licence branches stay local), and the UIL email (drafted; to be
  sent by the owner).
- The trademark search (§6), the personal review worksheet and the beta testing checklist (owner).
- Milestone 3 (proposal only).
