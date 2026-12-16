// Milestone 3D, work package 3D.3: parametric surfaces, scalar surface integrals and flux (calc/surfint.js).
// The independent SymPy/mpmath check covers many more cases; these are the properties the explorers rely on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../../assets/kv/calc/sym.js';
import { field } from '../../assets/kv/calc/vector.js';
import { surface, at, singularAt, scalarSurface, area, flux, SURFACES } from '../../assets/kv/calc/surfint.js';

const close = (a, b, tol = 1e-7) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);
const one = (src) => S.fromText(src, ['x', 'y', 'z']);
const B = (k) => ({ u: SURFACES[k].u, v: SURFACES[k].v });

test('the tangent vectors and their cross product are the derivatives of the parameterization', () => {
  const srf = surface(['u + v', 'u - v', 'u*v']);
  assert.deepEqual(srf.ru.map((E) => S.pretty(E.expr)), ['1', '1', 'v']);
  assert.deepEqual(srf.rv.map((E) => S.pretty(E.expr)), ['1', '−1', 'u']);
  // (1, 1, v) × (1, −1, u) = (u + v, v − u, −2)
  const info = at(srf, { u: '2', v: '3' });
  const got = info.cross.map((r) => r.value);
  close(got[0], 5); close(got[1], 1); close(got[2], -2);
  close(info.stretch.value, Math.hypot(5, 1, 2));
});

test('the stretch is the length of the cross product, and the square is exact where the components are', () => {
  const srf = surface(SURFACES.cylinder.srcs);
  const info = at(srf, { u: 'pi/3', v: '0' });
  assert.equal(info.stretchSquared.kind, 'exact');
  assert.equal(info.stretchSquared.text, '1');
  close(info.stretch.value, 1);
});

test('areas of surfaces that are known in closed form', () => {
  const cases = [['plane', 4], ['cylinder', 4 * Math.PI], ['sphere', 4 * Math.PI], ['disc', Math.PI],
    ['cone', Math.PI * Math.SQRT2], ['torus', 4 * Math.PI * Math.PI * 2]];
  for (const [k, want] of cases) close(area(surface(SURFACES[k].srcs), B(k), { budget: 400000 }).value, want, 1e-6);
});

test('a surface covered twice has twice the area, because these integrals count what is covered', () => {
  const once = area(surface(SURFACES.cylinder.srcs), B('cylinder'), { budget: 400000 });
  const twice = area(surface(SURFACES.twice.srcs), B('twice'), { budget: 400000 });
  close(twice.value, 2 * once.value, 1e-6);
});

test('the flux of (x, y, z) out of the unit sphere is 4π, and reversing the surface changes its sign', () => {
  const srf = surface(SURFACES.sphere.srcs), F = field(['x', 'y', 'z'], ['x', 'y', 'z']);
  const out = flux(srf, F, B('sphere'), { budget: 400000 });
  close(out.value, 4 * Math.PI, 1e-6);
  const back = flux(srf, F, B('sphere'), { reversed: true, budget: 400000 });
  close(back.value, -4 * Math.PI, 1e-6);
  assert.equal(out.orientation, 'as parameterized');
  assert.equal(back.orientation, 'reversed');
});

test('a scalar surface integral has no orientation to reverse', () => {
  const srf = surface(SURFACES.sphere.srcs);
  const r = scalarSurface(srf, one('1'), B('sphere'), { budget: 400000 });
  assert.equal(r.orientation, 'none');
});

test('a field tangent to the surface has no flux through it at all', () => {
  const srf = surface(SURFACES.cylinder.srcs), F = field(['-y', 'x', '0'], ['x', 'y', 'z']);
  const r = flux(srf, F, B('cylinder'), { budget: 400000 });
  assert.equal(r.kind, 'exact');
  close(r.value, 0, 1e-12);
});

test('a flux that cancels is zero without the field being tangent anywhere', () => {
  const srf = surface(SURFACES.sphere.srcs), F = field(['0', '0', '1'], ['x', 'y', 'z']);
  const r = flux(srf, F, B('sphere'), { budget: 400000 });
  close(r.value, 0, 1e-9);
  // the two halves separately are not zero: this is cancellation, not tangency
  const top = flux(srf, F, { u: ['0', 'pi/2'], v: ['0', '2*pi'] }, { budget: 400000 });
  close(top.value, Math.PI, 1e-7);
});

test('the flux of a polynomial field through a polynomial surface is exact', () => {
  const srf = surface(['u', 'v', '0']), F = field(['0', '0', 'x^2 + y^2'], ['x', 'y', 'z']);
  const r = flux(srf, F, { u: ['0', '1'], v: ['0', '1'] }, { budget: 400000 });
  assert.equal(r.kind, 'exact');
  close(r.value, 2 / 3, 1e-12);
});

test('a singular parameterization is recognized, and the surface being smooth there is a separate question', () => {
  const sph = surface(SURFACES.sphere.srcs);
  assert.equal(singularAt(sph, { u: '0', v: '1' }).kind, 'singular');      // the pole: the surface is smooth there
  assert.equal(singularAt(sph, { u: 'pi/2', v: '1' }).kind, 'regular');
  const cone = surface(SURFACES.cone.srcs);
  assert.equal(singularAt(cone, { u: '0', v: '2' }).kind, 'singular');     // the tip: the surface has a point there
  assert.equal(singularAt(cone, { u: '1/2', v: '2' }).kind, 'regular');
  const disc = surface(SURFACES.disc.srcs);
  assert.equal(singularAt(disc, { u: '0', v: '1' }).kind, 'singular');     // flat and smooth, singular parameters
});

test('the second parameter may run between bounds that depend on the first', () => {
  const srf = surface(['u', 'v', '0']);
  // the triangle 0 ≤ v ≤ u ≤ 1 in a flat plane: half the unit square
  const half = area(srf, { u: ['0', '1'], v: ['0', 'u'] }, { budget: 200000 });
  close(half.value, 0.5, 1e-9);
  assert.deepEqual(srf.params, ['u', 'v']);
  assert.equal(S.text(srf.comps[0].expr).includes('x'), false);
});

test('a surface that cannot be read is refused rather than guessed at', () => {
  assert.throws(() => surface(['u', 'v']), /three/i);
  assert.throws(() => surface(['u', 'v', 'w']), /w/);
});
