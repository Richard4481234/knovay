# SEO

## What Milestone 1 changed

- **Subject pages** (`/subjects/<subject>/`, 13 pages) and **Explore** (`/explore/`): static HTML listing every resource with its title, description and a direct link, so search engines see real content and descriptive internal links to every lab page. Titles follow "Geometry: 77 interactive explorers | Knovay" (numbers generated).
- **Structured data**: Organization and WebSite with SearchAction (homepage, pointing at `/explore/?q=`); BreadcrumbList and CollectionPage with an ItemList of every resource on subject pages.
- **Sitemap**: knovay.com's sitemap now lists the homepage, Explore, Subjects and every subject page, plus the existing `/games/` and `/privacy.html`; generated with `lastmod` from the extraction date. The labs keep their own sitemaps.
- **Every new page**: unique title (≤ 70 characters) and description, canonical URL, Open Graph and Twitter tags, one `<h1>`, `lang`, breadcrumbs. Enforced by `tests/content/pages.test.mjs`.
- **Internal links**: every lab page's strip now links to Explore; subject pages link to related subjects.
- **URLs**: nothing moved. All existing URLs, anchors (`#labs`, `#feedback`) and lab sitemaps are unchanged, so no redirects were needed.

## Not changed yet (recommended)

1. Math Games: give each game a real URL with static text (title, rules, the math behind it) instead of `#/id` routes only.
2. Per-page social images for Physica and Calculo (GeoProof has them).
3. Thin explanatory text on Calculo pages (median 103 visible words).
4. Submit the updated sitemap in Google Search Console after deploy, and add the lab sitemaps if not already there.

## Avoid

No keyword stuffing, no mass-generated landing pages: a subject page exists only when the subject has real content (the build refuses an "available" subject with none).
