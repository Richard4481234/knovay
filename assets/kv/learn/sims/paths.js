// "Does the path matter?" (Milestone 3D, Calculo 3D): three fields and three paths between the same two points, all
// worked out exactly. The two points are (r, 0) and (r cos θ, r sin θ).
//
//   gradient F = (2x, 2y) = ∇(x² + y²)   every path gives φ(end) − φ(start) = 0, because both ends are at radius r
//   rotation F = (−y, x)                 curl 2, so the path matters: the work is twice the signed area swept out
//   vortex   F = (−y, x)/(x² + y²)       curl 0 wherever it is defined, and the work is the change in the polar
//                                        angle along the path, whatever the radius
//
// Exactly, for the three paths:
//                      short arc (anticlockwise, angle θ)   long arc (clockwise, angle θ − 2π)   chord
//   gradient                     0                                   0                             0
//   rotation                  r²θ                              r²(θ − 2π)                   r² sin θ
//   vortex                      θ                                θ − 2π                          θ
// The vortex agrees on the two paths that do not go round the origin, and differs by exactly 2π on the one that
// does: zero curl gives path independence only where the paths can be slid into each other without leaving the
// field's domain.
import { SIMS } from './manifest.js';
import { h, s as svgEl, fmt, numberControl, choiceControl, readouts, adapter } from './common.js';

const M = SIMS.paths;
const FIELDS = {
  gradient: { label: 'F = (2x, 2y), a gradient field', curl: 0, phi: (x, y) => x * x + y * y, conservative: 1, hole: 0 },
  rotation: { label: 'F = (−y, x), pure rotation', curl: 2, phi: null, conservative: 0, hole: 0 },
  vortex: { label: 'F = (−y, x)/(x² + y²), the vortex', curl: 0, phi: null, conservative: 0, hole: 1 },
};
export function pathsState(v) {
  const { field, path } = v, r = v.r, th = v.theta;
  const f = FIELDS[field];
  const work = {
    gradient: { short: 0, long: 0, chord: 0 },
    rotation: { short: r * r * th, long: r * r * (th - 2 * Math.PI), chord: r * r * Math.sin(th) },
    vortex: { short: th, long: th - 2 * Math.PI, chord: th },
  }[field];
  const encloses = path === 'long' ? 1 : 0;
  return {
    field, path, r, theta: th, curl: f.curl, hole: f.hole,
    work: work[path], workShort: work.short, workLong: work.long, workChord: work.chord,
    phi: f.phi ? f.phi(r * Math.cos(th), r * Math.sin(th)) - f.phi(r, 0) : null,
    sameAsShort: Math.abs(work[path] - work.short) < 1e-12 ? 1 : 0,
    loopShortLong: work.short - work.long, loopShortChord: work.short - work.chord,
    encloses, independentHere: Math.abs(work.short - work.chord) < 1e-12 ? 1 : 0,
  };
}
export function mount(slotParent, init = {}) {
  const values = { field: 'vortex', path: 'short', r: 1, theta: 2, ...init };
  const root = h('div', { class: 'kl-sim kl-sim--paths' });
  const id = `kl-pa-${Math.random().toString(36).slice(2, 7)}`;
  const svg = svgEl('svg', { class: 'kl-sim-svg c3-map', viewBox: '0 0 400 400', role: 'img', 'aria-labelledby': `${id}-t`, 'aria-describedby': `${id}-d` });
  const title = h('p', { class: 'kl-vh', id: `${id}-t`, text: 'Three paths between the same two points' });
  const desc = h('p', { class: 'kl-sim-caption', id: `${id}-d` });
  const c = {
    field: choiceControl('field', M.controls.field, values.field, (v) => c.field.onInput(v), { gradient: 'a gradient field', rotation: 'pure rotation', vortex: 'the vortex' }),
    path: choiceControl('path', M.controls.path, values.path, (v) => c.path.onInput(v), { short: 'the short arc', long: 'the long way round', chord: 'the straight chord' }),
    r: numberControl('r', M.controls.r, values.r, (v) => c.r.onInput(v)),
    theta: numberControl('theta', M.controls.theta, values.theta, (v) => c.theta.onInput(v)),
  };
  const ro = readouts([['work', 'Work along your path'], ['workShort', 'Along the short arc'], ['workChord', 'Along the chord'], ['workLong', 'The long way round'],
    ['phi', 'φ(end) − φ(start)'], ['curl', 'curl F'], ['loopShortLong', 'Short arc minus the long way round']]);
  const live = h('p', { class: 'kl-sim-live kl-vh', 'aria-live': 'polite' });
  root.append(h('div', { class: 'kl-sim-stage' }, h('figure', { class: 'kl-sim-fig' }, svg, title, desc)),
    h('div', { class: 'kl-sim-panel' }, h('div', { class: 'kl-sim-controls' }, c.field.el, c.path.el, c.r.el, c.theta.el), ro.el, live));
  slotParent.append(root);

  const LIM = 2.2, X = (x) => 200 + (x / LIM) * 175, Y = (y) => 200 - (y / LIM) * 175;
  const arcPath = (r, from, to) => {
    const n = 120, out = [];
    for (let k = 0; k <= n; k++) { const t = from + ((to - from) * k) / n; out.push(`${X(r * Math.cos(t)).toFixed(1)} ${Y(r * Math.sin(t)).toFixed(1)}`); }
    return `M${out.join('L')}`;
  };
  function draw(st) {
    const F = { gradient: (x, y) => [2 * x, 2 * y], rotation: (x, y) => [-y, x], vortex: (x, y) => { const d = x * x + y * y; return d < 1e-6 ? null : [-y / d, x / d]; } }[st.field];
    let p = `<path class="c3-grid" d="M${X(-LIM)} ${Y(0)}L${X(LIM)} ${Y(0)}M${X(0)} ${Y(-LIM)}L${X(0)} ${Y(LIM)}"/>`;
    const n = 11, step = (2 * LIM) / n, pts = [];
    let max = 1e-9;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = -LIM + (i + 0.5) * step, y = -LIM + (j + 0.5) * step, v = F(x, y);
      if (v) { pts.push([x, y, v]); max = Math.max(max, Math.hypot(...v)); }
    }
    for (const [x, y, v] of pts) {
      const k = (step * 0.9 * Math.min(1, Math.hypot(...v) / max)) / (Math.hypot(...v) || 1);
      const x1 = X(x), y1 = Y(y), x2 = X(x + v[0] * k), y2 = Y(y + v[1] * k);
      p += `<path class="c3-farrow" style="opacity:${(0.3 + 0.6 * Math.min(1, Math.hypot(...v) / max)).toFixed(2)}" d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}"/>`;
    }
    const A = [st.r, 0], B = [st.r * Math.cos(st.theta), st.r * Math.sin(st.theta)];
    p += `<path class="c3-pathB" d="${arcPath(st.r, 0, st.theta)}"/>`;
    p += `<path class="c3-pathB" d="${arcPath(st.r, 0, st.theta - 2 * Math.PI)}"/>`;
    p += `<path class="c3-pathB" d="M${X(A[0])} ${Y(A[1])}L${X(B[0])} ${Y(B[1])}"/>`;
    const chosen = st.path === 'chord' ? `M${X(A[0])} ${Y(A[1])}L${X(B[0])} ${Y(B[1])}` : arcPath(st.r, 0, st.path === 'long' ? st.theta - 2 * Math.PI : st.theta);
    p += `<path class="c3-pathA" d="${chosen}"/>`;
    if (st.hole) p += `<circle class="c3-hole" cx="${X(0)}" cy="${Y(0)}" r="5"/>`;
    p += `<circle class="c3-endA" cx="${X(A[0])}" cy="${Y(A[1])}" r="6"/><circle class="c3-endB" cx="${X(B[0])}" cy="${Y(B[1])}" r="6"/>`;
    svg.innerHTML = p;
    desc.textContent = `${FIELDS[st.field].label}, drawn as grey arrows${st.hole ? ' with the origin left out and marked in red, because the field is not defined there' : ''}. Three faint paths run from (${fmt(st.r, 2)}, 0), the hollow circle, to the filled circle at angle ${fmt(st.theta, 2)} radians: the short arc, the long way round, and the straight chord. Your choice, ${{ short: 'the short arc', long: 'the long way round', chord: 'the chord' }[st.path]}, is drawn solid.`;
  }
  const F = {
    work: (st) => fmt(st.work, 5), workShort: (st) => fmt(st.workShort, 5), workChord: (st) => fmt(st.workChord, 5), workLong: (st) => fmt(st.workLong, 5),
    phi: (st) => (st.phi === null ? 'there is no potential for this field on the whole of its domain' : fmt(st.phi, 5)),
    curl: (st) => `${fmt(st.curl, 3)}${st.curl === 0 ? ' everywhere it is defined' : ''}`,
    loopShortLong: (st) => `${fmt(st.loopShortLong, 5)}${st.hole && Math.abs(st.loopShortLong - 2 * Math.PI) < 1e-9 ? ' — exactly 2π, and the loop goes round the missing point' : ''}`,
  };
  const describe = (st) => `${FIELDS[st.field].label}, ${{ short: 'short arc', long: 'the long way round', chord: 'chord' }[st.path]}: work ${fmt(st.work, 4)}.`;
  const ad = adapter({ root, controls: c, values, ro, compute: (v) => pathsState(v), draw, describe, readout: (st) => ro.update(st, F) });
  ad.update(false);
  return ad;
}
