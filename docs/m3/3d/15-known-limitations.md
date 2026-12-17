# 15. Known limitations (Milestone 3D)

Everything here is known, deliberate and visible on the pages themselves. Nothing in this list is hidden from a
learner, and nothing is described as working when it is not.

## 1. Agreement is not proof

Three pages compare two sides of a theorem. When the numbers agree, each says in words that agreement of two
numbers is a check that nothing contradicts the theorem, and not a proof of it. The engine cannot prove a theorem
and does not claim to.

## 2. Two integrals the engine will not finish

A cone with F = (x², y², z²) and with F = (xy, yz, zx): the boundary side of the divergence theorem ends
**unresolved**. The cubature reaches its tolerance but cannot afford the uniform refinement that confirms it, and
raising the budget does not help, because the number of live pieces grows with it. The engine says so rather than
reporting a number it cannot stand behind, the page shows that message, and neither is used as a preset. One
Green's-theorem area integral is unresolved for the same reason.

## 3. The hypotheses test is evidence, not proof

Whether a field is defined everywhere on a surface or in a solid is decided by interval arithmetic over a grid of
boxes. It can say that no box it checked contains a point the field misses. It cannot prove there is none, and the
pages say "as far as this page can tell".

## 4. x⁰ is treated as needing x ≠ 0

`sym.js` records the condition x ≠ 0 on x⁰, so an integrand containing it is refused where SymPy would give a
value. This is a convention of the engine, not a bug, but it means a randomly generated test field with a zero
exponent is skipped. The verification's generator avoids exponent 0 for that reason, and this is recorded rather
than worked around.

## 5. Two pages still block the main thread

D1 (vector fields) and D4 (Green's theorem) compute and redraw on the page rather than in a worker. On this
workspace at 4× CPU throttling that showed as 0.8 s and 0.3 s of blocking; **on a real laptop it is 83 ms and
under 16 ms** (`06-performance-report.md` §6.7), so the 4× figures overstated it. Neither is new in 3D.3 or 3D.4
and neither has been changed, because both would alter a page already accepted. D1 is still the heaviest of the
eight to redraw, and D6 is the slowest to answer a tap, at 198 ms, because its work goes to a worker and back.

## 6. The singular test answers about the parameterization

r_u × r_v = 0 says the description fails there, not that the surface has a corner. A sphere's pole and a cone's tip
look identical to the test. Both explorers that use it say so in the readout and in the explanation; nothing
elsewhere relies on the distinction.

## 7. A flux integrand's exactness depends on the surface

The flux of a polynomial field through a polynomial surface is exact; through a sphere, a cone or a torus it is an
estimate, because the parameterization brings in trigonometric functions. Scalar surface integrals carry a square
root and are almost always estimates. Every page says which it has given and reports the error beside an estimate.

## 8. Not measured, not heard, not seen

- **No phone or tablet.** A Windows laptop with a real GPU has now been measured and passes everywhere
  (`06-performance-report.md` §6.7); no touch device has, and the twenty by-hand questions of the device check have
  not been answered on any machine.
- **No screen reader.** The accessibility work is automated. Human testing is outstanding; the checklist is
  `09-screen-reader-checklist.md`.
- **Chromium only.** No Safari, no Firefox. Long tasks are not reported by either, which the device check states.
- **Colour vision** has not been tested with anyone who has a deficiency.
- **The 3C device checklist** (seventeen by-hand items) has still never been answered, and no phone run has been
  made for 3C or 3D.

## 9. The production Firestore security review is still open

It is tracked separately, it is not part of this milestone, and it is **not complete**. Nothing in 3D adds a
database write or collects anything about a learner: all progress is kept in that browser only.

## 10. The public wording has not been updated

The hub, the beta notice and the subject page still say vector calculus is planned for a future release. The
proposed replacements are in `05-public-wording.md` and need your approval; the files still carry the approved
wording.
