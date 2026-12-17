// Draws the Calculo 3D thumbnail (320 × 160, assets/kv/thumbs/calculo-3d/mark.svg): a saddle z = (x² − y²)/3.2 as a
// wireframe in an oblique view, with its horizontal tangent plane at the saddle point in gold, in the Calculo palette
// (green #0E8A67, gold #F2B632) on the grid background of the Calculo thumbnails. Usage: node tools/previews/calculo-3d-thumb.mjs
import fs from 'node:fs';
const f = (x, y) => (x * x - y * y) / 3.2;
function mesh({ cx, cy, s, n, R, phi = 0.62, el = 0.5 }) {
  const Q = (x, y, z) => { const xr = x * Math.cos(phi) - y * Math.sin(phi), yr = x * Math.sin(phi) + y * Math.cos(phi); return [cx + s * xr, cy - s * (z * Math.cos(el) + yr * Math.sin(el))]; };
  const P = (x, y) => { const z = f(x, y), xr = x * Math.cos(phi) - y * Math.sin(phi), yr = x * Math.sin(phi) + y * Math.cos(phi); return [cx + s * xr, cy - s * (z * Math.cos(el) + yr * Math.sin(el))]; };
  const lines = [];
  for (let i = 0; i <= n; i++) {
    const t = -R + (2 * R * i) / n, a = [], b = [];
    for (let j = 0; j <= 24; j++) { const s = -R + (2 * R * j) / 24; a.push(P(t, s)); b.push(P(s, t)); }
    lines.push(a, b);
  }
  return { lines, P, Q };
}
const d = (pts) => 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L');
// thumbnail
{
  const { lines, P, Q } = mesh({ cx: 160, cy: 84, s: 60, n: 8, R: 1.4 });
  const grid = [...Array(15)].map((_, i) => `M${20 * (i + 1)} 0V160`).join(' ') + ' ' + [...Array(7)].map((_, i) => `M0 ${20 * (i + 1)}H320`).join(' ');
  const edge = [...Array(25)].map((_, j) => P(-1.4, -1.4 + 2.8 * j / 24)).concat([...Array(25)].map((_, j) => P(-1.4 + 2.8 * j / 24, 1.4)), [...Array(25)].map((_, j) => P(1.4, 1.4 - 2.8 * j / 24)), [...Array(25)].map((_, j) => P(1.4 - 2.8 * j / 24, -1.4)));
  const o = P(0, 0);
  const svg = `<svg viewBox="0 0 320 160" xmlns="http://www.w3.org/2000/svg"><path d="${grid}" stroke="#12305a14"/><path d="${d(edge)}Z" fill="#0e8a672e"/><path d="${lines.map(d).join(' ')}" fill="none" stroke="#0e8a67" stroke-width="1.3" stroke-linejoin="round"/><path d="${d(edge)}Z" fill="none" stroke="#0e8a67" stroke-width="2.4" stroke-linejoin="round"/><path d="${d([Q(-0.75, 0.75, 0), Q(0.75, 0.75, 0), Q(0.75, -0.75, 0), Q(-0.75, -0.75, 0)])}Z" fill="#F2B63233" stroke="#F2B632" stroke-width="2.2" stroke-linejoin="round"/><circle cx="${o[0].toFixed(1)}" cy="${o[1].toFixed(1)}" r="5.5" fill="#F2B632" stroke="#0e8a67" stroke-width="2"/></svg>\n`;
  fs.writeFileSync(new URL('../../assets/kv/thumbs/calculo-3d/mark.svg', import.meta.url), svg);
}
// The lab's 64 × 64 mark (assets/kv/thumbs/calculo-3d/icon.svg) is drawn by hand: a bowl z = x² + y² with its rim, one
// level curve and the gold tangent line at the bottom, the 3D counterpart of Calculo's curve and tangent.
