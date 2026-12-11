# Known limitations and open items (Milestone 1.6)

Nothing here blocks a release on its own, except where marked **decision needed** or **before release**.

## Decisions and approvals needed from you

| Item | Status | Where |
|---|---|---|
| Merge and deploy Knovay 2.0 | **decision needed**; nothing merged or deployed | `docs/DEPLOYMENT.md` |
| Advertising | **decision needed**; candidate is ad-free, in separate commits | `advertising-comparison.md` |
| About page wording and attribution | **decision needed**; public candidate names no one and is `noindex` | private `ATTRIBUTION-FOR-REVIEW.md`; `about-and-attribution` notes in the report |
| Firestore production rules | production rules not yet seen; no merged candidate yet | `firebase-owner-checklist.md` |
| Licences for knovay, physica, calculo, uil | no licence file (all rights reserved by default); GeoProof is MIT | About page, "Source code and licences" |

## Technical limitations

- **UIL generator (before release, or before the next regeneration):** the layout-shift fix lives in generated files;
  `build_web.py` is not in the repository. Regenerating without porting the fix undoes it (`uil-cls.md`).
- **Firebase:** client-compatibility tests run against a client-derived test fixture for `users/**` and `uilTeams/**`,
  not against production. Whether production is too open, or refuses something a client does, is unknown.
- **Advertising cost:** the network cost of AdSense could not be measured here (ad hosts unreachable; measuring the
  live site would create ad impressions). Revenue is unknown.
- **Accessibility:** automated (axe-core) and scripted checks only. No screen-reader testing by a person, no Windows
  High Contrast check, and lab pages were not zoom-tested in this milestone.
- **Mathematics:** five flagships and the black-hole page were reviewed in depth; other simulations, especially
  Physica pages with schematic pictures (optics, relativity), have not had the exact-versus-drawn treatment.
- **Previews** on the homepage are screenshots of the simulations; when a simulation's look changes, rerun
  `tools/previews/capture.js` and `make.py`.
- **Pages with their own older design:** Math Games, Settings, Inbox and the privacy page keep their pre-2.0 headers;
  the lab pages keep their "Knovay labs" strip rather than the new navy header.
- **Visit counters** cannot tell people from scripts and are not quoted anywhere as statistics.
- **Feedback and rules tests** that need the Firebase emulator or SDK run in CI only (the emulator cannot be
  downloaded in the development environment).

## Design weaknesses

- The phone homepage is long; the eight guided paths take the most space.
- The hero search placeholder is cut off on phones.
- Subject tiles use simpler SVG thumbnails than the flagship previews.
- The Labs menu opens on click only.

## Evidence not available

No visitor numbers, learning outcomes, classroom partnerships or testimonials exist, and none are claimed on the site
or in the portfolio drafts.
