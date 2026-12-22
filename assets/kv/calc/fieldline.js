// Flow lines (streamlines) of a vector field, for Calculo 3D (Milestone 3D).
//
// A flow line solves r′(s) = F(r(s)). It is integrated with the classical fourth-order Runge–Kutta step, taken twice
// at half size as well as once at full size: the difference between the two is the step's error estimate, which sets
// the next step (step doubling, order 4, with the usual safety factor). Every line is bounded — by a step count, by
// a total length, by the drawing box and by the field's own domain — so no line can run for ever and none is drawn
// through a place where the field is not defined.
//
// Steps are taken in arc length, not in time: the field is divided by its own length, so a line is drawn at an even
// spacing whether the field is long or short there, and a line through a place where |F| is tiny does not stall.
// Where that length falls below `rest`, the line stops: it has reached a stationary point.
//
// The domain is checked over the whole box the step spans, with the interval arithmetic of enclose.js, not only at
// its ends. A step whose box is not wholly inside the domain is halved and tried again, down to `minStep`; if it
// still does not fit, the line stops there and says so. That is what keeps a line from jumping over a hole in the
// domain, which a check at the ends alone would miss.

const sub = (a, b) => a.map((c, i) => c - b[i]);
const add = (a, b, k = 1) => a.map((c, i) => c + k * b[i]);
const len = (a) => Math.hypot(...a);
const finite = (a) => a !== null && a.every(Number.isFinite);

export const STOP = {
  closed: 'the flow line came back to where it started: a closed orbit',
  rest: 'a stationary point: the field is zero, or too small to tell from zero, here',
  undefinedField: 'the field is not defined here',
  domain: 'the flow line reached a place where the field is not defined',
  box: 'the flow line left the box',
  steps: 'the step limit was reached',
  length: 'the length limit was reached',
  unstable: 'the step could not be made small enough to keep the error in hand',
  cancelled: 'the calculation was stopped',
};

// Shared classical RK4 stages. A flow supplies an arc-length direction,
// a time-domain IVP supplies (1, f). Each caller owns its step policy.
export function rk4Step(unit, p, h) {
  const k1 = unit(p); if (!k1 || !k1.dir) return k1 && !k1.dir ? 'rest' : null;
  const k2 = unit(add(p, k1.dir, h / 2)); if (!k2 || !k2.dir) return k2 && !k2.dir ? 'rest' : null;
  const k3 = unit(add(p, k2.dir, h / 2)); if (!k3 || !k3.dir) return k3 && !k3.dir ? 'rest' : null;
  const k4 = unit(add(p, k3.dir, h)); if (!k4 || !k4.dir) return k4 && !k4.dir ? 'rest' : null;
  return p.map((c, i) => c + (h / 6) * (k1.dir[i] + 2 * k2.dir[i] + 2 * k3.dir[i] + k4.dir[i]));
}

// flowLine(fld, start, options) → { points, stop, reason, length, steps, direction }
// options: direction 1 (with the field) or −1 (against it); box as { x: [lo, hi], … } for the variables of fld;
// maxSteps, maxLength, step (first step), minStep, maxStep, atol and rtol (the error allowed in a step, absolute
// and relative to the distance from the origin), rest, cancelled() → true to stop.
export function flowLine(fld, start, {
  direction = 1, box = null, maxSteps = 2000, maxLength = 40, step = 0.05, minStep = 1e-4, maxStep = 0.25,
  atol = 1e-8, rtol = 1e-6, rest = 1e-7, cancelled = null,
} = {}) {
  const n = fld.variables.length, p0 = start.slice(0, n);
  const points = [p0.slice()];
  const out = (p) => box && fld.variables.some((v, i) => p[i] < box[v][0] - 1e-12 || p[i] > box[v][1] + 1e-12);
  // the unit field: the direction of F, with its own length reported so a stationary point can be seen
  const unit = (p) => {
    const v = fld.F(p);
    if (!finite(v)) return null;
    const L = len(v);
    return L <= rest ? { dir: null, L } : { dir: v.map((c) => (direction * c) / L), L };
  };
  const first = unit(p0);
  if (!first) return { points, stop: 'undefinedField', reason: STOP.undefinedField, length: 0, steps: 0, direction };
  if (!first.dir) return { points, stop: 'rest', reason: STOP.rest, length: 0, steps: 0, direction, fieldLength: first.L };
  if (out(p0)) return { points, stop: 'box', reason: STOP.box, length: 0, steps: 0, direction };

  const rk4 = (p, h) => rk4Step(unit, p, h);
  // the box a step spans, widened a little, as the domain decider wants it
  const spanned = (a, b) => fld.variables.map((_, i) => {
    const lo = Math.min(a[i], b[i]), hi = Math.max(a[i], b[i]), pad = Math.max(1e-9, (hi - lo) * 0.02);
    return [lo - pad, hi + pad];
  });
  const insideDomain = (a, b) => {
    try { return fld.definedOn(spanned(a, b)) === 'inside'; } catch (e) { return false; }
  };

  let p = p0.slice(), h = Math.min(step, maxStep), total = 0, steps = 0, stop = 'steps';
  while (steps < maxSteps && total < maxLength) {
    if (cancelled && cancelled()) { stop = 'cancelled'; break; }
    let moved = null, tries = 0, accepted = 0, allow = atol + rtol * Math.max(1e-12, len(p));
    while (tries < 40) {
      tries++;
      const big = rk4(p, h);
      if (big === 'rest') { stop = 'rest'; break; }
      const halfA = big === null ? null : rk4(p, h / 2);
      if (halfA === 'rest') { stop = 'rest'; break; }
      const small = halfA && halfA !== null ? rk4(halfA, h / 2) : null;
      if (small === 'rest') { stop = 'rest'; break; }
      const bad = big === null || small === null || !finite(big) || !finite(small);
      const err = bad ? Infinity : len(sub(big, small));
      if (!bad && err <= allow && insideDomain(p, small)) { moved = small; accepted = err; break; }
      if (h <= minStep) { stop = bad || err > allow ? 'unstable' : 'domain'; break; }
      h = Math.max(minStep, h / 2);
    }
    if (stop === 'rest' || stop === 'unstable' || stop === 'domain') break;
    if (!moved) { stop = 'unstable'; break; }
    const d = len(sub(moved, p));
    if (out(moved)) {   // stop on the edge of the box, not past it
      const edge = clipToBox(p, moved, fld.variables, box);
      if (edge && len(sub(edge, p)) > 1e-12 && insideDomain(p, edge)) { points.push(edge); total += len(sub(edge, p)); steps++; }
      stop = 'box'; break;
    }
    if (total + d > maxLength) {   // stop exactly at the length limit: one more step of just the length that is left
      const rest2 = maxLength - total;
      if (rest2 > 1e-12) {
        const end = rk4(p, rest2);
        if (end && end !== 'rest' && finite(end) && !out(end) && insideDomain(p, end)) { points.push(end); total = maxLength; steps++; }
      }
      stop = 'length'; break;
    }
    points.push(moved); total += d; steps++; p = moved;
    // a closed orbit: back within one step of the start, after going far enough to have gone round
    if (total > 8 * Math.max(h, minStep) && len(sub(moved, p0)) <= Math.max(h, 1e-3)) {
      // close it exactly on the point it started from, so the length reported is the length of the orbit
      total += len(sub(moved, p0)); points.push(p0.slice()); stop = 'closed'; break;
    }
    // the next step, from the error this one actually made: the step-doubling rule for a fourth-order method
    // (exponent 1/5), never more than doubling and never outside [minStep, maxStep]
    h = Math.min(maxStep, Math.max(minStep, h * Math.min(2, 0.9 * Math.pow(allow / Math.max(accepted, allow * 1e-3), 1 / 5))));
    if (total >= maxLength) { stop = 'length'; break; }
    if (steps >= maxSteps) { stop = 'steps'; break; }
  }
  const last = unit(p);
  return {
    points, stop, reason: STOP[stop], length: total, steps, direction,
    fieldLength: last && Number.isFinite(last.L) ? last.L : null,
    closed: points.length > 8 && len(sub(points[points.length - 1], p0)) < 1e-2 * Math.max(1, total),
  };
}

// both ways from one point, joined: against the field first, then with it
export function flowThrough(fld, start, opts = {}) {
  const back = flowLine(fld, start, { ...opts, direction: -1 });
  const fwd = flowLine(fld, start, { ...opts, direction: 1 });
  return {
    points: [...back.points.slice(1).reverse(), ...fwd.points],
    back, forward: fwd,
    stops: [back.stop, fwd.stop],
    length: back.length + fwd.length,
  };
}

// where the segment from a to b leaves the box
function clipToBox(a, b, variables, box) {
  if (!box) return null;
  let t = 1;
  variables.forEach((v, i) => {
    const d = b[i] - a[i];
    if (Math.abs(d) < 1e-15) return;
    for (const edge of box[v]) { const s = (edge - a[i]) / d; if (s > 0 && s < t) t = s; }
  });
  const p = a.map((c, i) => c + t * (b[i] - c));
  return p.every(Number.isFinite) ? p : null;
}
