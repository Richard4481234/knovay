// "Turn the order around" (Milestone 3C, Calculo 3D): the region 0 ≤ x ≤ 1, x² ≤ y ≤ x, sliced up and down (dy dx)
// or across (dx dy). With slices across, the learner chooses where each horizontal slice starts and ends, from four
// candidates each (0, y, y², √y; y, y², √y, 1): only y ≤ x ≤ √y for 0 ≤ y ≤ 1 describes the region. The state reports
// the slice lengths, whether the chosen bounds describe the region (match) or its mirror image in y = x (mirror, the
// classic mistake of swapping the letters), and the exact area and ∬ xy from the chosen bounds:
//   ∫₀¹ c(y) dy and ∫₀¹ y c(y)²/2 dy for c = 0, y, y², √y, 1 are 0, 1/2, 1/3, 2/3, 1 and 0, 1/8, 1/12, 1/6, 1/4.
import { SIMS } from './manifest.js';
import { h, s as svgEl, fmt, numberControl, choiceControl, readouts, adapter } from './common.js';

const M = SIMS.order2;
const C = { 0: { f: () => 0, A: 0, B: 0, t: '0' }, y: { f: (y) => y, A: 1 / 2, B: 1 / 8, t: 'y' }, y2: { f: (y) => y * y, A: 1 / 3, B: 1 / 12, t: 'y²' }, sqrty: { f: (y) => Math.sqrt(y), A: 2 / 3, B: 1 / 6, t: '√y' }, 1: { f: () => 1, A: 1, B: 1 / 4, t: '1' } };
export function order2State(v) {
  const { order, lo, hi, s } = v, L = C[lo], H = C[hi];
  const sliceT = order === 'yx' ? s - s * s : Math.sqrt(s) - s;
  const sliceC = H.f(s) - L.f(s);
  let reversed = 0; for (let k = 1; k < 100; k++) { const y = k / 100; if (H.f(y) < L.f(y) - 1e-12) reversed = 1; }
  return { order, lo, hi, s, sliceT, sliceC, match: lo === 'y' && hi === 'sqrty' ? 1 : 0, mirror: lo === 'y2' && hi === 'y' ? 1 : 0, reversed, areaC: H.A - L.A, areaT: 1 / 6, valueC: H.B - L.B, valueT: 1 / 24 };
}
export function mount(slotParent, init = {}) {
  const values = { order: 'yx', lo: '0', hi: '1', s: 0.5, ...init };
  const root = h('div', { class: 'kl-sim kl-sim--order2' });
  const id = `kl-o2-${Math.random().toString(36).slice(2, 7)}`;
  const svg = svgEl('svg', { class: 'kl-sim-svg c3-map', viewBox: '0 0 400 400', role: 'img', 'aria-labelledby': `${id}-t`, 'aria-describedby': `${id}-d` });
  const title = h('p', { class: 'kl-vh', id: `${id}-t`, text: 'The region between y = x² and y = x, with one slice' }), desc = h('p', { class: 'kl-sim-caption', id: `${id}-d` });
  const c = {
    order: choiceControl('order', M.controls.order, values.order, (v) => c.order.onInput(v), { yx: 'Up and down (dy dx: y inside)', xy: 'Across (dx dy: x inside)' }),
    lo: choiceControl('lo', M.controls.lo, values.lo, (v) => c.lo.onInput(v), { 0: '0', y: 'y', y2: 'y²', sqrty: '√y' }),
    hi: choiceControl('hi', M.controls.hi, values.hi, (v) => c.hi.onInput(v), { y: 'y', y2: 'y²', sqrty: '√y', 1: '1' }),
    s: numberControl('s', M.controls.s, values.s, (v) => c.s.onInput(v)),
  };
  const ro = readouts([['sliceT', 'The region’s slice'], ['sliceC', 'Your slice (across, at y = s)'], ['areaT', 'Area of the region'], ['areaC', 'Area from your bounds'], ['valueT', '∬ xy over the region'], ['valueC', '∬ xy from your bounds'], ['match', 'Your bounds describe the region']], 'The slices');
  const live = h('p', { class: 'kl-sim-live kl-vh', 'aria-live': 'polite' });
  root.append(h('div', { class: 'kl-sim-stage' }, h('figure', { class: 'kl-sim-fig' }, svg, title, desc)), h('div', { class: 'kl-sim-panel' }, h('div', { class: 'kl-ctls' }, ...Object.values(c).map((q) => q.el)), ro.el), live);
  slotParent.append(root);
  const X = (x) => 30 + x * 340, Y = (y) => 370 - y * 340;
  function draw(st) {
    let p = `<path class="c3-grid" d="M${X(0.5)} ${Y(0)}V${Y(1)}M${X(1)} ${Y(0)}V${Y(1)}M${X(0)} ${Y(0.5)}H${X(1)}M${X(0)} ${Y(1)}H${X(1)}"/><path class="c3-axis" d="M${X(0)} ${Y(-0.05)}V${Y(1.05)}M${X(-0.05)} ${Y(0)}H${X(1.05)}"/>`;
    const top = [], bot = [];
    for (let k = 0; k <= 60; k++) { const x = k / 60; top.push(`${X(x).toFixed(1)} ${Y(x).toFixed(1)}`); bot.push(`${X(x).toFixed(1)} ${Y(x * x).toFixed(1)}`); }
    p += `<path class="c3-region-fill" d="M${bot.join('L')}L${top.reverse().join('L')}Z"/><path class="c3-region-edge" d="M${bot.join('L')}"/><path class="c3-region-edge" d="M${top.join('L')}"/>`;
    if (st.order === 'xy') {
      const L = C[st.lo].f, H = C[st.hi].f, a = [], b = [];
      for (let k = 0; k <= 60; k++) { const y = k / 60; a.push(`${X(L(y)).toFixed(1)} ${Y(y).toFixed(1)}`); b.push(`${X(H(y)).toFixed(1)} ${Y(y).toFixed(1)}`); }
      p += `<path class="c3-wrong" d="M${a.join('L')}L${b.reverse().join('L')}Z"/>`;
      p += `<path class="c3-strip" d="M${X(st.s)} ${Y(st.s)}L${X(Math.sqrt(st.s))} ${Y(st.s)}" stroke-width="7"/>`;
      p += `<path class="c3-level-hi" d="M${X(L(st.s))} ${Y(st.s)}L${X(H(st.s))} ${Y(st.s)}" stroke-dasharray="6 4"/>`;
    } else p += `<path class="c3-strip" d="M${X(st.s)} ${Y(st.s * st.s)}L${X(st.s)} ${Y(st.s)}" stroke-width="7"/>`;
    p += `<text class="c3-tick" x="${X(1) + 4}" y="${Y(0) - 4}">1</text><text class="c3-tick" x="${X(0) + 4}" y="${Y(1) + 12}">1</text><text class="c3-tick" x="${X(1.03)}" y="${Y(0) + 16}">x</text><text class="c3-tick" x="${X(0) - 14}" y="${Y(1.02)}">y</text>`;
    svg.innerHTML = p;
    desc.textContent = st.order === 'yx' ? `The region (green) between y = x² below and y = x above, for x from 0 to 1. The orange slice at x = ${fmt(st.s, 2)} runs from y = ${fmt(st.s * st.s, 3)} to y = ${fmt(st.s, 3)}.` : `The region (green), and dashed in orange the region described by your bounds: ${C[st.lo].t} ≤ x ≤ ${C[st.hi].t} for y from 0 to 1. The thick slice at y = ${fmt(st.s, 2)} is the region's: from x = ${fmt(st.s, 3)} to x = ${fmt(Math.sqrt(st.s), 3)}; the dashed one is yours.`;
  }
  const F = {
    sliceT: (st) => (st.order === 'yx' ? `from y = x² to y = x at x = ${fmt(st.s, 2)}: length ${fmt(st.sliceT, 4)}` : `from x = y to x = √y at y = ${fmt(st.s, 2)}: length ${fmt(st.sliceT, 4)}`),
    sliceC: (st) => (st.order === 'xy' ? `from x = ${C[st.lo].t} to x = ${C[st.hi].t}: length ${fmt(st.sliceC, 4)}` : '—'),
    areaT: () => '1/6', areaC: (st) => fmt(st.areaC, 4), valueT: () => '1/24', valueC: (st) => fmt(st.valueC, 4),
    match: (st) => (st.match ? 'yes' : st.mirror ? 'no: this is the mirror image of the region in the line y = x' : st.reversed ? 'no: for some y your start is after your end' : 'no'),
  };
  const describe = (st) => (st.order === 'yx' ? `Slice up and down at x = ${fmt(st.s, 2)}, length ${fmt(st.sliceT, 3)}.` : `Your bounds: ${C[st.lo].t} ≤ x ≤ ${C[st.hi].t}. ${st.match ? 'They describe the region.' : st.mirror ? 'That is the region reflected in y = x, not the region.' : 'They do not describe the region.'} Area from your bounds ${fmt(st.areaC, 4)}.`);
  const ad = adapter({ root, controls: c, values, ro, compute: (v) => order2State(v), draw, describe, readout: (st) => ro.update(st, F) });
  ad.update(false);
  return ad;
}
