# Advertising: current, reduced and ad-free compared (Milestone 1.6)

No AdSense setting was changed, and nothing ad-free has been published. The release candidate is **ad-free**, in
separate commits so that either decision can be released (`docs/DEPLOYMENT.md`, "The advertising decision is a
separate commit").

## The three options

| | Current (production) | Reduced | Ad-free (release candidate) |
|---|---|---|---|
| Where ads can appear | homepage (one unit), privacy page (loader only, Auto ads), GeoProof, Physica, Calculo hubs (one unit each) | the three lab hubs only; loader removed from the homepage and the privacy page; ads tagged for child-directed or non-personalised treatment | nowhere |
| Simulations, games, UIL Practice | no ads (unchanged in every option) | no ads | no ads |
| Code involved | AdSense loader on 5 pages, 4 ad units | loader and unit on 3 pages | none; the homepage gains a Content Security Policy |
| Privacy page | describes AdSense and its cookies; carries the loader itself | describes AdSense on the hubs; no loader | says Knovay shows no ads; AdSense removed from the list of services |
| Cookies set by advertising | on 5 pages | on 3 pages, non-personalised if tagged | none |

## Loading: what was measured and what could not be

The benchmark environment cannot reach Google's ad servers, and measuring against the live site would itself
generate ad impressions, which AdSense may treat as invalid traffic on your account. So:

- **Measured** (same benchmark as Milestone 1.5, ads blocked for every version): with the ad code present, each of
  the 5 pages makes one extra request (the loader) that the benchmark blocks; the ad markup and styles themselves
  are under 1 KB. Page timings with and without the code are therefore nearly identical here **by construction**,
  and should not be read as "ads cost nothing". The figures are in `docs/m1.6/benchmarks.md`.
- **Not measured:** what Google's loader downloads after it starts (further scripts, an iframe per unit, images, and
  any consent or Auto-ads code), and the layout shift a filled ad causes. Those are the real costs.

To measure them yourself, once, on your own computer (a normal page view by you is not invalid traffic, but do not
click the ads or reload repeatedly):

1. Open Chrome, a new incognito window, DevTools → Network, tick "Disable cache".
2. Load https://geoproof.knovay.com/ and wait until the ad (if any) appears.
3. Read the totals at the bottom (requests, transferred) and filter by `googlesyndication|doubleclick|google`.
4. In DevTools → Performance → Web Vitals, note the layout shift when the ad fills.

## Visual impact, classroom use, privacy, educational experience

| | Current | Reduced | Ad-free |
|---|---|---|---|
| Visual consistency | an ad of unpredictable size and colour at the foot of 4 pages, including the redesigned homepage | at the foot of 3 hubs | consistent |
| Phones | responsive units can be tall at the end of a page | same, on fewer pages | — |
| Classrooms | many school networks block ad hosts (pages still work); some teachers avoid sites with ads | better | best: "no ads" is a meaningful assurance for teachers and parents |
| Younger students | Math Games and UIL A+ (likely under-13 users) have no ads, but the homepage that links to them does | homepage ad-free | no ad content at all |
| Privacy | advertising cookies; personalised ads unless restricted; a consent message is required for visitors from the EEA, UK and Switzerland | fewer, non-personalised | no advertising cookies; simpler privacy page |
| Revenue | unknown (needs AdSense reports) | lower than current | none; alternatives: donations, a school sponsor, grants for educational tools |

## Recommendation

You said you prefer ad-free if the revenue is negligible. Nothing in the code argues otherwise: no learning page
carries ads in any option, and removing them simplifies privacy and makes a Content Security Policy possible on the
homepage. The deciding number is in your AdSense account (**Reports → last 12 months, by site**). If it is small,
release the candidate as is.

## How to restore ads (if you decide to keep them)

Before merging:

1. knovay: `git revert <"Ad-free candidate: privacy page …" commit>`, then in `data/curation.json` set
   `"site": { "ads": true, … }`, run `npm run build`, commit. The build puts the loader back in the homepage head
   and the unit back under "About Knovay", and removes the homepage CSP (AdSense needs too many hosts for a useful one).
2. geoproof, physica, calculo: `git revert <"Ad-free candidate: hub page …" commit>`.
3. Run the tests (`npm test` checks that the ad code and the site switch agree).

After release, the same reverts on `main` restore ads. `ads.txt` was left in place in every option: it only
authorises Google as a seller and is harmless without ads; delete it only if you close the AdSense account.

## AdSense settings to check (you)

Unchanged from Milestone 1.5 (`docs/ADVERTISING.md`): Sites, Auto ads on or off, Privacy & messaging (EEA/UK
consent and US state regulations), blocking controls for sensitive categories, and the revenue reports.
