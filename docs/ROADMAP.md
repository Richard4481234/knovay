# Roadmap

Order and scope from the Knovay 2.0 specification, adjusted by what the audit found. Each milestone ends with tests, docs and an approval before merging.

## Done (awaiting approval): Milestones 0 and 1

Audit and rollback point; content registry; design system; new homepage; global search; subject pages and Explore; "Search all labs" in every lab; SEO foundations; self-hosted fonts and deferred Firebase; accessibility fixes on new pages and the shared strip; automated tests.

## Quick wins found by the audit (proposed before Milestone 2)

1. Label the 416 unlabeled sliders and number boxes in Physica and Calculo (critical WCAG failures; mechanical change).
2. Subresource Integrity on three.js (GeoProof 3-D pages).
3. Fix the stale counts in Physica's README and lab heroes by reading them from the registry, or remove them.
4. Load the shared strip from one file instead of 185 copies.

## Milestone 2: interactive learning framework

Simulation-page standard (equations panel, reset, full screen, share links that keep parameters, presentation mode); Learn / Explore / Experiment / Practice / Master components; 5–10 pilot lessons; local progress and bookmarks; privacy-conscious event analytics so pilots can be chosen and measured.

### Status in Knovay 2.1 (December 2026)

Milestones 2A (lesson framework, three pilots) and 2B (the linear algebra lab's first three explorers and a lesson)
are built and approved; **2C** (Linearia: four more explorers, four guided activities, an eight-step pathway, the
numerical stability review) is on branch `knovay-2.1/milestone-2c`, awaiting review (`docs/m2c/README.md`). The
proposed **2D** (orthogonality, projections, Gram–Schmidt and QR, least squares, the SVD and low-rank approximation,
3D determinants) is in `docs/m2c/milestone-2d-proposal.md` and will not start before approval. Nothing from 2A–2C is
deployed yet. Linear algebra from Milestone 4 below has in effect begun early, as Linearia.

## Milestone 3: learning pathways

Courses built from existing content (only labelled AP/TEKS-aligned after checking the official frameworks); practice and assessment; student dashboard (local first, export/import/reset); daily challenge across subjects; first teacher worksheets.

## Milestone 4: new subjects

Linear algebra, multivariable calculus, statistics and probability — shown on the site today as "Planned", with search saying so plainly.

## Milestone 5: competitions and classrooms

UIL Practice improvements after its own audit; teacher library; assignment links; embeds; backend proposal with a privacy review.

## Milestone 6: AI Studio and accounts

Only after the foundations above. Version 1 recommends existing simulations from the registry and must never invent one; later versions configure and then generate validated simulation specifications, never raw code.
