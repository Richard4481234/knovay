# Knovay 2.2: post-release maintenance report

**Status: on branch `knovay-2.2/maintenance`, for review. Not merged, not deployed.** Production is Knovay 2.1
(knovay `b77c1e7`). The changes are small and keep the Proposal C design; nothing about ads, analytics, accounts,
Firestore, DNS, licences or attribution changed.

## 1. What changed (Part 1 of the brief)

| Item | Done | How |
|---|---|---|
| "Five labs, one platform" → "Six labs, one platform" | Yes | The heading is now a generated region: the number word is counted from the products in the registry, so it follows if a lab is added. |
| Matrix transformations, Eigenvalues and eigenvectors, the SVD among the homepage flagships | Yes | Added to `data/curation.json` (11 flagships now). Previews were taken from the explorers themselves, as for the other flagships (`assets/kv/previews/*.webp`, 12–20 KB each). The transformations card comes fourth, after the three introductory ones; the eigenvalue and SVD cards close the list. The sentence above the cards no longer says that "the advanced ones" have a write-up (the new advanced cards have none); it says several do. |
| Links to Linearia's guided activities and pathway from the homepage | Yes | Under "Guided paths", after the GeoProof paths: Linearia's 14-step pathway and its 9 guided activities, linked to the hub (`#la-path-h`, and a new `#la-lessons-h` on the hub's "Guided lessons" heading). Both numbers come from `content/linear-algebra/lab.json` and the lessons. |
| Linearia's panel links to its three flagships | Yes | The panel's examples are the three flagships; a test checks them against the flagships marked in `lab.json`. |
| Displayed resource counts generated from the registry | Yes, with one exception, now checked | See §2. |
| UIL offline service worker | Investigated; no change needed | See §3. |
| Ad-free configuration and existing functionality | Kept | No ad code; the ads switch is still off; all test suites pass (§4). |
| Knovay 2.1 release tag | Prepared locally; not pushed | See §5. |

Two layout faults from the 2.1 release were found while doing this and fixed, because they made "six labs" look
wrong: the lab panels were laid out for five (six left one panel alone on a row at desktop width and broke the
tablet grid), and Linearia's panel had no colour of its own, so it showed in GeoProof's blue. The panels are now
three across (two across on tablets, one on phones), and Linearia's panel uses Linearia's own ink (`#4A6610`; white
text 6.6 : 1).

Also: the Explore page's description named five labs; it now names every lab from the product list. The
unpublished About page (still `noindex`, wording awaiting your approval) lists Linearia with its count from the
registry, says "six labs", and its timeline gains one line for Knovay 2.1.

## 2. Resource counts

Every count on knovay.com is either a generated region filled from the registry at build time or a `{{count:…}}`
token. The existing test "content counts on pages come from the registry" fails if the lab counts (77, 67, 23, 37,
36 and the totals) appear on the homepage outside a generated region, and the new tests check the heading and the
new links against the data. Checked: the hero figures, "253 resources in all", each lab panel's count, the guided
path count, the Explore page's title, description and status line, the subject index and subject pages, the About
page's figures, Linearia's hub facts.

The exception is on the lab sites themselves: GeoProof's and Calculo's home pages write each group's count by hand
("35 explorers", "5 labs"). Generating those would mean a build step in two more repositories, which is more than a
small maintenance change. Instead, a new test (`tests/content/home-counts.test.mjs`) checks that each group's number
equals the cards listed in that group, and that the groups add up to the registry's count for that lab. They do
today (GeoProof 77, Calculo 23), and the test runs in every lab's CI, so they cannot drift unnoticed. Physica shows
no counts; UIL's numbers are question counts from its own build, not resource counts.

## 3. UIL offline support (service worker)

**Finding: UIL's service worker works; the failure seen after the 2.1 release comes from the browser it was seen
in.** No change to UIL was made.

- In ordinary Chrome (headless, on a local copy of production UIL `d408b55`, served from `localhost`): `/sw.js`
  registers and activates, the install step stores the 15 shell files, the start page reloads with the network
  switched off, and a page never visited shows UIL's own "You're offline" page. That is the designed behaviour.
- In the Claude desktop app's built-in browser (user agent `Claude/19.9903.1 Chrome/156`): registration fails with
  "An unknown error occurred when fetching the script", although the same browser fetches `/sw.js` with status 200
  and the page is a secure context. The error is raised before the script runs, so it is not caused by the script's
  content. UIL catches the error (`register(...).catch(...)`), so the site works normally, only without offline
  support, in that one browser.
- The 2.1 release changed one line of UIL (the switcher entry), which cannot affect registration.

To be sure on real devices, the beta testing checklist's "slow connection" and "older browser" items can include:
open UIL Practice in Chrome, Edge or Safari, choose "Practice offline", save one contest, then switch the device to
airplane mode and open it. That has not been done yet.

## 4. Checks

| Check | Result |
|---|---|
| `npm test` (unit and content) | 174 of 174 passed (4 new: Linearia's panel and flagships, the homepage's pathway and activity links, the lab home-page group counts) |
| Browser tests touching the homepage (home, site, axe, visual, CSP) | 148 passed, 0 failed; the flagship and panel counts are now taken from the data, not typed |
| CI on the branch (all four jobs) | passed, run 48992633485 |
| `npm run check`, `npm run verify` | registry valid (272 items, 0 warnings); generated files up to date |
| `npm run release:check` against production 2.1 | 0 problems |
| Pages wider than the screen at 390 and 1280 px | none |

Screenshots of the changed sections (lab panels at 1280, 1000 and 760 px; flagships; the Linearia line under Guided
paths) are in the review package.

## 5. The Knovay 2.1 tag

No `knovay-2.1` tag existed. Annotated tags `knovay-2.1` were created in all five repositories on the released
commits (knovay `b77c1e7`, geoproof `1eb7b21`, physica `46d4af2`, calculo `d66df3d`, uil `d408b55`), but pushing them
was refused by this session's GitHub access (HTTP 403 on tag pushes; branch pushes work). They exist only in this
workspace. To create them yourself, either push from a clone with
`git tag -a knovay-2.1 <commit> -m "Knovay 2.1: Linearia public beta" && git push origin knovay-2.1` in each
repository, or on GitHub open the repository's **Releases → Draft a new release**, type `knovay-2.1` as a new tag,
choose the commit above as the target, and publish. (The `knovay-2.0` tags are lightweight tags; either kind works.)

## 6. Release

When you approve, merge `knovay-2.2/maintenance` into knovay's `main` with a merge commit, as for 2.1. Only knovay
changes; no lab repository is touched. Rollback is `git revert -m 1 <merge>`.
