# Accessibility in Milestone 1.6: what was tested, how, and what still needs a person

This is not a claim of WCAG conformance. Automated tools find only part of what matters, and no testing with
assistive technology by the people who rely on it has been done yet.

## Automated: axe-core on every page, light and dark

| Sweep | Pages | Themes | Serious or critical findings |
|---|---|---|---|
| Lab pages, games, UIL Practice (same 252 pages as Milestone 1.5) | 252 | light, dark | 0 |
| knovay.com pages: homepage, Explore, Subjects and 13 subject pages, About, technology, privacy, Settings, Inbox | 21 | light, dark | 0 after one fix (below) |

Found and fixed in this milestone:

- **Settings and Inbox:** the brand link's accessible name ("Knovay home") did not contain its visible text
  ("Knovay" with the tagline "Interactive learning in math & science"), so a speech-input user saying the visible words could not
  activate it (axe `label-content-name-mismatch`, serious). The link now takes its name from its text.
- **Footer links** were 21 px tall; they are now 29 px (WCAG 2.2 target size is met either way thanks to spacing,
  but the larger target is easier on phones).
- **Explore filters** made the page 474 px wide on 320–430 px screens (a fieldset's minimum width defeated the
  scrolling row); the filter chips now wrap.

The browser tests also run axe on the platform pages and a sample of lab pages at three screen sizes in both themes
(`tests/e2e/a11y.spec.mjs`, `labs.spec.mjs`), and check focus visibility while tabbing through the header.

## Scripted checks standing in for manual ones

`a11y-manual.js` (in the deliverables) drives Chrome the way a keyboard or zoom user would. Results:

| Check | Result |
|---|---|
| Keyboard: tab order on the homepage | skip link → logo → Explore, Subjects, Guided paths, Teachers, Labs, About → search, theme, Settings → hero search, Search → Explore Simulations, Browse Subjects → Geometry tab → corners A, B, C → "Open the full explorer" → lab panels and their examples. Logical, no traps. |
| Keyboard: operate the demonstrations | a triangle corner moved with the arrow keys (51°, 43°, 86° → 62°, 43°, 75°; total stays 180°, announced as "Angles 62, 43, 75 degrees; total 180 degrees"); tabs switch with arrow keys; the Riemann slider changes the readout from the keyboard; the projectile launches with Enter |
| Keyboard: Labs menu | opens with Enter, Tab reaches the five labs, Escape closes it and returns focus to the button, tabbing out closes it (`home.spec.mjs`) |
| Reduced motion | without the setting, the hero's one-time demonstration moves a corner (14 positions in 3 s); with "reduce", it never moves |
| 200% zoom (1440 px window = 720 px layout) | homepage, Explore and technology page: no sideways scrolling, menu button shown, no visible text clipped |
| Reflow at 320 px | no page scrolls sideways at 320, 360, 390, 430, 768, 1024, 1440 or 1920 px (`home.spec.mjs`, six pages) |
| Structure | one `h1` per page, no skipped heading levels, header/nav/main/footer landmarks, `lang="en"`, no unnamed controls, no images without `alt` (homepage, About, technology, Explore) |
| Accessible mathematics | the technology page's 20 equations are MathML, which screen readers and browser zoom handle as text, not images |
| Touch targets on a phone | of 111 controls on the homepage, the only ones under 24 px tall are links inside text and the flagship titles, whose whole card is the target |
| Dark mode | covered by the axe sweeps above (both themes) |

## Checklist for a person (not yet done)

Please, or a tester, spend twenty minutes on these; they cannot be automated well.

- [ ] **Screen reader, desktop:** NVDA with Firefox or VoiceOver with Safari. On the homepage, move by headings
      (H), then by landmarks; open the Labs menu; switch the hero tabs and move a triangle corner, listening for the
      announced angles; open the feedback box and send a test message on the staging copy.
- [ ] **Screen reader, phone:** VoiceOver on iPhone or TalkBack on Android. Open the menu, reach a lab, swipe through
      a flagship card (is the "Behind the mathematics" link announced separately from the card?).
- [ ] **Technology page with a screen reader:** do the MathML equations read sensibly (for example the Taylor
      remainder)? If not, short text alternatives can be added.
- [ ] **Zoom to 200% and 400%** in your own browser on the homepage, a GeoProof explorer and a Physica experiment.
      Lab pages were not part of the scripted zoom check.
- [ ] **Keyboard only on two lab pages** you know well (for example Law of Cosines and Projectile Motion).
- [ ] **Windows High Contrast / forced colours:** does focus remain visible in the header and on the lab panels?
- [ ] **Colour blindness:** the lab panels and level markers do not rely on colour alone (names and the 1–3 bar
      marker), but a quick check with a simulator is worthwhile.

## Known gaps

- Canvas-based simulations (most of Physica and Calculo) expose their state through readouts and labelled sliders,
  not through the drawing itself. That is reasonable, but it has not been reviewed by a screen-reader user.
- Lab pages were not checked at 200% or 400% zoom in this milestone.
- No Windows High Contrast check has been run.
