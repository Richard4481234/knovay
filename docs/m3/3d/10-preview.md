# 10. The private preview

A copy of the whole site as it would be after the Milestone 3D release, built from this branch at `5358db4`. It is
**not deployed**, it is not on knovay.com, and nothing in it sends anything anywhere.

`knovay-3d-rc-5358db4-local.zip` — about 8 MB, 531 files plus the device checks.

## How to open it

The pages load their code as ES modules, so they need a server; opening `index.html` from the file system will not
work. Any static server does. With Python:

```sh
cd knovay-3d-rc-5358db4-local
python3 -m http.server 8000
```

then open <http://localhost:8000/calculo-3d/>. The same `README-LOCAL.txt` is inside the zip, with the phone
instructions and the list of the eleven new pages.

## What is in it

The built site: every page, every stylesheet, every module, the data files and the registry — and, added beside
them, `/device-test/` (3B.1), `/device-test/3c/` (3C) and `/device-test/3d/` (this milestone's check).

Left out: the repository's `docs`, `tests`, `tools` and `content` sources, the staging machinery and the
Firebase configuration. The feedback button and the progress store behave as they do on the site, in that browser
only.

## What was checked in the copy itself

Served locally and opened in a headless browser: the hub, D1, D6, D7, D8 and the third activity all load, the 3D
views start, the integrals come back with the right values (4π out of the sphere on D8, 2π for Stokes on the
hemisphere), the device check opens, and no page reported an error.

## What it is for

Three things, in order of how much they would help:

1. **Read the eight explanations as a teacher.** Each page's "How it works" is the part a student will actually
   read. Anything that is wrong, unclear or the wrong length is worth more than any measurement in this package.
2. **Try it on a phone**, with the device check at `/device-test/3d/`. That is the one measurement nobody has.
3. **Work the eight questions** in `16-human-review-worksheet.md` against the pages, to check the mathematics
   independently of my verification.
