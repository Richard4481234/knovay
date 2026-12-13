"""Independent check of the Calculo 3D engine (Milestone 3A.0) with SymPy and mpmath.

Usage: python -I tools/verify/calc3a0_check.py /tmp/calc3a0.json [--summary out.json]

Nothing here shares code with the engine (assets/kv/calc/). For each exported case:
  simplification  the engine's simplified form equals the typed expression wherever the typed one is defined
  domains         wherever the engine says an expression is defined, it is (soundness, a failure otherwise); where
                  it is defined but the engine excludes it, that is counted as a conservative exclusion
  derivatives     the engine's derivative equals SymPy's
  values          exact values equal SymPy's exact values; undefined and indeterminate points really are
  quadrature      the engine's error estimate covers its actual error (against mpmath at 40 digits)
  power integrals the exact results and divergence agree with SymPy's integrate
  curves          speed, curvature and torsion at exact parameters equal SymPy's; no value where they do not exist
  lengths         quadrature within its estimate of mpmath's length; the polygon bound below it
  geometry        what is drawn (calc3a0_geometry.py): surface triangles, contour segments and curve chords lie
                  inside the domain of the expression as typed, decided by mpmath's interval arithmetic; cells
                  called excluded meet the excluded set; contour vertices are on their level curves, or certified
                  by a sign change within 2e-12 along their grid edge
Comparisons are exact (simplify(a - b) == 0) where SymPy can decide; otherwise they are made numerically at 40
digits and counted separately as "symbolic undecided, checked numerically".
"""
import json
import random
import sys

import mpmath
import sympy as sp
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, convert_xor

sys.path.insert(0, __import__('os').path.dirname(__file__))
from kvcheck import Checker  # noqa: E402
import calc3a0_geometry as G  # noqa: E402

mpmath.mp.dps = 40
x, y, t = sp.symbols('x y t', real=True)


def _log10(u, evaluate=True):
    return sp.log(u, evaluate=evaluate) / sp.log(10)


def _cbrt(u, evaluate=True):
    return sp.real_root(u, 3)


LOCAL = {'x': x, 'y': y, 't': t, 'ln': sp.log, 'log': _log10, 'e': sp.E, 'pi': sp.pi, 'abs': sp.Abs,
         'asin': sp.asin, 'acos': sp.acos, 'atan': sp.atan, 'exp': sp.exp, 'sqrt': sp.sqrt, 'sin': sp.sin, 'cos': sp.cos,
         'tan': sp.tan, 'cbrt': _cbrt}
TR = standard_transformations + (convert_xor,)


def P(s, evaluate=True):
    # The engine writes powers with rational exponents such as (−8)^(1/3) meaning the REAL root (odd denominators).
    e = parse_expr(s, local_dict=LOCAL, transformations=TR, evaluate=evaluate)
    return e


def real_pow(e):
    """Replace b**(p/q) with odd q by the real root, as the engine defines it (SymPy's principal root is complex)."""
    def f(n):
        if n.is_Pow and n.exp.is_Rational and not n.exp.is_Integer and n.exp.q % 2 == 1:
            return sp.real_root(n.base, n.exp.q) ** n.exp.p
        return n
    return e.replace(lambda n: n.is_Pow and n.exp.is_Rational and not n.exp.is_Integer and n.exp.q % 2 == 1, f)


def same(a, b):
    """True if a − b simplifies to 0; None if SymPy cannot decide."""
    try:
        d = sp.simplify(a - b)
        if d == 0:
            return True
        d2 = sp.nsimplify(d) if d.free_symbols == set() else d
        if d2 == 0:
            return True
        return None
    except Exception:
        return None


def mp_eval(e, subs):
    """Evaluate e at subs with mpmath at 40 digits: a real mpf, or None where undefined (division by zero, logarithm of
    0, a complex value, infinity)."""
    try:
        v = sp.N(e.subs(subs), 40)
        if v.has(sp.zoo, sp.oo, -sp.oo, sp.nan) or not v.is_number:
            return None
        if v.is_real is False or abs(sp.im(v)) > 1e-30:
            return None
        return mpmath.mpf(str(sp.re(v)))
    except (ZeroDivisionError, ValueError, TypeError):
        return None


def defined_unevaluated(src, subs):
    """Is the typed expression defined at subs? Evaluated step by step without SymPy's automatic simplification (which
    would turn x**2/x into x and hide the hole at 0)."""
    e = P(src, evaluate=False)
    def walk(n):
        if n.is_Atom:
            return n.subs(subs)
        args = [walk(a) for a in n.args]
        if any(a is None for a in args):
            return None
        if n.is_Pow and args[0] == 0 and (args[1].is_negative or args[1] == 0):
            return None
        if isinstance(n, sp.log) and (args[0].is_nonpositive):
            return None
        if n.func in (sp.asin, sp.acos) and args[0].is_real and abs(args[0]) > 1:
            return None
        if isinstance(n, sp.tan) and sp.simplify(sp.cos(args[0])) == 0:
            return None
        if n.is_Pow and args[1].is_Rational and args[1].q % 2 == 0 and args[0].is_negative:
            return None
        if n.is_Pow and not args[1].is_Rational and args[1].free_symbols == set() and args[0].is_nonpositive and args[0] != sp.E:
            return None
        try:
            if n.is_Pow and args[1].is_Rational and not args[1].is_Integer and args[1].q % 2 == 1:
                r = sp.real_root(args[0], args[1].q) ** args[1].p   # the real odd root, as the engine defines it
            else:
                r = n.func(*args)
        except (ZeroDivisionError, ValueError):
            return None
        if r.has(sp.zoo, sp.nan, sp.oo, -sp.oo) or r.is_real is False:
            return None
        return r
    r = walk(e)
    return r is not None and mp_eval(r, {}) is not None


def holds(c, subs):
    v = sp.simplify(P(c['expr']).subs(subs))
    rel = c['rel']
    try:
        if rel == '>0':
            return bool(v > 0)
        if rel == '>=0':
            return bool(v >= 0)
        if rel == '!=0':
            return bool(v != 0) if v.is_number and sp.simplify(v) != 0 else False
        if rel == '[-1,1]':
            return bool(sp.Abs(v) <= 1)
    except TypeError:
        fv = mp_eval(v, {})
        return None if fv is None else ({'>0': fv > 0, '>=0': fv >= 0, '!=0': fv != 0, '[-1,1]': abs(fv) <= 1}[rel])
    return False


def singular_points(src, limit=8):
    """Points where something in the typed expression is exactly at the edge of its domain: a denominator, a logarithm's
    argument or an even root's argument equal to 0. Found by SymPy from the expression as typed (not from the engine),
    for polynomial pieces, at a few fixed values of y (or x). Random points almost never land on these sets."""
    e = P(src, evaluate=False)
    loci = []
    for n in sp.preorder_traversal(e):
        if n.is_Pow and n.exp.is_number and (n.exp.is_negative or (n.exp.is_Rational and n.exp.q % 2 == 0)):
            loci.append(n.base)
        elif isinstance(n, sp.log):
            loci.append(n.args[0])
    pts = []
    for g in loci:
        g = sp.simplify(g)
        if not g.free_symbols or not g.is_polynomial(x, y):
            continue
        for var, other in ((x, y), (y, x)):
            if var not in g.free_symbols:
                continue
            for val in (sp.Integer(-1), sp.Rational(1, 2), sp.Integer(2)):
                try:
                    sols = sp.solve(sp.Eq(g.subs(other, val), 0), var)
                except Exception:
                    continue
                for s0 in sols[:2]:
                    if s0.is_real and s0.is_number:
                        pts.append({var: s0, other: val})
            if len(pts) >= limit:
                return pts[:limit]
    return pts[:limit]


def rpt(p):
    return {x: P(p['x']), y: P(p['y'])}


def check_exprs(C, data):
    rnd = random.Random(20261212)
    for item in data['exprs']:
        if 'refused' in item:
            C.skip('expressions', 'refused by the engine with a message (not an error)')
            continue
        src = real_pow(P(item['src']))
        simp = real_pow(P(item['simplified']))
        ok = same(src, simp)
        if ok is None:
            for _ in range(3):
                pt = {x: sp.Rational(rnd.randint(-30, 30), rnd.randint(1, 7)), y: sp.Rational(rnd.randint(-30, 30), rnd.randint(1, 7))}
                a, b = mp_eval(src, pt), mp_eval(simp, pt)
                if a is not None and b is not None:
                    C.floating('simplification (symbolic undecided, checked numerically)', float(b), float(a), 1e-25 * max(1, abs(float(a))), item['src'])
        else:
            C.exact('simplification', ok, item['src'])
        # domain soundness at random rational points, and on the sets where the typed expression's denominators,
        # logarithm arguments and even-root arguments vanish
        rpts = [{x: sp.Rational(rnd.randint(-40, 40), rnd.randint(1, 5)), y: sp.Rational(rnd.randint(-40, 40), rnd.randint(1, 5))} for _ in range(6)]
        for pt in rpts + singular_points(item['src']):
            hs = [holds(c, pt) for c in item['conditions']]
            if any(h is None for h in hs):
                C.skip('domains', 'a condition could not be decided at the sample point')
                continue
            engine = all(hs)
            real = defined_unevaluated(item['src'], pt)
            if engine:
                C.exact('domains: defined where the engine says so', real, f"{item['src']} at {pt}")
            elif real:
                C.skip('domains', 'conservative exclusion: defined there, but outside the engine’s stated domain')
        for v, sym in (('x', x), ('y', y)):
            d = item['d'][v]
            if 'refused' in d:
                C.skip('derivatives', 'refused by the engine (size limit)')
                continue
            ref = sp.diff(src, sym)
            got = real_pow(P(d['expr']))
            ok = same(got, ref)
            if ok is None:
                n = 0
                for _ in range(8):
                    pt = {x: sp.Rational(rnd.randint(-30, 30), rnd.randint(1, 7)), y: sp.Rational(rnd.randint(-30, 30), rnd.randint(1, 7))}
                    if not all(holds(c, pt) for c in d['conditions']):
                        continue
                    a, b = mp_eval(ref, pt), mp_eval(got, pt)
                    if a is not None and b is not None:
                        n += 1
                        C.floating('derivatives (symbolic undecided, checked numerically)', float(b), float(a), 1e-20 * max(1, abs(float(a))), f"d/d{v} {item['src']}")
                if n == 0:
                    C.skip('derivatives', 'symbolic undecided and no sample point inside the domain')
            else:
                C.exact('derivatives', ok, f"d/d{v} {item['src']}: {d['expr']}")


def check_values(C, data):
    for v in data['values']:
        pt, r = rpt(v['point']), v['f']
        src = real_pow(P(v['src']))
        if r['kind'] == 'exact':
            ref = src.subs(pt)
            got = real_pow(P(r['text']))
            ok = same(got, ref)
            if ok is None:
                a, b = mp_eval(ref, {}), mp_eval(got, {})
                if a is None or b is None:
                    C.skip('values', 'reference not evaluable numerically')
                else:
                    C.floating('exact values (symbolic undecided, checked numerically)', float(b), float(a), 1e-25 * max(1, abs(float(a))), v['src'])
            else:
                C.exact('exact values', ok, f"{v['src']} at {v['point']}: {r['text']}")
        elif r['kind'] in ('undefined', 'indeterminate'):
            C.exact(f"{r['kind']} points really are undefined", not defined_unevaluated(v['src'], pt), f"{v['src']} at {v['point']}")
            if r['kind'] == 'indeterminate' and r['form'] == '0/0':
                # numerator and denominator as typed (sp.together would cancel x²/x to x and hide the 0/0)
                e = P(v['src'], evaluate=False)
                fs = e.args if e.is_Mul else (e,)
                den = sp.Mul(*[f.base ** (-f.exp) for f in fs if f.is_Pow and f.exp.is_number and f.exp.is_negative])
                num = sp.Mul(*[f for f in fs if not (f.is_Pow and f.exp.is_number and f.exp.is_negative)])
                C.exact('indeterminate 0/0: numerator and denominator both vanish', sp.simplify(num.subs(pt)) == 0 and sp.simplify(den.subs(pt)) == 0, v['src'])
        else:
            C.skip('values', f"kind {r['kind']} at an exact point")


def check_quads(C, data):
    for q in data['quads']:
        f = sp.lambdify(x, real_pow(P(q['src'])), modules='mpmath')
        A, B = mpmath.mpf(str(sp.N(P(q['a']), 40))), mpmath.mpf(str(sp.N(P(q['b']), 40)))
        pts = sorted([mpmath.mpf(p) for p in q.get('refPoints', [])], reverse=A > B)
        ref = mpmath.quad(f, [A, *pts, B])   # oriented, like the engine; breakpoints only for the reference
        r = q['r']
        name = f"{q['src']} from {q['a']} to {q['b']}"
        if A == B:
            C.exact('quadrature: equal endpoints give exactly 0', r['kind'] == 'exact' and r['value'] == 0, name)
            continue
        if r['kind'] != 'approx':
            C.skip('quadrature', f"engine returned {r['kind']}")
            continue
        err = abs(float(ref) - r['value'])
        C.exact('quadrature: the estimate covers the actual error', err <= max(r['err']['value'], 1e-14 * max(1, abs(float(ref)))), f"{name}: actual {err:.3g}, estimate {r['err']['value']:.3g}")
        if r.get('enclosure'):
            lo, hi = r['enclosure']
            C.exact('quadrature: the interval enclosure contains the integral (a bound)', lo <= ref <= hi, f"{name}: [{lo}, {hi}] and {mpmath.nstr(ref, 15)}")
        if abs(ref) > mpmath.mpf('1e-30'):
            C.exact('quadrature: the sign follows the orientation', (r['value'] > 0) == (ref > 0), name)
    for L in data.get('quadLimits', []):
        f = sp.lambdify(x, real_pow(P(L['src'])), modules='mpmath')
        ref = mpmath.quad(f, [0, mpmath.mpf('0.12345'), 1])
        r = L['r']
        missed = abs(float(ref) - r['value']) > r['err']['value']
        # Not a failure of the engine: finite sampling can miss a feature. What is checked is that the result says so:
        # its samples are further apart than the feature is wide.
        C.exact('quadrature: a sampled estimate that missed a feature reports a sample gap wider than the feature',
                (not missed) or (r['gap'] is not None and r['gap'] > L['width']), f"{L['name']}: gap {r['gap']}")
        C.note(f"quadrature limit shown: {L['name']}: ≈ {r['value']:.3g}, estimated error {r['err']['value']:.2g}, "
               f"{r['evaluations']} evaluations, samples up to {r['gap']:.3g} apart; the integral is {mpmath.nstr(ref, 12)}")
    for p in data['powers']:
        e = sp.Rational(p['p'])
        a, b = sp.Rational(p['a']), sp.Rational(p['b'])
        r = p['r']
        name = f"x^({p['p']}) from {p['a']} to {p['b']}"
        sign = 1
        if a > b:
            a, b, sign = b, a, -1   # oriented: the reference for [b, a] with the sign changed
        if a == b:
            defined = not ((a == 0 and e <= 0) or (a < 0 and not e.is_integer and e.q % 2 == 0))
            C.exact('power integrals: equal endpoints', (r['kind'] == 'exact' and r['value'] == 0) if defined else r['kind'] == 'undefined', name)
            continue
        if e < 0 and not e.is_integer and e.q % 2 == 0 and a < 0:
            C.exact('power integrals: not real for negative x', r['kind'] == 'undefined', name)
            continue
        # SymPy's integral of the real power, piece by piece around 0 (it does not know odd roots of negatives)
        def piece(lo, hi):
            if lo >= 0:
                return sp.integrate(x ** e, (x, lo, hi))
            s = 1 if e.p % 2 == 0 else -1   # x^(p/q), q odd: (−u)^(p/q) = ±u^(p/q)
            return s * sp.integrate(x ** e, (x, -hi, -lo)) if hi <= 0 else None
        ref = piece(a, b) if (a >= 0 or b <= 0) else (piece(a, sp.Integer(0)) + piece(sp.Integer(0), b))
        diverges = ref is None or ref.has(sp.oo, -sp.oo, sp.zoo, sp.nan)
        if diverges:
            C.exact('power integrals: divergence', r['kind'] == 'divergent', name)
        else:
            C.exact('power integrals: exact value (oriented)', r['kind'] == 'exact' and same(real_pow(P(r['text'])), sign * ref) is True, name)


def curve_refs(comps, tv):
    r = sp.Matrix([real_pow(P(c)) for c in comps])
    d1, d2, d3 = r.diff(t), r.diff(t, 2), r.diff(t, 3)
    at = {t: tv}
    v, a, j = d1.subs(at), d2.subs(at), d3.subs(at)
    if any(m.has(sp.zoo, sp.nan, sp.oo, -sp.oo) for m in (r.subs(at), v, a, j)):
        return None, None, None   # the curve or its derivatives are undefined at this t: nothing exists there
    vv = sp.simplify(v.dot(v))
    cr = v.cross(a)
    cc = sp.simplify(cr.dot(cr))
    speed = sp.sqrt(vv)
    kappa = None if vv == 0 else sp.sqrt(cc) / vv ** sp.Rational(3, 2)
    tau = None if cc == 0 else sp.simplify(cr.dot(j)) / cc
    return speed, kappa, tau


def check_curves(C, data):
    for c in data['curves']:
        tv = P(c['t'])
        try:
            speed, kappa, tau = curve_refs(c['comps'], tv)
        except Exception as e:  # pragma: no cover
            C.skip('curves', f'SymPy could not compute the reference ({type(e).__name__})')
            continue
        for name, ref in (('speed', speed), ('kappa', kappa), ('tau', tau)):
            r = c[name]
            if ref is None and name == 'speed':
                C.exact('curves: no speed where the curve is undefined', r['kind'] == 'undefined', f"{c['comps']} at t = {c['t']}")
                continue
            if ref is None:
                C.exact(f'curves: no {name} where it does not exist', r['kind'] == 'undefined', f"{c['comps']} at t = {c['t']}")
                continue
            if r['kind'] != 'exact':
                C.exact(f'curves: {name} exact where it exists', False, f"{c['comps']} at t = {c['t']}: {r['kind']}")
                continue
            got = real_pow(P(r['text']))
            ok = same(got, ref)
            if ok is None:
                C.floating(f'curves: {name} (symbolic undecided, checked numerically)', float(mp_eval(got, {})), float(mp_eval(ref, {})), 1e-25, f"{c['comps']} at {c['t']}")
            else:
                C.exact(f'curves: {name}', ok, f"{c['comps']} at t = {c['t']}: {r['text']}")
    for L in data['lengths']:
        r = sp.Matrix([real_pow(P(c)) for c in L['comps']])
        sp_speed = sp.sqrt(sum(d ** 2 for d in r.diff(t)))
        f = sp.lambdify(t, sp_speed, modules='mpmath')
        ref = mpmath.quad(f, [mpmath.mpf(L['a']), mpmath.mpf(L['b'])])
        res = L['r']
        C.exact('lengths: quadrature within its estimate', res['kind'] == 'approx' and abs(res['value'] - float(ref)) <= max(res['err']['value'], 1e-14 * float(ref)), f"{L['comps']}")
        C.exact('lengths: the inscribed polygon is a lower bound', L['lower'] is not None and L['lower'] <= float(ref) * (1 + 1e-15), f"{L['comps']}")


def line_sides(src, var, other, pt):
    """The domain of the expression as typed, on the line through pt along var, by SymPy's solveset. Returns
    ({+1: inside?, -1: inside?}, isolated?) where inside means a one-sided interval of length 10^-6 lies in the domain,
    or (None, False) if solveset does not decide."""
    try:
        D = sp.S.Reals
        for rel, h in G.typed_conditions(src):
            h = h.subs({G.x: x, G.y: y}).subs(other, pt[other])
            if rel == '>=0':
                S_ = sp.solveset(h >= 0, var, sp.S.Reals)
            elif rel == '>0':
                S_ = sp.solveset(h > 0, var, sp.S.Reals)
            elif rel == '!=0':
                S_ = sp.Complement(sp.S.Reals, sp.solveset(sp.Eq(h, 0), var, sp.S.Reals))
            else:
                S_ = sp.Intersection(sp.solveset(h >= -1, var, sp.S.Reals), sp.solveset(h <= 1, var, sp.S.Reals))
            if isinstance(S_, sp.ConditionSet):
                return None, False
            D = sp.Intersection(D, S_)
        x0, d = pt[var], sp.Rational(1, 10 ** 6)
        inside = {1: sp.Interval.Lopen(x0, x0 + d).is_subset(D), -1: sp.Interval.Ropen(x0 - d, x0).is_subset(D)}
        empty = {1: sp.Intersection(sp.Interval.Lopen(x0, x0 + d), D) == sp.S.EmptySet, -1: sp.Intersection(sp.Interval.Ropen(x0 - d, x0), D) == sp.S.EmptySet}
        if any(v is None for v in inside.values()):
            return None, False
        return {s: bool(inside[s]) for s in (1, -1)}, bool(empty[1] and empty[-1] and x0 in D)
    except Exception:   # pragma: no cover
        return None, False


def check_derivative_existence(C, data):
    """From the definition: the one-sided limits of the difference quotient, taken by SymPy only on sides where the
    expression as typed is defined (a point 10^-9 away, by defined_unevaluated). The engine's answer must agree:
    exists (both sides, equal finite limits, equal to its value), one-sided (one side in the domain, finite limit equal
    to its value), nonexistent (limits differ or are infinite), function-undefined (not defined at the point). Its
    "not decided" answers make no claim; they are counted separately, with SymPy's verdict as information."""
    h = sp.Symbol('h', positive=True)
    for d in data.get('derivExist', []):
        pt = {x: P(d['point']['x']), y: P(d['point']['y'])}
        var = x if d['v'] == 'x' else y
        other = y if var is x else x
        name = f"d/d{d['v']} {d['src']} at ({d['point']['x']}, {d['point']['y']})"
        if not defined_unevaluated(d['src'], pt):
            C.exact('derivative existence: function undefined', d['existence'] == 'function-undefined', name)
            continue
        g = real_pow(P(d['src'])).subs(other, pt[other])
        x0, f0 = pt[var], real_pow(P(d['src'])).subs(pt)
        tiny = sp.Rational(1, 10 ** 9)
        # which sides of x0 on the line lie in the domain: exactly, by solveset on the conditions of the expression as
        # typed (restricted to the line); by sampling 10^-9 away only if that fails
        sides, isolated = line_sides(d['src'], var, other, pt)
        if sides is None:
            sides = {s: defined_unevaluated(d['src'], {**pt, var: x0 + s * tiny}) for s in (1, -1)}
        if isolated:
            C.exact('derivative existence: isolated point of the domain on the line (no derivative)', d['existence'] == 'nonexistent', name)
            continue
        lims = {}
        try:
            for s, ok in sides.items():
                if ok:
                    lims[s] = sp.limit((g.subs(var, x0 + s * h) - f0) / (s * h), h, 0)
        except Exception as e:  # pragma: no cover
            C.skip('derivative existence', f'SymPy could not take the limit ({type(e).__name__})')
            continue
        if any(isinstance(L, sp.Limit) or L.has(sp.nan) for L in lims.values()):
            C.skip('derivative existence', 'SymPy did not decide the limit')
            continue
        finite = {s: L.is_finite for s, L in lims.items()}
        if len(lims) == 2:
            ref = 'exists' if all(finite.values()) and sp.simplify(lims[1] - lims[-1]) == 0 else 'nonexistent'
        elif len(lims) == 1:
            ref = 'one-sided' if all(finite.values()) else 'nonexistent'
        else:
            ref = 'unknown'
        value = lims.get(1, lims.get(-1))
        e = d['existence']
        if e == 'unresolved':
            C.skip('derivative existence', f'not decided by the engine (from the definition: {ref})')
        elif e in ('exists', 'one-sided'):
            if d['kind'] == 'exact':
                C.exact(f'derivative existence: {e}, exact value', ref == e and same(real_pow(P(d['text'])), value) is True, f"{name}: engine {d['text']}, definition {ref} {value}")
            else:
                C.exact(f'derivative existence: {e}, approximate value', ref == e and abs(float(value) - d['value']) <= max(d['err']['value'] if d['err'] else 0, 1e-12), name)
        else:
            C.exact(f'derivative existence: {e}', ref == e, f'{name}: engine {e}, definition {ref} {lims}')


def run(data):
    C = Checker('Calculo 3D engine (Milestone 3A.0), independent check with SymPy and mpmath')
    check_exprs(C, data)
    check_values(C, data)
    check_quads(C, data)
    check_curves(C, data)
    G.run(C, data)   # surfaces, contours and curves as drawn: calc3a0_geometry.py
    check_derivative_existence(C, data)
    C.note(f"seed {data['seed']}; SymPy {sp.__version__}, mpmath {mpmath.__version__}")
    return C


if __name__ == '__main__':
    data = json.load(open(sys.argv[1]))
    summary = sys.argv[sys.argv.index('--summary') + 1] if '--summary' in sys.argv else None
    sys.exit(run(data).finish(summary))
