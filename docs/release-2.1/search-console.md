# After release: telling Google Search about the new pages

**For the owner to do, after the release is deployed and verified.** Claude does not sign in to Search Console, create
properties, or change DNS. Nothing here is needed for the site to work; it only helps Google find the new pages
sooner and shows whether it could read the sitemaps.

## What changes at release

- `https://knovay.com/sitemap.xml` grows from the 19 URLs production lists today to 47: the Linearia hub, its 13
  explorers, the guided activities, the subject page and the other pages added in 2.1. Every listed page names itself
  as canonical (`npm run release:check` verifies both before release).
- `https://knovay.com/robots.txt` already points to that sitemap (`Sitemap: https://knovay.com/sitemap.xml`), so
  Google can find it without any action. Submitting it in Search Console adds reporting: when it was read, how many
  URLs it found, and any errors.
- The four lab sites (geoproof, physica, calculo, uil) change only their navigation; their sitemaps are unchanged and
  need no action.

## Steps (owner)

1. Sign in to Google Search Console with the Google account that owns Knovay.
2. Pick the property:
   - If a **Domain property** for `knovay.com` exists, use it; it covers `knovay.com` and all its subdomains.
   - If a **URL-prefix property** for `https://knovay.com/` exists, use it.
   - If neither exists, adding one needs verification. A Domain property is verified with a DNS TXT record, which is a
     DNS change and is outside this release (DNS stays unchanged). A URL-prefix property can be verified with an HTML
     file or a meta tag on the site, which is a site change. Either is your decision for a later, separate change;
     until then, the `robots.txt` line above is enough for Google to find the sitemap.
3. Open **Indexing → Sitemaps**. Under "Add a new sitemap", enter `sitemap.xml` (a Domain property needs the full URL,
   `https://knovay.com/sitemap.xml`) and choose **Submit**. Search Console needs owner permission on the property for
   this.
4. Check a day or two later that the status is **Success** and the number of discovered URLs is **47**. If not, open the
   row for the error, and tell me what it says.
5. Optional: in **URL inspection**, inspect `https://knovay.com/linear-algebra/` and choose **Request indexing**. Do not
   request indexing page by page for every explorer; the sitemap covers them.

## What not to expect

Submitting a sitemap tells Google where the pages are; it does not guarantee that they are indexed or how they rank,
and new pages can take days to weeks to appear. Search Console figures, if you look at them later, should not be
reported as learning or usage results.

## Reference

Google's Search Console Help, "Sitemaps report" (https://support.google.com/webmasters/answer/7451001), and Google
Search Central, "Build and submit a sitemap"
(https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).
