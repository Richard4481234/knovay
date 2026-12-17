"""Markdown report of the 2D cross-check summary (for the CI job summary): cases, checks, failures and skipped
comparisons, exact and floating-point results in separate tables, every skip with its reason.

    python3 -I tools/verify/report_md.py la2d-summary.json
"""
import json, sys

s = json.load(open(sys.argv[1]))
out = [f"### Linearia independent verification (2D), seed {s['seed']}", '',
       f"{s['cases']} cases, {s['total']} checks, **{s['failed']} failed**, {s['skipped']} comparisons skipped "
       f"(NumPy {s['numpy']}, Python {s.get('python', '?')}). Passing is evidence, not a proof.", '']
for kind, title in (('exact', 'Exact results (Python fractions, no tolerance)'), ('approx', 'Floating-point results (exact residuals; NumPy/LAPACK reference)')):
    rows = [(a, v) for a, v in s['areas'].items() if v['kind'] == kind]
    out += [f'#### {title}', '', '| Area | Checks | Failed | Skipped |', '|---|---|---|---|']
    out += [f"| {a} | {v['checks']} | {v['failed']} | {v['skipped']} |" for a, v in rows]
    out += [f"| **Total** | **{sum(v['checks'] for _, v in rows)}** | **{sum(v['failed'] for _, v in rows)}** | **{sum(v['skipped'] for _, v in rows)}** |", '']
reasons = {}
for v in s['areas'].values():
    for r, n in v.get('skipReasons', {}).items(): reasons[r] = reasons.get(r, 0) + n
if reasons:
    out += ['#### Why comparisons were skipped', '', 'Each one is a comparison whose answer is not determined at double precision; the other checks of the same case still ran.', '']
    out += [f'- {n}: {r}' for r, n in reasons.items()]
print('\n'.join(out))
