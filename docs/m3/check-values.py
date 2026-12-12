"""Checks the exact values quoted in the Milestone 3 proposal (05, 06, 08 and 09) with SymPy.

Run from any folder: python3 check-values.py  (needs sympy; not part of the site or its tests).
Every check prints one line; the script exits non-zero if any fails. Passing shows these values are computed
correctly; it is not a review of the documents' wording or teaching.
"""
import sys
from sympy import (Matrix, Rational as R, sqrt, pi, E, symbols, sin, cos, ln, exp, atan2, acos, integrate,
                   simplify, diff, solve, oo, nsolve, Point3D, sinh, cosh, Abs)

x, y, z, t, s, th, ph, a, b, c, r, h, u, w = symbols('x y z t s theta phi a b c r h u w', real=True)
failures = []


def check(name, got, want):
    if isinstance(want, Matrix):
        ok = (got - want).applyfunc(simplify).is_zero_matrix
    elif isinstance(want, (bool, tuple, list)):
        ok = got == want
    else:
        ok = simplify(got - want) == 0
    print(('ok   ' if ok else 'FAIL ') + name + ('' if ok else f'  got {got!r}, want {want!r}'))
    if not ok:
        failures.append(name)


def dist(p, q):
    return sqrt(sum((pi_ - qi) ** 2 for pi_, qi in zip(p, q)))


def curl(F):
    P, Q, Rr = F
    return (diff(Rr, y) - diff(Q, z), diff(P, z) - diff(Rr, x), diff(Q, x) - diff(P, y))


def div(F, vs=(x, y, z)):
    return sum(diff(f, v) for f, v in zip(F, vs))


# ---- 05 distinctions
check('05 div (x, y) = 2', div((x, y), (x, y)), 2)
check('05 div (x, y)/(x^2+y^2) = 0', div((x / (x**2 + y**2), y / (x**2 + y**2)), (x, y)), 0)
check('05 div (x, -y) = 0', div((x, -y), (x, y)), 0)
check('05 div (x, 0) = 1', div((x, 0), (x, y)), 1)
check('05 2D curl (y, 0) = -1', diff(0, x) - diff(y, y), -1)
vort = (-y / (x**2 + y**2), x / (x**2 + y**2))
check('05 2D curl of the vortex = 0', diff(vort[1], x) - diff(vort[0], y), 0)
circ = (cos(t), sin(t))
check('05 vortex circulation on unit circle = 2pi',
      integrate((vort[0].subs({x: circ[0], y: circ[1]}) * diff(circ[0], t)
                 + vort[1].subs({x: circ[0], y: circ[1]}) * diff(circ[1], t)), (t, 0, 2 * pi)), 2 * pi)
check('05 ∮(-y, x)·dr counterclockwise = 2pi', integrate(-sin(t) * -sin(t) + cos(t) * cos(t), (t, 0, 2 * pi)), 2 * pi)
check('05 potential theta: grad atan2(y, x) = vortex',
      Matrix([diff(atan2(y, x), x) - vort[0], diff(atan2(y, x), y) - vort[1]]).applyfunc(simplify), Matrix([0, 0]))
f = (x**2 - y**2) / (x**2 + y**2) ** 2
inner_y = integrate(f, (y, 0, 1))
check('05 Fubini counterexample, dy then dx = pi/4', integrate(simplify(inner_y), (x, 0, 1)), pi / 4)
inner_x = integrate(f, (x, 0, 1))
check('05 Fubini counterexample, dx then dy = -pi/4', integrate(simplify(inner_x), (y, 0, 1)), -pi / 4)
check('05 xy/(x^2+y^2) on y = x is 1/2', simplify((x * y / (x**2 + y**2)).subs(y, x)), R(1, 2))
# flux of (0, 0, 1) through the upper unit hemisphere, upward: n_z dS = dA of the disc
check('05 flux of (0,0,1) through upper hemisphere = pi',
      integrate(integrate(cos(ph) * sin(ph), (ph, 0, pi / 2)), (th, 0, 2 * pi)), pi)
check('05 flux of (0,0,1) through whole sphere = 0',
      integrate(integrate(cos(ph) * sin(ph), (ph, 0, pi)), (th, 0, 2 * pi)), 0)
check('05 area of unit sphere = 4pi', integrate(integrate(sin(ph), (ph, 0, pi)), (th, 0, 2 * pi)), 4 * pi)
H4 = Matrix([[diff(x**4 + y**4, v, w) for v in (x, y)] for w in (x, y)]).subs({x: 0, y: 0})
check('05 det H of x^4 + y^4 at 0 is 0', H4.det(), 0)

# ---- 06 Stokes flagship
check('06 curl (-y, x, 0) = (0, 0, 2)', Matrix(curl((-y, x, 0))), Matrix([0, 0, 2]))
check('06 curl (z, x, y) = (1, 1, 1)', Matrix(curl((z, x, y))), Matrix([1, 1, 1]))
# flux of curl (-y,x,0) through z = h(1 - x^2 - y^2) upward: (0,0,2)·(-z_x, -z_y, 1) = 2, over the unit disc
check('06 flux of curl through z = h(1 - r^2), every h = 2pi',
      integrate(integrate(2 * r, (r, 0, 1)), (th, 0, 2 * pi)), 2 * pi)
# hemisphere: n = position, flux of (0,0,2) = ∬ 2 cos(phi) sin(phi)
check('06 flux of curl through upper hemisphere = 2pi',
      integrate(integrate(2 * cos(ph) * sin(ph), (ph, 0, pi / 2)), (th, 0, 2 * pi)), 2 * pi)
F3 = (y**2, x * z, x + y)
Fc = [comp.subs({x: cos(t), y: sin(t), z: 0}) for comp in F3]
circ3 = integrate(Fc[0] * -sin(t) + Fc[1] * cos(t), (t, 0, 2 * pi))
cF3 = curl(F3)
flux3 = integrate(integrate(cF3[2].subs({x: r * cos(th), y: r * sin(th), z: 0}) * r, (r, 0, 1)), (th, 0, 2 * pi))
check('06 (y^2, xz, x + y): circulation = flux through the flat disc', circ3, flux3)

# ---- 08 A1
check('08 |(1,2,2)| = 3', dist((1, 2, 2), (0, 0, 0)), 3)
check('08 |(1,1,1)(2,3,4)| = sqrt 14', dist((1, 1, 1), (2, 3, 4)), sqrt(14))
check('08 |(-1,2,0)(3,-2,7)| = 9', dist((-1, 2, 0), (3, -2, 7)), 9)
sph = x**2 + y**2 + z**2 - 2 * x + 4 * z - 4
check('08 sphere: centre (1,0,-2), radius 3', simplify(sph - ((x - 1)**2 + y**2 + (z + 2)**2 - 9)), 0)
check('08 a point at distance 5 with no zero coordinate exists (12/5, 16/5, 3)', dist((R(12, 5), R(16, 5), 3), (0, 0, 0)), 5)
check('08 sphere centre (1,2,2) through origin has radius 3', dist((1, 2, 2), (0, 0, 0)), 3)
# ---- A3 parametrizations satisfy their equations
pa = {
    'ellipsoid': ((a * sin(ph) * cos(th), b * sin(ph) * sin(th), c * cos(ph)), lambda X, Y, Z: X**2 / a**2 + Y**2 / b**2 + Z**2 / c**2 - 1),
    'one sheet': ((a * cosh(s) * cos(th), b * cosh(s) * sin(th), c * sinh(s)), lambda X, Y, Z: X**2 / a**2 + Y**2 / b**2 - Z**2 / c**2 - 1),
    'two sheets': ((a * sinh(s) * cos(th), b * sinh(s) * sin(th), c * cosh(s)), lambda X, Y, Z: -X**2 / a**2 - Y**2 / b**2 + Z**2 / c**2 - 1),
    'cone': ((a * s * cos(th), b * s * sin(th), c * s), lambda X, Y, Z: X**2 / a**2 + Y**2 / b**2 - Z**2 / c**2),
    'elliptic paraboloid': ((a * s * cos(th), b * s * sin(th), c * s**2), lambda X, Y, Z: X**2 / a**2 + Y**2 / b**2 - Z / c),
    'hyperbolic paraboloid': ((x, y, c * (y**2 / b**2 - x**2 / a**2)), lambda X, Y, Z: Y**2 / b**2 - X**2 / a**2 - Z / c),
}
for name, (p, eq) in pa.items():
    check(f'08 A3 {name} parametrization', simplify(eq(*p).rewrite(exp)), 0)
check('08 A3 trace z = 1 of x^2+y^2+z^2/4 = 1: x^2 + y^2 = 3/4', (x**2 + y**2 + z**2 / 4 - 1).subs(z, 1), x**2 + y**2 - R(3, 4))
check('08 A3 radius sqrt(3)/2', sqrt(R(3, 4)), sqrt(3) / 2)
check('08 A3 x^2+y^2-z^2 = 1 at x = 1 gives y^2 - z^2 = 0', (x**2 + y**2 - z**2 - 1).subs(x, 1), y**2 - z**2)
check('08 A3 -x^2-y^2+z^2 = 1 at z = 1/2 is x^2 + y^2 = -3/4 (empty)', (-x**2 - y**2 + z**2 - 1).subs(z, R(1, 2)), -(x**2 + y**2) - R(3, 4))
# ---- A5
check('08 A5 cylinder-plane curve: x^2 + y^2 = 1', simplify(cos(t)**2 + sin(t)**2), 1)
check('08 A5 cylinder-plane curve: z = 1 - y', (1 - sin(t)) - (1 - y).subs(y, sin(t)), 0)
root = nsolve(t + t**2 + t**3 - 1, t, 0.5)
check('08 A5 twisted cubic meets x+y+z = 1 inside [-1.2, 1.2]', bool(-1.2 < root < 1.2), True)
# ---- A6 lengths
def speed(rv):
    return sqrt(sum(diff(comp, t) ** 2 for comp in rv))
check('08 A6 helix speed sqrt(17)/4', simplify(speed((cos(t), sin(t), t / 4))), sqrt(17) / 4)
check('08 A6 helix length sqrt(17) pi', integrate(sqrt(17) / 4, (t, 0, 4 * pi)), sqrt(17) * pi)
check('08 A6 (t, t^2, 2t^3/3) speed 1 + 2t^2', simplify(speed((t, t**2, R(2, 3) * t**3)) ** 2 - (1 + 2 * t**2) ** 2), 0)
check('08 A6 its length on [0,1] = 5/3', integrate(1 + 2 * t**2, (t, 0, 1)), R(5, 3))
tp = symbols('tp', positive=True)
check('08 A6 (2t, t^2, ln t) speed 2t + 1/t (t > 0)',
      simplify(sum(diff(comp, tp) ** 2 for comp in (2 * tp, tp**2, ln(tp))) - (2 * tp + 1 / tp) ** 2), 0)
check('08 A6 its length on [1, e] = e^2', integrate(2 * t + 1 / t, (t, 1, E)), E**2)
check('08 A6 circle radius 3 twice = 12 pi', integrate(3, (t, 0, 4 * pi)), 12 * pi)
# ---- A7 curvature and torsion of the helix
ap, bp = symbols('a b', positive=True)
hel = Matrix([ap * cos(t), ap * sin(t), bp * t])
d1, d2, d3 = hel.diff(t), hel.diff(t, 2), hel.diff(t, 3)
cr = d1.cross(d2)
check('08 A7 helix kappa = a/(a^2+b^2)', simplify(sqrt(cr.dot(cr)) / sqrt(d1.dot(d1)) ** 3), ap / (ap**2 + bp**2))
check('08 A7 helix tau = b/(a^2+b^2)', simplify(cr.dot(d3) / cr.dot(cr)), bp / (ap**2 + bp**2))
check('08 A7 helix speed sqrt(a^2+b^2)', simplify(sqrt(d1.dot(d1))), sqrt(ap**2 + bp**2))
check('08 A7 / 09.2 kappa = 1/2 for a = 1, b = 1', (ap / (ap**2 + bp**2)).subs({ap: 1, bp: 1}), R(1, 2))
par = Matrix([t, t**2, 0]); p1, p2 = par.diff(t), par.diff(t, 2); pc = p1.cross(p2)
check('08 A7 parabola kappa = 2/(1+4t^2)^(3/2)', simplify(sqrt(pc.dot(pc)) / sqrt(p1.dot(p1)) ** 3 - 2 / (1 + 4 * t**2) ** R(3, 2)), 0)
# ---- A8 conversions
def to_cyl(X, Y, Z):
    return (sqrt(X**2 + Y**2), atan2(Y, X), Z)
def to_sph(X, Y, Z):
    rho = sqrt(X**2 + Y**2 + Z**2)
    return (rho, atan2(Y, X), acos(Z / rho))
check('08 A8 (1,1,√2) cylindrical', tuple(simplify(v) for v in to_cyl(1, 1, sqrt(2))), (sqrt(2), pi / 4, sqrt(2)))
check('08 A8 (1,1,√2) spherical', tuple(simplify(v) for v in to_sph(1, 1, sqrt(2))), (2, pi / 4, pi / 4))
check('08 A8 (0,0,-3) rho and phi', (to_sph(0, 0, -3)[0], to_sph(0, 0, -3)[2]), (3, pi))
check('08 A8 (-1,√3,0) cylindrical', tuple(simplify(v) for v in to_cyl(-1, sqrt(3), 0)), (2, 2 * pi / 3, 0))
check('08 A8 (-1,√3,0) spherical', tuple(simplify(v) for v in to_sph(-1, sqrt(3), 0)), (2, 2 * pi / 3, pi / 2))
check('08 A8 phi = pi/4, r = 1 gives rho = sqrt 2, z = 1', (simplify(1 / sin(pi / 4)), simplify(sqrt(2) * cos(pi / 4))), (sqrt(2), 1))

# ---- 09 activities
lam = symbols('lambda')
V, g = x * y * z, x * y + 2 * x * z + 2 * y * z - 12
sol = solve([diff(V, v) - lam * diff(g, v) for v in (x, y, z)] + [g], [x, y, z, lam], dict=True)
pos = [d for d in sol if all(d[v].is_positive for v in (x, y, z))]
check('09.5 open box, 12 m^2: x = y = 2, z = 1, V = 4, lambda = 1/2',
      [(d[x], d[y], d[z], V.subs(d), d[lam]) for d in pos], [(2, 2, 1, 4, R(1, 2))])
Sb = symbols('S', positive=True)
Vbest = (Sb / 3) ** R(3, 2) / 2  # x = y = sqrt(S/3), z = x/2
check('09.5 lambda = dV*/dS at S = 12', diff(Vbest, Sb).subs(Sb, 12), R(1, 2))
check('09.5 Vbest(12) = 4', Vbest.subs(Sb, 12), 4)
check('09.6 reversed order gives (e - 1)/2', integrate(integrate(exp(y**2), (x, 0, y)), (y, 0, 1)), (E - 1) / 2)
dr, dth, r1 = symbols('dr dth r1', positive=True)
cell = integrate(r, (r, r1, r1 + dr)) * dth
check('09.7 polar cell area = dr dth (middle radius)', simplify(cell - dr * dth * (r1 + dr / 2)), 0)
check('09.7 disc area with the factor r is pi R^2', integrate(integrate(r, (r, 0, a)), (th, 0, 2 * pi)), pi * a**2)
inv = Matrix([x, y, z]) / sqrt(x**2 + y**2 + z**2) ** 3
check('09.11 div r/|r|^3 = 0 away from 0', simplify(div(tuple(inv))), 0)
# on the sphere of radius a about 0, F·n = 1/a^2 and dS = a^2 sin(phi) dphi dtheta
check('09.11 flux of r/|r|^3 through a sphere of any radius about 0 = 4pi',
      integrate(integrate((1 / ap**2) * ap**2 * sin(ph), (ph, 0, pi)), (th, 0, 2 * pi)), 4 * pi)
check('09.11 cube [-1,1]^3, F = (x,y,z): volume side = 24',
      integrate(div((x, y, z)), (x, -1, 1), (y, -1, 1), (z, -1, 1)), 24)
# surface side, face by face: on x = ±1 the outward F·n is 1, and likewise for y and z
check('09.11 cube [-1,1]^3, F = (x,y,z): surface side = 24',
      sum(integrate(integrate(1, (u, -1, 1)), (w, -1, 1)) for u, w in [(y, z)] * 2 + [(x, z)] * 2 + [(x, y)] * 2), 24)

print(f'\n{len(failures)} failed' if failures else '\nall checks passed')
sys.exit(1 if failures else 0)
