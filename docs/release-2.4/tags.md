# Release tags for Knovay 2.1 to 2.4: commands for you

GitHub has only `knovay-2.0`. Tag pushes are blocked for this session's access: a push of `knovay-2.1` was attempted
once on 12 December 2026, was refused, and has not been retried. There is no workaround and none was looked for, so
the four tags below have to be created and pushed by you. `knovay-2.1` and `knovay-2.2` also exist in this session's
local copy only; the commands below create them from the commit hash, which works whether or not you already have them.

## The commits

| Tag | Commit (full) | What was published, and when it finished deploying |
|---|---|---|
| `knovay-2.1` | `b77c1e7ec9fe513133380be546286fe03a548f3b` | Linearia public beta. 12 December 2026, 00:44 CST (06:44 UTC) |
| `knovay-2.2` | `bdd0fd37111209d6ec450cc0a3468baeac05c422` | Post-release maintenance. 12 December 2026, 11:06 CST (17:06 UTC) |
| `knovay-2.3` | `4ae55bc641663dbcf5f67f71bd7080c59c4ad886` | Calculo 3D public beta (3A.0, 3A, 3B, 3B.1). 13 December 2026, 22:58 CST (2026-12-14 04:58 UTC) |
| `knovay-2.4` | `896a2852e78b51a7932e5f43280bf89b5bb89572` | Multiple integrals (3C, 3C.1, 3C.2). 15 December 2026, 18:38 CST (2026-12-16 00:38 UTC) |

**2.4 points at `896a285`, not at the head of `main`.** The milestone first went live as `e9c3b00`; `896a285` is the
merge that added the 3C.2 fix and is the published state the name refers to. Everything after it on `main`
(`660d093`, `9d4dcac`, `cea484b`) changes only documentation and the developer-only device check, neither of which
`_config.yml` lets Jekyll publish, so the deployed site did not change. Tagging the head of `main` instead would point
the release at commits that are not part of it.

The 2.2.1, 2.2.2 and 2.2.3 maintenance releases (`f0c7d55`, `dbefd19`, `bd433256`) are recorded in `CHANGELOG.md` and
are not tagged here; add tags for them the same way if you want them.

## On your computer, in a clone of `Richard4481234/knovay`

1. Check that all four commits are on `main`, and see which tags already exist:

```bash
git fetch origin
for c in b77c1e7ec9fe513133380be546286fe03a548f3b \
         bdd0fd37111209d6ec450cc0a3468baeac05c422 \
         4ae55bc641663dbcf5f67f71bd7080c59c4ad886 \
         896a2852e78b51a7932e5f43280bf89b5bb89572; do
  git merge-base --is-ancestor "$c" origin/main && echo "on main: $c"
done
git ls-remote --tags origin       # expect only refs/tags/knovay-2.0 (and knovay-2.0^{})
git tag -l 'knovay-2.*'           # local tags; see "If a tag already exists" below
```

All four lines must print. If one does not, stop and tell me: the commit is not on `main` and the tag would be wrong.

2. Create the four annotated tags on those exact commits:

```bash
git tag -a knovay-2.1 b77c1e7ec9fe513133380be546286fe03a548f3b -m "Knovay 2.1: Linearia public beta. Deployed 12 December 2026."
git tag -a knovay-2.2 bdd0fd37111209d6ec450cc0a3468baeac05c422 -m "Knovay 2.2: post-release maintenance. Deployed 12 December 2026."
git tag -a knovay-2.3 4ae55bc641663dbcf5f67f71bd7080c59c4ad886 -m "Knovay 2.3: Calculo 3D public beta (Milestones 3A.0, 3A, 3B, 3B.1). Deployed 13 December 2026."
git tag -a knovay-2.4 896a2852e78b51a7932e5f43280bf89b5bb89572 -m "Knovay 2.4: multiple integrals in Calculo 3D (Milestones 3C, 3C.1, 3C.2). Deployed 15 December 2026. Name given 16 December 2026."
```

3. Verify each tag points where it should, then push. A plain push, never `--force`:

```bash
git rev-parse knovay-2.1^{commit} knovay-2.2^{commit} knovay-2.3^{commit} knovay-2.4^{commit}
```

That must print, in order:

```
b77c1e7ec9fe513133380be546286fe03a548f3b
bdd0fd37111209d6ec450cc0a3468baeac05c422
4ae55bc641663dbcf5f67f71bd7080c59c4ad886
896a2852e78b51a7932e5f43280bf89b5bb89572
```

If any line differs, delete that tag locally (`git tag -d <tag>`) and create it again from step 2. Only then:

```bash
git push origin refs/tags/knovay-2.1 refs/tags/knovay-2.2 refs/tags/knovay-2.3 refs/tags/knovay-2.4
git ls-remote --tags origin      # now lists knovay-2.0 to knovay-2.4
```

## If a tag already exists

- **Locally, pointing at the right commit** (step 3 prints the expected hash): nothing to do, just push it.
- **Locally, pointing elsewhere**: `git tag -d <tag>`, then create it again from step 2.
- **On GitHub already, pointing elsewhere**: do not force-push it. A tag others may have fetched should not be moved;
  tell me and we can decide between leaving it and publishing a corrected name.

## Afterwards

GitHub shows the tags under *Releases* → *Tags*. Creating a GitHub Release from a tag is optional; a release's notes
can be copied from that version's section of `CHANGELOG.md`. Tagging publishes nothing on its own: the site is built
from `main`, so none of this changes what knovay.com serves.
