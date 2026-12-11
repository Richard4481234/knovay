# Advertising evaluation (Milestone 1.5)

No AdSense setting was changed. Revenue data was not available to this review; the questions at the end are
needed before any decision.

## Where ads are today

| Page | Ad code | Placement |
|---|---|---|
| knovay.com home | AdSense loader + 1 responsive unit (slot 7780655075) | inside "All labs", after the catalogue, near the bottom of the page |
| knovay.com/privacy | AdSense loader only (no unit) | serves ads only if Auto ads is on in the AdSense account |
| GeoProof, Physica, Calculo hubs | loader + 1 responsive unit each | below the catalogue, above the footer |
| All 240 simulations, games and UIL contest categories, Explore, subject pages | none | — |

So no simulation, game or practice page shows ads; a student working through a lab never sees one. The UIL A+
(grades 2–8) pages have no ad code.

## Comparison

| | Current (5 pages) | Reduced | Ad-free |
|---|---|---|---|
| What changes | — | remove the loader from privacy.html; keep the 4 units; request child-appropriate treatment (`data-tag-for-age-treatment`) or non-personalized ads | remove the loader and units from 5 pages |
| Speed | the loader and ad iframes load on 5 hub/home pages only, after the main content; they were blocked in every benchmark (all versions equally), so their cost is not in the numbers in PERFORMANCE.md | same pages, slightly less (no Auto ads on privacy) | fastest; no third-party scripts on these pages |
| Educational experience | ads are below the content, never inside a lab | same | best; nothing competes with the content |
| Visual consistency | an ad block of unpredictable size and colour at the foot of 4 pages | same | consistent |
| Mobile | responsive units can be tall on phones, at the end of the page | same | — |
| Privacy | Google advertising cookies on 5 pages; personalized ads unless restricted | fewer cookies if non-personalized/age treatment | no advertising cookies |
| Classroom use | many school networks block ad hosts (the pages still work); some teachers avoid sites with ads | better | best ("no ads" is a meaningful selling point for teachers) |
| Revenue | unknown (needs AdSense reports) | slightly lower than current | none; alternatives: donations, a school sponsor, grants for educational tools |

## Younger students: what Google's policies require

- Google's COPPA policy says that if you use its advertising on a site or section covered by COPPA, you must tell
  Google (Search Console), or tag the site, app or ad request for child-directed treatment
  (<https://support.google.com/publisherpolicies/answer/10436800>). Google now provides a "Tag for age treatment"
  (TFAT) for COPPA, GDPR and similar rules, added to each ad tag with `data-tag-for-age-treatment`
  (<https://support.google.com/adsense/answer/9009582>).
- For visitors in the EEA, UK and Switzerland, personalized AdSense ads require a Google-certified consent
  management platform integrated with the IAB TCF (<https://support.google.com/adsense/answer/13554116>). No
  consent banner exists on the Knovay sites today, so traffic from those regions should be receiving
  non-personalized or limited ads at most. Check **AdSense → Privacy & messaging → European regulations**.
- Math Games and UIL A+ are the parts most likely to be used by children under 13; neither has ads. If ads are
  kept on knovay.com (which links to them), treating the home page as child-directed is the cautious choice.

## Recommendation

1. Remove the AdSense loader from `privacy.html` (an ad on the page that explains ads is avoidable) — a code
   change, ready to make on approval.
2. Decide between **reduced** (units only on the 4 pages, with age treatment or non-personalized ads) and
   **ad-free**, using the AdSense revenue for the last 6–12 months. If the revenue is small, ad-free is the
   better fit for a free educational platform used in classrooms.
3. Whatever you choose, check the AdSense settings listed below; I did not open or change them.

## AdSense settings to check (you)

- **Sites**: which domains are listed and approved (knovay.com covers the subdomains).
- **Ads → By site → Auto ads**: on or off for knovay.com (privacy.html relies on it).
- **Privacy & messaging → European regulations / US state regulations**: whether a consent message is published.
- **Blocking controls → Content**: sensitive categories blocked (gambling, dating, etc.) for a student audience.
- **Payments / Reports**: revenue per month and per page, to decide between the options above.

## Questions for you

1. Roughly what has AdSense earned per month over the last year?
2. Do you want Knovay positioned as ad-free for schools?
3. Should knovay.com be tagged child-directed, or only specific sections?
