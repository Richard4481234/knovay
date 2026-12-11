# About page and attribution: what is public, what waits for approval (Milestone 1.6)

## In the repository (release candidate)

- `/about/` is generated from `content/about.html`. It covers what Knovay is, how it approaches learning, the five
  labs, numbers counted from the registry, a timeline from the public Git history, how the mathematics is checked,
  how the sites are built (with a diagram), accessibility (without a conformance claim), who makes Knovay, what is
  known about impact (honestly, very little), source code and licences, and what comes next.
- It names no one and contains no personal details: no name, age, school, location, contact details or GitHub
  account name. "Who makes Knovay" says only what the project record supports: an independent project; much of the
  code written with AI assistants (including Claude); the Knovay 2.0 platform work done with Claude from the
  founder's written requirements; nothing released without the founder's approval.
- Until approved it carries `<meta name="robots" content="noindex">` and is not in the sitemap
  (`site.aboutPublished: false` in `data/curation.json`). A test fails if the "Who makes Knovay" wording changes before `aboutPublished` is set, and if an owner email appears in the inbox or settings code.
- `/about/technology/` names no one, is indexed normally and listed in the sitemap.

## In the private deliverables only (not committed anywhere)

- `about-private/ATTRIBUTION-FOR-REVIEW.md`: role-by-role proposed wording (conception, educational objectives,
  mathematical specifications, simulation design, implementation, AI-assisted code generation, testing, mathematical
  validation, user feedback, technical decisions), what the record shows for each, and what needs your confirmation.
  Commit metadata is included only as context, with the warning that it is not evidence of contribution.
- `about-private/about-preview-PRIVATE.pdf` and `.png`: the About page as it would look with your name and the
  proposed section, for review.

## To publish your approved version

1. Put the approved text into `content/about.html` (the "Who makes Knovay" section).
2. Set `"aboutPublished": true` under `site` in `data/curation.json`.
3. Run `npm run build` and `npm test`. The build removes `noindex` and adds `/about/` to the sitemap.
   The test that forbids personal names in the About page must then be updated to allow the approved name only.
4. Commit and release with the rest of Knovay 2.0, or later on its own.
