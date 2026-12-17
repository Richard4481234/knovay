# Knovay 2.2.3: the monthly-active-users badge on the homepage

Branch `knovay-2.3/home-monthly-users`, from `main` (`dbefd19`). Published at the owner's request, 13 December 2026,
after the owner approved the design and the wording.

## What changed

- A gold badge above the homepage headline: "2,000+ monthly active users".
- Under the row of numbers, the note: "Monthly active users counted in person, December 2026."
- The figure is the owner's own count of users in person. Knovay does not measure it: its analytics are off by
  default, and GitHub Pages gives no visitor numbers.
- The figure and the note live in `data/curation.json` (`site.monthlyUsers`: `atLeast`, `note`). The build shows
  the badge only when both are set, and always with the note. Removing the setting removes both.
- The homepage's visual snapshots (light and dark, three sizes) were updated for the new badge.

## Checks

- `tests/content/home-users.test.mjs`: the badge and the note come from `data/curation.json`, together; the badge sits
  above the headline and the note under the numbers; the icon is hidden from screen readers.
- The homepage, accessibility (axe, light and dark, every size), visual, CSP and video tests.

## Updating or removing it

Change `atLeast` and `note` in `data/curation.json` (for example a new count or month), run `node tools/build.mjs`,
and publish. To remove it, delete `monthlyUsers` and rebuild.

## Rollback

`git revert -m 1 <merge commit>` on `main`, then push.
