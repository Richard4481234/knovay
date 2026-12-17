# The public wording for Knovay 2.5 — approved and applied

Four pieces of public text described Calculo 3D as it was approved for the 2.3 beta and said that vector calculus
was not available. With Milestone 3D those statements are no longer true.

**Approved on 16 December 2026 and applied to the branch**, exactly as proposed below. The published counts are
**30 explorers and 10 guided activities**; the hub's first fact line fills those from the data and needed no edit.

The counts that would be published if these go in: **30 explorers, 10 guided activities** in Calculo 3D (the hub's
first fact line counts them from the data, so it needs no change).

---

## 1. `content/calculo-3d/lab.json` → `intro` (the hub's opening paragraph, and the subject page)

**Now**

> Explore multivariable calculus through interactive 3D visualizations, mathematical experiments, and guided
> activities. The current public beta covers three-dimensional geometry, space curves, partial derivatives,
> gradients, optimization, and multiple integrals. Vector calculus is planned for a future release.

**Proposed**

> Explore multivariable calculus through interactive 3D visualizations, mathematical experiments, and guided
> activities. The current public beta covers three-dimensional geometry, space curves, partial derivatives,
> gradients, optimization, multiple integrals and vector calculus, ending with Green's theorem, Stokes' theorem and
> the divergence theorem.

## 2. `content/calculo-3d/lab.json` → `note` (the beta notice on every explorer)

**Now**

> Calculo 3D is in public beta and is not complete: these twenty-two explorers cover space, surfaces, curves,
> derivatives, optimization and multiple integrals. Vector calculus is planned and not available yet.

**Proposed**

> Calculo 3D is in public beta: these thirty explorers cover space, surfaces, curves, derivatives, optimization,
> multiple integrals and vector calculus. Where a result is an estimate rather than an exact value, the page says
> so and gives the error.

The old sentence says the lab "is not complete", which was really a way of saying that vector calculus was missing.
With it there, the honest claim is narrower — it is a beta, and it tells you which of its answers are exact — so the
proposal replaces the claim of incompleteness rather than simply dropping it. If you would rather keep an explicit
statement that more is coming, say what is coming and I will write that instead; I will not write a promise of
future work that has not been decided.

## 3. `content/calculo-3d/lab.json` → `pages.facts[3]` (the fourth line of the hub's fact list)

**Now**

> Public beta: vector calculus comes later

**Proposed**

> Public beta: please report anything that looks wrong

Alternatives, if you prefer: "Public beta, and still being added to" — or drop the fourth line entirely and let the
"Public beta" badge beside the title carry it.

## 4. `data/curation.json` → the multivariable-calculus subject `intro`

This is a copy of 1 and should be changed to exactly the same words.

---

## What was deliberately not changed

- The **"Public beta" stage badge** stays. The lab has not been through the device checks on a phone, human
  screen-reader testing is outstanding, and the Firestore security review is still open; "beta" remains the accurate
  word.
- The **hub's first fact line** (`{explorers} explorers and {lessons} guided activities`) is filled from the data at
  build time and will read "30 explorers and 10 guided activities" without being edited.
- The **group blurb** for Vector calculus was updated earlier on the branch, since it describes what the group
  contains rather than making a claim about the release: it mentions work and flux, conservative fields and
  potentials, and the theorems.

## What the change touched

The hub, the subject page, every explorer page's beta notice, the registry, the search index and the sitemap all
carry one of these strings, so the four edits plus `npm run build` changed those built pages too. Verified after
the build: no published file contains "planned for a future release", "not available yet", "vector calculus comes
later" or "twenty-two explorers".
