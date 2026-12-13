"""Planted errors for the Milestone 3B.1 scaling check: each mutation copies one exported case, changes it the way the
defect (or a regression of the fix) would, and runs the checker on that case alone. The unchanged case must pass and
the changed one must fail. The first mutation replaces the review case's answer by what the delivered 3B solver returns
on it (tools/verify/legacy/optkit-3b.mjs: 169 'solutions' and 121 'singular points').

Usage: python -I tools/verify/calc3b1_planted.py /tmp/calc3b1.json
"""
import copy
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import calc3b1_check as K  # noqa: E402


def find(lst, pred, what):
    for v in lst:
        if pred(v):
            return v
    raise LookupError(f'no case to plant into: {what}')


def mutations(D):
    M = []

    def add(name, area, key, pred, change):
        M.append((name, area, key, pred, change))

    s7 = lambda f, a, b: (lambda c: c['baseF'] == f and c['a'] == a and c['b'] == b)  # noqa: E731
    review = lambda c: c['review']  # noqa: E731
    leg = D['legacy']['review']
    add('the review case answered by the delivered 3B solver (169 solutions, 121 singular points)', 's7', 's7', review,
        lambda c: c.update(sols=copy.deepcopy(leg['sols']), sing=copy.deepcopy(leg['sing'])))
    add('the review case with its 121 singular points only', 's7', 's7', review, lambda c: c.update(sing=copy.deepcopy(leg['sing'])))
    add('the review case with one extra start accepted where it began (the absolute 10^-12 floor)', 's7', 's7', review,
        lambda c: c['sols'].append(copy.deepcopy(leg['sols'][0])))
    add('lambda not transformed (lambda0 instead of lambda0 a / b)', 's7', 's7', s7('x*y', 1e-07, 1),
        lambda c: [s.update(lam=s['lam'] / 1e-07) for s in c['sols']])
    add('lambda transformed by b / a instead of a / b', 's7', 's7', s7('x^2+2*y^2', 1, 1000.0),
        lambda c: [s.update(lam=s['lam'] * 1e6) for s in c['sols']])
    add('a solution moved by 10^-4 (an iterate accepted before it converged)', 's7', 's7', s7('x+y', 1e-14, 1e-14),
        lambda c: c['sols'][0]['p'].__setitem__(0, c['sols'][0]['p'][0] + 1e-4))
    add('a solution reported uncertain where it is certain', 's7', 's7', s7('x^2+y^2', 1e10, 1),
        lambda c: c['sols'][0].update(status='uncertain'))
    add('a solution dropped at a large scale (an absolute tolerance rejecting it)', 's7', 's7', s7('x^2-y', 1e14, 1e14),
        lambda c: c['sols'].pop())
    add('the kind not exchanged when f is multiplied by a negative number', 's7', 's7', s7('x', -1e-07, 1),
        lambda c: [s.update(kind={'local maximum': 'local minimum', 'local minimum': 'local maximum'}[s['kind']]) for s in c['sols']])
    add('the cusp\'s singular point missed at a small scale', 's7', 's7', lambda c: c['baseG'] == 'y^2-x^3' and c['a'] == 1 and c['b'] == 1e-14, lambda c: c.update(sing=[]))
    add('lambda not the rate of the optimum (a solution that did not move as c changed)', 's7', 's7', s7('x*y', 1, 1e-10),
        lambda c: c['rate'].update(rate=0.0))
    add('the search along the constraint stopped off the curve (an absolute stopping rule)', 's7', 's7', s7('x^2+2*y^2', 1, 1e-14),
        lambda c: c['along'][0]['p'].__setitem__(1, c['along'][0]['p'][1] + 1e-3))
    add('a curve of solutions reported as confirmed points', 's7x', 's7extra', lambda c: 'curve of solutions' in c['what'],
        lambda c: c.update(sols=[{**s, 'status': 'valid', 'curve': None} for s in c['sols']]))
    add('two close solutions of a small constraint merged into one', 's7x', 's7extra', lambda c: 'radius' in c['what'], lambda c: c['sols'].pop())
    add('the origin called a point of x^2 + y^2 = 10^-13', 's7x', 's7extra', lambda c: 'radius' in c['what'],
        lambda c: c.update(sing=[{'p': [0, 0], 'status': 'valid'}]))
    s6 = lambda src, a: (lambda c: c['baseSrc'] == src and c['a'] == a)  # noqa: E731
    add('every candidate of a small f tied (the max(1, |v|) floor)', 's6', 's6', s6('x^2 - 2*x*y + 2*y', 1e-14), lambda c: c.update(maxTies=len(c['cands']), minTies=len(c['cands'])))
    add('maximum and minimum not exchanged for a < 0', 's6', 's6', s6('x^2 + y^2 - 2*x', -1000.0), lambda c: c.update(max=c['min'], min=c['max']))
    add('the open disc: a verdict changed by the scale', 's6', 's6', s6('x^2 + y^2', 1e-14), lambda c: c.update(noMax=not c['noMax']))
    s5 = lambda src, a: (lambda c: c['baseSrc'] == src and c['a'] == a)  # noqa: E731
    add('10^-14 (x^2 - y^2) inconclusive instead of a saddle (the max(1, larger) floor)', 's5', 's5', s5('x^2 - y^2', 1e-14), lambda c: c['points'][0].update(kind='inconclusive'))
    add('x^4 + y^4 called a minimum by the test at a numerically found point', 's5', 's5', s5('x^4 + y^4', 1), lambda c: c['points'][0].update(kind='minimum'))
    add('a maximum not exchanged for a < 0', 's5', 's5', s5('-(x^2 - 1)^2 - y^2', -1e-10), lambda c: [q.update(kind='maximum') for q in c['points'] if q['kind'] == 'minimum'])
    add('the chain rule said to disagree for a small f', 's4', 's4', lambda c: c['a'] == 1e-14 and c['f'].endswith('(x*y)'), lambda c: c.update(agree=False))
    add('D_u f said to equal grad f . u for a small non-differentiable f (the absolute 10^-12)', 's3', 's3', lambda c: c['not'] and c['a'] == 1e-14, lambda c: c.update(agree=True))
    add('cancellation flagged where f(a, b) = 0 (the max(1, |f|) floor)', 's1', 's1', lambda c: c['f'].endswith('(x*y)') and c['a'] == 1e-14 and c['h'] == '1/10', lambda c: c.update(cancellation=True))
    add('10^-14 sqrt 2 left undecided (the max(1, scale) floor)', 'se', 'se', lambda c: c['src'] == '1/(1e-14*sqrt(2))', lambda c: c.update(kind='unresolved', value=None, text=None))
    add('a value off in its 5th digit near the edge of the domain reported as decided', 'se', 'se', lambda c: c['src'] == '1/(x - 0.1)' and c['pt'] == {'x': 0.1000000000001},
        lambda c: c.update(kind='approx', value=10001053995548.639))
    add('a level surface drawn through the pole of 1e14/x (the max(1, |c|) jump test)', 'siso', 'siso', lambda c: c['base'] == '1/x' and c['a'] == 1e14, lambda c: c.update(vertices=40, onPlaneX0=40))
    add('the sphere losing vertices at a large scale', 'siso', 'siso', lambda c: c['base'] != '1/x' and c['a'] == 1e14, lambda c: c.update(vertices=c['vertices'] - 12))
    return M


def main(path):
    data = json.load(open(path))
    keys = ['s7', 's7extra', 's6', 's5', 's4', 's3', 's1', 'se', 'siso']
    caught, bad, M = 0, [], mutations(data)
    for name, area, key, pred, change in M:
        base = {k: [] for k in keys}
        base['legacy'] = data['legacy']
        # the areas that compare a case with its own unscaled case need that case too
        picked = find(data[key], pred, name)
        base[key] = [picked]
        if key in ('s6',):
            base[key] += [c for c in data[key] if c['baseSrc'] == picked['baseSrc'] and c['a'] == 1 and c is not picked]
        if key == 's7extra':
            base[key] = data[key]
        if key == 'siso':
            base[key] = [c for c in data[key] if c['base'] == picked['base']]
        C0 = K.C3B('baseline')
        K.AREAS[area](C0, copy.deepcopy(base))
        if C0.failures:
            bad.append(f'{name}: the unchanged case already fails: {C0.failures[0]}'); continue
        mut = copy.deepcopy(base)
        target = [c for c in mut[key] if c == picked][0]
        change(target)
        C1 = K.C3B('planted')
        try:
            K.AREAS[area](C1, mut)
            ok = bool(C1.failures)
        except Exception as e:  # noqa: BLE001
            bad.append(f'{name}: the checker crashed: {e!r}'); continue
        if ok:
            caught += 1
            print(f'caught: {name}  [{C1.failures[0]["area"]}]')
        else:
            bad.append(f'NOT CAUGHT: {name}')
    print(f'calc3b1 planted errors: {caught} of {len(M)} caught')
    for b in bad:
        print(b)
    return 0 if caught == len(M) and not bad else 1


if __name__ == '__main__':
    sys.exit(main(sys.argv[1]))
