"""Independent check of the Calculo 3D Milestone 3B mathematics with SymPy and mpmath.

Usage: python -I tools/verify/calc3b_check.py /tmp/calc3b.json [--summary out.json]

Nothing here shares code with the engine. Where the engine decides something one way, the check decides it another:
derivatives at a point by one-sided limits of difference quotients (not by formulas and conditions), critical points by
SymPy's exact solution of grad f = 0 (not Newton's method), classifications from the determinant and f_xx (not
eigenvalue signs), extreme values on regions from exact boundary polynomials (not sampling and golden-section search),
Lagrange systems by exact polynomial solution, the angle normalisation by SymPy's floor at increasing precision, and the
curve quantities from derivatives decided by limits. Areas:
  critical     correction A: every reported point has grad f = 0 (relative residual), matches SymPy's exact solutions,
               none is missed for the fixed cases, kinds agree with the determinant test where it decides and are
               'inconclusive' (or 'curve') exactly where it does not, results unchanged by scaling f
  theta        correction B: the exact normal form theta - 2 pi k with k = floor(theta / 2 pi), its value in [0, 2 pi),
               and the float value within rounding
  curves       correction C: r', r'', r''' at t0 decided by limits; speed, curvature, torsion, a_T, a_N exact or
               undefined exactly where they must be; the frame's status ('defined', 'zero', 'unreliable', 'unknown')
  b1           partial derivatives (by limits where f is not smooth), second partials, the counterexample's mixed
               partials, Clairaut's conclusion wherever the explorer says its hypothesis holds, exact difference quotients
  b2           the tangent plane's parts, the differentiability verdict (never 'proved' where f is not differentiable;
               every 'disproved' justified), exact error ratios
  b3           gradients, unit directions, D_u f by the limit definition, D_u f = grad f . u wherever 'proved'
  b4           rates of climb (the composite differentiated directly), Jacobian products, implicit slopes and their cases
  b5           exact critical-point lists of the examples (complete), Hessian entries, determinant, eigenvalues, kinds
  b6           extreme values on rectangles, discs and triangles from exact candidates; the explorer's grid inside them
  b7           Lagrange systems solved exactly, singular points of the constraint, lambda as the rate of the optimum
  activities   the three activities' states against their mathematics
Every comparison is exact, floating point, heuristic (a numerical search's completeness, never claimed by the
explorer), unresolved (the engine declined to decide), or skipped with its reason.
"""
import json
import math
import os
import re
import sys
from functools import lru_cache

import mpmath
import sympy as sp

sys.path.insert(0, os.path.dirname(__file__))
from calc3a_check import C3, sym as sym3a  # noqa: E402
from calc3a0_check import same, mp_eval, real_pow  # noqa: E402
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, convert_xor, implicit_multiplication  # noqa: E402
TR2 = standard_transformations + (convert_xor, implicit_multiplication)   # the engine reads 2cos(t) as 2·cos(t)

mpmath.mp.dps = 50
x, y, t, h, k_, s_, lam = sp.symbols('x y t h k s lambda', real=True)
u_, v_ = sp.symbols('u v', real=True)
NUM = re.compile(r'(?<![\w.])(\d+\.\d*(?:e[+-]?\d+)?|\d*\.\d+(?:e[+-]?\d+)?|\d+e[+-]?\d+)')


def S(text):
    """Engine syntax to SymPy, with decimal and scientific literals read exactly (as the engine reads them)."""
    txt = NUM.sub(lambda m: f'RATIONAL_("{m.group(1)}")', str(text).replace('−', '-'))
    return real_pow(parse_expr(txt, local_dict=_K.LOCAL3, transformations=TR2))


# sym3a's parser does not know Rational: give it a local name for it
import calc3a_check as _K  # noqa: E402
_K.LOCAL3['RATIONAL_'] = sp.Rational
_K.LOCAL3['u'] = u_
_K.LOCAL3['v'] = v_


class C3B(C3):
    def eq(self, area, a, b, detail='', numeric_tol=None):
        """a = b: exactly when SymPy simplifies a - b to 0, or finds it a nonzero rational (a failure); otherwise at 60
        digits, compared without converting to Python floats (counted as floating point, 'symbolic undecided')."""
        try:
            d = sp.simplify(sp.sympify(a) - sp.sympify(b))
        except Exception:  # noqa: BLE001
            d = None
        if d is not None and d == 0:
            return self.exact(area, True, detail)
        if d is not None and d.is_Rational:
            return self.exact(area, False, f'{detail}: {a} vs {b} differ by {d}')
        va, vb = fnum(sp.sympify(a), 60), fnum(sp.sympify(b), 60)
        self.counts[('float', area + ' (symbolic undecided)')] += 1
        ok = va is not None and vb is not None and abs(va - vb) <= sp.Float(10, 60) ** -45 * max(1, abs(vb))
        if not ok:
            self.failures.append({'area': area, 'kind': 'float', 'detail': f'{detail}: {a} vs {b} ({va} vs {vb}) at 60 digits'})
        return ok


def val(r):
    """The exact SymPy value of an engine result, or None."""
    if r is None or r.get('kind') != 'exact' or r.get('text') is None:
        return None
    return S(r['text'])


def isnum(r):
    return r is not None and r.get('kind') in ('exact', 'approx')


def fnum(e, prec=40):
    """e as a real number at prec digits, or None where it is undefined or not real. A radical expression for a real
    number (Cardano's formula in the irreducible case) evaluates with a rounding-size imaginary part: that is real."""
    try:
        v = sp.N(e, prec)
        if v.has(sp.zoo, sp.oo, -sp.oo, sp.nan) or not v.is_number:
            return None
        re_, im_ = v.as_real_imag()
        if abs(im_) > sp.Float(10) ** (-(prec // 2)) * max(1, abs(re_)):
            return None
        return re_
    except Exception:  # noqa: BLE001
        return None


def onesided(expr, var, point, side, timeout_note=''):
    """lim expr as var -> point from one side; None if SymPy cannot find it."""
    try:
        r = sp.limit(expr, var, point, side)
        return r
    except Exception:  # noqa: BLE001
        return None


NONSMOOTH = re.compile(r'abs|sqrt|\^\(1/3\)|\^\(2/3\)|cbrt')


def deriv_limit(F, var, point, special_value=None):
    """d F / d var at point by the definition, two-sided: ('exists', value) | ('none', why) | ('undecided', why).
    special_value: f's separately defined value at the point (the formula F applies only away from it)."""
    sub = dict(point)
    if special_value is not None:
        f0 = special_value
    else:
        f0 = F.subs(sub)
        if fnum(f0) is None:
            return ('none', 'f undefined at the point')
    sub2 = dict(sub); sub2[var] = sub[var] + h
    q = (F.subs(sub2) - f0) / h
    a, b = onesided(q, h, 0, '+'), onesided(q, h, 0, '-')
    if a is None or b is None:
        return ('undecided', 'SymPy could not take the limit')
    if a.has(sp.oo, -sp.oo, sp.zoo, sp.nan) or b.has(sp.oo, -sp.oo, sp.zoo, sp.nan) or isinstance(a, sp.AccumBounds) or isinstance(b, sp.AccumBounds):
        return ('none', f'one-sided limits {a}, {b}')
    d = sp.simplify(a - b)
    if d == 0:
        return ('exists', sp.simplify(a))
    dv = fnum(d)
    if dv is not None and abs(dv) > 1e-30:
        return ('none', f'one-sided limits differ: {a}, {b}')
    return ('undecided', f'cannot compare {a} and {b}')


def partial(F, var, px, py, special_value=None, smooth=None):
    """A partial derivative at (px, py): by formula for smooth expressions away from special points, else by limits."""
    pt = {x: px, y: py}
    if special_value is None and smooth:
        d = sp.diff(F, var).subs(pt)
        if fnum(d) is not None:
            return ('exists', d)
    return deriv_limit(F, var, pt, special_value)


def cmp(C, area, r, want, detail, tol=1e-9):
    """An engine number r against the exact value want: exactly if r is exact, else within tol (relative)."""
    if r['kind'] == 'exact' and r.get('text') is not None:
        return C.eq(area, S(r['text']), want, detail)
    w = fnum(want)
    if w is None:
        return C.exact(area, False, f'{detail}: engine {r}, but the value is undefined ({want})')
    return C.floating(area + ' (floating point)', r['value'], float(w), tol * max(1, abs(float(w))), detail)


def check_exist(C, area, r, truth, detail):
    """The engine's result r against ('exists', value) / ('none', why) / ('undecided', why)."""
    kind, tv = truth
    if kind == 'undecided':
        C.skip(area, 'SymPy could not decide existence by limits')
        return
    if r.get('kind') == 'unresolved' or r.get('existence') == 'unresolved':
        C.unresolved(area, detail)
        return
    if kind == 'none':
        C.exact(area + ': does not exist', not isnum(r) and r.get('existence') != 'exists', f'{detail}: engine {r} but {tv}')
        return
    if not isnum(r):
        C.exact(area + ': exists', False, f'{detail}: engine {r}, SymPy {tv}')
        return
    if r['kind'] == 'exact':
        C.eq(area, S(r['text']), tv, detail)
    else:
        w = fnum(tv)
        C.floating(area + ' (floating point)', r['value'], float(w), 1e-9 * max(1, abs(float(w))), detail)


# ---------------------------------------------------------------- correction A: critical points
def exact_critical(F, box):
    """SymPy's exact critical points strictly inside the box: (list of (px, py), curve: bool) or None if not solved."""
    fx, fy = sp.diff(F, x), sp.diff(F, y)
    try:
        sols = sp.solve([fx, fy], [x, y], dict=True)
    except Exception:  # noqa: BLE001
        return None
    pts, curve = [], False
    for so in sols:
        if x not in so or y not in so or so[x].free_symbols or so[y].free_symbols:
            curve = True
            continue
        a, b = fnum(so[x]), fnum(so[y])
        if a is None or b is None:
            continue
        if box['x'][0] < a < box['x'][1] and box['y'][0] < b < box['y'][1]:
            pts.append((so[x], so[y]))
    return pts, curve


def det_kind(F, px, py):
    H = sp.hessian(F, (x, y)).subs({x: px, y: py})
    d = sp.simplify(H[0, 0] * H[1, 1] - H[0, 1] ** 2)
    dv = fnum(d, 60)
    if dv is None:
        return None
    if d == 0 or abs(dv) < sp.Float('1e-45'):
        return 'inconclusive'
    if dv < 0:
        return 'saddle'
    return 'minimum' if fnum(H[0, 0]) > 0 else 'maximum'


FIXED_COMPLETE = {'0.00000001*(x^2+y^2)', 'x^4+y^4', 'x^4-y^4', '-(x^4+y^4)', 'x^3-y^3', 'x^2+y^4', 'x^3-3*x+y^2', '-(x^2-1)^2-y^2', 'x^3-3*x*y^2', 'x^2-3*x+y^2*x', 'x*y*exp(-(x^2+y^2))', 'sin(x)*sin(y)'}
KNOWN = {   # exact critical sets SymPy's solve does not return in closed form here
    'sin(x)*sin(y)': [(0, 0), (sp.pi / 2, sp.pi / 2), (-sp.pi / 2, sp.pi / 2), (sp.pi / 2, -sp.pi / 2), (-sp.pi / 2, -sp.pi / 2)],
}


def check_critical(C, D):
    by_family = {}
    for c in D['critical']:
        src = c['src']; F = S(f"{c['scale']}*({src})" if c['scale'] else src); box = c['box']
        detail = f"{c['scale'] + '·' if c['scale'] else ''}{src} on {box}"
        W = max(box['x'][1] - box['x'][0], box['y'][1] - box['y'][0])
        if src == '5':
            C.exact('critical: a constant function is reported as constant', c['points'] == [] and c['search'].get('constant') is True, detail)
            continue
        if src in KNOWN:
            ex, curve = [p for p in KNOWN[src] if box['x'][0] < float(p[0]) < box['x'][1] and box['y'][0] < float(p[1]) < box['y'][1]], False
        else:
            got = exact_critical(F, box)
            if got is None:
                C.skip('critical', 'SymPy could not solve grad f = 0'); continue
            ex, curve = got
        # gradient scale on the box, as a relative measure for residuals
        gs = max([abs(float(fnum(sp.diff(F, v).subs({x: box['x'][0] + (box['x'][1] - box['x'][0]) * i / 8, y: box['y'][0] + (box['y'][1] - box['y'][0]) * j / 8})) or 0)) for v in (x, y) for i in range(9) for j in range(9)] + [1e-300])
        iso = [q for q in c['points'] if q['kind'] != 'curve']
        for q in iso:
            g = [fnum(sp.diff(F, v).subs({x: sp.Float(q['p'][0], 30), y: sp.Float(q['p'][1], 30)})) for v in (x, y)]
            C.floating('critical: grad f = 0 at each reported point (relative to grad f on the window)', float(max(abs(g[0]), abs(g[1]))) / gs, 0.0, 1e-8, detail)
            match = [p for p in ex if abs(float(p[0]) - q['p'][0]) <= 1e-6 * W and abs(float(p[1]) - q['p'][1]) <= 1e-6 * W]
            if not match and curve:
                C.exact('critical: a point on a curve of critical points is not reported as isolated and decided', q['test'] == 'inconclusive', f"{detail}: {q}")
                continue
            C.exact('critical: each reported point is an exact critical point', len(match) == 1, f"{detail}: {q['p']} not among {ex}")
            if match:
                want = det_kind(F, *match[0])
                if want == 'inconclusive':
                    C.exact('critical: inconclusive exactly where D = 0', q['kind'] == 'inconclusive' and q['test'] == 'inconclusive', f"{detail}: {q['kind']} at {match[0]}")
                else:
                    C.exact('critical: kind from the determinant test', q['kind'] == want and q['test'] == 'decided', f"{detail}: engine {q['kind']}, D test {want} at {match[0]}")
        for q in c['points']:
            if q['kind'] == 'curve':
                C.exact('critical: a curve reported only where SymPy finds a curve of critical points', curve, detail)
                for p in q['curvePoints'] or []:
                    g = [fnum(sp.diff(F, v).subs({x: sp.Float(p[0], 30), y: sp.Float(p[1], 30)})) for v in (x, y)]
                    C.floating('critical: grad f = 0 at each point of a reported curve', float(max(abs(g[0]), abs(g[1]))) / gs, 0.0, 1e-8, detail)
        found = [p for p in ex if any(abs(float(p[0]) - q['p'][0]) <= 1e-6 * W and abs(float(p[1]) - q['p'][1]) <= 1e-6 * W for q in iso)]
        complete = len(found) == len(ex)
        if src in FIXED_COMPLETE or c.get('scaleOf'):
            C.exact('critical: none missed (the review cases and their rescalings)', complete, f"{detail}: found {len(found)} of {len(ex)}: {ex}")
        else:
            C.heuristic('critical: none missed (random cases; the explorer says others may exist)', complete, f"{detail}: found {len(found)} of {len(ex)}")
        if c.get('scaleOf') or (c['scale'] is None and src in ('x^2+y^2', 'x^2-y^2', 'x^3-3*x+y^2', 'x^4+y^4', '(x-y)^2', 'x*y*exp(-(x^2+y^2))', 'x^2+2*x*y+3*y^2-x')):
            by_family.setdefault((c.get('scaleOf') or src, json.dumps(box)), []).append((c['scale'], [(q['kind'], round(q['p'][0], 6) + 0.0, round(q['p'][1], 6) + 0.0) for q in c['points']]))
    for fam, runs in by_family.items():
        sigs = {repr(r) for _, r in runs}
        C.exact('critical: unchanged when f is multiplied by 10^-12 ... 10^12', len(sigs) == 1, f'{fam}: {runs}')


# ---------------------------------------------------------------- correction B: angles
def check_theta(C, D):
    two_pi = 2 * sp.pi
    for c in D['theta']:
        th = S(c['src'])
        # k = floor(theta / 2 pi), at 120 digits (SymPy's own floor evaluates at too low a precision for theta within
        # 10^-13 of a multiple of 2 pi), then confirmed exactly below by 0 <= theta - 2 pi k < 2 pi at 150 digits
        kk = int(mpmath.floor(sp.N(th / two_pi, 120)))
        red = th - two_pi * kk
        detail = f"theta = {c['src']}"
        C.exact('theta: the number of whole turns is floor(theta / 2 pi)', str(kk) == c['turns'], f"{detail}: engine {c['turns']}, floor {kk}")
        C.eq('theta: the normal form theta - 2 pi k', S(c['text']), red, detail)
        rv = fnum(red, 150)
        C.exact('theta: the normal form lies in [0, 2 pi)', rv is not None and rv >= 0 and fnum(two_pi - red, 150) > 0, f'{detail}: {rv}')
        C.exact('theta: the float value is not negative and at most the double of 2 pi', c['value'] is not None and 0 <= c['value'] <= 2 * math.pi, f"{detail}: {c['value']}")
        # within two units in the last place of 2 pi where theta is a + b pi with a, b rational (the engine decides those
        # exactly); otherwise theta itself is only known to the rounding of a double, so within 8 eps |theta|
        lin = th.is_polynomial(sp.pi) and sp.Poly(th, sp.pi).degree() <= 1 and all(co.is_Rational for co in sp.Poly(th, sp.pi).all_coeffs())
        tol = 2 * 8.9e-16 if lin else 8 * 2.22e-16 * max(1.0, abs(float(fnum(th))))
        C.floating('theta: the float value (within rounding)', c['value'], float(rv), tol, f"{detail}{'' if lin else ' (theta not of the form a + b pi)'}")


# ---------------------------------------------------------------- correction C: curves
def derivs_at(comp, t0):
    """[r'(t0), r''(t0), r'''(t0)] of one component by limits: each ('exists', v) | ('none', why) | ('undecided', why)."""
    out, g, prev = [], comp, comp.subs(t, t0)
    if fnum(prev) is None:
        return [('none', 'r undefined')] * 3
    for order in range(3):
        q = (g.subs(t, t0 + h) - prev) / h
        a, b = onesided(q, h, 0, '+'), onesided(q, h, 0, '-')
        if a is None or b is None:
            out += [('undecided', 'limit')] * (3 - order); break
        if any(z.has(sp.oo, -sp.oo, sp.zoo, sp.nan) for z in (a, b)) or sp.simplify(a - b) != 0:
            out += [('none', f'{a} vs {b}')] * (3 - order); break
        out.append(('exists', sp.simplify(a)))
        prev = sp.simplify(a); g = sp.diff(g, t)
    return out


def check_curves(C, D):
    for c in D['curves']:
        comps = [S(r) for r in c['r']]
        t0 = S(c['t'])
        ds = [derivs_at(e, t0) for e in comps]
        detail = f"r = ({', '.join(c['r'])}) at t = {c['t']}"
        order = []
        for k in range(3):
            st = [d[k][0] for d in ds]
            order.append('undecided' if 'undecided' in st else 'none' if 'none' in st else 'exists')
            got = c['orders'][k]
            if order[k] == 'exists':
                want = [d[k][1] for d in ds]
                ok = 'text' in got and got['text'] is not None and all(same(S(a), b) is True for a, b in zip(got['text'], want))
                C.exact(f"curves: r{chr(0x2032) * (k + 1)} at t0", ok, f'{detail}: engine {got}, limits {want}')
            elif order[k] == 'none':
                C.exact(f"curves: r{chr(0x2032) * (k + 1)} does not exist", got.get('missing') == 'does-not-exist', f'{detail}: engine {got}')
        V = [d[0][1] for d in ds] if order[0] == 'exists' else None
        A = [d[1][1] for d in ds] if order[1] == 'exists' else None
        J = [d[2][1] for d in ds] if order[2] == 'exists' else None
        def chk(name, r, want, why_none):
            if want is None:
                C.exact(f'curves: {name} has no value where it must not', not isnum(r), f'{detail}: engine {r} ({why_none})')
            elif r.get('kind') == 'unresolved':
                C.unresolved(f'curves: {name}', detail)
            else:
                C.exact(f'curves: {name} given', isnum(r), f'{detail}: engine {r}, want {want}')
                if isnum(r):
                    cmp(C, f'curves: {name}', r, want, detail, tol=1e-12)
        sp_ = sp.sqrt(sum(a * a for a in V)) if V else None
        chk('speed', c['speed'], sp_, "r' does not exist")
        moving = sp_ is not None and sp.simplify(sp_) != 0
        cr = sp.Matrix(V).cross(sp.Matrix(A)) if V and A else None
        kap = sp.sqrt(cr.dot(cr)) / sp_ ** 3 if cr is not None and moving else None
        chk('curvature', c['curvature'], kap, "r'' does not exist or r' = 0")
        tau = cr.dot(sp.Matrix(J)) / cr.dot(cr) if cr is not None and J is not None and moving and sp.simplify(cr.dot(cr)) != 0 else None
        chk('torsion', c['torsion'], tau, "kappa = 0, r' = 0 or r''' does not exist")
        aT = sp.Matrix(V).dot(sp.Matrix(A)) / sp_ if V and A and moving else None
        aN = sp.sqrt(cr.dot(cr)) / sp_ if cr is not None and moving else None
        chk('a_T', c['aT'], aT, 'no acceleration'); chk('a_N', c['aN'], aN, 'no acceleration')
        fr = c['frame']
        if not moving:
            C.exact('curves: no frame where the curve has stopped (or r\' does not exist)', fr is None, detail)
        elif A is None:
            C.exact("curves: frame status 'unknown' where r'' does not exist", fr is not None and fr['status'] == 'unknown', f'{detail}: {fr}')
        else:
            Tv = sp.Matrix(V) / sp_; an = sp.Matrix(A) - (sp.Matrix(A).dot(Tv)) * Tv
            nan_ = sp.sqrt(sp.simplify(an.dot(an)))
            if sp.simplify(nan_) == 0:
                C.exact("curves: frame status 'zero' exactly where the normal part of r'' is 0", fr['status'] == 'zero', f'{detail}: {fr}')
            else:
                na, sa = float(fnum(nan_)), float(fnum(sp.sqrt(sp.Matrix(A).dot(sp.Matrix(A)))))
                if na > 1e3 * 64 * 2.2e-16 * sa:
                    C.exact("curves: frame status 'defined' where kappa > 0 (small or not)", fr['status'] == 'defined', f'{detail}: {fr}')
                    if fr['status'] == 'defined':
                        N = [float(fnum(e)) for e in an / nan_]
                        C.floating('curves: N', max(abs(p - q) for p, q in zip(fr['N'], N)), 0.0, 1e-12, detail)
                        C.floating('curves: |normal part of r\'\'|', fr['aN'], na, 1e-12 * na, detail)
                else:
                    C.exact("curves: frame within rounding of straight: 'unreliable' or 'defined'", fr['status'] in ('unreliable', 'defined'), f'{detail}: {fr}')


# ---------------------------------------------------------------- B1
def fsym(src):
    return S(src)


def spec_val(c):
    return S(c['special']['value']) if c.get('special') else None


def is_special(c, px, py):
    s = c.get('special')
    return bool(s) and same(S(s['x']), px) is True and same(S(s['y']), py) is True


def f_at(c, F, px, py):
    return spec_val(c) if is_special(c, px, py) else F.subs({x: px, y: py})


def check_b1(C, D):
    for c in D['b1']:
        F = fsym(c['src']); px, py = S(c['p'][0]), S(c['p'][1]); spv = spec_val(c) if is_special(c, px, py) else None
        smooth = not NONSMOOTH.search(c['src'])
        detail = f"{c['src']} at ({c['p'][0]}, {c['p'][1]})"
        for var, key in ((x, 'fx'), (y, 'fy')):
            check_exist(C, f'b1: partial derivative', c[key], partial(F, var, px, py, spv, smooth), f'{detail} d/d{var}')
        sec = c['second']
        if spv is not None:
            # the facts at the separately defined point: (f_a)_b by the definition, from f_a near the point (formula)
            for a, b in (('x', 'y'), ('y', 'x')):
                fa = sp.diff(F, sp.Symbol(a, real=True))
                fa0 = partial(F, sp.Symbol(a, real=True), px, py, spv, False)
                if fa0[0] != 'exists':
                    C.skip('b1: mixed partial facts', 'first partial undecided'); continue
                bb = sp.Symbol(b, real=True); pt = {x: px, y: py}; pt2 = dict(pt); pt2[bb] = pt[bb] + h
                q = (fa.subs(pt2) - fa0[1]) / h
                lim_p, lim_m = onesided(q, h, 0, '+'), onesided(q, h, 0, '-')
                r = sec[f'f{a}{b}']
                ok = lim_p is not None and lim_m is not None and sp.simplify(lim_p - lim_m) == 0
                C.exact('b1: mixed partial at the separately defined point, by the definition', ok and r['fromDefinition'] and same(S(r['text']), lim_p) is True, f'{detail} f_{a}{b}: engine {r}, limits {lim_p}, {lim_m}')
            C.exact("b1: Clairaut's hypothesis never claimed at the counterexample's origin", c['clairaut'] is False, detail)
        else:
            for kk, (a, b) in {'fxx': ('x', 'x'), 'fxy': ('x', 'y'), 'fyx': ('y', 'x'), 'fyy': ('y', 'y')}.items():
                r = sec[kk]; want = sp.diff(F, sp.Symbol(a, real=True), sp.Symbol(b, real=True)).subs({x: px, y: py}); wv = fnum(want)
                if not smooth:
                    # SymPy's formal derivatives of |u| (sign, DiracDelta) say nothing at a kink: a second partial is checked
                    # here only where the engine gives one and SymPy's formula is an ordinary number there
                    if isnum(r) and wv is not None and not want.has(sp.DiracDelta, sp.sign):
                        cmp(C, 'b1: second partial (formula, non-smooth f)', r, want, f'{detail} {kk}')
                    else:
                        C.skip('b1: second partial', 'a second partial at a point where f is not smooth, withheld by the engine or not an ordinary number in SymPy')
                    continue
                if isnum(r):
                    if wv is None:
                        C.exact('b1: a second partial given only where its formula is defined', False, f'{detail} {kk}: {r}')
                    elif r['kind'] == 'exact':
                        C.eq('b1: second partial (formula)', S(r['text']), want, f'{detail} {kk}')
                    else:
                        C.floating('b1: second partial (floating point)', r['value'], float(wv), 1e-9 * max(1, abs(float(wv))), f'{detail} {kk}')
                else:
                    C.exact('b1: a second partial withheld only where its formula is undefined', wv is None, f'{detail} {kk}: engine {r}, formula {want}')
            if c['clairaut'] and isnum(sec['fxy']) and isnum(sec['fyx']):
                C.eq("b1: f_xy = f_yx wherever Clairaut's hypothesis is said to hold", sp.diff(F, x, y).subs({x: px, y: py}), sp.diff(F, y, x).subs({x: px, y: py}), detail)
        f0 = f_at(c, F, px, py)
        for qd in c['quotients']:
            hv = S(qd['h'])
            for var, key in ((x, 'x'), (y, 'y')):
                r = qd[key]
                p2 = (px + hv, py) if var == x else (px, py + hv)
                want = (f_at(c, F, *p2) - f0) / hv
                wv = fnum(want)
                if wv is None:
                    C.exact('b1: difference quotient undefined only where f is', not isnum(r), f'{detail} h={qd["h"]}')
                elif r['kind'] == 'exact':
                    C.eq('b1: exact difference quotient', S(r['text']), want, f'{detail} h={qd["h"]} {key}')
                elif isnum(r):
                    C.floating('b1: difference quotient (floating point)', r['value'], float(wv), 1e-7 * max(1, abs(float(wv))) + 1e-15 / abs(float(fnum(hv))), f'{detail} h={qd["h"]} {key}')


# ---------------------------------------------------------------- B2
NOT_DIFFERENTIABLE = {('sqrt(x^2 + y^2)', '0', '0'), ('x*y/(x^2+y^2)', '0', '0'), ('sqrt(abs(x*y))', '0', '0'), ('abs(x) + y', '0', '0'), ('(x^2+y^2)^(1/3)', '0', '0')}


def check_b2(C, D):
    for c in D['b2']:
        F = fsym(c['src']); px, py = S(c['p'][0]), S(c['p'][1]); spv = spec_val(c) if is_special(c, px, py) else None
        smooth = not NONSMOOTH.search(c['src']); detail = f"{c['src']} at ({c['p'][0]}, {c['p'][1]})"
        fx_t, fy_t = partial(F, x, px, py, spv, smooth), partial(F, y, px, py, spv, smooth)
        check_exist(C, 'b2: f_x for the plane', c['px'], fx_t, detail); check_exist(C, 'b2: f_y for the plane', c['py'], fy_t, detail)
        key = (c['src'], c['p'][0], c['p'][1])
        if key in NOT_DIFFERENTIABLE:
            C.exact("b2: never 'proved' where f is not differentiable", c['verdict'] != 'proved' and not c['proved'], f"{detail}: {c['verdict']}")
        if c['verdict'] == 'disproved':
            why_partial = fx_t[0] == 'none' or fy_t[0] == 'none'
            if not why_partial and c['ratios']:
                # justified by a direction where (f - L)/r does not tend to 0: the preset's 45 degrees
                L = (fx_t[1] + fy_t[1]) / sp.sqrt(2)
                q = (f_at(c, F, px + s_ / sp.sqrt(2), py + s_ / sp.sqrt(2)) - f_at(c, F, px, py) - L * s_) / s_
                lp = onesided(q.subs(s_, h), h, 0, '+')
                C.exact("b2: 'disproved' justified (the error ratio along 45 degrees does not tend to 0)", lp is not None and (lp.has(sp.oo, -sp.oo, sp.zoo) or (fnum(lp) is not None and abs(fnum(lp)) > 1e-12)), f'{detail}: limit {lp}')
            else:
                C.exact("b2: 'disproved' justified (a partial derivative does not exist, or f is undefined)", why_partial or fnum(F.subs({x: px, y: py})) is None, detail)
        if c['verdict'] == 'proved':
            # the partial derivative formulas continuous on a box around the point: defined at 12 points around it
            fx, fy = sp.diff(F, x), sp.diff(F, y)
            ok = all(fnum(g.subs({x: px + sp.Rational(a, 1000), y: py + sp.Rational(b, 1000)})) is not None for g in (fx, fy) for a in (-1, 0, 1) for b in (-1, 0, 1))
            C.heuristic("b2: 'proved': the partial derivatives are defined all around the point", ok, detail)
        for rr in c['ratios']:
            r = rr['ratio']; deg = int(rr['deg']); ang = sp.pi * deg / 180; uvec = (sp.cos(ang), sp.sin(ang)); rv = S(rr['r'])
            if fx_t[0] != 'exists' or fy_t[0] != 'exists':
                continue
            want = (f_at(c, F, px + rv * uvec[0], py + rv * uvec[1]) - f_at(c, F, px, py)) / rv - (fx_t[1] * uvec[0] + fy_t[1] * uvec[1])
            wv = fnum(want)
            if wv is None:
                C.exact('b2: error ratio undefined only where f is', not isnum(r), detail); continue
            if r['kind'] == 'exact':
                C.eq('b2: exact error ratio (f - L)/r', S(r['text']), want, f"{detail} {deg} deg r={rr['r']}")
            elif isnum(r):
                C.floating('b2: error ratio (floating point)', r['value'], float(wv), 1e-6 * max(1, abs(float(wv))) + 1e-14 / float(fnum(rv)), f"{detail} {deg} deg r={rr['r']}")


# ---------------------------------------------------------------- B3
def check_b3(C, D):
    for c in D['b3']:
        F = fsym(c['src']); px, py = S(c['p'][0]), S(c['p'][1]); spv = spec_val(c) if is_special(c, px, py) else None
        smooth = not NONSMOOTH.search(c['src']); detail = f"{c['src']} at ({c['p'][0]}, {c['p'][1]})"
        gx_t, gy_t = partial(F, x, px, py, spv, smooth), partial(F, y, px, py, spv, smooth)
        check_exist(C, 'b3: gradient component', c['gx'], gx_t, detail); check_exist(C, 'b3: gradient component', c['gy'], gy_t, detail)
        for d in c['dirs']:
            u = [S(e) for e in d['u']]
            C.eq('b3: u is a unit vector', u[0] ** 2 + u[1] ** 2, sp.Integer(1), f"{detail} {d['a']}")
            if d['mode'] == 'angle':
                a = sp.pi * S(d['a']) / 180
                C.eq('b3: u = (cos theta, sin theta)', u[0] - sp.cos(a) + (u[1] - sp.sin(a)) * sp.I, sp.Integer(0), f"{detail} {d['a']}")
            else:
                vv = [S(e) for e in d['a']]; n = sp.sqrt(vv[0] ** 2 + vv[1] ** 2)
                C.eq('b3: u = v/|v|', u[0] - vv[0] / n + (u[1] - vv[1] / n) * sp.I, sp.Integer(0), f"{detail} {d['a']}")
            g = (f_at(c, F, px + s_ * u[0], py + s_ * u[1]) if spv is None else F.subs({x: px + s_ * u[0], y: py + s_ * u[1]}))
            f0 = spv if spv is not None else F.subs({x: px, y: py})
            if smooth and spv is None:
                truth = ('exists', sp.diff(g, s_).subs(s_, 0)) if fnum(sp.diff(g, s_).subs(s_, 0)) is not None else deriv_limit(g.subs(s_, t), t, {t: 0}, None)
            else:
                q = (g.subs(s_, h) - f0) / h
                a1, a2 = onesided(q, h, 0, '+'), onesided(q, h, 0, '-')
                if a1 is None or a2 is None:
                    truth = ('undecided', 'limit')
                elif any(z.has(sp.oo, -sp.oo, sp.zoo, sp.nan) for z in (a1, a2)) or sp.simplify(a1 - a2) != 0:
                    truth = ('none', f'{a1} vs {a2}')
                else:
                    truth = ('exists', sp.simplify(a1))
            check_exist(C, 'b3: D_u f by the definition', d['du'], truth, f"{detail} u={d['u']}")
            if c['proved'] and isnum(d['du']) and gx_t[0] == 'exists' and gy_t[0] == 'exists':
                cmp(C, "b3: D_u f = grad f . u where f is proved differentiable", d['du'], gx_t[1] * u[0] + gy_t[1] * u[1], f"{detail} u={d['u']}")


# ---------------------------------------------------------------- B4
def check_b4(C, D):
    for c in D['b4paths']:
        F = fsym(c['f']); X, Y = S(c['r'][0]), S(c['r'][1]); t0 = S(c['t']); detail = f"f = {c['f']}, r = ({c['r'][0]}, {c['r'][1]}) at t = {c['t']}"
        X = X.subs({e: t for e in X.free_symbols if e.name == 't'}); Y = Y.subs({e: t for e in Y.free_symbols if e.name == 't'})
        H = F.subs({x: X, y: Y}, simultaneous=True)
        smooth = not NONSMOOTH.search(c['f'] + c['r'][0] + c['r'][1])
        if smooth:
            truth = ('exists', sp.diff(H, t).subs(t, t0)) if fnum(sp.diff(H, t).subs(t, t0)) is not None else ('undecided', 'formula undefined')
        else:
            truth = deriv_limit(H, t, {t: t0})
        check_exist(C, 'b4: d/dt f(r(t)) computed directly', c['direct'], truth, detail)
        for key, e in (('dx', X), ('dy', Y)):
            if isnum(c[key]) and fnum(sp.diff(e, t).subs(t, t0)) is not None:
                cmp(C, "b4: r'(t)", c[key], sp.diff(e, t).subs(t, t0), detail)
        if isnum(c['chain']) and c['diff'] and truth[0] == 'exists':
            cmp(C, "b4: grad f . r' equals the direct derivative where f is proved differentiable", c['chain'], truth[1], detail)
        if c['agree'] is not None:
            want = isnum(c['chain']) and truth[0] == 'exists' and abs(float(fnum(truth[1])) - c['chain']['value']) <= 1e-12 * max(1, abs(float(fnum(truth[1]))))
            C.exact("b4: the explorer's 'agree' is right", bool(c['agree']) == bool(want), detail)
    for c in D['b4jac']:
        F = fsym(c['f']); G1, G2 = S(c['g'][0]), S(c['g'][1]); pu, pv = S(c['p'][0]), S(c['p'][1]); detail = f"f = {c['f']}, g = ({c['g'][0]}, {c['g'][1]}) at {c['p']}"
        Hc = F.subs({x: G1, y: G2}, simultaneous=True)
        Jg = sp.Matrix([[sp.diff(G1, u_), sp.diff(G1, v_)], [sp.diff(G2, u_), sp.diff(G2, v_)]]).subs({u_: pu, v_: pv})
        Jf = sp.Matrix([[sp.diff(F, x), sp.diff(F, y)]]).subs({x: G1.subs({u_: pu, v_: pv}), y: G2.subs({u_: pu, v_: pv})})
        Jh = sp.Matrix([[sp.diff(Hc, u_), sp.diff(Hc, v_)]]).subs({u_: pu, v_: pv})
        for i in range(2):
            for j in range(2):
                r = c['Dg'][i][j]
                if isnum(r):
                    cmp(C, 'b4: Dg entries', r, Jg[i, j], detail)
            if isnum(c['Dh'][i]):
                cmp(C, 'b4: D(f o g) computed directly', c['Dh'][i], Jh[0, i], detail)
            if c['prod'] and isnum(c['prod'][i]):
                cmp(C, 'b4: Df(g) Dg (1 x 2 times 2 x 2)', c['prod'][i], (Jf * Jg)[0, i], detail)
        C.exact('b4: the chain rule holds here (Df Dg = D(f o g))', all(same((Jf * Jg)[0, i], Jh[0, i]) is not False for i in range(2)), detail)
    for c in D['b4imp']:
        F = fsym(c['F']); px, py = S(c['p'][0]), S(c['p'][1]); cc = S(c['c']); detail = f"{c['F']} = {c['c']} at ({c['p'][0]}, {c['p'][1]})"
        Fx, Fy = sp.diff(F, x).subs({x: px, y: py}), sp.diff(F, y).subs({x: px, y: py})
        C.exact('b4: the point is on the curve exactly when F(p) = c', bool(c['on']) == (same(F.subs({x: px, y: py}), cc) is True), detail)
        for r, w in ((c['Fx'], Fx), (c['Fy'], Fy)):
            if isnum(r):
                cmp(C, 'b4: F_x, F_y', r, w, detail)
        zx, zy = sp.simplify(Fx) == 0, sp.simplify(Fy) == 0
        want = 'singular' if zx and zy else 'vertical' if zy else 'ok'
        C.exact('b4: the implicit-function case (singular, vertical tangent, or a slope)', c['status'] == want, f"{detail}: {c['status']} vs {want}")
        if want == 'ok' and isnum(c['dydx']):
            cmp(C, 'b4: dy/dx = -F_x/F_y', c['dydx'], -Fx / Fy, detail)
            # and by implicit differentiation with SymPy's idiff, independently
            try:
                C.eq('b4: dy/dx by SymPy idiff', -Fx / Fy, sp.idiff(F - cc, y, x).subs({x: px, y: py}), detail)
            except Exception:  # noqa: BLE001
                C.skip('b4: idiff', 'SymPy idiff failed')


# ---------------------------------------------------------------- B5
def check_b5(C, D):
    box = {'x': [-2, 2], 'y': [-2, 2]}
    for c in D['b5']:
        F = fsym(c['src']); detail = c['src']
        if c['preset'] and c['line']:
            got = exact_critical(F, box)
            C.exact('b5: a line of critical points where the example says so', got is not None and got[1], detail)
        elif c['preset']:
            got = exact_critical(F, box)
            if got is None:
                C.skip('b5', 'SymPy could not solve'); continue
            ex, _ = got
            mine = [(S(p['p'][0]), S(p['p'][1])) for p in c['points']]
            C.exact("b5: the example's critical points are all of them in the window, exactly", c['exact'] and len(ex) == len(mine) and all(any(same(a, p) is True and same(b, q) is True for p, q in ex) for a, b in mine), f'{detail}: {mine} vs {ex}')
        else:
            known = KNOWN.get(c['src'].replace(' ', ''))
            got = (known, False) if known else exact_critical(F, box)
            if got is not None:
                ex = got[0]
                found = [p for p in ex if any(abs(float(fnum(p[0])) - q['pf'][0]) <= 1e-6 and abs(float(fnum(p[1])) - q['pf'][1]) <= 1e-6 for q in c['points'])]
                C.heuristic('b5: the numerical search found every critical point (not claimed)', len(found) == len(ex), f'{detail}: {len(found)} of {len(ex)}')
        for q in c['points'] + c['probes']:
            if q.get('error'):
                continue
            px, py = (S(q['p'][0]), S(q['p'][1])) if not q.get('pf') else (sp.Float(q['pf'][0], 30), sp.Float(q['pf'][1], 30))
            Hm = sp.hessian(F, (x, y)).subs({x: px, y: py})
            for r, w in zip(q['H'], (Hm[0, 0], Hm[0, 1], Hm[1, 1])):
                if r['kind'] == 'exact':
                    C.eq('b5: Hessian entries', S(r['text']), w, detail)
                else:
                    C.floating('b5: Hessian entries (floating point)', r['value'], float(fnum(w)), 1e-8 * max(1, abs(float(fnum(w)))), detail)
            ev = sorted(float(fnum(e)) for e in Hm.eigenvals(multiple=True)) if not q.get('pf') else sorted(float(e) for e in mpmath.eigsy(mpmath.matrix([[float(fnum(Hm[0, 0])), float(fnum(Hm[0, 1]))], [float(fnum(Hm[0, 1])), float(fnum(Hm[1, 1]))]]))[0])
            C.floating('b5: eigenvalues', max(abs(a - b) for a, b in zip(sorted(q['lam']), ev)), 0.0, 1e-9 * max(1, max(abs(e) for e in ev)), detail)
            if q.get('eig') and q['eig']['rational']:
                C.exact('b5: rational eigenvalues exactly', sorted(sp.Rational(r.replace('−', '-')) for r in q['eig']['rational']) == sorted(Hm.eigenvals(multiple=True)), detail)
            if q.get('pf'):
                continue
            d = sp.simplify(Hm.det())
            want = 'inconclusive' if d == 0 else ('saddle' if fnum(d) < 0 else 'minimum' if fnum(Hm[0, 0]) > 0 else 'maximum')
            C.exact('b5: the test from D and f_xx (inconclusive exactly where D = 0)', q['kind'] == want, f"{detail} at {q['p']}: {q['kind']} vs {want}")
            if q['det'] and q['det']['kind'] == 'exact':
                C.eq('b5: D = f_xx f_yy - f_xy^2', S(q['det']['text']), d, detail)


# ---------------------------------------------------------------- B6
def region_candidates(F, reg):
    """Exact candidates for the extreme values of F on a closed region: interior critical points, boundary critical
    points (each piece as a polynomial or rational function of one parameter), corners. A list of (x, y) or None."""
    p = [S(v) for v in reg['p']]
    out = []
    got = exact_critical(F, {'x': [-1e9, 1e9], 'y': [-1e9, 1e9]})
    if got is None or got[1]:
        return None
    if reg['type'] == 'rect':
        x0, x1, y0, y1 = p
        inside = lambda a, b: x0 < a < x1 and y0 < b < y1  # noqa: E731
        corners = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    elif reg['type'] == 'tri':
        A, B, Cc = (p[0], p[1]), (p[2], p[3]), (p[4], p[5])
        corners = [A, B, Cc]
        area = (B[0] - A[0]) * (Cc[1] - A[1]) - (Cc[0] - A[0]) * (B[1] - A[1])
        sg = 1 if area > 0 else -1
        side = lambda P, Q, a, b: sg * ((Q[0] - P[0]) * (b - P[1]) - (Q[1] - P[1]) * (a - P[0]))  # noqa: E731
        inside = lambda a, b: all(side(corners[i], corners[(i + 1) % 3], a, b) > 0 for i in range(3))  # noqa: E731
    else:
        cx, cy, r = p
        inside = lambda a, b: (a - cx) ** 2 + (b - cy) ** 2 < r ** 2  # noqa: E731
        corners = []
    for a, b in got[0]:
        if inside(float(fnum(a)), float(fnum(b))):
            out.append((a, b))
    out += corners
    if reg['type'] in ('rect', 'tri'):
        for i in range(len(corners)):
            P, Q = corners[i], corners[(i + 1) % len(corners)]
            g = sp.expand(F.subs({x: P[0] + t * (Q[0] - P[0]), y: P[1] + t * (Q[1] - P[1])}, simultaneous=True))
            for rt in sp.Poly(sp.diff(g, t), t).real_roots() if sp.diff(g, t).is_polynomial(t) and sp.diff(g, t) != 0 else []:
                if 0 < rt < 1:
                    out.append((P[0] + rt * (Q[0] - P[0]), P[1] + rt * (Q[1] - P[1])))
    else:
        cx, cy, r = p
        X, Y = cx + r * (1 - t ** 2) / (1 + t ** 2), cy + r * 2 * t / (1 + t ** 2)
        g = sp.together(F.subs({x: X, y: Y}, simultaneous=True))
        num_ = sp.numer(sp.together(sp.diff(g, t)))
        if num_ != 0:
            for rt in sp.Poly(sp.expand(num_), t).real_roots():
                out.append((X.subs(t, rt), Y.subs(t, rt)))
        out.append((cx - r, cy))
    return out


KNOWN_EXTREMES = {   # (max, min) proved by hand for the examples that are not polynomials
    'sqrt(x^2 + y^2) - x/2': (sp.sqrt(2) + sp.Rational(1, 2), sp.Integer(0)),
    'x*exp(-x^2 - y^2)': (1 / sp.sqrt(2 * sp.E), -1 / sp.sqrt(2 * sp.E)),
}


def check_b6(C, D):
    for c in D['b6']:
        F = fsym(c['src']); detail = f"{c['src']} on {c['region']}"
        if c.get('error'):
            C.skip('b6', 'region refused'); continue
        if c['src'] in KNOWN_EXTREMES:
            mx, mn = KNOWN_EXTREMES[c['src']]
        elif c.get('adversarial'):
            # the narrow peak: its top is near (3/10, 1/5); mpmath's findroot from there gives the true maximum
            gx = lambda a, b: mpmath.diff(lambda X: mpmath.exp(-((X - 0.3) ** 2 + (b - 0.2) ** 2) * 10000) - (X ** 2 + b ** 2) / 100, a)  # noqa: E731
            gy = lambda a, b: mpmath.diff(lambda Y: mpmath.exp(-((a - 0.3) ** 2 + (Y - 0.2) ** 2) * 10000) - (a ** 2 + Y ** 2) / 100, b)  # noqa: E731
            pk = mpmath.findroot([gx, gy], (0.3, 0.2))
            top = fnum(F.subs({x: sp.Float(pk[0], 40), y: sp.Float(pk[1], 40)}))
            missed = c['max']['v'] < float(top) - 1e-9
            C.note(f"b6 adversarial case {c['src']}: the search's largest value {c['max']['v']:.6g}, the true maximum {float(top):.6g}: "
                   f"{'missed, as a numerical search can (the explorer never claims a search is complete; for typed functions it says the largest value found)' if missed else 'found'}")
            C.exact('b6: what the search reports is attained (it never exceeds the true maximum)', c['max']['v'] <= float(top) + 1e-12, detail)
            continue
        else:
            cands = region_candidates(F, c['region'])
            if cands is None:
                C.skip('b6', 'SymPy could not list the candidates'); continue
            vals = [fnum(F.subs({x: a, y: b}, simultaneous=True)) for a, b in cands]
            vals = [v for v in vals if v is not None]
            mx, mn = max(vals), min(vals)
        mxv, mnv = float(fnum(mx)), float(fnum(mn))
        C.floating('b6: the largest value on the region', c['max']['v'], mxv, 1e-9 * max(1, abs(mxv)), detail)
        C.floating('b6: the smallest value on the region', c['min']['v'], mnv, 1e-9 * max(1, abs(mnv)), detail)
        C.exact("b6: the explorer's grid lies within [min, max]", c['grid']['lo'] >= mnv - 1e-9 * max(1, abs(mnv)) and c['grid']['hi'] <= mxv + 1e-9 * max(1, abs(mxv)), f"{detail}: {c['grid']}")


# ---------------------------------------------------------------- B7
def check_b7(C, D):
    for c in D['b7']:
        detail = f"{c['f']} on {c['g']} = {c['c']}"
        if c.get('error'):
            C.skip('b7', 'constraint empty in the window'); continue
        F, G, cc = fsym(c['f']), fsym(c['g']), S(c['c'])
        eqs = [sp.diff(F, x) - lam * sp.diff(G, x), sp.diff(F, y) - lam * sp.diff(G, y), G - cc]
        try:
            sols = [so for so in sp.solve(eqs, [x, y, lam], dict=True) if all(fnum(so[v]) is not None for v in (x, y, lam))]
            sing = [so for so in sp.solve([sp.diff(G, x), sp.diff(G, y), G - cc], [x, y], dict=True) if all(v in so and fnum(so[v]) is not None for v in (x, y))]
        except Exception:  # noqa: BLE001
            C.skip('b7', 'SymPy could not solve the system'); continue
        inwin = [so for so in sols if abs(fnum(so[x])) <= 3 and abs(fnum(so[y])) <= 3]
        if c['preset']:
            mine = [(S(s['x']), S(s['y']), S(s['l'])) for s in c['sols']]
            for a, b, l_ in mine:
                C.exact('b7: each stated solution satisfies the Lagrange system exactly', all(sp.simplify(e.subs({x: a, y: b, lam: l_})) == 0 for e in eqs), f'{detail}: ({a}, {b}, {l_})')
            C.exact('b7: the stated solutions are all the solutions', len(mine) == len(sols) and all(any(same(a, so[x]) and same(b, so[y]) and same(l_, so[lam]) for so in sols) for a, b, l_ in mine), f'{detail}: {mine} vs {sols}')
            C.exact("b7: the explorer's own exact check passed", c['exact'] is True, detail)
            ms = [(S(s['x']), S(s['y'])) for s in c['sing']]
            C.exact('b7: the singular points of the constraint (grad g = 0 on it) are all listed', len(ms) == len(sing) and all(any(same(a, so[x]) and same(b, so[y]) for so in sing) for a, b in ms), f'{detail}: {ms} vs {sing}')
        else:
            for s in c['sols']:
                X0, Y0, L0 = (sp.Float(v, 30) for v in (s['p'][0], s['p'][1], s['lam']))
                res = max(abs(fnum(e.subs({x: X0, y: Y0, lam: L0}))) for e in eqs)
                C.floating('b7: Newton solutions satisfy the Lagrange system', float(res), 0.0, 1e-9, detail)
                C.exact('b7: each Newton solution is an exact solution', any(abs(fnum(so[x]) - s['p'][0]) < 1e-7 and abs(fnum(so[y]) - s['p'][1]) < 1e-7 and abs(fnum(so[lam]) - s['lam']) < 1e-6 for so in sols), detail)
            found = [so for so in inwin if any(abs(fnum(so[x]) - s['p'][0]) < 1e-7 and abs(fnum(so[y]) - s['p'][1]) < 1e-7 for s in c['sols'])]
            C.heuristic('b7: Newton found every solution in the window (the explorer says others may exist)', len(found) == len(inwin), f'{detail}: {len(found)} of {len(inwin)}')
            for s in c['sing']:
                C.exact('b7: each singular point found is one (grad g = 0, g = c)', any(abs(fnum(so[x]) - s['p'][0]) < 1e-6 and abs(fnum(so[y]) - s['p'][1]) < 1e-6 for so in sing), detail)
        for a in c['along']:
            gv = fnum(G.subs({x: sp.Float(a['p'][0], 30), y: sp.Float(a['p'][1], 30)}) - cc)
            C.floating('b7: the search along the constraint stays on it', float(abs(gv)), 0.0, 1e-7, detail)
            near_sol = any(abs(fnum(so[x]) - a['p'][0]) < 1e-5 * max(1, math.hypot(a['p'][0], a['p'][1])) and abs(fnum(so[y]) - a['p'][1]) < 1e-5 * max(1, math.hypot(a['p'][0], a['p'][1])) for so in sols)
            C.exact("b7: 'a Lagrange solution' exactly when the extreme is at one", bool(a['lagrange']) == near_sol or a['singular'], f'{detail}: {a}')
        if c['rate'] is not None and c['rateLam'] is not None:
            C.floating('b7: lambda is the rate of change of the optimal value with c', c['rate'], c['rateLam'], 1e-5 * max(1, abs(c['rateLam'])), detail)


# ---------------------------------------------------------------- activities
def angdiff(a, b):
    d = (a - b) % 360
    return min(d, 360 - d)


def check_activities(C, D):
    for c in D['uphill']:
        v, o = c['in'], c['out']; X, Y = sp.Rational(str(v['px'])), sp.Rational(str(v['py'])); th = sp.pi * sp.Rational(str(v['theta'])) / 180
        gx, gy = -2 * X, -4 * Y; g = sp.sqrt(gx ** 2 + gy ** 2); du = gx * sp.cos(th) + gy * sp.sin(th)
        C.floating('activities: uphill D_u f', o['du'], float(fnum(du)), 1e-12, str(v)); C.floating('activities: uphill |grad f|', o['grad'], float(fnum(g)), 1e-12, str(v))
        C.floating('activities: uphill height', o['z'], float(6 - X ** 2 - 2 * Y ** 2), 1e-12, str(v))
        if g != 0:
            up = float(fnum(sp.atan2(gy, gx))) * 180 / math.pi
            C.floating('activities: uphill angle from steepest ascent', o['upErr'], angdiff(v['theta'], up), 1e-9, str(v))
            C.floating('activities: uphill angle from steepest descent', o['downErr'], angdiff(v['theta'], up + 180), 1e-9, str(v))
            C.floating('activities: uphill angle from the level curve', o['levelErr'], min(angdiff(v['theta'], up + 90), angdiff(v['theta'], up - 90)), 1e-9, str(v))
            C.floating('activities: uphill D_u f / |grad f| = cos(angle)', o['ratio'], math.cos(o['upErr'] * math.pi / 180), 1e-9, str(v))
    for c in D['saddle']:
        v, o = c['in'], c['out']
        if v['surf'] == 'family':
            kk = sp.Rational(str(v['k'])); F = x ** 2 + kk * x * y + y ** 2; P = (0, 0)
        elif v['surf'] == 'cubic':
            F = x ** 3 - 3 * x + y ** 2; P = (-1, 0) if v['which'] == 'left' else (1, 0)
        else:
            F = x ** 4 + y ** 4 if v['surf'] == 'quartic+' else x ** 4 - y ** 4; P = (0, 0)
        C.exact('activities: saddle point is critical', all(sp.diff(F, w).subs({x: P[0], y: P[1]}) == 0 for w in (x, y)), str(v))
        Hm = sp.hessian(F, (x, y)).subs({x: P[0], y: P[1]}); d = Hm.det()
        C.floating('activities: saddle D', o['D'], float(d), 1e-12, str(v))
        ev = sorted(float(e) for e in Hm.eigenvals(multiple=True))
        C.floating('activities: saddle eigenvalues', max(abs(o['l1'] - ev[0]), abs(o['l2'] - ev[1])), 0.0, 1e-12, str(v))
        want = 4 if d == 0 else 3 if d < 0 else 1 if Hm[0, 0] > 0 else 2
        C.exact('activities: saddle test (inconclusive exactly where D = 0)', o['test'] == want, f"{v}: {o['test']} vs {want}")
        codes = {'minimum': 1, 'maximum': 2, 'saddle': 3, 'inconclusive': 4}
        C.exact("activities: saddle 'right' exactly when the verdict is the test's", o['right'] == (1 if v['verdict'] != 'none' and codes[v['verdict']] == want else 0), str(v))
    # the best box by Lagrange's method, solved by SymPy for a symbolic budget S (V = XYZ, g = XY + 2XZ + 2YZ = S)
    Ssym, X, Y, Z = sp.symbols('S X Y Z', positive=True)
    eqs = [Y * Z - lam * (Y + 2 * Z), X * Z - lam * (X + 2 * Z), X * Y - lam * (2 * X + 2 * Y), X * Y + 2 * X * Z + 2 * Y * Z - Ssym]
    so = [q for q in sp.solve(eqs, [X, Y, Z, lam], dict=True) if all(q[w].is_positive is not False for w in (X, Y, Z))]
    C.exact('activities: box: Lagrange has exactly one positive solution', len(so) == 1, str(so))
    so = so[0]
    for c in D['box']:
        v, o = c['in'], c['out']; Sv = sp.Integer(v['S']); xv, yv = sp.Rational(str(v['x'])), sp.Rational(str(v['y']))
        zv = (Sv - xv * yv) / (2 * (xv + yv))
        C.exact('activities: box feasible exactly when z > 0', o['feasible'] == (1 if zv > 0 else 0), str(v))
        if zv > 0:
            C.floating('activities: box height', o['z'], float(zv), 1e-12, str(v)); C.floating('activities: box volume', o['V'], float(xv * yv * zv), 1e-12 * max(1, float(xv * yv * zv)), str(v))
            gV = sp.Matrix([yv * zv, xv * zv, xv * yv]); gg = sp.Matrix([yv + 2 * zv, xv + 2 * zv, 2 * xv + 2 * yv])
            ang = float(fnum(sp.acos(gV.dot(gg) / sp.sqrt(gV.dot(gV) * gg.dot(gg))))) * 180 / math.pi
            C.floating('activities: box angle between grad V and grad g', o['angle'], ang, 1e-6, str(v))
        best = {w: so[w].subs(Ssym, Sv) for w in (X, Y, Z, lam)}
        C.floating('activities: box best volume (Lagrange, solved by SymPy)', o['Vbest'], float(fnum(best[X] * best[Y] * best[Z])), 1e-12 * float(fnum(best[X] * best[Y] * best[Z])), str(v))
        C.floating('activities: box best side', o['xbest'], float(fnum(best[X])), 1e-12, str(v))
        C.floating('activities: box lambda at the best box', o['lam'], float(fnum(best[lam])), 1e-12, str(v))


AREAS = {'critical': 'check_critical', 'theta': 'check_theta', 'curves': 'check_curves', 'b1': 'check_b1', 'b2': 'check_b2', 'b3': 'check_b3', 'b4': 'check_b4', 'b5': 'check_b5', 'b6': 'check_b6', 'b7': 'check_b7', 'activities': 'check_activities'}


def run(data, only=None):
    C = C3B('Calculo 3D, Milestone 3B explorers and corrections (SymPy, mpmath)')
    for area, name in AREAS.items():
        if only is None or area in only:
            globals()[name](C, data)
    C.note('A numerical test suite is not a proof for all expressions: these checks cover the examples, the review cases and the seeded random cases exported.')
    return C


if __name__ == '__main__':
    data = json.load(open(sys.argv[1]))
    summary = sys.argv[sys.argv.index('--summary') + 1] if '--summary' in sys.argv else None
    only = set(sys.argv[sys.argv.index('--only') + 1].split(',')) if '--only' in sys.argv else None   # for development
    sys.exit(run(data, only).finish(summary))
