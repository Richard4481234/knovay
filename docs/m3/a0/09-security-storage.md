# 9. Security and storage compatibility report

## 9.1 Security policies kept

| Policy | Status | Evidence |
|---|---|---|
| No `eval`, `new Function` or string timers | kept | the expression reader builds closures from a parsed tree; `tests/unit/calc-engine.test` feeds it hostile strings (`constructor(x)`, `__proto__`, `x.y`, `alert(1)`, deep nesting, control characters), all refused |
| `script-src 'self'` and the rest of the CSP | unchanged | the reference pages are generated with the site's CSP; the 3D view needs no exception (no workers, blobs or inline scripts) |
| No third-party runtime CDN | kept | the libraries are vendored and hash-checked; a test fails if any file of the 3D view, the engine or the reference lab imports from a web address or uses fetch, XMLHttpRequest, WebSocket or sendBeacon |
| No new database operations | kept | nothing in `assets/kv/calc`, `view3d`, `calc3d` or `labstore.js` talks to a network; the reference pages load no Firebase code |
| No accounts, analytics or tracking added | kept | none added; the reference lab is not even in the site's search |
| Private material | none added | the public repository gains code, docs, tests and generated developer pages only |

## 9.2 Untrusted input

| Input | Handling | Tests |
|---|---|---|
| Typed expressions | at most 200 characters, 120 symbols, 64 grammar levels; names must be the page's variables, a constant or a function; functions with jumps (floor, sign, min, max, atan2) refused with a message | `calc-engine.test` |
| Shared links (`#f=…&p=…`) | at most 600 characters; keys must be short lowercase words; values decoded defensively and read by the same reader; refusal shows a message and keeps the defaults | `view3d-camera.test` (12 hostile fragments), `calc3d.spec` (in the browser) |
| Progress files | at most 500 KB before reading; wrong format or a newer version refused; ids checked; counts capped (80 explorers and 50 investigations per lab, 20 labs); Linearia's id refused as a lab store; prototype names ignored | `labstore.test` |
| Stored records | damaged, foreign, newer or oversized records set aside under `…:unreadable` with a notice, never crash a page | `labstore.test` |

## 9.3 Storage compatibility

All of the following were tested (`tests/unit/labstore.test.mjs`, against fixtures written by the 2.2 code):

- **Old-format imports.** A 2.2 download file loads, with all 13 Linearia explorers and the lessons.
- **New-format exports.** These keep format "knovay-learning-progress" version 1 and add `labStores` only when a newer
  lab has progress. They load in 2.2 code, which ignores `labStores`, and in the new code.
- **Upgrade and rollback.** The new code never rewrites `kv-learn`. 2.2 code never reads or removes lab entries.
  An entry written before a rollback is found again after the next upgrade.
- **Storage quota failures.** Progress is kept in memory for the visit, and `status()` reports `not-saved`. Blocked
  storage reports `blocked`.
- **Corrupted records.** These are set aside with a "damaged" notice.
- **Malicious or oversized imported data.** This is refused, or trimmed to the caps.
- **Cross-lab separation.** Each lab has its own key. One lab's records cannot be read, changed or erased through
  another's store, and a record naming another lab is refused.
