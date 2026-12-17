# Knovay 2.3: the introduction video on the homepage

Branch `knovay-2.3/home-intro-video`, from `main` (`f0c7d55`). Not merged, not deployed.

## What changed

- **A new section right after the hero**, "Knovay in 40 seconds": a short text on the left and the player on the
  right, as in the hero. On narrow screens it is one column: the text, then the video, then the description.
- **The video is served from knovay.com itself.** No video host, no third-party player and no new outside address, so
  the Content Security Policy is unchanged (`default-src 'self'` already covers it).
- **It loads nothing until it is played** (`preload="none"`). Before that, only the poster (26 KB) is fetched. It
  never plays by itself, and it has the browser's own controls (keyboard and screen-reader accessible).
- **Captions** (`knovay-intro.en.vtt`, English): the video has music and no narration, so the one caption says so.
- **A description in words** under the video, "What the video shows, in words", one item per scene. It gives the
  exact Riemann sums (6.3, 6.09375 and 6.039).
- **A download link** (MP4, 5.7 MB).
- **Placeholder heights of the lazily drawn sections** (`content-visibility`), measured again at 1280, 820 and 390 px.
  The old ones dated from Milestone 2B and had fallen short as the flagships and paths grew (the flagships section is
  2,671 px tall on a tablet, against a placeholder of 1,900). With the video moving them down the page, the automated
  accessibility check on tablets found the next section's placeholder over the last flagship link. Sections now keep
  placeholders close to their real height at every width, as intended.

## The video file

| | Original | On the site |
|---|---|---|
| File | `Knovay-Intro.mp4`, as supplied | `assets/kv/media/knovay-intro.mp4` |
| Picture | 1920 × 1080, 60 frames/s, H.264 | 1920 × 1080, 30 frames/s, H.264 (High), CRF 23 |
| Sound | AAC stereo, 224 kb/s | AAC stereo, 128 kb/s |
| Length, size | 40 s, 17.3 MB | 40 s, 5.7 MB, index at the start (plays while it downloads) |
| Metadata | title, artist, comment | removed; title "Knovay: interactive math and science labs" |

The poster is the frame at 3 s ("Which goes farther?", both balls in flight), 1280 × 720 WebP, 26 KB.

## Checks

- **The video's numbers**, checked in `tests/content/home-video.test.mjs`:
  - ideal projectile at 20 m/s with g = 9.81 m/s²: 30° and 60° both land at 35.3 m; 15° lands at 20.4 m, 1.4 m high;
    20° lands at 26.2 m, 2.4 m high; 30° rises 5.1 m. "Can you beat 35.3 m?" has an answer: 45° gives 40.8 m;
  - the triangles' angles add to 180° in every frame checked (80 + 55 + 45, 111 + 39 + 30, 74 + 51 + 55, 61 + 38 + 81,
    48 + 47 + 85, 59 + 39 + 82);
  - the Riemann sums are those of the homepage's own model, f(x) = 0.125x³ − 0.9x² + 1.4x + 1.5 on [0, 4]: left sums
    6.3, 195/32 = 6.09375 and 6.039 for 4, 16 and 40 rectangles, exact area 6;
  - the shear keeps the area 1 (same base, same height).
- **One display issue in the video:** with 16 rectangles it shows 6.0937. The exact sum is 6.09375, which rounds to
  6.0938. The description on the page gives the exact value. The video itself is unchanged.
- **Sound:** judged from its spectrum (steady musical notes and transition sounds, no speech). I could not listen to it.
- **Tests:** the content test above; `tests/e2e/home-video.spec.mjs` (only the poster at load, then playback from
  knovay.com with its caption; the description; 16:9 and no overflow at every size); the existing homepage,
  accessibility (axe, light and dark, every size), visual and CSP tests.

## For the owner

- **The homepage inside the video shows "180 simulations … 14 subjects".** That is what knovay.com shows today. After
  the Calculo 3D public beta, the homepage will say 195 simulations and 15 subjects, so the video will show older
  numbers.
- **Ownership.** The video was supplied by the owner. Nothing here states its licence.
- **Bandwidth.** Each full play downloads 5.7 MB from GitHub Pages. GitHub's published soft limit for Pages is 100 GB
  of transfer a month.

## Rollback

`git revert -m 1 <merge commit>` on `main`, then push. The video, poster and captions are removed with it.
