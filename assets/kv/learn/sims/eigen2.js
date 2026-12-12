// "Discover an eigenvector" (Milestone 2C): a 2 × 2 matrix A (entries in halves) and a unit vector v that the learner
// turns, by dragging its tip round the circle or with the direction slider. The drawing shows v, A·v and the line
// through v, so the learner can see when A·v falls on that line (an eigenvector) and whether it points the same way
// (positive eigenvalue), the opposite way (negative) or collapses to 0 (zero). The real eigen-directions are drawn
// only when the lesson allows it ("showDirs"); a matrix with no real eigenvalues has none to draw, and none are made up.
import { SIMS } from './manifest.js';
import { eigen2 } from '../models.js';
import { h, fmt, numberControl, flagControl, readouts, adapter } from './common.js';
import { createPlane, gridMarkup, tickMarkup, arrowMarkup, labelMarkup, lineMarkup, fmtSvg, addHandle } from '../../la/plane.js';

const M = SIMS.eigen2;
// whole numbers and halves print exactly; anything else to two decimals
const fq = (x) => { const r = Math.round(x * 100) / 100; return fmt(r, Number.isInteger(r) ? 0 : Number.isInteger(r * 2) ? 1 : 2); };
const NS = 'http://www.w3.org/2000/svg';

export function mount(slotParent, init = {}) {
  const values = { a: 2, b: 1, c: 1, d: 2, theta: 0, showDirs: false, ...init };
  const root = h('div', { class: 'kl-sim kl-sim--eigen' });
  const svg = document.createElementNS(NS, 'svg');
  for (const [k, v] of Object.entries({ class: 'kl-sim-svg la-plane', viewBox: '0 0 600 600', role: 'group', 'aria-labelledby': 'kl-eg-title', 'aria-describedby': 'kl-eg-desc' })) svg.setAttribute(k, v);
  svg.innerHTML = '<title id="kl-eg-title">A unit vector v and where A sends it</title><desc id="kl-eg-desc"></desc>';
  const P = createPlane(svg, { range: 3.5, layers: ['grid0', 'fill', 'lines', 'vectors', 'labels'] });
  const c = {};
  for (const k of ['a', 'b', 'c', 'd', 'theta']) c[k] = numberControl(k, M.controls[k], values[k], (v) => c[k].onInput(v));
  c.showDirs = flagControl('showDirs', M.controls.showDirs, values.showDirs, (v) => c.showDirs.onInput(v));
  const ro = readouts([['lenAv', 'A·v'], ['ratio', 'Stretch along v: (A·v)·v'], ['off', 'Distance of A·v from v’s line'], ['trace', 'Characteristic polynomial'], ['l1', 'Eigenvalues']], 'v and A·v');
  const live = h('p', { class: 'kl-sim-live kl-vh', 'aria-live': 'polite' });
  root.append(h('div', { class: 'kl-sim-stage' }, svg), h('div', { class: 'kl-sim-panel' }, h('div', { class: 'kl-ctls' }, ...Object.values(c).map((x) => x.el)), ro.el), live);
  slotParent.append(root);

  // how far the learner has turned v since the matrix was last changed (for "turn v through a half-turn")
  let seen = null;
  const key = (v) => `${v.a},${v.b},${v.c},${v.d}`;
  const compute = (v) => {
    const st = eigen2(v), k = key(st);
    if (!seen || seen.k !== k) seen = { k, lo: st.theta, hi: st.theta };
    seen.lo = Math.min(seen.lo, st.theta); seen.hi = Math.max(seen.hi, st.theta);
    return { ...st, swept: seen.hi - seen.lo };
  };
  const vOf = (st) => [Math.cos((st.theta * Math.PI) / 180), Math.sin((st.theta * Math.PI) / 180)];
  const AvOf = (st) => { const v = vOf(st); return [st.a * v[0] + st.b * v[1], st.c * v[0] + st.d * v[1]]; };
  // on v's line: exact up to the rounding of cos and sin (a whole-degree angle can hit an eigen-direction exactly)
  const near = (st) => st.off <= 1e-6;

  function draw(st) {
    P.set('grid0', gridMarkup(P, { cls: 'la-grid' }) + tickMarkup(P, 1));
    const v = vOf(st), Av = AvOf(st);
    const pts = []; for (let i = 0; i <= 96; i++) { const t = (i / 96) * 2 * Math.PI; pts.push(`${fmtSvg(P.x(Math.cos(t)))},${fmtSvg(P.y(Math.sin(t)))}`); }
    P.set('fill', `<polyline class="la-unit" points="${pts.join(' ')}" fill="none"/>`);
    const lines = [lineMarkup(P, [0, 0], v, near(st) ? 'la-vline is-eig' : 'la-vline')];
    if (values.showDirs && st.realCount > 0) {
      const dirs = eigenDirs(st);
      for (const d of dirs) lines.push(lineMarkup(P, [0, 0], d, 'la-eig-line'));
    }
    P.set('lines', lines.join(''));
    const tooShort = Math.hypot(...Av) < 1e-9;
    P.set('vectors', arrowMarkup(P, [0, 0], v, 'la-arrow la-v') + (tooShort ? `<circle class="la-zero-dot" cx="${fmtSvg(P.x(0))}" cy="${fmtSvg(P.y(0))}" r="7"/>` : arrowMarkup(P, [0, 0], Av, `la-arrow la-sum${near(st) ? ' is-eig' : ''}`)));
    P.set('labels', labelMarkup(P, v, 'v', 'la-label la-label-v', v) + (tooShort ? labelMarkup(P, [0, 0], 'A·v = 0', 'la-label', [1, -1]) : labelMarkup(P, Av, 'A·v', 'la-label', Av)));
    handle.place();
    svg.querySelector('desc').textContent = describe(st);
  }
  // the real eigen-directions, exactly from (A − λI)x = 0 with the model's eigenvalues
  function eigenDirs(st) {
    const out = [];
    for (const lam of st.l1 === st.l2 ? [st.l1] : [st.l1, st.l2]) {
      const r1 = [st.a - lam, st.b], r2 = [st.c, st.d - lam];
      const r = Math.hypot(...r1) >= Math.hypot(...r2) ? r1 : r2;
      if (Math.hypot(...r) < 1e-12) { out.push([1, 0], [0, 1]); continue; }   // λI: every direction
      out.push([-r[1], r[0]]);
    }
    return out;
  }
  const word = (st) => (st.lenAv < 1e-9 ? 'A·v is the zero vector: v is an eigenvector with eigenvalue 0' : near(st) ? (st.ratio > 0 ? `A·v lies along v, stretched by ${fmt(st.ratio)}` : `A·v lies along v but points the opposite way: stretch ${fmt(st.ratio)}`) : `A·v is off v’s line by ${fmt(st.off)}`);
  const describe = (st) => `v points at ${st.theta}°. ${word(st)}.`;
  const sgn = (x) => (x < 0 ? ` − ${fq(-x)}` : ` + ${fq(x)}`);
  const F = {
    lenAv: (st) => { const Av = AvOf(st); return `(${fmt(Av[0])}, ${fmt(Av[1])})`; },
    ratio: (st) => fq(st.ratio),
    off: (st) => (near(st) ? '0: on the line' : st.off < 0.01 ? `${st.off.toFixed(4)}: close, but not on the line` : fq(st.off)),
    trace: (st) => `λ²${st.trace ? `${sgn(-st.trace)}λ` : ''}${st.det ? sgn(st.det) : ''}`,
    l1: (st) => (st.realCount === 2 ? `${fq(st.l1)} and ${fq(st.l2)}` : st.realCount === 1 ? `${fq(st.l1)} (repeated)` : `none real: ${fq(st.l1)} ± ${fq(Math.sqrt(-st.disc) / 2)}i`),
  };
  const ad = adapter({ root, controls: c, values, ro, compute, draw, describe, readout: (st) => ro.update(st, F) });
  // the tip of v can be dragged round the unit circle (unless the lesson locks the direction)
  let locked = false;
  const handle = addHandle(P, svg, {
    cls: 'la-h-v', get: () => (locked ? null : vOf(values.theta == null ? { theta: 0 } : { theta: Math.round(values.theta) })),
    label: () => `Tip of v, pointing at ${Math.round(values.theta)}°. Drag it round the circle, or use the arrow keys (Shift for 10°).`,
    snap: (p) => { let t = Math.round((Math.atan2(p[1], p[0]) * 180) / Math.PI); if (t < 0) t += 360; if (t >= 360) t -= 360; return [Math.cos((t * Math.PI) / 180), Math.sin((t * Math.PI) / 180)]; },
    keyStep: (shift) => (shift ? 10 : 1),
    key: (dir, shift) => { values.theta = (Math.round(values.theta) + dir * (shift ? 10 : 1) + 360) % 360; ad.update(true); },
    set: (p, how) => { if (how === 'end') return; let t = Math.round((Math.atan2(p[1], p[0]) * 180) / Math.PI); if (t < 0) t += 360; values.theta = t % 360; ad.update(true); },
  });
  const lock0 = ad.lock, unlock0 = ad.unlock;
  ad.lock = (keys) => { if (keys.includes('theta')) locked = true; lock0(keys); handle.place(); };
  ad.unlock = (keys) => { if (keys.includes('theta')) locked = false; unlock0(keys); handle.place(); };
  ad.update(false);
  return ad;
}
