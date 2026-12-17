# 10. Outstanding decisions

**Update, 14 December 2026:** D1 and D2 are settled: you accepted and approved the merge, and the release is live
(`e9c3b00`). D3–D7 remain open.

Decisions from your 3C.1 brief (§1) are applied and not repeated here: the Calculo 3D introduction as written; C6
unmarked, no badges; the Linearia link with your wording (applied in the release candidate, not published separately);
Genz–Malik. What is left for you:

## D1. The performance exceptions (your conditional acceptance)

After one bounded pass (§3), measured in headless Chrome at 4× CPU slowdown:

- **Met:** load total blocking time ≤ 200 ms on every page as a median (89–170 ms, was 116–490 ms; single trials up
  to 238 ms); JavaScript per frame
  with WebGL ≤ 2 ms median, ≤ 6 ms p95; LCP ≤ 0.72 s (C6; 0.30 s or less elsewhere); CLS ≤ 0.07; in rapid input, the page always ends on the last input.
- **Not met:** single long tasks above 50 ms remain on every page:
  - at load: longest 121–188 ms (the 3D view's set-up and the first meshes, and C6's map drawing);
  - during an example: up to 54–119 ms;
  - with the Canvas fallback: JavaScript per frame above 8 ms on C2–C5 and C7 at 4× (medians 8–27 ms), as for the 3B pages.
- **Slightly slower:** C6's results arrive about 20–40 ms later than before at 4×, because the sign of det J is now
  decided in the worker before the integrals start (they depend on it). The page itself responds sooner.

Options: accept after the device test confirms the pages feel responsive on real phones; or ask for a second pass,
which would mean moving mesh generation into a worker (a larger change to the shared 3D view, which this brief ruled
out for 3C.1).

## D2. Releasing 3C with 3C.1

Merging `knovay-3/3c-integrals` into `main` publishes it on knovay.com (GitHub Pages builds `main`). Recommended order:
device results first (D1), then the merge, then the live checks in `11-release-and-rollback.md`. Nothing will be merged
or deployed without your explicit approval.

## D3. The release's name and changelog

The previous releases were named Knovay 2.2 and 2.3. `CHANGELOG.md` has had no entry since 2.1. Shall the release be
"Knovay 2.4", and shall I add a CHANGELOG entry for 2.2–2.4 at the merge? A tag cannot be pushed from this workspace;
you can create one on GitHub after the merge if you want it.

## D4. Small inputs in C1

C1's three radio buttons and two checkboxes are 15 × 15 px, inside labels that activate them (the radio labels are
40 px high, the checkbox labels 24 px). They meet WCAG 2.5.8 if the label counts as the target, and that is a judgment.
Enlarging them means changing styles shared with the 3A pages. Leave as is, or enlarge (a small, site-wide CSS change)?

## D5. Forced colours (high contrast)

In Windows high-contrast mode, text, buttons and inputs follow the system colours, but the SVG maps and the 3D view keep
their own colours, as browsers do. They stay legible. Adapting the maps' lines and fills to the system colours is
possible with a few CSS rules, with care for the meaning of the colours (green region, orange cell, red fold). Leave
as is, or adapt the maps?

## D6. Screen-reader testing

Instructions for NVDA, VoiceOver and TalkBack are in §6.4. No one has tested yet. Before the release, after it, or not
for 3C?

## D7. Milestone 3D

A preliminary proposal is in `12-milestone-3d-proposal.md`. Nothing has been implemented. Its own decisions are in §12.10
there.

## For your information (no decision needed)

- The private claude.ai copy of the device check is visible only to you. This workspace cannot share it. If testers
  should open it on their own accounts, share it from its page on claude.ai.
- `docs/m3/3c/` is kept as the record of 3C. A note at its top points to this package where 3C.1 supersedes it
  ("certified bound", the Linearia patch "not applied", the C4 timing).
