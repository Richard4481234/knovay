# Analytics foundation (privacy-first, off by default)

## What exists today (inspected, not changed)

- **Visit counters.** GeoProof, Calculo, UIL Practice and Math Games add 1 to `stats/site.visits` in Firestore
  project `geoproof-a2db0` once per browser (a localStorage flag); Physica does the same once per browser
  session in its own project. The number shown on the hubs is therefore a mix of sites and counting rules, and
  anyone can add to it; it is not a reliable usage figure.
- **No analytics tags.** No Google Analytics, Tag Manager or similar script is loaded. (GeoProof's Firebase config
  contains a `measurementId`, but Firebase Analytics is not imported.)
- **AdSense** (5 pages) sets Google cookies on those pages; see docs/ADVERTISING.md.

No engagement data was available to this review, and none is reported anywhere in Milestone 1.5.

## Event schema (implemented in `assets/kv/kv-analytics.js`)

Events have fixed names and only the listed properties. Values are enumerations or coarse buckets; anything
else (an unknown property, free text, a URL, an email-like string) makes the whole event rejected.

| Event | Properties |
|---|---|
| `simulation_opened` | `resource` (registry id), `product`, `from` (search, explore, subject, home, lab, direct) |
| `first_interaction` | `resource`, `seconds` bucket (0-2, 3-5, 6-10, 11-30, 31-60, 61-300, >300) |
| `search_performed` | `surface` (explore, palette, header), `results` bucket, `length` bucket of the query, `topic` (a registry subject or planned-topic id the words matched, if any) |
| `search_no_results` | `surface`, `planned` (true if the words matched a planned topic), `topic` |
| `result_selected` | `surface`, `resource`, `rank` bucket |
| `experiment_completed` | `resource`, `kind` (launch, proof-step, quiz, game, practice-set) |
| `resource_shared` | `resource`, `method` (copy-link, share-sheet) |
| `return_visit` | `days` since the previous visit, bucketed |

Each recorded event carries a **day** (YYYY-MM-DD), never a timestamp, user id, session id, IP-derived data,
user agent or referrer.

**Search terms are never recorded.** "eigenvectors of my matrix" becomes
`{results: "0-0", length: "11-25", topic: "linear-algebra"}`, which still answers "what are people looking for
that Knovay does not have yet?" without storing what anyone typed.

**Return visits:** only when a sink is on, the date of the previous visit is kept on the device
(`localStorage["kv:last-visit"]`) and only the bucketed gap is reported. Nothing identifies the device.

## Sinks

- `off` (default in every environment): events are validated and dropped. Nothing is stored or sent.
- `debug`: events go to `window.__kvEvents` and the console, for local testing (`?kv-analytics=debug`, kept for
  the tab only).
- A production sink is **not built**. A minimal design, if approved: per-day aggregate counters (for example a
  Firestore document `metrics/2026-12-10` with fields such as `search_no_results.linear-algebra: n`), written
  with `increment(1)`, no per-person rows, rules allowing only +1 on known fields. No paid service needed.

Wired today: Explore reports `search_performed`, `search_no_results` (after typing pauses for 1.2 s) and
`result_selected`. Lab pages are not wired (they would need the script in each lab repository).

## Consent and children (for your decision; not legal advice)

- Many visitors are students, some under 13. Aggregate, non-identifying counts are the lowest-risk design, but
  whether they need notice or consent depends on the laws that apply to your visitors (COPPA in the US; GDPR and
  the ePrivacy rules on device storage in the EU/UK; state student-privacy laws when schools use the site).
- The `return_visit` event stores a date on the device; in the EU/UK, storing information on a device for
  analytics generally needs consent. Leave that event off unless consent is collected.
- Update the privacy policy before enabling any sink, describing exactly the table above.

## Tests

`tests/unit/analytics.test.mjs` (off by default; bucketing; free text, personal data, unknown events and
fields rejected; schema contents) and `tests/e2e/analytics.spec.mjs` (Explore: off records nothing; debug records
searches and selections without the typed words; no network requests in either mode).
