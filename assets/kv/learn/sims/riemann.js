// Riemann sums: approximate ∫ f(x) dx over the function's interval with n pieces, by left, right, midpoint or
// trapezoid rule. The exact value comes from the antiderivative, so the error shown is the true error.
import { SIMS } from './manifest.js';
import { FUNCTIONS, METHODS, riemann, riemannShapes, errorRatio } from '../models.js';
import { h, s, fmt, numberControl, choiceControl, flagControl, readouts, adapter, niceStep } from './common.js';

const M = SIMS.riemann;
const intervalText = (f) => `[${fmtEnd(f.a)}, ${f.bText || fmtEnd(f.b)}]`;
const fmtEnd = (x) => (Number.isInteger(x) ? String(x).replace('-', '−') : fmt(x, 2));

export function mount(slotParent, init = {}) {
  const values = { fn: 'square', method: 'left', n: 4, compare: false, ...init };
  const root = h('div', { class: 'kl-sim kl-sim--riemann' });
  const W = 480, H = 300, pad = { l: 40, r: 12, t: 12, b: 30 };
  const svg = s('svg', { class: 'kl-sim-svg', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-labelledby': 'kl-rie-title kl-rie-desc' });
  s('title', { id: 'kl-rie-title' }, svg).textContent = 'Riemann sum';
  const desc = s('desc', { id: 'kl-rie-desc' }, svg);
  const gAxes = s('g', {}, svg), gShapes = s('g', {}, svg), gCurve = s('g', {}, svg);
  const c = {};
  const fnLabels = Object.fromEntries(Object.entries(FUNCTIONS).map(([k, f]) => [k, `${f.label} on ${intervalText(f)}`]));
  c.fn = choiceControl('fn', M.controls.fn, values.fn, (v) => c.fn.onInput(v), fnLabels);
  c.method = choiceControl('method', M.controls.method, values.method, (v) => c.method.onInput(v), METHODS);
  c.n = numberControl('n', { ...M.controls.n, max: 200, boxMax: M.controls.n.max }, values.n, (v) => c.n.onInput(v));   // slider 1–200; the box accepts up to 1000
  c.compare = flagControl('compare', M.controls.compare, values.compare, (v) => c.compare.onInput(v));
  const doubleBtn = h('button', { type: 'button', class: 'kl-chip', text: 'Double n' });
  const halfBtn = h('button', { type: 'button', class: 'kl-chip', text: 'Halve n' });
  const ro = readouts([['approx', 'Approximation'], ['exact', 'Exact area'], ['error', 'Error (approximation − exact)'], ['ratio', 'Error now ÷ error with 2n pieces']], 'Results');
  const cmpBody = h('tbody');
  const cmp = h('table', { class: 'kl-readouts kl-compare', hidden: true }, h('caption', { text: 'All four methods with the same n' }),
    h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: 'Method' }), h('th', { scope: 'col', text: 'Approximation' }), h('th', { scope: 'col', text: 'Error' }))), cmpBody);
  const live = h('p', { class: 'kl-sim-live kl-vh', 'aria-live': 'polite' });
  root.append(h('div', { class: 'kl-sim-stage' }, svg),
    h('div', { class: 'kl-sim-panel' }, h('div', { class: 'kl-ctls' }, c.fn.el, c.method.el, c.n.el, h('div', { class: 'kl-presets', role: 'group', 'aria-label': 'Change n' }, halfBtn, doubleBtn), c.compare.el), ro.el, cmp), live);
  slotParent.append(root);
  doubleBtn.addEventListener('click', () => { if (!c.n.el.classList.contains('is-locked')) ad.set({ n: Math.min(1000, values.n * 2) }, true); });
  halfBtn.addEventListener('click', () => { if (!c.n.el.classList.contains('is-locked')) ad.set({ n: Math.max(1, Math.floor(values.n / 2)) }, true); });

  function draw(st) {
    const F = FUNCTIONS[st.fn];
    let lo = 0, hi = 0;
    for (let i = 0; i <= 200; i++) { const y = F.f(F.a + ((F.b - F.a) * i) / 200); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    const step = niceStep(hi - lo, 5); lo = Math.floor(lo / step) * step; hi = Math.ceil((hi * 1.05) / step) * step;
    const X = (x) => pad.l + ((x - F.a) / (F.b - F.a)) * (W - pad.l - pad.r), Y = (y) => H - pad.b - ((y - lo) / (hi - lo)) * (H - pad.t - pad.b);
    gAxes.replaceChildren();
    for (let y = lo; y <= hi + 1e-9; y += step) {
      s('line', { x1: pad.l, y1: Y(y), x2: W - pad.r, y2: Y(y), class: Math.abs(y) < 1e-12 ? 'kl-ground' : 'kl-grid' }, gAxes);
      const t = s('text', { x: pad.l - 6, y: Y(y) + 4, class: 'kl-tick', 'text-anchor': 'end' }, gAxes); t.textContent = +y.toFixed(6);
    }
    for (const [x, lab] of [[F.a, fmtEnd(F.a)], [F.b, F.bText || fmtEnd(F.b)]]) { const t = s('text', { x: X(x), y: H - 10, class: 'kl-tick', 'text-anchor': 'middle' }, gAxes); t.textContent = lab; }
    // all pieces in one path: fast even at n = 1000; positive and negative parts shaded differently
    let pos = '', neg = '';
    for (const r of riemannShapes(st.fn, st.n, st.method)) {
      const d = `M${X(r.x0).toFixed(1)},${Y(0).toFixed(1)}L${X(r.x0).toFixed(1)},${Y(r.y0).toFixed(1)}L${X(r.x1).toFixed(1)},${Y(r.y1).toFixed(1)}L${X(r.x1).toFixed(1)},${Y(0).toFixed(1)}Z`;
      if (r.y0 + r.y1 >= 0) pos += d; else neg += d;
    }
    gShapes.replaceChildren();
    s('path', { d: pos, class: `kl-piece${st.n > 120 ? ' kl-piece--dense' : ''}` }, gShapes);
    if (neg) s('path', { d: neg, class: 'kl-piece kl-piece--neg' }, gShapes);
    let d = ''; for (let i = 0; i <= 240; i++) { const x = F.a + ((F.b - F.a) * i) / 240; d += `${i ? 'L' : 'M'}${X(x).toFixed(1)},${Y(F.f(x)).toFixed(1)}`; }
    gCurve.replaceChildren(); s('path', { d, class: 'kl-curve' }, gCurve);
    const fl = s('text', { x: W - pad.r - 4, y: pad.t + 14, class: 'kl-fn-label', 'text-anchor': 'end' }, gCurve); fl.textContent = `y = ${F.label}`;
    desc.textContent = `y = ${F.label} on ${intervalText(F)}, ${st.n} pieces, ${METHODS[st.method].toLowerCase()}: approximation ${fmt(st.approx, 6)}, exact ${fmt(st.exact, 6)}, error ${fmt(st.error, 6)}.`;
    cmp.hidden = !values.compare;
    if (values.compare) cmpBody.replaceChildren(...Object.keys(METHODS).map((m) => { const r = riemann(st.fn, st.n, m); return h('tr', { class: m === st.method ? 'is-current' : null }, h('th', { scope: 'row', text: METHODS[m] }), h('td', { text: fmt(r.approx, 6) }), h('td', { text: fmt(r.error, 6) })); }));
  }
  const F = { approx: (st) => fmt(st.approx, 6), exact: (st) => `${FUNCTIONS[st.fn].exact} ≈ ${fmt(st.exact, 6)}`, error: (st) => fmt(st.error, 6), ratio: (st) => (Number.isFinite(st.ratio) ? fmt(st.ratio, 2) : 'error is 0') };
  const ad = adapter({ root, controls: c, values, ro,
    compute: (v) => { const r = riemann(v.fn, v.n, v.method); return { fn: v.fn, method: v.method, n: r.n, approx: r.approx, exact: r.exact, error: r.error, absError: r.absError, ratio: errorRatio(v.fn, r.n, v.method) }; },
    draw, readout: (st) => ro.update(st, F),
    describe: (st) => `${st.n} pieces, ${METHODS[st.method].toLowerCase()}: approximation ${fmt(st.approx, 4)}, error ${fmt(st.error, 4)}.` });
  ad.update(false);
  return ad;
}
