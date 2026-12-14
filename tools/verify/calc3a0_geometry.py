"""Independent check of the geometry Calculo 3D draws (Milestone 3A.0 corrections), with SymPy and mpmath.

Shares no code with the engine (assets/kv/calc/). From each expression AS TYPED (parsed by SymPy without automatic
simplification, so (x - 1/2)/(x - 1/2) keeps its hole), it collects the domain conditions: denominators and negative
powers not 0, even roots of non-negative values, logarithms of positive values, tan(u) where cos(u) is not 0, asin
and acos of values in [-1, 1], and u^v with v not a number for u > 0 (the engine's stated convention). It then tests
the engine's output against them with interval arithmetic:

  surfaces  every box covered by a drawn triangle (float32 coordinates, as drawn) must lie inside the domain; every
            cell the engine calls excluded must meet the excluded set
  contours  every vertex lies on its level curve to 1e-9, or f - c changes sign within 2e-12 of it along its grid
            edge (so a crossing is certified there); every segment lies inside the domain
  curves    every drawn chord's parameter interval lies inside the domain

A box is decided by mpmath's interval arithmetic (outward rounding), split in half along each axis up to 8 times
when that is inconclusive, and by looking for a witness at the corners and centres of the pieces (evaluated at 40
digits): a point where a condition fails, or two points where a quantity that must not be 0 has opposite signs (it is
continuous where defined, so it is 0, or undefined, between them). Boxes that are still undecided are counted as
skipped, never as passed. atan, asin and acos are bounded from their values at the ends at 50 digits, widened
outward, because mpmath's interval context does not provide them.
"""
import mpmath
import sympy as sp
from mpmath import iv
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, convert_xor, rationalize

iv.dps = 30
mpmath.mp.dps = 40
x, y, t = sp.symbols('x y t', real=True)
LOCAL = {'x': x, 'y': y, 't': t, 'ln': sp.log, 'e': sp.E, 'pi': sp.pi, 'abs': sp.Abs, 'asin': sp.asin, 'acos': sp.acos,
         'atan': sp.atan, 'exp': sp.exp, 'sqrt': sp.sqrt, 'sin': sp.sin, 'cos': sp.cos, 'tan': sp.tan}
TR = standard_transformations + (convert_xor, rationalize)   # decimals read exactly (0.31 = 31/100), as the engine does


def typed(src, evaluate=False):
    return parse_expr(src, local_dict=LOCAL, transformations=TR, evaluate=evaluate)


def typed_conditions(src):
    out = []
    for n in sp.preorder_traversal(typed(src)):
        if n.is_Pow:
            b, ex = n.args
            if ex.is_Rational:
                if ex.is_negative or ex == 0:
                    out.append(('!=0', b))
                if not ex.is_Integer and ex.q % 2 == 0:
                    out.append(('>=0', b))
            elif not (b.is_number and b.is_positive):
                out.append(('>0', b))
        elif isinstance(n, sp.log):
            out.append(('>0', n.args[0]))
        elif isinstance(n, sp.tan):
            out.append(('!=0', sp.cos(n.args[0], evaluate=False)))
        elif isinstance(n, (sp.asin, sp.acos)):
            out.append(('[-1,1]', n.args[0]))
    seen, uniq = set(), []
    for rel, g in out:
        if (rel, sp.srepr(g)) not in seen:
            seen.add((rel, sp.srepr(g)))
            uniq.append((rel, g))
    return uniq


class Undecidable(Exception):
    pass


WHOLE = iv.mpf(['-inf', '+inf'])


def _hull(a, b):
    if a is None:
        return b
    if b is None:
        return a
    return iv.mpf([min(a.a, b.a), max(a.b, b.b)])


def _monotone(fn, lo, hi, increasing=True):
    with mpmath.workdps(50):
        a, b = fn(mpmath.mpf(lo)), fn(mpmath.mpf(hi))
        if not increasing:
            a, b = b, a
        w = lambda v: abs(v) * mpmath.mpf(2) ** -150 + mpmath.mpf(10) ** -60
        return iv.mpf([a - w(a), b + w(b)])


def _root(B, q):
    """The real q-th root of the interval B: odd q of every real, even q of its non-negative part (None if none)."""
    def r(v):
        if v == 0:
            return iv.mpf(0)
        return iv.exp(iv.log(iv.mpf(v)) / q)
    lo, hi = B.a, B.b
    if q % 2 == 0:
        if hi < 0:
            return None
        lo = max(lo, 0)
        R = _hull(r(lo), r(hi))
        return iv.mpf([max(R.a, 0), R.b])
    parts = None
    if lo < 0:
        n = _hull(r(-min(hi, 0)), r(-lo))
        parts = _hull(parts, iv.mpf([-n.b, -n.a]))
    if hi > 0:
        parts = _hull(parts, _hull(r(max(lo, 0)), r(hi)))
    if lo <= 0 <= hi:
        parts = _hull(parts, iv.mpf(0))
    return parts


def _ipow_int(B, n):
    if n == 0:
        return iv.mpf(1)
    if n > 0:
        return B ** n
    P = B ** (-n)
    if P.a > 0 or P.b < 0:
        return 1 / P
    if P.a == 0 and P.b == 0:
        return None
    if P.a == 0:
        return iv.mpf([1 / P.b, '+inf']) if P.b > 0 else WHOLE
    if P.b == 0:
        return iv.mpf(['-inf', 1 / P.a])
    return WHOLE


def compile_enclosure(e, syms):
    """A function of a box (one iv.mpf per symbol) to an enclosure of e's values where defined, or None."""
    if e.is_Symbol:
        i = syms.index(e)
        return lambda box: box[i]
    if e.is_Rational:
        v = iv.mpf(e.p) / iv.mpf(e.q)
        return lambda box: v
    if e is sp.pi:
        return lambda box: iv.pi
    if e is sp.E:
        return lambda box: iv.e
    if e.is_Add or e.is_Mul:
        fs = [compile_enclosure(a, syms) for a in e.args]
        add = e.is_Add

        def f(box):
            s = None
            for g in fs:
                v = g(box)
                if v is None:
                    return None
                s = v if s is None else (s + v if add else s * v)
            return s
        return f
    if e.is_Pow:
        b, ex = e.args
        fb = compile_enclosure(b, syms)
        if ex.is_Rational:
            p, q = int(ex.p), int(ex.q)

            def f(box):
                B = fb(box)
                if B is None:
                    return None
                if q != 1:
                    B = _root(B, q)
                    if B is None:
                        return None
                return _ipow_int(B, p)
            return f
        fe = compile_enclosure(ex, syms)

        def g(box):
            B, E = fb(box), fe(box)
            if B is None or E is None or B.b <= 0:
                return None
            L = iv.log(iv.mpf([max(B.a, 0), B.b])) if B.a > 0 else iv.mpf(['-inf', iv.log(iv.mpf(B.b)).b])
            return iv.exp(E * L)
        return g
    if isinstance(e, sp.Abs):
        fa = compile_enclosure(e.args[0], syms)
        return lambda box: (lambda A: None if A is None else abs(A))(fa(box))
    fa = compile_enclosure(e.args[0], syms) if e.args else None
    if isinstance(e, sp.sin):
        return lambda box: (lambda A: None if A is None else iv.sin(A))(fa(box))
    if isinstance(e, sp.cos):
        return lambda box: (lambda A: None if A is None else iv.cos(A))(fa(box))
    if isinstance(e, sp.tan):
        def tan_(box):
            A = fa(box)
            if A is None:
                return None
            if A.b - A.a >= mpmath.pi:
                return WHOLE
            k = mpmath.ceil((A.a - mpmath.pi / 2) / mpmath.pi)
            if mpmath.pi / 2 + k * mpmath.pi <= A.b:
                return WHOLE   # a pole of tan lies in the interval
            return iv.tan(A)
        return tan_
    if isinstance(e, sp.exp):
        return lambda box: (lambda A: None if A is None else iv.exp(A))(fa(box))
    if isinstance(e, sp.log):
        def log_(box):
            A = fa(box)
            if A is None or A.b <= 0:
                return None
            return iv.log(A) if A.a > 0 else iv.mpf(['-inf', iv.log(iv.mpf(A.b)).b])
        return log_
    if isinstance(e, sp.atan):
        return lambda box: (lambda A: None if A is None else _monotone(mpmath.atan, A.a, A.b))(fa(box))
    if isinstance(e, (sp.asin, sp.acos)):
        inc, fn = (True, mpmath.asin) if isinstance(e, sp.asin) else (False, mpmath.acos)

        def arc(box):
            A = fa(box)
            if A is None or A.a > 1 or A.b < -1:
                return None
            return _monotone(fn, max(A.a, -1), min(A.b, 1), inc)
        return arc
    raise Undecidable(f'no enclosure for {e.func}')


def _verdict(rel, G):
    lo, hi = G.a, G.b
    if rel == '>0':
        return 'inside' if lo > 0 else 'meets' if hi <= 0 else 'mixed'
    if rel == '>=0':
        return 'inside' if lo >= 0 else 'meets' if hi < 0 else 'mixed'
    if rel == '!=0':
        return 'inside' if (lo > 0 or hi < 0) else 'meets' if (lo == 0 and hi == 0) else 'mixed'
    if rel == '[-1,1]':
        return 'inside' if (lo >= -1 and hi <= 1) else 'meets' if (lo > 1 or hi < -1) else 'mixed'
    return 'mixed'


def _violates(rel, v):
    return {'>0': v <= 0, '>=0': v < 0, '!=0': v == 0, '[-1,1]': abs(v) > 1}[rel]


class Domain:
    def __init__(self, conds, syms):
        self.syms = syms
        self.cs = []
        for rel, g in conds:
            enc = compile_enclosure(g, syms)
            val = sp.lambdify(syms, g, modules='mpmath')
            self.cs.append((rel, enc, val))

    def value(self, val, pt):
        try:
            v = val(*[mpmath.mpf(c) for c in pt])
        except (ZeroDivisionError, ValueError, OverflowError, TypeError):
            return None
        if isinstance(v, mpmath.mpc):
            if abs(v.imag) > mpmath.mpf(10) ** -30:
                return None
            v = v.real
        if not mpmath.isfinite(v):
            return None
        return v

    def one(self, rel, enc, val, box, depth):
        G = enc([iv.mpf([lo, hi]) for lo, hi in box])
        if G is None:
            return 'meets'
        v = _verdict(rel, G)
        if v != 'mixed':
            return v
        pts = [[]]
        for lo, hi in box:
            pts = [p + [c] for p in pts for c in (lo, hi)]
        pts.append([(mpmath.mpf(lo) + mpmath.mpf(hi)) / 2 for lo, hi in box])
        neg = pos = False
        for p in pts:
            g = self.value(val, p)
            if g is None:
                continue
            if _violates(rel, g):
                return 'meets'
            neg, pos = neg or g < 0, pos or g > 0
        if rel == '!=0' and neg and pos:
            return 'meets'
        if depth == 0:
            return 'undecided'
        halves = [[]]
        for lo, hi in box:
            m = (mpmath.mpf(lo) + mpmath.mpf(hi)) / 2
            halves = [h + [s] for h in halves for s in ((lo, m), (m, hi))]
        allin = True
        for h in halves:
            r = self.one(rel, enc, val, h, depth - 1)
            if r == 'meets':
                return 'meets'
            if r != 'inside':
                allin = False
        return 'inside' if allin else 'undecided'

    def decide(self, box, depth=8):
        out = 'inside'
        for rel, enc, val in self.cs:
            r = self.one(rel, enc, val, box, depth if len(box) == 1 else min(depth, 5))
            if r == 'meets':
                return 'meets'
            if r != 'inside':
                out = 'undecided'
        return out


def _mpbox(box):
    return [(mpmath.mpf(lo), mpmath.mpf(hi)) for lo, hi in box]


def check_surfaces(C, data):
    for G in data.get('geometry', []):
        name = f"{G['src']}, {G['n']} cells per side"
        try:
            D = Domain(typed_conditions(G['src']), [x, y])
        except Undecidable as e:
            C.skip('geometry: surfaces', f'no enclosure ({e})')
            continue
        for box in G['drawn']:
            r = D.decide(_mpbox(box))
            if r == 'undecided':
                C.skip('geometry: surfaces', 'a drawn box could not be decided')
            else:
                C.exact('geometry: drawn triangles lie inside the domain as typed', r == 'inside', f'{name}: {box}')
        for box in G['excluded']:
            r = D.decide(_mpbox(box))
            if r == 'undecided':
                C.skip('geometry: surfaces', 'an excluded cell could not be decided')
            else:
                C.exact('geometry: cells called excluded meet the excluded set', r == 'meets', f'{name}: {box}')


def check_contours(C, data):
    """Every vertex: a crossing of f = c lies within 1e-9 x max(1, edge length) of it along its grid edge (a sign
    change of f - c, or f = c exactly at the vertex), whatever the engine accepted it by. And either |f - c| <= 1e-9 x
    max(1, |c|) there, or a crossing lies within 2e-12 x max(1, edge length) (the engine's bracket acceptance, used
    where f is steep). Segments: inside the domain. How far a straight segment's midpoint is from the level curve is
    reported as information: accurate vertices do not make an accurate polyline."""
    worst_mid = mpmath.mpf(0)
    for K in data['contours']:
        e = typed(K['src'], evaluate=True)
        f = sp.lambdify((x, y), e, modules='mpmath')
        D = Domain(typed_conditions(K['src']), [x, y])
        lo, hi = K['bounds']['x']
        n = K['n']
        grid = {lo + (hi - lo) * i / n for i in range(n + 1)}   # the engine's grid lines, as its floats
        length = (hi - lo) / n
        c = mpmath.mpf(K['c'])
        pos_tol = 1e-9 * max(1.0, length) * (1 + 1e-6)
        bracket_tol = 2e-12 * max(1.0, length)
        if K.get('unresolved'):
            C.skip('geometry: contours', 'crossings the engine left unresolved (not drawn)')
        name = f"{K['src']} = {K['c']}, {n} cells per side"

        def g(px, py):
            return f(mpmath.mpf(px), mpmath.mpf(py)) - c

        def sign_change_within(v, d, delta):
            if g(v[0], v[1]) == 0:
                return True
            a = g(mpmath.mpf(v[0]) - delta * d[0], mpmath.mpf(v[1]) - delta * d[1])
            b = g(mpmath.mpf(v[0]) + delta * d[0], mpmath.mpf(v[1]) + delta * d[1])
            return a * b <= 0
        for seg in K['segments']:
            for v in seg:
                d = (1, 0) if v[1] in grid else (0, 1) if v[0] in grid else None
                if d is None:
                    C.exact('geometry: contour vertices: a crossing within 1e-9 of the cell size (position)', False, f'{name}: {v} is not on a grid edge')
                    continue
                C.exact('geometry: contour vertices: a crossing within 1e-9 of the cell size (position)', sign_change_within(v, d, pos_tol), f'{name}: {v}')
                r = abs(g(v[0], v[1]))
                if r <= mpmath.mpf('1e-9') * max(1, abs(c)):
                    C.exact('geometry: contour vertices: residual at most 1e-9', True, name)
                else:
                    C.exact('geometry: contour vertices: large residual, crossing within 2e-12 (steep f)', sign_change_within(v, d, bracket_tol), f'{name}: {v}, residual {mpmath.nstr(r, 3)}')
            mid = [(mpmath.mpf(seg[0][k]) + mpmath.mpf(seg[1][k])) / 2 for k in (0, 1)]
            m = abs(g(*mid))
            if mpmath.isfinite(m):
                worst_mid = max(worst_mid, m / max(1, abs(c)))
            if D.cs:
                box = [(min(seg[0][0], seg[1][0]), max(seg[0][0], seg[1][0])), (min(seg[0][1], seg[1][1]), max(seg[0][1], seg[1][1]))]
                r = D.decide(_mpbox(box))
                if r == 'undecided':
                    C.skip('geometry: contours', 'a segment could not be decided')
                else:
                    C.exact('geometry: contour segments lie inside the domain as typed', r == 'inside', f'{name}: {seg}')
    C.note(f'contours: the largest relative |f - c| at a segment midpoint is {mpmath.nstr(worst_mid, 3)} (information: '
           'segments are straight chords between accurate vertices, not the curve)')
    reg = data.get('regressions', {}).get('contourX30')
    if reg:
        root = mpmath.mpf('0.01') ** (mpmath.mpf(1) / 30)
        errs = [abs(mpmath.mpf(v[0]) - root) for v in reg['vertices']]
        ok = len(reg['vertices']) == 2 and all(e <= mpmath.mpf('1e-9') for e in errs) and all(v[1] in (0, 1) for v in reg['vertices'])
        C.exact('regression: x^30 on one cell, level 0.01 (the original case)', ok, f"vertices {reg['vertices']}")
        if reg['vertices']:
            res = [abs(mpmath.mpf(v[0]) ** 30 - mpmath.mpf('0.01')) for v in reg['vertices']]
            C.note(f"regression x^30 = 0.01 on one cell: vertices x = {', '.join(str(v[0]) for v in reg['vertices'])}; "
                   f"error against 0.01^(1/30) = {mpmath.nstr(root, 15)}: {mpmath.nstr(max(errs), 3)}; residual {mpmath.nstr(max(res), 3)}")


def check_curves(C, data):
    for K in data.get('curvePieces', []):
        conds = []
        for comp in K['comps']:
            conds += typed_conditions(comp)
        D = Domain(conds, [t])
        name = f"{K['comps']} on [{K['a']}, {K['b']}]"
        for ts in K['pieces']:
            if ts is None:
                C.skip('geometry: curves', 'no parameters exported for this piece')
                continue
            for a, b in zip(ts, ts[1:]):
                if a is None or b is None:
                    C.skip('geometry: curves', 'a chord without parameters')
                    continue
                r = D.decide([(mpmath.mpf(min(a, b)), mpmath.mpf(max(a, b)))])
                if r == 'undecided':
                    C.skip('geometry: curves', 'a chord could not be decided')
                else:
                    C.exact('geometry: curve chords lie inside the domain as typed', r == 'inside', f'{name}: [{a}, {b}]')


def run(C, data):
    check_surfaces(C, data)
    check_contours(C, data)
    check_curves(C, data)
