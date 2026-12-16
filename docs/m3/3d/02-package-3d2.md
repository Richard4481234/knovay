# Work package 3D.2: conservative fields and the planar theorems

**On branch `knovay-3/3d2-conservative-and-green`. Not merged, not deployed.** It carries 3D.1 and the released
3C.4 beneath it.

## What it adds

| | |
|---|---|
| **D3 Conservative fields and potential functions** | `/calculo-3d/conservative-fields/` |
| **D4 Green's theorem** | `/calculo-3d/greens-theorem/` |
| **Activity: Where does the fluid go?** | `/learn/where-does-the-fluid-go/` |
| **Activity: Does the path matter?** | `/learn/does-the-path-matter/` |

### New in the engine

| Module | What it does |
|---|---|
| `calc/potential.js` | the curl test, decided exactly through `ratfun.js`; the holes a field's own conditions leave in its domain; a potential built by the textbook construction and returned **with its status** — verified exactly, or evidence; a potential typed by a learner, checked component by component |
| `calc/green.js` | rectangles, discs, triangles and rings with their positively oriented boundaries; the boundary integral as a sum of line integrals; the area integral through `regions.js`, the same machinery as the multiple-integral explorers; `troubleInside`, which finds a point the field misses inside the region by interval arithmetic |
| `calc3d/vectorkit.js` | what the plane-drawing vector calculus pages share: a field's arrows, a parametric path, an arrowhead for the direction of travel, marks where a field is undefined |

A triangle is integrated by pulling the integrand back to the unit triangle, so **any** triangle works, not only
those with an axis-parallel edge.

## The mathematics the pages are careful about

- **Zero curl is necessary and not sufficient.** D3 says so in those words, shows the domain's holes, and makes the
  vortex's loop round the origin come out at 2π while the same field's loop that misses the origin comes out at 0.
- **A hole does not always spoil it.** The inverse-distance field (x, y)/(x² + y²) is also undefined at the origin
  and does have a potential, ln(x² + y²)/2, on the whole of its domain — which a learner can type in and have
  verified exactly. Having a hole and failing to be conservative are two different things, and the page separates them.
- **The hypotheses are checked before the comparison.** D4 reports the vortex inside a disc as outside the theorem's
  reach, and does not present the mismatch as a disagreement. Over a ring the same field is in order and both sides
  agree at 0.
- **Orientation is drawn, not just stated.** Arrowheads on every boundary piece; a hole's boundary is dashed and
  travelled the other way. Reversing it changes ∮ and not ∬, and the page says which is which.
- **A numerical match is never called a proof.** Both pages say what agreement does and does not show.

## A bug this package found in 3D.1

`lineint.along` substituted the curve into a function but left the function's **conditions** written in x and y, so
an integrand with a condition could not be compiled in the parameter at all. The vortex found it; the conditions are
now substituted too, with a regression test. Before the fix, the work of the vortex along an arc could not be
computed; after it, the two arcs give ∓π and the full circle 2π.

## Checks

| Suite | Result |
|---|---|
| `npm test` | 330 of 330, including 10 new unit tests for potentials and Green's theorem |
| `npm run verify:calc3d` | **1,955 exact checks, 134 floating-point, 0 failures; 44 of 44 planted errors caught** |
| `npm run check` | clean: 307 items, 279 counted, 0 warnings, 39 lab explorers, 21 lessons |
| Browser tests | 14 in the 3D suite (6 new), and the Calculo 3D suite with axe on both new pages |

The independent check differentiates every potential itself rather than trusting the engine's own check, works out
each boundary integral again from the exported boundary pieces and each area integral again from the region's own
description, and then tests the theorem with its own two numbers. Among the planted errors it catches: a potential
offered for a field with curl, a hole's boundary traced the same way as the outside, the hypotheses ignored, the two
forms swapped, and the vortex's loop reported as anything but 2π.

## Known limits

- An area integral whose integrand is identically zero but written as a difference of large terms can fail the
  cubature's relative tolerance and be reported as not computed. It is reported, not hidden.
- `troubleInside` decides only the boxes that lie wholly inside the region; boxes straddling the boundary are
  counted and reported rather than guessed at.

## Something this package found in the released pages

C1's "still calculating" announcement is set for 1.5 seconds, and the page's numerical budget — counted in
evaluations, not in time — runs out after about the same 1.5 seconds on a quick machine. So on a fast device a
learner may hear "Still calculating" at the very moment the answer arrives, or not hear it at all; on a phone, where
the same budget takes longer in wall-clock, it does its job.

Nothing is broken, and no page is changed here. What changed is the test, which had been waiting for that
announcement before pressing Cancel and so was racing the end of the calculation: it passed on a quiet machine and
failed on a busy one, on `main` as much as on this branch. It now cancels as soon as the button appears, and the
announcement has a test of its own that takes the worker away and slows the main thread fourfold.

**A decision for you, not taken here:** whether to move that announcement later (3 seconds, say) so that it only
ever means what it says. It would change a released page, so it waits for your word.
