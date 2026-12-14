// "Unwrap the disc" (Milestone 3C, Calculo 3D): a disc of radius R cut into n rings of width Δr = R/n. Each ring,
// cut open and straightened, is nearly a strip of length 2πr and height Δr; stacked, the strips make a staircase whose
// outline is a triangle with base 2πR and height R, of area πR². Exactly: ring k (from the centre) has area
// π(k² − (k − 1)²)Δr² = (2k − 1)πΔr², which is 2π·r·Δr with r its middle radius (k − ½)Δr; with the inner radius the
// strips add to πR²(1 − 1/n), with the outer one to πR²(1 + 1/n). Without the factor r, ∫₀^{2π} ∫₀^R dr dθ = 2πR.
import { SIMS } from './manifest.js';
import { h, s as svgEl, fmt, numberControl, choiceControl, readouts, adapter } from './common.js';

const M = SIMS.unwrap, OFF = { inner: 1, middle: 0.5, outer: 0 };
export function unwrapState(v) {
  const { R, rule } = v, n = Math.round(v.n), k = Math.min(Math.round(v.k), n), dr = R / n, off = OFF[rule];
  const area = Math.PI * R * R, strips = rule === 'middle' ? area : rule === 'inner' ? area * (1 - 1 / n) : area * (1 + 1 / n);
  const ring = (2 * k - 1) * Math.PI * dr * dr, ringApprox = 2 * Math.PI * (k - off) * dr * dr, first = Math.PI * dr * dr;
  return { R, n, rule, k, dr, area, strips, err: strips - area, relerr: (strips - area) / area, ring, ringApprox, ringRatio: ring / first, first, noR: 2 * Math.PI * R };
}
export function mount(slotParent, init = {}) {
  const values = { R: 1, n: 6, rule: 'inner', k: 3, ...init };
  const root = h('div', { class: 'kl-sim kl-sim--unwrap' });
  const id = `kl-uw-${Math.random().toString(36).slice(2, 7)}`;
  const disc = svgEl('svg', { class: 'kl-sim-svg c3-map', viewBox: '0 0 400 400', role: 'img', 'aria-labelledby': `${id}-t1`, 'aria-describedby': `${id}-d1` });
  const strips = svgEl('svg', { class: 'kl-sim-svg c3-map', viewBox: '0 0 400 400', role: 'img', 'aria-labelledby': `${id}-t2`, 'aria-describedby': `${id}-d2` });
  const t1 = h('p', { class: 'kl-vh', id: `${id}-t1`, text: 'The disc cut into rings' }), d1 = h('p', { class: 'kl-sim-caption', id: `${id}-d1` });
  const t2 = h('p', { class: 'kl-vh', id: `${id}-t2`, text: 'The rings unwrapped into strips and stacked' }), d2 = h('p', { class: 'kl-sim-caption', id: `${id}-d2` });
  const c = {
    R: numberControl('R', M.controls.R, values.R, (v) => c.R.onInput(v)),
    n: numberControl('n', M.controls.n, values.n, (v) => c.n.onInput(v)),
    rule: choiceControl('rule', M.controls.rule, values.rule, (v) => c.rule.onInput(v), { inner: 'inner radius', middle: 'middle radius', outer: 'outer radius' }),
    k: numberControl('k', M.controls.k, values.k, (v) => c.k.onInput(v)),
  };
  const ro = readouts([['area', 'Area of the disc, πR²'], ['strips', 'Total area of the strips'], ['err', 'Strips − disc'], ['ring', 'Area of the highlighted ring'], ['ringApprox', 'Its strip, 2πr·Δr'], ['ringRatio', 'Ring area ÷ the centre ring’s'], ['noR', 'Without the r: ∫∫ dr dθ']], 'Rings and strips');
  const live = h('p', { class: 'kl-sim-live kl-vh', 'aria-live': 'polite' });
  root.append(h('div', { class: 'kl-sim-stage' }, h('figure', { class: 'kl-sim-fig' }, disc, t1, d1), h('figure', { class: 'kl-sim-fig' }, strips, t2, d2)), h('div', { class: 'kl-sim-panel' }, h('div', { class: 'kl-ctls' }, ...Object.values(c).map((q) => q.el)), ro.el), live);
  slotParent.append(root);
  function draw(st) {
    const sc = 170 / st.R, cx = 200, cy = 200;
    let p = '';
    for (let j = 1; j <= st.n; j++) p += `<circle cx="${cx}" cy="${cy}" r="${(j * st.dr * sc).toFixed(2)}" fill="none" class="c3-region-edge" stroke-width="${j === st.n ? 2.5 : 1}"/>`;
    const r0 = (st.k - 1) * st.dr * sc, r1 = st.k * st.dr * sc;
    p = `<circle cx="${cx}" cy="${cy}" r="${(170).toFixed(1)}" class="c3-region-fill"/>` + `<path class="c3-cellsq" fill-rule="evenodd" d="M${cx - r1} ${cy}a${r1} ${r1} 0 1 0 ${2 * r1} 0a${r1} ${r1} 0 1 0 ${-2 * r1} 0Z${r0 > 0 ? `M${cx - r0} ${cy}a${r0} ${r0} 0 1 0 ${2 * r0} 0a${r0} ${r0} 0 1 0 ${-2 * r0} 0Z` : ''}"/>` + p;
    p += `<path class="c3-axis" d="M${cx} ${cy}H${cx + 170}"/><text class="c3-tick" x="${cx + 80}" y="${cy - 6}">R = ${fmt(st.R, 1)}</text>`;
    disc.innerHTML = p;
    d1.textContent = `A disc of radius ${fmt(st.R, 1)} cut into ${st.n} rings of width Δr = ${fmt(st.dr, 4)}; ring ${st.k} (counting from the centre) is highlighted: from r = ${fmt((st.k - 1) * st.dr, 3)} to ${fmt(st.k * st.dr, 3)}.`;
    // strips: ring j unwrapped to length 2π r (by the rule), height Δr; the outermost ring at the bottom
    const W = 360, Hh = 340, sx = W / (2 * Math.PI * st.R * (st.rule === 'outer' ? 1 : 1)), sy = Hh / st.R, x0 = 20, y0 = 370;
    let q = `<path class="c3-axis" d="M${x0} ${y0}H${x0 + W}M${x0} ${y0}V${y0 - Hh}"/>`;
    for (let j = 1; j <= st.n; j++) {
      const r = (j - OFF[st.rule]) * st.dr, len = 2 * Math.PI * r, yb = y0 - (st.n - j) * st.dr * sy;
      q += `<rect x="${x0}" y="${(yb - st.dr * sy).toFixed(2)}" width="${Math.max(0, len * sx).toFixed(2)}" height="${(st.dr * sy).toFixed(2)}" class="${j === st.k ? 'c3-cellsq' : 'c3-region-fill'}" stroke="#0b6b4f" stroke-width="0.8"/>`;
    }
    q += `<path class="c3-level-hi" d="M${x0} ${y0 - Hh}L${x0 + W} ${y0}" fill="none" stroke-dasharray="6 4"/>`;
    q += `<text class="c3-tick" x="${x0 + W - 4}" y="${y0 + 16}" text-anchor="end">2πR ≈ ${fmt(2 * Math.PI * st.R, 3)}</text><text class="c3-tick" x="${x0 + 4}" y="${y0 - Hh + 14}">R</text>`;
    strips.innerHTML = q;
    d2.textContent = `The ${st.n} rings cut open and straightened into strips of height Δr, each as long as its ring's ${st.rule} circumference, stacked with the outermost at the bottom. The dashed line is the triangle with base 2πR and height R, of area πR² (lengths across and up are drawn at different scales). Strip ${st.k} is highlighted.`;
  }
  const F = {
    area: (st) => `π·${fmt(st.R * st.R, 2)} ≈ ${fmt(st.area, 4)}`, strips: (st) => fmt(st.strips, 4), err: (st) => `${fmt(st.err, 4)} (${fmt(100 * st.relerr, 2)}%)`,
    ring: (st) => `(2k − 1)πΔr² ≈ ${fmt(st.ring, 5)}`, ringApprox: (st) => fmt(st.ringApprox, 5), ringRatio: (st) => fmt(st.ringRatio, 3), noR: (st) => `2πR ≈ ${fmt(st.noR, 4)}`,
  };
  const describe = (st) => `${st.n} rings, strips as long as the ${st.rule} circumference: total ${fmt(st.strips, 4)}, the disc's area is ${fmt(st.area, 4)}.`;
  const ad = adapter({ root, controls: c, values, ro, compute: (v) => unwrapState(v), draw, describe, readout: (st) => ro.update(st, F) });
  ad.update(false);
  return ad;
}
