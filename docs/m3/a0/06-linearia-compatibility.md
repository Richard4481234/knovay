# 6. Linearia backward-compatibility report

**Result: Linearia's published pages are byte-identical to Knovay 2.2, its saved progress is read and kept
unchanged, and its behaviour tests pass.** Details and evidence below.

## 6.1 Pages

- `tests/content/labs-3a0.test.mjs` compares the SHA-256 of 28 generated files with the release `bdd0fd3`:
  - the Linearia hub;
  - its 13 explorer pages;
  - its 9 guided-activity pages;
  - the subject page;
  - Explore, the homepage, the registry and the sitemap.
  All are identical.
- `npm run verify` regenerates every page and finds them all up to date, so the refactored build produces exactly
  what is committed. Two kinds of file differ from 2.2, both intended:
  - the new developer pages under `dev/`;
  - `/learn/`, whose only change is its script's hash (`assets/kv/learn/index.js?v=…`).
- Shared modules changed (`expr.js`, `learn/index.js`) are referenced by entry modules without a version in the
  import, so Linearia's HTML is unchanged by them. Their behaviour is what the tests below cover.

## 6.2 Behaviour

| Suite | What it covers for Linearia | Result on the 3A.0 branch |
|---|---|---|
| Unit and content (`npm test`) | engine, exact arithmetic, lessons, registry, hub, pathway, Knovay 2.2 counts | see report 8, §8.1 |
| `linear-algebra.spec`, `linearia-2c.spec`, `linearia-2d.spec` (browser) | every explorer, keyboard, sharing links, investigations, progress | see report 8, §8.1 |
| `learn.spec` (browser) | lessons, download/load/erase of progress | see report 8, §8.1 |
| Linearia's independent verification (CI) | 2C and 2D cross-checks with NumPy, planted errors | CI run in the final report |
| `compile()` and `readNumber()` regression (`calc-engine.test`) | lesson answers read exactly as before; Greek letters still refused in lessons | pass |

## 6.3 Saved progress

- `progress.js` is unchanged; a test pins its hash to the 2.2 release, so every compatibility claim is about the code
  learners already have.
- A browser record written by 2.2 code (lessons, a bookmark, records, and all 13 Linearia explorers) loads with
  nothing lost. Using a newer lab's store, downloading and erasing that lab leave `kv-learn` byte-identical
  (`labstore.test`).
- Download files written by 2.2 load in the new code. Files written by the new code load in 2.2 code, which ignores
  the `labStores` part. With no newer-lab progress, the new download is byte-identical to 2.2's.
- Rollback: if this branch were deployed and then reverted, 2.2 code never reads or removes the newer labs' entries,
  so they are found again after the next upgrade. Linearia's record is never touched by the new code.

## 6.4 What Linearia does not get from 3A.0

Linearia's explorers still draw with their own SVG views (`space3.js`, `plane.js`). Nothing was migrated to `view3d`:
the brief asks not to rewrite working systems, and the SVG view remains right for Linearia's light scenes.
