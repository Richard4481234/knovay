# Post-release maintenance check (Knovay 2.1, part 1)

Checked 10 December 2026, before any Milestone 2A work. Nothing in production was changed.

## Deployments

| Repository | `main` | Deployed (GitHub Pages) | Tag `knovay-2.0` | Rollback branch `knovay-2.0/rollback-pre-2.0` |
|---|---|---|---|---|
| knovay | a9ea207 | a9ea207, success | a9ea207 | a6bbffd |
| geoproof | 3692124 | 3692124, success | 3692124 | a6ba574 |
| physica | 923c6a0 | 923c6a0, success | 923c6a0 | 696d338 |
| calculo | 04c9ae8 | 04c9ae8, success | 04c9ae8 | 50a7f4c |
| uil | 82768aa | 82768aa, success | 82768aa | b656fe0 |

## Public pages

The homepage, /explore/, /subjects/ with the geometry, calculus and mechanics subject pages, /about/technology/,
/games/ and /privacy.html each returned 200, carried the correct canonical URL, had no ad code, and were indexable
(no `noindex`). The header links pointed where they should. All 209 thumbnail images referenced by the registry
returned 200.

Ad-free is preserved: Milestone 2A adds no ad code, and the new pages carry none.

## UIL service worker

During the 2.0 smoke test the UIL Practice service worker did not appear to take control in the Claude desktop
app's built-in browser. Investigation:

- `sw.js` is unchanged by the 2.0 release.
- In headless Chrome against a local copy of the UIL site (`http://uil.knovay.localhost:8090`), the worker
  registered, activated, controlled the page, and served the start page with the network turned off. Caches
  created: `uil-shell-c2b8e41d7f05`, `uil-pages-v1`, `uil-data-v1`.

Conclusion: the worker works in Chrome. The earlier result is most likely a limitation of the embedded browser
(which may not keep service workers), not a fault in the site. It has not been confirmed on a phone or in
Safari. No change was made.

## Not changed, as instructed

- Production Firestore rules: unchanged, waiting for the owner's copy for review.
- No new database writes, no new student information collected; the lessons keep progress only in the browser.
- Founder attribution and licensing: kept separate. The licensing proposal branches remain local and unpushed.
