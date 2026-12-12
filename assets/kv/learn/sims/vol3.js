// "When volume disappears" (Milestone 2D): the box spanned by a₁, a₂ (set by the lesson) and a₃ (moved by the learner),
// drawn in space with the unit cube for comparison; a₁ can be scaled by s. Exact through models.vol3: det A is the
// box's signed volume, and the rank says whether it is a solid, a flat hexagon or parallelogram, a segment or a point.
import { SIMS } from './manifest.js';
import { vol3, VOL_BOXES } from '../models.js';
import { h, fmt, numberControl, choiceControl, readouts, adapter } from './common.js';
import { createSpace } from '../../la/space3.js';
import { cubeImage } from '../../la/cubeimage.js';

const M = SIMS.vol3;
const NS = 'http://www.w3.org/2000/svg';
const LABELS = { A: VOL_BOXES.A.name, B: VOL_BOXES.B.name, C: VOL_BOXES.C.name };
const FACES = [[[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]], [[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]];
const fq = (x) => { const r = Math.round(x * 100) / 100; return fmt(r, Number.isInteger(r) ? 0 : Number.isInteger(r * 2) ? 1 : 2); };

export function mount(slotParent, init = {}) {
  const values = { box: 'A', x: 0, y: 0, z: 1, s: 1, ...init };
  const root = h('div', { class: 'kl-sim kl-sim--vol' });
  const uid = Math.random().toString(36).slice(2, 7);
  const svg = document.createElementNS(NS, 'svg');
  for (const [k, v] of Object.entries({ class: 'kl-sim-svg la-space', viewBox: '0 0 600 600', role: 'application', tabindex: '0', 'aria-labelledby': `kl-vo-${uid}-t`, 'aria-describedby': `kl-vo-${uid}-d` })) svg.setAttribute(k, v);
  const desc = h('p', { class: 'kl-vh', id: `kl-vo-${uid}-d` });
  const titleEl = h('p', { class: 'kl-vh', id: `kl-vo-${uid}-t`, text: 'The box spanned by a₁, a₂ and a₃, with the unit cube. Drag to turn the view, or use the arrow keys.' });
  let st0 = null;
  const S = createSpace(svg, { R: 3.2, onChange: () => st0 && draw(st0) });
  const c = {};
  c.box = choiceControl('box', M.controls.box, values.box, (v) => c.box.onInput(v), LABELS);
  for (const k of ['x', 'y', 'z', 's']) c[k] = numberControl(k, M.controls[k], values[k], (v) => c[k].onInput(v));
  const ro = readouts([['det', 'det A, the signed volume'], ['sign', 'Orientation'], ['rank', 'Rank: what the cube becomes']], 'The box');
  const cams = h('div', { class: 'la-cams' });
  S.cameraButtons(cams, '');
  const live = h('p', { class: 'kl-sim-live kl-vh', 'aria-live': 'polite' });
  root.append(h('div', { class: 'kl-sim-stage' }, svg, cams, titleEl, desc), h('div', { class: 'kl-sim-panel' }, h('div', { class: 'kl-ctls' }, ...Object.values(c).map((x) => x.el)), ro.el), live);
  slotParent.append(root);

  function draw(st) {
    st0 = st;
    const B = VOL_BOXES[st.box], a1 = B.a1.map((v) => v * st.s), a2 = B.a2, a3 = [st.x, st.y, st.z];
    const corner = (p) => [0, 1, 2].map((i) => p[0] * a1[i] + p[1] * a2[i] + p[2] * a3[i]);
    const far = Math.max(Math.sqrt(3), ...FACES.flat().map((p) => Math.hypot(...corner(p))));
    const sc = 2.6 / far, s3 = (v) => v.map((x) => x * sc);
    const items = FACES.map((f) => ({ kind: 'poly', pts: [...f, f[0]].map(s3), cls: 'la-cube-edge' }));
    const img = cubeImage([a1, a2, a3], st.rank);
    if (img.kind === 'solid') for (const f of img.faces) items.push({ kind: 'poly', closed: true, pts: f.map(s3), cls: 'la-box-face' });
    else if (img.kind === 'flat') items.push({ kind: 'poly', closed: true, pts: img.outline.map(s3), cls: 'la-box-face la-box-flat' });
    else if (img.kind === 'segment') items.push({ kind: 'poly', pts: img.ends.map(s3), cls: 'la-box-seg' });
    [a1, a2, a3].forEach((a, j) => { if (Math.hypot(...a) > 0) items.push({ kind: 'arrow', to: s3(a), cls: `la-arrow la-c${j + 1}`, label: `a${'₁₂₃'[j]}`, labelCls: `la-label la-label-c${j + 1}` }); });
    S.render(items, { title: 'The box spanned by the columns', desc: describe(st) });
    desc.textContent = describe(st);
  }
  const shape = (st) => ['a point', 'a line segment', st.hex ? 'a flat hexagon' : 'a flat parallelogram', 'a solid box'][st.rank];
  const describe = (st) => `a₃ = (${fq(st.x)}, ${fq(st.y)}, ${fq(st.z)}). det A = ${fq(st.det)}: the cube becomes ${shape(st)}${st.rank === 3 ? `, ${st.sign > 0 ? 'right-handed' : 'left-handed (mirrored)'}` : ''}.`;
  const F = {
    det: (st) => `${fq(st.det)}${st.det === 0 ? ': no volume' : `, volume ${fq(st.vol)}`}`,
    sign: (st) => (st.sign > 0 ? 'right-handed (positive)' : st.sign < 0 ? 'left-handed: a mirror image (negative)' : 'undefined: the box is flat'),
    rank: (st) => `${st.rank}: ${shape(st)}`,
  };
  const ad = adapter({ root, controls: c, values, ro, compute: (v) => vol3(v), draw, describe, readout: (st) => ro.update(st, F) });
  ad.update(false);
  return ad;
}
