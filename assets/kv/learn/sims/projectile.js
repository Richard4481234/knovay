// Ideal projectile: launch speed v, angle θ, gravity g, launch height h; no air resistance; flat ground.
// "Launch" animates the flight (or shows it at once when reduced motion is preferred); "Keep" leaves a faint
// trace so trajectories can be compared. Both axes use the same scale, so angles and shapes are true.
import { SIMS } from './manifest.js';
import { projectile, projectilePath, projectilePoint, bestAngle } from '../models.js';
import { h, s, fmt, numberControl, flagControl, readouts, adapter, niceStep, reduceMotion } from './common.js';

const M = SIMS.projectile;
const GRAVITY = [['Earth', 9.81], ['Moon', 1.62], ['Mars', 3.71], ['Jupiter', 24.79]];

export function mount(slotParent, init = {}) {
  const values = { v: 20, theta: 45, g: 9.81, h: 0, showBest: false, ...init };
  const root = h('div', { class: 'kl-sim kl-sim--projectile' });
  const W = 480, H = 300, pad = { l: 44, r: 14, t: 14, b: 34 };
  const svg = s('svg', { class: 'kl-sim-svg', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-labelledby': 'kl-proj-title kl-proj-desc' });
  s('title', { id: 'kl-proj-title' }, svg).textContent = 'Projectile trajectory';
  const desc = s('desc', { id: 'kl-proj-desc' }, svg);
  const gAxes = s('g', {}, svg), gKept = s('g', {}, svg), gPath = s('g', {}, svg), gBall = s('g', {}, svg);
  const kept = [];
  let launches = 0, anim = 0;
  const c = {};
  for (const k of ['v', 'theta', 'h']) c[k] = numberControl(k, M.controls[k], values[k], (v) => c[k].onInput(v));
  c.g = numberControl('g', M.controls.g, values.g, (v) => c.g.onInput(v));
  c.showBest = flagControl('showBest', M.controls.showBest, values.showBest, (v) => c.showBest.onInput(v));
  const presets = h('div', { class: 'kl-presets', role: 'group', 'aria-label': 'Gravity presets' }, ...GRAVITY.map(([n, g]) => {
    const b = h('button', { type: 'button', class: 'kl-chip', text: `${n} ${g}` });
    b.addEventListener('click', () => { if (!c.g.el.classList.contains('is-locked')) ad.set({ g }, true); });
    return b;
  }));
  const launch = h('button', { type: 'button', class: 'kv-btn kv-btn--primary kl-launch', text: 'Launch' });
  const keep = h('button', { type: 'button', class: 'kv-btn kv-btn--quiet', text: 'Keep this path' });
  const clear = h('button', { type: 'button', class: 'kv-btn kv-btn--quiet', text: 'Clear kept paths' });
  const ro = readouts([['T', 'Flight time T'], ['H', 'Highest point H'], ['R', 'Range R'], ['best', 'Angle with the longest range']], 'Results');
  const live = h('p', { class: 'kl-sim-live kl-vh', 'aria-live': 'polite' });
  root.append(h('div', { class: 'kl-sim-stage' }, svg, h('div', { class: 'kl-sim-buttons' }, launch, keep, clear)),
    h('div', { class: 'kl-sim-panel' }, h('div', { class: 'kl-ctls' }, c.v.el, c.theta.el, c.g.el, presets, c.h.el, c.showBest.el), ro.el), live);
  slotParent.append(root);

  let scale;
  function frame(st) {
    // fit every visible path (current and kept); round the extent so small changes don't rescale the picture
    const paths = [st, ...kept];
    const maxX = Math.max(...paths.map((p) => p.R), 1), maxY = Math.max(...paths.map((p) => p.H), 1);
    const step = niceStep(Math.max(maxX, maxY * 1.6));
    const X = Math.ceil((maxX * 1.05) / step) * step, Y = Math.ceil((maxY * 1.1) / step) * step;
    const k = Math.min((W - pad.l - pad.r) / X, (H - pad.t - pad.b) / Y);
    scale = { k, step, X, Y };
  }
  const px = (x) => pad.l + x * scale.k, py = (y) => H - pad.b - y * scale.k;
  function axes() {
    gAxes.replaceChildren();
    const { step, X, Y } = scale;
    for (let x = 0; x <= X + 1e-9; x += step) {
      s('line', { x1: px(x), y1: py(0), x2: px(x), y2: py(Math.min(Y, (H - pad.t - pad.b) / scale.k)), class: 'kl-grid' }, gAxes);
      const t = s('text', { x: px(x), y: H - pad.b + 16, class: 'kl-tick', 'text-anchor': 'middle' }, gAxes); t.textContent = +x.toFixed(6);
    }
    for (let y = step; y * scale.k <= H - pad.t - pad.b + 1e-6; y += step) {
      s('line', { x1: px(0), y1: py(y), x2: W - pad.r, y2: py(y), class: 'kl-grid' }, gAxes);
      const t = s('text', { x: pad.l - 6, y: py(y) + 4, class: 'kl-tick', 'text-anchor': 'end' }, gAxes); t.textContent = +y.toFixed(6);
    }
    s('line', { x1: px(0), y1: py(0), x2: W - pad.r, y2: py(0), class: 'kl-ground' }, gAxes);
    const xl = s('text', { x: W - pad.r, y: H - 4, class: 'kl-tick', 'text-anchor': 'end' }, gAxes); xl.textContent = 'distance (m)';
    const yl = s('text', { x: 4, y: pad.t + 2, class: 'kl-tick' }, gAxes); yl.textContent = 'height (m)';
  }
  const pathD = (p) => projectilePath(p, 80).map(([x, y], i) => `${i ? 'L' : 'M'}${px(x).toFixed(1)},${py(y).toFixed(1)}`).join(' ');
  function draw(st) {
    cancelAnimationFrame(anim);
    frame(st); axes();
    gKept.replaceChildren();
    kept.forEach((p) => {
      s('path', { d: pathD(p), class: 'kl-path-kept' }, gKept);
      const t = s('text', { x: px(p.R), y: py(0) - 6, class: 'kl-tick', 'text-anchor': 'middle' }, gKept); t.textContent = `${fmt(p.theta, 1)}°`;
    });
    gPath.replaceChildren();
    if (st.h > 0) s('rect', { x: px(0) - 6, y: py(st.h), width: 6, height: py(0) - py(st.h), class: 'kl-platform' }, gPath);
    s('path', { d: pathD(st), class: 'kl-path' }, gPath);
    const apexX = st.vx * st.tTop;
    s('circle', { cx: px(apexX), cy: py(st.H), r: 3.5, class: 'kl-mark' }, gPath);
    s('line', { x1: px(apexX), y1: py(st.H), x2: px(apexX), y2: py(0), class: 'kl-guide' }, gPath);
    s('circle', { cx: px(st.R), cy: py(0), r: 4, class: 'kl-mark' }, gPath);
    gBall.replaceChildren(); s('circle', { cx: px(0), cy: py(st.h), r: 6, class: 'kl-ball' }, gBall);
    desc.textContent = `Launched at ${fmt(st.v, 1)} metres per second and ${fmt(st.theta, 1)} degrees with gravity ${fmt(st.g, 2)}${st.h ? ` from ${fmt(st.h, 1)} metres up` : ''}: it lands ${fmt(st.R, 1)} metres away after ${fmt(st.T, 2)} seconds and reaches ${fmt(st.H, 1)} metres.${kept.length ? ` ${kept.length} earlier paths are kept for comparison.` : ''}`;
  }
  const F = { T: (st) => `${fmt(st.T, 2)} s`, H: (st) => `${fmt(st.H, 2)} m`, R: (st) => `${fmt(st.R, 2)} m`, best: (st) => `${fmt(st.best, 1)}°` };
  const ad = adapter({ root, controls: c, values, ro,
    compute: (v) => ({ ...projectile(v), best: bestAngle(v), launches, kept: kept.length }),
    draw, readout: (st) => { ro.update(st, F); if (values.showBest) ro.show(['best']); else ro.hide(['best']); },
    describe: (st) => `Range ${fmt(st.R, 1)} metres, height ${fmt(st.H, 1)} metres, time ${fmt(st.T, 2)} seconds.` });

  launch.addEventListener('click', () => {
    const st = ad.get(); launches++;
    const ball = gBall.firstChild;
    // after the flight: record it (the state's "launches" goes up) and leave the ball where it landed
    const done = () => { ad.set({}, true); const b2 = gBall.firstChild; b2.setAttribute('cx', px(st.R)); b2.setAttribute('cy', py(0)); };
    if (reduceMotion()) return done();
    const dur = Math.min(2600, Math.max(900, st.T * 450)), t0 = performance.now();
    const step = (now) => {
      const f = Math.min(1, (now - t0) / dur), [x, y] = projectilePoint(st, f * st.T);
      ball.setAttribute('cx', px(x)); ball.setAttribute('cy', py(Math.max(0, y)));
      if (f < 1) anim = requestAnimationFrame(step); else { anim = 0; done(); }
    };
    anim = requestAnimationFrame(step);
  });
  keep.addEventListener('click', () => { const st = ad.get(); if (kept.length >= 8) kept.shift(); kept.push({ ...projectile(st) }); ad.set({}, true); live.textContent = `Kept the ${fmt(st.theta, 1)}° path, range ${fmt(st.R, 1)} metres.`; });
  clear.addEventListener('click', () => { kept.length = 0; ad.set({}, true); });
  ad.update(false);
  return ad;
}
