// "The boundary tells the story" (Milestone 3D, Calculo 3D): one circle, many surfaces.
//
// The surfaces are the caps S_k : z = k(1 − x² − y²) over the unit disc, k from −1.5 (a bowl) through 0 (the flat
// disc) to 1.5 (a dome). Every one of them has the same boundary, the unit circle in the plane z = 0, and the
// family is drawn here in cross-section so that the one circle and the many surfaces are both visible.
//
// Everything below is exact. With r(x, y) = (x, y, k(1 − x² − y²)) over the unit disc, r_x × r_y = (2kx, 2ky, 1),
// which points upward for every k.
//
// Fields: spin = (−y, x, 0), lift = (0, 0, z), and both together.
//   curl(spin) = (0, 0, 2), curl(lift) = 0, div(spin) = 0, div(lift) = 1.
//   Stokes, open cap:   ∬ curl F · dS = ∬_disc 2 dA = 2π for the spin, 0 without it — the same for every k, because
//                       the integrand does not involve k at all. The work round the unit circle is 2π likewise.
//   divergence, closed: cap ∪ flat disc bounds a solid of volume ∫∫ |k|(1 − r²) dA = π|k|/2. For the lift,
//                       div F = 1, so the integral of the divergence is that volume; the flat disc carries no flux
//                       (F = 0 on z = 0) and the cap carries ∬ k(1 − r²) dA = πk/2, which with the outward side —
//                       up when k > 0, down when k < 0 — is π|k|/2 as well.
import { SIMS } from './manifest.js';
import { h, s as svgEl, fmt, numberControl, choiceControl, readouts, adapter } from './common.js';

const M = SIMS.boundary;
const PI = Math.PI;

export function boundaryState(v) {
  const k = v.k, spin = v.field !== 'lift', lift = v.field !== 'spin', closed = v.mode === 'closed';
  const curlZ = spin ? 2 : 0;
  const div = lift ? 1 : 0;
  const fluxCurl = curlZ * PI;                 // 2 × the area of the unit disc the cap projects onto
  const work = curlZ * PI;                     // ∮ F · dr round the unit circle, computed on its own
  const volume = (PI * Math.abs(k)) / 2;
  const fluxCap = lift ? (PI * Math.abs(k)) / 2 : 0;   // outward: up for k > 0, down for k < 0
  const fluxDisc = 0;                          // F = 0 on z = 0 for both parts of the field
  const fluxClosed = fluxCap + fluxDisc;
  const divVolume = div * volume;
  return {
    k, field: v.field, mode: v.mode, closed: closed ? 1 : 0,
    curlZ, div, fluxCurl, work, shadow: PI,
    volume, fluxCap, fluxDisc, fluxClosed, divVolume,
    sidesAgree: Math.abs((closed ? fluxClosed - divVolume : fluxCurl - work)) < 1e-12 ? 1 : 0,
    dependsOnK: 0,                             // neither side of either theorem moves when k changes, and this says so
    bulge: k > 1e-12 ? 1 : k < -1e-12 ? -1 : 0,
  };
}

export function mount(slotParent, init = {}) {
  const values = { k: 0.8, field: 'spin', mode: 'cap', ...init };
  const root = h('div', { class: 'kl-sim kl-sim--boundary' });
  const id = `kl-bd-${Math.random().toString(36).slice(2, 7)}`;
  const svg = svgEl('svg', { class: 'kl-sim-svg c3-map', viewBox: '0 0 400 320', role: 'img', 'aria-labelledby': `${id}-t`, 'aria-describedby': `${id}-d` });
  const title = h('p', { class: 'kl-vh', id: `${id}-t`, text: 'The family of caps on one circle, in cross-section' });
  const desc = h('p', { class: 'kl-sim-caption', id: `${id}-d` });
  const c = {
    k: numberControl('k', M.controls.k, values.k, (v) => c.k.onInput(v)),
    field: choiceControl('field', M.controls.field, values.field, (v) => c.field.onInput(v), { spin: 'Spin: (−y, x, 0)', lift: 'Lift: (0, 0, z)', both: 'Both: (−y, x, z)' }),
    mode: choiceControl('mode', M.controls.mode, values.mode, (v) => c.mode.onInput(v), { cap: 'The cap alone', closed: 'The cap and the disc, closed' }),
  };
  const ro = readouts([['curlZ', 'curl F (its z component)'], ['div', 'div F'], ['fluxCurl', 'Stokes: ∬ curl F · dS through the cap'],
    ['work', 'Stokes: ∮ F · dr round the circle'], ['volume', 'The solid’s volume'],
    ['divVolume', 'Divergence: ∭ div F dV'], ['fluxClosed', 'Divergence: ∯ F · dS out of it']]);
  const live = h('p', { class: 'kl-sim-live kl-vh', 'aria-live': 'polite' });
  root.append(h('div', { class: 'kl-sim-stage' }, h('figure', { class: 'kl-sim-fig' }, svg, title, desc)),
    h('div', { class: 'kl-sim-panel' }, h('div', { class: 'kl-sim-controls' }, c.k.el, c.field.el, c.mode.el), ro.el, live));
  slotParent.append(root);

  // the cross-section: x across, z up. The cap is z = k(1 − x²) along y = 0.
  const X = (x) => 200 + x * 120, Z = (z) => 180 - z * 85;
  function draw(st) {
    const cap = (k) => { let d = ''; for (let i = 0; i <= 60; i++) { const x = -1 + (2 * i) / 60; d += `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Z(k * (1 - x * x)).toFixed(1)}`; } return d; };
    let p = `<path class="c3-grid" d="M${X(-1.5)} ${Z(0)}L${X(1.5)} ${Z(0)}M${X(0)} ${Z(-1.7)}L${X(0)} ${Z(1.7)}"/>`;
    // the other members of the family, faint: the same circle, different surfaces
    for (const k of [-1.5, -1, -0.5, 0.5, 1, 1.5]) if (Math.abs(k - st.k) > 1e-9) p += `<path class="c3-ghost" d="${cap(k)}"/>`;
    if (st.closed) p += `<path class="c3-region-fill" d="${cap(st.k)}L${X(-1).toFixed(1)} ${Z(0).toFixed(1)}Z"/>`;
    p += `<path class="c3-cap" d="${cap(st.k)}"/>`;
    if (st.closed) p += `<path class="c3-capdisc" d="M${X(-1).toFixed(1)} ${Z(0).toFixed(1)}L${X(1).toFixed(1)} ${Z(0).toFixed(1)}"/>`;
    // the boundary circle, seen end-on as two points, and never moving
    for (const x of [-1, 1]) p += `<circle class="c3-bdrypt" cx="${X(x).toFixed(1)}" cy="${Z(0).toFixed(1)}" r="5.5"/>`;
    // the field, as arrows in this slice
    const F = (x, z) => [st.field === 'lift' ? 0 : 0, st.field === 'spin' ? 0 : z];  // in the y = 0 slice the spin part points along y, out of the page
    for (let i = 0; i <= 6; i++) for (let j = 0; j <= 4; j++) {
      const x = -1.5 + (3 * i) / 6, z = -1.4 + (2.8 * j) / 4, v = F(x, z);
      const px = X(x), pz = Z(z);
      if (st.field !== 'spin' && Math.abs(v[1]) > 1e-9) {
        const L = Math.min(26, Math.abs(v[1]) * 26), dir = v[1] > 0 ? -1 : 1;
        p += `<path class="c3-farrow" d="M${px.toFixed(1)} ${pz.toFixed(1)}L${px.toFixed(1)} ${(pz + dir * L).toFixed(1)}M${px.toFixed(1)} ${(pz + dir * L).toFixed(1)}L${(px - 3.5).toFixed(1)} ${(pz + dir * L - dir * 5).toFixed(1)}M${px.toFixed(1)} ${(pz + dir * L).toFixed(1)}L${(px + 3.5).toFixed(1)} ${(pz + dir * L - dir * 5).toFixed(1)}"/>`;
      } else if (st.field !== 'lift' && Math.abs(x) > 0.05) {
        // the spin part runs along y, which in this slice is into the page on the right (x > 0) and out of it on the
        // left: the usual ⊗ and ⊙. On the axis itself the field is zero, so nothing is drawn there.
        p += `<circle class="c3-outdot" cx="${px.toFixed(1)}" cy="${pz.toFixed(1)}" r="3.2"/>`;
        if (x > 0) p += `<path class="c3-outcross" d="M${(px - 2.4).toFixed(1)} ${(pz - 2.4).toFixed(1)}L${(px + 2.4).toFixed(1)} ${(pz + 2.4).toFixed(1)}M${(px - 2.4).toFixed(1)} ${(pz + 2.4).toFixed(1)}L${(px + 2.4).toFixed(1)} ${(pz - 2.4).toFixed(1)}"/>`;
        else p += `<circle class="c3-outdot" cx="${px.toFixed(1)}" cy="${pz.toFixed(1)}" r="1.1"/>`;
      }
    }
    svg.innerHTML = p;
    desc.textContent = `A cross-section through y = 0. The thick curve is the cap z = ${fmt(st.k, 2)}(1 − x² − y²); the faint curves are other members of the same family. All of them meet the plane z = 0 at the same unit circle, marked by the two dots at x = −1 and x = 1. `
      + (st.closed ? 'The flat disc closes the cap into a closed surface, and the shaded area is the solid between them. ' : 'The cap is taken on its own, so its boundary is that circle. ')
      + (st.field === 'spin' ? 'The spin field runs round the z-axis, so in this slice it points straight into the page on the right (⊗) and out of it on the left (⊙), and is zero on the axis itself.'
        : st.field === 'lift' ? 'The lift field points up above the plane and down below it, growing with height.'
          : 'The lift part points up above the plane and down below it; the spin part runs round the axis, into the page on the right (⊗) and out of it on the left (⊙).');
  }
  const F = {
    curlZ: (st) => `${fmt(st.curlZ, 3)} everywhere`, div: (st) => `${fmt(st.div, 3)} everywhere`,
    fluxCurl: (st) => `${fmt(st.fluxCurl, 5)}${st.curlZ ? ` (exactly the curl's z component, ${fmt(st.curlZ, 3)}, times π, the area of the shadow every cap casts on the plane)` : ' (the curl is zero)'}`,
    work: (st) => `${fmt(st.work, 5)}${st.curlZ ? ' (exactly 2π, computed round the circle on its own)' : ' (exactly 0)'}`,
    volume: (st) => `${fmt(st.volume, 5)} (exactly π|k|/2)`,
    divVolume: (st) => `${fmt(st.divVolume, 5)}${st.div ? ' (the volume, since div F = 1)' : ' (the divergence is zero)'}`,
    fluxClosed: (st) => `${fmt(st.fluxClosed, 5)} (the cap ${fmt(st.fluxCap, 4)} and the flat disc ${fmt(st.fluxDisc, 4)})`,
  };
  const describe = (st) => `k = ${fmt(st.k, 2)}, the ${st.field} field, ${st.closed ? 'closed' : 'the cap alone'}: `
    + (st.closed ? `volume ${fmt(st.volume, 4)}, ∭ div F dV ${fmt(st.divVolume, 4)}, flux out ${fmt(st.fluxClosed, 4)}.`
      : `∬ curl F · dS ${fmt(st.fluxCurl, 4)}, ∮ F · dr ${fmt(st.work, 4)}.`);
  const ad = adapter({ root, controls: c, values, ro, compute: (v) => boundaryState(v), draw, describe, readout: (st) => ro.update(st, F) });
  ad.update(false);
  return ad;
}
