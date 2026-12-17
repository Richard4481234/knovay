// "Where does the fluid go?" (Milestone 3D, Calculo 3D): the family F = (ax − by, bx + ay), whose divergence is 2a
// everywhere and whose scalar curl is 2b everywhere, with a and b set apart from each other. A small square of side
// h centred at (cx, cy) is drawn with the field; the flux out through its four sides and the circulation round them
// are worked out exactly, edge by edge, and compared with (div F)·area and (curl F)·area.
//
// Exactly, with x0 = cx − h/2, x1 = cx + h/2, y0 = cy − h/2, y1 = cy + h/2 and the square travelled anticlockwise:
//   circulation ∮ P dx + Q dy = (a·cx·h − b·y0·h) + (b·x1·h + a·cy·h) + (−a·cx·h + b·y1·h) + (−b·x0·h − a·cy·h) = 2b·h²
//   flux        ∮ P dy − Q dx = 2a·h²
// so circulation/area = 2b = curl F and flux/area = 2a = div F, whatever the square and wherever it sits. That is
// what divergence and curl mean, and it is why they are local: the square may be as small as you like.
import { SIMS } from './manifest.js';
import { h, s as svgEl, fmt, numberControl, readouts, adapter } from './common.js';

const M = SIMS.fluid;
export function fluidState(v) {
  const { a, b, cx, cy } = v, hh = v.h;
  const x0 = cx - hh / 2, x1 = cx + hh / 2, y0 = cy - hh / 2, y1 = cy + hh / 2, area = hh * hh;
  // the four edges, anticlockwise from the bottom, each exactly
  const circ = [a * cx * hh - b * y0 * hh, b * x1 * hh + a * cy * hh, -a * cx * hh + b * y1 * hh, -b * x0 * hh - a * cy * hh];
  const flux = [-(b * cx * hh + a * y0 * hh), a * x1 * hh - b * cy * hh, b * cx * hh + a * y1 * hh, -(a * x0 * hh) + b * cy * hh];
  const circulation = circ.reduce((s, t) => s + t, 0), fluxOut = flux.reduce((s, t) => s + t, 0);
  const speed = Math.hypot(a * cx - b * cy, b * cx + a * cy);
  return {
    a, b, cx, cy, h: hh, area, div: 2 * a, curl: 2 * b, circulation, fluxOut,
    circPerArea: circulation / area, fluxPerArea: fluxOut / area,
    circEdges: circ, fluxEdges: flux, speed,
    spreads: a > 1e-12 ? 1 : a < -1e-12 ? -1 : 0, turns: b > 1e-12 ? 1 : b < -1e-12 ? -1 : 0,
  };
}
export function mount(slotParent, init = {}) {
  const values = { a: 0, b: 1, cx: 0.6, cy: 0.4, h: 0.6, ...init };
  const root = h('div', { class: 'kl-sim kl-sim--fluid' });
  const id = `kl-fl-${Math.random().toString(36).slice(2, 7)}`;
  const svg = svgEl('svg', { class: 'kl-sim-svg c3-map', viewBox: '0 0 400 400', role: 'img', 'aria-labelledby': `${id}-t`, 'aria-describedby': `${id}-d` });
  const title = h('p', { class: 'kl-vh', id: `${id}-t`, text: 'The field with a small square in it' });
  const desc = h('p', { class: 'kl-sim-caption', id: `${id}-d` });
  const c = {
    a: numberControl('a', M.controls.a, values.a, (v) => c.a.onInput(v)),
    b: numberControl('b', M.controls.b, values.b, (v) => c.b.onInput(v)),
    cx: numberControl('cx', M.controls.cx, values.cx, (v) => c.cx.onInput(v)),
    cy: numberControl('cy', M.controls.cy, values.cy, (v) => c.cy.onInput(v)),
    h: numberControl('h', M.controls.h, values.h, (v) => c.h.onInput(v)),
  };
  const ro = readouts([['div', 'div F = 2a'], ['curl', 'curl F = 2b'], ['fluxOut', 'Flux out of the square'], ['circulation', 'Circulation round it'],
    ['fluxPerArea', 'Flux ÷ area'], ['circPerArea', 'Circulation ÷ area']]);
  const live = h('p', { class: 'kl-sim-live kl-vh', 'aria-live': 'polite' });
  root.append(h('div', { class: 'kl-sim-stage' }, h('figure', { class: 'kl-sim-fig' }, svg, title, desc)),
    h('div', { class: 'kl-sim-panel' }, h('div', { class: 'kl-sim-controls' }, c.a.el, c.b.el, c.cx.el, c.cy.el, c.h.el), ro.el, live));
  slotParent.append(root);

  const LIM = 2, X = (x) => 200 + (x / LIM) * 170, Y = (y) => 200 - (y / LIM) * 170;
  function draw(st) {
    const F = (x, y) => [st.a * x - st.b * y, st.b * x + st.a * y];
    let p = `<path class="c3-grid" d="M${X(-LIM)} ${Y(0)}L${X(LIM)} ${Y(0)}M${X(0)} ${Y(-LIM)}L${X(0)} ${Y(LIM)}"/>`;
    const n = 11, step = (2 * LIM) / n;
    let max = 1e-9;
    const pts = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = -LIM + (i + 0.5) * step, y = -LIM + (j + 0.5) * step, v = F(x, y);
      pts.push([x, y, v]); max = Math.max(max, Math.hypot(...v));
    }
    for (const [x, y, v] of pts) {
      const k = (step * 0.9 * Math.min(1, Math.hypot(...v) / max)) / (Math.hypot(...v) || 1);
      const x1 = X(x), y1 = Y(y), x2 = X(x + v[0] * k), y2 = Y(y + v[1] * k);
      const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, head = Math.min(5, d * 0.45);
      p += `<path class="c3-farrow" style="opacity:${(0.3 + 0.6 * Math.min(1, Math.hypot(...v) / max)).toFixed(2)}" d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}M${x2.toFixed(1)} ${y2.toFixed(1)}L${(x2 - head * (ux + uy * 0.5)).toFixed(1)} ${(y2 - head * (uy - ux * 0.5)).toFixed(1)}M${x2.toFixed(1)} ${y2.toFixed(1)}L${(x2 - head * (ux - uy * 0.5)).toFixed(1)} ${(y2 - head * (uy + ux * 0.5)).toFixed(1)}"/>`;
    }
    const x0 = st.cx - st.h / 2, x1 = st.cx + st.h / 2, y0 = st.cy - st.h / 2, y1 = st.cy + st.h / 2;
    const box = `M${X(x0)} ${Y(y0)}L${X(x1)} ${Y(y0)}L${X(x1)} ${Y(y1)}L${X(x0)} ${Y(y1)}Z`;
    p += `<path class="c3-region-fill" d="${box}"/><path class="c3-bdry" d="${box}"/>`;
    // an arrowhead on each side, showing the way round
    const mids = [[st.cx, y0, 1, 0], [x1, st.cy, 0, 1], [st.cx, y1, -1, 0], [x0, st.cy, 0, -1]];
    for (const [mx, my, ux, uy] of mids) {
      const px = X(mx), py = Y(my), s = 8, vx = ux, vy = -uy;
      p += `<path class="c3-bdrymark" d="M${(px + vx * s).toFixed(1)} ${(py + vy * s).toFixed(1)}L${(px - vx * s * 0.6 - vy * s * 0.6).toFixed(1)} ${(py - vy * s * 0.6 + vx * s * 0.6).toFixed(1)}L${(px - vx * s * 0.6 + vy * s * 0.6).toFixed(1)} ${(py - vy * s * 0.6 - vx * s * 0.6).toFixed(1)}Z"/>`;
    }
    svg.innerHTML = p;
    desc.textContent = `The field F = (${fmt(st.a, 2)}x − ${fmt(st.b, 2)}y, ${fmt(st.b, 2)}x + ${fmt(st.a, 2)}y) on −2 ≤ x ≤ 2, −2 ≤ y ≤ 2, with a square of side ${fmt(st.h, 2)} centred at (${fmt(st.cx, 2)}, ${fmt(st.cy, 2)}). The square's sides carry arrowheads showing the way round, anticlockwise. ${st.spreads > 0 ? 'The field carries fluid out of the square' : st.spreads < 0 ? 'The field carries fluid into the square' : 'As much fluid enters the square as leaves it'}, and ${st.turns > 0 ? 'turns it anticlockwise' : st.turns < 0 ? 'turns it clockwise' : 'does not turn it at all'}.`;
  }
  const F = {
    div: (st) => `${fmt(st.div, 4)} everywhere`, curl: (st) => `${fmt(st.curl, 4)} everywhere`,
    fluxOut: (st) => `${fmt(st.fluxOut, 5)} (exactly 2a·h² = ${fmt(2 * st.a, 3)}·${fmt(st.area, 4)}; side by side: ${st.fluxEdges.map((e) => fmt(e, 3)).join(', ')})`,
    circulation: (st) => `${fmt(st.circulation, 5)} (exactly 2b·h² = ${fmt(2 * st.b, 3)}·${fmt(st.area, 4)}; side by side, anticlockwise: ${st.circEdges.map((e) => fmt(e, 3)).join(', ')})`,
    fluxPerArea: (st) => fmt(st.fluxPerArea, 5), circPerArea: (st) => fmt(st.circPerArea, 5),
  };
  const describe = (st) => `a = ${fmt(st.a, 2)}, b = ${fmt(st.b, 2)}: div F = ${fmt(st.div, 3)}, curl F = ${fmt(st.curl, 3)}; flux ${fmt(st.fluxOut, 4)}, circulation ${fmt(st.circulation, 4)}.`;
  const ad = adapter({ root, controls: c, values, ro, compute: (v) => fluidState(v), draw, describe, readout: (st) => ro.update(st, F) });
  ad.update(false);
  return ad;
}
