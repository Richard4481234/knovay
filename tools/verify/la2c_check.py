"""Milestone 2C independent verification, step 2 of 2.

Reads the engine's answers (from la2c-export.mjs) and checks each one with separate code: Python's exact
fractions and a few lines of linear algebra written here, sharing nothing with the JavaScript engine. Prints a
summary and exits non-zero on any failure.
"""
import json, sys
from fractions import Fraction as Fr

# Redirected Windows streams otherwise use a code page that can lose math symbols.
if sys.platform == 'win32' and not sys.stdout.isatty() and hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

def F(s): return Fr(str(s).replace('\u2212', '-'))
def M(rows): return [[F(x) for x in r] for r in rows]
def mul(A, B): return [[sum(A[i][k] * B[k][j] for k in range(len(B))) for j in range(len(B[0]))] for i in range(len(A))]
def mv(A, v): return [sum(a * x for a, x in zip(r, v)) for r in A]
def det2(A): return A[0][0] * A[1][1] - A[0][1] * A[1][0]
def T(A): return [list(c) for c in zip(*A)]

def rank(A):
    A = [r[:] for r in A]; rk = 0
    if not A: return 0
    for c in range(len(A[0])):
        p = next((i for i in range(rk, len(A)) if A[i][c] != 0), None)
        if p is None: continue
        A[rk], A[p] = A[p], A[rk]
        for i in range(len(A)):
            if i != rk and A[i][c] != 0:
                f = A[i][c] / A[rk][c]; A[i] = [x - f * y for x, y in zip(A[i], A[rk])]
        rk += 1
        if rk == len(A): break
    return rk

fails = []
def check(cond, what):
    if not cond: fails.append(what)

with open(sys.argv[1], encoding='utf-8') as source:
    data = json.load(source)
# four subspaces
for i, c in enumerate(data['subspaces']):
    A = M(c['A']); m, n = len(A), len(A[0]); r = rank(A)
    tag = f'subspaces[{i}]'
    check(c['rank'] == r, f'{tag}: rank {c["rank"]} vs {r}')
    check(c['nullity'] == n - r and c['leftNullity'] == m - r, f'{tag}: rank–nullity')
    row, nul, col, lnul = (M(c[k]) if c[k] else [] for k in ('row', 'null', 'col', 'leftNull'))
    check(len(row) == r and len(col) == r and len(nul) == n - r and len(lnul) == m - r, f'{tag}: basis sizes')
    for x in nul: check(all(v == 0 for v in mv(A, x)), f'{tag}: A·x = 0')
    for y in lnul: check(all(v == 0 for v in mv(T(A), y)), f'{tag}: Aᵀ·y = 0')
    for b, k in ((row, r), (nul, n - r), (col, r), (lnul, m - r)): check(rank(b) == k if b else k == 0, f'{tag}: basis independent')
    check(rank(A + row) == r if row else r == 0, f'{tag}: row space inside the row space of A')
    check(rank(T(A) + col) == r if col else r == 0, f'{tag}: column space inside the column space of A')
    check(all(sum(a * b for a, b in zip(x, y)) == 0 for x in row for y in nul), f'{tag}: row ⟂ null')
    check(all(sum(a * b for a, b in zip(x, y)) == 0 for x in col for y in lnul), f'{tag}: col ⟂ left null')
    check(all(col[j] == [A[i][p] for i in range(m)] for j, p in enumerate(c['pivots'])), f'{tag}: column basis = pivot columns of A')

# eigenvalues: values live in Q or in Q(√f); arithmetic (u, w) = u + w√f
def qmul(x, y, f): return (x[0] * y[0] + x[1] * y[1] * f, x[0] * y[1] + x[1] * y[0])
def qadd(x, y): return (x[0] + y[0], x[1] + y[1])
counts = {}
for i, c in enumerate(data['eigen']):
    A = M(c['A']); a, b, cc, d = A[0][0], A[0][1], A[1][0], A[1][1]; tag = f'eigen[{i}]'
    t, D, disc = a + d, a * d - b * cc, (a - d) ** 2 + 4 * b * cc
    check(F(c['t']) == t and F(c['D']) == D and F(c['disc']) == disc, f'{tag}: polynomial coefficients')
    kind = 'distinct' if disc > 0 else 'repeated' if disc == 0 else 'complex'
    check(c['kind'] == kind, f'{tag}: kind {c["kind"]} vs {kind}'); counts[kind] = counts.get(kind, 0) + 1
    for v in c['values']:
        if 'q' in v:
            lam = F(v['q']); check(lam * lam - t * lam + D == 0, f'{tag}: p(λ) = 0 for rational λ')
        else:
            f = int(v['f']); sg = 1 if v['pm'] == '+' else -1
            p, q = F(v['p']), F(v['qq'])
            if v['complex']:
                check(disc < 0 and p == t / 2 and q * q * f == -disc / 4, f'{tag}: complex value')
            else:
                lam = (p, sg * q); val = qadd(qadd(qmul(lam, lam, f), (-t * lam[0], -t * lam[1])), (D, 0))
                check(val == (0, 0), f'{tag}: p(λ) = 0 in Q(√{f})')
                k = 2
                while k * k <= f: check(f % (k * k) != 0, f'{tag}: √{f} not reduced'); k += 1
                check(int(f ** 0.5) ** 2 != f, f'{tag}: f = {f} is a perfect square, so λ is rational')
    for sp, v in zip(c['spaces'], c['values']):
        if sp['kind'] == 'exact':
            lam = F(v['q']); B = [[a - lam, b], [cc, d - lam]]
            check(len(sp['basis']) == 2 - rank(B), f'{tag}: eigenspace dimension')
            for x in M(sp['basis']): check(any(x) and all(y == 0 for y in mv(B, x)), f'{tag}: (A − λI)x = 0')
        else:
            f = int(sp['f']); sg = 1 if v['pm'] == '+' else -1; lam = (F(v['p']), sg * F(v['qq']))
            for x in sp['basis']:
                xs = [(F(u), F(w)) for u, w in x]
                r0 = qadd(qadd(qmul(((a, 0)), xs[0], f), qmul((b, 0), xs[1], f)), tuple(-z for z in qmul(lam, xs[0], f)))
                r1 = qadd(qadd(qmul(((cc, 0)), xs[0], f), qmul((d, 0), xs[1], f)), tuple(-z for z in qmul(lam, xs[1], f)))
                check(r0 == (0, 0) and r1 == (0, 0), f'{tag}: A·x = λx exactly in Q(√{f})')
    geo_ok = kind != 'repeated' or c['geo'][0] == 2 - rank([[a - t / 2, b], [cc, d - t / 2]])
    check(geo_ok, f'{tag}: geometric multiplicity')
    check(c['defective'] == (kind == 'repeated' and c['geo'][0] == 1), f'{tag}: defective flag')
    dg = c['diag']
    if 'P' in dg:
        P, Dm = M(dg['P']), M(dg['D']); dP = det2(P)
        check(dP != 0, f'{tag}: P invertible')
        Pi = [[P[1][1] / dP, -P[0][1] / dP], [-P[1][0] / dP, P[0][0] / dP]]
        check(mul(mul(P, Dm), Pi) == A, f'{tag}: A = P D P⁻¹')
        D5 = [[Dm[0][0] ** 5, 0], [0, Dm[1][1] ** 5]]
        check(mul(mul(P, D5), Pi) == M(dg['Ak']), f'{tag}: A⁵ = P D⁵ P⁻¹')
        A5 = A
        for _ in range(4): A5 = mul(A5, A)
        check(A5 == M(dg['Ak']), f'{tag}: A⁵ by repeated multiplication')
    else:
        check(kind == 'complex' or c['defective'] or (kind == 'distinct' and any('q' not in v for v in c['values'])), f'{tag}: diagonalization refused without reason ({dg})')

# composition
for i, c in enumerate(data['compose']):
    A, B, v = M(c['A']), M(c['B']), [F(x) for x in c['v']]; tag = f'compose[{i}]'
    AB = mul(A, B)
    check(M(c['AB']) == AB and M(c['BA']) == mul(B, A), f'{tag}: products')
    check([F(x) for x in c['ABv']] == mv(A, mv(B, v)), f'{tag}: (AB)v = A(Bv)')
    check(F(c['dAB']) == det2(A) * det2(B) == F(c['dA']) * F(c['dB']), f'{tag}: det(AB) = det A · det B')
    if det2(AB) == 0: check(c['inv'] is None, f'{tag}: singular product has no inverse')
    else:
        I = M(c['inv']); check(mul(I, AB) == [[1, 0], [0, 1]] and mul(AB, I) == [[1, 0], [0, 1]], f'{tag}: inverse reconstructs I')

# change of basis
dep = 0
for i, c in enumerate(data['basis']):
    P, A, v = M(c['P']), M(c['A']), [F(x) for x in c['v']]; tag = f'basis[{i}]'
    if det2(P) == 0:
        dep += 1; check(c['coords'] == 'refused', f'{tag}: dependent basis must be refused ({c["coords"]})'); continue
    co = [F(x) for x in c['coords']]
    check(mv(P, co) == v, f'{tag}: P·[v]_B = v')
    AB = M(c['AB'])
    check(mul(P, AB) == mul(A, P), f'{tag}: P·[A]_B = A·P')
    check(AB[0][0] + AB[1][1] == A[0][0] + A[1][1] and det2(AB) == det2(A), f'{tag}: similarity keeps trace and det')

total = len(data['subspaces']) + len(data['eigen']) + len(data['compose']) + len(data['basis'])
print(f"seed {data['seed']}: {len(data['subspaces'])} subspace, {len(data['eigen'])} eigen ({counts}), {len(data['compose'])} composition, {len(data['basis'])} change-of-basis cases ({dep} dependent); {len(fails)} failures")
for f in fails[:20]: print('FAIL', f)
sys.exit(1 if fails else 0)
