# 9. The release candidate and CI

## 9.1 The candidate

| | |
|---|---|
| Branch | `knovay-3/3c-integrals` (pushed to GitHub for CI; **not merged**) |
| Release candidate | **`fcce37d`** |
| Based on | `main` at `7279d20` (Knovay 2.3, live). `main` has not moved since |
| 3C (reviewed earlier) | `16ed330` |
| 3C.1 changes | 11 commits, below: 45 files under `assets/`, `content/`, `tools/`, `tests/` and `dev/`, 1,893 lines added and 315 removed. The rest of the diff is rebuilt pages (mostly version tokens) and this package |
| After the candidate | Documentation commits only (`docs/m3/3c1/`, and a note at the top of `docs/m3/3c/README.md`). `docs/` is not part of the site (`_config.yml`), so the site the candidate builds is unchanged |

The private claude.ai copy of the device check (its second version) and the local package were built from `fcce37d`.

| Commit | What |
|---|---|
| `26b58c8` | Mathematics: interval bounds named honestly and conditional on sampled checks; exact sign proofs (Bernstein); exact zeros in enclosures; dip search for narrow invalid regions; neutral improper-integral wording; C6 classification by what is proved; C2 and C4 written proofs; the Linearia link applied; checker and planted errors extended |
| `050e7d7` | Visual cues: selected cells, C7's markers, C6's image fill, scale badges, result notes as a list, the round-region hint |
| `7854c06` | Performance pass: C6's sign and overlap search in the worker; one-polygon region fills; C2's slice layer; long tasks split; no Intl at load; extended benchmark |
| `807b4d2` | Announcements; the 3C device check; the accessibility audit script; the Milestone 3D proposal |
| `b6e6916` | Focus kept when Cancel disappears; C6 keeps its sign when only f or the point changes; audit refinements |
| `8cb5cbd` | The search speed test measures CPU time (the timing-sensitive failure) |
| `28b371b` | Device check: calculation times without the typing debounce |
| `0d74a51` | C7's texts name the marker colours |
| `84d8d43` | Verification: the planted error for the worker's sign registered (59) |
| `13a9f17` | Linearia link test: poll guarded against a race |
| `fcce37d` | Results on narrow screens: a readout with its notes goes under its name, so the explanation has the full width |

Every commit is authored as "Claude <noreply@anthropic.com>", as on the earlier 3C commits. No history was rewritten
and nothing was force-pushed.

## 9.2 CI

GitHub Actions runs the whole suite on every push to the branch. Each run has five jobs:

- registry, unit, navigation, secrets and dependencies;
- browser, accessibility, links, CSP and feedback;
- Linearia's mathematical verification;
- Calculo 3D's mathematical verification (SymPy, mpmath, planted errors);
- the proposed Firestore rules, in the emulator only.

| Commit | Run | Result |
|---|---|---|
| `84d8d43` | 49414217798 | success, all five jobs |
| `13a9f17` | 49417832472 | success, all five jobs |
| `fcce37d` | 49422530311 | **success**, all five jobs |
| the documentation commit (this package) | started when it was pushed; its result is on the branch's Actions page | |

The production Firestore rules are unchanged; the emulator job tests only the proposed rules, as before. Nothing in 3C
or 3C.1 reads or writes the database.
