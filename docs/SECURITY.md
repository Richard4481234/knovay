# Security and privacy

## Milestone 1

- **No new services, accounts or data collection.** Search runs in the browser. Recent searches are stored only in the visitor's own `localStorage` (`kv:recent-searches`, six entries, clearable from the search box).
- **Rendering:** every registry string is HTML-escaped before insertion (`esc()` in build and client); highlights are built from escaped slices. No `eval` or `new Function` (enforced by a test).
- **Feedback:** same Firestore collections and fields as before; the Firebase SDK is now fetched only when someone sends a report or survey. The Firebase web config in `kv-feedback.js` is a public project identifier, not a secret; access is governed by Firestore rules.
- **Fonts self-hosted:** visitors' IP addresses are no longer sent to Google Fonts from knovay.com pages (AdSense still contacts Google).
- **Secrets:** a test scans the site's scripts for common secret formats.

## Open findings from the audit

| Finding | Risk | Recommendation |
|---|---|---|
| No Content-Security-Policy on any site | XSS impact not contained | Add a `<meta http-equiv="Content-Security-Policy">` per site allowing self, gstatic (Firebase), AdSense hosts and the Firebase API hosts; test with report-only first (GitHub Pages cannot send headers) |
| three.js from cdnjs without Subresource Integrity on 4 GeoProof pages | supply-chain | add `integrity` + `crossorigin`, or self-host |
| Firestore rules not visible in any repo | unknown | export rules to the repo and test them with the emulator; confirm `feedback` and `survey` are create-only for the public, with size limits |
| Heavy `innerHTML` use in UIL (1,108 assignments) | XSS if any user text is ever rendered | review where question bank and user text are inserted before adding user-generated content |
| AdSense on pages used by minors (grades 2–8 contests excluded) | privacy, COPPA | confirm AdSense child-directed treatment settings for pages likely used by under-13s |

## Before any future accounts, classrooms or AI features

Separate review required, covering data minimisation, FERPA, COPPA, Texas student-data law for school use, retention, and (for AI) prompt injection, spend limits and output validation. Nothing in Milestone 1 assumes compliance.
