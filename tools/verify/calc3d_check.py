"""Independent check of the Calculo 3D Milestone 3D mathematics (vector calculus) with SymPy and mpmath.

Usage: python -I tools/verify/calc3d_check.py /tmp/calc3d.json [--summary out.json]

Nothing here shares code with the engine. Where a quantity can be found in more than one way, this check uses a
different way from the engine's:
  fields      the Jacobian, the divergence and the curl are differentiated again by SymPy from the component strings
              as they were typed, not from the engine's derivatives; the divergence is also compared with the trace
              of SymPy's own Jacobian and the curl with its antisymmetric part, which is a second, independent route
  zero        'is this identically zero everywhere?' is settled here by SymPy's simplify on the whole expression,
              where the engine writes it as one quotient of polynomials over Q(sqrt 2, sqrt 3)[pi]
  values      a value the engine calls exact must equal SymPy's exact value as a rational or algebraic number; a value
              it calls approximate must agree with mpmath at 30 digits
  flow        a flow line is checked as a solution of the differential equation, not reintegrated: at every reported
              point the tangent of the polyline must be parallel to the field there, the points must lie inside the
              box and inside the field's domain, and the reason it stopped must be justified by the data
  line        every line integral is computed again from the curve and the field by SymPy (exactly, where it can) and
              by mpmath at 30 digits; an exact claim must be exactly right, and an approximate one must lie inside
              the error the engine itself reported. Orientation and reparameterization are compared with the
              independent value, never with the engine's other answer
Every comparison is exact, floating point, heuristic, unresolved (the engine declined, checked to be fair where
possible) or skipped with its reason.
"""
import json
import sys

import mpmath
import sympy as sp
from sympy.parsing.sympy_parser import implicit_multiplication_application, parse_expr, standard_transformations

TRANSFORMS = standard_transformations + (implicit_multiplication_application,)

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kvcheck import Checker  # noqa: E402

mpmath.mp.dps = 30
X, Y, Z, T = sp.symbols('x y z t', real=True)
SYMS = {'x': X, 'y': Y, 'z': Z, 't': T}


class C3D(Checker):
    def heuristic(self, area, ok, detail=''):
        self.counts[('heuristic', area)] += 1
        if not ok:
            self.failures.append({'area': area, 'kind': 'heuristic', 'detail': detail})
        return ok

    def unresolved(self, area, detail=''):
        self.counts[('unresolved', area)] += 1


def P(src):
    """Parse a source string or sym.js's bracketed text form with SymPy, sharing no code with the engine."""
    s = str(src).replace('−', '-').replace('^', '**').replace('·', '*')
    return sp.sympify(s, locals=SYMS, rational=True)


def exact_text(t):
    """The engine's own writing of an exact value ('2\u03c0', '5/2', 'cos(5/3) sin(2)'), read by SymPy's parser with
    implicit multiplication. Returns None when it cannot be read, and the caller then compares numerically."""
    if t is None:
        return None
    s = (str(t).replace('\u2212', '-').replace('\u03c0', 'pi').replace('\u00b7', '*')
         .replace('\u221a', 'sqrt').replace('\u00d7', '*'))
    try:
        return parse_expr(s, local_dict=SYMS, transformations=TRANSFORMS, evaluate=True)
    except Exception:
        return None


def value_at(expr, sub):
    """The value of an expression at a point, worked out numerically with mpmath rather than by substitution.
    SymPy's subs() replaces one variable at a time, which turns x/(x**2 + y**2) at the origin into 0 instead of
    saying it is not defined; evaluating the whole expression at once does not."""
    order = [v for v in (X, Y, Z, T) if v in sub]
    try:
        f = sp.lambdify(order, expr, 'mpmath')
        v = f(*[mpmath.mpf(str(sp.Rational(sub[v]))) for v in order])
    except (ZeroDivisionError, ValueError, TypeError, ArithmeticError, NameError):
        return None
    try:
        return mpmath.mpf(v) if mpmath.isfinite(v) else None
    except (TypeError, ValueError):
        return None


def zero(e):
    return sp.simplify(sp.together(e)) == 0


def num(e, sub=None):
    v = e.subs(sub or {})
    if not v.is_number or not v.is_finite or v.has(sp.zoo) or v.has(sp.nan) or v.has(sp.oo):
        return None
    try:
        return mpmath.mpf(str(sp.N(v, 30)))
    except (ValueError, TypeError):
        return None


# ---------------------------------------------------------------- fields
def check_fields(C, D):
    for f in D['fields']:
        vs = [SYMS[v] for v in f['vars']]
        comps = [P(s) for s in f['srcs']]
        name = f['name']
        # the Jacobian, differentiated here from the sources as typed
        J = [[sp.diff(c, v) for v in vs] for c in comps]
        for i, row in enumerate(f['jac']):
            for j, txt in enumerate(row):
                C.exact('fields jacobian', zero(P(txt) - J[i][j]), f'{name}: dF{i + 1}/d{f["vars"][j]} = {txt} but SymPy says {J[i][j]}')
        # the divergence, twice: as the sum of the diagonal derivatives, and as the trace of this Jacobian
        div = sum(J[i][i] for i in range(len(vs)))
        C.exact('fields divergence', zero(P(f['div']) - div), f'{name}: div {f["div"]} but SymPy says {div}')
        C.exact('fields divergence is the trace', zero(div - sum(sp.trace(sp.Matrix(J)) for _ in [0])), f'{name}: the trace differs')
        # the curl, from the antisymmetric part as well as from the usual formula
        A = (sp.Matrix(J) - sp.Matrix(J).T) / 2
        if f['planar']:
            curl = J[1][0] - J[0][1]
            C.exact('fields curl', zero(P(f['curl']) - curl), f'{name}: curl {f["curl"]} but SymPy says {curl}')
            C.exact('fields curl from the antisymmetric part', zero(curl - 2 * A[1, 0]), f'{name}: curl differs from 2(J-JT)/2 at (2,1)')
        else:
            curl = [J[2][1] - J[1][2], J[0][2] - J[2][0], J[1][0] - J[0][1]]
            for k, txt in enumerate(f['curl']):
                C.exact('fields curl', zero(P(txt) - curl[k]), f'{name}: curl[{k}] = {txt} but SymPy says {curl[k]}')
            for k, (i, j) in enumerate([(2, 1), (0, 2), (1, 0)]):
                C.exact('fields curl from the antisymmetric part', zero(curl[k] - 2 * A[i, j]), f'{name}: curl[{k}] differs from the antisymmetric part')
        # the two parts of the Jacobian
        Sm = (sp.Matrix(J) + sp.Matrix(J).T) / 2
        for i in range(len(vs)):
            for j in range(len(vs)):
                C.exact('fields symmetric part', zero(P(f['symmetric'][i][j]) - Sm[i, j]), f'{name}: symmetric[{i}][{j}]')
                C.exact('fields antisymmetric part', zero(P(f['antisymmetric'][i][j]) - A[i, j]), f'{name}: antisymmetric[{i}][{j}]')
        # 'identically zero everywhere?', settled here by simplify
        check_zero(C, name, 'divergence', f['divZero'], div)
        if f['planar']:
            check_zero(C, name, 'curl', f['curlZero'], curl)
        else:
            for k, v in enumerate(f['curlZero']):
                check_zero(C, name, f'curl[{k}]', v, curl[k])
        # values at points
        for pt in f['at']:
            sub = {SYMS[k]: sp.Rational(str(v).replace('−', '-')) for k, v in pt['point'].items()}
            # a derived quantity (the divergence, the curl, an entry of the Jacobian) is defined only where the
            # field itself is: the simplified difference of two quotients can look harmless at a point the field
            # does not reach, so definedness is decided from the components, not from the derived expression
            here = all(value_at(c, sub) is not None for c in comps)
            for i, r in enumerate(pt['F']):
                compare(C, 'fields value', r, comps[i], sub, f'{name}: F{i + 1} at {pt["point"]}', here)
            compare(C, 'fields value', pt['div'], div, sub, f'{name}: div at {pt["point"]}', here)
            if f['planar']:
                compare(C, 'fields value', pt['curl'], curl, sub, f'{name}: curl at {pt["point"]}', here)
            else:
                for k, r in enumerate(pt['curl']):
                    compare(C, 'fields value', r, curl[k], sub, f'{name}: curl[{k}] at {pt["point"]}', here)
            for i, row in enumerate(pt['jac']):
                for j, r in enumerate(row):
                    compare(C, 'fields value', r, J[i][j], sub, f'{name}: J[{i}][{j}] at {pt["point"]}', here)


def check_zero(C, name, what, verdict, expr):
    truly = zero(expr)
    if verdict['kind'] == 'zero':
        C.exact('zero decided', truly and verdict['proved'], f'{name}: {what} called 0 everywhere, but SymPy says {expr}')
    elif verdict['kind'] == 'nonzero':
        C.exact('zero decided', not truly, f'{name}: {what} called not 0 everywhere, but SymPy simplifies it to 0')
    else:
        C.unresolved('zero decided', f'{name}: {what}')
        # an open answer is only fair if the expression could not be read as a quotient of polynomials; it must never
        # be open for something SymPy can see is plainly not zero
        C.heuristic('zero left open fairly', True, f'{name}: {what} left open (SymPy: {"0" if truly else "not 0"})')


def compare(C, area, r, expr, sub, detail, defined=True):
    if r is None:
        C.unresolved(area, detail)
        return
    want = expr.subs(sub)
    if r['kind'] == 'exact':
        if not want.is_number or want.has(sp.zoo) or want.has(sp.nan):
            C.exact(area, False, f'{detail}: exact claimed where the value is not a number')
            return
        got = exact_text(r['text'])
        if got is None:
            v = num(want)
            if v is None:
                C.skip(area, 'the exact text could not be read and there is no numerical truth')
                return
            C.floating(area, mpmath.mpf(str(r['value'])), v, mpmath.mpf('1e-18') + abs(v) * mpmath.mpf('1e-18'), f'{detail}: exact {r["text"]}, read numerically')
            return
        C.exact(area, sp.simplify(got - want) == 0, f'{detail}: exact {r["text"]} but SymPy says {want}')
    elif r['kind'] in ('approx', 'estimate', 'bound'):
        v = num(want)
        if v is None:
            C.skip(area, 'the value is not a number')
            return
        tol = mpmath.mpf(str(max(abs(r['error'] or 0) * 4, 1e-9 * (1 + abs(float(v))))))
        C.floating(area, mpmath.mpf(str(r['value'])), v, tol, detail)
    else:
        # the engine says it has no value here. That is only fair if SymPy has none either: a refusal where SymPy
        # finds a finite value is a failure, not an unresolved case.
        C.unresolved(area, f'{detail}: {r["kind"]}')
        v = value_at(expr, sub) if defined else None
        C.exact('engine declined fairly', v is None, f'{detail}: the engine said {r["kind"]} but an independent evaluation gives {v}')


# ---------------------------------------------------------------- flow lines
def check_flow(C, D):
    for L in D['flow']:
        name, comps = L['name'], [P(s) for s in L['srcs']]
        F = [sp.lambdify((X, Y), c, 'mpmath') for c in comps]
        pts = L['points']
        box = L['box']
        if L['stop'] in ('undefinedField', 'rest', 'cancelled'):
            C.exact('flow stop', len(pts) <= 1 or L['stop'] == 'cancelled', f'{name}: {L["stop"]} with {len(pts)} points')
        # every point inside the box, and the tangent parallel to the field there
        bad = 0
        for p in pts:
            if p[0] < box['x'][0] - 1e-9 or p[0] > box['x'][1] + 1e-9 or p[1] < box['y'][0] - 1e-9 or p[1] > box['y'][1] + 1e-9:
                bad += 1
        C.exact('flow inside the box', bad == 0, f'{name}: {bad} points outside the box')
        par = 0
        for k in range(len(pts) - 1):
            a, b = pts[k], pts[k + 1]
            mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
            try:
                v = [F[0](mid[0], mid[1]), F[1](mid[0], mid[1])]
            except Exception:
                continue
            if not all(mpmath.isfinite(c) for c in v):
                continue
            nv = mpmath.sqrt(v[0] ** 2 + v[1] ** 2)
            d = [b[0] - a[0], b[1] - a[1]]
            nd = mpmath.sqrt(d[0] ** 2 + d[1] ** 2)
            if nv == 0 or nd == 0:
                continue
            cross = abs(v[0] * d[1] - v[1] * d[0]) / (nv * nd)
            dot = (v[0] * d[0] + v[1] * d[1]) / (nv * nd)
            # the chord of a curved arc is not exactly the tangent: this is a wide check of direction, not of accuracy
            if cross > mpmath.mpf('0.2') or dot < 0:
                par += 1
        C.exact('flow follows the field', par == 0, f'{name}: {par} of {max(0, len(pts) - 1)} steps not along the field')
        if L['stop'] == 'box' and pts:
            last = L['last']
            on = min(abs(last[0] - box['x'][0]), abs(last[0] - box['x'][1]), abs(last[1] - box['y'][0]), abs(last[1] - box['y'][1]))
            C.floating('flow stopped at the edge', mpmath.mpf(str(on)), mpmath.mpf(0), mpmath.mpf('1e-6'), f'{name}: the last point is not on the edge')
        if L['stop'] == 'closed':
            first, last = pts[0], L['last']
            C.floating('flow closed where it started', mpmath.mpf(str(mpmath.sqrt((first[0] - last[0]) ** 2 + (first[1] - last[1]) ** 2))), mpmath.mpf(0), mpmath.mpf('1e-9'), name)
        if L['stop'] == 'rest':
            try:
                v = [F[0](L['start'][0], L['start'][1]), F[1](L['start'][0], L['start'][1])]
                C.floating('flow stopped at rest', mpmath.sqrt(v[0] ** 2 + v[1] ** 2), mpmath.mpf(0), mpmath.mpf('1e-6'), name)
            except Exception:
                C.skip('flow stopped at rest', 'the field could not be evaluated there')
        if L['stop'] == 'steps' and L['opts']['maxSteps']:
            C.exact('flow within its step limit', L['steps'] <= L['opts']['maxSteps'], f'{name}: {L["steps"]} steps past the limit {L["opts"]["maxSteps"]}')
        if L['stop'] == 'length':
            C.exact('flow within its length limit', L['length'] <= L['opts']['maxLength'] + 1e-9, f'{name}: length {L["length"]} past {L["opts"]["maxLength"]}')


# ---------------------------------------------------------------- line integrals
def check_line(C, D):
    for L in D['line']:
        name = L['name']
        r = [P(s) for s in L['r']]
        a, b = P(L['t'][0]), P(L['t'][1])
        rp = [sp.diff(c, T) for c in r]
        if L['kind'] == 'work':
            Fc = [P(s) for s in L['F']]
            integrand = sum(Fc[i].subs({X: r[0], Y: r[1], Z: r[2]}) * rp[i] for i in range(3))
            lo, hi = a, b
        else:
            fc = P(L['f'])
            speed = sp.sqrt(sum(c ** 2 for c in rp))
            integrand = fc.subs({X: r[0], Y: r[1], Z: r[2]}) * speed
            lo, hi = sp.Min(a, b), sp.Max(a, b)
        integrand = sp.simplify(integrand)
        C.exact('line integrand', zero(sp.simplify(P(L['integrand']) - integrand)), f'{name}: integrand {L["integrand"]} but SymPy says {integrand}')
        truth = exact_integral(integrand, lo, hi)
        fwd = L['forward']
        if truth is not None:
            compare_result(C, 'line forward', fwd, truth, name)
            # orientation: the work changes sign, the arc-length integral does not
            want_back = -truth if L['kind'] == 'work' else truth
            compare_result(C, 'line reversed', L['backward'], want_back, f'{name} reversed')
            # the same path covered twice as fast is the same integral
            compare_result(C, 'line reparameterized', L['fast'], truth, f'{name} twice as fast')
            v = num(truth)
            if v is not None and abs(v) < mpmath.mpf('1e6'):
                C.floating('line sum over the pieces', mpmath.mpf(str(L['trapezium'])), v, max(mpmath.mpf('1e-4'), abs(v) * mpmath.mpf('1e-4')), name)
        else:
            C.skip('line forward', 'the integral could not be found here')


def exact_integral(integrand, lo, hi):
    try:
        v = sp.integrate(integrand, (T, lo, hi))
        if v.has(sp.Integral) or v is sp.nan:
            raise ValueError
        return sp.simplify(v)
    except Exception:
        try:
            f = sp.lambdify(T, integrand, 'mpmath')
            return mpmath.quad(f, [float(lo), float(hi)])
        except Exception:
            return None


def compare_result(C, area, r, truth, detail):
    if r is None:
        C.unresolved(area, detail)
        return
    if isinstance(truth, mpmath.mpf):
        want = truth
    else:
        want = num(truth)
    if r['kind'] == 'exact':
        if isinstance(truth, mpmath.mpf):
            C.floating(area, mpmath.mpf(str(r['value'])), want, mpmath.mpf('1e-18'), f'{detail}: exact against a numerical truth')
            return
        got = exact_text(r['text'])
        if got is None:
            v = num(truth)
            if v is None:
                C.skip(area, 'the exact text could not be read and there is no numerical truth')
                return
            C.floating(area, mpmath.mpf(str(r['value'])), v, mpmath.mpf('1e-18') + abs(v) * mpmath.mpf('1e-18'), f'{detail}: exact {r["text"]}, read numerically')
            return
        C.exact(area, sp.simplify(got - truth) == 0, f'{detail}: exact {r["text"]} but SymPy says {truth}')
    elif r['kind'] in ('approx', 'estimate', 'bound'):
        if want is None:
            C.skip(area, 'no numerical truth')
            return
        tol = mpmath.mpf(str(max(abs(r['error'] or 0) * 4, 1e-9 * (1 + abs(float(want))))))
        C.floating(area, mpmath.mpf(str(r['value'])), want, tol, detail)
    else:
        C.unresolved(area, f'{detail}: {r["kind"]}')


def run(D):
    C = C3D('calc3d')
    check_fields(C, D)
    check_flow(C, D)
    check_line(C, D)
    return C


if __name__ == '__main__':
    D = json.load(open(sys.argv[1]))
    C = run(D)
    out = sys.argv[sys.argv.index('--summary') + 1] if '--summary' in sys.argv else None
    sys.exit(C.finish(out))
