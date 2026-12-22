# 4A.0 — how to send me the production Firestore rules, safely

The production rules have never been reviewed. They live only in the Firebase console and have not been visible
to any session, so every statement made about Knovay's data security so far has been about
`firebase/firestore.rules.proposed`, not about what is actually enforced. That gap is why this review is tracked
as its own high-priority workstream rather than folded into a milestone.

**Nothing changes in production as a result of sending them.** This is a read-and-review step. I will not change
production rules, and will not ask you to, without your explicit approval on a specific diff.

## What to send

One thing: the **text of the rules** for the Firebase project the live sites use.

```
Firebase console → your project → Firestore Database → the "Rules" tab → select all the text → copy
```

Paste it into the chat, or save it as a `.txt` file and attach it. If you have the Firebase CLI signed in, this
writes the same text to a file:

```sh
firebase firestore:rules get --project <your-project-id> > production.rules.txt
```

If there is more than one Firebase project behind the sites, send each one's rules and say which is which.

## What NOT to send

Never send me any of these, and I will never ask for them:

- **Service-account JSON** (`*-firebase-adminsdk-*.json`) — a full-access credential.
- **CI or deploy tokens** (`firebase login:ci` output, `FIREBASE_TOKEN`).
- **Passwords, recovery codes, or two-factor codes** for the Google account.
- **Any document contents** — real feedback entries, survey answers, user records. The review is about the
  rules, not the data. If you want me to look at a document's *shape*, invent an example.
- **The Authentication → Users list**, or any user's email address or UID. See the note on the owner UID below.

The web config block in the site's own source (`apiKey`, `projectId`, `appId`) is already public in every
published page, so there is nothing to protect there and nothing to send.

## One thing worth masking

The rules may contain the owner's Firebase Auth UID, in a line like:

```
request.auth.uid == 'K3m9...'
```

A UID is not a password and cannot be used to sign in, but it identifies you and does not need to be in a chat
log. Replace it with `OWNER_UID` before sending, exactly as the proposed rules file does. Tell me you have
replaced it, so I do not report it as a difference from the proposed rules.

If the rules use an email address instead of a UID, mask that too (`OWNER_EMAIL`) and say so — matching on an
email address is itself worth discussing, and I can raise it without seeing which address it is.

## What I will do with them

1. Read them against `firebase/firestore.rules.proposed` and report every difference, in both directions.
2. Check them against what every live client actually writes — knovay.com, GeoProof, UIL Practice, Math Games
   and the owner inbox — so that a tightening does not break a working page.
3. Run them against the emulator suite in `tests/rules/`, which never touches production, and report what
   passes and what does not.
4. Write a short report: what is enforced today, what is not, and what I would change, with the reasoning.
5. **Stop there.** Any change to production is a separate decision of yours, on a specific diff you have read.

## Until then

Nothing in Milestone 3D or 4A.0 added a database write or collected anything about a learner, and nothing
will. Progress tracking stays on the learner's own device. Until these rules have been read, production data
security is **not** verified, and no document in this repository says that it is.
