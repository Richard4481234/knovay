# Educational metadata: levels, grades, subjects, counts

## Level criteria

Levels describe the **mathematics a learner needs**, not how hard the interface is. They are editorial
drafts (shown as such on Explore) until the author reviews them.

| Level | Prerequisites | Mathematics used | Typical learners |
|---|---|---|---|
| Introductory | arithmetic, pre-algebra, basic geometry vocabulary | one idea at a time; angle facts, one-step formulas, simple proportion, Pythagoras | grades 6–9 |
| Intermediate | Algebra 1, Geometry, right-triangle trigonometry; or first-year algebra-based physics | multi-step algebra, similarity, trigonometric ratios, standard course formulas (incl. AP Calculus AB topics) | grades 9–12, first-year college |
| Advanced | precalculus or calculus, vectors, differential equations; or competition-style proof beyond the standard course | series, polar/parametric calculus, rigorous limits, ODE models, modern physics, olympiad geometry | advanced high school, college |

When a resource could sit at two levels, the deciding question is: *what must a student already know to
follow the explanation and do the calculation the page shows?*

## Changes in Milestone 1.5 (13 resources)

| Resource | Was | Now | Reason |
|---|---|---|---|
| GeoProof: Arc Length & Sector Area | Introductory | Intermediate | radians and proportional reasoning with π are high-school geometry (circles unit) |
| GeoProof: Regular Polygon Area | Introductory | Intermediate | the apothem needs right-triangle trigonometry |
| GeoProof: The Space Diagonal of a Box | Intermediate | Introductory | Pythagoras applied twice; within the grade-8 standard |
| GeoProof: Power of a Point | Advanced | Intermediate | intersecting chords and secants products are in the standard geometry course |
| GeoProof: Pitot's Theorem | Advanced | Intermediate | follows directly from equal tangent lengths |
| GeoProof: Area = abc/4R | Advanced | Intermediate | one step from the law of sines and the sine area formula |
| GeoProof: Cone : Sphere : Cylinder = 1 : 2 : 3 | Advanced | Intermediate | uses the standard volume formulas |
| Physica: Friction on an Incline | Introductory | Intermediate | resolving weight needs sin θ and cos θ |
| Physica: Refraction & Snell's Law | Introductory | Intermediate | sine of the angles |
| Physica: Thin-Film Interference | Advanced | Intermediate | path difference and phase change at algebra-based physics level |
| Physica: Dispersion & the Spectrum | Advanced | Intermediate | refractive index varying with wavelength; conceptual plus Snell's law |
| Calculo: Parametric & Polar Curves | Intermediate | Advanced | AP Calculus BC topics beyond the core course |
| Calculo: Polar Area | Intermediate | Advanced | as above |

Result for the 167 simulations (GeoProof, Physica, Calculo): **34 Introductory, 100 Intermediate, 33 Advanced**.
Math games and UIL contest categories carry grade bands instead of levels; the four supporting pages in the labs
(quizzes and guides) have no level.

## Grade levels and subjects

- Grade bands follow the level (`levelGrades` in `data/curation.json`): Introductory → Middle school, High
  school; Intermediate → High school, College; Advanced → High school (advanced), College. UIL contest
  categories carry UIL's own divisions (A+ grades 2–8, high school).
- Subject assignments were checked against titles and descriptions; no subject marked available is empty and
  no planned subject has content (the build fails otherwise).
- Planned subjects (linear algebra, multivariable calculus) appear in search only as "planned" notices, never
  as results, and are not counted.

## Counts and wording

The registry lists **247 resources**: **240 countable** — 167 simulations, 37 math games, 36 UIL contest
categories — and 7 supporting pages (quizzes, guided paths, the daily challenge). Counts are computed by the
build; nothing hard-codes them. Wording rules:

- "simulations" is used only for the 167 simulations; the 240 are "simulations, games and contest categories"
  or "resources".
- UIL items are **contest categories** (each holds several years of practice tests), not "contests".
- Explore's unfiltered view says "Showing 247 resources" because it lists the supporting pages too.

## Descriptions and related resources

Descriptions come from each page's own text (extracted by `tools/extract.mjs`) and are not rewritten by the
registry. Related resources on Explore are derived from shared subjects and keywords; they never include
planned or missing pages (the build validates every URL against the extracted sites).
