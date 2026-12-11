# Name and branding options for the Linear Algebra Lab

No name has been chosen. The lab is built under the working name **Linear Algebra Lab**, and that name lives in
three source files only: `content/linear-algebra/lab.json` (`name`), `data/curation.json` (the product entry and
the homepage examples) and `tools/build.mjs` (the Labs menu and footer). Renaming is a change to those three files
and a rebuild; the address `/linear-algebra/` does not need to change with the name.

## Hosting (unchanged by any choice)

The lab is part of knovay.com at `https://knovay.com/linear-algebra/`, built and served like the rest of the site:
no new hosting, no new domain or subdomain, no DNS change, no cost. A separate subdomain in the style of
`geoproof.knovay.com` would need a DNS record and its own repository; that is not part of this milestone and is
not recommended until the lab has more explorers.

## The options

A quick web search (11 December 2026) for each name; this is not a trademark search, which should be done before
any name is adopted.

| Name | Fit with GeoProof, Physica, Calculo | What the search found | Assessment |
|---|---|---|---|
| **Linearia** | Good: one Latin-looking word, like Physica and Calculo | No product or site of that name; search engines return the plant genus *Linaria* (toadflax), one letter different, and may "correct" the spelling | The most distinctive and the best fit; needs to be spelled out once ("Linearia, the linear algebra lab") |
| **Matrix** | Weak: an ordinary English word | The word is used by a well-known film franchise, an open messaging standard and many software products | Very hard to find in search and to tell apart; also narrower than the subject (span, systems, bases are not only matrices) |
| **VectorLab** | Moderate: descriptive, CamelCase like GeoProof | A Python library for scientific and machine-learning work is published under this name | Clear, but already used for software; and "vector" undersells matrices and systems |
| **AlgebraLab** | Weak | An established education site, AlgebraLAB, covers high-school algebra for science courses | Not recommended: the same field, and it suggests school algebra rather than linear algebra |
| *Linear Algebra Lab* (keep the working name) | Plain | descriptive, not a brand | Safe and clear; fine to keep until the lab is complete |

**Recommendation:** Linearia, after a trademark check; or keep "Linear Algebra Lab" for now and decide when more
explorers exist. This is a recommendation, not legal advice.

## Mark and colour (already in place, work with any name)

- **Colour:** olive green `#5A7A0A` (`--kv-lin`), chosen to be distinct from the other labs' colours; text uses the
  darker `#4A6610` (6.6:1 on white) and `#B5D46A` in dark mode; a tint `#F2F6E6` for backgrounds.
- **Mark:** a rounded square in that green with a white parallelogram: the unit square after a shear, which is the
  flagship explorer's subject. Same size, corner radius and construction as the other lab marks (`PRODUCT_MARK` in
  `tools/build.mjs`), so it sits with them in the Labs menu and on the homepage.
- **Type:** the site's existing typefaces (Proposal C); no new fonts. The name appears exactly where the other lab
  names do, with the same styles.
- Card thumbnails for the three explorers are SVG drawings in the same style (`assets/kv/la/thumbs/`).

No logo files, domains or social accounts were created.
