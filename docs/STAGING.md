# Staging: preview all five sites before release

A staging copy is the five sites built from your local checkouts, with every cross-site link pointed at
staging hosts instead of production. It never changes production files, DNS, AdSense or Firebase.

What the staging build changes (and nothing else), from `tools/staging/build.mjs`:

| In production | In staging |
|---|---|
| `https://knovay.com`, `https://geoproof.knovay.com`, … | the staging hosts (local: `http://knovay.localhost:8080`, `http://geoproof.knovay.localhost:8080`, …) |
| theme cookie `Domain=knovay.com` | `Domain=knovay.localhost` (so the theme still follows you across the five sites) |
| AdSense loader, ad slots, `push()` calls | removed: ads on a test copy would be invalid traffic on the real account |
| Firebase SDK from `www.gstatic.com` | a local stand-in (`tools/staging/firebase-stub`): reads find nothing, writes are kept in the browser as test data, sign-in is switched off |
| indexable pages, `robots.txt`, sitemaps | every page `noindex, nofollow` (meta tag and `X-Robots-Tag`), `robots.txt` disallows all, sitemaps removed |
| — | `<html data-kv-env="staging">` and a small "Staging copy · test data only" badge |

## Local preview (works now, no accounts or DNS)

Requirements: Node 20 or later, and the five repositories checked out side by side
(`knovay/`, `geoproof/`, `physica/`, `calculo/`, `uil/`), each on the branch you want to preview.

```sh
cd knovay
node tools/staging/build.mjs --port 8080      # writes .cache/staging (about 6,800 files)
node tools/staging/serve.mjs --port 8080
```

Then open **http://knovay.localhost:8080/**. Chrome, Edge and Firefox resolve every `*.localhost` name to
your own computer, so the five sites appear at:

- http://knovay.localhost:8080/ (home, Explore, subject pages, Math Games)
- http://geoproof.knovay.localhost:8080/
- http://physica.knovay.localhost:8080/
- http://calculo.knovay.localhost:8080/
- http://uil.knovay.localhost:8080/

Safari does not resolve `*.localhost` subdomains by default; use Chrome, Edge or Firefox.

### On a phone (same Wi-Fi)

Phones cannot reach `*.localhost` on your computer. Build a copy that puts each site on its own port of your
computer's network address, and serve it to the network:

```sh
node tools/staging/build.mjs --lan 192.168.1.23 --out .cache/staging-lan    # your computer's IPv4 address
node tools/staging/serve.mjs --dir .cache/staging-lan --bind 0.0.0.0        # ports 8080–8084
```

Then open `http://192.168.1.23:8080/` on the phone. Allow the firewall prompt for private networks only, and stop
the server (Ctrl+C) when you are done. Differences from the `*.localhost` copy: the theme choice is remembered per
site (a cookie cannot be shared by domain on an IP address), and UIL Practice's offline mode is unavailable (service
workers need HTTPS or localhost). Guest or school Wi-Fi often blocks devices from reaching each other.

To try issue reports: send one, then open the browser console; staged submissions are listed in
`sessionStorage["kv:test-submissions"]` with `isTest: true`.

Rebuild after changing any repository (the copy is a snapshot).

### What is tested automatically

`tests/e2e/staging.spec.mjs` builds a staging copy, serves it on `*.knovay.localhost:18471`, and checks
12 pages across all five sites (home, Explore, a subject page, Math Games, each lab hub and one simulation
per lab, a UIL contest page): each returns 200 from the staging host, carries `noindex` (tag and header) and
the staging marker, loads no AdSense, sends **no request to any host other than the staging hosts**, and
contains no link to a production host. It also follows the shared strip across the labs, opens a search
result into a staged lab, records issue reports as test data, and checks `robots.txt`/sitemaps.
Web fonts (fonts.googleapis.com) are the one third party allowed; they are not a Knovay site.

## Remote staging (needs your approval)

GitHub Pages publishes one site per repository and cannot add headers, so it cannot host a second copy of
five sites on their own hostnames without new repositories or DNS. Three options, none set up:

1. **Five free Cloudflare Pages (or Netlify) projects.** Each staged site gets its own `*.pages.dev` host at
   the root, so root-relative URLs work. Build with a host map:

   ```json
   {
     "knovay.com":          { "origin": "https://knovay-staging.pages.dev" },
     "geoproof.knovay.com": { "origin": "https://geoproof-staging.pages.dev" },
     "physica.knovay.com":  { "origin": "https://physica-staging.pages.dev" },
     "calculo.knovay.com":  { "origin": "https://calculo-staging.pages.dev" },
     "uil.knovay.com":      { "origin": "https://uil-staging.pages.dev" }
   }
   ```
   `node tools/staging/build.mjs --map hosts.json --out ../staging-out` then upload each
   `../staging-out/<host>/` folder to its project. Costs nothing on the free tier but is new infrastructure
   and accounts (your approval needed). Limitation: `pages.dev` is a public suffix, so the theme cookie cannot
   be shared between the five staged sites (each remembers its own theme). Add HTTP basic auth (Cloudflare
   Access free tier) if staging should be private; the pages are `noindex` either way.
2. **`staging.knovay.com` subdomains** (`staging.knovay.com`, `geoproof.staging.knovay.com`, …) on any of the
   hosts above: closest to production, including the shared cookie (`Domain=staging.knovay.com`), but it
   needs **DNS changes**, which require your approval.
3. **Local preview only** (above), shared by screen or recording. No new infrastructure.

Do not point a staging copy at the production Firebase projects or the production AdSense client; the build
already prevents both.
