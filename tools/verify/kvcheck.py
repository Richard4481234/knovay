"""Shared bookkeeping for Knovay's independent mathematical checks (Milestone 3A.0).

A Checker records every comparison as exact (no tolerance) or floating point (with its tolerance), every failure
with enough detail to reproduce it, and every skipped comparison with its reason. It never turns a skip into a pass:
the report says how many of each there were. Used by calc3a0_check.py; Linearia's checks (la2c, la2d) predate it and
are unchanged.
"""
import json
import sys
from collections import Counter


class Checker:
    def __init__(self, name):
        self.name = name
        self.counts = Counter()
        self.failures = []
        self.skips = Counter()
        self.notes = []
        # 4A.0: an unresolved case used to be counted and its detail thrown away, so the report could say that
        # two divergence faces were unresolved but not which two. "Report unresolved cases honestly" means
        # saying which ones; a count alone cannot be investigated or tracked between runs.
        self.unresolved_cases = []

    def exact(self, area, ok, detail=''):
        self.counts[('exact', area)] += 1
        if not ok:
            self.failures.append({'area': area, 'kind': 'exact', 'detail': detail})
        return ok

    def floating(self, area, got, want, tol, detail=''):
        self.counts[('float', area)] += 1
        ok = abs(got - want) <= tol
        if not ok:
            self.failures.append({'area': area, 'kind': 'float', 'detail': f'{detail} got {got!r} want {want!r} tol {tol!r}'})
        return ok

    def skip(self, area, reason):
        self.skips[(area, reason)] += 1

    def note(self, text):
        self.notes.append(text)

    def summary(self):
        exact = sum(v for (k, _), v in self.counts.items() if k == 'exact')
        flt = sum(v for (k, _), v in self.counts.items() if k == 'float')
        heur = sum(v for (k, _), v in self.counts.items() if k == 'heuristic')
        unres = sum(v for (k, _), v in self.counts.items() if k == 'unresolved')
        return {
            'check': self.name, 'exact_checks': exact, 'float_checks': flt, 'heuristic_checks': heur, 'unresolved': unres, 'failures': len(self.failures),
            'by_area': {f'{k} {a}': v for (k, a), v in sorted(self.counts.items())},
            'skipped': {f'{a}: {r}': v for (a, r), v in sorted(self.skips.items())},
            'unresolved_cases': self.unresolved_cases,
            'first_failures': self.failures[:20], 'notes': self.notes,
        }

    def finish(self, summary_path=None):
        s = self.summary()
        extra = f", {s['heuristic_checks']} heuristic checks, {s['unresolved']} unresolved by the engine" if s['heuristic_checks'] or s['unresolved'] else ''
        print(f"{self.name}: {s['exact_checks']} exact checks, {s['float_checks']} floating-point checks{extra}, {s['failures']} failure(s)")
        for k, v in s['by_area'].items():
            print(f'  {k}: {v}')
        if s['skipped']:
            print('  skipped (with reasons):')
            for k, v in s['skipped'].items():
                print(f'    {k}: {v}')
        if s['unresolved_cases']:
            print('  unresolved (the engine declined to decide; each one named):')
            for u in s['unresolved_cases']:
                print(f"    {u['area']}: {u['detail']}")
        for n in self.notes:
            print('  note:', n)
        for f in s['first_failures']:
            print('  FAIL', json.dumps(f)[:400])
        if summary_path:
            with open(summary_path, 'w') as fh:
                json.dump(s, fh, indent=1)
        return 1 if self.failures else 0


def exit_with(code):
    sys.exit(code)
