# Shared navigation ("Knovay labs" strip)

The thin strip at the top of every GeoProof, Physica and Calculo page links the five Knovay products and
search. It is static HTML in each page (185 pages in three repositories), so it works without JavaScript,
without loading anything from another subdomain, and without layout shift. Milestone 1.5 made those 185
copies come from one source and made drift detectable.

## Source of truth

```
knovay/shared/kv-strip/strip.html            the <nav> markup (no aria-current)
knovay/shared/kv-strip/variants/overlay.css  head block for GeoProof (strip over the page header)
knovay/shared/kv-strip/variants/standard.css head block for Physica and Calculo experiment pages
knovay/shared/kv-strip/variants/compact.css  head block for the Physica field pages
```

Each lab page carries two marked regions:

```html
<!--kv-strip-head:standard--> … embed check, font link, <style id="kv-strip-style"> … <!--/kv-strip-head-->
<!--kv-strip--> <nav class="kv-strip" aria-label="Knovay labs"> … </nav> <!--/kv-strip-->
```

The page's own lab is marked `aria-current="page"` when the page is written.

## Changing the strip

```sh
cd knovay
# edit shared/kv-strip/strip.html or a variant
npm run nav:sync        # rewrites the regions in all 185 lab pages, and vendors the canonical copy into each lab
npm run nav:check       # 0 drifted pages, and every lab switcher offers the same destinations
```

Then commit the changed pages in each lab repository (one pull request per repository). `nav:sync` only
touches the marked regions; everything else in a page is left byte-for-byte unchanged.

## How drift is caught

- `npm run nav:check` (knovay CI and every lab's CI): each page's regions must equal the canonical markup
  and the named variant; flags missing end markers, a second strip, a wrong `aria-current`, unknown variants.
  It also reads the five JavaScript lab switchers (`site-chrome.js`, `physica-app.js`,
  `calculo-switcher.js`, `uil/knovay/uil-labs.js`, `games/lab/games-labs.js`) and fails if any lacks one of the
  six destinations (knovay.com, the four labs, Math Games).
- Each lab repository has a standalone, dependency-free checker (`tools/check-kv-strip.js`) and the vendored
  canonical copy (`shared/kv-strip.json`), so a lab pull request is checked even without the knovay checkout.
- Unit tests: `tests/unit/shared-nav.test.mjs`.

## Why not a script or an include

A runtime include (JavaScript fetching the strip from knovay.com) would add a cross-subdomain dependency, a
request, layout shift and a no-JavaScript failure. GitHub Pages has no server-side includes, and adding a
static-site generator to three repositories would be a framework migration. A build-time copy with a checker
keeps the sites as plain files.
