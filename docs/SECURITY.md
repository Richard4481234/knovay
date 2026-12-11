# Security and privacy

## Milestone 1

- **No new services, accounts or data collection.** Search runs in the browser. Recent searches are stored only in the visitor's own `localStorage` (`kv:recent-searches`, six entries, clearable from the search box).
- **Rendering:** every registry string is HTML-escaped before insertion (`esc()` in build and client); highlights are built from escaped slices. No `eval` or `new Function` (enforced by a test).
- **Feedback:** same Firestore collections and fields as before; the Firebase SDK is fetched only when someone sends a report or survey. The Firebase web config is a public project identifier, not a secret; access is governed by Firestore rules.
- **Fonts self-hosted** on knovay.com pages.

## Milestone 1.5 findings and changes

| # | Finding | Severity | Status |
|---|---|---|---|
| 1 | three.js r128 loaded from cdnjs on 4 GeoProof 3-D pages without Subresource Integrity | medium (supply chain) | **Fixed**: self-hosted `geoproof/vendor/three-r128/three.min.js` (unmodified npm `three@0.128.0`, MIT licence included, SHA-256 recorded). Pages also show a clear message when WebGL is unavailable instead of throwing. |
| 2 | No Content Security Policy anywhere | medium | **Partly fixed**: meta CSP on Explore and all subject pages (no ads there). Other pages: see below. |
| 3 | Firestore rules not in any repository; could not be verified | unknown | **Proposed** rules for `feedback`, `survey`, `stats/site` with emulator tests (passing in CI); not deployed. Console checklist in docs/FIREBASE.md. |
| 4 | Public visit counter accepts any write of `visits` by anyone (depends on production rules) | low | Proposed rules limit it to +1; the number should not be quoted as usage. |
| 5 | Physica's main script failed entirely when gstatic.com was unreachable | low (availability) | **Fixed**: Firebase loads in the background. |
| 6 | Owner check in `inbox.js` uses an email address in client code | low (it is UI only; rules decide) | Proposed rules identify the owner by Auth UID. |
| 7 | Two Firebase SDK versions in production (10.12.2, 12.15.0) | low | Recommend one current version across sites in Milestone 2, tested on staging. |
| 8 | Firebase browser API keys are unrestricted (to be confirmed) | low | Restrict to knovay.com referrers in Google Cloud console (docs/FIREBASE.md step 7). |
| 9 | AdSense loader on `privacy.html` | privacy | Recommend removal (docs/ADVERTISING.md). |
| 10 | `innerHTML` used widely in UIL and lab pages | low today (no user-generated content is rendered to other users) | Review before any feature shows one user's text to another. |
| 11 | Secret scanning | — | `tools/scan-secrets.mjs` runs in CI over all five repositories (0 findings). Firebase web keys are allowed by design. |
| 12 | Dependencies | — | `npm audit`: 0 vulnerabilities in the knovay tooling; Dependabot enabled. The Firebase npm package has advisories in Node-only dependencies (undici, grpc-js, busboy) that do not apply to the browser builds the sites load; it is kept out of `package.json`. |

## Other external scripts

| Script | Where | Notes |
|---|---|---|
| `pagead2.googlesyndication.com/…/adsbygoogle.js` | 5 pages | Cannot use SRI (Google changes it continuously). Loaded `async`. |
| `www.gstatic.com/firebasejs/10.12.2/*`, `12.15.0/*` | dynamic `import()`/module imports | Versioned URLs; SRI is not supported for ES module imports of this kind. Pinned versions limit change. |
| `fonts.googleapis.com` CSS | lab pages | Not a script; fonts only. Could be self-hosted like knovay.com (privacy and speed). |

## Content Security Policy

GitHub Pages cannot send HTTP headers, so a policy can only be a `<meta http-equiv="Content-Security-Policy">`.
A meta policy **cannot** use `frame-ancestors` (clickjacking protection), `sandbox`, `report-uri`/`report-to`,
and there is no report-only mode in a meta tag; it also applies only to content after the tag.

**In place (Explore and subject pages):**

```
default-src 'self'; script-src 'self' 'sha256-<theme snippet>' https://www.gstatic.com/firebasejs/;
style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self';
connect-src 'self' https://firestore.googleapis.com; frame-src 'none'; object-src 'none';
base-uri 'self'; form-action 'self'; upgrade-insecure-requests
```

The single inline script (the theme snippet) is allowed by its hash, computed at build time. `style-src` needs
`'unsafe-inline'` because pages use `style` attributes. Tested (`tests/e2e/csp.spec.mjs`): the pages load
without violations; search, filters, theme switching and an issue report through Firebase work; and an
injected inline script **is blocked**.

**Not yet:**
- *Homepage and hubs (AdSense):* Google's ad scripts load further scripts and frames from many hosts; a strict
  policy needs nonces with `'strict-dynamic'`, which a static site can only fake with a fixed nonce. Without a
  way to test real ads offline, a policy here risks silently breaking revenue. Option: a permissive policy
  (`object-src 'none'; base-uri 'self'` plus allow-lists) after testing on staging with real ads.
- *Lab pages:* hundreds of inline scripts and `onclick` handlers; a policy would need `'unsafe-inline'`, which
  removes most of the benefit. Worth doing as part of a later refactor that moves inline code into files.
- *Clickjacking:* `frame-ancestors` is impossible on GitHub Pages; a CDN in front (for example Cloudflare's free
  tier) could add headers, but that changes DNS and needs your approval.

## Before any future accounts, classrooms or AI features

Separate review required, covering data minimisation, FERPA, COPPA, Texas student-data law for school use,
retention, and (for AI) prompt injection, spend limits and output validation. Nothing assumes compliance.
