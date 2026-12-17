# 15. Release tags: commands for the repository owner

GitHub currently has only `knovay-2.0`. The `knovay-2.1` and `knovay-2.2` tags exist only in the session's local
copy, because this session's access does not allow tag pushes. A push of `knovay-2.1` was attempted once on 12
December 2026 and was blocked by the session's permissions. It was not retried, and there was no workaround.

The tags point at the verified release merges on `main`:

| Tag | Commit (full) | What it is |
|---|---|---|
| `knovay-2.1` | `b77c1e7ec9fe513133380be546286fe03a548f3b` | Knovay 2.1: Linearia public beta (merge of `knovay-2.1/milestone-2d`) |
| `knovay-2.2` | `bdd0fd37111209d6ec450cc0a3468baeac05c422` | Knovay 2.2: post-release maintenance (merge of `knovay-2.2/maintenance`); production now |

## On your computer, in a clone of `Richard4481234/knovay`

1. Check that both commits are on `main`, and that neither tag exists yet:

```bash
git fetch origin
git merge-base --is-ancestor b77c1e7ec9fe513133380be546286fe03a548f3b origin/main && echo "2.1 is on main"
git merge-base --is-ancestor bdd0fd37111209d6ec450cc0a3468baeac05c422 origin/main && echo "2.2 is on main"
git ls-remote --tags origin                    # expect only refs/tags/knovay-2.0 (and its ^{})
git tag -l 'knovay-2.*'                         # if knovay-2.1 or knovay-2.2 is listed, see "If a tag already exists"
```

2. Create the two annotated tags on those exact commits:

```bash
git tag -a knovay-2.1 b77c1e7ec9fe513133380be546286fe03a548f3b -m "Knovay 2.1: Linearia public beta. Release merge b77c1e7, deployed 12 December 2026."
git tag -a knovay-2.2 bdd0fd37111209d6ec450cc0a3468baeac05c422 -m "Knovay 2.2: post-release maintenance. Release merge bdd0fd3, deployed 12 December 2026."
```

3. Check them, then push them (a plain push: never `--force`):

```bash
git rev-parse knovay-2.1^{commit} knovay-2.2^{commit}   # must print the two full hashes above
git push origin refs/tags/knovay-2.1 refs/tags/knovay-2.2
git ls-remote --tags origin                    # now lists knovay-2.0, knovay-2.1 and knovay-2.2
```

**If a tag already exists** locally or on GitHub, compare it first with `git rev-parse <tag>^{commit}`:
- If it points at the commit above, there is nothing to do for that tag.
- If it points anywhere else, stop. Do not delete, move or force it; tell me what it points at.

**Without a terminal:** on GitHub, open Releases and choose "Draft a new release". Type the tag name (`knovay-2.1`)
and choose "Create new tag on publish". As the target, pick the commit under "Recent commits" (`b77c1e7` for 2.1,
`bdd0fd3` for 2.2), then publish. Before publishing, check that the short hash shown is the right one.
