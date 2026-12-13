"""Planted errors for the Milestone 3B check: each mutation copies one exported case, changes one thing the way a bug
would (several are the very bugs the review of 3A found), and runs the checker on that case alone. The unchanged case
must pass and the changed one must fail; a mutation that passes means the checker is not checking what it claims, and
this script fails.

Usage: python -I tools/verify/calc3b_planted.py /tmp/calc3b.json
"""
import copy
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import calc3b_check as K  # noqa: E402


def find(lst, pred, what):
    for v in lst:
        if pred(v):
            return v
    raise LookupError(f'no case to plant into: {what}')


def case(key, pred, what):
    def pick(d):
        d[key] = [find(d[key], pred, what)]
        return d[key][0]
    return pick


def mutations():
    M = []
    def add(name, area, key, pred, change):
        M.append((name, area, key, pred, change))
    cp = lambda src, scale=None: (lambda c: c['src'] == src and c['scale'] == scale)  # noqa: E731
    # ---- correction A
    add('A: x^4 + y^4 called a minimum by the second-derivative test (the test says nothing there)', 'critical', 'critical', cp('x^4+y^4'),
        lambda c: c['points'][0].update(kind='minimum', test='decided'))
    add('A: the minimum of 10^-8 (x^2 + y^2) missed (the review case)', 'critical', 'critical', cp('0.00000001*(x^2+y^2)'), lambda c: c.update(points=[]))
    add('A: 10^12 (x^2 - y^2) decided differently from x^2 - y^2 (an absolute threshold)', 'critical', 'critical', cp('x^2-y^2', '1e12'),
        lambda c: c['points'][0].update(kind='minimum'))
    add('A: a critical point moved by 10^-4', 'critical', 'critical', cp('x^3-3*x+y^2'), lambda c: c['points'][1]['p'].__setitem__(0, c['points'][1]['p'][0] + 1e-4))
    add('A: x^4 - y^4 called a saddle by the test', 'critical', 'critical', cp('x^4-y^4'), lambda c: c['points'][0].update(kind='saddle', test='decided'))
    add('A: the minimum of x^2 + y^4 reported as a curve of critical points', 'critical', 'critical', cp('x^2+y^4'), lambda c: c['points'][0].update(kind='curve', curvePoints=[[0, 0]]))
    # ---- correction B
    th = lambda src: (lambda c: c['src'] == src)  # noqa: E731
    add('B: -10^-12 left negative (the review case)', 'theta', 'theta', th('-0.000000000001'), lambda c: c.update(text='(-1/1000000000000)', value=-1e-12, turns='0'))
    add('B: 2 pi normalised to 2 pi instead of 0', 'theta', 'theta', th('2*pi'), lambda c: c.update(text='2*pi', value=6.283185307179586, turns='0'))
    add('B: 2 pi - 10^-12 counted as one turn', 'theta', 'theta', th('2*pi-0.000000000001'), lambda c: c.update(turns='1', text='(-1/1000000000000)', value=-1e-12))
    add('B: 10^20 one turn off', 'theta', 'theta', th('1e20'), lambda c: c.update(turns=str(int(c['turns']) + 1)))
    add('B: a value off by 10^-12', 'theta', 'theta', th('-pi/3'), lambda c: c.update(value=c['value'] + 1e-12))
    # ---- correction C
    cu = lambda r, t: (lambda c: c['r'] == r and c['t'] == t)  # noqa: E731
    add("C: (t, |t|^3, 0) at 0: speed undefined because r''' does not exist (the review case)", 'curves', 'curves', cu(['t', 'abs(t)^3', '0'], '0'),
        lambda c: c.update(speed={'kind': 'undefined', 'value': None, 'text': None}))
    add('C: (t, |t|^3, 0) at 0: a torsion of 0 given where kappa = 0', 'curves', 'curves', cu(['t', 'abs(t)^3', '0'], '0'), lambda c: c.update(torsion={'kind': 'exact', 'value': 0, 'text': '0'}))
    add("C: (t, |t|^3, 0) at 0: r''' said to exist", 'curves', 'curves', cu(['t', 'abs(t)^3', '0'], '0'), lambda c: c['orders'].__setitem__(2, {'value': [0, 0, 0], 'text': ['0', '0', '0']}))
    add('C: (t, 10^-13 t^2, 0) at 0: no normal, as if kappa were 0 (the review case)', 'curves', 'curves', cu(['t', '1e-13*t^2', '0'], '0'), lambda c: c['frame'].update(status='zero', N=None, aN=0))
    add('C: (t, 10^-13 t^2, 0) at 0: curvature 0', 'curves', 'curves', cu(['t', '1e-13*t^2', '0'], '0'), lambda c: c.update(curvature={'kind': 'exact', 'value': 0, 'text': '0'}))
    add('C: the helix curvature off by a relative 10^-9', 'curves', 'curves', cu(['cos(t)', 'sin(t)', 't'], '1'), lambda c: c.update(curvature={'kind': 'approx', 'value': 0.5 * (1 + 1e-9), 'text': None}))
    # ---- B1
    b1 = lambda src, p: (lambda c: c['src'] == src and c['p'] == p)  # noqa: E731
    CF = 'x*y*(x^2-y^2)/(x^2+y^2)'
    add("B1: the counterexample's mixed partials made equal (f_yx = -1)", 'b1', 'b1', b1(CF, ['0', '0']), lambda c: c['second']['fyx'].update(text='-1', value=-1))
    add("B1: Clairaut's hypothesis claimed at the counterexample's origin", 'b1', 'b1', b1(CF, ['0', '0']), lambda c: c.update(clairaut=True))
    add('B1: f_x of |x| + y^2 at (0, 1) said to exist (= 0)', 'b1', 'b1', b1('abs(x) + y^2', ['0', '1']), lambda c: c.update(fx={'kind': 'exact', 'value': 0, 'text': '0', 'existence': 'exists'}))
    add('B1: f_y of x^2 y + y^3 at (1, 2) with the wrong sign', 'b1', 'b1', b1('x^2*y + y^3', ['1', '2']), lambda c: c['fy'].update(text='-13', value=-13))
    add('B1: an exact difference quotient off by 10^-20', 'b1', 'b1', b1('x^2*y + y^3', ['1', '2']), lambda c: c['quotients'][0]['x'].update(text=f"({c['quotients'][0]['x']['text']}) + 1/10^20"))
    add('B1: f_xy of sin x cos y swapped with f_xx', 'b1', 'b1', b1('sin(x)*cos(y)', ['pi/3', 'pi/4']), lambda c: c['second'].update(fxy=c['second']['fxx']))
    # ---- B2
    b2 = lambda src: (lambda c: c['src'] == src and c['p'] == ['0', '0'])  # noqa: E731
    add('B2: the cone said to be differentiable at its tip', 'b2', 'b2', b2('sqrt(x^2 + y^2)'), lambda c: c.update(verdict='proved', proved=True))
    add('B2: sqrt|xy| said to be differentiable at the origin (partials exist there)', 'b2', 'b2', b2('sqrt(abs(x*y))'), lambda c: c.update(verdict='proved'))
    add("B2: x y said not differentiable at the origin, without a reason", 'b2', 'b2', b2('x*y'), lambda c: c.update(verdict='disproved', ratios=[]))
    add('B2: an exact error ratio off', 'b2', 'b2', lambda c: c['src'] == 'x^2 + y^2', lambda c: c['ratios'][1]['ratio'].update(text=f"({c['ratios'][1]['ratio']['text']}) * 2"))
    add("B2: the plane's f_y off by 1", 'b2', 'b2', lambda c: c['src'] == '(x^2 - y^2)/3', lambda c: c['py'].update(text=f"({c['py']['text']}) + 1"))
    # ---- B3
    b3 = lambda src: (lambda c: c['src'] == src)  # noqa: E731
    add('B3: D_u f of x^2 y/(x^4 + y^2) at the origin taken as grad f . u = 0 (45 degrees)', 'b3', 'b3', b3('x^2*y/(x^4+y^2)'), lambda c: c['dirs'][2]['du'].update(text='0', value=0))
    add('B3: the typed vector (3, 4) not normalised', 'b3', 'b3', b3('4 - x^2 - 2*y^2'), lambda c: c['dirs'][7].update(u=['3', '4']))
    add('B3: D_u f on the hill off by a relative 10^-9 (floating point)', 'b3', 'b3', b3('sin(x) + cos(y)'), lambda c: c['dirs'][1].update(du={'kind': 'approx', 'value': (c['dirs'][1]['du']['value'] or 1) * (1 + 1e-8) + 1e-9, 'text': None}))
    add('B3: D_u f of the cone at its tip said to exist', 'b3', 'b3', b3('sqrt(x^2 + y^2)'), lambda c: c['dirs'][0].update(du={'kind': 'exact', 'value': 0, 'text': '0', 'existence': 'exists'}))
    # ---- B4
    p4 = lambda f, r: (lambda c: c['f'] == f and c['r'] == r)  # noqa: E731
    add('B4: the composite through the cone tip, |t|, said differentiable at 0', 'b4', 'b4paths', p4('sqrt(x^2 + y^2)', ['t', '0']), lambda c: c.update(direct={'kind': 'exact', 'value': 1, 'text': '1', 'existence': 'exists'}))
    add('B4: the rate of climb along the level curve made nonzero', 'b4', 'b4paths', p4('x^2 + y^2', ['2cos(t)', '2sin(t)']), lambda c: c.update(direct={'kind': 'exact', 'value': 1, 'text': '1', 'existence': 'exists'}))
    add('B4: the Jacobian product in the wrong order (entries swapped)', 'b4', 'b4jac', lambda c: c['f'] == 'x^2 - y', lambda c: c.update(prod=[c['prod'][1], c['prod'][0]]))
    add('B4: the implicit slope on the circle with the wrong sign', 'b4', 'b4imp', lambda c: c['F'] == 'x^2 + y^2' and c['p'] == ['3/5', '4/5'], lambda c: c['dydx'].update(text='3/4', value=0.75))
    add("B4: the folium's double point given a slope", 'b4', 'b4imp', lambda c: c['F'] == 'x^3 + y^3 - 3*x*y' and c['p'] == ['0', '0'], lambda c: c.update(status='ok'))
    # ---- B5
    b5 = lambda src: (lambda c: c['src'] == src)  # noqa: E731
    add('B5: x^4 - y^4 decided a saddle by the test', 'b5', 'b5', b5('x^4 - y^4'), lambda c: c['points'][0].update(kind='saddle'))
    add('B5: an example missing one of its critical points', 'b5', 'b5', b5('-(x^2 - 1)^2 - y^2'), lambda c: c['points'].pop())
    add('B5: a Hessian entry off by 1', 'b5', 'b5', b5('x^3 - 3*x + y^2'), lambda c: c['points'][0]['H'][2].update(text='3', value=3))
    add('B5: eigenvalues of the wrong sign', 'b5', 'b5', b5('x^2 + (3)*x*y + y^2'), lambda c: c['points'][0].update(lam=[1, -5]))
    add('B5: x^2 + 2xy + y^2 decided a minimum (D = 0)', 'b5', 'b5', b5('x^2 + (2)*x*y + y^2'), lambda c: c['points'][0].update(kind='minimum'))
    # ---- B6
    b6 = lambda src: (lambda c: c['src'] == src)  # noqa: E731
    add('B6: the maximum on the rectangle off by 10^-6', 'b6', 'b6', b6('x^2 - 2*x*y + 2*y'), lambda c: c['max'].update(v=c['max']['v'] + 1e-6))
    add("B6: the cone tip's minimum missed (the nondifferentiable point)", 'b6', 'b6', b6('sqrt(x^2 + y^2) - x/2'), lambda c: c['min'].update(v=c['min']['v'] + 0.05))
    add('B6: the grid reports a value above the maximum', 'b6', 'b6', b6('x*y'), lambda c: c['grid'].update(hi=c['grid']['hi'] + 0.01))
    # ---- B7
    b7 = lambda f, g: (lambda c: c['f'] == f and c['g'] == g and c['preset'])  # noqa: E731
    add('B7: lambda of xy on the circle given as 1, not 1/2', 'b7', 'b7', b7('x*y', 'x^2 + y^2'), lambda c: c['sols'][0].update(l='1'))
    add('B7: a solution of the Lagrange system missing', 'b7', 'b7', b7('x*y', 'x^2 + y^2'), lambda c: c['sols'].pop())
    add("B7: the cusp's singular point dropped", 'b7', 'b7', b7('x', 'y^2 - x^3'), lambda c: c.update(sing=[]))
    add('B7: the rate of the optimum differs from lambda', 'b7', 'b7', b7('x^2 + 2*y^2', 'x + y'), lambda c: c.update(rate=c['rate'] + 1e-3))
    add("B7: an extreme on the curve wrongly called 'a Lagrange solution'", 'b7', 'b7', b7('x', 'y^2 - x^3'), lambda c: c['along'][0].update(lagrange=True, singular=False))
    add('B7: a Newton solution off the system', 'b7', 'b7', lambda c: not c['preset'] and c.get('sols'), lambda c: c['sols'][0]['p'].__setitem__(0, c['sols'][0]['p'][0] + 1e-6))
    # ---- activities
    add('activities: the best box with lambda = x/2', 'activities', 'box', lambda c: c['in']['S'] == 12, lambda c: c['out'].update(lam=c['out']['xbest'] / 2))
    add('activities: x^2 + 2xy + y^2 tested as a minimum', 'activities', 'saddle', lambda c: c['in']['surf'] == 'family' and c['in']['k'] == 2 and c['in']['verdict'] == 'none', lambda c: c['out'].update(test=1))
    add('activities: walking uphill, the angle from steepest ascent off by 1 degree', 'activities', 'uphill', lambda c: c['out']['grad'] > 0, lambda c: c['out'].update(upErr=c['out']['upErr'] + 1))
    return M


def main(path):
    data = json.load(open(path))
    keys = ['critical', 'theta', 'curves', 'b1', 'b2', 'b3', 'b4paths', 'b4jac', 'b4imp', 'b5', 'b6', 'b7', 'uphill', 'saddle', 'box']
    caught, bad = 0, []
    for name, area, key, pred, change in mutations():
        base = {k: [] for k in keys}
        base[key] = [find(data[key], pred, name)]
        C0 = K.C3B('baseline'); getattr(K, K.AREAS[area])(C0, copy.deepcopy(base))
        if C0.failures:
            bad.append(f'{name}: the unchanged case already fails: {C0.failures[0]}'); continue
        mut = copy.deepcopy(base); change(mut[key][0])
        C1 = K.C3B('planted')
        try:
            getattr(K, K.AREAS[area])(C1, mut)
            ok = bool(C1.failures)
        except Exception as e:  # noqa: BLE001   a crash is not a catch: the mutation or the checker is malformed
            bad.append(f'{name}: the checker crashed: {e!r}'); continue
        if ok:
            caught += 1
            print(f'caught: {name}  [{C1.failures[0]["area"]}]')
        else:
            bad.append(f'NOT CAUGHT: {name}')
    total = len(mutations())
    print(f'calc3b planted errors: {caught} of {total} caught')
    for b in bad:
        print(' ', b)
    return 0 if caught == total and not bad else 1


if __name__ == '__main__':
    sys.exit(main(sys.argv[1]))
