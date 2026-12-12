# Content registry

`data/registry.json` lists every resource on Knovay. It powers search, the subject pages, Explore, featured cards, guided paths on the homepage, every count on the site, and the sitemap. It is generated; do not edit it by hand.

## How it is made

1. `npm run extract` (`tools/extract.mjs`) reads the labs **as published**: it loads each hub in headless Chrome and records every card (title, blurb, hub section, search words, illustration), reads the Math Games app's own game list, UIL's `offline.json` manifest, GeoProof's guided paths, and each page's `<title>`, meta description and canonical URL. Card illustrations are saved as standalone SVG thumbnails in `assets/kv/thumbs/<lab>/`. Output: `data/extracted.json`.
2. `npm run build` (`tools/build.mjs`) merges that with `data/curation.json`, validates, and writes `data/registry.json` and the pages.

The lab repositories must be checked out next to this one for step 1. Step 2 needs only this repo.

## Item fields

```json
{
  "id": "physica/projectile",
  "title": "Projectile Motion",
  "product": "physica", "productName": "Physica",
  "type": "simulation", "typeGroup": "simulation",
  "subjects": ["mechanics"],
  "topic": "Mechanics",
  "level": "Intermediate",
  "gradeLevels": ["High school", "College"],
  "description": "A body in free flight under gravity.",
  "summary": "An interactive study of a body in free flight under uniform gravity — no air resistance.",
  "keywords": ["projectile trajectory", "trajectory", "kinematics", "launch angle", "range", "parabola", "free fall"],
  "url": "https://physica.knovay.com/projectile_simulator.html",
  "thumbnail": "/assets/kv/thumbs/physica/projectile.svg",
  "status": "published",
  "source": { "repo": "physica", "file": "projectile_simulator.html" }
}
```

- `id` is `<lab>/<slug>`; the slug comes from the file name (`TriangleAngleSum-Visual.html` → `triangle-angle-sum`), so it is stable as long as URLs are.
- `type`: `simulation`, `overview`, `game`, `challenge`, `practice` (a UIL contest), `quiz`, `tool`, `pathway-index`. Only `simulation`, `game` and `practice` count toward totals.
- `description` is the lab's own card text (its stated objective); `summary` is the page's meta description when it differs.
- `level` and `gradeLevels`: **editorial draft**. No lab recorded difficulty, so the December 2026 audit assigned a first pass (most items default to Intermediate; lists in `curation.json`). UIL grade levels are factual (from contest names). Review these before relying on them.
- Prerequisites, curriculum alignment, estimated minutes and available modes from the brief's example schema are **not included yet**: there is no reliable source for them, and AP/TEKS alignment must be verified before it is claimed. They will be added with the Milestone 2–3 lesson and course work.

Top-level keys: `products`, `subjects` (with `status: available | planned`), `synonyms`, `planned` (search terms that should say "planned"), `counts`, `paths`, `items`.

## Editing `data/curation.json`

| Key | What it controls |
|---|---|
| `products` | name, home URL, noun ("explorer"/"explorers"), colour, one-line blurb |
| `subjects` | subject list, groups, intros, `status`, and `rules` that assign items by lab, hub section or type |
| `secondarySubjects` | extra subjects for specific items (e.g. Law of Cosines → Trigonometry) |
| `difficulty` | defaults per lab, and Introductory / Advanced lists |
| `featured` | the homepage "Good places to start" cards, in order |
| `keywords` | extra search words per item |
| `synonyms` | query words that should also search other words (`ftc` → fundamental, accumulation) |
| `plannedTopics` | words that trigger a "planned, not available yet" notice |

## Validation (runs on every build and in `npm test`)

The build stops, writing nothing, if any of these fail:

- duplicate IDs; missing title, URL, description or thumbnail; a counted item with no subject
- a URL not on knovay.com, or a page that did not exist when extracted
- a thumbnail file that does not exist
- a subject, featured pick, keyword or level list that names an unknown ID
- an item that is both Introductory and Advanced
- a subject marked `available` with no content, or `planned` with content

Warnings (printed, not fatal): a page whose canonical URL differs from the URL the hub links to; a guided-path step that matches no explorer title.

Tests additionally check that counts match the files in each lab repository, that every Math Games ID exists in the app, and that `registry.json` is not stale.

## Linearia (the linear algebra laboratory)

`content/linear-algebra/lab.json` describes Linearia: `name`, `subtitle`, `parent`, `tagline`, `path`, `status`,
`intro`, `planned`, `explorers`, (Milestone 2C) `pathway` and (Milestone 2D) `groups`, `stage` (the label shown on the
hub, "Public beta") and `note` (the one-line status on every explorer page). Each explorer has `slug`, `title`,
`section`, `level`, `description`, `lede`, `keywords`, `script`, (2D) `group` (one of `groups`, for the hub's
quick-launch) and optionally `flagship`; its page body is
`content/linear-algebra/<slug>.html` and its card picture `assets/kv/la/thumbs/<slug>.svg`. `tools/build.mjs` adds the
explorers to the registry as simulations (counted like any other), builds their pages, the hub and the sitemap.

`pathway` is a suggested order, not a course and not a lock: a list of steps, each with `title`, `explorer` (a
slug; an explorer may serve two steps), an optional `lesson` (a lesson id; linked only once the lesson exists),
`prerequisites` and `objectives`. The hub shows it as a numbered list; each explorer page says which step it is and
links the steps before and after.

Search: `data/curation.json` has Linearia's synonyms. After 2D no linear algebra topic is listed as planned: the 2C
planned topics (orthogonality, projections, Gram–Schmidt, QR, least squares, SVD, low-rank approximation, 3D
determinants) are explorers now. Topics Linearia does not cover are listed in `lab.json` → `planned` and shown on the
hub; they are not search entries.
