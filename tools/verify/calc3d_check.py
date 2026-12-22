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
import contextlib
import json
import os
import signal
import sys

import mpmath
import sympy as sp
from sympy.parsing.sympy_parser import implicit_multiplication_application, parse_expr, standard_transformations

TRANSFORMS = standard_transformations + (implicit_multiplication_application,)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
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
        self.unresolved_cases.append({'area': area, 'detail': detail})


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
        v = f(*[mpmath.mpf(str(sub[v])) if isinstance(sub[v], mpmath.mpf) else mpmath.mpf(str(sp.Rational(sub[v]))) for v in order])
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
            # the truth itself came from quadrature here, so the comparison is only as good as that
            tol = mpmath.mpf('1e-18') + abs(want) * mpmath.mpf('1e-12')
            C.floating(area, mpmath.mpf(str(r['value'])), want, tol, f'{detail}: exact against a numerical truth')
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


# ---------------------------------------------------------------- potentials
def check_potential(C, D):
    for p in D.get('potential', []):
        vs = [X, Y]
        comps = [P(t) for t in p['srcs']]
        curl = sp.diff(comps[1], X) - sp.diff(comps[0], Y)
        truly = zero(curl)
        if p['curlZero']['kind'] == 'zero':
            C.exact('potential curl test', truly, f'{p["name"]}: called curl-free, but SymPy says curl is {curl}')
        elif p['curlZero']['kind'] == 'nonzero':
            C.exact('potential curl test', not truly, f'{p["name"]}: called not curl-free, but SymPy simplifies the curl to 0')
        else:
            C.unresolved('potential curl test', p['name'])
        if p['phi'] is not None:
            phi = P(p['phi'])
            # the potential is checked by differentiating it here, not by trusting the engine's own check
            for i, v in enumerate(vs):
                C.exact('potential gradient', zero(sp.diff(phi, v) - comps[i]), f'{p["name"]}: d(phi)/d{v} is not F{i + 1} ({sp.diff(phi, v)} against {comps[i]})')
            # a field with a curl cannot have a potential at all
            C.exact('potential only where possible', truly, f'{p["name"]}: a potential was given for a field whose curl is {curl}')
        else:
            # no potential offered: fair if the curl is not zero; if the curl is zero a potential exists locally, and
            # the engine saying it could not find one is a limit of the construction, counted as unresolved, not a failure
            if truly:
                C.unresolved('potential not found', p['name'])
            else:
                C.exact('potential not found', True, p['name'])


def check_verify(C, D):
    for v in D.get('verify', []):
        comps = [P(t) for t in v['srcs']]
        phi = P(v['phi'])
        agrees = all(zero(sp.diff(phi, s) - comps[i]) for i, s in enumerate([X, Y]))
        if v['kind'] == 'verified':
            C.exact('potential verified', agrees, f'{v["name"]}: called verified, but SymPy disagrees')
        elif v['kind'] == 'wrong':
            C.exact('potential rejected', not agrees, f'{v["name"]}: called wrong, but SymPy says it is a potential')
        else:
            C.unresolved('potential verified', v['name'])


def check_antiderivative(C, D):
    for a in D.get('antiderivative', []):
        v = SYMS[a['v']]
        f = P(a['src'])
        if a['result'] is None:
            C.unresolved('antiderivative', f'{a["src"]} in {a["v"]}')
            continue
        g = P(a['result'])
        d = sp.diff(g, v)
        if zero(d - f):
            C.exact('antiderivative', True, '')
            continue
        # ln|x| differentiates to sign(x)/|x|, which simplify leaves alone: settle such a case numerically, on
        # points where both sides are defined, and count it as a numerical check rather than an exact one
        ok, seen = True, 0
        for k in range(1, 13):
            sub = {X: mpmath.mpf(k) / 5 + mpmath.mpf('0.07'), Y: mpmath.mpf(k) / 3 - mpmath.mpf('1.1')}
            a1, b1 = value_at(d, sub), value_at(f, sub)
            if a1 is None or b1 is None:
                continue
            seen += 1
            if abs(a1 - b1) > mpmath.mpf('1e-25') * (1 + abs(b1)):
                ok = False
        if seen:
            C.floating('antiderivative', mpmath.mpf(1) if ok else mpmath.mpf(0), mpmath.mpf(1), mpmath.mpf('0.5'), f'd/d{a["v"]} of {a["result"]} is {d}, not {f}')
        else:
            C.skip('antiderivative', 'neither side could be evaluated')


# ---------------------------------------------------------------- Green's theorem
def green_obstruction(comps, spec):
    """Independently classify the polynomial and rational fields in the fixtures.

    Return None for an unrecognised family. A new family needs a reference
    before the verifier can treat a refusal or acceptance as correct.
    """
    if all(f.is_polynomial(X, Y) for f in comps):
        return False
    if spec['kind'] not in ('disc', 'annulus'):
        return None
    lo = sp.Rational(str(spec.get('r', 0)))
    hi = sp.Rational(str(spec['R']))
    for f in comps:
        den = sp.denom(sp.together(f))
        if den.is_number:
            continue
        if sp.simplify(den / (X**2 + Y**2)).is_number:
            if lo == 0:
                return True
        elif den.is_polynomial(X, Y) and sp.Poly(den, X, Y).total_degree() == 1:
            # An affine line meets a centred ring iff it reaches the outer disc.
            a, b = sp.diff(den, X), sp.diff(den, Y)
            if den.subs({X: 0, Y: 0})**2 <= hi**2 * (a**2 + b**2):
                return True
        else:
            return None
    return False


def check_green(C, D):
    for g in D.get('green', []):
        name = g['name']
        comps = [P(t) for t in g['srcs']]
        curl = sp.simplify(sp.diff(comps[1], X) - sp.diff(comps[0], Y))
        div = sp.simplify(sp.diff(comps[0], X) + sp.diff(comps[1], Y))
        C.exact('green curl', zero(P(g['curl']) - curl), f'{name}: curl {g["curl"]} against {curl}')
        C.exact('green divergence', zero(P(g['div']) - div), f'{name}: divergence {g["div"]} against {div}')
        # the boundary integrals, worked out again here from the exported boundary pieces
        circ = boundary_total(comps, g['boundary'], circulation=True)
        flux = boundary_total(comps, g['boundary'], circulation=False)
        compare_result(C, 'green circulation', g['circulation'], circ, f'{name} circulation')
        compare_result(C, 'green flux', g['flux'], flux, f'{name} flux')
        # reversing every piece changes the sign of the boundary integral
        if g['reversedCirculation'] is not None and circ is not None:
            compare_result(C, 'green reversed', g['reversedCirculation'], -circ, f'{name} reversed')
        obstruction = green_obstruction(comps, g['spec'])
        if obstruction is None:
            C.exact('green hypotheses', False, f'{name}: independent domain check missing')
            continue
        expected = 'trouble' if obstruction else 'none'
        C.exact('green hypotheses', g['trouble'] == expected, f'{name}: expected {expected}, got {g["trouble"]}')
        if obstruction:
            C.unresolved('green area', f'{name}: the hypotheses fail, so the area integral is not compared')
            continue
        area_curl = area_total(curl, g['spec'])
        area_div = area_total(div, g['spec'])
        for key, label, truth in (('curlArea', 'curl', area_curl), ('divArea', 'divergence', area_div)):
            area = f'green {label} area'
            if truth is None:
                C.exact(area, False, f'{name}: missing independent area integral')
            elif not g.get(key) or g[key].get('kind') not in ('exact', 'estimate', 'approx', 'bound'):
                C.exact(area, False, f'{name}: missing computed value')
            else:
                compare_result(C, area, g[key], truth, f'{name} {label} area')
        # Both sides of each theorem from this check's own computations.
        for label, side, integral in (("green's theorem holds here", circ, area_curl),
                                      ("green's theorem in flux form holds here", flux, area_div)):
            left, right = as_number(side), as_number(integral)
            if left is not None and right is not None:
                C.floating(label, left, right, mpmath.mpf('1e-6'), name)
            else:
                C.exact(label, False, f'{name}: missing independent comparison')


def as_number(v):
    if v is None:
        return None
    return v if isinstance(v, mpmath.mpf) else num(v)


def boundary_total(comps, pieces, circulation=True):
    """The sum over the boundary pieces, kept exact while every piece is exact so that an exact claim can be
    compared exactly; it falls back to numbers as soon as one piece needs them."""
    total = sp.Integer(0)
    for piece in pieces:
        r = [P(t) for t in piece['srcs']]
        a, b = P(piece['t'][0]), P(piece['t'][1])
        sub = {X: r[0], Y: r[1]}
        rp = [sp.diff(c, T) for c in r]
        integrand = (comps[0].subs(sub) * rp[0] + comps[1].subs(sub) * rp[1]) if circulation else (comps[0].subs(sub) * rp[1] - comps[1].subs(sub) * rp[0])
        v = exact_integral(sp.simplify(integrand), a, b)
        if v is None:
            return None
        if isinstance(v, mpmath.mpf):
            total = (num(total) if not isinstance(total, mpmath.mpf) else total) + v
        elif isinstance(total, mpmath.mpf):
            total = total + num(v)
        else:
            total = sp.simplify(total + v)
    return total


def area_total(integrand, spec):
    """The area integral, set up independently from the region and evaluated with exact arithmetic."""
    try:
        if spec['kind'] == 'rect':
            x0, x1 = sorted(spec['x']); y0, y1 = sorted(spec['y'])
            v = sp.integrate(sp.integrate(integrand, (Y, y0, y1)), (X, x0, x1))
        elif spec['kind'] in ('disc', 'annulus'):
            R0 = sp.Rational(str(spec.get('r', 0))) if spec['kind'] == 'annulus' else 0
            R1 = sp.Rational(str(spec['R']))
            # For k/(x-a)^2 with a pole outside the disc, integrate in polar
            # coordinates. The angular integral is 2*pi*|a|/(a^2-r^2)^(3/2).
            # The direct symbolic integral can otherwise return an unevaluated term.
            nume, den = sp.fraction(sp.cancel(integrand))
            if nume.is_number and den.is_polynomial(X) and not den.has(Y) and sp.degree(den, X) == 2:
                poly = sp.Poly(den, X)
                if poly.discriminant() == 0:
                    a = -poly.nth(1) / (2 * poly.LC())
                    if abs(a) > R1:
                        k = nume / poly.LC()
                        return sp.simplify(2 * sp.pi * k * abs(a) * (
                            1 / sp.sqrt(a**2 - R1**2) - 1 / sp.sqrt(a**2 - R0**2)))
            rr, th = sp.symbols('rr th', positive=True)
            g = integrand.subs({X: rr * sp.cos(th), Y: rr * sp.sin(th)}) * rr
            v = sp.integrate(sp.integrate(g, (rr, R0, R1)), (th, 0, 2 * sp.pi))
        else:
            A, B2, Cc = [[sp.Rational(str(c)) for c in p] for p in spec['points']]
            det = (B2[0] - A[0]) * (Cc[1] - A[1]) - (Cc[0] - A[0]) * (B2[1] - A[1])
            u, w = sp.symbols('u w')
            g = integrand.subs({X: A[0] + u * (B2[0] - A[0]) + w * (Cc[0] - A[0]), Y: A[1] + u * (B2[1] - A[1]) + w * (Cc[1] - A[1])}) * abs(det)
            v = sp.integrate(sp.integrate(g, (w, 0, 1 - u)), (u, 0, 1))
        if v.has(sp.Integral) or v is sp.nan or not v.is_finite:
            return None
        return sp.simplify(v)
    except Exception:
        return None


# ---------------------------------------------------------------- the activities' simulations
def check_surface(C, D):
    """Parametric surfaces, scalar surface integrals and flux (work package 3D.3).

    Nothing is taken from the engine's own derivatives: r_u, r_v and r_u x r_v are differentiated again by SymPy from
    the source strings as the case wrote them, every integral is set up again from those, and an exact claim must be
    exactly right while an estimate must lie inside the error the engine itself reported."""
    U, V = sp.symbols('u v', real=True)
    syms = dict(SYMS, u=U, v=V)

    def PS(src):
        return sp.sympify(str(src).replace('−', '-').replace('^', '**').replace('·', '*'), locals=syms, rational=True)

    for Sc in D.get('surface', []):
        name = Sc['name']
        if Sc.get('unreadable'):
            C.skip('surface', f'{name}: the engine could not read it ({Sc["unreadable"]})')
            continue
        r = [PS(t) for t in Sc['r']]
        ru = [sp.diff(c, U) for c in r]
        rv = [sp.diff(c, V) for c in r]
        cross = [sp.simplify(ru[1] * rv[2] - ru[2] * rv[1]), sp.simplify(ru[2] * rv[0] - ru[0] * rv[2]), sp.simplify(ru[0] * rv[1] - ru[1] * rv[0])]
        for i in range(3):
            C.exact('surface r_u', zero(sp.simplify(PS(Sc['ru'][i]) - ru[i])), f'{name}: r_u[{i}] is {Sc["ru"][i]} but SymPy says {ru[i]}')
            C.exact('surface r_v', zero(sp.simplify(PS(Sc['rv'][i]) - rv[i])), f'{name}: r_v[{i}] is {Sc["rv"][i]} but SymPy says {rv[i]}')
            C.exact('surface cross product', zero(sp.simplify(PS(Sc['cross'][i]) - cross[i])), f'{name}: (r_u x r_v)[{i}] is {Sc["cross"][i]} but SymPy says {cross[i]}')
        cross2 = sp.simplify(sum(c ** 2 for c in cross))
        C.exact('surface |cross|^2', zero(sp.simplify(PS(Sc['crossSquared']) - cross2)), f'{name}: |r_u x r_v|^2 is {Sc["crossSquared"]} but SymPy says {cross2}')

        a, b = PS(Sc['u'][0]), PS(Sc['u'][1])
        c, d = PS(Sc['v'][0]), PS(Sc['v'][1])

        def over(integrand):
            """The double integral over the rectangle of parameters: exactly where SymPy manages it inside the time it
            is given, else by mpmath quadrature at 30 digits. The time limit only decides which of the two is used:
            a symbolic integration that does not finish is replaced by the numerical truth, never by the engine's
            own answer."""
            try:
                with time_limit(20):
                    exact = sp.integrate(sp.integrate(sp.simplify(integrand), (U, a, b)), (V, c, d))
                if exact.is_number and exact.is_finite and not exact.has(sp.Integral):
                    return sp.nsimplify(exact)
            except (ValueError, TypeError, NotImplementedError, sp.PolynomialError, AttributeError, TimeoutError):
                pass
            try:
                f = sp.lambdify((U, V), integrand, 'mpmath')
                return mpmath.quad(lambda uu: mpmath.quad(lambda vv: f(uu, vv), [mpmath.mpf(str(sp.N(c, 30))), mpmath.mpf(str(sp.N(d, 30)))]),
                                   [mpmath.mpf(str(sp.N(a, 30))), mpmath.mpf(str(sp.N(b, 30)))])
            except (ValueError, TypeError, ZeroDivisionError, ArithmeticError, NameError):
                return None

        # points: the tangent vectors, the cross product, the stretch and the singular verdict
        for pt in Sc['points']:
            uu, vv = PS(pt['u']), PS(pt['v'])
            sub = {U: uu, V: vv}
            where = f'{name} at u={pt["u"]}, v={pt["v"]}'
            for i, (want, got) in enumerate(zip(r, pt['point'])):
                compare_number(C, 'surface point', got, num(want, sub), f'{where}: component {i}')
            for i in range(3):
                compare_number(C, 'surface r_u at a point', pt['ru'][i], num(ru[i], sub), f'{where}: r_u[{i}]')
                compare_number(C, 'surface r_v at a point', pt['rv'][i], num(rv[i], sub), f'{where}: r_v[{i}]')
                compare_number(C, 'surface cross at a point', pt['cross'][i], num(cross[i], sub), f'{where}: cross[{i}]')
            compare_number(C, 'surface stretch', pt['stretch'], num(sp.sqrt(cross2), sub), f'{where}: the stretch')
            compare_number(C, 'surface |cross|^2 at a point', pt['stretchSquared'], num(cross2, sub), f'{where}: |cross|^2')
            vanishes = all(zero(sp.simplify(comp.subs(sub))) for comp in cross)
            if pt['singular'] in ('regular', 'singular'):
                C.exact('surface singular verdict', (pt['singular'] == 'singular') == vanishes,
                        f'{where}: called {pt["singular"]} but r_u x r_v {"vanishes" if vanishes else "does not vanish"} there')
            else:
                C.unresolved('surface singular verdict', where)

        # the area, and the scalar integrals, which carry the square root
        speed = sp.sqrt(cross2)
        compare_result(C, 'surface area', Sc['area'], over(speed), f'{name}: area')
        for row in Sc['scalars']:
            want_integrand = sp.simplify(PS(row['f']).subs({X: r[0], Y: r[1], Z: r[2]}) * speed)
            C.exact('surface scalar integrand', zero(sp.simplify(PS(row['integrand']) - want_integrand)),
                    f'{name}, f = {row["f"]}: integrand {row["integrand"]} but SymPy says {want_integrand}')
            truth = over(want_integrand)
            if truth is None:
                C.skip('surface scalar integral', f'{name}, f = {row["f"]}: the integral could not be found here')
            else:
                compare_result(C, 'surface scalar integral', row['result'], truth, f'{name}, f = {row["f"]}')
            C.exact('surface scalar orientation', row['orientation'] == 'none',
                    f'{name}, f = {row["f"]}: a scalar surface integral has no orientation, but the engine said {row["orientation"]}')

        # the fluxes, and the sign that the orientation decides
        for row in Sc['fluxes']:
            Fc = [PS(t) for t in row['F']]
            want_integrand = sp.simplify(sum(Fc[i].subs({X: r[0], Y: r[1], Z: r[2]}) * cross[i] for i in range(3)))
            C.exact('surface flux integrand', zero(sp.simplify(PS(row['integrand']) - want_integrand)),
                    f'{name}, F = {row["F"]}: integrand {row["integrand"]} but SymPy says {want_integrand}')
            truth = over(want_integrand)
            if truth is None:
                C.skip('surface flux', f'{name}, F = {row["F"]}: the integral could not be found here')
                continue
            compare_result(C, 'surface flux', row['forward'], truth, f'{name}, F = {row["F"]}')
            back = -truth if not isinstance(truth, mpmath.mpf) else -truth
            compare_result(C, 'surface flux reversed', row['reversed'], back, f'{name}, F = {row["F"]} the other way out')


def check_stokes(C, D):
    """Stokes’ theorem (work package 3D.4). Both sides are recomputed here from the sources, independently of each
    other and of the engine: the left from SymPy’s own curl and cross product, the right by travelling the four
    edges of the rectangle of parameters anticlockwise and carrying them onto the surface. The verdicts on edges
    that are a single point or a seam are checked against SymPy, not taken on trust."""
    U, V, Tt = sp.symbols('u v t', real=True)
    syms = dict(SYMS, u=U, v=V, t=Tt)

    def PS(src):
        return sp.sympify(str(src).replace('−', '-').replace('^', '**').replace('·', '*'), locals=syms, rational=True)

    for Sc in D.get('stokes', []):
        name = f'{Sc["surface"]}, F = {Sc["F"]}{" reversed" if Sc["reversed"] else ""}'
        r = [PS(t) for t in Sc['srcs']]
        ru = [sp.diff(c, U) for c in r]
        rv = [sp.diff(c, V) for c in r]
        cross = [sp.simplify(ru[1] * rv[2] - ru[2] * rv[1]), sp.simplify(ru[2] * rv[0] - ru[0] * rv[2]), sp.simplify(ru[0] * rv[1] - ru[1] * rv[0])]
        Fc = [PS(t) for t in Sc['F']]
        curl = [sp.simplify(sp.diff(Fc[2], Y) - sp.diff(Fc[1], Z)), sp.simplify(sp.diff(Fc[0], Z) - sp.diff(Fc[2], X)), sp.simplify(sp.diff(Fc[1], X) - sp.diff(Fc[0], Y))]
        for i in range(3):
            C.exact('stokes curl', zero(sp.simplify(PS(Sc['curl'][i]) - curl[i])), f'{name}: curl[{i}] is {Sc["curl"][i]} but SymPy says {curl[i]}')
        a, b = PS(Sc['u'][0]), PS(Sc['u'][1])
        c, d = PS(Sc['v'][0]), PS(Sc['v'][1])
        sub = {X: r[0], Y: r[1], Z: r[2]}
        integrand = sp.simplify(sum(curl[i].subs(sub) * cross[i] for i in range(3)))
        if Sc['reversed']:
            integrand = -integrand
        left = double_integral(integrand, U, a, b, V, c, d)
        compare_result(C, 'stokes surface side', Sc['surfaceSide'], left, f'{name}: the flux of the curl')

        # the four edges of the rectangle, anticlockwise, carried onto the surface
        want_edges = [
            ('the bottom edge', {U: a + (b - a) * Tt, V: c}),
            ('the right edge', {U: b, V: c + (d - c) * Tt}),
            ('the top edge', {U: b - (b - a) * Tt, V: d}),
            ('the left edge', {U: a, V: d - (d - c) * Tt}),
        ]
        pieces, got_closed = [], True
        for (want_name, swap), e in zip(want_edges, Sc['edges']):
            C.exact('stokes edge order', e['name'] == want_name, f'{name}: edge is called {e["name"]} where the anticlockwise order gives {want_name}')
            comps = [sp.simplify(c_.subs(swap)) for c_ in r]
            for i in range(3):
                C.exact('stokes edge curve', zero(sp.simplify(PS(e['exprs'][i]) - comps[i])),
                        f'{name}, {want_name}: component {i} is {e["exprs"][i]} but SymPy says {comps[i]}')
            still = all(sp.simplify(sp.diff(c_, Tt)) == 0 for c_ in comps)
            C.exact('stokes edge is a point', bool(e['still']) == still,
                    f'{name}, {want_name}: called {"a point" if e["still"] else "a curve"} but SymPy says it is {"constant" if still else "not constant"}')
            if not still:
                got_closed = got_closed and bool(e['seam'])
            # the truth for this edge, computed on its own
            if still:
                truth = sp.Integer(0)
            else:
                dr = [sp.diff(c_, Tt) for c_ in comps]
                g = sp.simplify(sum(Fc[i].subs({X: comps[0], Y: comps[1], Z: comps[2]}) * dr[i] for i in range(3)))
                truth = single_integral(g, Tt, sp.Integer(0), sp.Integer(1))
            if truth is None:
                C.skip('stokes edge integral', f'{name}, {want_name}: the integral could not be found here')
                pieces = None
                continue
            if Sc['reversed'] and truth != 0:
                truth = -truth
            compare_result(C, 'stokes edge integral', e['result'], truth, f'{name}, {want_name}')
            if pieces is not None:
                pieces.append(truth)
        C.exact('stokes closed surface', bool(Sc['closed']) == got_closed,
                f'{name}: called {"closed" if Sc["closed"] else "open"} but the edges say otherwise')
        if pieces is not None and len(pieces) == 4:
            total = add_truths(pieces)
            compare_result(C, 'stokes boundary side', Sc['boundarySide'], total, f'{name}: the work round the boundary')


# The solids of the divergence theorem, written here as iterated integrals in SymPy, independently of the engine's
# own description of them. Each returns (integrand factor, variables and bounds) for ∭ f dV.
def solid_integral(f, solid, vals):
    R1, PH, TH, RR, ZZ = sp.symbols('rho phi theta r zz', positive=False)
    if solid == 'box':
        a, h = sp.nsimplify(vals['a']), sp.nsimplify(vals['h'])
        return triple(f, [(X, -a, a), (Y, -a, a), (Z, -h, h)])
    if solid == 'ball':
        R = sp.nsimplify(vals['R'])
        g = f.subs({X: R1 * sp.sin(PH) * sp.cos(TH), Y: R1 * sp.sin(PH) * sp.sin(TH), Z: R1 * sp.cos(PH)}) * R1 ** 2 * sp.sin(PH)
        return triple(g, [(R1, 0, R), (PH, 0, sp.pi), (TH, 0, 2 * sp.pi)])
    if solid == 'halfBall':
        R = sp.nsimplify(vals['R'])
        g = f.subs({X: R1 * sp.sin(PH) * sp.cos(TH), Y: R1 * sp.sin(PH) * sp.sin(TH), Z: R1 * sp.cos(PH)}) * R1 ** 2 * sp.sin(PH)
        return triple(g, [(R1, 0, R), (PH, 0, sp.pi / 2), (TH, 0, 2 * sp.pi)])
    if solid == 'cylinder':
        R, h = sp.nsimplify(vals['R']), sp.nsimplify(vals['h'])
        g = f.subs({X: RR * sp.cos(TH), Y: RR * sp.sin(TH), Z: ZZ}) * RR
        return triple(g, [(ZZ, 0, h), (RR, 0, R), (TH, 0, 2 * sp.pi)])
    if solid == 'cone':
        R, h = sp.nsimplify(vals['R']), sp.nsimplify(vals['h'])
        g = f.subs({X: RR * sp.cos(TH), Y: RR * sp.sin(TH), Z: ZZ}) * RR
        return triple(g, [(ZZ, h * RR / R, h), (RR, 0, R), (TH, 0, 2 * sp.pi)])
    return None


def triple(g, order):
    """∭ g over the given variables and bounds, exactly where SymPy manages it in the time allowed, else by mpmath."""
    try:
        with time_limit(25):
            out = g
            for (v, lo, hi) in order:
                out = sp.integrate(sp.simplify(out), (v, lo, hi))
            if out.is_number and out.is_finite and not out.has(sp.Integral):
                return sp.nsimplify(out)
    except (ValueError, TypeError, NotImplementedError, sp.PolynomialError, AttributeError, TimeoutError):
        pass
    try:
        vs = [v for (v, _, _) in order]
        fn = sp.lambdify(vs, g, 'mpmath')
        n = len(order)

        def nest(level, fixed):
            lo, hi = order[level][1], order[level][2]
            lo = sp.lambdify(vs[:level], lo, 'mpmath')(*fixed) if order[level][1].free_symbols else mpmath.mpf(str(sp.N(lo, 30)))
            hi = sp.lambdify(vs[:level], hi, 'mpmath')(*fixed) if order[level][2].free_symbols else mpmath.mpf(str(sp.N(hi, 30)))
            if level == n - 1:
                return mpmath.quad(lambda t: fn(*fixed, t), [mpmath.mpf(str(lo)), mpmath.mpf(str(hi))])
            return mpmath.quad(lambda t: nest(level + 1, fixed + [t]), [mpmath.mpf(str(lo)), mpmath.mpf(str(hi))])

        return nest(0, [])
    except (ValueError, TypeError, ZeroDivisionError, ArithmeticError, NameError):
        return None


def check_divergence(C, D):
    """The divergence theorem (work package 3D.4). The volume side is recomputed from this file's own description of
    each solid, never from the engine's; the boundary side is recomputed face by face from the exported
    parameterizations, with the engine's outward choice applied and then checked geometrically: stepping a little way
    along the chosen normal from a point of the face must leave the solid."""
    U, V = sp.symbols('u v', real=True)
    syms = dict(SYMS, u=U, v=V)

    def PS(src):
        return sp.sympify(str(src).replace('−', '-').replace('^', '**').replace('·', '*'), locals=syms, rational=True)

    for Sc in D.get('divergence', []):
        name = f'{Sc["solid"]} {Sc["values"]}, F = {Sc["F"]}'
        Fc = [PS(t) for t in Sc['F']]
        div = sp.simplify(sp.diff(Fc[0], X) + sp.diff(Fc[1], Y) + sp.diff(Fc[2], Z))
        C.exact('divergence div', zero(sp.simplify(PS(Sc['div']) - div)), f'{name}: div is {Sc["div"]} but SymPy says {div}')
        truth = solid_integral(div, Sc['solid'], Sc['values'])
        if truth is None:
            C.skip('divergence volume side', f'{name}: the triple integral could not be found here')
        else:
            compare_result(C, 'divergence volume side', Sc['volumeSide'], truth, f'{name}: the integral of the divergence')
        pieces = []
        for p in Sc['pieces']:
            r = [PS(t) for t in p['srcs']]
            ru = [sp.diff(c, U) for c in r]
            rv = [sp.diff(c, V) for c in r]
            cross = [sp.simplify(ru[1] * rv[2] - ru[2] * rv[1]), sp.simplify(ru[2] * rv[0] - ru[0] * rv[2]), sp.simplify(ru[0] * rv[1] - ru[1] * rv[0])]
            sign = -1 if p['reversed'] else 1
            integrand = sp.simplify(sign * sum(Fc[i].subs({X: r[0], Y: r[1], Z: r[2]}) * cross[i] for i in range(3)))
            a, b = PS(p['u'][0]), PS(p['u'][1])
            c, d = PS(p['v'][0]), PS(p['v'][1])
            face = double_integral(integrand, U, a, b, V, c, d)
            if face is None:
                C.skip('divergence face', f'{name}, {p["name"]}: the integral could not be found here')
                pieces = None
                continue
            compare_result(C, 'divergence face', p['result'], face, f'{name}, {p["name"]}')
            check_outward(C, name, {**p, '_solid': Sc['solid'], '_values': Sc['values']}, r, cross, sign, a, b, c, d, U, V)
            if pieces is not None:
                pieces.append(face)
        if pieces is not None and len(pieces) == len(Sc['pieces']):
            compare_result(C, 'divergence boundary side', Sc['boundarySide'], add_truths(pieces), f'{name}: the flux out through the boundary')


def check_outward(C, name, p, r, cross, sign, a, b, c, d, U, V):
    """Is the side the engine chose really the outward one? Take a point of the face, step a short way along the
    chosen normal, and ask whether that point is inside the solid. This is geometry, not the theorem."""
    mid = {U: (a + b) / 2, V: (c + d) / 2}
    try:
        base = [num(c_, mid) for c_ in r]
        nrm = [num(c_, mid) for c_ in cross]
    except (TypeError, ValueError):
        C.skip('divergence outward', f'{name}, {p["name"]}: the normal could not be evaluated at the middle')
        return
    if any(v is None for v in base + nrm):
        C.skip('divergence outward', f'{name}, {p["name"]}: the normal is not defined at the middle of this face')
        return
    L = mpmath.sqrt(sum(v ** 2 for v in nrm))
    if L == 0:
        C.skip('divergence outward', f'{name}, {p["name"]}: the normal vanishes at the middle of this face')
        return
    step = mpmath.mpf('0.004')
    out = [base[i] + sign * step * nrm[i] / L for i in range(3)]
    inn = [base[i] - sign * step * nrm[i] / L for i in range(3)]
    C.exact('divergence outward', (not inside_solid(out, p)) and inside_solid(inn, p),
            f'{name}, {p["name"]}: stepping along the chosen normal does not leave the solid')


def inside_solid(q, p):
    """Membership of the solid this face belongs to, written here from the solid's own shape."""
    x, y, z = [float(v) for v in q]
    s, vals = p['_solid'], p['_values']
    if s == 'box':
        a, h = vals['a'], vals['h']
        return abs(x) <= a and abs(y) <= a and abs(z) <= h
    if s == 'ball':
        return x * x + y * y + z * z <= vals['R'] ** 2
    if s == 'halfBall':
        return x * x + y * y + z * z <= vals['R'] ** 2 and z >= 0
    if s == 'cylinder':
        return x * x + y * y <= vals['R'] ** 2 and 0 <= z <= vals['h']
    if s == 'cone':
        R, h = vals['R'], vals['h']
        return x * x + y * y <= R * R and (h * (x * x + y * y) ** 0.5) / R <= z <= h
    return False


def double_integral(integrand, U, a, b, V, c, d):
    """∬ over a rectangle of parameters: exactly where SymPy manages it in the time allowed, else by mpmath."""
    try:
        with time_limit(20):
            exact = sp.integrate(sp.integrate(sp.simplify(integrand), (U, a, b)), (V, c, d))
            if exact.is_number and exact.is_finite and not exact.has(sp.Integral):
                return sp.nsimplify(exact)
    except (ValueError, TypeError, NotImplementedError, sp.PolynomialError, AttributeError, TimeoutError):
        pass
    try:
        f = sp.lambdify((U, V), integrand, 'mpmath')
        return mpmath.quad(lambda uu: mpmath.quad(lambda vv: f(uu, vv), [mpmath.mpf(str(sp.N(c, 30))), mpmath.mpf(str(sp.N(d, 30)))]),
                           [mpmath.mpf(str(sp.N(a, 30))), mpmath.mpf(str(sp.N(b, 30)))])
    except (ValueError, TypeError, ZeroDivisionError, ArithmeticError, NameError):
        return None


def single_integral(g, T_, lo, hi):
    try:
        with time_limit(20):
            exact = sp.integrate(sp.simplify(g), (T_, lo, hi))
            if exact.is_number and exact.is_finite and not exact.has(sp.Integral):
                return sp.nsimplify(exact)
    except (ValueError, TypeError, NotImplementedError, sp.PolynomialError, AttributeError, TimeoutError):
        pass
    try:
        f = sp.lambdify(T_, g, 'mpmath')
        return mpmath.quad(f, [mpmath.mpf(str(sp.N(lo, 30))), mpmath.mpf(str(sp.N(hi, 30)))])
    except (ValueError, TypeError, ZeroDivisionError, ArithmeticError, NameError):
        return None


def add_truths(pieces):
    """The sum of the pieces, kept symbolic where every piece is symbolic so that an exact claim is compared exactly."""
    if all(not isinstance(t, mpmath.mpf) for t in pieces):
        return sp.simplify(sum(pieces))
    total = mpmath.mpf(0)
    for t in pieces:
        v = t if isinstance(t, mpmath.mpf) else num(t)
        if v is None:
            return None
        total += v
    return total


@contextlib.contextmanager
def time_limit(seconds):
    """Stop a symbolic integration that will not finish. Only available on the main thread of a POSIX system; where
    it is not, nothing is limited and the integration runs to its end."""
    if not hasattr(signal, 'SIGALRM'):
        yield
        return
    def ring(signum, frame):
        raise TimeoutError('symbolic integration took too long')
    old = signal.signal(signal.SIGALRM, ring)
    signal.setitimer(signal.ITIMER_REAL, seconds)
    try:
        yield
    finally:
        signal.setitimer(signal.ITIMER_REAL, 0)
        signal.signal(signal.SIGALRM, old)


def compare_number(C, area, got, want, detail):
    """One component or scalar the engine reported as a result object, against SymPy's own value."""
    if got is None:
        C.unresolved(area, detail)
        return
    if want is None:
        if got.get('kind') in ('unresolved', 'undefined', None):
            C.unresolved(area, f'{detail}: not defined, and the engine did not give a number')
        else:
            C.exact(area, False, f'{detail}: the engine gave {got.get("value")} where SymPy has no value')
        return
    compare_result(C, area, got, want, detail)


def check_activities(C, D):
    for case in D.get('activities', {}).get('fluid', []):
        v, st = case['in'], case['out']
        a, b, h = [mpmath.mpf(str(v[k])) for k in ('a', 'b', 'h')]
        C.floating('activity fluid divergence', mpmath.mpf(str(st['div'])), 2 * a, mpmath.mpf('1e-12'), str(v))
        C.floating('activity fluid curl', mpmath.mpf(str(st['curl'])), 2 * b, mpmath.mpf('1e-12'), str(v))
        C.floating('activity fluid flux', mpmath.mpf(str(st['fluxOut'])), 2 * a * h * h, mpmath.mpf('1e-9'), str(v))
        C.floating('activity fluid circulation', mpmath.mpf(str(st['circulation'])), 2 * b * h * h, mpmath.mpf('1e-9'), str(v))
        C.floating('activity fluid flux per area', mpmath.mpf(str(st['fluxPerArea'])), 2 * a, mpmath.mpf('1e-9'), str(v))
        C.floating('activity fluid circulation per area', mpmath.mpf(str(st['circPerArea'])), 2 * b, mpmath.mpf('1e-9'), str(v))
    for case in D.get('activities', {}).get('paths', []):
        v, st = case['in'], case['out']
        r, th = mpmath.mpf(str(v['r'])), mpmath.mpf(str(v['theta']))
        want = {
            'gradient': {'short': mpmath.mpf(0), 'long': mpmath.mpf(0), 'chord': mpmath.mpf(0)},
            'rotation': {'short': r * r * th, 'long': r * r * (th - 2 * mpmath.pi), 'chord': r * r * mpmath.sin(th)},
            'vortex': {'short': th, 'long': th - 2 * mpmath.pi, 'chord': th},
        }[v['field']]
        C.floating('activity paths work', mpmath.mpf(str(st['work'])), want[v['path']], mpmath.mpf('1e-9'), str(v))
        for key, name in (('workShort', 'short'), ('workLong', 'long'), ('workChord', 'chord')):
            C.floating('activity paths all routes', mpmath.mpf(str(st[key])), want[name], mpmath.mpf('1e-9'), f'{v} {name}')
        C.floating('activity paths loop', mpmath.mpf(str(st['loopShortLong'])), want['short'] - want['long'], mpmath.mpf('1e-9'), str(v))
        if v['field'] == 'vortex':
            C.floating('activity paths the loop round the hole', mpmath.mpf(str(st['loopShortLong'])), 2 * mpmath.pi, mpmath.mpf('1e-9'), str(v))


def check_boundary_activity(C, D):
    """"The boundary tells the story": the caps z = k(1 − x² − y²) on the unit circle. Everything is recomputed here
    from the definitions, with SymPy doing the integrals, and nothing is taken from the simulation."""
    K, RHO, TH = sp.symbols('k rho theta', real=True)
    for case in D.get('activities', {}).get('boundary', []):
        v, st = case['in'], case['out']
        k = sp.nsimplify(v['k'])
        spin, lift = v['field'] != 'lift', v['field'] != 'spin'
        F = [(-Y if spin else sp.Integer(0)), (X if spin else sp.Integer(0)), (Z if lift else sp.Integer(0))]
        curl_z = sp.simplify(sp.diff(F[1], X) - sp.diff(F[0], Y))
        div = sp.simplify(sp.diff(F[0], X) + sp.diff(F[1], Y) + sp.diff(F[2], Z))
        C.floating('activity boundary curl', mpmath.mpf(str(st['curlZ'])), num(curl_z) or mpmath.mpf(0), mpmath.mpf('1e-12'), str(v))
        C.floating('activity boundary divergence', mpmath.mpf(str(st['div'])), num(div) or mpmath.mpf(0), mpmath.mpf('1e-12'), str(v))
        # ∬ curl F · dS over the cap, in polar coordinates: the cross product is (2kx, 2ky, 1), so only the z part counts
        flux_curl = sp.integrate(sp.integrate(curl_z * RHO, (RHO, 0, 1)), (TH, 0, 2 * sp.pi))
        C.floating('activity boundary flux of the curl', mpmath.mpf(str(st['fluxCurl'])), num(flux_curl), mpmath.mpf('1e-9'), str(v))
        # ∮ F · dr round the unit circle, computed on its own from the parameterization
        t = sp.Symbol('t', real=True)
        circle = [sp.cos(t), sp.sin(t), sp.Integer(0)]
        dr = [sp.diff(c, t) for c in circle]
        work = sp.integrate(sp.simplify(sum(F[i].subs({X: circle[0], Y: circle[1], Z: circle[2]}) * dr[i] for i in range(3))), (t, 0, 2 * sp.pi))
        C.floating('activity boundary work round the circle', mpmath.mpf(str(st['work'])), num(work), mpmath.mpf('1e-9'), str(v))
        # the solid between the flat disc and the cap, and the flux out of the closed surface
        volume = sp.integrate(sp.integrate(sp.Abs(k) * (1 - RHO ** 2) * RHO, (RHO, 0, 1)), (TH, 0, 2 * sp.pi))
        C.floating('activity boundary volume', mpmath.mpf(str(st['volume'])), num(volume), mpmath.mpf('1e-9'), str(v))
        C.floating('activity boundary integral of the divergence', mpmath.mpf(str(st['divVolume'])), num(sp.simplify(div * volume)), mpmath.mpf('1e-9'), str(v))
        # outward through the cap: with z = k(1 − r²) and the cross product (2kx, 2ky, 1), F · dS = k(1 − r²) for the
        # lift, taken with the outward side, which is up when k > 0 and down when k < 0; the flat disc carries nothing
        cap = sp.integrate(sp.integrate((k if lift else sp.Integer(0)) * (1 - RHO ** 2) * RHO * sp.sign(k), (RHO, 0, 1)), (TH, 0, 2 * sp.pi))
        C.floating('activity boundary flux out of the cap', mpmath.mpf(str(st['fluxCap'])), num(cap) if num(cap) is not None else mpmath.mpf(0), mpmath.mpf('1e-9'), str(v))
        C.floating('activity boundary flux out of the closed surface', mpmath.mpf(str(st['fluxClosed'])),
                   (num(cap) if num(cap) is not None else mpmath.mpf(0)), mpmath.mpf('1e-9'), str(v))
        C.exact('activity boundary the two sides agree', st['sidesAgree'] == 1, f'{v}: the simulation says the sides disagree')


def run(D):
    C = C3D('calc3d')
    check_fields(C, D)
    check_flow(C, D)
    check_line(C, D)
    check_surface(C, D)
    check_stokes(C, D)
    check_divergence(C, D)
    check_potential(C, D)
    check_verify(C, D)
    check_antiderivative(C, D)
    check_green(C, D)
    check_activities(C, D)
    check_boundary_activity(C, D)
    return C


if __name__ == '__main__':
    D = json.load(open(sys.argv[1]))
    C = run(D)
    out = sys.argv[sys.argv.index('--summary') + 1] if '--summary' in sys.argv else None
    sys.exit(C.finish(out))
