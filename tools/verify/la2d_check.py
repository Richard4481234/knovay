"""Milestone 2D independent verification, step 2 of 2.

Reads the engine's answers (from la2d-export.mjs) and checks them with code that shares nothing with the engine:

  EXACT answers (fractions and radicals) are checked exactly with Python's fractions module: identities such as
  P^2 = P, P^T = P, Q^T Q = I and A = QR hold with no tolerance at all, and the projection matrix is recomputed
  from a basis this script chooses itself.

  FLOATING-POINT answers are checked two ways: (1) their residuals (A - U S V^T, Q^T Q - I, ...) are computed
  EXACTLY from the doubles the engine returned, so the check itself adds no rounding; (2) reference values come
  from NumPy/LAPACK, a development-only dependency that is never shipped. Singular vectors are not compared one by
  one (they are not unique); the subspaces they span are compared through projectors, only across clear gaps in
  the singular values. Ranks are not compared when a singular value sits within a factor 2 of the tolerance.

Passing these checks is evidence, not a proof. Exit status is non-zero on any failure. With --summary FILE, a JSON
summary (counts per area, exact and approximate separately) is written for the docs.
"""
import json, sys, math
from fractions import Fraction as Fr
import numpy as np

# Redirected Windows streams otherwise use a code page that can lose math symbols.
if sys.platform == 'win32' and not sys.stdout.isatty() and hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

EPS = 2.0 ** -52

def F(s): return Fr(str(s).replace('−', '-'))
def V(v): return [F(x) for x in v]
def M(rows): return [[F(x) for x in r] for r in rows]
def T(A): return [list(c) for c in zip(*A)]
def mul(A, B): return [[sum(A[i][k] * B[k][j] for k in range(len(B))) for j in range(len(B[0]))] for i in range(len(A))]
def mv(A, v): return [sum(a * x for a, x in zip(r, v)) for r in A]
def dot(u, v): return sum(a * b for a, b in zip(u, v))

def rref(A):
    A = [r[:] for r in A]; piv = []; rk = 0
    if not A: return A, piv
    for c in range(len(A[0])):
        p = next((i for i in range(rk, len(A)) if A[i][c] != 0), None)
        if p is None: continue
        A[rk], A[p] = A[p], A[rk]
        A[rk] = [x / A[rk][c] for x in A[rk]]
        for i in range(len(A)):
            if i != rk and A[i][c] != 0:
                f = A[i][c]; A[i] = [x - f * y for x, y in zip(A[i], A[rk])]
        piv.append(c); rk += 1
        if rk == len(A): break
    return A, piv
def rank(rows): return len(rref(rows)[1]) if rows and rows[0] else 0
def inverse(A):
    n = len(A); R, piv = rref([r + [Fr(int(i == j)) for j in range(n)] for i, r in enumerate(A)])
    return [r[n:] for r in R] if piv[:n] == list(range(n)) else None

def squarefree(f):
    f = int(f); p = 2
    while p * p <= f:
        if f % (p * p) == 0: return False
        if f % p == 0: f //= p
        p += 1 if p == 2 else 2
    return True

# exact value of a double as a fraction, and exact norms of residuals
def X(x): return Fr(x)
def fro2(A): return sum(x * x for r in A for x in r)
def exact_sqrt_ratio(num2, den2): return math.sqrt(float(num2 / den2)) if den2 else math.sqrt(float(num2))

stats = {}
fails = []
def check(area, kind, cond, what):
    s = stats.setdefault(area, {'kind': kind, 'checks': 0, 'failed': 0, 'skipped': 0})
    s['checks'] += 1
    if not cond: s['failed'] += 1; fails.append(f'{area}: {what}')
# A skipped comparison is one whose answer is not determined at double precision, so no implementation could be
# held to it. Every skip carries its reason, and the report and the summary count them by reason.
SKIP_RANK = 'rank not determined: a singular value lies within a factor 2 of the rank threshold max(m, n)·2^-52·σ1'
SKIP_GAP = 'singular subspace not determined: the gap between consecutive singular values is below 1e-6·σ1'
SKIP_TIE = 'best rank-k approximation not unique: σ_k and σ_k+1 equal to within 1e-6·σ1'
def skip(area, kind, reason):
    s = stats.setdefault(area, {'kind': kind, 'checks': 0, 'failed': 0, 'skipped': 0})
    s['skipped'] += 1
    s.setdefault('skipReasons', {}).setdefault(reason, 0); s['skipReasons'][reason] += 1

with open(sys.argv[1], encoding='utf-8') as source:
    data = json.load(source)

# ---------------------------------------------------------------- square-free parts (exact)
partial = 0
for i, c in enumerate(data['squares']):
    N, s, f = int(c['N']), int(c['s']), int(c['f'])
    check('square-free radicals', 'exact', s * s * f == N, f'squares[{i}]: s^2 f = N')
    if c['complete']: check('square-free radicals', 'exact', squarefree(f), f'squares[{i}]: complete but {f} is not square-free')
    else: partial += 1
stats['square-free radicals']['partialFlagged'] = partial

# ---------------------------------------------------------------- exact projections
for i, c in enumerate(data['proj']):
    tag = f'proj[{i}]'; A = 'projections (exact)'
    vecs = [V(v) for v in c['vectors']]; x = V(c['x']); n = len(x)
    Pm, p, r = M(c['P']), V(c['p']), V(c['r'])
    rk = rank(vecs) if vecs else 0
    check(A, 'exact', c['dim'] == rk, f'{tag}: dim {c["dim"]} vs rank {rk}')
    check(A, 'exact', Pm == T(Pm), f'{tag}: P symmetric')
    check(A, 'exact', mul(Pm, Pm) == Pm, f'{tag}: P^2 = P')
    check(A, 'exact', mv(Pm, x) == p and [a - b for a, b in zip(x, p)] == r, f'{tag}: p = Px, r = x - p')
    check(A, 'exact', all(dot(r, v) == 0 for v in vecs), f'{tag}: r perpendicular to every spanning vector')
    check(A, 'exact', (rank(vecs + [p]) if vecs else (0 if all(t == 0 for t in p) else 1)) == rk, f'{tag}: p in the span')
    check(A, 'exact', rank(Pm) == rk if rk else all(t == 0 for row in Pm for t in row), f'{tag}: rank P = dim W')
    check(A, 'exact', c['dependent'] == (len(vecs) > rk), f'{tag}: dependent flag')
    # P recomputed from a basis chosen here: pivot columns of [v1 ... vk]
    if rk:
        cols = T(vecs); piv = rref(cols)[1]; B = [[row[j] for j in piv] for row in cols]
        Pref = mul(mul(B, inverse(mul(T(B), B))), T(B))
        check(A, 'exact', Pref == Pm, f'{tag}: P = B(B^T B)^-1 B^T from an independent basis')

# ---------------------------------------------------------------- exact Gram–Schmidt and QR
for i, c in enumerate(data['gs']):
    tag = f'gs[{i}]'; A = 'Gram-Schmidt and QR (exact)'
    cols = [V(v) for v in c['cols']]; m, n = c['m'], c['n']
    Am = T(cols); rk = rank(cols)
    check(A, 'exact', c['rank'] == rk, f'{tag}: rank')
    for j in range(n):
        before = rank(cols[:j]) if j else 0
        check(A, 'exact', c['zero'][j] == (rank(cols[:j + 1]) == before), f'{tag}: column {j} skipped exactly when dependent')
    W = [V(w['w']) for w in c['W']]; idx = [w['index'] for w in c['W']]
    check(A, 'exact', all(dot(W[a], W[b]) == 0 for a in range(len(W)) for b in range(len(W)) if a != b), f'{tag}: w orthogonal')
    for j in range(n):
        ws = [W[t] for t in range(len(W)) if idx[t] <= j]
        rj = rank(cols[:j + 1])
        check(A, 'exact', len(ws) == rj and (rank(cols[:j + 1] + ws) == rj if ws else rj == 0), f'{tag}: span(w_1..) = span(a_1..a_{j+1})')
    Rt = M(c['Rtilde']) if c['Rtilde'] else []
    if W:
        check(A, 'exact', mul(T(W), Rt) == Am, f'{tag}: A = W Rtilde')
        check(A, 'exact', all(Rt[t][idx[t]] == 1 and all(Rt[t][j] == 0 for j in range(idx[t])) for t in range(len(W))), f'{tag}: Rtilde staircase with unit pivots')
        Qc = [[(F(r), int(f), ok) for r, f, ok in col] for col in c['Q']]
        Rr = [[(F(r), int(f), ok) for r, f, ok in row] for row in c['R']]
        fq = [next((f for r, f, _ in col if r != 0), 1) for col in Qc]
        check(A, 'exact', all(f == fq[t] or r == 0 for t, col in enumerate(Qc) for r, f, _ in col), f'{tag}: one square root per column of Q')
        check(A, 'exact', all(f == fq[t] or r == 0 for t, row in enumerate(Rr) for r, f, _ in row), f'{tag}: the same square root along the row of R')
        for a in range(len(Qc)):
            for b in range(len(Qc)):
                s = sum(x[0] * y[0] for x, y in zip(Qc[a], Qc[b]))   # q_a . q_b = sqrt(f_a f_b) * s
                if a == b: check(A, 'exact', s * fq[a] == 1, f'{tag}: |q_{a}| = 1')
                else: check(A, 'exact', s == 0, f'{tag}: q_{a} . q_{b} = 0')
        QR = [[sum(Qc[t][k][0] * Rr[t][j][0] * fq[t] for t in range(len(Qc))) for j in range(n)] for k in range(m)]
        check(A, 'exact', QR == Am, f'{tag}: A = QR exactly')
        check(A, 'exact', all(Rr[t][idx[t]][0] > 0 and all(Rr[t][j][0] == 0 for j in range(idx[t])) for t in range(len(Rr))), f'{tag}: R upper trapezoidal, positive pivots')
        for t, f in enumerate(fq):
            if c['complete']: check(A, 'exact', squarefree(f), f'{tag}: sqrt({f}) fully simplified')
    else:
        check(A, 'exact', all(x == 0 for x in sum(cols, [])), f'{tag}: rank 0 only for the zero matrix')

# ---------------------------------------------------------------- floating-point QR
for i, c in enumerate(data['qrFloat']):
    tag = f'qrFloat[{i}] ({c["kind"]})'; A = 'QR in floating point (CGS, MGS, Householder)'
    cols = c['cols']; Am = np.array(cols, dtype=float).T; m, n = Am.shape
    kappa = np.linalg.cond(Am) if min(m, n) else 1.0
    Ae = [[X(x) for x in row] for row in Am.tolist()]
    for name in ('cgs', 'mgs', 'householder'):
        f = c[name]
        Qe = [[X(x) for x in q] for q in f['Q']]                 # rows are q's
        Re = [[X(x) for x in r] for r in f['R']]
        k = len(Qe)
        orth = max([abs(float(dot(Qe[a], Qe[b]) - (1 if a == b else 0))) for a in range(k) for b in range(k)] or [0.0])
        if k:
            QR = [[sum(Qe[t][r] * Re[t][j] for t in range(k)) for j in range(n)] for r in range(m)]
            resid2 = sum((Ae[r][j] - QR[r][j]) ** 2 for r in range(m) for j in range(n))
        else: resid2 = fro2(Ae)
        recon = exact_sqrt_ratio(resid2, fro2(Ae))
        e = f['errors']
        check(A, 'approx', abs(e['orth'] - orth) <= 1e-6 * orth + 4 * EPS, f'{tag} {name}: reported orthogonality {e["orth"]} vs exact {orth}')
        check(A, 'approx', abs(e['recon'] - recon) <= 1e-6 * recon + 4 * EPS, f'{tag} {name}: reported reconstruction {e["recon"]} vs exact {recon}')
        check(A, 'approx', recon <= 50 * max(m, n) * EPS, f'{tag} {name}: A = QR to rounding level ({recon:.2e})')
        if name == 'householder': check(A, 'approx', orth <= 50 * max(m, n) * EPS, f'{tag} householder: orthogonal to rounding level ({orth:.2e})')
        if name == 'mgs' and not f['dependent']: check(A, 'approx', orth <= 50 * n * n * kappa * EPS, f'{tag} mgs: loss of orthogonality {orth:.2e} within c*kappa*u (kappa {kappa:.1e})')
        if name == 'cgs': c['_cgs'] = orth
        if name == 'mgs': c['_mgs'] = orth
        if name == 'householder': c['_hh'] = orth
    if c['kind'] == 'lauchli' and c['eps'] <= 1e-6:
        check(A, 'approx', c['_hh'] <= c['_mgs'] <= c['_cgs'], f'{tag}: Householder <= MGS <= CGS in loss of orthogonality')

# ---------------------------------------------------------------- floating-point SVD
near = 0
for i, c in enumerate(data['svd']):
    tag = f'svd[{i}] ({c["kind"]})'; A = 'SVD in floating point'
    Am = np.array(c['A'], dtype=float); m, n = Am.shape; k = min(m, n)
    S = c['S']; U = c['U']; Vt = c['V']
    s_np = np.linalg.svd(Am, compute_uv=False) if Am.size else np.array([])
    smax = float(s_np[0]) if len(s_np) else 0.0
    check(A, 'approx', all(S[t] >= S[t + 1] for t in range(len(S) - 1)) and all(s >= 0 for s in S), f'{tag}: singular values ordered and >= 0')
    check(A, 'approx', len(U) == m and len(U[0]) == m and len(Vt) == n and len(Vt[0]) == n, f'{tag}: full U (m x m) and V (n x n)')
    check(A, 'approx', all(abs(S[t] - float(s_np[t])) <= 20 * max(m, n) * EPS * smax for t in range(k)), f'{tag}: sigma agrees with LAPACK to c*u*sigma_max')
    # exact residuals of the doubles returned
    Ae = [[X(x) for x in r] for r in Am.tolist()]
    Ue = [[X(x) for x in r] for r in U]; Ve = [[X(x) for x in r] for r in Vt]; Se = [X(s) for s in S]
    R2 = sum((Ae[a][b] - sum(Ue[a][t] * Se[t] * Ve[b][t] for t in range(k))) ** 2 for a in range(m) for b in range(n))
    A2 = fro2(Ae)
    recon = exact_sqrt_ratio(R2, A2)
    check(A, 'approx', (recon <= 20 * max(m, n) * EPS) if A2 else R2 == 0, f'{tag}: A = U S V^T ({recon:.2e})')
    oU = max(abs(float(sum(Ue[r][a] * Ue[r][b] for r in range(m)) - (1 if a == b else 0))) for a in range(m) for b in range(m))
    oV = max(abs(float(sum(Ve[r][a] * Ve[r][b] for r in range(n)) - (1 if a == b else 0))) for a in range(n) for b in range(n))
    check(A, 'approx', oU <= 20 * max(m, n) * EPS and oV <= 20 * max(m, n) * EPS, f'{tag}: U and V orthogonal ({oU:.1e}, {oV:.1e})')
    ch = c['checks']
    check(A, 'approx', abs(ch['recon'] - recon) <= 1e-6 * recon + 8 * EPS, f'{tag}: reported reconstruction {ch["recon"]} vs exact {recon}')
    # numerical rank against LAPACK's singular values with the same rule, unless a sigma sits near the threshold
    tol = max(m, n) * EPS * smax
    if any(0.5 * tol <= s <= 2 * tol for s in s_np): skip(A, 'approx', SKIP_RANK); near += 1
    else: check(A, 'approx', c['rank'] == int(sum(s > tol for s in s_np)), f'{tag}: numerical rank {c["rank"]} vs {int(sum(s > tol for s in s_np))}')
    # subspaces across clear gaps: projectors onto the leading right (and left) singular vectors
    if smax > 0:
        Un, sn, Vn = np.linalg.svd(Am)
        Vn = Vn.T
        Vf = np.array(Vt); Uf = np.array(U)
        for g in range(1, k + 1):
            gap = (float(sn[g - 1]) - (float(sn[g]) if g < k else 0.0)) / smax
            if gap < 1e-6: skip(A, 'approx', SKIP_GAP); continue
            tolg = 1e-13 * max(m, n) / gap + 1e-12
            Pv = Vf[:, :g] @ Vf[:, :g].T - Vn[:, :g] @ Vn[:, :g].T
            Pu = Uf[:, :g] @ Uf[:, :g].T - Un[:, :g] @ Un[:, :g].T
            check(A, 'approx', np.abs(Pv).max() <= tolg and np.abs(Pu).max() <= tolg, f'{tag}: leading {g}-dimensional singular subspaces agree (gap {gap:.1e})')
stats['SVD in floating point']['nearThreshold'] = near

# ---------------------------------------------------------------- floating-point projections
for i, c in enumerate(data['projApprox']):
    tag = f'projApprox[{i}]'; A = 'projections in floating point'
    B = np.array(c['vectors'], dtype=float).T; x = np.array(c['x'], dtype=float); n, kk = B.shape
    Ub, sb, _ = np.linalg.svd(B)
    tol = max(n, kk) * EPS * sb[0]
    if any(0.5 * tol <= s <= 2 * tol for s in sb): skip(A, 'approx', SKIP_RANK); continue
    r_np = int(sum(s > tol for s in sb))
    check(A, 'approx', c['dim'] == r_np, f'{tag}: dimension {c["dim"]} vs {r_np}')
    cond = float(sb[0] / sb[r_np - 1]) if r_np else 1.0
    p_np = Ub[:, :r_np] @ (Ub[:, :r_np].T @ x)
    nx = float(np.linalg.norm(x))
    check(A, 'approx', float(np.linalg.norm(np.array(c['p']) - p_np)) <= (1e-12 + 1e-15 * cond) * nx * 10, f'{tag}: p agrees with LAPACK (cond {cond:.1e})')
    Pe = [[X(v) for v in r] for r in c['P']]
    idem = max(abs(float(sum(Pe[a][t] * Pe[t][b] for t in range(n)) - Pe[a][b])) for a in range(n) for b in range(n))
    sym = max(abs(float(Pe[a][b] - Pe[b][a])) for a in range(n) for b in range(n))
    check(A, 'approx', idem <= 50 * n * EPS and sym <= 50 * n * EPS, f'{tag}: P^2 = P and P^T = P to rounding ({idem:.1e}, {sym:.1e})')
    re = [X(v) for v in c['r']]; Be = [[X(v) for v in row] for row in c['vectors']]
    sigma_next = float(sb[r_np]) if r_np < len(sb) else 0.0
    worst = max(abs(float(dot(v, re))) for v in Be)
    check(A, 'approx', worst <= 100 * max(n, kk) * EPS * float(sb[0]) * nx + sigma_next * nx, f'{tag}: r perpendicular to the spanning vectors ({worst:.1e})')
    check(A, 'approx', c['dependent'] == (r_np < kk), f'{tag}: dependent flag')
    check(A, 'approx', c['nearly'] == (r_np == kk and cond > 1e8), f'{tag}: nearly-dependent flag')

# ---------------------------------------------------------------- least squares, exact
for i, c in enumerate(data['lsq']):
    tag = f'lsq[{i}]'; A_ = 'least squares (exact)'
    Am, b, x, fit, res = M(c['A']), V(c['b']), V(c['x']), V(c['fit']), V(c['res'])
    m, n = len(Am), len(Am[0]); rk = rank(Am)
    check(A_, 'exact', c['rank'] == rk and c['unique'] == (rk == n), f'{tag}: rank and uniqueness')
    check(A_, 'exact', mv(Am, x) == fit and [p - q for p, q in zip(b, fit)] == res, f'{tag}: fit = A x, res = b - A x')
    check(A_, 'exact', all(v == 0 for v in mv(T(Am), res)), f'{tag}: normal equations A^T (b - A x) = 0')
    check(A_, 'exact', F(c['rss']) == dot(res, res), f'{tag}: SSR = |res|^2')
    # the closest point is unique: compare with the projection of b computed here from an independent basis of C(A)
    if rk:
        piv = rref(Am)[1]   # pivot columns of A
        B = [[row[j] for j in piv] for row in Am]
        pb = mv(mul(mul(B, inverse(mul(T(B), B))), T(B)), b)
        check(A_, 'exact', pb == fit, f'{tag}: A x equals the projection of b onto C(A)')
    else: check(A_, 'exact', all(v == 0 for v in fit), f'{tag}: zero matrix fits 0')
    if rk < n:   # minimum norm: x lies in the row space of A (perpendicular to the null space)
        check(A_, 'exact', (rank(Am + [x]) == rk) if any(v != 0 for v in x) else True, f'{tag}: minimum-norm x lies in the row space')
        for z in (V(g) for g in (c['general'] or [])): check(A_, 'exact', all(v == 0 for v in mv(Am, z)) and dot(z, x) == 0, f'{tag}: null-space direction, perpendicular to x')
        check(A_, 'exact', len(c['general'] or []) == n - rk, f'{tag}: n - r free directions')

# ---------------------------------------------------------------- least squares, floating point
for i, c in enumerate(data['lsqApprox']):
    tag = f'lsqApprox[{i}] ({c["kind"]})'; A_ = 'least squares in floating point'
    Am = np.array(c['A'], dtype=float); b = np.array(c['b'], dtype=float); m, n = Am.shape
    s = np.linalg.svd(Am, compute_uv=False); tol = max(m, n) * EPS * s[0]
    if any(0.5 * tol <= v <= 2 * tol for v in s): skip(A_, 'approx', SKIP_RANK); continue
    r_np = int(sum(v > tol for v in s))
    check(A_, 'approx', c['rank'] == r_np and c['unique'] == (r_np == n), f'{tag}: rank {c["rank"]} vs {r_np}')
    x_np = np.linalg.lstsq(Am, b, rcond=tol / s[0])[0]
    kappa = float(s[0] / s[r_np - 1])
    nx = max(float(np.linalg.norm(x_np)), 1e-300)
    err = float(np.linalg.norm(np.array(c['x']) - x_np)) / nx
    check(A_, 'approx', err <= 1e-13 + 100 * EPS * kappa * (1 + kappa * float(np.linalg.norm(Am @ x_np - b)) / max(float(s[0]) * nx, 1e-300)), f'{tag}: x agrees with LAPACK (rel. {err:.1e}, kappa {kappa:.1e})')
    # the residual is perpendicular to the columns, checked exactly from the doubles returned
    Ae = [[X(v) for v in row] for row in c['A']]; re = [X(v) for v in c['res']]
    worst = max(abs(float(sum(Ae[k][j] * re[k] for k in range(m)))) for j in range(n))
    check(A_, 'approx', worst <= 100 * max(m, n) * EPS * float(s[0]) * (float(np.linalg.norm(b)) + float(s[0]) * nx) + (float(s[r_np]) if r_np < len(s) else 0.0) * float(np.linalg.norm(b)), f'{tag}: A^T r = 0 to rounding ({worst:.1e})')
    check(A_, 'approx', c['method'] == ('Householder QR' if r_np == n else 'SVD (minimum norm)'), f'{tag}: method')

# ---------------------------------------------------------------- exact σ² (eigenvalues of a 2 × 2 Gram matrix)
for i, c in enumerate(data['sigma2']):
    tag = f'sigma2[{i}]'; A_ = 'singular values squared (exact)'
    G = M(c['G']); tr = G[0][0] + G[1][1]; dt = G[0][0] * G[1][1] - G[0][1] * G[1][0]
    vals = c['values']
    if all('q' in v for v in vals):
        lam = [F(v['q']) for v in vals] if len(vals) == 2 else [F(vals[0]['q'])] * 2
        for l in lam: check(A_, 'exact', (G[0][0] - l) * (G[1][1] - l) - G[0][1] * G[1][0] == 0, f'{tag}: {l} is an eigenvalue of the Gram matrix')
        check(A_, 'exact', sum(lam) == tr and lam[0] * lam[1] == dt and lam[0] >= lam[1] >= 0, f'{tag}: trace, determinant, order and sign')
    else:
        p, q, f = F(vals[0]['p']), F(vals[0]['qq']), F(vals[0]['f'])
        check(A_, 'exact', 2 * p == tr and p * p - q * q * f == dt, f'{tag}: (p ± q√f) has the trace and determinant of the Gram matrix')
        check(A_, 'exact', q > 0 and f > 1 and squarefree(int(f)) and p * p >= q * q * f, f'{tag}: irrational, ordered, and both ≥ 0')
        lam = [float(p) + float(q) * math.sqrt(float(f)), float(p) - float(q) * math.sqrt(float(f))]
    s_np = np.linalg.svd(np.array([[float(F(x)) for x in r] for r in c['A']]), compute_uv=False)
    check('singular values squared, against LAPACK', 'approx', all(abs(math.sqrt(max(float(l), 0.0)) - float(s)) <= 1e-12 * max(1.0, float(s_np[0])) for l, s in zip(lam, s_np)), f'{tag}: √λ agrees with LAPACK σ')

# ---------------------------------------------------------------- low-rank approximation (Eckart–Young–Mirsky)
for i, c in enumerate(data['lowRank']):
    tag = f'lowRank[{i}] ({c["kind"]})'; A_ = 'low-rank approximation in floating point'
    Am = np.array(c['A'], dtype=float); m, n = Am.shape; K = min(m, n)
    s = np.linalg.svd(Am, compute_uv=False); smax = float(s[0]) if len(s) else 0.0
    Un, sn, Vn = np.linalg.svd(Am)
    for a in c['approx']:
        k = a['k']; Ak = np.array(a['Ak'], dtype=float).reshape(m, n); D = Am - Ak
        n2 = float(np.linalg.norm(D, 2)) if D.size else 0.0; nF = float(np.linalg.norm(D))
        sk1 = float(s[k]) if k < K else 0.0; sF = float(np.sqrt(np.sum(s[k:] ** 2))) if k < K else 0.0
        tol = 50 * max(m, n) * EPS * max(smax, 1e-300)
        check(A_, 'approx', abs(n2 - sk1) <= tol and abs(nF - sF) <= tol, f'{tag} k={k}: ‖A − A_k‖ = σ_k+1 and √(Σ σ²) (got {n2:.3e}, {nF:.3e} vs {sk1:.3e}, {sF:.3e})')
        check(A_, 'approx', abs(a['e2'] - sk1) <= tol and abs(a['eF'] - sF) <= tol, f'{tag} k={k}: reported errors match LAPACK σ')
        sa = np.linalg.svd(Ak, compute_uv=False) if Ak.size else np.array([])
        check(A_, 'approx', int(sum(sa > tol)) <= k, f'{tag} k={k}: rank of A_k at most k')
        if 0 < k < K and (float(sn[k - 1]) - float(sn[k])) > 1e-6 * smax:   # unique: compare with LAPACK's truncation
            ref = (Un[:, :k] * sn[:k]) @ Vn[:k, :]
            gap = (float(sn[k - 1]) - float(sn[k])) / smax
            check(A_, 'approx', float(np.abs(Ak - ref).max()) <= (1e-12 / gap + 1e-12) * smax, f'{tag} k={k}: A_k agrees with LAPACK where it is unique')
        elif 0 < k < K: skip(A_, 'approx', SKIP_TIE)
        # what the page reports (lowrankmath.js): the same errors, the energy, and storage as a count of numbers
        pg = a['page']; tot = float(np.sum(s ** 2)); left = float(np.sum(s[k:] ** 2)) if k < K else 0.0
        check(A_, 'approx', abs(pg['e2'] - sk1) <= tol and abs(pg['ef'] - sF) <= tol and abs(pg['direct'] - nF) <= tol, f'{tag} k={k}: the page reports σ_k+1, √(Σ σ²) and the directly computed error')
        check(A_, 'approx', abs(pg['energy'] - (1 - left / tot if tot else 1.0)) <= 1e-12, f'{tag} k={k}: energy kept')
        check(A_, 'exact', pg['store'] == k * (m + n + 1) and pg['full'] == m * n, f'{tag} k={k}: storage k(m + n + 1) against mn')
    # across k: the errors never increase; k = 0 gives the zero matrix; k = min(m, n) gives A back
    errs = [(a['e2'], a['eF']) for a in c['approx']]
    check(A_, 'approx', all(errs[j + 1][0] <= errs[j][0] + 1e-300 and errs[j + 1][1] <= errs[j][1] + 1e-300 for j in range(len(errs) - 1)), f'{tag}: errors never increase with k')
    a0 = c['approx'][0]; check(A_, 'exact', a0['k'] == 0 and all(x == 0 for r in a0['Ak'] for x in r), f'{tag}: A_0 is the zero matrix')
    aK = c['approx'][-1]; tolK = 50 * max(m, n) * EPS * max(smax, 1e-300)
    check(A_, 'approx', aK['k'] == K and float(np.abs(np.array(aK['Ak'], dtype=float).reshape(m, n) - Am).max()) <= tolK, f'{tag}: A_k at k = min(m, n) reconstructs A')
    if c['kind'] == 'zero': check(A_, 'exact', all(x == 0 for x in c['S']) and all(x == 0 for a in c['approx'] for r in a['Ak'] for x in r), f'{tag}: the zero matrix: every σ and every A_k is 0')

# ---------------------------------------------------------------- 3 × 3 determinants
def det3(A): return A[0][0]*(A[1][1]*A[2][2]-A[1][2]*A[2][1]) - A[0][1]*(A[1][0]*A[2][2]-A[1][2]*A[2][0]) + A[0][2]*(A[1][0]*A[2][1]-A[1][1]*A[2][0])
from itertools import permutations
def leibniz(A):
    tot = Fr(0)
    for p in permutations(range(3)):
        inv = sum(1 for i in range(3) for j in range(i+1, 3) if p[i] > p[j])
        tot += (-1)**inv * A[0][p[0]] * A[1][p[1]] * A[2][p[2]]
    return tot
for i, c in enumerate(data['det3']):
    tag = f'det3[{i}]'; A_ = '3 × 3 determinants (exact)'
    A = M(c['A']); d = leibniz(A)
    check(A_, 'exact', F(c['det']) == d and F(c['triple']) == d and F(c['cof']) == d and F(c['elim']) == d and c['agree'], f'{tag}: all three methods equal the Leibniz formula')
    U = M(c['U']); check(A_, 'exact', all(U[r][k] == 0 for r in range(3) for k in range(r)) and (-1) ** c['swaps'] * U[0][0] * U[1][1] * U[2][2] == d, f'{tag}: U is upper triangular and gives det')
    check(A_, 'exact', c['rank'] == rank(A) and ((d == 0) == (c['rank'] < 3)), f'{tag}: rank, and det = 0 exactly when the rank is below 3')
    # the volume: |det| equals the volume of the parallelepiped, computed here from a Gram determinant (det(AᵀA) = det(A)²)
    check(A_, 'exact', det3(mul(T(A), A)) == d * d, f'{tag}: det(AᵀA) = (det A)², the squared volume')

# ---------------------------------------------------------------- report
total = sum(s['checks'] for s in stats.values()); failed = sum(s['failed'] for s in stats.values())
for area, s in stats.items():
    extra = ''.join(f', {k} {v}' for k, v in s.items() if k not in ('kind', 'checks', 'failed', 'skipped', 'skipReasons'))
    print(f"{area} [{s['kind']}]: {s['checks']} checks, {s['failed']} failed, {s['skipped']} comparisons skipped{extra}")
    for reason, n in s.get('skipReasons', {}).items(): print(f'    skipped {n}: {reason}')
cases = sum(len(v) for v in data.values() if isinstance(v, list)); skipped = sum(s['skipped'] for s in stats.values())
print(f'seed {data["seed"]}: {cases} cases, {total} checks, {failed} failed, {skipped} comparisons skipped')
for f in fails[:40]: print('FAIL', f)
if '--summary' in sys.argv:
    json.dump({'seed': data['seed'], 'cases': cases, 'areas': stats, 'total': total, 'failed': failed, 'skipped': skipped, 'numpy': np.__version__, 'python': sys.version.split()[0]}, open(sys.argv[sys.argv.index('--summary') + 1], 'w'), indent=1)
sys.exit(1 if failed else 0)
