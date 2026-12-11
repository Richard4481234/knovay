# Knovay 2.0 — Milestone 1.5 report: release readiness

Date: 2026-12-10. Scope: the Milestone 1.5 specification (17 sections). Nothing was merged into `main`, nothing
was deployed, no DNS, Firestore rule or AdSense setting was changed, no paid service was added, and no
educational resource was deleted.

**Decisions waiting for you**
1. Homepage direction: proposal **A** ("Lab bench"), **B** ("Three labs side by side"), or a mix
   (screenshots in `design-proposals/`). Not implemented on the release branch until you choose.
2. Production release approval (checklist in docs/DEPLOYMENT.md).
3. Advertising: reduced or ad-free (docs/ADVERTISING.md; needs your AdSense revenue figures).
4. Firebase: run the console checks (docs/FIREBASE.md) and decide whether to adopt the proposed rules.
5. About page: answer the questions at the end of the private draft (`about-draft/ABOUT-DRAFT.md`).
6. Remote staging: whether to set up one of the options in docs/STAGING.md (all need accounts or DNS).

## 1. Repositories, branches and commits

| Repo | Milestone 1 (pushed) | Milestone 1.5 branch head | Rollback point on GitHub | `main` (unchanged) |
|---|---|---|---|---|
| knovay | `knovay-2.0/milestone-1` 12c4898 | `knovay-2.0/milestone-1.5` (head of the branch; see `git log`) | `knovay-2.0/rollback-pre-2.0` | a6bbffd |
| geoproof | 88847de | 72717f5 | same name | a6ba574 |
| physica | 855d070 | f03acca | same name | 696d338 |
| calculo | 80df60e | 0c752b0 | same name | 50a7f4c |
| uil | 6ff8c67 | 1ebb8c1 | same name | b656fe0 |

Also pushed (knovay): `knovay-2.0/m1.5-design-a` 3f25b4f and `knovay-2.0/m1.5-design-b` 4a292cc.

Verification: remotes and owners confirmed (`Richard4481234/*`, public, default branch `main`, Pages on `main`).
The Pages API is not reachable from this environment, so Pages settings were confirmed from the Actions history:
every run of the only deployment workflow ("pages build and deployment") and every deployment came from `main`, and
pushing the 2.0 branches created none. No force push was used. Tag pushes were refused by the network proxy, so the
rollback points are branches.

## 2. What changed (summary)

**Accessibility (all five sites).** 416 unlabelled sliders and number inputs now have names with units (spoken as
words) and announce values with units; GeoProof diagrams are no longer hidden from assistive technology and say how
to use them from the keyboard; text contrast raised to AA in light and dark themes across GeoProof (303 colour
fixes, diagram colours untouched), Physica's light theme and Calculo; button names match their visible text; Math
Games Hanoi, Minesweeper and Eyeball fixed. Automated serious+critical findings across all 252 pages:
**light 1,767 → 0, dark 1,221 → 0** (details in
docs/accessibility/REPORT.md). This is not a claim of WCAG conformance; manual checks are listed separately.

**Reliability.** Feedback forms validate input, handle offline, slow and failed sends honestly and never double-send;
Physica keeps working when Firebase cannot load (previously its whole app script failed); 3-D pages explain when
WebGL is off.

**Mathematical correctness.** Two real defects found by the new verification and fixed: the ε–δ lab could report a
"largest δ" about 1% too large (one that does not work); the orbital lab showed exact Kepler elements for orbits that
enter its softened centre (now flagged). 19 numerical checks of five flagship simulations pass.

**Performance.** Comparable benchmarks (same conditions for all versions). Homepage mobile LCP 852 → 636 ms after
removing font preloading; Math Games CLS 0.23 → 0; Physica Projectile CLS 0.074 → 0.010 and TBT 68 → 16 ms.

**Platform engineering.** One source for the shared navigation on 185 lab pages with drift checks; CI in all five
repositories (green); a staging copy of all five sites that never touches production services; a meta CSP on
generated pages; three.js self-hosted; secret scanning; a privacy-first analytics layer (off).

**Metadata.** Written level criteria; 13 draft levels revised; UIL items are "contest categories".

## 3. Design proposals

Two homepage directions with desktop and phone screenshots (light, plus dark for desktop), pros and cons, delivered
earlier and included again in `design-proposals/`: **A — "Lab bench"** (navy platform header, product row, a large
tabbed demo figure, flagship strip, coloured subject tiles) and **B — "Three labs side by side"** (single light header
with a Labs menu, all three demos visible at once, colourful lab panels). Both: subject colours, larger demos with
instructions and "Open in …" buttons, the report button icon-only and hidden on phones, phone page length
7,600–7,900 px vs 12,300 px today, axe clean in light and dark. **Waiting for your selection.**

## 4. Staging

Local multi-host staging works now: `node tools/staging/build.mjs && node tools/staging/serve.mjs`, then
http://knovay.localhost:8080/ (docs/STAGING.md). Noindex everywhere, AdSense removed, Firebase replaced by a local
stand-in (test data stays in the browser). 16 automated tests prove no request leaves the staging hosts and no link
points to production. Remote staging options (free hosting, or staging subdomains with DNS) need your approval.

## 5. Firebase (docs/FIREBASE.md)

Client behaviour tested with a mock Firestore (11 browser tests) and the real SDK 10.12.2 (smoke test); proposed
rules for `feedback`, `survey`, `stats/site` tested on the emulator in CI (5/5). Production rules were not visible and
were not changed. Console checklist provided (rules, authorized domains, API key restriction, App Check, billing).

## 6. Security (docs/SECURITY.md)

three.js self-hosted (fixes the missing-SRI finding); CSP on Explore and subject pages (tested: blocks injected
script); CSP limits on GitHub Pages documented (no `frame-ancestors`, no report-only via meta); secret scan of all
five repositories: 0 findings; `npm audit`: 0; owner identified by UID in proposed rules; Firebase API key
restriction and SDK version unification recommended.

## 7. CI (docs/CI.md)

Pull requests and development-branch pushes in all five repositories; read-only token; never deploys. First runs:
knovay failed twice for real reasons (scanner self-match; CSP blocked the axe injection), fixed; then all five green.

## 8. Performance (docs/PERFORMANCE.md)

Original vs Milestone 1 vs Milestone 1.5, identical conditions, 12 pages × 2 profiles × 3 runs. Findings: the
first-party size increase is real but total transfer halved (212 → ~100 KB on the homepage) and third-party
requests went from 7 to 0; the Milestone 1 LCP increase came from font preloading, now removed; UIL pages have large
pre-existing layout shifts (CLS up to 1.15) with a diagnosis for Milestone 2; Math Games options evaluated, only the
low-risk font gate implemented.

## 9. Advertising (docs/ADVERTISING.md)

Ads exist on 5 pages only (home, privacy, three lab hubs); none on any simulation, game or contest page. Current vs
reduced vs ad-free compared; Google's COPPA and EEA/UK consent requirements summarised with sources; recommendation:
remove the loader from the privacy page and decide reduced vs ad-free from revenue data. No AdSense setting changed.

## 10. Metadata (docs/METADATA.md)

Criteria based on prerequisites; 34 Introductory / 100 Intermediate / 33 Advanced among the 167 simulations; counts:
247 resources = 167 simulations + 37 games + 36 UIL contest categories + 7 supporting pages.

## 11. Analytics (docs/ANALYTICS.md)

Existing counters inspected (unreliable as usage data); 8-event schema with coarse buckets; no raw search terms, no
identifiers; off by default; consent considerations for your decision. No engagement data was available or reported.

## 12. About page and flagship documentation

Private About draft with verified facts only, Git-based attribution (including AI assistance, as recorded in commit
history), credited libraries, and questions for you; not committed to the public repository. Flagship write-ups for
the double pendulum, orbital mechanics, Morley's theorem, ε–δ and Taylor approximation, with screenshots and an
expansion proposal (linear algebra first).

## 13. Test results

| Suite | Before Milestone 1.5 (M1 code) | After |
|---|---|---|
| Registry validation | ok (247 items, 240 counted, 0 warnings) | ok, plus generated-file verification |
| Unit, math, content (`npm test`) | 52 passed, 0 failed, 0 skipped | 75 passed, 0 failed, 0 skipped |
| Browser (Playwright, 3 sizes) | 101 passed, 0 failed, 31 skipped | 174 passed, 0 failed, 159 skipped (viewport-limited by design, each with a stated reason) |
| Firestore rules (emulator, CI) | — | 5 passed |
| Flagship numerical verification | — | 19 passed (2 failed before the ε–δ fix) |
| Full axe sweep, 252 pages × 2 themes | light 1,767 / dark 1,221 serious+critical nodes | light 0 / dark 0 |

Skipped browser tests are viewport-limited duplicates by design (for example the full accessibility matrix runs on
desktop only); none was skipped to hide a failure, and no test was weakened or deleted. The axe test injection now
bypasses the page CSP (the CSP itself has its own unbypassed test).

## 14. Known limitations

- Automated accessibility checks are not a conformance audit; screen-reader and real-device checks are not done.
- Canvas-based simulations have text readouts but no full text alternative of the picture; GeoProof readouts are not
  live regions yet.
- UIL pages: large layout shifts (pre-existing).
- Math Games is still one 823 KB page; code splitting is a Milestone 2 task.
- CSP only on generated platform pages; not on pages with AdSense or the labs.
- Production Firestore rules unverified; visit counters unreliable.
- Remote staging not set up; no field (real-user) performance data.
- Benchmarks are lab numbers from one machine (3 runs); ads excluded from all versions.
- The black-hole page's lensing picture is a schematic (its numbers are exact); it should be labelled as such.
- Level ratings remain drafts until you review them.

## 15. Release checklist and rollback

See docs/DEPLOYMENT.md: checklist, release order (knovay first), smoke tests, one real test report, Search Console;
rollback by reverting merge commits (no history rewrite), labs before knovay.com.

## 16. Recommendations for Milestone 2

1. Implement the chosen homepage design on the 1.5 branch, re-run the release checks.
2. UIL layout shifts (CLS up to 1.15): fix in the UIL page generator.
3. Math Games: split per-game code, pre-render the hub, landing pages per game (keep `#hash` URLs).
4. Accessibility: live regions for lab readouts; text alternatives for key canvas states; run the manual checks.
5. Report-an-issue on Physica and Calculo (they have none).
6. Firebase: one SDK version; App Check; API key restriction; rules in the repository with CI tests for all paths.
7. Self-host the lab pages' Google Fonts; CSP for labs after moving inline scripts into files.
8. Analytics: decide on consent and an aggregate sink, or keep it off.
9. Expansion: linear algebra module (docs/flagship/README.md), specified and verified before building.

Do not start Milestone 2 until the release-readiness review is complete.
