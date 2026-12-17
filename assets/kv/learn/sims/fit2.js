// "How close can you get?" (Milestone 2D). Two parts, chosen by the lesson with `view`:
//   line: the point w = t·u slides along the line through u = (2, 1); b = (1, 3) stays put. The learner looks for the
//         w closest to b; at that point b − w is perpendicular to the line.
//   fit:  a line y = c₀ + c₁x over one of three small data sets, with its vertical residuals and their sum of squares.
//         The learner tunes c₀ and c₁ to make SSR as small as possible; the exact least-squares line is drawn only when
//         the lesson allows it ("showBest").
// Exact, through models.fit2 (fractions); t, c₀ and c₁ move in quarters, and every task's answer is on that grid.
import { SIMS } from './manifest.js';
import { fit2, FIT_LINE, FIT_DATA } from '../models.js';
import { h, numberControl, flagControl, choiceControl, readouts, adapter } from './common.js';
import { createPlane, gridMarkup, tickMarkup, arrowMarkup, labelMarkup, lineMarkup, polylineMarkup, fmtSvg, addHandle } from '../../la/plane.js';

const M = SIMS.fit2;
const NS = 'http://www.w3.org/2000/svg';
// exact-looking numbers: short decimals as decimals, other fractions as p/q (the model works in fractions)
export function fr(x) {
  if (!Number.isFinite(x)) return '–';
  for (let d = 1; d <= 400; d++) {
    const n = Math.round(x * d);
    if (Math.abs(n / d - x) < 1e-9) {
      const dec = String(Number((n / d).toFixed(4)));
      const txt = Math.abs(Number(dec) - n / d) < 1e-12 ? dec : `${Math.abs(n)}/${d}`;
      return (n < 0 && !txt.startsWith('-') ? '−' : '') + txt.replace('-', '−');
    }
  }
  return x.toFixed(4).replace('-', '−');
}
const LABELS = { line: 'The closest point on a line', fit: 'A line through data', A: FIT_DATA.A.name, B: FIT_DATA.B.name, C: FIT_DATA.C.name };
const VIEW = { x0: -0.5, x1: 3.5, y0: -1.5, y1: 10.5 };   // the data chart: x and y have their own scales
const X0 = 46, X1 = 588, Y0 = 12, Y1 = 552;

export function mount(slotParent, init = {}) {
  const values = { view: 'line', t: 0, data: 'A', c0: 0, c1: 1, showRes: true, showBest: false, ...init };
  const root = h('div', { class: 'kl-sim kl-sim--fit' });
  const mk = (id, title) => { const s = document.createElementNS(NS, 'svg'); for (const [k, v] of Object.entries({ class: 'kl-sim-svg la-plane', viewBox: '0 0 600 600', role: 'group', 'aria-labelledby': `${id}-title`, 'aria-describedby': `${id}-desc` })) s.setAttribute(k, v); s.innerHTML = `<title id="${id}-title">${title}</title><desc id="${id}-desc"></desc>`; return s; };
  const uid = Math.random().toString(36).slice(2, 7);
  const svgL = mk(`kl-fl-${uid}`, 'The line through u, the vector b and a point w of the line'), svgF = mk(`kl-ff-${uid}`, 'Data points, a line through them and its residuals');
  svgF.insertAdjacentHTML('afterbegin', `<defs><clipPath id="kl-ff-clip-${uid}"><rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}"/></clipPath></defs>`);
  const P = createPlane(svgL, { range: 4, layers: ['grid0', 'lines', 'vectors', 'labels'] });
  const C = createPlane(svgF, { range: 1, layers: ['grid0', 'best', 'fit', 'res', 'labels'] });
  C.x = (x) => X0 + ((x - VIEW.x0) / (VIEW.x1 - VIEW.x0)) * (X1 - X0); C.y = (y) => Y1 - ((y - VIEW.y0) / (VIEW.y1 - VIEW.y0)) * (Y1 - Y0);
  const c = {};
  c.view = choiceControl('view', M.controls.view, values.view, (v) => c.view.onInput(v), LABELS);
  c.t = numberControl('t', M.controls.t, values.t, (v) => c.t.onInput(v));
  c.data = choiceControl('data', M.controls.data, values.data, (v) => c.data.onInput(v), LABELS);
  for (const k of ['c0', 'c1']) c[k] = numberControl(k, M.controls[k], values[k], (v) => c[k].onInput(v));
  for (const k of ['showRes', 'showBest']) c[k] = flagControl(k, M.controls[k], values[k], (v) => c[k].onInput(v));
  const ro = readouts([['dist2', '|b − w|², the squared distance'], ['dot', '(b − w)·u'], ['ssr', 'Sum of squared residuals (SSR)'], ['sumRes', 'Σr and Σx·r'], ['b1', 'The least-squares line']], 'How close?');
  const live = h('p', { class: 'kl-sim-live kl-vh', 'aria-live': 'polite' });
  root.append(h('div', { class: 'kl-sim-stage' }, svgL, svgF), h('div', { class: 'kl-sim-panel' }, h('div', { class: 'kl-ctls' }, ...Object.values(c).map((x) => x.el)), ro.el), live);
  slotParent.append(root);

  const u = FIT_LINE.u, b = FIT_LINE.b;
  function drawLine(st) {
    P.set('grid0', gridMarkup(P, { cls: 'la-grid' }) + tickMarkup(P, 1));
    const w = [st.t * u[0], st.t * u[1]];
    const lines = [lineMarkup(P, [0, 0], u, 'la-sp-line la-sp-col')];
    if (st.near && st.dist2 > 0) {   // a right-angle mark at w, only when it really is one
      const a = 0.22, nu = Math.hypot(...u), d = [b[0] - w[0], b[1] - w[1]], nd = Math.hypot(...d), uu = u.map((x) => (x / nu) * a), dd = d.map((x) => (x / nd) * a);
      lines.push(polylineMarkup(P, [[w[0] + uu[0], w[1] + uu[1]], [w[0] + uu[0] + dd[0], w[1] + uu[1] + dd[1]], [w[0] + dd[0], w[1] + dd[1]]], 'la-right'));
    }
    lines.push(`<path class="la-resid" d="M${P.pt(w)}L${P.pt(b)}"/>`);
    P.set('lines', lines.join(''));
    P.set('vectors', arrowMarkup(P, [0, 0], u, 'la-arrow la-c1 la-thin', { head: 10, width: 5 }) + arrowMarkup(P, [0, 0], b, 'la-arrow la-v') + `<circle class="la-wdot" cx="${fmtSvg(P.x(w[0]))}" cy="${fmtSvg(P.y(w[1]))}" r="6"/>`);
    P.set('labels', labelMarkup(P, u, 'u', 'la-label la-label-c1', [u[1], -u[0]]) + labelMarkup(P, b, 'b', 'la-label la-label-v', b) + labelMarkup(P, w, 'w', 'la-label la-label-w', [-u[1], u[0]]));
    hLine.place();
    svgL.querySelector('desc').textContent = describe(st);
  }
  function drawFit(st) {
    const pts = FIT_DATA[st.data].pts, g = [], t = [];
    for (let k = 0; k <= 3; k++) { g.push(`M${fmtSvg(C.x(k))} ${Y0}V${Y1}`); t.push(`<text class="la-tick" x="${fmtSvg(C.x(k))}" y="${Y1 + 18}" text-anchor="middle">${k}</text>`); }
    for (let k = -1; k <= 10; k++) { g.push(`M${X0} ${fmtSvg(C.y(k))}H${X1}`); if (k % 2 === 0) t.push(`<text class="la-tick" x="${X0 - 6}" y="${fmtSvg(C.y(k) + 4)}" text-anchor="end">${String(k).replace('-', '−')}</text>`); }
    C.set('grid0', `<rect class="la-chart-frame" x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}"/><path class="la-grid" d="${g.join('')}"/><path class="la-grid-axis" d="M${fmtSvg(C.x(0))} ${Y0}V${Y1}M${X0} ${fmtSvg(C.y(0))}H${X1}"/>${t.join('')}`);
    const seg = (a0, a1, cls) => `<path class="${cls}" clip-path="url(#kl-ff-clip-${uid})" d="M${fmtSvg(C.x(VIEW.x0))} ${fmtSvg(C.y(a0 + a1 * VIEW.x0))}L${fmtSvg(C.x(VIEW.x1))} ${fmtSvg(C.y(a0 + a1 * VIEW.x1))}"/>`;
    C.set('best', values.showBest ? seg(st.b0, st.b1, 'la-other') + `<circle class="la-wdot" cx="${fmtSvg(C.x(st.mx))}" cy="${fmtSvg(C.y(st.my))}" r="6"/>` : '');
    C.set('fit', seg(st.c0, st.c1, 'la-fit'));
    C.set('res', (values.showRes ? pts.map(([x, y]) => { const yh = st.c0 + st.c1 * x; return y === yh ? '' : `<path class="la-resid" d="M${fmtSvg(C.x(x))} ${fmtSvg(C.y(y))}V${fmtSvg(C.y(yh))}"/>`; }).join('') : '')
      + pts.map(([x, y]) => `<circle class="la-datapt" cx="${fmtSvg(C.x(x))}" cy="${fmtSvg(C.y(y))}" r="8"/>`).join(''));
    C.set('labels', values.showBest ? labelMarkup(C, [st.mx, st.my], 'mean point', 'la-label la-label-w', [1, -1]) : '');
    svgF.querySelector('desc').textContent = describe(st);
  }
  function draw(st) {
    const fit = values.view === 'fit';
    svgL.toggleAttribute('hidden', fit); svgF.toggleAttribute('hidden', !fit);
    c.t.el.hidden = fit; for (const k of ['data', 'c0', 'c1', 'showRes', 'showBest']) c[k].el.hidden = !fit;
    for (const [k, inFit] of [['dist2', false], ['dot', false], ['ssr', true], ['sumRes', true], ['b1', true]]) { const tr = ro.el.querySelector(`[data-readout="${k}"]`); if (tr) tr.style.display = inFit === fit ? '' : 'none'; }
    if (fit) drawFit(st); else drawLine(st);
  }
  const describe = (st) => (values.view === 'fit'
    ? `The line y = ${fr(st.c0)} + ${fr(st.c1)}x through ${FIT_DATA[st.data].name}: the sum of squared residuals is ${fr(st.ssr)}${st.best ? ', the smallest possible' : ''}.`
    : `w = ${fr(st.t)}·u = (${fr(st.t * u[0])}, ${fr(st.t * u[1])}). The squared distance from b is ${fr(st.dist2)}${st.near ? ', the smallest possible: b − w is perpendicular to the line' : ''}.`);
  const F = {
    dist2: (st) => `${fr(st.dist2)}${st.near ? ': the smallest possible' : ''}`,
    dot: (st) => `${fr(st.dot)}${st.dot === 0 ? ': b − w is perpendicular to u' : ''}`,
    ssr: (st) => `${fr(st.ssr)}${st.best ? ': the smallest possible' : ''}`,
    sumRes: (st) => `Σr = ${fr(st.sumRes)}, Σx·r = ${fr(st.sumXRes)}`,
    b1: (st) => `y = ${fr(st.b0)} + ${fr(st.b1)}x, with SSR = ${fr(st.ssrBest)}; it passes through the mean point (${fr(st.mx)}, ${fr(st.my)})`,
  };
  const ad = adapter({ root, controls: c, values, ro, compute: (v) => ({ ...fit2(v), view: v.view }), draw, describe, readout: (st) => ro.update(st, F) });
  // w can be dragged along the line (it snaps to quarters of u), unless the lesson locks t
  let locked = false;
  const hLine = addHandle(P, svgL, {
    cls: 'la-h-v', get: () => (locked || values.view !== 'line' ? null : [values.t * u[0], values.t * u[1]]),
    label: () => `The point w, at t = ${fr(values.t)} along u. Drag it along the line, or use the arrow keys (quarter steps).`,
    snap: (p) => { const t = Math.round(((p[0] * u[0] + p[1] * u[1]) / (u[0] ** 2 + u[1] ** 2)) * 4) / 4; const tt = Math.max(M.controls.t.min, Math.min(M.controls.t.max, t)); return [tt * u[0], tt * u[1]]; },
    keyStep: () => 0.25,
    key: (dir) => { values.t = Math.max(M.controls.t.min, Math.min(M.controls.t.max, values.t + dir * 0.25)); ad.update(true); },
    set: (p, how) => { if (how === 'end') return; values.t = Math.round((p[0] / u[0]) * 4) / 4; ad.update(true); },
  });
  const lock0 = ad.lock, unlock0 = ad.unlock;
  ad.lock = (keys) => { if (keys.includes('t')) locked = true; lock0(keys); hLine.place(); };
  ad.unlock = (keys) => { if (keys.includes('t')) locked = false; unlock0(keys); hLine.place(); };
  ad.update(false);
  return ad;
}
