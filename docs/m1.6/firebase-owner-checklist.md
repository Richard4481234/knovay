# Firebase: what I need from the console, and how the rules will be checked (Milestone 1.6)

Nothing in Firebase was changed. The production security rules have still not been seen by anyone working on Knovay
2.0, so they cannot yet be compared, merged or tested. This page says exactly what to copy from the console, what
has been prepared in the meantime, and what remains unverified.

## A problem the Milestone 1.6 review found in the earlier proposal

`firebase/firestore.rules.proposed` (Milestone 1.5) allowed the shared counter document `stats/site` to change only
its `visits` field. On project **geoproof-a2db0** no client writes `visits`: GeoProof adds to `visitors` (and to
`users` at sign-up), Calculo to `calculoVisits`, Math Games to `gamesVisits` and UIL Practice to `uilVisits`. Had the
proposal been deployed, every one of those counters would have stopped. It was never deployed. The proposal now
accepts each of those fields, one at a time and only by +1, and a new client-compatibility test writes each field
exactly as the labs do (`tests/rules/client-compat.test.mjs`).

## What to copy from the console (please send it privately, not in a commit)

Do these for **geoproof-a2db0** first (it carries almost everything), then for **physica-69f62**.

| # | Where in the console | What to send | Why |
|---|---|---|---|
| 1 | Firestore Database → **Rules** | The full rules text, and the "last published" date shown above the editor | the starting point of the merged candidate; nothing is merged without it |
| 2 | Firestore Database → **Indexes** → Composite, and Single field → Exemptions | the list (or "none") | the inbox and coach pages query by `createdAt` and by `coach` |
| 3 | Firestore Database → **Data** | only the names of the top-level collections, and the field names (not values) in `stats/site` | to find any collection the code inventory below missed |
| 4 | Authentication → **Sign-in method** | which providers are enabled; under **Settings**, the "Authorized domains" list and whether "Email enumeration protection" is on | sign-in must keep working on knovay.com and every subdomain |
| 5 | Authentication → **Users** | the UID of your own account only (geoproof-a2db0) | replaces the `OWNER_UID` placeholder. The inbox, settings and GeoProof responses pages recognise the owner in the browser by a SHA-256 hash of the sign-in email; that only decides what the page shows and is no protection: the rules must enforce it |
| 6 | **App Check** (Build → App Check) | whether it is registered, and whether Firestore enforcement is on | enforcement changes which clients can write at all |
| 7 | Project settings → **General** → Your apps; **Usage and billing** | the list of registered apps; the plan (Spark or Blaze) and any budget alert | unused apps and an unexpected bill are both risks |
| 8 | Google Cloud console → APIs & Services → **Credentials** → the "Browser key" | "Application restrictions" and "API restrictions" as shown | the key is public by design; restrictions limit where it can be used |
| 9 | Firestore → Rules → **Rules Playground** | the result (allow/deny) of the four simulations below | a quick live check of the most important properties, before any change |

Rules Playground simulations (geoproof-a2db0), all **unauthenticated** unless stated:

1. `get` on `/feedback/test` — should be **denied** (reports are private).
2. `create` on `/feedback/test` with `{"message": "x", "createdAt": request.time}` — should be **allowed**.
3. `update` on `/stats/site` setting `uilVisits` to the current value + 1000 — should be **denied**.
4. Authenticated as any UID that is not yours: `get` on `/users/<your UID>` — should be **denied**.

For physica-69f62 only rows 1, 3, 4, 6, 7 and 8 apply, and simulations 3 (with `visits`) and 4.

Account information (your UID, email address, API key restrictions) stays out of the public repositories: the
merged candidate keeps the `OWNER_UID` placeholder and the deployment instructions say where to substitute it.

## What happens when the rules arrive

1. The production rules are stored outside the public repositories and compared rule by rule with the client
   inventory below. Every operation a client performs must stay allowed; anything broader than that is listed for
   you to decide.
2. A merged candidate `firebase/firestore.rules.candidate` is written: the production rules, tightened only where
   the comparison shows a gap, with the issue-report, rating and counter sections from the proposal.
3. `tests/rules/client-compat.test.mjs` runs against it on the emulator (`RULES_GEOPROOF=firebase/firestore.rules.candidate`),
   together with the existing rules tests. It covers issue reports and ratings, the owner inbox, the visit
   counters, accounts, UIL teams with coach and student roles, unauthorized access and malicious input.
4. You get the diff, the test results and a list of anything still unverified. **The production rules stay as they
   are until you approve the complete candidate**, and deploying it is your action (Firebase console → Rules →
   paste → Publish), with the previous rules saved first so they can be restored in one step.

## What has been prepared now

- `tests/rules/client-compat.test.mjs`: 13 tests, one "works" test per client workflow and one "refused" test per
  role. Until a candidate exists it runs against the proposal plus a **test fixture**
  (`tests/rules/fixtures/client-derived-extra.rules`, and a Physica fixture) that grants only what the clients need
  on `users/**` and `uilTeams/**`. The fixtures exist so the tests themselves can be exercised; they are not a
  candidate, because the merged candidate has to start from what is in production.
- The proposal's counter rule, corrected as described above.
- CI runs all rules tests on the emulator with a `demo-` project id, which cannot reach production.

## Client inventory: every Firestore operation the sites perform

Project geoproof-a2db0 unless marked. "Anyone" means signed out is fine.

| Path | Operation | Who | Where in the code |
|---|---|---|---|
| `feedback/{id}` | create | anyone | knovay `assets/kv/kv-feedback.js:78`, geoproof `auth.js:25`, uil `knovay/uil-firebase.js:36`, knovay `games/lab/games-firebase.js:37` |
| `survey/{id}` | create | anyone | knovay `assets/kv/kv-feedback.js:78` (homepage rating) |
| `feedback`, `survey` | list newest first; update `status`/`statusAt`; delete | owner | knovay `inbox/inbox.js:67,162,172`; geoproof `responses.html:133` (survey list) |
| `stats/site` | `visitors` +1 | anyone | geoproof `auth.js:116` |
| `stats/site` | `users` +1 | at sign-up | geoproof `login.html:174,199` |
| `stats/site` | `calculoVisits` +1, read | anyone | calculo `calculo-visits.js:41,49`, `calculo-total.js:33` |
| `stats/site` | `gamesVisits` +1 | anyone | knovay `games/lab/games-firebase.js:26` |
| `stats/site` | `uilVisits` +1 | anyone | uil `knovay/uil-firebase.js:25` |
| `users/{uid}` | read, merge `favorites, quizBestPct, quizStats, quizStreak, email` | that user | geoproof `auth.js:122,162,175,183,187` |
| `users/{uid}` | read, merge `calculoFavs, calculoEmail, calculoUpdated` | that user | calculo `calculo-auth.js:54,59,62,80` |
| `users/{uid}` | transaction merging `uilSync`; merge `uilTeams`, `uilPrefs` | that user | uil `knovay/uil-sync.js:65,211,222,264,268`; knovay `settings/account.js:225` |
| `users/{uid}` | read, delete (account page) | that user | knovay `settings/account.js:70,198` |
| `uilTeams/{code}` | transaction create `name, school, coach, coachName, created, blocked: []` | a signed-in coach | uil `coach/index.html:686` |
| `uilTeams` | query `where coach == uid` | the coach | uil `coach/index.html:328`; knovay `settings/account.js:73` |
| `uilTeams/{code}` | get | signed-in students joining | uil `knovay/uil-sync.js:204`, `knovay/uil-work.js:51` |
| `uilTeams/{code}` | merge `asg`; `blocked` arrayUnion; delete | the coach | uil `coach/index.html:578,590,703,728`; knovay `settings/account.js:191` |
| `uilTeams/{code}/members/{uid}` | set `name, joined, updated, c` (+ `g`) | that student | uil `knovay/uil-sync.js:167,209` |
| `uilTeams/{code}/members` | list; delete a member | the coach | uil `coach/index.html:345,704,727`; knovay `settings/account.js:189` |
| `uilTeams/{code}/members/{uid}` | delete own membership | that student | uil `knovay/uil-sync.js:220`; knovay `settings/account.js:193` |
| `…/members/{uid}/work/{wid}` | set (no `fb`), list, delete | that student | uil `knovay/uil-work.js:52,74,78`; knovay `settings/account.js:92,100` |
| `…/members/{uid}/work/{wid}` | list, merge `fb`, delete | the coach | uil `coach/index.html:365,374,375,495,504` |
| physica-69f62 `users/{uid}` | set `favorites, notes, updatedAt` (no merge); read | that user | physica `physica-app.js:114,125,143,159` |
| physica-69f62 `stats/site` | `visits` +1, read | anyone | physica `physica-app.js:446,459` |

## Still unverified

- The production rules of both projects, and therefore whether any current write is refused today or whether
  anything is more open than it should be.
- Whether a student can currently read another student's progress, or grade their own work, in production.
- App Check, API key restrictions, authorized domains and billing settings (rows 4 to 8 above).
- Whether the production rules identify the owner by UID, or by email (then they must also require `email_verified`).
- Team codes are 6 characters from a 31-character alphabet (about 887 million codes). Any signed-in user who knows
  or guesses a code can read that team's document (name, school, coach name, assignments, removed UIDs), which
  joining needs; members' progress and work stay limited to the member and the coach.
- Firestore indexes in production (the queries above need only single-field indexes, which exist by default).
