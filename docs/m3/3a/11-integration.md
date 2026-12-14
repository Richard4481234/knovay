# 11. Integration with Calculo and Knovay (prepared, not released)

**Nothing here is public.** Calculo 3D is generated only under `dev/`, with `noindex`, and is in no menu, search
index, registry entry or sitemap. Section 21 of the brief asks for the hub and the links to be prepared; they are, and
the switches that would publish them are listed below and have not been thrown.

## 11.1 Identity

- Calculo 3D is part of Calculo (`"product": "calculo"` in `content/calculo-3d/lab.json`), not a new Knovay product.
  Its pages use Proposal C's layout and type, with Calculo's green, the same as Calculo's other Knovay-hosted pages.
- The lab's label in every page header is "Private preview, not published." It is set by the build from
  `pages.devLabel`, so it disappears only when the lab's visibility changes.

## 11.2 The hub

`dev/calculo-3d/` is the page that becomes `knovay.com/calculo-3d/`. It has: what the eight explorers cover; the
lab's facts counted from its own data (eight explorers, two guided activities); the explorers in three groups; the
eight-step pathway, each step with its prerequisites (Calculo topics, and Linearia pages where they help, marked
"helpful, not required") and what the learner will be able to do, and the two activities placed at steps 4 and 7;
"Continue where you left off"; and this browser's investigation counts. It reads only Calculo 3D's own stores. It does
not yet say which topics come in later milestones; that line should be added at release, once 3B's scope is approved.

## 11.3 To release (not done; each step needs your approval)

1. In `content/calculo-3d/lab.json`, set `pages.visibility` to `"public"`, `stage` to "Public beta", and remove
   `devLabel`. The build then writes the lab to `/calculo-3d/`, adds it to the registry, the sitemap and search, and
   drops `noindex`.
2. Set `"multivariable-calculus"` from `"planned"` to `"available"` in `data/curation.json`, with an intro that says
   which parts exist (the planned-topic search terms then point to the hub instead of "not available yet").
3. Move the two activities from `dev/learn/` to `/learn/` (the build does this when the lab is public) and decide
   whether they appear in the lesson index beside Linearia's.
4. Add the Calculo link (11.4) in the calculo repository and deploy it separately.
5. Representative mobile testing first: it is a release requirement (report 5).

`content/calculo-3d-reference/` (the six 3A.0 reference pages) stays development-only in every case.

## 11.4 The link from Calculo's home page (prepared, not applied)

Calculo's home page is in the separate calculo repository (`calculo.knovay.com`), which this milestone does not
change. The roadmap plans one small addition there. A suggested block, to be adapted to that page's markup and placed
after the list of Advanced simulations:

```html
<section class="calculo-3d-link" aria-labelledby="c3d-title">
  <h2 id="c3d-title">Calculo 3D</h2>
  <p>Functions of two and three variables, surfaces, contour maps, curves in space and coordinates in space, explored
     in three dimensions on Knovay.</p>
  <p><a href="https://knovay.com/calculo-3d/">Open Calculo 3D</a></p>
</section>
```

It is plain HTML with no script, so it does not affect Calculo's existing simulations, quiz or counters. It should be
added only after step 1, because before that the link would lead to a page that does not exist.

## 11.5 What was checked

A content test (`tests/content/labs-3a0.test.mjs`) checks, on every build:
- `_config.yml` excludes `dev/`, so nothing under it is deployed;
- every page of both development labs, and both activities, has `noindex` and the lab's label;
- neither lab's explorers are in `data/registry.json` (search, subject pages and counts are built from it), and
  `sitemap.xml` has no `calculo-3d` or `/dev/` entry;
- the activities are not built under `/learn/` and are not in the lesson index;
- no public HTML page in the repository links to `calculo-3d`.

Browser tests check the label and `noindex` again on the eight explorers as served. On the live site, `/dev/calculo-3d/`
answered 404 after the About release in this session. Knovay's home page and the Calculus subject page link to Calculo
exactly as before.
