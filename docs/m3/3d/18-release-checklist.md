# 18. The Knovay 2.5 release checklist

Nothing in Milestone 3D is merged or deployed. This is the order of operations for the day you decide to release
it, with the things that must be true first. Steps marked **you** are yours; the rest I can do on your word.

## Before anything is merged

| | Item | State |
|---|---|---|
| 1 | **you** — Read the eight explanations as a teacher (`16-human-review-worksheet.md`) | outstanding |
| 2 | **you** — Approve the public wording (`05-public-wording.md`): four strings | outstanding |
| 3 | **you** — One phone run of the device check (`08-device-testing.md`) | outstanding |
| 4 | **you** — The 3C device checklist, still unanswered from that milestone | outstanding |
| 5 | **you or a tester** — Screen-reader pass (`09-screen-reader-checklist.md`), about 20 minutes | outstanding |
| 6 | Verification green: 5,865 exact, 890 floating, 0 failures, 63/63 planted | **done** |
| 7 | Whole suite green: 353 unit, 463 desktop, 188 phone, 84 tablet, 0 warnings | **done** |
| 8 | CI green on the branch head | **done** |
| 9 | Known limitations written down and visible (`15-known-limitations.md`) | **done** |
| 10 | No new database write, no new data collected, no paid service, no DNS change | **done** |

Items 1–5 are the ones no amount of my testing can replace.

## The release itself

1. **Update the public wording** — the four strings from `05-public-wording.md`, exactly as approved; `npm run
   build`; commit on the branch.
2. **Re-run everything**: `npm run check`, `npm test`, `npm run verify:calc3d`, `npm run verify:la`, and the three
   browser projects. All must be green.
3. **Push and wait for CI.** All five jobs green on the branch head.
4. **Merge to `main`** with an ordinary merge commit — no rebase, no force-push, no history rewritten.
5. **Watch the deployment**: the "pages build and deployment" run for the merge commit must succeed.
6. **Check it live** on knovay.com, as after 3C.4: the hub lists 30 explorers and 10 activities; D1 and D8 load and
   compute; one activity opens and its simulation draws; the beta notice reads as approved; nothing is wider than
   the screen at 320 pixels.
7. **Record it**: a CHANGELOG entry for 2.5 with the published commit and the deployment time, committed to `main`
   as a documentation-only change, as 2.4 was.
8. **Tag it**: `knovay-2.5` on the published commit. My tag pushes have been refused before (`docs/release-2.4/
   tags.md`), so the commands are written out for you to run rather than attempted again.

## What the release changes for a visitor

- Eight new pages under `/calculo-3d/` and three under `/learn/`, all free and with no account.
- The hub, the subject page and every explorer's beta notice carry the new wording.
- `data/registry.json`, the sitemap and the search index gain eleven entries.
- Three new JavaScript modules per new page, two new workers, and about 80 KB of new code in total, all served from
  knovay.com itself. No new third-party request, no CDN, no key in frontend code.

## What it does not change

DNS, AdSense, the Firebase configuration, the production Firestore rules, the licence of any repository, anything
in the separate Calculo repository, or any existing URL. Every link that worked before still works.

## If something is wrong after the release

`19-rollback.md`, which is written to be usable without me.
