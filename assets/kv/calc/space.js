// Points, distances and spheres in space, exactly (Milestone 3A, explorer A1).
//
// Coordinates are rationals (Linearia's Q: whole numbers, fractions and decimals are exact). A distance is the square
// root of a rational, written in simplest form r·√f with f square-free (Linearia's sqrtQ), so |PQ| = √14 or 3 or
// (3/2)√2 is exact and two distances are equal exactly when their squares are. Nothing here rounds.
import { Q } from '../la/rational.js';
import { sqrtQ } from '../la/eig2.js';

const AXES = ['x', 'y', 'z'];
export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
// The usual numbering: octants I–IV above the xy-plane counterclockwise from (+, +), V–VIII below them in the same order.
const SIGNS = [[1, 1, 1], [-1, 1, 1], [-1, -1, 1], [1, -1, 1], [1, 1, -1], [-1, 1, -1], [-1, -1, -1], [1, -1, -1]];

export const q = (x) => Q.of(x);

// Where a point is: an octant (by the signs of its coordinates), or the coordinate plane or axis it lies in, or the
// origin. A point on a coordinate plane is in no octant.
export function octant(p) {
  const s = p.map((c) => q(c).sign()), zeros = s.map((v, i) => (v === 0 ? AXES[i] : null)).filter(Boolean);
  if (zeros.length === 3) return { kind: 'origin', text: 'the origin, in no octant' };
  if (zeros.length === 2) { const axis = AXES.find((a) => !zeros.includes(a)); return { kind: 'axis', axis, text: `on the ${axis}-axis, in no octant` }; }
  if (zeros.length === 1) { const plane = AXES.filter((a) => a !== zeros[0]).join(''); return { kind: 'plane', plane, text: `in the ${plane}-plane, in no octant` }; }
  const n = SIGNS.findIndex((t) => t.every((v, i) => v === s[i])) + 1;
  return { kind: 'octant', n, roman: ROMAN[n - 1], text: `octant ${ROMAN[n - 1]} (${s.map((v) => (v > 0 ? '+' : '−')).join(', ')})` };
}
export const signsOfOctant = (n) => SIGNS[n - 1].slice();

// The square root of a rational, exactly: { sq, rational } or { sq, coef, f } with √sq = coef·√f, f square-free.
export function root(sq) {
  sq = q(sq);
  if (sq.sign() < 0) throw new RangeError('the square of a distance cannot be negative');
  const r = sqrtQ(sq);
  return r.rational ? { sq, rational: r.rational, complete: r.complete !== false } : { sq, coef: r.coef, f: r.f, complete: r.complete };
}
export const rootValue = (r) => (r.rational ? r.rational.toNumber() : r.coef.toNumber() * Math.sqrt(Number(r.f)));
// "3", "√14", "3√2", "(3/2)√2" written as "3√2/2", "√3/2"
export function rootText(r) {
  if (r.rational) return r.rational.toString();
  const n = r.coef.n, d = r.coef.d, num = `${n === 1n ? '' : n.toString()}√${r.f}`;
  return d === 1n ? num : `${num}/${d}`;
}
// For screen readers: "the square root of 14", "3 times the square root of 2, over 2"
export function rootSpeech(r) {
  if (r.rational) return r.rational.toString().replace('−', 'minus ').replace('/', ' over ');
  const n = r.coef.n, d = r.coef.d, num = `${n === 1n ? '' : `${n} times `}the square root of ${r.f}`;
  return d === 1n ? num : `${num}, over ${d}`;
}

export const sub = (a, b) => a.map((x, i) => q(x).sub(q(b[i])));
export const dot = (a, b) => a.reduce((s, x, i) => s.add(q(x).mul(q(b[i]))), Q.ZERO);
// |PQ|² and |PQ| exactly, with the box whose diagonal it is (edges |Δx|, |Δy|, |Δz|).
export function distance(P, R) {
  const d = sub(R, P), sq = dot(d, d);
  return { delta: d, edges: d.map((x) => x.abs()), sq, root: root(sq) };
}
export const midpoint = (P, R) => P.map((x, i) => q(x).add(q(R[i])).div(2));

// A sphere from x² + y² + z² + Dx + Ey + Fz = G by completing the square in each variable:
//   (x + D/2)² + (y + E/2)² + (z + F/2)² = G + (D² + E² + F²)/4.
// The right side is the radius squared when it is positive; 0 gives a single point; negative, no point at all.
export function completeSquare(D, E, F, G) {
  [D, E, F, G] = [D, E, F, G].map(q);
  const half = [D, E, F].map((c) => c.div(2)), centre = half.map((h) => h.neg());
  const add = half.map((h) => h.mul(h)), R2 = add.reduce((s, x) => s.add(x), G);
  const steps = AXES.map((v, i) => ({ variable: v, coefficient: [D, E, F][i], half: half[i], added: add[i] }));
  const kind = R2.sign() > 0 ? 'sphere' : R2.isZero() ? 'point' : 'empty';
  return { centre, R2, kind, radius: kind === 'sphere' ? root(R2) : null, steps };
}

// Inside, on or outside a sphere with centre C and radius² R2, decided exactly by comparing |PC|² with R².
export function membership(P, C, R2) {
  const d = dot(sub(P, C), sub(P, C)), c = d.cmp(q(R2));
  return { d2: d, where: c < 0 ? 'inside' : c === 0 ? 'on' : 'outside' };
}
