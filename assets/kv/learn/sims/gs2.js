// "Undo the tilt" (Milestone 2D). Two parts, chosen by the lesson with `view`:
//   tilt:     two vectors a₁, a₂. The learner removes c times the first vector from the second, w₂ = a₂ − c·a₁, and
//             looks for the c that makes w₂ perpendicular to a₁ (one Gram–Schmidt step); then scales the first vector by
//             s towards length 1 (normalizing). `swap` starts from a₂ instead, which gives a different perpendicular pair.
//   rounding: the three-column Läuchli example with a chosen ε; bars show how far Q is from orthogonal for classical
//             and modified Gram–Schmidt and Householder QR, computed in floating point.
// Exact in the tilt part (fractions, through models.gs2); the rounding part is floating point on purpose.
import { SIMS } from './manifest.js';
import { gs2 } from '../models.js';
import { h, fmt, numberControl, flagControl, choiceControl, readouts, adapter } from './common.js';
import { createPlane, gridMarkup, tickMarkup, arrowMarkup, labelMarkup, polylineMarkup, fmtSvg, addHandle } from '../../la/plane.js';
import { fr } from './fit2.js';

const M = SIMS.gs2;
const NS = 'http://www.w3.org/2000/svg';
const LABELS = { tilt: 'Making two vectors perpendicular', rounding: 'Rounding in three methods', e2: '10⁻²', e4: '10⁻⁴', e6: '10⁻⁶', e8: '10⁻⁸', e10: '10⁻¹⁰' };
const sci = (x) => (x === 0 ? '0' : x.toExponential(1).replace(/e\+?(-?)(\d+)/, (_, s, k) => ` × 10${s ? '⁻' : ''}${[...k].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('')}`));

export function mount(slotParent, init = {}) {
  const values = { view: 'tilt', a1x: 2, a1y: 1, a2x: 1, a2y: 3, c: 0, s: 1, swap: false, eps: 'e2', ...init };
  const root = h('div', { class: 'kl-sim kl-sim--gs' });
  const uid = Math.random().toString(36).slice(2, 7);
  const svg = document.createElementNS(NS, 'svg');
  for (const [k, v] of Object.entries({ class: 'kl-sim-svg la-plane', viewBox: '0 0 600 600', role: 'group', 'aria-labelledby': `kl-gs-${uid}-title`, 'aria-describedby': `kl-gs-${uid}-desc` })) svg.setAttribute(k, v);
  svg.innerHTML = `<title id="kl-gs-${uid}-title">Two vectors, and the second one with part of the first removed</title><desc id="kl-gs-${uid}-desc"></desc>`;
  const bars = document.createElementNS(NS, 'svg');
  for (const [k, v] of Object.entries({ class: 'kl-sim-svg la-bars', viewBox: '0 0 600 360', role: 'img', 'aria-labelledby': `kl-gb-${uid}-title` })) bars.setAttribute(k, v);
  bars.innerHTML = `<title id="kl-gb-${uid}-title">Loss of orthogonality for three methods, on a scale from 10⁻¹⁶ to 1</title><g data-layer="bars"></g>`;
  const P = createPlane(svg, { range: 5, layers: ['grid0', 'fill', 'lines', 'vectors', 'labels'] });
  const c = {};
  c.view = choiceControl('view', M.controls.view, values.view, (v) => c.view.onInput(v), LABELS);
  for (const k of ['a1x', 'a1y', 'a2x', 'a2y', 'c', 's']) c[k] = numberControl(k, M.controls[k], values[k], (v) => c[k].onInput(v));
  c.swap = flagControl('swap', M.controls.swap, values.swap, (v) => c.swap.onInput(v));
  c.eps = choiceControl('eps', M.controls.eps, values.eps, (v) => c.eps.onInput(v), LABELS);
  const ro = readouts([['w2x', 'w₂ = (second) − c·(first)'], ['dot', 'w₂·(first)'], ['len2', '|w₂|²'], ['slen2', 's·(first): squared length'], ['cgs', 'Loss of orthogonality: largest entry of QᵀQ − I']], 'One Gram–Schmidt step');
  const live = h('p', { class: 'kl-sim-live kl-vh', 'aria-live': 'polite' });
  root.append(h('div', { class: 'kl-sim-stage' }, svg, bars), h('div', { class: 'kl-sim-panel' }, h('div', { class: 'kl-ctls' }, ...Object.values(c).map((x) => x.el)), ro.el), live);
  slotParent.append(root);

  const names = (st) => (st.swap ? ['a₂', 'a₁'] : ['a₁', 'a₂']);
  function drawTilt(st) {
    P.set('grid0', gridMarkup(P, { cls: 'la-grid' }) + tickMarkup(P, 1));
    const a1 = [st.a1x, st.a1y], a2 = [st.a2x, st.a2y], [f, s2] = st.swap ? [a2, a1] : [a1, a2], [nf, ns] = names(st);
    const proj = [st.c * f[0], st.c * f[1]], w2 = [st.w2x, st.w2y], sv = [st.s * f[0], st.s * f[1]];
    const pts = []; for (let i = 0; i <= 96; i++) { const t = (i / 96) * 2 * Math.PI; pts.push(`${fmtSvg(P.x(Math.cos(t)))},${fmtSvg(P.y(Math.sin(t)))}`); }
    P.set('fill', `<polyline class="la-unit" points="${pts.join(' ')}" fill="none"/>`);
    const lines = [`<path class="la-pr-seg" d="M${P.pt(s2)}L${P.pt(w2)}"/>`];
    if (st.perp && !st.w2zero && Math.hypot(...f) > 0) {
      const a = 0.3, nf2 = Math.hypot(...f), nw = Math.hypot(...w2), uf = f.map((x) => (x / nf2) * a), uw = w2.map((x) => (x / nw) * a);
      lines.push(polylineMarkup(P, [uf, [uf[0] + uw[0], uf[1] + uw[1]], uw], 'la-right'));
    }
    P.set('lines', lines.join(''));
    const vec = [arrowMarkup(P, [0, 0], a1, 'la-arrow la-c1 la-thin', { head: 10, width: 5 }), arrowMarkup(P, [0, 0], a2, 'la-arrow la-c2 la-thin', { head: 10, width: 5 })];
    if (st.c !== 0) vec.push(arrowMarkup(P, [0, 0], proj, 'la-arrow la-pr', { head: 10, width: 5 }));
    vec.push(st.w2zero ? `<circle class="la-zero-dot" cx="${fmtSvg(P.x(0))}" cy="${fmtSvg(P.y(0))}" r="7"/>` : arrowMarkup(P, [0, 0], w2, 'la-arrow la-v'));
    if (st.s !== 1 && Math.hypot(...sv) > 0) vec.push(arrowMarkup(P, [0, 0], sv, 'la-arrow la-q', { head: 10, width: 6 }));
    P.set('vectors', vec.join(''));
    const lab = [labelMarkup(P, a1, 'a₁', 'la-label la-label-c1', a1), labelMarkup(P, a2, 'a₂', 'la-label la-label-c2', a2), st.w2zero ? labelMarkup(P, [0, 0], 'w₂ = 0', 'la-label', [1, -1]) : labelMarkup(P, w2, 'w₂', 'la-label la-label-v', w2)];
    if (st.c !== 0) lab.push(labelMarkup(P, proj, `${fr(st.c)}·${nf}`, 'la-label la-label-pr', [proj[1], -proj[0]]));
    P.set('labels', lab.join(''));
    handles.forEach((hd) => hd.place());
    svg.querySelector('desc').textContent = describe(st);
  }
  function drawBars(st) {
    const L = (x) => Math.max(-16, Math.min(0, Math.log10(Math.max(x, 1e-17)))), X = (x) => 30 + ((L(x) + 16) / 16) * 420;
    const ticks = [-16, -12, -8, -4, 0].map((k) => `<path class="la-grid" d="M${fmtSvg(X(10 ** k))} 40V300"/><text class="la-tick" x="${fmtSvg(X(10 ** k))}" y="322" text-anchor="middle">10${k ? '⁻' + [...String(-k)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('') : '⁰'}</text>`);
    const rows = [['Classical Gram–Schmidt', st.cgs], ['Modified Gram–Schmidt', st.mgs], ['Householder QR', st.hh]].map(([name, v], i) => {
      const y = 22 + i * 92;
      return `<text class="la-bar-name" x="30" y="${y + 16}">${name}</text><rect class="la-bar la-bar-${i}" x="30" y="${y + 26}" width="${fmtSvg(Math.max(2, X(v) - 30))}" height="34"/><text class="la-bar-val" x="${fmtSvg(X(v) + 8)}" y="${y + 50}">${sci(v)}</text>`;
    });
    bars.querySelector('[data-layer="bars"]').innerHTML = ticks.join('') + rows.join('') + '<text class="la-tick" x="240" y="352" text-anchor="middle">largest entry of QᵀQ − I (0 would be perfectly orthogonal)</text>';
  }
  function draw(st) {
    const r = values.view === 'rounding';
    svg.toggleAttribute('hidden', r); bars.toggleAttribute('hidden', !r);
    for (const k of ['a1x', 'a1y', 'a2x', 'a2y', 'c', 's', 'swap']) c[k].el.hidden = r;
    c.eps.el.hidden = !r;
    for (const [k, inR] of [['w2x', false], ['dot', false], ['len2', false], ['slen2', false], ['cgs', true]]) { const tr = ro.el.querySelector(`[data-readout="${k}"]`); if (tr) tr.style.display = inR === r ? '' : 'none'; }
    if (r) drawBars(st); else drawTilt(st);
  }
  const describe = (st) => {
    if (values.view === 'rounding') return `ε = ${LABELS[st.eps]}. Loss of orthogonality: classical Gram–Schmidt ${sci(st.cgs)}, modified ${sci(st.mgs)}, Householder ${sci(st.hh)}.`;
    const [nf, ns] = names(st);
    return `w₂ = ${ns} − ${fr(st.c)}·${nf} = (${fr(st.w2x)}, ${fr(st.w2y)}). ${st.w2zero ? 'Nothing is left: the two vectors are on one line.' : st.perp ? `w₂ is perpendicular to ${nf}.` : `w₂·${nf} = ${fr(st.dot)}, not yet perpendicular.`}${st.s !== 1 ? ` s·${nf} has squared length ${fr(st.slen2)}${st.unit ? ', a unit vector' : ''}.` : ''}`;
  };
  const F = {
    w2x: (st) => `(${fr(st.w2x)}, ${fr(st.w2y)})${st.w2zero ? ': nothing left' : ''}`,
    dot: (st) => `${fr(st.dot)}${st.perp ? ': perpendicular' : ''}`,
    len2: (st) => fr(st.len2),
    slen2: (st) => `${fr(st.slen2)}${st.unit ? ': length 1' : ''} (the first vector itself: ${fr(st.firstLen2)})`,
    cgs: (st) => `classical ${sci(st.cgs)}; modified ${sci(st.mgs)}; Householder ${sci(st.hh)}`,
  };
  const ad = adapter({ root, controls: c, values, ro, compute: (v) => ({ ...gs2(v), view: v.view }), draw, describe, readout: (st) => ro.update(st, F) });
  const locked = new Set();
  const snap = (pt) => pt.map((x) => Math.max(-4, Math.min(4, Math.round(x * 2) / 2)));
  const handles = [['a1x', 'a1y', 'la-h-c1', 'Tip of a₁'], ['a2x', 'a2y', 'la-h-c2', 'Tip of a₂']].map(([kx, ky, cls, name]) => addHandle(P, svg, {
    cls, get: () => (values.view !== 'tilt' || locked.has(kx) || locked.has(ky) ? null : [values[kx], values[ky]]),
    label: (pt) => `${name}, now at (${fmt(pt[0], 1)}, ${fmt(pt[1], 1)}). Drag it, or use the arrow keys (steps of one half).`,
    snap, keyStep: () => 0.5,
    set: (pt, how) => { if (how === 'end') return; values[kx] = pt[0]; values[ky] = pt[1]; ad.update(true); },
  }));
  const lock0 = ad.lock, unlock0 = ad.unlock;
  ad.lock = (keys) => { keys.forEach((k) => locked.add(k)); lock0(keys); handles.forEach((hd) => hd.place()); };
  ad.unlock = (keys) => { keys.forEach((k) => locked.delete(k)); unlock0(keys); handles.forEach((hd) => hd.place()); };
  ad.update(false);
  return ad;
}
