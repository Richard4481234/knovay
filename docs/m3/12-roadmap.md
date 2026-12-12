# 12. Phased implementation roadmap

**Status: proposal.** Nothing starts until you approve the proposal and the decisions in `README.md`; each phase ends
with a review package and your approval before the next begins; nothing is merged or deployed without your explicit
approval, as for Linearia. Sizes are relative: Linearia's Milestone 2D (six explorers and four activities on an
existing engine) is the unit "1".

| Phase | Contents | Size | Gate |
|---|---|---|---|
| **3A.0 Groundwork** | several labs in the build (Linearia's pages byte-identical); progress cap per lab with compatibility tests; `expr.js` syntax trees and new variables; `sym.js` core (derivatives, simplification, printing, spoken forms); `view3d` with WebGL (chosen library, vendored and pinned), SVG overlay and Canvas 2D fallback; the verification harness and its CI job with SymPy, mpmath and SciPy pinned; `content/calculo-3d/lab.json`; first real-device measurements | about 1 | measurements on real devices meet `11-performance-accessibility.md`, or the renderer plan is revised before any explorer is built on it |
| **3A Foundations** | A1–A8; *Read the mountain*, *Ride the helix*; the Calculo 3D hub and the first steps of its pathway; "Multivariable calculus" becomes an available subject; links from Calculo's home page (a small change in the calculo repository) | about 1.5 | review package: verification, accessibility, performance, worksheet; release as a public beta only with your approval |
| **3B Differentiation** | B1–B7; *Walk uphill fastest*, *Is it a saddle?*, *The best box on a budget*; `newton.js` | about 1.5 | as above |
| **3C Integration** | C1–C7 including the **Jacobian laboratory**; *Turn the order around*, *Unwrap the disc*; `quad.js` in 1–3 dimensions with workers; `poly.js` | about 1.5–2 | as above |
| **3D Fields** | D1–D4 including the **Vector field laboratory**; *Is this field conservative?*, *Work against the wind*; `ode.js` | about 1.5 | as above |
| **3E Surfaces and theorems** | E1–E6 including the **Stokes' theorem laboratory**; *Same boundary, different surfaces*, *What flows out*; the full pathway; a release review like Linearia's | about 2 | as above, then a release decision for Calculo 3D as a whole |

## 12.1 Inside each phase

The pattern that worked for Linearia: work packages, each with its tests passing before the next starts; the engine
first, then explorers, then activities, then verification, accessibility and performance passes; a numerics report
of what was found and fixed; known limitations; a review package with screenshots and a preview; then a narrow review
of the mathematics before any release.

## 12.2 Possible smaller first release (decision 4)

If you prefer to see Calculo 3D in front of learners sooner: release after 3A and 3B (15 explorers, 5 activities:
functions, curves, derivatives and optimization), then decide on 3C–3E. The groundwork does not change.

## 12.3 What is deliberately not planned

No new Linearia explorers; no redesign of Calculo's existing labs or of the site; no accounts, database writes,
analytics or paid services; no differential equations beyond flow lines, no differential forms, no general symbolic
integration (exact integrals only where the method is known to be complete: polynomials over polytopes, and the
presets' known closed forms).
