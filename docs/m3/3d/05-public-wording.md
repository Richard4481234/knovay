# The public wording for Knovay 2.5 — proposed, awaiting approval

Four pieces of public text still describe Calculo 3D as it was approved for the 2.3 beta and say that vector
calculus is not available. With Milestone 3D the statements are no longer true. **Nothing here has been changed in
the branch**: the files still carry the approved wording, and the proposals below need your approval before they go
in. Nothing is deployed either way.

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

## What I have not proposed changing

- The **"Public beta" stage badge** stays. The lab has not been through the device checks on a phone, human
  screen-reader testing is outstanding, and the Firestore security review is still open; "beta" remains the accurate
  word.
- The **hub's first fact line** (`{explorers} explorers and {lessons} guided activities`) is filled from the data at
  build time and will read "30 explorers and 10 guided activities" without being edited.
- The **group blurb** for Vector calculus has been updated on the branch, since it is a description of what the group
  contains rather than a claim about the release: it now mentions work and flux, conservative fields and potentials,
  and the theorems. Tell me if you would rather approve that one too and I will revert it until you do.

## After approval

Changing these four strings means a rebuild (the hub, the subject page, every explorer page's beta notice, the
registry and the sitemap all carry them), which is a single `npm run build` and a commit on the branch. No deployment
follows from it.
