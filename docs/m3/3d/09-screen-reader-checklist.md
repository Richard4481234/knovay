# 9. Screen-reader checklist for the vector-calculus pages

**Nothing in this milestone has been heard by a screen reader.** This is the script for doing that. It takes about
twenty minutes with one reader, and it is written so that someone who does not know the code can run it.

Use NVDA or JAWS with Chrome or Edge, or VoiceOver with Safari. Work from the release candidate — either the local
preview (`10-preview.md`) or the branch served locally. Answer **Works**, **Problem** or **Not tried** for each
step, with a note.

For each step: what to do, then what should happen. "Says" means the reader speaks it without being asked.

## The eight steps on three pages

### D6, Surface integrals and flux — `/calculo-3d/surface-integrals/`

1. **The page, first.** Move through the page from the top with the reader's own reading command. The drawing
   should be reached as one item with a name ("A surface with a field crossing it") and a description that says
   what is drawn and what the colours mean — not as a list of unlabelled buttons, and not skipped.
2. **An example.** Choose "A field tangent to the cylinder". The reader should say the figure's new description,
   the flux (0, exact), the comparison integral, and the example's own sentence — in that order, without being
   asked. It should not read the status line's progress.
3. **Turning the surface over.** Tick "Turn the surface the other way out". The flux should be announced with its
   new sign, and the heading beside it should now say "with the surface turned the other way out".
4. **A mistake.** In x(u, v) type `x*y` and press Enter. The reader should interrupt with the error — *Unknown
   name "x"; the variables here are u and v* — and the field should be marked invalid.

### D7, Stokes' theorem — `/calculo-3d/stokes-theorem/`

5. **The four edges.** Move to "The boundary, edge by edge". Each of the four should read as its own item, saying
   which edge it is, where it is in the parameters, and whether it is a curve, a single point or a seam.
6. **A closed surface.** Choose "A whole sphere" in the Surface list. The right-hand side should be announced as 0
   with the reason — that this surface has no boundary at all — not as a bare number.

### D8, The divergence theorem — `/calculo-3d/divergence-theorem/`

7. **Piece by piece.** Choose the cylinder. The three pieces should read as three items, each saying its flux and
   whether its normal had to be turned over to face out.
8. **Changing the solid.** Change the radius. Both sides and the comparison should be announced again with the new
   numbers, once each, not repeatedly while the number box is being typed in.

## Four more, if there is time

9. **A long calculation.** On D6, type `sin(40*u)*cos(40*v)` as x(u, v) on a slow machine, or with the browser's
   CPU throttling on. After about a second and a half the reader should say *Still calculating. The Cancel button
   stops the calculation.* Press Cancel: it should say *Cancelled*, and the focus should land somewhere that says
   so, not vanish.
10. **The activity.** Open "The boundary tells the story" and work through the Explore stage with the reader. Each
    task's state ("Not done yet", then its completion) should be announced when it changes.
11. **Headings.** List the page's headings with the reader. They should describe the page in order and let you jump
    to the panel, the investigations and the explanation.
12. **The explanation without the picture.** Read "How it works" from top to bottom with the screen off. It should
    make sense on its own: nothing in it should depend on having seen the drawing.

## What to send back

The twelve answers with notes, the reader and browser used, and anything that was confusing rather than broken.
Anything marked Problem will be fixed before release; anything confusing is worth knowing even if it is not a
defect.
