"""Independent check of the Milestone 3B.1 scaling corrections with SymPy and mpmath.

Usage: python -I tools/verify/calc3b1_check.py /tmp/calc3b1.json [--summary out.json] [--only s7,s6]

Nothing here shares code with the engine. The review found that B7's Lagrange solver reported 169 solutions and 121
singular points for f = 10^-14 x on g = 10^-14 (x^2 + y^2) = 10^-14 (x on the unit circle), whose answer is exactly two
stationary points, (1, 0) and (-1, 0), with the largest value 10^-14 and the smallest -10^-14. Each area takes problems
with known answers, multiplied by factors from +-10^-14 to +-10^14, and checks the engine's answer for every factor
against the exact answer of the scaled problem:
  s7      Lagrange: SymPy solves the unscaled system exactly; each scaled solution must satisfy the SCALED system exactly
          (checked by substitution in rational arithmetic), and the engine must list exactly those solutions in the
          window as 'valid' (positions within 1e-9, lambda = lambda0 * a / b within 1e-9 relative), each with
          independently normalised residuals small at 50 digits, no 'uncertain' entry, exactly the exact singular points,
          kinds from the bordered Hessian (local maximum where it is positive, minimum where negative), lambda as the
          rate of the optimum, the search along the curve on the curve; the review case by name
  s7x     a curve of solutions reported once and never as confirmed points; a constraint far smaller than the window
          (two close solutions kept apart, the origin never called a point of it)
  s6      extreme values on regions: the largest and smallest values at the exact maximiser and minimiser of a f
          (exchanged when a < 0), the same ties and verdicts for every a
  s5      critical points: the exact points, and kinds from the determinant test (maximum and minimum exchanged when a < 0)
  s4, s3  the chain rule and D_u f = grad f . u: 'agree' for every a where they agree, never where they do not
  s1      the difference quotient's cancellation flag: decided by the digits the two values share (mpmath), for every a
  se      the evaluator decides signs of small constants (10^-14 sqrt 2), values checked at 40 digits
  siso    level surfaces: the same surface for every a, and no surface drawn through a pole at any scale
"""
import json
import math
import os
import sys

import mpmath
import sympy as sp

sys.path.insert(0, os.path.dirname(__file__))
from calc3b_check import C3B, S, fnum, x, y, lam, exact_critical, det_kind, region_candidates, KNOWN_EXTREMES  # noqa: E402

mpmath.mp.dps = 50
W = 6
VALID_REL = 1e-9


def rq(v):
    """A float factor as the exact rational the engine reads from its text (1e-14 is read as 1/10^14)."""
    return S(repr(v)) if isinstance(v, float) else sp.Integer(v)


def mpf(v):
    return mpmath.mpf(v)


_BASE = {}


def base_solution(f, g, c):
    """SymPy's exact solutions of grad f = lambda grad g, g = c in the window [-3, 3]^2, the exact singular points of the
    constraint there, and the bordered Hessian at each solution."""
    key = (f, g, c)
    if key in _BASE:
        return _BASE[key]
    F, G, cc = S(f), S(g), S(c)
    eqs = [sp.diff(F, x) - lam * sp.diff(G, x), sp.diff(F, y) - lam * sp.diff(G, y), G - cc]
    sols = []
    for so in sp.solve(eqs, [x, y, lam], dict=True):
        if not all(v in so and not so[v].free_symbols for v in (x, y, lam)):
            continue
        X, Y = fnum(so[x]), fnum(so[y])
        if X is None or Y is None or fnum(so[lam]) is None or abs(X) > 3 or abs(Y) > 3:
            continue
        L = F - so[lam] * G
        Hb = sp.Matrix([[0, sp.diff(G, x), sp.diff(G, y)], [sp.diff(G, x), sp.diff(L, x, 2), sp.diff(L, x, y)], [sp.diff(G, y), sp.diff(L, x, y), sp.diff(L, y, 2)]])
        dB = sp.simplify(Hb.det().subs({x: so[x], y: so[y]}))
        kind = 'local maximum' if dB > 0 else 'local minimum' if dB < 0 else None
        sols.append({'x': so[x], 'y': so[y], 'l': so[lam], 'kind': kind, 'v': F.subs({x: so[x], y: so[y]})})
    sing = []
    for so in sp.solve([sp.diff(G, x), sp.diff(G, y), G - cc], [x, y], dict=True):
        if x in so and y in so and not so[x].free_symbols and not so[y].free_symbols:
            X, Y = fnum(so[x]), fnum(so[y])
            if X is not None and Y is not None and abs(X) <= 3 and abs(Y) <= 3:
                sing.append((so[x], so[y]))
    _BASE[key] = (sols, sing)
    return _BASE[key]


def residuals(F, G, cc, X, Y, L):
    """The scaled system's residuals at the engine's floats, at 50 digits, normalised independently: stationarity by
    |grad F| + |L| |grad G|, feasibility by |grad G| times the window width (about the distance to the curve)."""
    sub = {x: sp.Float(X, 50), y: sp.Float(Y, 50)}
    fx, fy, gx, gy = (mpf(sp.N(e.subs(sub), 50)) for e in (sp.diff(F, x), sp.diff(F, y), sp.diff(G, x), sp.diff(G, y)))
    gv = mpf(sp.N((G - cc).subs(sub), 50))
    Lm = mpf(L)
    rs = mpmath.hypot(fx - Lm * gx, fy - Lm * gy) / (mpmath.hypot(fx, fy) + abs(Lm) * mpmath.hypot(gx, gy))
    rf = abs(gv) / (mpmath.hypot(gx, gy) * W) if mpmath.hypot(gx, gy) > 0 else mpf('inf')
    return rs, rf


def check_s7(C, D):
    for c in D['s7']:
        a, b = c['a'], c['b']
        detail = f"{c['f']} on {c['g']} = {c['c']}"
        sols, sing = base_solution(c['baseF'], c['baseG'], c['baseC'])
        if not C.exact('s7: the constraint is found in the window at every scale', not c.get('error'), f"{detail}: {c.get('error')}"):
            continue
        F, G, cc, A, Bq = S(c['f']), S(c['g']), S(c['c']), rq(a), rq(b)
        # the transformed exact solutions solve the scaled system exactly (rational arithmetic)
        for so in sols:
            Ls = so['l'] * A / Bq
            eqs = [sp.diff(F, x) - Ls * sp.diff(G, x), sp.diff(F, y) - Ls * sp.diff(G, y), G - cc]
            C.exact('s7: each exact solution, with lambda times a/b, solves the scaled system exactly', all(sp.simplify(e.subs({x: so['x'], y: so['y']})) == 0 for e in eqs), detail)
        valid = [s for s in c['sols'] if s['status'] == 'valid']
        C.exact("s7: no 'uncertain' entry for these well-conditioned problems", all(s['status'] == 'valid' for s in c['sols']), f'{detail}: {[s["status"] for s in c["sols"]]}')
        C.exact('s7: exactly the exact solutions in the window are listed as valid (count)', len(valid) == len(sols), f'{detail}: {len(valid)} listed, {len(sols)} exact; a = {a}, b = {b}')
        for so in sols:
            m = [s for s in valid if abs(s['p'][0] - fnum(so['x'])) <= 1e-9 and abs(s['p'][1] - fnum(so['y'])) <= 1e-9]
            if not C.exact('s7: each exact solution is listed, at its position (1e-9)', len(m) == 1, f"{detail}: ({so['x']}, {so['y']})"):
                continue
            s = m[0]
            Lw = fnum(so['l'] * A / Bq, 50)
            C.floating('s7: lambda transforms as lambda0 * a / b (relative 1e-9)', s['lam'], float(Lw), 1e-9 * abs(float(Lw)) + 1e-300, f'{detail}: a = {a}, b = {b}')
            C.floating('s7: f at the solution is a times the unscaled value (relative 1e-12)', s['v'], float(fnum(so['v'] * A, 50)), 1e-12 * abs(float(fnum(so['v'] * A, 50))) + 1e-300, detail)
            rs, rf = residuals(F, G, cc, s['p'][0], s['p'][1], s['lam'])
            C.floating('s7: stationarity residual, normalised by |grad F| + |lambda| |grad G| (50 digits)', float(rs), 0.0, VALID_REL, detail)
            C.floating('s7: feasibility residual, normalised by |grad G| times the window (50 digits)', float(rf), 0.0, 1e-10, detail)
            if so['kind'] and s['onCurve']:
                # the scaled bordered Hessian is b^2 a times the unscaled one: its sign, and so the kind, flips with a
                kw = so['kind'] if a > 0 else {'local maximum': 'local minimum', 'local minimum': 'local maximum'}[so['kind']]
                C.exact('s7: the kind along the constraint is the bordered Hessian\'s (b^2 a times the unscaled one)', s['kind'] == kw, f"{detail}: {s['kind']} vs {kw}")
        vs = [q for q in c['sing'] if q['status'] == 'valid']
        C.exact('s7: exactly the exact singular points of the constraint are listed as valid', len(vs) == len(sing) and all(any(abs(q['p'][0] - fnum(X)) <= 1e-6 and abs(q['p'][1] - fnum(Y)) <= 1e-6 for q in vs) for X, Y in sing), f'{detail}: {vs} vs {sing}')
        C.exact('s7: no unconfirmed singular point for these problems', all(q['status'] == 'valid' for q in c['sing']), detail)
        for al in c['along']:
            sub = {x: sp.Float(al['p'][0], 30), y: sp.Float(al['p'][1], 30)}
            gx, gy = (fnum(sp.diff(G, v).subs(sub), 30) for v in (x, y))
            ng = math.hypot(float(gx), float(gy))
            if ng > 0:
                C.floating('s7: the search along the constraint stays on it (distance as a fraction of the window)', float(abs(fnum((G - cc).subs(sub), 40))) / (ng * W), 0.0, 1e-7, detail)
            nearest = min((math.hypot(fnum(so['x']) - al['p'][0], fnum(so['y']) - al['p'][1]) for so in sols), default=math.inf)
            C.exact("s7: 'a Lagrange solution' exactly when the extreme found along the curve is at one", bool(al['lagrange']) == (nearest <= 1e-5) or al['singular'], f'{detail}: {al}')
        if c['rate'] is not None:
            C.floating('s7: lambda is the rate of change of the optimum with c', c['rate']['rate'], c['rate']['lam'], 1e-5 * abs(c['rate']['lam']), detail)
        if c['review']:
            pts = sorted((round(s['p'][0], 12) + 0.0, round(s['p'][1], 12) + 0.0) for s in valid)
            C.exact('s7 review case: exactly two stationary points, (1, 0) and (-1, 0)', pts == [(-1.0, 0.0), (1.0, 0.0)] and len(c['sols']) == 2, f'{detail}: {len(c["sols"])} solutions: {c["sols"][:3]}')
            C.exact('s7 review case: no singular points', len(c['sing']) == 0, f'{detail}: {len(c["sing"])} singular points')
            vals = sorted(s['v'] for s in valid)
            C.exact('s7 review case: largest value 1e-14 at (1, 0), smallest -1e-14 at (-1, 0)', len(vals) == 2 and abs(vals[1] - 1e-14) <= 1e-26 and abs(vals[0] + 1e-14) <= 1e-26 and [s['kind'] for s in sorted(valid, key=lambda q: q['p'][0])] == ['local minimum', 'local maximum'], f'{detail}: {vals}')


def check_s7x(C, D):
    curve_case, tiny = D['s7extra']
    C.exact('s7x: a curve of solutions is reported once, as a curve', sum(1 for s in curve_case['sols'] if s.get('curve')) == 1 and all(s.get('curve') or s['status'] != 'valid' for s in curve_case['sols']), str(curve_case['sols'][:3]))
    C.exact('s7x: a curve of solutions is never reported as confirmed', all(s['status'] != 'valid' for s in curve_case['sols'] if s.get('curve')), str(curve_case['sols'][:3]))
    r = math.sqrt(1e-13)
    vt = sorted((s['p'][0], s['p'][1], s['lam']) for s in tiny['sols'] if s['status'] == 'valid')
    C.exact('s7x: a constraint of radius 3e-7: both solutions (+-r, 0) listed, kept apart', len(vt) == 2 and abs(vt[0][0] + r) <= 1e-15 and abs(vt[1][0] - r) <= 1e-15 and abs(vt[0][1]) <= 1e-15 and abs(vt[1][1]) <= 1e-15, str(vt))
    C.exact('s7x: ... with lambda = +-1/(2r)', len(vt) == 2 and abs(vt[0][2] + 1 / (2 * r)) <= 1e-9 / (2 * r) and abs(vt[1][2] - 1 / (2 * r)) <= 1e-9 / (2 * r), str(vt))
    C.exact('s7x: ... and the origin (grad g = 0, g = 0, not 1e-13) is never called a point of the constraint', all(not (q['status'] == 'valid' and abs(q['p'][0]) < 1e-9 and abs(q['p'][1]) < 1e-9) for q in tiny['sing']), str(tiny['sing']))
    C.exact('s7x: ... each extreme along the curve matched to its own solution', all(a['lagrange'] for a in tiny['along']) and len(tiny['along']) == 2, str(tiny['along']))


def check_s6(C, D):
    truth = {}
    for c in D['s6']:
        key = (c['baseSrc'], json.dumps(c['region']))
        if key not in truth:
            F0 = S(c['baseSrc'])
            if c['baseSrc'] in KNOWN_EXTREMES:
                hi0, lo0 = KNOWN_EXTREMES[c['baseSrc']]
            elif c['open']:
                hi0 = lo0 = None
            else:
                vals0 = [F0.subs({x: p[0], y: p[1]}) for p in region_candidates(F0, c['region'])]
                hi0, lo0 = max(vals0, key=lambda v: fnum(v)), min(vals0, key=lambda v: fnum(v))
            truth[key] = (F0, hi0, lo0)
        F0, hi0, lo0 = truth[key]
        detail = f"{c['src']} on {c['region']}"
        a = c['a']
        if c['open']:
            base = [q for q in D['s6'] if q['baseSrc'] == c['baseSrc'] and q['a'] == 1][0]
            C.exact('s6 (open region): the same verdicts for every a, exchanged when a < 0', (c['noMax'], c['noMin']) == ((base['noMax'], base['noMin']) if a > 0 else (base['noMin'], base['noMax'])), f'{detail}: {c["noMax"], c["noMin"]} vs base {base["noMax"], base["noMin"]}')
            continue
        hi, lo = fnum(hi0), fnum(lo0)
        want_max, want_min = (hi, lo) if a > 0 else (lo, hi)
        f_at = lambda p: float(fnum(F0.subs({x: sp.Float(p[0], 30), y: sp.Float(p[1], 30)}), 30))  # noqa: E731
        if c['max'] is None or c['min'] is None:
            C.exact('s6: a largest and a smallest candidate', False, detail)
            continue
        C.floating('s6: the largest value is at the exact maximiser of a f (the minimiser of f when a < 0)', f_at(c['max']), float(want_max), 1e-7 * max(1.0, abs(float(want_max))), f'{detail}: a = {a}')
        C.floating('s6: the smallest value is at the exact minimiser of a f', f_at(c['min']), float(want_min), 1e-7 * max(1.0, abs(float(want_min))), f'{detail}: a = {a}')
        base = [q for q in D['s6'] if q['baseSrc'] == c['baseSrc'] and q['a'] == 1][0]
        C.exact('s6: the same ties for every a (exchanged when a < 0)', (c['maxTies'], c['minTies']) == ((base['maxTies'], base['minTies']) if a > 0 else (base['minTies'], base['maxTies'])), f'{detail}: {c["maxTies"], c["minTies"]} vs {base["maxTies"], base["minTies"]}')
        C.exact('s6: the grid agrees with the candidates at every scale', not c['gridAbove'] and not c['gridBelow'], detail)
        C.exact('s6: the same candidates for every a', len(c['cands']) == len(base['cands']), f'{detail}: {len(c["cands"])} vs {len(base["cands"])}')


def check_s5(C, D):
    box = {'x': [-2, 2], 'y': [-2, 2]}
    truth = {}
    for c in D['s5']:
        if c['baseSrc'] not in truth:
            F0 = S(c['baseSrc'])
            pts, curve = exact_critical(F0, box)
            truth[c['baseSrc']] = [(p, det_kind(F0, *p)) for p in pts]
        want = truth[c['baseSrc']]
        detail = f"{c['src']}"
        C.exact('s5: exactly the exact critical points in the window', len(c['points']) == len(want), f'{detail}: {len(c["points"])} vs {len(want)}')
        swap = {'minimum': 'maximum', 'maximum': 'minimum'}
        for p, k in want:
            m = [q for q in c['points'] if abs(q['p'][0] - fnum(p[0])) <= 1e-7 and abs(q['p'][1] - fnum(p[1])) <= 1e-7]
            if not C.exact('s5: each exact critical point is found', len(m) == 1, f'{detail}: {p}'):
                continue
            kw = k if c['a'] > 0 else swap.get(k, k)
            C.exact('s5: its kind is the determinant test\'s (maximum and minimum exchanged when a < 0)', m[0]['kind'] == kw, f"{detail}: {m[0]['kind']} vs {kw} (a = {c['a']})")


def check_s4(C, D):
    for c in D['s4']:
        C.exact('s4: the chain rule and the direct derivative agree at every scale', c['agree'] is True, f"{c['f']} along {c['r']} at t = {c['t']}: {c['chain']} vs {c['direct']}")


def check_s3(C, D):
    for c in D['s3']:
        if c['not']:
            C.exact('s3: D_u f and grad f . u disagree where f is not differentiable, at every scale', c['agree'] is False, f"{c['f']}: D_u f = {c['du']}, grad f . u = {c['dot']}")
        else:
            C.exact('s3: D_u f and grad f . u agree where f is differentiable, at every scale', c['agree'] is True, f"{c['f']}: D_u f = {c['du']}, grad f . u = {c['dot']}")


def check_s1(C, D):
    for c in D['s1']:
        if c['kind'] == 'exact':
            C.exact('s1: an exact quotient carries no cancellation flag (no rounding)', c['cancellation'] is False, c['f'])
            continue
        F = S(c['f'])
        X, Y, h = S(c['p'][0]), S(c['p'][1]), S(c['h'])
        v0 = mpf(sp.N(F.subs({x: X, y: Y}), 50))
        v1 = mpf(sp.N(F.subs({x: X + h, y: Y}), 50))
        big = max(abs(v0), abs(v1))
        if big == 0:
            C.exact('s1: no cancellation where both values are 0', c['cancellation'] is False, c['f'])
            continue
        share = abs(v1 - v0) / big
        if mpf('3e-8') < share < mpf('3e-7'):
            C.skip('s1', 'within a factor 3 of the 10^-7 threshold')
            continue
        C.exact('s1: the cancellation flag is set exactly when the two values agree in more than 7 digits', c['cancellation'] == bool(share < mpf('1e-7')), f"{c['f']} at {c['p']}, h = {c['h']}: shared {mpmath.nstr(share, 3)}, flag {c['cancellation']}")


# decided now that an interval enclosure decides small signs (and the value's enclosure is narrow); 1/(x - 0.1) at
# x = 0.1000000000001 keeps its sign but loses digits, so it may stay unresolved
MUST_DECIDE = {'1/(1e-14*sqrt(2))', '1/(1e-14*sqrt(3)*x)', '1/(1e-14*x)', 'sqrt(1e-14*x)', 'log(1e-20*x)', '1/(exp(-40)*x)', '1/(10^-15 + x)'}


def check_se(C, D):
    for c in D['se']:
        F = S(c['src'])
        v = c['pt'].get('x')
        expr = F if v is None else F.subs({x: S(v) if isinstance(v, str) else sp.Float(v, 50)})
        true = fnum(expr, 40)
        if c['src'] in MUST_DECIDE:
            C.exact('se: a small but nonzero constant is decided (10^-14 sqrt 2 is not 0)', c['kind'] in ('exact', 'approx'), f"{c['src']} at {c['pt']}: {c['kind']}")
        if c['kind'] in ('exact', 'approx'):
            C.floating('se: the value at 40 digits', c['value'], float(true), 1e-12 * abs(float(true)), f"{c['src']} at {c['pt']}")
            if c['kind'] == 'exact' and c['text']:
                C.eq('se: the exact value', S(c['text']), expr, c['src'])
        else:
            C.unresolved('se', f"{c['src']} at {c['pt']}: {c['kind']}")


def check_siso(C, D):
    for base in sorted({c['base'] for c in D['siso']}):
        cs = [c for c in D['siso'] if c['base'] == base]
        if base == '1/x':
            C.exact('siso: no level surface drawn through the pole of 1/x at any scale', all(c['vertices'] == 0 for c in cs), str([(c['a'], c['vertices']) for c in cs]))
        else:
            C.exact('siso: the same sphere for every scale (vertex count)', len({c['vertices'] for c in cs}) == 1 and cs[0]['vertices'] > 0, str(sorted({c['vertices'] for c in cs})))


AREAS = {'s7': check_s7, 's7x': check_s7x, 's6': check_s6, 's5': check_s5, 's4': check_s4, 's3': check_s3, 's1': check_s1, 'se': check_se, 'siso': check_siso}


def run(data, only=None):
    C = C3B('Calculo 3D, Milestone 3B.1 scaling corrections (SymPy, mpmath)')
    for area, fnc in AREAS.items():
        if only is None or area in only:
            fnc(C, data)
    C.note('Scale factors from -10^14 to 10^14 (10^-14, 10^-10, 10^-7, 10^-3, 1, 10^3, 10^7, 10^10, 10^14 and their negatives), for f alone, for g and c together, and for both; a test suite, not a proof for all expressions.')
    return C


if __name__ == '__main__':
    data = json.load(open(sys.argv[1]))
    summary = sys.argv[sys.argv.index('--summary') + 1] if '--summary' in sys.argv else None
    only = set(sys.argv[sys.argv.index('--only') + 1].split(',')) if '--only' in sys.argv else None
    sys.exit(run(data, only).finish(summary))
