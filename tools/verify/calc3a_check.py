"""Independent check of the Calculo 3D explorers' mathematics (Milestone 3A) with SymPy and mpmath.

Usage: python -I tools/verify/calc3a_check.py /tmp/calc3a.json [--summary out.json]

Nothing here shares code with the engine; where a quantity can be decided in more than one way, the check uses a
different method from the engine's (conic types from the determinant of the conic's matrix, curvature from |dT/ds|
rather than the cross product, lengths by mpmath quadrature, roots by bisection). Areas:
  distances      exact |PQ|² with fractions; the root's simplest form (coef² · f = |PQ|², f square-free); octants
  spheres        completing the square by hand, exactly; inside / on / outside exactly
  quadrics       the surface's kind from its signs; every trace's type from the determinant classification of its
                 conic; semi-axes, slopes and vertices exactly; parametrized points and drawn float32 vertices on the
                 surface (residual within the rounding of single precision); trace points on the surface and plane
  surfaces       every drawn vertex (float32) of a sampled graph satisfies the domain conditions of the expression as
                 typed, and lies on the graph or on the cut at the window
  level surfaces every drawn vertex within the solver's tolerance plus single-precision rounding; the number of
                 pieces for the presets (a heuristic: sampling can merge or miss pieces, so it is counted separately)
  critical       the gradient vanishes at every reported point, the second-derivative test agrees, the value is f there;
                 the mountain's saddle is 4/e
  contours       contour vertices on their level
  curves         r′ and r″ equal SymPy's; speed, a_T, a_N, κ, τ at exact t equal SymPy's exact values, or are
                 undefined exactly where the formulas fail; frames orthonormal and right-handed; a rebuilt from its
                 components; κ by |dT/ds|; lengths against mpmath; the examples' exact lengths; lengths unchanged by
                 t → 2t and t → −t; inscribed polygons below the length and increasing
  coordinates    exact conversions (cos θ · r = x and the rest, simplified by SymPy), undefined angles exactly on the
                 z-axis and at the origin, the special-angle table, reconstruction claims, refusals, 1000 round trips
  activities     the mountain's peak, saddle, spacings and path slopes; the helix's closed forms against the general
                 formulas computed by mpmath
Every comparison is reported as exact, floating point, heuristic, unresolved (the engine said it could not decide,
which is checked to be a fair refusal where possible) or skipped (with its reason).
"""
import json
import math
import os
import sys
from fractions import Fraction as Fr

import mpmath
import sympy as sp

sys.path.insert(0, os.path.dirname(__file__))
from kvcheck import Checker  # noqa: E402
from calc3a0_check import real_pow, same, mp_eval, LOCAL, TR  # noqa: E402
from sympy.parsing.sympy_parser import parse_expr  # noqa: E402

mpmath.mp.dps = 40
x, y, z, t = sp.symbols('x y z t', real=True)
F32 = 2.0 ** -23   # single-precision spacing relative to the value


def fr(s):
    return Fr(str(s).replace('−', '-'))


def root_sq(r):
    """(value squared, whether the form is in simplest terms) for the engine's {rational} or {coef, f}."""
    if 'rational' in r:
        q = fr(r['rational'])
        return q * q, q >= 0
    c, f = fr(r['coef']), int(r['f'])
    return c * c * f, c > 0 and f > 1 and all(e == 1 for e in sp.factorint(f).values())


LOCAL3 = dict(LOCAL, z=z)


def sym(text):
    return real_pow(parse_expr(text, local_dict=LOCAL3, transformations=TR))


class C3(Checker):
    def heuristic(self, area, ok, detail=''):
        self.counts[('heuristic', area)] += 1
        if not ok:
            self.failures.append({'area': area, 'kind': 'heuristic', 'detail': detail})
        return ok

    def unresolved(self, area, detail=''):
        self.counts[('unresolved', area)] += 1

    def eq(self, area, a, b, detail='', numeric_tol=mpmath.mpf('1e-30')):
        """Exact equality by SymPy, else at 40 digits (counted as floating point)."""
        s = same(a, b)
        if s is True:
            return self.exact(area, True, detail)
        va, vb = mp_eval(a, {}), mp_eval(b, {})
        if va is None or vb is None:
            return self.exact(area, False, f'{detail}: {a} vs {b} (not both defined)')
        # compared at 40 digits, not as doubles (Milestone 3B: before, float(va) == float(vb) passed differences below
        # the double's precision, such as 10^-20, although the tolerance said 10^-30)
        self.counts[('float', area + ' (symbolic undecided)')] += 1
        ok = abs(mpmath.mpf(va) - mpmath.mpf(vb)) <= numeric_tol * max(1, abs(mpmath.mpf(vb)))
        if not ok:
            self.failures.append({'area': area, 'kind': 'float', 'detail': f'{detail}: {a} vs {b} ({va} vs {vb}) at 40 digits'})
        return ok


# ---------------------------------------------------------------- A1
def check_distances(C, D):
    for d in D['distances']:
        p, q = [fr(v) for v in d['P']], [fr(v) for v in d['R']]
        sq = sum((b - a) ** 2 for a, b in zip(p, q))
        C.exact('distances: |PQ|²', fr(d['sq']) == sq, f"{d['P']} {d['R']}")
        v2, simple = root_sq(d['root'])
        C.exact('distances: root form', v2 == sq and simple, f"{d['root']} for {sq}")
        C.exact('distances: midpoint', [fr(m) for m in d['mid']] == [(a + b) / 2 for a, b in zip(p, q)], str(d['mid']))
        s = [(c > 0) - (c < 0) for c in p]
        o = d['octP']
        if s.count(0) == 3: C.exact('distances: octant', o['kind'] == 'origin', str(o))
        elif s.count(0) == 2: C.exact('distances: octant', o['kind'] == 'axis' and o['axis'] == 'xyz'[[i for i in range(3) if s[i]][0]], str(o))
        elif s.count(0) == 1: C.exact('distances: octant', o['kind'] == 'plane' and o['plane'] == ''.join('xyz'[i] for i in range(3) if s[i]), str(o))
        else:
            order = [(1, 1, 1), (-1, 1, 1), (-1, -1, 1), (1, -1, 1), (1, 1, -1), (-1, 1, -1), (-1, -1, -1), (1, -1, -1)]
            C.exact('distances: octant', o['kind'] == 'octant' and o['n'] == order.index(tuple(s)) + 1, f"{d['P']} {o}")
    for s in D['spheres']:
        Dd, E, Fq, G = [fr(v) for v in s['k']]
        c = [-Dd / 2, -E / 2, -Fq / 2]
        R2 = G + (Dd * Dd + E * E + Fq * Fq) / 4
        C.exact('spheres: centre and R²', [fr(v) for v in s['centre']] == c and fr(s['R2']) == R2, str(s['k']))
        C.exact('spheres: kind', s['kind'] == ('sphere' if R2 > 0 else 'point' if R2 == 0 else 'empty'), str(s['k']))
        if s['radius']:
            v2, simple = root_sq(s['radius'])
            C.exact('spheres: radius', v2 == R2 and simple, str(s['radius']))
        if s['where'] is not None:
            d2 = sum((fr(a) - b) ** 2 for a, b in zip(s['P'], c))
            C.exact('spheres: membership', s['where'] == ('inside' if d2 < R2 else 'on' if d2 == R2 else 'outside'), str(s))


# ---------------------------------------------------------------- A3
def quadric_eq(q):
    a, b, c = fr(q['a']), fr(q['b']), fr(q['c'])
    s = q['signs']
    if q['family'] == 'paraboloid':
        return sp.Rational(s[0]) * x**2 / sp.Rational(a)**2 + sp.Rational(s[1]) * y**2 / sp.Rational(b)**2 - z / sp.Rational(c)
    return s[0] * x**2 / sp.Rational(a)**2 + s[1] * y**2 / sp.Rational(b)**2 + s[2] * z**2 / sp.Rational(c)**2 - q['d']


def kind_from_signs(q):
    s = q['signs']
    if q['family'] == 'paraboloid':
        return 'elliptic-paraboloid' if s[0] == s[1] else 'hyperbolic-paraboloid'
    pos = sum(1 for v in s if v > 0)
    if q['d'] == 0:
        return 'point' if pos in (0, 3) else 'cone'
    return {3: 'ellipsoid', 2: 'hyperboloid-1', 1: 'hyperboloid-2', 0: 'empty'}[pos]


def conic_type(poly, u, v):
    """Classify A u² + B v² + D u + E v + F = 0 (no uv term) by the determinant method."""
    P_ = sp.Poly(sp.expand(poly), u, v)
    A, B = P_.coeff_monomial(u**2), P_.coeff_monomial(v**2)
    Dl, El, F = P_.coeff_monomial(u), P_.coeff_monomial(v), P_.coeff_monomial(1)
    M = sp.Matrix([[A, 0, Dl / 2], [0, B, El / 2], [Dl / 2, El / 2, F]])
    Delta, delta = M.det(), A * B
    if delta > 0:
        if Delta == 0: return 'point'
        return ('circle' if A == B else 'ellipse') if Delta * A < 0 else 'empty'
    if delta < 0:
        return 'hyperbola' if Delta != 0 else 'two-lines'
    # delta = 0: one square term at most
    if A == 0 and B == 0:
        return 'line' if (Dl != 0 or El != 0) else ('plane' if F == 0 else 'empty')
    sq, lin_other = (A, El) if A != 0 else (B, Dl)
    if lin_other != 0: return 'parabola'
    lin_same = Dl if A != 0 else El
    disc = lin_same**2 - 4 * sq * F
    return 'parallel-lines' if disc > 0 else 'line' if disc == 0 else 'empty'


def check_quadrics(C, D):
    for q in D['quadrics']:
        eq = quadric_eq(q)
        C.exact('quadrics: kind', q['type'] == kind_from_signs(q), f"{q['signs']} d={q.get('d')} {q['type']}")
        grad = [sp.diff(eq, w) for w in (x, y, z)]
        f = sp.lambdify((x, y, z), eq, 'mpmath'); g = sp.lambdify((x, y, z), grad, 'mpmath')
        for p in q['params']:
            if not all(math.isfinite(c) for c in p): continue
            sc = 1 + sum(abs(c) for c in p) ** 2
            C.floating('quadrics: parametrized points on the surface', float(f(*p)), 0.0, 1e-9 * sc, str(q['equation']))
        for p in q['meshPts']:
            gn = math.sqrt(sum(float(v) ** 2 for v in g(*p)))
            C.floating('quadrics: drawn float32 vertices on the surface', float(f(*p)), 0.0, gn * max(abs(c) for c in p) * F32 * 4 + 1e-9, str(q['equation']))
            C.exact('quadrics: drawn vertices inside the window', all(abs(c) <= 3 + 1e-6 for c in p), str(p))
        k = sp.Rational(fr(q['k']))
        plane = {'x': x, 'y': y, 'z': z}[q['plane']]
        u, v = [w for w in (x, y, z) if w != plane]
        T = q['trace']
        conic = sp.expand(eq.subs(plane, k))
        want = conic_type(conic, u, v)
        C.exact('quadrics: trace type (determinant method)', T['type'] == want, f"{q['equation']} at {q['plane']}={q['k']}: engine {T['type']}, check {want}")
        Pc = sp.Poly(conic, u, v)
        A_, B_, Fc = Pc.coeff_monomial(u**2), Pc.coeff_monomial(v**2), Pc.coeff_monomial(1)
        if T['type'] in ('ellipse', 'circle'):
            C.exact('quadrics: semi-axes', root_sq(T['semi'][0])[0] == Fr(str(-Fc / A_)) and root_sq(T['semi'][1])[0] == Fr(str(-Fc / B_)), str(T))
        if T['type'] == 'hyperbola':
            along = T['along']; Aa, Ao = (A_, B_) if along == str(u) else (B_, A_)
            sa = T['semi'][0] if along == str(u) else T['semi'][1]; so = T['semi'][1] if along == str(u) else T['semi'][0]
            C.exact('quadrics: hyperbola axes', root_sq(sa)[0] == Fr(str(-Fc / Aa)) and root_sq(so)[0] == Fr(str(Fc / Ao)), str(T))
        if T['type'] == 'two-lines':
            C.exact('quadrics: slopes of the two lines', root_sq(T['slope'])[0] == Fr(str(-A_ / B_)), str(T))
        if T['type'] == 'parabola':
            sqv = u if A_ != 0 else v; oth = v if sqv == u else u
            sol = sp.solve(conic, oth)
            C.exact('quadrics: parabola', len(sol) == 1 and sp.simplify(sol[0] - (sp.Rational(fr(T['vertex'])) + sp.Rational(fr(T['c2'])) * sqv**2)) == 0, f"{T} vs {sol}")
        if T['type'] == 'parallel-lines':
            C.exact('quadrics: parallel lines', root_sq(T['offset'])[0] == Fr(str(-Fc / (A_ if A_ != 0 else B_))), str(T))
        for p in q['tracePts']:
            C.floating('quadrics: trace points on the surface', float(f(*p)), 0.0, 1e-9 * (1 + sum(abs(c) for c in p) ** 2), str(q['equation']))
            C.exact('quadrics: trace points in the plane', p['xyz'.index(q['plane'])] == float(k), str(p))


# ---------------------------------------------------------------- A2
def check_surfaces(C, D):
    for s in D['surfaces']:
        F = sym(s['src']); f = sp.lambdify((x, y), F, 'mpmath')
        conds = [(c['rel'], sym(c['expr'])) for c in s['conditions']]
        cf = [(rel, sp.lambdify((x, y), e, 'mpmath'), sp.lambdify((x, y), [sp.diff(e, x), sp.diff(e, y)], 'mpmath')) for rel, e in conds]
        for p in s['verts']:
            px, py, pz = (mpmath.mpf(v) for v in p)
            for rel, g, dg in cf:
                try: gv = mpmath.re(g(px, py))
                except (ZeroDivisionError, ValueError): gv = None
                okx = gv is not None and {'>0': gv > 0, '>=0': gv >= 0, '!=0': gv != 0, '[-1,1]': -1 <= gv <= 1}[rel]
                if okx:
                    C.exact('surfaces: drawn vertices in the domain', True)
                else:   # a vertex at the edge, moved by single-precision rounding: allowed only within that rounding
                    try: gn = float(mpmath.norm([mpmath.re(w) for w in dg(px, py)]))
                    except (ZeroDivisionError, ValueError): gn = float('inf')
                    slack = gn * float(max(abs(px), abs(py), 1)) * F32 * 4
                    C.heuristic('surfaces: vertices at the domain edge within float32 rounding', gv is not None and {'>0': gv > -slack, '>=0': gv >= -slack, '!=0': True, '[-1,1]': -1 - slack <= gv <= 1 + slack}[rel], f"{s['src']} {rel} at {p}: {gv}")
            C.exact('surfaces: inside the z-window', abs(pz) <= s['Z'] + 1e-6, f"{s['src']} {p}")
            if abs(abs(float(pz)) - s['Z']) > 1e-6:   # not on the cut: on the graph, up to float32
                try: fv = mpmath.re(f(px, py))
                except (ZeroDivisionError, ValueError): fv = None
                C.floating('surfaces: vertices on the graph (float32)', float(pz), float(fv) if fv is not None else float('nan'), 4 * F32 * max(1, abs(float(pz))), s['src'])


# ---------------------------------------------------------------- A4
def check_levels(C, D):
    for L in D['levelSurfaces']:
        F = sym(L['src']); f = sp.lambdify((x, y, z), F, 'mpmath'); g = sp.lambdify((x, y, z), [sp.diff(F, w) for w in (x, y, z)], 'mpmath')
        c = L['c']
        for p in L['verts']:
            fv = f(*p); gn = float(mpmath.norm(g(*p)))
            tol = 1e-9 * max(1, abs(c)) + gn * max(abs(v) for v in p) * F32 * 2 * math.sqrt(3)
            C.floating('level surfaces: vertices on the level (float32)', float(fv), c, tol, L['src'])
        if L['src'] == '1/x':
            C.exact('level surfaces: no false surface at the pole x = 0', all(abs(p[0] - 1) <= 1e-6 for p in L['verts']), str(L['verts'][:3]))
        if L['expectComponents'] is not None:
            C.heuristic('level surfaces: pieces found for the presets', L['components'] == L['expectComponents'], f"{L['src']} = {c}: {L['components']}")
        if L['c'] < 0 and L['src'] == 'x^2 + y^2 + z^2':
            C.exact('level surfaces: empty set', L['triangles'] == 0)
        if L['unresolved']: C.unresolved('level surfaces', f"{L['src']}: {L['unresolved']} tetrahedra")
    for cp in D['critical']:
        F = sym(cp['src']); gr = [sp.diff(F, w) for w in (x, y)]; H = sp.hessian(F, (x, y))
        fg = sp.lambdify((x, y), gr, 'mpmath'); fH = sp.lambdify((x, y), H, 'mpmath'); f = sp.lambdify((x, y), F, 'mpmath')
        for q in cp['points']:
            px, py = q['p']
            C.floating('critical: gradient vanishes', float(mpmath.norm(fg(px, py))), 0.0, 1e-7, cp['src'])
            h = fH(px, py); det = h[0, 0] * h[1, 1] - h[0, 1] ** 2
            kind = 'saddle' if det < 0 else ('minimum' if h[0, 0] > 0 else 'maximum') if det > 0 else 'inconclusive'
            # since 3B (correction A) an inconclusive test is reported as 'inconclusive' or, on a curve of critical points, 'curve'
            C.exact('critical: second-derivative test', q['kind'] == kind or q['kind'] in ('inconclusive', 'curve'), f"{cp['src']} {q}")
            C.floating('critical: value', q['value'], float(f(px, py)), 1e-12 * max(1, abs(q['value'])), cp['src'])
        if cp['src'].startswith('2*exp'):
            s = [q for q in cp['points'] if q['kind'] == 'saddle']
            C.exact('critical: the mountain has one saddle', len(s) == 1, str(cp['points']))
            if s: C.floating('critical: the saddle is 4/e', s[0]['value'], float(4 / mpmath.e), 1e-14, '')
        if cp['src'] == 'x^3 - 3*x + y^2':
            C.heuristic('critical: both critical points found', sorted(q['kind'] for q in cp['points']) == ['minimum', 'saddle'], str(cp['points']))
    for cs in D['contours']:
        F = sym(cs['src']); f = sp.lambdify((x, y), F, 'mpmath')
        for lv, pts in zip(cs['levels'], cs['segs']):
            for p in pts:
                C.floating('contours: vertices on their level', float(f(p[0], p[1])), lv, 1e-8 * max(1, abs(lv)), cs['src'])


# ---------------------------------------------------------------- A5–A7
def check_curves(C, D):
    for cv in D['curves']:
        R = [sym(s) for s in cv['r']]; d1 = [sp.diff(r, t) for r in R]; d2 = [sp.diff(r, t, 2) for r in R]
        gen = cv['generated']
        for i in range(3):
            if gen:   # generated curves: the engine's derivative against SymPy's at 7 points, 40 digits
                e1, e2 = sym(cv['d1'][i]), sym(cv['d2'][i])
                for tv in ('-9/10', '-31/100', '1/5', '11/20', '11/10', '17/10', '2'):   # exact rational points, so 40 digits are 40 digits
                    for nm, a_, b_ in (('r′', e1, d1[i]), ('r″', e2, d2[i])):
                        va, vb = mp_eval(a_, {t: sp.Rational(tv)}), mp_eval(b_, {t: sp.Rational(tv)})
                        if va is None or vb is None: C.skip(f'curves: {nm} (generated)', 'undefined at the sample point'); continue
                        C.floating(f'curves: {nm} (generated, 40 digits)', float(abs(va - vb)), 0.0, 1e-25 * max(1, abs(float(vb))), cv['r'][i])
            else:
                C.eq('curves: r′ symbolic', sym(cv['d1'][i]), d1[i], cv['r'][i])
                C.eq('curves: r″ symbolic', sym(cv['d2'][i]), d2[i], cv['r'][i])
        v, a, j = sp.Matrix(d1), sp.Matrix(d2), sp.Matrix([sp.diff(r, t, 3) for r in R])
        cr = v.cross(a)
        exprs = {'speed': sp.sqrt(v.dot(v)), 'curvature': sp.sqrt(cr.dot(cr)) / sp.sqrt(v.dot(v))**3, 'torsion': cr.dot(j) / cr.dot(cr),
                 'aT': v.dot(a) / sp.sqrt(v.dot(v)), 'aN': sp.sqrt(cr.dot(cr)) / sp.sqrt(v.dot(v))}
        for val in cv['values']:
            tv = sym(val['t'])
            vv, cc = sp.nsimplify(sp.N(v.dot(v).subs(t, tv), 50), rational=False), sp.N(cr.dot(cr).subs(t, tv), 50)
            vv0, cc0 = same(v.dot(v).subs(t, tv), 0) is True, same(cr.dot(cr).subs(t, tv), 0) is True
            for k, e in exprs.items():
                got = val[k]
                fails = {'speed': False, 'curvature': vv0, 'torsion': cc0, 'aT': vv0, 'aN': vv0}[k]
                if fails:
                    C.exact(f'curves: {k} undefined where its formula fails', got['kind'] != 'exact', f"{cv['r']} t={val['t']}: {got}")
                    continue
                w = mp_eval(e.subs(t, tv), {})
                if got['kind'] == 'exact':
                    if gen or len(got['text'] or '') > 120:   # long exact forms: compared at 40 digits
                        C.floating(f'curves: {k} exact form, at 40 digits', float(abs(mp_eval(sym(got['text']), {}) - w)), 0.0, 1e-25 * max(1, abs(float(w))), f"{cv['r']} t={val['t']}")
                    else:
                        C.eq(f'curves: {k} exact', sym(got['text']), e.subs(t, tv), f"{cv['r']} t={val['t']}", numeric_tol=mpmath.mpf('1e-25'))
                elif got['kind'] in ('approx', 'estimate') and got['value'] is not None:
                    C.floating(f'curves: {k} approximate', got['value'], float(w), 1e-12 * max(1, abs(float(w))), f"{cv['r']} t={val['t']}")
                elif got['kind'] == 'unresolved':
                    C.unresolved(f'curves: {k}', f"{cv['r']} t={val['t']}")
                else:
                    C.exact(f'curves: {k} defined where the engine said not', False, f"{cv['r']} t={val['t']}: {got}")
        # κ by |dT/ds| = |dT/dt| / |r′|, with T = r′/|r′| differentiated by SymPy: a different formula from the engine's
        Tvec = v / sp.sqrt(v.dot(v)); dT = sp.Matrix([sp.diff(w, t) for w in Tvec])
        kap = sp.lambdify(t, sp.sqrt(dT.dot(dT)) / sp.sqrt(v.dot(v)), 'mpmath')
        speedf = sp.lambdify(t, sp.sqrt(v.dot(v)), 'mpmath')
        for fm in cv['frames'][: (2 if gen else 6)]:
            T_, N_, B_ = fm['T'], fm['N'], fm['B']
            dot = lambda p, q: sum(a_ * b_ for a_, b_ in zip(p, q))
            C.floating('curves: |T| = 1', math.sqrt(dot(T_, T_)), 1.0, 1e-12)
            if N_:
                for nm, (p, q) in {'T·N': (T_, N_), 'T·B': (T_, B_), 'N·B': (N_, B_)}.items(): C.floating(f'curves: frame orthogonal ({nm})', dot(p, q), 0.0, 1e-12)
                C.floating('curves: |N| = 1', math.sqrt(dot(N_, N_)), 1.0, 1e-12); C.floating('curves: |B| = 1', math.sqrt(dot(B_, B_)), 1.0, 1e-12)
                cx = [T_[1] * N_[2] - T_[2] * N_[1], T_[2] * N_[0] - T_[0] * N_[2], T_[0] * N_[1] - T_[1] * N_[0]]
                C.floating('curves: B = T × N (right-handed)', max(abs(a_ - b_) for a_, b_ in zip(cx, B_)), 0.0, 1e-12)
                reb = [fm['aT'] * T_[i] + fm['aN'] * N_[i] for i in range(3)]
                C.floating('curves: a = a_T T + a_N N', max(abs(reb[i] - fm['acc'][i]) for i in range(3)), 0.0, 1e-12 * max(1, max(abs(w) for w in fm['acc'])))
                tt = mpmath.mpf(fm['t']); ref = kap(tt); sv = speedf(tt)
                C.floating('curves: κ agrees with |dT/ds|', float(fm['aN'] / sv ** 2), float(ref), 1e-11 * max(1, float(ref)), str(cv['r']))
        L = cv['length']
        if L['kind'] in ('approx', 'estimate') and L['value'] is not None:
            # the reference: mpmath's quadrature on 32 pieces, split also where the speed (nearly) vanishes, since |r′|
            # has a corner there that slows any quadrature down (found by sampling, then refined by minimising)
            A0, B0 = mp_eval(sym(cv['ab'][0]), {}), mp_eval(sym(cv['ab'][1]), {})   # the interval exactly (4π, not its float)
            brk = [mpmath.mpf(u) for u in mpmath.linspace(A0, B0, 33)]
            ss = [(u, speedf(u)) for u in mpmath.linspace(A0, B0, 2001)]
            top = max(abs(w) for _, w in ss)
            for i in range(1, len(ss) - 1):
                if ss[i][1] <= ss[i - 1][1] and ss[i][1] <= ss[i + 1][1] and ss[i][1] < 1e-2 * top:
                    lo, hi = ss[i - 1][0], ss[i + 1][0]
                    for _ in range(80):
                        m1, m2 = lo + (hi - lo) / 3, hi - (hi - lo) / 3
                        if speedf(m1) < speedf(m2): hi = m2
                        else: lo = m1
                    brk.append((lo + hi) / 2)
            ref = mpmath.quad(speedf, sorted(set(brk)))
            C.floating('curves: length against mpmath', L['value'], float(ref), max(10 * (L['error'] or 0), 1e-9 * float(ref)), str(cv['r']))
            if L['lower'] is not None: C.exact('curves: polygon bound below the length', L['lower'] <= float(ref) * (1 + 1e-12), str(cv['r']))
            if cv['exactL']: C.floating("curves: the example's exact length (40 digits)", float(abs(mp_eval(sym(cv['exactL']), {}) - ref)), 0.0, 1e-20 * float(ref), cv['exactL'])
            if cv['reparam']:
                for k_ in ('double', 'reverse'):
                    if cv['reparam'][k_] is not None: C.floating(f'curves: length unchanged by t → {"2t" if k_ == "double" else "−t"}', cv['reparam'][k_], float(ref), 1e-9 * float(ref), str(cv['r']))
            prev = 0.0
            for pp in cv['poly']:
                C.exact('curves: inscribed polygons increase and stay below L', prev <= pp['L'] * (1 + 1e-12) and pp['L'] <= float(ref) * (1 + 1e-12), f"{cv['r']} {pp}")
                prev = pp['L']
        elif L['kind'] == 'unresolved':
            C.unresolved('curves: length', str(cv['r']))
        else:
            C.skip('curves: length', f"kind {L['kind']}")


# ---------------------------------------------------------------- A8
def check_coords(C, D):
    pi = sp.pi
    for c in D['coords']:
        X, Y, Z = (sym(s) for s in c['p'])
        C.eq('coordinates: r = √(x² + y²)', sym(c['r']['text']), sp.sqrt(X**2 + Y**2), str(c['p']))
        C.eq('coordinates: ρ = √(x² + y² + z²)', sym(c['rho']['text']), sp.sqrt(X**2 + Y**2 + Z**2), str(c['p']))
        onaxis = same(X**2 + Y**2, 0) is True; origin = onaxis and same(Z, 0) is True
        C.exact('coordinates: θ undefined exactly on the z-axis', bool(c['theta'].get('undefined')) == onaxis, str(c))
        C.exact('coordinates: φ undefined exactly at the origin', bool(c['phi'].get('undefined')) == origin, str(c))
        r, rho = sp.sqrt(X**2 + Y**2), sp.sqrt(X**2 + Y**2 + Z**2)
        if not onaxis:
            th = sym(c['theta']['text'])
            C.eq('coordinates: r cos θ = x', sp.simplify(r * sp.cos(th)), X, str(c['p'])); C.eq('coordinates: r sin θ = y', sp.simplify(r * sp.sin(th)), Y, str(c['p']))
            tv = float(mp_eval(th, {})); C.exact('coordinates: θ in [0, 2π)', 0 <= tv < 2 * math.pi + 1e-12, str(tv))
            if c['theta'].get('special'):
                ratio = sp.nsimplify(th / pi); C.exact('coordinates: special angles are multiples of π/6 or π/4', ratio.is_Rational and (12 * ratio).is_Integer and (int(12 * ratio) % 2 == 0 or int(12 * ratio) % 3 == 0), str(th))
        if not origin:
            ph = sym(c['phi']['text'])
            C.eq('coordinates: ρ cos φ = z', sp.simplify(rho * sp.cos(ph)), Z, str(c['p']))
            pv = float(mp_eval(ph, {})); C.exact('coordinates: φ in [0, π], from the positive z-axis', -1e-15 <= pv <= math.pi + 1e-12, str(pv))
        for k_, claim in c['back'].items():
            if claim == 'exact': C.exact(f'coordinates: reconstruction claimed exact ({k_})', True)
            elif claim == 'float': C.heuristic(f'coordinates: reconstruction to floating point only ({k_})', True)
            else: C.exact(f'coordinates: reconstruction ({k_})', False, str(c))
    for c in D['fromCyl']:
        rr, th, zz = (sym(s) for s in c['v'])
        for i, w in enumerate([rr * sp.cos(th), rr * sp.sin(th), zz]): C.eq('coordinates: from cylindrical', sym(c['xyz'][i]), w, str(c['v']))
        C.eq('coordinates: ρ from cylindrical', sym(c['rho']), sp.sqrt(rr**2 + zz**2), str(c['v']))
    for c in D['fromSph']:
        rho, th, ph = (sym(s) for s in c['v'])
        for i, w in enumerate([rho * sp.sin(ph) * sp.cos(th), rho * sp.sin(ph) * sp.sin(th), rho * sp.cos(ph)]): C.eq('coordinates: from spherical', sym(c['xyz'][i]), w, str(c['v']))
        C.eq('coordinates: r from spherical', sym(c['r']), rho * sp.sin(ph), str(c['v']))
        C.exact('coordinates: θ undefined on the z-axis from spherical', bool(c['theta'].get('undefined')) == (same(rho * sp.sin(ph), 0) is True), str(c))
    for c in D['refused']:
        C.exact('coordinates: negative r, negative ρ, φ outside [0, π] refused', bool(c['error']), str(c))
    for c in D['roundTrips']:
        p = c['p']; tol = 1e-12 * max(1, max(abs(v) for v in p))
        if c['theta'] is None:
            C.exact('coordinates: round trip, z-axis', abs(p[0]) == 0 and abs(p[1]) == 0)
            continue
        cyl = [c['r'] * math.cos(c['theta']), c['r'] * math.sin(c['theta']), p[2]]
        sphv = [c['rho'] * math.sin(c['phi']) * math.cos(c['theta']), c['rho'] * math.sin(c['phi']) * math.sin(c['theta']), c['rho'] * math.cos(c['phi'])]
        C.floating('coordinates: round trips (cylindrical)', max(abs(a_ - b_) for a_, b_ in zip(cyl, p)), 0.0, tol)
        C.floating('coordinates: round trips (spherical)', max(abs(a_ - b_) for a_, b_ in zip(sphv, p)), 0.0, tol)


# ---------------------------------------------------------------- activities
def check_activities(C, D):
    for m in D['mountain']:
        h, d = mpmath.mpf(m['h']), mpmath.mpf(m['d'])
        f = lambda X, Y: h * mpmath.exp(-((X - d) ** 2 + Y ** 2)) + h * mpmath.exp(-((X + d) ** 2 + Y ** 2))
        g = lambda X: f(X, 0)
        has = d > 1 / mpmath.sqrt(2)
        C.exact('activities: the mountain has a saddle exactly when d > 1/√2', (m['saddle'] is not None) == bool(has), str(m))
        if has:
            C.floating('activities: the saddle height 2h·e^(−d²)', m['saddle'], float(f(0, 0)), 1e-13 * float(f(0, 0)))
            xp = mpmath.findroot(lambda X: mpmath.diff(g, X), d)
        else:
            xp = mpmath.mpf(0)
        C.floating('activities: the peak', m['peakX'], float(xp), 1e-9)
        C.floating('activities: the peak height', m['peak'], float(g(xp)), 1e-12 * float(g(xp)))
        P_ = g(xp)
        east = lambda H: mpmath.findroot(lambda X: g(X) - H, (xp + 1e-9, xp + 4), solver='bisect')
        C.floating('activities: spacing near the top', m['near'], float(east(0.6 * P_) - east(0.8 * P_)), 1e-9)
        C.floating('activities: spacing lower down', m['far'], float(east(0.2 * P_) - east(0.4 * P_)), 1e-9)
        C.floating('activities: path A slope', m['sA'], float(abs(f(xp + 1.2, 0) - f(xp, 0)) / 1.2), 1e-12)
        C.floating('activities: path B slope', m['sB'], float(abs(f(xp, 1.2) - f(xp, 0)) / 1.2), 1e-12)
    for hx in D['helix']:
        a_, b_, T0 = mpmath.mpf(hx['a']), mpmath.mpf(hx['b']), mpmath.mpf(hx['t'])
        U = (lambda s: s * s / 2) if hx['kind'] == 'speeding' else (lambda s: s)
        r = [lambda s: a_ * mpmath.cos(U(s)), lambda s: a_ * mpmath.sin(U(s)), lambda s: b_ * U(s)]
        v = [mpmath.diff(c_, T0) for c_ in r]; acc = [mpmath.diff(c_, T0, 2) for c_ in r]; jerk = [mpmath.diff(c_, T0, 3) for c_ in r]
        sv = mpmath.norm(v); cr = [v[1] * acc[2] - v[2] * acc[1], v[2] * acc[0] - v[0] * acc[2], v[0] * acc[1] - v[1] * acc[0]]
        want = {'speed': sv, 'aT': sum(p * q for p, q in zip(v, acc)) / sv, 'aN': mpmath.norm(cr) / sv, 'kappa': mpmath.norm(cr) / sv ** 3,
                'tau': sum(p * q for p, q in zip(cr, jerk)) / mpmath.norm(cr) ** 2, 'arc': mpmath.quad(lambda s: mpmath.norm([mpmath.diff(c_, s) for c_ in r]), [0, T0])}
        for k_, w in want.items():
            C.floating(f'activities: helix {k_}', hx[k_], float(w), 1e-9 * max(1, abs(float(w))), f"a={hx['a']} b={hx['b']} {hx['kind']} t={hx['t']}")


def run(data):
    C = C3('Calculo 3D, Milestone 3A explorers (SymPy, mpmath)')
    check_distances(C, data); check_quadrics(C, data); check_surfaces(C, data); check_levels(C, data)
    check_curves(C, data); check_coords(C, data); check_activities(C, data)
    C.note('A numerical test suite is not a proof for all expressions: these checks cover the presets and the seeded cases exported.')
    return C


if __name__ == '__main__':
    data = json.load(open(sys.argv[1]))
    summary = sys.argv[sys.argv.index('--summary') + 1] if '--summary' in sys.argv else None
    sys.exit(run(data).finish(summary))
