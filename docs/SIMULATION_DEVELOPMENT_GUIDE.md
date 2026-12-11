# Adding a simulation

Milestone 1 does not change how simulations are built. This is how a new one becomes part of Knovay: discoverable in search, on its subject page, counted, and in the sitemap.

## 1. Build the page in its lab

Follow the lab's existing pattern (one self-contained HTML file per simulation). Every page needs:

- a unique `<title>` in the form "Knovay Physica — Name" (or the lab's existing pattern), a meta description of 70–300 characters, a canonical URL, and an `og:image`
- one `<h1>` and explanatory text that states **the model, its assumptions and units** (see `MATHEMATICAL_VALIDATION.md`)
- a visible label for every slider and number box (`<label for>` or `aria-label`); the audit found 416 unlabeled controls in Physica and Calculo
- the shared "Knovay labs" strip (copy it from any existing page; it already includes "Search all labs")

## 2. Add it to the lab's hub

Add an `lh-card` to the right section of the hub (`index.html` of the lab), with the illustration SVG, title, one-line description and `data-s` search words, exactly like its neighbours. The hub is the source of truth: the registry reads it.

Add the page to the lab's `sitemap.xml`.

## 3. Register it

With all five repos checked out side by side:

```sh
cd knovay
npm run extract     # re-reads every hub; saves the card illustration as a thumbnail
npm run build       # assigns subject (by hub section), validates, regenerates pages and counts
npm test
```

If the hub section is new, add a rule for it to a subject in `data/curation.json`, or the build will stop with "no subject".

Optional in `curation.json`: a level (if not the lab default), extra keywords, a secondary subject, a featured slot.

## 4. Check

`npm run test:all`, then look at the subject page and search for the new item. Commit the lab repo and this repo together.

## Coming in Milestone 2

A shared simulation-page specification (controls, equations panel, reset, full screen, share links with parameters, presentation mode) and the Learn / Explore / Experiment / Practice / Master framework. This guide will grow then.
