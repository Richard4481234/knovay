# knovay.com

The home of Knovay: the homepage, global search, subject pages and the content registry that ties the five labs together, plus Math Games, settings and the privacy policy.

The labs themselves live in their own repositories and domains: GeoProof (`geoproof`), Physica (`physica`), Calculo (`calculo`) and UIL Practice (`uil`).

## Run it locally

It is a static site; any static server works.

```sh
python3 -m http.server 8000      # then open http://localhost:8000/
```

Links to the labs point at their live domains. To click through to local copies, check the lab repositories out next to this one and use the test setup (below), which serves all five sites under their real URLs.

## Change content

| I want to… | Do this |
|---|---|
| Add or rename a simulation in a lab | Add it to the lab's hub as usual, then here: `npm run extract && npm run build` (see `docs/SIMULATION_DEVELOPMENT_GUIDE.md`) |
| Change a subject, level, featured pick or search synonym | Edit `data/curation.json`, then `npm run build` |
| Edit homepage copy | Edit `index.html` outside the `<!--kv:…-->` regions (those are generated) |
| Change colours, type or components | `assets/kv/kv.css` (see `docs/DESIGN_SYSTEM.md`) |

`npm run build` validates the registry and refuses to write anything if it finds duplicate IDs, broken references, missing metadata or a subject marked available with no content.

## Test

```sh
npm install                 # once: Playwright test runner and axe-core
npm test                    # unit, math and content checks (Node only, ~2 s)
npm run test:e2e            # browser workflows, accessibility, visual regression (needs Chrome)
npm run test:all            # everything, the gate before any deploy
```

See `docs/TESTING.md`.

## Deploy

Merging to `main` publishes through GitHub Pages; nothing needs building on the server because generated files are committed. Read `docs/DEPLOYMENT.md` first, including how to roll back.

## Documentation

`docs/ARCHITECTURE.md` · `docs/DESIGN_SYSTEM.md` · `docs/CONTENT_REGISTRY.md` · `docs/SIMULATION_DEVELOPMENT_GUIDE.md` · `docs/LESSON_AUTHORING_GUIDE.md` · `docs/MATHEMATICAL_VALIDATION.md` · `docs/TEACHER_RESOURCES.md` · `docs/TESTING.md` · `docs/PERFORMANCE.md` · `docs/SEO.md` · `docs/SECURITY.md` · `docs/DEPLOYMENT.md` · `docs/ROADMAP.md` · `CHANGELOG.md` · audit: `docs/audit/AUDIT-M0.md` · milestone report: `docs/milestones/MILESTONE-0-1-REPORT.md`
