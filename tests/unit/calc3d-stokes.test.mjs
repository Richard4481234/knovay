// Milestone 3D, work package 3D.4: Stokes' theorem and the divergence theorem (calc/stokes.js). The independent
// SymPy/mpmath check covers many more cases; these are the properties the two explorers rely on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../../assets/kv/calc/sym.js';
import { field } from '../../assets/kv/calc/vector.js';
import { surface, SURFACES } from '../../assets/kv/calc/surfint.js';
import { stokes, boundary, divergenceTheorem, divVolume, outwardFlux, SOLIDS, troubleOn, boxesOf } from '../../assets/kv/calc/stokes.js';

const close = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);
const B = (k) => ({ u: SURFACES[k].u, v: SURFACES[k].v });
const SPIN = () => field(['-y', 'x', '0'], ['x', 'y', 'z']);

test('the four edges of the rectangle of parameters are traced anticlockwise, in that order', () => {
  const e = boundary(surface(['u', 'v', '0']), { u: ['0', '1'], v: ['0', '2'] });
  assert.deepEqual(e.map((x) => x.name), ['the bottom edge', 'the right edge', 'the top edge', 'the left edge']);
  // the bottom edge runs u from 0 to 1 at v = 0; the top edge runs back
  assert.equal(S.text(e[0].exprs[1]), '0');
  assert.equal(e[0].where, 'v = 0, u from 0 to 1');
  assert.equal(e[2].where, 'v = 2, u from 1 to 0');
});

test('an edge that lands on a single point, and a pair of edges that form a seam, are both recognized', () => {
  const sph = boundary(surface(SURFACES.sphere.srcs), B('sphere'));
  assert.equal(sph.filter((e) => e.still).length, 2, 'both poles are single points');
  assert.equal(sph.filter((e) => e.seam).length, 2, 'the two edges along v = 0 and v = 2π are a seam');
  const flat = boundary(surface(['u', 'v', '0']), { u: ['0', '1'], v: ['0', '1'] });
  assert.equal(flat.filter((e) => e.still || e.seam).length, 0, 'a flat square has four real edges');
});

test('Stokes: the flux of the curl through a cap equals the work round its boundary', () => {
  for (const k of ['hemisphere', 'disc', 'paraboloid', 'cone']) {
    const r = stokes(surface(SURFACES[k].srcs), SPIN(), B(k));
    close(r.surfaceSide.value, 2 * Math.PI, 1e-6);
    close(r.boundarySide.value, 2 * Math.PI, 1e-6);
    assert.equal(r.comparison.kind, 'agree', k);
  }
});

test('Stokes: turning the surface over changes the sign of both sides together', () => {
  const srf = surface(SURFACES.hemisphere.srcs);
  const a = stokes(srf, SPIN(), B('hemisphere'));
  const b = stokes(srf, SPIN(), B('hemisphere'), { reversed: true });
  close(b.surfaceSide.value, -a.surfaceSide.value, 1e-9);
  close(b.boundarySide.value, -a.boundarySide.value, 1e-9);
  assert.equal(b.comparison.kind, 'agree');
  assert.equal(b.orientation, 'reversed');
});

test('Stokes: a closed surface has no boundary, and both sides are zero however large the curl', () => {
  for (const k of ['sphere', 'torus']) {
    const r = stokes(surface(SURFACES[k].srcs), SPIN(), B(k));
    assert.equal(r.closed, true, k);
    close(r.boundarySide.value, 0, 1e-9);
    close(r.surfaceSide.value, 0, 1e-6);
    assert.ok(r.curl.comps.some((c) => S.text(c.expr) !== '0'), 'the curl itself is not zero');
  }
});

test('Stokes: a field in the plane is refused rather than guessed at', () => {
  const r = stokes(surface(SURFACES.disc.srcs), field(['-y', 'x'], ['x', 'y']), B('disc'));
  assert.match(r.error || '', /three components/);
});

test('the divergence theorem holds on every solid for several fields', () => {
  const cases = [['box', { a: 1, h: 1 }], ['ball', { R: 1 }], ['cylinder', { R: 1, h: 2 }], ['cone', { R: 1, h: 1 }], ['halfBall', { R: 1 }]];
  for (const Fs of [['x', 'y', 'z'], ['0', '0', 'z'], ['-y', 'x', '0'], ['y', 'z', 'x']]) {
    const F = field(Fs, ['x', 'y', 'z']);
    for (const [k, vals] of cases) {
      const r = divergenceTheorem(SOLIDS[k], vals, F, surface);
      assert.equal(r.comparison.kind, 'agree', `${k} with (${Fs.join(', ')}): ${r.volumeSide.value} against ${r.boundarySide.value}`);
    }
  }
});

test('the divergence theorem: known volumes come out of a field whose divergence is 1', () => {
  const F = field(['0', '0', 'z'], ['x', 'y', 'z']);
  const want = { box: 8, ball: (4 / 3) * Math.PI, cylinder: 2 * Math.PI, cone: Math.PI / 3, halfBall: (2 / 3) * Math.PI };
  const vals = { box: { a: 1, h: 1 }, ball: { R: 1 }, cylinder: { R: 1, h: 2 }, cone: { R: 1, h: 1 }, halfBall: { R: 1 } };
  for (const k of Object.keys(want)) {
    close(divVolume(SOLIDS[k], vals[k], F).value, want[k], 1e-6);
    close(outwardFlux(SOLIDS[k], vals[k], F, surface).total.value, want[k], 1e-6);
  }
});

test('every piece of every boundary is turned outward: the flux of (x, y, z) out of each is never negative', () => {
  const F = field(['x', 'y', 'z'], ['x', 'y', 'z']);
  for (const [k, vals] of [['box', { a: 1, h: 1 }], ['cylinder', { R: 1, h: 2 }], ['cone', { R: 1, h: 1 }], ['halfBall', { R: 1 }]]) {
    for (const p of outwardFlux(SOLIDS[k], vals, F, surface).pieces) {
      assert.ok(p.result.value >= -1e-9, `${k}, ${p.name}: ${p.result.value}`);
    }
  }
});

test('a divergence-free field leaves nothing, while its individual pieces need not be zero', () => {
  const F = field(['x', '-y', '0'], ['x', 'y', 'z']);
  const r = divergenceTheorem(SOLIDS.box, { a: 1, h: 1 }, F, surface);
  close(r.volumeSide.value, 0, 1e-9);
  close(r.boundarySide.value, 0, 1e-9);
  assert.ok(r.pieces.some((p) => Math.abs(p.result.value) > 0.5), 'the faces are not individually zero');
});

test('the hypotheses are tested, and a field with a hole in its domain is caught', () => {
  const good = troubleOn(field(['x', 'y', 'z'], ['x', 'y', 'z']), boxesOf([[-1, -1, -1], [1, 1, 1]], 3));
  assert.equal(good.kind, 'none');
  const bad = field(['x/(x^2 + y^2 + z^2)', '0', '0'], ['x', 'y', 'z']);
  assert.equal(troubleOn(bad, boxesOf([[-1, -1, -1], [1, 1, 1]], 3)).kind, 'trouble');
});
