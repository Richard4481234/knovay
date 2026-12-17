# Tags for Knovay 2.5

My tag pushes to this repository have been refused before (see `docs/release-2.4/tags.md`), and I have not retried.
These are the commands for you to run, from a checkout with `origin` pointing at `Richard4481234/knovay`.

## The tag

`knovay-2.5` on the published commit — the merge that was deployed on 17 December 2026 at 00:23 CST
(06:23 UTC):

```sh
git fetch origin
git tag -a knovay-2.5 a78f208bf47afc2606b16c05c83f85cc6de538dc -m "Knovay 2.5: vector calculus in Calculo 3D (Milestone 3D)"
git push origin knovay-2.5
```

## Check it afterwards

```sh
git ls-remote --tags origin | grep knovay-2.5          # the tag is on GitHub
git rev-list -n 1 knovay-2.5                            # a78f208bf47afc2606b16c05c83f85cc6de538dc
```

## If the tag already exists

If `knovay-2.5` is already there and points somewhere else, decide first whether the other commit is the one you
want. To move it:

```sh
git tag -d knovay-2.5
git push origin :refs/tags/knovay-2.5
git tag -a knovay-2.5 a78f208bf47afc2606b16c05c83f85cc6de538dc -m "Knovay 2.5: vector calculus in Calculo 3D (Milestone 3D)"
git push origin knovay-2.5
```

## The earlier tags

Only `knovay-2.0` is on GitHub. The commands for `knovay-2.1` through `knovay-2.4` are in
`docs/release-2.4/tags.md` and are still accurate; they can be run in any order, before or after this one.
