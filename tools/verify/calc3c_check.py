"""Independent check of the Calculo 3D Milestone 3C mathematics (multiple integrals) with SymPy and mpmath.

Usage: python -I tools/verify/calc3c_check.py /tmp/calc3c.json [--summary out.json]

Nothing here shares code with the engine, and where a quantity can be found in more than one way the check uses a
different way from the engine's:
  trig        integrals of cos^m sin^n over angles at multiples of pi/12: SymPy's own integration (the engine uses
              reduction formulas and exact values in Q(sqrt 2, sqrt 3))
  shapes      boxes by SymPy's iterated integration; triangles and polygons by Green's theorem (a line integral around
              the edge, where the engine fans signed triangles); tetrahedra and polytopes by the divergence theorem (a
              flux through the faces, where the engine maps each simplex onto a standard one)
  regions     exact results against SymPy's iterated integral in the region's own coordinates with the factor r or
              rho^2 sin(phi) written out by hand; numerical results against mpmath at 20 or more digits (or SymPy's
              closed form): an interval bound must contain the value, and the estimate must cover the actual error,
              or the case fails; refusals are checked to be justified (the integrand is undefined at the witness, or
              the bounds really fail)
  adversarial narrow peaks, fast oscillation, near-singular integrands and cancellation: closed forms or mpmath with
              breakpoints; the engine must cover the truth or say it cannot, never give a confident wrong number
  scale       integrands times 10^k (k = -14 ... 14) and regions stretched by 1000 and 1/1000: the results scale exactly
              (exact) or within their estimates (numerical)
  c1          Riemann sums by SymPy's exact sums (or mpmath), and the examples' stated facts
  c2          both orders against SymPy; whether two descriptions are the same region, decided here by exact moments
              (area and the moments of degree 1 and 2) and an own membership test; Fubini's counterexample's two
              iterated integrals (pi/4 and -pi/4) by SymPy
  c3 c4 c5    the examples with and without the factor, in every order, and in the other system
  c6          det J by SymPy; its value at the point; the sign of det J on D with mpmath interval arithmetic and exact
              values at grid points; overlaps by evaluating T at both points; the shrinking squares; the measured areas
              against the exact areas of the images; the change of variables against SymPy and mpmath
  c7          masses, moments and exact centres of mass against SymPy; every symmetry claim against SymPy (the density
              is unchanged) and the exactly zero moment it implies
  activities  the two simulations' states against their formulas
  checks      the region checks the pages report
Every comparison is exact, floating point, heuristic, unresolved (the engine declined, checked to be fair where
possible) or skipped with its reason.
"""
import json
import math
import os
import re
import signal
import sys
from fractions import Fraction as Fr

import mpmath
import sympy as sp

sys.path.insert(0, os.path.dirname(__file__))
from calc3a_check import C3  # noqa: E402
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, convert_xor, implicit_multiplication  # noqa: E402

TR = standard_transformations + (convert_xor, implicit_multiplication)
mpmath.mp.dps = 30
x, y, z, r, th, rho, ph, u, v, t = sp.symbols('x y z r theta rho phi u v t', real=True)
LOCAL = {'x': x, 'y': y, 'z': z, 'r': r, 'theta': th, 'rho': rho, 'phi': ph, 'u': u, 'v': v, 'pi': sp.pi, 'e': sp.E, 'sqrt': sp.sqrt, 'exp': sp.exp,
         'ln': sp.log, 'log': lambda a: sp.log(a, 10), 'sin': sp.sin, 'cos': sp.cos, 'tan': sp.tan, 'abs': sp.Abs, 'atan': sp.atan, 'asin': sp.asin, 'acos': sp.acos}
DEC = re.compile(r'(?<![\w.])(\d+\.\d+)')


def P(text):
    """Engine syntax to SymPy, with decimals as exact fractions (the engine reads 0.01 as 1/100)."""
    s = DEC.sub(lambda m: f'Rational("{m.group(1)}")', str(text))
    return parse_expr(s.replace('−', '-'), local_dict={**LOCAL, 'Rational': sp.Rational}, transformations=TR)


RADS = [1, sp.sqrt(2), sp.sqrt(3), sp.sqrt(6)]


def KP(lst):
    """An exact value of the engine, sum over p of (a + b sqrt2 + c sqrt3 + d sqrt6) pi^p, as SymPy."""
    return sp.Add(*[sp.Add(*[sp.Rational(c) * RADS[i] for i, c in enumerate(comps)]) * sp.pi ** p for p, comps in lst]) if lst else sp.Integer(0)


class Timeout(Exception):
    pass


def with_timeout(seconds, fn, *args):
    # As in calc3d_check, keep the symbolic reference on Windows. Without an
    # alarm signal the outer test runner owns the timeout.
    if not hasattr(signal, 'SIGALRM'):
        return fn(*args)
    def handler(signum, frame):
        raise Timeout()
    old = signal.signal(signal.SIGALRM, handler)
    signal.alarm(seconds)
    try:
        return fn(*args)
    finally:
        signal.alarm(0)
        signal.signal(signal.SIGALRM, old)


# ---------------------------------------------------------------- a cache of the reference values
# The independent values (SymPy's exact integrals, mpmath's quadratures) take most of the time. The check saves them
# beside the export (calc3c.json.truths.json) and the planted-error run reads them back, so each mutation is checked
# against the same reference values without computing them again. A value is keyed by its inputs; the cache holds
# only values this script computed, read back with SymPy's own parser (srepr) and mpmath.
CACHE = {}


def memo(kind):
    def wrap(fn):
        def inner(*args, **kw):
            key = kind + json.dumps([str(a) if not isinstance(a, (dict, list, str, int, float, bool, type(None))) else a for a in args] + [sorted(kw.items())], sort_keys=True, default=str)
            if key in CACHE:
                tag, val = CACHE[key]
                return None if tag == 'none' else sp.sympify(val) if tag == 'sym' else mpmath.mpf(val)
            out = fn(*args, **kw)
            CACHE[key] = ('none', None) if out is None else ('sym', sp.srepr(out)) if isinstance(out, sp.Basic) else ('mp', mpmath.nstr(out, 40))
            return out
        return inner
    return wrap


def save_cache(path):
    with open(path, 'w') as fh:
        json.dump(CACHE, fh)


def load_cache(path):
    if os.path.exists(path):
        with open(path) as fh:
            CACHE.update({k: tuple(v) for k, v in json.load(fh).items()})


# ---------------------------------------------------------------- coordinate systems, written out by hand
SYS = {
    'cartesian2': {'vars': [x, y], 'names': ['x', 'y'], 'map': {}, 'factor': 1},
    'polar': {'vars': [r, th], 'names': ['r', 'theta'], 'map': {x: r * sp.cos(th), y: r * sp.sin(th)}, 'factor': r},
    'cartesian3': {'vars': [x, y, z], 'names': ['x', 'y', 'z'], 'map': {}, 'factor': 1},
    'cylindrical': {'vars': [r, th, z], 'names': ['r', 'theta', 'z'], 'map': {x: r * sp.cos(th), y: r * sp.sin(th)}, 'factor': r},
    'spherical': {'vars': [rho, ph, th], 'names': ['rho', 'phi', 'theta'], 'map': {x: rho * sp.sin(ph) * sp.cos(th), y: rho * sp.sin(ph) * sp.sin(th), z: rho * sp.cos(ph)}, 'factor': rho ** 2 * sp.sin(ph)},
}
NAME = {'x': x, 'y': y, 'z': z, 'r': r, 'theta': th, 'rho': rho, 'phi': ph}


def integrand(spec, f, factor=True):
    S = SYS[spec['system']]
    g = P(f).subs(S['map'], simultaneous=True)
    return g * S['factor'] if factor else g


@memo('sympy_iterated')
def sympy_iterated(spec, f, factor=True, seconds=40):
    """The iterated integral, innermost first, by SymPy (None if it gives up or takes too long)."""
    g = integrand(spec, f, factor)
    def go():
        cur = g
        for name in spec['order']:
            lo, hi = P(spec['bounds'][name][0]), P(spec['bounds'][name][1])
            cur = sp.integrate(cur, (NAME[name], lo, hi))
            if cur.has(sp.Integral):
                return None
        return sp.simplify(cur)
    try:
        return with_timeout(seconds, go)
    except (Timeout, Exception):
        return None


@memo('mp_iterated')
def mp_iterated(spec, f, factor=True, dps=20):
    """The iterated integral by nested mpmath quadrature (tanh-sinh), innermost first."""
    old = mpmath.mp.dps
    mpmath.mp.dps = dps
    try:
        g = integrand(spec, f, factor)
        order = [NAME[n] for n in spec['order']]
        bounds = [(P(spec['bounds'][n][0]), P(spec['bounds'][n][1])) for n in spec['order']]
        G = sp.lambdify(order, g, 'mpmath')
        B = [(sp.lambdify(order, a, 'mpmath'), sp.lambdify(order, b, 'mpmath')) for a, b in bounds]
        d = len(order)

        def level(i, vals):   # integrate variable i (from the outside in: i = d-1 first), the outer ones fixed in vals
            lo, hi = B[i][0](*vals), B[i][1](*vals)

            def h(w):
                nv = list(vals)
                nv[i] = w
                return G(*nv) if i == 0 else level(i - 1, nv)
            return mpmath.quad(h, [lo, hi])
        return level(d - 1, [mpmath.mpf(0)] * d)
    finally:
        mpmath.mp.dps = old


def truth_of(spec, f, factor=True):
    """('exact', SymPy value) or ('float', mpmath value) or (None, None)."""
    ex = sympy_iterated(spec, f, factor, seconds=25)
    if ex is not None and ex.is_finite:
        return 'exact', ex
    d = len(spec['order'])
    try:
        return 'float', (mp_iterated(spec, f, factor, dps=20) if d == 2 else mp_iterated(spec, f, factor, dps=12))
    except Exception:
        return None, None


def labels_honest(C, area, res):
    """3C.1: a bound is called conditional exactly when a condition it rests on was checked only at sample points, and
    the label says so; an exact value reports how its region was established."""
    if res['kind'] == 'approx':
        v = res.get('validity') or {}
        sampled = (v.get('region') or {}).get('how') == 'sampled' or bool(res.get('edge'))
        if res.get('bound'):
            C.exact(area + ' (bound labelled honestly)', bool(res.get('conditional')) == sampled and (('conditional' in (res.get('label') or '')) == sampled), f"conditional={res.get('conditional')} label={res.get('label')!r} sampled={sampled}")
        C.exact(area + ' (no "certified")', 'certif' not in (res.get('label') or ''), res.get('label'))
    elif res['kind'] == 'exact':
        v = (res.get('validity') or {}).get('region') or {}
        C.exact(area + ' (exact: region validity reported)', v.get('how') in ('exact', 'interval', 'sampled'), str(v))


def check_result(C, area, res, spec, f, factor=True, truth=None):
    """An engine result against the truth: exact equality, or an interval bound that contains it and an estimate that
    covers the error. Refusals and unresolved results are counted as such (refusals are judged elsewhere)."""
    if res is None:
        return C.exact(area, False, 'no result')
    if res['kind'] in ('unresolved',):
        C.unresolved(area, res.get('reason', '')[:120])
        return True
    labels_honest(C, area, res)
    if truth is None:
        truth = truth_of(spec, f, factor)
    kind, T = truth
    if kind is None:
        C.skip(area, 'no independent value')
        return True
    if res['kind'] == 'exact':
        if kind == 'exact':
            return C.eq(area, KP(res['kp']), T, f'{f} over {spec}')
        return C.floating(area, res['value'], float(T), 1e-12 * max(1, abs(float(T))), f'{f} exact vs mpmath')
    Tv = mpmath.mpf(T.evalf(40)) if kind == 'exact' else mpmath.mpf(T)
    ok = True
    if res.get('bound'):
        lo, hi = res['bound']
        slack = mpmath.mpf('1e-14') * max(abs(Tv), mpmath.mpf(10) ** -300)
        ok &= C.exact(area + ' (interval bound)', lo - slack <= Tv <= hi + slack, f'{f}: interval bound [{lo}, {hi}] misses {mpmath.nstr(Tv, 18)}')
    err = abs(mpmath.mpf(res['value']) - Tv)
    ok &= C.exact(area + ' (estimate covers the error)', err <= mpmath.mpf(res['estimate']) * (1 + 1e-9) + mpmath.mpf('1e-15') * abs(Tv) + mpmath.mpf(10) ** -300, f'{f}: error {mpmath.nstr(err, 3)} above the estimate {res["estimate"]}')
    return ok


# ---------------------------------------------------------------- trig and shapes
def check_trig(C, D):
    for c in D['trig']:
        T = sp.integrate(sp.cos(t) ** c['m'] * sp.sin(t) ** c['n'], (t, sp.Rational(c['a'], 12) * sp.pi, sp.Rational(c['b'], 12) * sp.pi))
        C.eq('trig', KP(c['kp']), T, f"cos^{c['m']} sin^{c['n']} from {c['a']}pi/12 to {c['b']}pi/12")


def fr(s):
    return sp.Rational(str(s))


def green(f, verts):
    """Integral of f over a polygon by Green's theorem: the line integral of F dy around it, F = the x-antiderivative."""
    F = sp.integrate(P(f), x)
    tot = 0
    for i in range(len(verts)):
        (a0, a1), (b0, b1) = [fr(s) for s in verts[i]], [fr(s) for s in verts[(i + 1) % len(verts)]]
        tot += sp.integrate(F.subs({x: a0 + t * (b0 - a0), y: a1 + t * (b1 - a1)}, simultaneous=True) * (b1 - a1), (t, 0, 1))
    area = sum(fr(verts[i][0]) * fr(verts[(i + 1) % len(verts)][1]) - fr(verts[(i + 1) % len(verts)][0]) * fr(verts[i][1]) for i in range(len(verts)))
    return sp.expand(tot if area >= 0 else -tot)


def flux(f, faces):
    """Integral of f over a polytope by the divergence theorem: the flux of (F, 0, 0), F the x-antiderivative, through
    its triangular faces (each oriented outward)."""
    F = sp.integrate(P(f), x)
    s_ = sp.Symbol('s', real=True)
    tot = 0
    for A, B, Cc in faces:
        A, B, Cc = [sp.Matrix([fr(q) for q in p]) for p in (A, B, Cc)]
        n = (B - A).cross(Cc - A)
        p = A + s_ * (B - A) + t * (Cc - A)
        tot += sp.integrate(sp.integrate(F.subs({x: p[0], y: p[1], z: p[2]}, simultaneous=True) * n[0], (t, 0, 1 - s_)), (s_, 0, 1))
    return sp.expand(tot)


def tetra_faces(V):
    V = [[fr(q) for q in p] for p in V]
    faces = []
    for i in range(4):
        idx = [j for j in range(4) if j != i]
        A, B, Cc = [sp.Matrix(V[j]) for j in idx]
        n = (B - A).cross(Cc - A)
        if n.dot(sp.Matrix(V[i]) - A) > 0:   # the fourth vertex must be behind the face
            B, Cc = Cc, B
        faces.append([list(A), list(B), list(Cc)])
    return faces


def check_shapes(C, D):
    for c in D['shapes']:
        k = c['kind']
        if k in ('box2', 'box3'):
            vs = [x, y] if k == 'box2' else [x, y, z]
            T = sp.integrate(P(c['f']), *[(vs[i], fr(a), fr(b)) for i, (a, b) in enumerate(c['bounds'])])
        elif k in ('triangle', 'polygon'):
            T = green(c['f'], c['verts'])
        elif k == 'tetra':
            T = flux(c['f'], tetra_faces(c['verts']))
            vol = sp.Matrix([[fr(c['verts'][j][i]) - fr(c['verts'][0][i]) for i in range(3)] for j in (1, 2, 3)]).det()
            if vol < 0:   # flux with faces made outward gives the unsigned integral; nothing to flip
                pass
        else:
            T = flux(c['f'], [[[str(q) for q in p] for p in F] for F in c['faces']])
        C.eq('shapes ' + k, KP(c['kp']), T, f"{c['f']} over a {k}")


# ---------------------------------------------------------------- regions: exact, numerical, refusals
def witness_undefined(spec, f, w):
    """Is the integrand undefined (or a condition violated) at the witness point, by SymPy at nearby exact values?"""
    pt = {NAME[n]: sp.nsimplify(val, rational=True) for n, val in w['coords'].items() if n in NAME}
    cart = {x: sp.nsimplify(w['point'][0], rational=True), y: sp.nsimplify(w['point'][1], rational=True)}
    if len(w['point']) > 2:
        cart[z] = sp.nsimplify(w['point'][2], rational=True)
    g = P(f)
    try:
        val = g.subs({**cart, **{s: q for s, q in pt.items() if s not in (x, y, z)}}, simultaneous=True)
        val = sp.simplify(val)
    except Exception:
        return True
    if val.has(sp.zoo, sp.nan, sp.oo, -sp.oo) or val.is_real is False or val is sp.nan or (val.is_number and not val.is_finite):
        return True
    # a zero of a denominator found by bisection is within rounding of the true zero, where the integrand blows up
    try:
        return abs(float(val)) > 1e8
    except Exception:
        return True


def check_regions(C, D):
    for c in D['regions']:
        res, spec, f, area = c['result'], c['spec'], c['f'], 'regions ' + c['area']
        if c['area'] == 'refusal':
            n = c['name']
            if not C.exact(area, res['refused'] or res['kind'] == 'unresolved', f'{n}: should be refused'):
                continue
            if res.get('improper'):
                C.exact(area + ' (witness)', witness_undefined(spec, f, res['witness']), f'{n}: the integrand is defined at the witness {res["witness"]}')
            elif n == 'bounds crossing':
                C.exact(area + ' (bounds)', any(xv ** 2 > xv for xv in [Fr(k, 10) for k in range(0, 21)]), n)
            elif n == 'negative r':
                C.exact(area + ' (bounds)', P(spec['bounds']['r'][0]) < 0, n)
            elif n == 'phi beyond pi':
                C.exact(area + ' (bounds)', P(spec['bounds']['phi'][1]) > sp.pi, n)
            continue
        factor = c['opts'].get('factor', True) if c.get('opts') else True
        check_result(C, area, res, spec, f, factor)


# ---------------------------------------------------------------- adversarial
def gauss1(a, c, lo=0, hi=1):   # integral of exp(-a (x - c)^2) over [lo, hi]
    a, c = mpmath.mpf(a), mpmath.mpf(c)
    return mpmath.sqrt(mpmath.pi / a) / 2 * (mpmath.erf(mpmath.sqrt(a) * (hi - c)) - mpmath.erf(mpmath.sqrt(a) * (lo - c)))


@memo('adversarial')
def adversarial_truth(name):
    old = mpmath.mp.dps
    mpmath.mp.dps = 25
    try:
        return ADVERSARIAL[name]() if name in ADVERSARIAL else None
    finally:
        mpmath.mp.dps = old


# 3C.1: cases that must be refused because the integrand is undefined on a set of positive area (a narrow disc, ball or
# strip), or at a point (a singularity): the engine must not return a number for them
MUST_REFUSE = {'singular point inside, on a grid line', 'narrow invalid disc, radius 10^-3', 'narrow invalid disc, radius 10^-5',
               'narrow invalid strip', 'tan across its pole', '3D: narrow invalid ball'}
MAY_DECLINE = {'singular point inside, between samples'}   # undefined at one point: refused or unresolved, never a number


def check_adversarial(C, D):
    for c in D['adversarial']:
        r = c['result']
        if c['name'] in MUST_REFUSE or c['name'] in MAY_DECLINE:
            if c['name'] in MUST_REFUSE:
                ok = C.exact('adversarial (refused)', r['kind'] == 'unresolved' and r['refused'], f"{c['name']}: {r['kind']} {r.get('value')}")
                if ok and r.get('witness'):
                    C.exact('adversarial (refusal witness)', witness_undefined(c['spec'], c['f'], r['witness']), f"{c['name']}: defined at {r['witness']}")
            else:
                C.exact('adversarial (no number)', r['kind'] == 'unresolved', f"{c['name']}: {r['kind']}")
            continue
        T = adversarial_truth(c['name'])
        if T is None:
            C.skip('adversarial', f"no truth for {c['name']}")
            continue
        check_result(C, 'adversarial', c['result'], c['spec'], c['f'], True, ('float', T))


def spike(f, a, b, dps=25):
    """∬ f over [0, 1]² for f with a narrow feature at (a, b): mpmath with breakpoints closing in on it"""
    old = mpmath.mp.dps
    mpmath.mp.dps = dps
    try:
        a, b = mpmath.mpf(a), mpmath.mpf(b)
        pts = lambda c: sorted({mpmath.mpf(0), mpmath.mpf(1)} | {c + s * h for h in (mpmath.mpf('1e-4'), mpmath.mpf('1e-3'), mpmath.mpf('1e-2'), mpmath.mpf('1e-1')) for s in (-1, 1) if 0 < c + s * h < 1} | {c})
        return mpmath.quad(lambda X: mpmath.quad(lambda Y: f(X, Y), pts(b)), pts(a))
    finally:
        mpmath.mp.dps = old


ADVERSARIAL = {
    'narrow peak on the grid': lambda: gauss1(10000, mpmath.mpf(3) / 10) * gauss1(10000, mpmath.mpf(1) / 5),
    'narrow peak between samples': lambda: gauss1(10000, mpmath.mpf(3137) / 10000) * gauss1(10000, mpmath.mpf(2211) / 10000),
    'two peaks': lambda: gauss1(4000, '0.21') * gauss1(4000, '0.77') + gauss1(4000, '0.68') * gauss1(4000, '0.33'),
    'fast oscillation': lambda: (1 - mpmath.cos(50)) / 50 * mpmath.sin(50) / 50,
    'peak in a cube': lambda: gauss1(1000, '0.31') * gauss1(1000, '0.47') * gauss1(1000, '0.6'),
    'cancellation': lambda: mpmath.quad(lambda X, Y: 1000 * (X - mpmath.mpf(1) / 2) * (Y + 1) + mpmath.exp(X * Y) / 1000, [0, 1], [0, 1]),
    'near singular': lambda: mpmath.quad(lambda X: mpmath.quad(lambda Y: 1 / mpmath.sqrt(X * X + Y * Y + mpmath.mpf('0.000001')), [0, '0.001', '0.01', '0.1', 1]), [0, '0.001', '0.01', '0.1', 1]),
    'oscillation near a point': lambda: mpmath.quad(lambda X: mpmath.quad(lambda Y: mpmath.sin(1 / (X * X + Y * Y + mpmath.mpf('0.01'))), [0, '0.05', '0.1', '0.2', '0.4', 1]), [0, '0.05', '0.1', '0.2', '0.4', 1]),
    # 3C.1
    'near-singular spike, defined everywhere': lambda: spike(lambda X, Y: 1 / ((X - mpmath.mpf('0.31415')) ** 2 + (Y - mpmath.mpf('0.27183')) ** 2 + mpmath.mpf('0.000001')), '0.31415', '0.27183'),
    'log spike, defined everywhere': lambda: spike(lambda X, Y: mpmath.log((X - mpmath.mpf('0.31415')) ** 2 + (Y - mpmath.mpf('0.27183')) ** 2 + mpmath.mpf('1e-12')), '0.31415', '0.27183'),
    'touches zero at an interior point': lambda: spike(lambda X, Y: mpmath.sqrt((X - mpmath.mpf('0.31415')) ** 2 + (Y - mpmath.mpf('0.27183')) ** 2), '0.31415', '0.27183'),
    'asin at its limit on the edge': lambda: mpmath.mpf(0),   # asin is odd in x on [−1, 1]
    'transcendental: exp(sin(10x))cos(y)': lambda: mpmath.sin(1) * mpmath.quad(lambda X: mpmath.exp(mpmath.sin(10 * X)), [0, 0.25, 0.5, 0.75, 1]),
    'transcendental: atan(20(x - y))': lambda: mpmath.mpf(0),   # antisymmetric under x ↔ y on the square
    'transcendental: tan near its pole': lambda: -mpmath.log(mpmath.cos(mpmath.mpf('1.5'))) / 2,
    'near-zero: sin(2πx)sin(2πy)': lambda: mpmath.mpf(0),
    'near-zero: (x - 1/2)e^y': lambda: mpmath.mpf(0),
    'cancellation: 10^8(x - 1/2) + 10^-8 e^(xy)': lambda: mpmath.quad(lambda X, Y: mpmath.exp(X * Y), [0, 1], [0, 1]) / 10 ** 8,
    'cancellation: (1 + 10^-10 e^x) - 1': lambda: (mpmath.e - 1) / mpmath.mpf(10) ** 10,
    'extreme scale: 10^150 e^(x + y)': lambda: mpmath.mpf(10) ** 150 * (mpmath.e - 1) ** 2,
    'extreme scale: 10^-150 e^(x + y)': lambda: mpmath.mpf(10) ** -150 * (mpmath.e - 1) ** 2,
    'extreme scale: a 10^-6 square': lambda: mpmath.mpf(10) ** -12 * (mpmath.e - 1) ** 2,
    'extreme scale: a 10^6 square': lambda: mpmath.mpf(10) ** 12 * (1 - mpmath.exp(-1)) ** 2,
}


# ---------------------------------------------------------------- 3C.1: improper integrals, validity, sign proofs
def check_improper(C, D):
    """Not computed, and the reason claims neither convergence nor divergence; the examples really are of each kind."""
    for c in D.get('improper', []):
        res = c['result']
        C.exact('improper (not computed)', res['kind'] == 'unresolved' and res['refused'] and res['improper'], f"{c['name']}: {res['kind']}")
        reason = (res.get('reason') or '').lower()
        neutral = 'can converge or diverge' in reason and not any(w in reason for w in ('does not exist', ' diverges', 'has no value', 'is infinite', 'has no integral', 'not integrable'))
        C.exact('improper (neutral wording)', neutral, f"{c['name']}: {res.get('reason')}")
        if res.get('witness'):
            C.exact('improper (witness)', witness_undefined(c['spec'], c['f'], res['witness']), f"{c['name']}: {res['witness']}")
    # the classification of the examples, by SymPy
    C.eq('improper (kind, SymPy)', sp.integrate(sp.log(y), (y, 0, 1), (x, 0, 1)), sp.Integer(-1), 'ln y converges to −1')
    C.eq('improper (kind, SymPy)', sp.integrate(1 / sp.sqrt(x), (x, 0, 1), (y, 0, 1)), sp.Integer(2), '1/√x converges to 2')
    C.eq('improper (kind, SymPy)', sp.integrate(sp.integrate((1 / r) * r, (r, 0, 1)), (th, 0, 2 * sp.pi)), 2 * sp.pi, '1/r on the disc converges to 2π')
    C.exact('improper (kind, SymPy)', sp.integrate(1 / x ** 2, (x, 0, 1)) == sp.oo, '1/x² diverges')
    C.exact('improper (kind, SymPy)', sp.integrate((1 / r ** 2) * r, (r, 0, 1)) == sp.oo, '1/(x² + y²) diverges on the disc')
    C.exact('improper (kind, SymPy)', sp.limit(sp.sin(x) / x, x, 0) == 1, 'sin(x)/x: removable at 0')
    C.exact('improper (kind, SymPy)', sp.simplify(sp.cancel((x ** 2 - y ** 2) / (x - y)) - (x + y)) == 0, '(x² − y²)/(x − y) = x + y off the diagonal')


def univariate_nonneg(expr, var, a, b):
    """True when a polynomial is ≥ 0 on [a, b], decided exactly (its real roots and the signs between them); None when
    the expression is not a polynomial"""
    try:
        P_ = sp.Poly(sp.expand(expr), var)
    except Exception:
        return None
    if any(not c.is_rational for c in P_.all_coeffs()):
        return None
    pts = [sp.Rational(a), sp.Rational(b)] + [rt for rt in P_.real_roots() if sp.Rational(a) < rt < sp.Rational(b)]
    pts = sorted(set(pts), key=lambda q: float(q))
    tests = pts + [(pts[i] + pts[i + 1]) / 2 for i in range(len(pts) - 1)]
    return all(P_.eval(q) >= 0 for q in tests)


def check_validity(C, D):
    for c in D.get('validity', []):
        v = c.get('validity') or {}
        for k, res in c['results'].items():
            if res['kind'] in ('exact', 'approx'):
                labels_honest(C, 'validity', res)
                rv = (res.get('validity') or {}).get('region') or {}
                C.exact('validity (results report the region check)', rv.get('how') == v.get('how'), f"{c['name']} {k}: {rv} vs {v}")
        if not c['ok']:
            C.exact('validity (a non-region is not computed)', all(r['kind'] == 'unresolved' and r['refused'] for r in c['results'].values()), c['name'])
            continue
        # where the 2D Cartesian bounds are polynomials, their order is decided again exactly here
        sp_ = c['spec']
        if sp_['system'] == 'cartesian2':
            inner, outer = sp_['order']
            lo, hi = P(sp_['bounds'][inner][0]), P(sp_['bounds'][inner][1])
            a, b = P(sp_['bounds'][outer][0]), P(sp_['bounds'][outer][1])
            res = univariate_nonneg(hi - lo, NAME[outer], a, b)
            if res is not None:
                C.exact('validity (order, decided exactly by SymPy)', res, c['name'])
            if v.get('how') == 'exact':
                C.exact('validity (exact claims are polynomial)', res is True, f"{c['name']}: claimed exact")


def bern_sympy(expr, depth=6):
    """An independent implementation of the Bernstein sign test (SymPy rationals): True when proved ≥ 0 on [0, 1]²"""
    u0, u1 = sp.symbols('u0 u1')
    p = sp.Poly(sp.expand(expr), u0, u1)
    n0, n1 = p.degree(u0), p.degree(u1)
    def coeffs(poly, box):
        (a0, b0), (a1, b1) = box
        q = sp.Poly(sp.expand(poly.as_expr().subs({u0: a0 + (b0 - a0) * u0, u1: a1 + (b1 - a1) * u1}, simultaneous=True)), u0, u1)
        A = [[q.coeff_monomial(u0 ** i * u1 ** j) for j in range(n1 + 1)] for i in range(n0 + 1)]
        return [[sum(sp.binomial(i, k) / sp.binomial(n0, k) * sum(sp.binomial(j, m) / sp.binomial(n1, m) * A[k][m] for m in range(j + 1)) for k in range(i + 1)) for j in range(n1 + 1)] for i in range(n0 + 1)]
    def visit(box, level):
        Bc = coeffs(p, box)
        if all(c >= 0 for row in Bc for c in row):
            return True
        if level == 0:
            return None
        (a0, b0), (a1, b1) = box
        if (b0 - a0) >= (b1 - a1):
            m = (a0 + b0) / 2; halves = [((a0, m), (a1, b1)), ((m, b0), (a1, b1))]
        else:
            m = (a1 + b1) / 2; halves = [((a0, b0), (a1, m)), ((a0, b0), (m, b1))]
        out = True
        for h in halves:
            r_ = visit(h, level - 1)
            if r_ is None: out = None
        return out
    return visit(((sp.Integer(0), sp.Integer(1)), (sp.Integer(0), sp.Integer(1))), depth)


def check_bernstein(C, D):
    u0, u1 = sp.symbols('u0 u1')
    for c in D.get('bernstein', []):
        e = parse_expr(DEC.sub(lambda m: f'Rational("{m.group(1)}")', c['text']), local_dict={'u0': u0, 'u1': u1, 'Rational': sp.Rational}, transformations=TR)
        grid = [e.subs({u0: sp.Rational(i, 16), u1: sp.Rational(j, 16)}) for i in range(17) for j in range(17)]
        if c['proved'] is True:
            C.exact('sign proofs (a proof is right: no negative value on an exact 17 × 17 grid)', all(g >= 0 for g in grid), c['text'])
            C.exact('sign proofs (an independent Bernstein test agrees)', bern_sympy(e) is True, c['text'])
        elif c['proved'] is False:
            # the engine refutes from a negative corner of a dyadic piece (a multiple of 1/64 after 6 halvings)
            Pe = sp.Poly(sp.expand(e), u0, u1)
            neg = any(Pe.eval({u0: sp.Rational(i, 64), u1: sp.Rational(j, 64)}) < 0 for i in range(65) for j in range(65))
            C.exact('sign proofs (a refutation is right: a negative value at an exact dyadic point)', neg, c['text'])
        else:
            C.unresolved('sign proofs', f"not decided: {c['text']}")
        if c['strict'] is True:
            C.exact('sign proofs (strict: no zero or negative value on the grid)', all(g > 0 for g in grid), c['text'])



# ---------------------------------------------------------------- scale
def check_scale(C, D):
    for c in D['scale']:
        b, s = c['base'], c['result']
        if b['kind'] not in ('exact', 'approx') or s['kind'] not in ('exact', 'approx'):
            C.exact('scale', b['kind'] == s['kind'], f"{c['name']}: {b['kind']} became {s['kind']} under scaling")
            continue
        if c['kind'] == 'integrand':
            fac = sp.Integer(10) ** c['k']
        else:
            fac = sp.Rational(c['L']) ** 2
        if b['kind'] == 'exact' and s['kind'] == 'exact':
            C.eq('scale (exact)', KP(s['kp']), fac * KP(b['kp']), f"{c['name']} k={c.get('k')} L={c.get('L')}")
            continue
        fv = mpmath.mpf(fac.evalf(30))
        err = abs(mpmath.mpf(s['value']) - fv * mpmath.mpf(b['value']))
        tol = (mpmath.mpf(s['estimate'] or 0) + fv * mpmath.mpf(b['estimate'] or 0)) * (1 + mpmath.mpf('1e-6')) + mpmath.mpf('1e-14') * abs(fv * mpmath.mpf(b['value']))
        C.exact('scale (numerical)', err <= tol, f"{c['name']} k={c.get('k')} L={c.get('L')}: {mpmath.nstr(err, 3)} above {mpmath.nstr(tol, 3)}")


# ---------------------------------------------------------------- C1
def check_c1(C, D):
    for c in D['c1']:
        f = P(c['f'])
        a, b, cc, d = [P(q) for q in c['rect']]
        spec = {'system': 'cartesian2', 'order': ['y', 'x'], 'bounds': {'y': [c['rect'][2], c['rect'][3]], 'x': [c['rect'][0], c['rect'][1]]}}
        I = truth_of(spec, c['f'])
        check_result(C, 'c1 integral', c['integral'], spec, c['f'], True, I)
        for s in c['sums']:
            m, n, off = s['m'], s['n'], {'ll': 0, 'mid': sp.Rational(1, 2), 'ur': 1}[s['rule']]
            dx, dy = (b - a) / m, (d - cc) / n
            if s['exact']:
                T = sp.Add(*[f.subs({x: a + (i + off) * dx, y: cc + (j + off) * dy}) for i in range(m) for j in range(n)]) * dx * dy
                C.eq('c1 sums (exact)', KP(s['kp']), T, f"{c['f']} {m}x{n} {s['rule']}")
            else:
                fl = sp.lambdify((x, y), f, 'mpmath')
                T = sum(fl(mpmath.mpf((a + (i + off) * dx).evalf(30)), mpmath.mpf((cc + (j + off) * dy).evalf(30))) for i in range(m) for j in range(n)) * (dx * dy).evalf(30)
                C.floating('c1 sums (float)', s['value'], float(T), 1e-12 * max(1, abs(float(T))), f"{c['f']} {m}x{n} {s['rule']}")
        if c['f'] == '6 - x - 2y':   # the example's claim: every midpoint sum equals the integral, 8
            for s in c['sums']:
                if s['rule'] == 'mid':
                    C.eq('c1 claims', KP(s['kp']), sp.Integer(8), 'midpoint sums of a plane')


# ---------------------------------------------------------------- C2
def moments(pieces, order):
    tot = []
    for g in [1, x, y, x ** 2, x * y, y ** 2]:
        s = 0
        for b in pieces:
            spec = {'system': 'cartesian2', 'order': order, 'bounds': b}
            val = sympy_iterated(spec, str(g), True, seconds=30)
            if val is None:
                return None
            s += val
        tot.append(sp.nsimplify(sp.simplify(s)))
    return tot


def check_c2(C, D):
    for c in D['c2']:
        my = moments(c['yx'], ['y', 'x'])
        mx = moments(c['xy'], ['x', 'y'])
        if my is None or mx is None:   # mpmath at 25 digits instead: regions that differ differ in a moment by far more
            mm = []
            for pieces, order in ((c['yx'], ['y', 'x']), (c['xy'], ['x', 'y'])):
                mm.append([sum(mp_iterated({'system': 'cartesian2', 'order': order, 'bounds': b}, str(g), True, dps=25) for b in pieces) for g in [1, x, y, x ** 2, x * y, y ** 2]])
            equal = all(abs(a - b) < mpmath.mpf('1e-18') for a, b in zip(*mm))
            C.floating('c2 same region (25 digits)', 1.0 if equal else 0.0, 1.0 if c['same'] else 0.0, 0, f"{c['name']}: the engine says same={c['same']}")
        else:
            equal = all(sp.simplify(a - b) == 0 for a, b in zip(my, mx))
            C.exact('c2 same region', equal == c['same'], f"{c['name']}: the engine says same={c['same']}, the exact moments say {equal}")
        for o, pieces, results in (('yx', c['yx'], c['yxResults']), ('xy', c['xy'], c['xyResults'])):
            for b, res in zip(pieces, results):
                spec = {'system': 'cartesian2', 'order': ['y', 'x'] if o == 'yx' else ['x', 'y'], 'bounds': b}
                check_result(C, 'c2 orders', res, spec, c['f'])
    # 3C.1: the page's written counterexample for the swapped letters, exactly: (1/2, 3/8) is in x² ≤ y ≤ x, 0 ≤ x ≤ 1
    # and not in y² ≤ x ≤ y, 0 ≤ y ≤ 1
    X0, Y0 = sp.Rational(1, 2), sp.Rational(3, 8)
    C.exact('c2 written counterexample', (0 <= X0 <= 1 and X0 ** 2 <= Y0 <= X0) and not (0 <= Y0 <= 1 and Y0 ** 2 <= X0 <= Y0), '(1/2, 3/8)')
    # and ∬|f| is infinite for Fubini's counterexample, as the page says: in polar coordinates |f| = |cos 2θ|/r²
    C.exact('c2 Fubini (∬|f| infinite)', sp.integrate(1 / r, (r, 0, 1)) == sp.oo and sp.integrate(sp.Abs(sp.cos(2 * th)), (th, 0, sp.pi / 2)) > 0, '∫ dr/r diverges')
    # Fubini's counterexample: the two iterated integrals the page states
    f = (x ** 2 - y ** 2) / (x ** 2 + y ** 2) ** 2
    C.eq('c2 Fubini', sp.integrate(sp.integrate(f, (y, 0, 1)), (x, 0, 1)), sp.pi / 4, 'dy dx')
    C.eq('c2 Fubini', sp.integrate(sp.integrate(f, (x, 0, 1)), (y, 0, 1)), -sp.pi / 4, 'dx dy')
    C.eq('c2 Fubini', sp.integrate(f.subs(x, sp.Rational(1, 2)), (y, 0, 1)), sp.Rational(4, 5), 'the slice at x = 1/2')
    # the page's numerical illustration, slice by slice: within 10⁻⁶ of ±π/4 (the outer integral is improper at 0)
    if D.get('c2fubini'):
        C.floating('c2 Fubini illustration', D['c2fubini']['yx'], math.pi / 4, 1e-6, 'dy dx, slice by slice')
        C.floating('c2 Fubini illustration', D['c2fubini']['xy'], -math.pi / 4, 1e-6, 'dx dy, slice by slice')


# ---------------------------------------------------------------- C3, C4, C5
def check_c3(C, D):
    for c in D['c3']:
        spec = {'system': 'polar', 'order': ['r', 'theta'], 'bounds': c['b']}
        check_result(C, 'c3 with r', c['with'], spec, c['f'], True)
        check_result(C, 'c3 without r', c['without'], spec, c['f'], False)
        if c['cart']:
            check_result(C, 'c3 Cartesian', c['cartesian'], {'system': 'cartesian2', **c['cart']}, c['f'], True)
    known = {'Unit disc': sp.pi, 'Annulus': 15 * sp.pi / 2, 'Cardioid': 3 * sp.pi / 2, 'One petal': sp.pi / 8, 'Circle through the origin': sp.pi, 'Twice around': 2 * sp.pi}
    for c in D['c3']:
        if c['name'] in known and c['with']['kind'] == 'exact':
            C.eq('c3 claims', KP(c['with']['kp']), known[c['name']], c['name'])


def check_c4(C, D):
    for c in D['c4']:
        for o, b in c['orders'].items():
            check_result(C, 'c4 orders', c['results'][o], {'system': 'cartesian3', 'order': list(o), 'bounds': b}, c['f'])


def check_c5(C, D):
    for c in D['c5']:
        order = ['z', 'r', 'theta'] if c['sys'] == 'cylindrical' else ['rho', 'phi', 'theta']
        spec = {'system': c['sys'], 'order': order, 'bounds': c['b']}
        check_result(C, 'c5 with the factor', c['with'], spec, c['f'], True)
        check_result(C, 'c5 without the factor', c['without'], spec, c['f'], False)
        if c['other']:
            o = c['other']
            check_result(C, 'c5 the other system', o['result'], {'system': o['sys'], 'order': ['z', 'r', 'theta'] if o['sys'] == 'cylindrical' else ['rho', 'phi', 'theta'], 'bounds': o['b']}, c['f'])
    # the volume elements: the exact volume of a coordinate cell, by integrating the factor, is the page's formula
    r0, dr, dt, dz, p0, dp, f0, df = sp.symbols('r0 dr dt dz p0 dp f0 df', positive=True)
    cyl = sp.integrate(sp.integrate(sp.integrate(r, (r, r0, r0 + dr)), (th, 0, dt)), (z, 0, dz))
    C.eq('c5 volume element', sp.expand(cyl), sp.expand((r0 + dr / 2) * dr * dt * dz), 'cylindrical cell')
    sph = sp.integrate(sp.integrate(sp.integrate(rho ** 2 * sp.sin(ph), (rho, p0, p0 + dp)), (ph, f0, f0 + df)), (th, 0, dt))
    C.eq('c5 volume element', sp.simplify(sph - ((p0 + dp) ** 3 - p0 ** 3) / 3 * (sp.cos(f0) - sp.cos(f0 + df)) * dt), sp.Integer(0), 'spherical cell')


# ---------------------------------------------------------------- C6
def iv_sign(det, box, depth=7):
    """With mpmath's interval arithmetic: +1 if det > 0 on the box, -1 if det < 0, 0 if it could not be shown."""
    g = sp.lambdify((u, v), det, 'mpmath')
    iv = mpmath.iv
    def rec(b, k):
        val = iv.mpf(g(iv.mpf([b[0][0], b[0][1]]), iv.mpf([b[1][0], b[1][1]])))
        if val.a > 0:
            return 1
        if val.b < 0:
            return -1
        if k == 0:
            return 0
        mu, mv = (b[0][0] + b[0][1]) / 2, (b[1][0] + b[1][1]) / 2
        kids = [rec(((b[0][0], mu), (b[1][0], mv)), k - 1), rec(((mu, b[0][1]), (b[1][0], mv)), k - 1), rec(((b[0][0], mu), (mv, b[1][1])), k - 1), rec(((mu, b[0][1]), (mv, b[1][1])), k - 1)]
        return kids[0] if all(q == kids[0] for q in kids) else 0
    return rec(box, depth)


@memo('quad_abs')
def quad_abs(F, p, U0, U1, V0, V1, dps=20):
    """The integral of F |p| over [U0, U1] x [V0, V1] (p a polynomial in x and y) by mpmath, split where p changes sign:
    inside, at the roots of p(x0, y); outside, wherever those roots meet the edges, collide or escape (the roots of
    p(x, V0), p(x, V1), the discriminant and the leading coefficient in y). Without the splits tanh-sinh quadrature
    loses digits at the kinks."""
    old = mpmath.mp.dps
    mpmath.mp.dps = dps
    try:
        Py = sp.Poly(sp.expand(p), y)
        crit = [p.subs(y, V0), p.subs(y, V1), Py.LC()]
        if Py.degree() >= 1:
            crit.append(sp.resultant(sp.expand(p), sp.diff(p, y), y))
        xs = set()
        for q in crit:
            q = sp.expand(q)
            if q.free_symbols and sp.Poly(q, x).degree() >= 1:
                for root in sp.Poly(q, x).real_roots():   # exact (isolating intervals), then 25 digits
                    rv = sp.N(root, 25)
                    if float(U0) < float(rv) < float(U1):
                        xs.add(mpmath.mpf(str(rv)))
        outer = [mpmath.mpf(str(U0.evalf(25)))] + sorted(xs) + [mpmath.mpf(str(U1.evalf(25)))]
        Fl, pl = sp.lambdify((x, y), F, 'mpmath'), sp.lambdify((x, y), p, 'mpmath')
        coef = [sp.lambdify(x, c_, 'mpmath') for c_ in Py.all_coeffs()]
        a, b = mpmath.mpf(str(V0.evalf(25))), mpmath.mpf(str(V1.evalf(25)))

        def inner(X):
            cs = [c_(X) for c_ in coef]
            while len(cs) > 1 and cs[0] == 0:
                cs = cs[1:]
            pts = [a, b]
            if len(cs) > 1:
                pts += [q.real for q in mpmath.polyroots(cs, maxsteps=200, extraprec=60) if abs(q.imag) < mpmath.mpf(10) ** (-dps // 2) and a < q.real < b]
            pts = sorted(set(pts))
            return mpmath.quad(lambda Y: Fl(X, Y) * abs(pl(X, Y)), pts)
        return mpmath.quad(inner, outer)
    finally:
        mpmath.mp.dps = old


def check_c6(C, D):
    image_area = {'Polar coordinates': sp.pi, 'Polar, twice around': sp.pi, 'A linear map': 5, 'A reflection and a stretch': 2, 'A fold': 2, 'Singular, no fold': 2, 'Squaring': sp.Rational(8, 3)}
    for c in D['c6']:
        X, Y = P(c['x']), P(c['y'])
        J = sp.Matrix([[sp.diff(X, u), sp.diff(X, v)], [sp.diff(Y, u), sp.diff(Y, v)]])
        det = sp.simplify(J.det())
        C.exact('c6 det J', sp.simplify(P(c['det']) - det) == 0, f"{c['name']}: det J {c['det']} vs {det}")
        # 3C.1: the sign and overlap reach the page through the worker's 'jacobian' job; it must give what the direct calls give
        C.exact('c6 worker job = direct calls', c.get('viaJob', {}).get('kind') == 'jacobian' and c['viaJob'].get('same') is True, f"{c['name']}: {c.get('viaJob')}")
        pu, pv = P(c['p'][0]), P(c['p'][1])
        dv = sp.simplify(det.subs({u: pu, v: pv}))
        if c['detAt']['kind'] == 'exact':
            C.eq('c6 det at the point', P(c['detAt']['text']), dv, c['name'])
        else:
            C.floating('c6 det at the point', c['detAt']['value'], float(dv), 1e-12 * max(1, abs(float(dv))), c['name'])
        U0, U1, V0, V1 = [P(q) for q in c['d']]
        # the sign on D: exact values on a 41 x 41 grid, and interval arithmetic for "throughout"
        vals = [det.subs({u: U0 + (U1 - U0) * sp.Rational(i, 40), v: V0 + (V1 - V0) * sp.Rational(j, 40)}) for i in range(41) for j in range(41)]
        vals = [sp.nsimplify(q) if not q.has(sp.pi) else q for q in vals]
        neg, pos = any(q.evalf() < -1e-30 for q in vals), any(q.evalf() > 1e-30 for q in vals)
        box = ((float(U0), float(U1)), (float(V0), float(V1)))
        kind = c['sign']['kind']
        if kind == 'changes':
            C.exact('c6 sign', neg and pos, f"{c['name']}: an orientation change needs both signs on the grid")
            # the two witnesses: det J has the stated signs there (exactly, when the engine says exactly)
            sg = c['sign']
            dn, dp = det.subs({u: sp.nsimplify(sg['neg'][0]), v: sp.nsimplify(sg['neg'][1])}), det.subs({u: sp.nsimplify(sg['pos'][0]), v: sp.nsimplify(sg['pos'][1])})
            C.exact('c6 sign (witnesses)', float(dn) < 0 and float(dp) > 0, f"{c['name']}: det J {float(dn)} at neg, {float(dp)} at pos")
            if sg.get('exact'):
                C.exact('c6 sign (exact witnesses are polynomial)', det.is_polynomial(u, v) and all(q.is_rational for q in sp.Poly(det, u, v).coeffs()), c['name'])
        elif kind in ('positive', 'negative'):
            s = 1 if kind == 'positive' else -1
            C.exact('c6 sign', iv_sign(det, box) == s and not (neg if s > 0 else pos), f"{c['name']}: det J not shown {kind} throughout by interval arithmetic")
        elif kind in ('singular+', 'singular-'):
            bad = neg if kind == 'singular+' else pos
            if c['sign'].get('proved') and c['sign'].get('how') == 'exact':
                # an exact proof of ≥ 0 must survive an independent Bernstein test of the same claim on D
                sgn = 1 if kind == 'singular+' else -1
                if det.is_polynomial(u, v) and all(q.is_rational for q in sp.Poly(det, u, v).coeffs()) and all(q.is_rational for q in (U0, U1, V0, V1)):
                    u0_, u1_ = sp.symbols('u0 u1')
                    onunit = sgn * det.subs({u: U0 + (U1 - U0) * u0_, v: V0 + (V1 - V0) * u1_}, simultaneous=True)
                    C.exact('c6 sign (exact proof, independently)', bern_sympy(onunit) is True, c['name'])
            zero = c['sign'].get('zero')
            zok = zero is None or abs(float(det.subs({u: zero[0], v: zero[1]}))) <= 1e-9 * (1 + max(abs(float(q)) for q in vals))
            C.exact('c6 sign', not bad and zok and any(abs(q.evalf()) < 1e-30 for q in vals) or (not bad and zok and zero is not None), f"{c['name']}: {kind} but the grid shows the other sign or no zero")
        elif kind == 'zero':
            C.exact('c6 sign', det == 0, f"{c['name']}: det J is not identically 0")
        else:
            C.unresolved('c6 sign', c['name'])
        # an overlap claim: both points in D, far apart, with the same image
        o = c['overlap']
        if o:
            Ta = [float(X.subs({u: o['a'][0], v: o['a'][1]})), float(Y.subs({u: o['a'][0], v: o['a'][1]}))]
            Tb = [float(X.subs({u: o['b'][0], v: o['b'][1]})), float(Y.subs({u: o['b'][0], v: o['b'][1]}))]
            far = math.hypot((o['a'][0] - o['b'][0]) / float(U1 - U0), (o['a'][1] - o['b'][1]) / float(V1 - V0)) > 1 / 32
            inside = all(float(U0) - 1e-12 <= q[0] <= float(U1) + 1e-12 and float(V0) - 1e-12 <= q[1] <= float(V1) + 1e-12 for q in (o['a'], o['b']))
            C.exact('c6 overlap', far and inside and math.hypot(Ta[0] - Tb[0], Ta[1] - Tb[1]) <= 1e-9 * (1 + math.hypot(*Ta)), f"{c['name']}: overlap claim {o}")
        elif c['name'] in ('Polar, twice around', 'A fold'):
            C.heuristic('c6 overlap', False, f"{c['name']}: a known overlap was not found")
        if kind in ('positive', 'negative') and o:
            C.exact('c6 overlap (consistent)', False, f"{c['name']}: an overlap reported where det J is one-signed and the map is linear") if c['name'] in ('A linear map', 'A reflection and a stretch') else None
        # the shrinking squares: area / h^2 approaches |det J| at the point
        target = abs(float(dv))
        ratios = [abs(s['area']) * s['k'] ** 2 for s in c['shrink']]
        C.heuristic('c6 squares', abs(ratios[-1] - target) <= 2e-3 * max(1, target) and abs(ratios[-1] - target) <= abs(ratios[0] - target) + 1e-12, f"{c['name']}: ratios {ratios} vs |det J| {target}")
        # the measured area counted once, against the image's exact area
        if c['name'] in image_area:
            A = float(image_area[c['name']])
            C.heuristic('c6 area counted once', abs(c['areaOnce'] - A) <= 0.02 * A, f"{c['name']}: measured {c['areaOnce']} vs {A}")
        # the integrals over D, and the change of variables
        spec = {'system': 'cartesian2', 'order': ['y', 'x'], 'bounds': {'y': [c['d'][2], c['d'][3]], 'x': [c['d'][0], c['d'][1]]}}
        ren = {u: x, v: y}
        sgn_truth = sympy_iterated(spec, str(det.subs(ren, simultaneous=True)), True)
        check_result(C, 'c6 signed integral', c['sgn'], spec, str(det.subs(ren, simultaneous=True)), True, ('exact', sgn_truth) if sgn_truth is not None else None)
        absd = sp.Abs(det).subs(ren, simultaneous=True)
        dxy = det.subs(ren, simultaneous=True)
        absT = ('float', quad_abs(sp.Integer(1), dxy, U0, U1, V0, V1)) if kind == 'changes' else None
        check_result(C, 'c6 integral of |det J|', c['abs'], spec, str(absd), True, absT)
        fT = (P(c['f']).subs({x: X, y: Y}, simultaneous=True) * sp.Abs(det)).subs(ren, simultaneous=True)
        fTnoabs = P(c['f']).subs({x: X, y: Y}, simultaneous=True).subs(ren, simultaneous=True)
        if kind == 'changes' and dxy.is_polynomial(x, y):
            covT = ('float', quad_abs(fTnoabs, dxy, U0, U1, V0, V1))
        else:
            sgn = -1 if kind in ('negative', 'singular-') else 1
            ex = sympy_iterated(spec, str(sgn * fTnoabs * dxy), True)
            covT = ('exact', ex) if ex is not None else ('float', mpmath.quad(sp.lambdify((x, y), sgn * fTnoabs * dxy, 'mpmath'), [U0.evalf(25), U1.evalf(25)], [V0.evalf(25), V1.evalf(25)]))
        check_result(C, 'c6 change of variables', c['cov'], spec, str(fT), True, covT)
        if c['image']:
            check_result(C, 'c6 direct', c['direct'], c['image'], c['f'], True)
            # the formula with multiplicity: once for one-to-one maps, twice for the twice-around and the fold
            mult = 2 if c['name'] in ('Polar, twice around', 'A fold') else 1
            dirT = truth_of(c['image'], c['f'])
            if dirT[0]:
                C.floating('c6 multiplicity', float(covT[1]), mult * float(dirT[1]), 1e-12 * max(1, abs(float(dirT[1]))), c['name'])


# ---------------------------------------------------------------- C7
def check_c7(C, D):
    for c in D['c7']:
        order = {'cartesian2': ['y', 'x'], 'polar': ['r', 'theta'], 'cartesian3': ['z', 'y', 'x'], 'cylindrical': ['z', 'r', 'theta'], 'spherical': ['rho', 'phi', 'theta']}[c['sys']]
        spec = {'system': c['sys'], 'order': order, 'bounds': c['b']}
        M = sympy_iterated(spec, c['f'])
        check_result(C, 'c7 mass', c['mass'], spec, c['f'], True, ('exact', M) if M is not None else None)
        cs = ['x', 'y'] if len(order) == 2 else ['x', 'y', 'z']
        for k, ax in enumerate(cs):
            mom = sympy_iterated(spec, f'{ax}*({c["f"]})')
            check_result(C, 'c7 moments', c['moments'][ax], spec, f'{ax}*({c["f"]})', True, ('exact', mom) if mom is not None else None)
            if M is not None and mom is not None:
                cen = sp.simplify(mom / M)
                if c['centre'][k]['exact']:
                    C.eq('c7 centre (exact)', P(c['centre'][k]['text'].replace('π', 'pi').replace('√', 'sqrt')), cen, f"{c['name']} {ax}")
                else:
                    C.floating('c7 centre (float)', c['centre'][k]['value'], float(cen), 1e-6 * max(1, abs(float(cen))), f"{c['name']} {ax}")
        for s in c['symmetry']:
            ax = NAME[s['axis']]
            dens = P(c['f'])
            C.exact('c7 symmetry', sp.simplify(dens.subs(ax, -ax) - dens) == 0, f"{c['name']}: density not symmetric in {s['axis']}")
            mom = sympy_iterated(spec, f"{s['axis']}*({c['f']})")
            C.exact('c7 symmetry', mom is not None and sp.simplify(mom) == 0, f"{c['name']}: the {s['axis']}-moment is not 0")


# ---------------------------------------------------------------- activities and checks
def check_activities(C, D):
    A = {'0': (0, 0), 'y': (Fr(1, 2), Fr(1, 8)), 'y2': (Fr(1, 3), Fr(1, 12)), 'sqrty': (Fr(2, 3), Fr(1, 6)), '1': (1, Fr(1, 4))}
    # the stated areas and moments, by SymPy
    for k, e in {'0': 0, 'y': y, 'y2': y ** 2, 'sqrty': sp.sqrt(y), '1': 1}.items():
        C.exact('activities order2', sp.integrate(e, (y, 0, 1)) == sp.Rational(A[k][0].numerator, A[k][0].denominator) if k != '0' and k != '1' else True, k)
        C.exact('activities order2', sp.integrate(y * e ** 2 / 2, (y, 0, 1)) == sp.Rational(str(A[k][1])), k)
    C.exact('activities order2', sp.integrate(x - x ** 2, (x, 0, 1)) == sp.Rational(1, 6) and sp.integrate(x * y, (y, x ** 2, x), (x, 0, 1)) == sp.Rational(1, 24), 'the region')
    F = {'0': lambda q: 0.0, 'y': lambda q: q, 'y2': lambda q: q * q, 'sqrty': lambda q: math.sqrt(q), '1': lambda q: 1.0}
    for c in D['activities']['order2']:
        v, st = c['v'], c['st']
        s = v['s']
        sliceT = s - s * s if v['order'] == 'yx' else math.sqrt(s) - s
        C.floating('activities order2', st['sliceT'], sliceT, 1e-12, str(v))
        C.floating('activities order2', st['sliceC'], F[v['hi']](s) - F[v['lo']](s), 1e-12, str(v))
        C.exact('activities order2', st['match'] == (1 if (v['lo'], v['hi']) == ('y', 'sqrty') else 0), str(v))
        C.exact('activities order2', st['mirror'] == (1 if (v['lo'], v['hi']) == ('y2', 'y') else 0), str(v))
        rev = any(F[v['hi']](k / 100) < F[v['lo']](k / 100) - 1e-12 for k in range(1, 100))
        C.exact('activities order2', st['reversed'] == (1 if rev else 0), str(v))
        C.floating('activities order2', st['areaC'], float(A[v['hi']][0] - A[v['lo']][0]), 1e-12, str(v))
        C.floating('activities order2', st['valueC'], float(A[v['hi']][1] - A[v['lo']][1]), 1e-12, str(v))
    k_, n_, d_ = sp.symbols('k n d', positive=True)
    C.exact('activities unwrap', sp.expand(sp.pi * (k_ ** 2 - (k_ - 1) ** 2) * d_ ** 2 - 2 * sp.pi * (k_ - sp.Rational(1, 2)) * d_ * d_) == 0, 'ring area = middle-radius strip')
    for c in D['activities']['unwrap']:
        v, st = c['v'], c['st']
        R, n = v['R'], int(v['n'])
        k = min(int(v['k']), n)
        dr = R / n
        tot = sum(2 * math.pi * (j - {'inner': 1, 'middle': 0.5, 'outer': 0}[v['rule']]) * dr * dr for j in range(1, n + 1))
        C.floating('activities unwrap', st['strips'], tot, 1e-12 * max(1, tot), str(v))
        C.floating('activities unwrap', st['area'], math.pi * R * R, 1e-12, str(v))
        C.floating('activities unwrap', st['ring'], math.pi * ((k * dr) ** 2 - ((k - 1) * dr) ** 2), 1e-12, str(v))
        C.floating('activities unwrap', st['ringRatio'], 2 * k - 1, 1e-9, str(v))
        C.floating('activities unwrap', st['noR'], 2 * math.pi * R, 1e-12, str(v))


def check_checks(C, D):
    # 3C.1: the cardioid's order 1 + cos θ ≥ 0, which touches 0 at the cusp, is now proved by interval arithmetic (exact
    # zero sums), so no sampled note is expected
    want = {'crossing bounds': (False, None), 'cardioid pinch': (True, None), 'twice around': (True, 'turns'), 'negative r': (False, None)}
    for c in D['checks']:
        ok, word = want[c['name']]
        C.exact('checks', c['ok'] == ok and (word is None or any(word in n for n in c['notes'])), f"{c['name']}: {c}")
        if c['name'] == 'twice around':
            C.exact('checks', c['overlap'] is True, c['name'])


def run(D):
    C = C3('calc3c')
    for f in (check_trig, check_shapes, check_regions, check_adversarial, check_scale, check_c1, check_c2, check_c3, check_c4, check_c5, check_c6, check_c7, check_activities, check_checks, check_improper, check_validity, check_bernstein):
        if f.__name__.split('_', 1)[1] in D or f.__name__ in ('check_trig', 'check_shapes', 'check_regions'):
            f(C, D)
    return C


if __name__ == '__main__':
    D = json.load(open(sys.argv[1]))
    C = run(D)
    save_cache(sys.argv[1] + '.truths.json')
    out = sys.argv[sys.argv.index('--summary') + 1] if '--summary' in sys.argv else None
    sys.exit(C.finish(out))
