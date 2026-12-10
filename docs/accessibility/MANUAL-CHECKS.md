# Manual accessibility checks (to be done by a person)

Automated axe checks find only part of the problems (roughly a third of WCAG success criteria can be tested
automatically). These checks were **not** performed in Milestone 1.5: they need a person, a screen reader and
real devices. Record the result of each line (pass / fail + note) before claiming WCAG 2.2 AA.

Pages to use: knovay.com home, /explore/, /subjects/geometry/, Math Games (/games/#hanoi, #mines), GeoProof Law
of Cosines and Morley, Physica Projectile Motion and Double Pendulum, Calculo Riemann sums and ε–δ, UIL Number
Sense.

## 1. Keyboard only (Chrome or Firefox, no mouse)

- [ ] Every control is reachable with Tab, in a sensible order; focus is always visible (2.4.7, 2.4.11).
- [ ] Skip link ("Skip to content") works on platform pages.
- [ ] Search: "/" opens the palette, arrows move, Enter opens, Escape closes and returns focus.
- [ ] GeoProof: Tab to a vertex handle (it says "Interactive diagram… use the arrow keys"); arrows move it,
      Shift+arrows move it finely; readouts update.
- [ ] Physica/Calculo sliders: arrows change the value; Home/End reach the limits; number inputs accept typing.
- [ ] Math Games: Hanoi pegs selectable with Enter/Space; Minesweeper cells reachable and flaggable; no trap.
- [ ] Report-an-issue dialog: focus moves in, Tab stays inside, Escape closes, focus returns to the button.
- [ ] No keyboard trap anywhere, including canvas-based labs (2.1.2).

## 2. Screen readers

Use **NVDA + Firefox or Chrome** (Windows), **VoiceOver + Safari** (macOS and iOS), **TalkBack + Chrome** (Android).

- [ ] Sliders announce name, value **and unit** ("Launch angle, 45 degrees") and announce changes.
- [ ] Number inputs announce their name and unit ("Initial velocity, exact value in meters per second").
- [ ] The GeoProof diagram group is announced with its instructions; moving a point updates a readout that is
      read (if not, a live region is needed — Milestone 2).
- [ ] Explore: the result count ("12 results for …") is announced after typing.
- [ ] Theme and lab-switch buttons announce names that match their visible text.
- [ ] Math notation in readouts (θ, ², √, π) is read sensibly; note any symbol read as "unknown".
- [ ] Canvas simulations: the surrounding text and readouts describe the state well enough to follow the
      experiment without seeing the canvas (record which labs fall short).

## 3. Visual

- [ ] 200% browser zoom and 400% on a 1280 px window (reflow, 1.4.10): no content lost, no sideways scroll
      except the canvases themselves.
- [ ] Settings "125%" text size on knovay.com.
- [ ] Windows High Contrast / forced colors: controls and focus still visible.
- [ ] Dark mode on each lab: readouts, legends, inputs readable (the automated check covers colours; check
      images and canvases by eye).
- [ ] Prefers-reduced-motion on: the homepage demos do not auto-animate; labs do not start on their own.

## 4. Real devices (touch)

- [ ] iPhone (Safari) and an Android phone (Chrome): drag a GeoProof vertex, use a Physica slider, play Hanoi.
- [ ] Touch targets at least 24×24 px (2.5.8); note any that are hard to hit.
- [ ] The floating report button does not cover content (it is hidden on phones; the footer link remains).
- [ ] iPad / Chromebook (the classroom case): landscape and portrait.

## 5. Forms and errors

- [ ] Home feedback form: submitting without a rating shows "Choose a rating from 1 to 5 first." and the
      message is announced; an invalid email is announced and the field is marked invalid.
- [ ] Offline (turn off Wi-Fi): the report says nothing was sent.
