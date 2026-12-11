# Firebase: what the sites use, how it was tested, and what to check in the console

Milestone 1.5 review, updated in Milestone 1.6. Nothing here changed a Firebase project, a security rule or a
production setting.

> **Milestone 1.6:** the exact console information still needed, the full client inventory and the new
> client-compatibility tests are in [docs/m1.6/firebase-owner-checklist.md](m1.6/firebase-owner-checklist.md).
> The 1.5 proposal's `stats/site` rule accepted only `visits` and would have stopped the GeoProof, Calculo, Math
> Games and UIL counters (they write `visitors`, `users`, `calculoVisits`, `gamesVisits`, `uilVisits`); it is corrected.

## What uses Firebase

Two Firebase projects are referenced in client code. Both web configs are public identifiers by design;
access is controlled only by each project's Firestore security rules.

| Project | Used by | SDK |
|---|---|---|
| `geoproof-a2db0` | knovay.com (issue reports, home-page feedback form, settings, owner inbox), GeoProof, Calculo, UIL Practice, Math Games | 10.12.2 |
| `physica-69f62` | Physica (accounts, favorites/notes sync, visit counter) | 12.15.0 |

Firestore paths written or read by the public sites:

| Path | Who writes | What | Who reads |
|---|---|---|---|
| `feedback/{id}` | anyone (Report an issue: knovay.com, GeoProof, UIL, Math Games) | `message, email, site, page, ua, createdAt` | owner inbox (`/inbox/`) |
| `survey/{id}` | anyone (knovay.com feedback form) | `rating, message, email, ua, createdAt` | owner inbox, `geoproof/responses.html` |
| `stats/site` | anyone: `visits += 1` once per browser (GeoProof, Calculo, UIL, Games) and per session (Physica, own project) | `visits` | anyone (shown on hubs) |
| `users/{uid}` | the signed-in user | favorites, notes, quiz stats, UIL progress journal | that user |
| `uilTeams/{code}/…` | team members and coach (UIL) | membership, submitted writing, scores | team coach / member |

Physica and Calculo have no "Report an issue" button (Milestone 2 recommendation).

## Changes in Milestone 1.5

**knovay.com (`assets/kv/kv-feedback.js`)**
- Validation before sending: message required and at most 5,000 characters; email optional, basic format,
  at most 254; page 2,000; user agent 512; rating a whole number 1–5. The form says what is wrong and marks
  the field (`aria-invalid`).
- Offline: nothing is attempted; the message says so.
- Slow network: after 12 s "Still sending… this is taking longer than usual"; after 45 s "We could not confirm
  it was received… if you send again, it may arrive twice". The original write keeps running; if it lands
  late, the form switches to the confirmation. A retry therefore cannot silently duplicate a report.
- Repeat clicks are ignored while a send is in flight.
- SDK blocked (filters, ad blockers): "The sending service could not load… Nothing was sent."
- Server refusal (`permission-denied`): "The server refused this submission. Nothing was saved."
- Staging (`<html data-kv-env="staging">`): submissions are kept in the browser as test data
  (`sessionStorage["kv:test-submissions"]`, `isTest: true`), never sent.

**GeoProof, UIL, Math Games report widgets:** offline message, 12 s "still sending" notice, no double sends;
field lengths clamped to the same limits.

**Physica:** Firebase is now loaded in the background. Previously the static imports meant that if
`www.gstatic.com` was blocked or unreachable (school filters, ad blockers, flaky networks) *the whole*
`physica-app.js` failed: no light theme, no Labs menu, no copy-link, no slider announcements. Now only
accounts, sync and the visit counter depend on Firebase; the sign-in dialog explains when it is unavailable.

## How it was tested

The Firestore emulator could not be downloaded in the development environment (its host is blocked there),
so client behaviour and rules were tested separately:

1. **Client behaviour, mock Firestore** (`tests/e2e/feedback.spec.mjs`; mock in `tests/fixtures/firebase-mock`):
   success with the exact field set, survey success, repeated clicks (report and survey: one write each),
   invalid input (no write), server refusal then successful retry, SDK blocked, offline (no write), slow write
   ("still sending" → "not confirmed" → late success, one write), staging (no Firebase request at all).
   Result: **11 passed** on desktop and tablet.
2. **Real SDK 10.12.2 smoke test** (same file): the actual SDK loads only when a report is sent, exposes the
   functions the code uses, and with the network to Google blocked the dialog ends in "not confirmed" instead
   of hanging. Passed.
3. **Unit tests** (`tests/unit/feedback.test.mjs`): validation, limits, field sets, distinct error messages,
   environment flag. 5 passed.
4. **Proposed security rules on the emulator** (`tests/rules/firestore-rules.test.mjs`, run by the CI job
   "Proposed Firestore rules (emulator only)" with project id `demo-knovay`, so it can never reach production):
   **passed on GitHub Actions** for the first push of the Milestone 1.5 branch.
5. **Staging copy** (`tests/e2e/staging.spec.mjs`): every Firebase import is replaced by a local stand-in; a
   GeoProof report and a home-page report were recorded as test data and no request left the staging hosts.

No test wrote to a production project.

## Security rules

The production rules are not in any repository and were not visible to this review, so they could not be
confirmed. `firebase/firestore.rules.proposed` covers `feedback`, `survey` and `stats/site` only and accepts
exactly what the current clients write:

- `feedback`, `survey`: create-only for the public, with an allow-list of fields, type and length limits,
  `createdAt == request.time` (no client clocks), optional `isTest == true`; read, delete and a
  `status`/`statusAt` update only for the owner, identified by **Auth UID** (placeholder `OWNER_UID`; replace
  it with the UID from Authentication → Users). The inbox code currently checks the owner by email address in
  the browser; the rules should rely on the UID.
- `stats/site`: public read; create with one counter equal to 1; update exactly one of `visits`, `visitors`,
  `users`, `calculoVisits`, `gamesVisits`, `uilVisits` by +1 (corrected in Milestone 1.6); no delete.

It does **not** cover `users/**` or `uilTeams/**`; those must keep their existing rules (merge, do not
replace). The rules were not deployed. Do not deploy them without comparing them line by line with the
current console rules.

The visit counter cannot tell people from scripts even with these rules (anyone can add 1 repeatedly), so it
should not be quoted as a usage statistic (for example on the About page).

## What to check in the Firebase console (exact places)

For **geoproof-a2db0** and **physica-69f62**:

1. **Firestore Database → Rules.** Copy the current rules into `firebase/firestore.rules.production` in a
   branch (do not deploy anything). Check:
   - `feedback` and `survey`: no public `read`, `list`, `update` or `delete`; create limited to the fields
     above with size limits. If `allow write: if true` or `allow read, write` appears anywhere, report it.
   - `stats/site`: updates limited to `visits` and to +1.
   - `users/{uid}`: `request.auth.uid == uid` for read and write.
   - `uilTeams/**`: members can only write their own member document and work; only the coach can score.
   - No catch-all `match /{document=**}` with `allow read, write: if true` (or an expiring test-mode rule).
2. **Firestore Database → Rules → Rules Playground.** Simulate an unauthenticated `get` on `feedback/x`
   (should be denied) and an unauthenticated `create` on `feedback/x` with a 6,000-character message
   (should be denied by the proposed rules).
3. **Authentication → Sign-in method.** Only the providers in use (Email/Password, Google) are enabled;
   **Authentication → Settings → Authorized domains** lists only `knovay.com`, the four subdomains,
   `localhost` and the `firebaseapp.com` domain.
4. **Project settings → General → Your apps.** Note any apps that are not in use.
5. **App Check** (Build → App Check): currently not referenced in code. Enabling enforcement would block
   scripted writes to `feedback`/`stats`; it needs the reCAPTCHA provider and testing first (Milestone 2).
6. **Usage and billing.** Confirm the Spark (free) plan, or a budget alert if on Blaze.
7. **Google Cloud console → APIs & Services → Credentials → Browser key.** Restrict the API key to HTTP
   referrers `https://knovay.com/*` and `https://*.knovay.com/*` (and `http://localhost/*` for development).

## Staging and tests never touch production

- The staging build replaces every `https://www.gstatic.com/firebasejs/…` import with a local stand-in that
  keeps writes in the browser (`tools/staging/firebase-stub`), and kv-feedback's own staging sink is on.
- The browser tests route Firebase to mocks or block it; the rules tests use the emulator with a `demo-`
  project id; CI has no Firebase credentials.
