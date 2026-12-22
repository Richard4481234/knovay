// What the vector calculus pages share when they draw in the plane (Milestone 3D), as intkit.js does for the
// multiple-integral pages: a field's arrows on a flat map, a parametric path, an arrowhead that shows which way a
// path is travelled, and marks where a field is not defined. The mathematics is in calc/, never here.
import * as S from '../calc/sym.js';
import { planeFrame, pathOf } from './intkit.js';
import { jobRunner } from './jobs.js';
import { runVectorJob } from './vector-jobs.js';
import { setText, announce } from './explorer.js';

export { planeFrame, pathOf };

// the field's arrows on a grid, scaled so the longest fits a cell; 'unit' draws them all the same length
export function fieldArrows(fld, fr, box, n = 11, { style = 'prop', cls = 'c3-farrow' } = {}) {
  const pts = [], vs = [];
  const hx = (box.x[1] - box.x[0]) / n, hy = (box.y[1] - box.y[0]) / n;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const p = [box.x[0] + (i + 0.5) * hx, box.y[0] + (j + 0.5) * hy];
      const v = fld.F(p);
      if (v && v.every(Number.isFinite)) { pts.push(p); vs.push([v[0], v[1]]); }
    }
  }
  const lens = vs.map((v) => Math.hypot(...v)), max = Math.max(1e-12, ...lens);
  const cell = Math.min(hx, hy) * 0.92;
  let s = '';
  for (let k = 0; k < pts.length; k++) {
    const L = lens[k] || 1;
    const f = style === 'unit' ? cell / L : (cell * Math.min(1, L / max)) / L;
    const a = pts[k], b = [a[0] + vs[k][0] * f, a[1] + vs[k][1] * f];
    const [x1, y1] = fr.T(a), [x2, y2] = fr.T(b);
    const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1;
    const ux = dx / d, uy = dy / d, head = Math.min(5, d * 0.45);
    s += `<path class="${cls}" style="opacity:${(0.35 + 0.55 * Math.min(1, L / max)).toFixed(2)}" d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`
      + `M${x2.toFixed(1)} ${y2.toFixed(1)}L${(x2 - head * (ux + uy * 0.5)).toFixed(1)} ${(y2 - head * (uy - ux * 0.5)).toFixed(1)}`
      + `M${x2.toFixed(1)} ${y2.toFixed(1)}L${(x2 - head * (ux - uy * 0.5)).toFixed(1)} ${(y2 - head * (uy + ux * 0.5)).toFixed(1)}"/>`;
  }
  return { svg: s, drawn: pts.length, max, undefinedPoints: n * n - pts.length };
}

// a parametric path as an SVG path, with the pieces where it is undefined left out
export function curvePath(C, a, b, fr, n = 220) {
  let d = '', pen = false;
  for (let k = 0; k <= n; k++) {
    const t = a + ((b - a) * k) / n, p = C.r(t);
    if (!p.every(Number.isFinite)) { pen = false; continue; }
    const q = fr.T([p[0], p[1]]);
    d += `${pen ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
    pen = true;
  }
  return d;
}

// an arrowhead at the parameter t of a curve, pointing the way the curve is travelled
export function wayMark(C, t, fr, { size = 9, cls = 'c3-waymark' } = {}) {
  const h = 1e-4, p = C.r(t), q = C.r(t + h);
  if (!p.every(Number.isFinite) || !q.every(Number.isFinite)) return '';
  const A = fr.T([p[0], p[1]]), B = fr.T([q[0], q[1]]);
  const dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1;
  const ux = dx / d, uy = dy / d;
  const tip = [A[0] + ux * size * 0.5, A[1] + uy * size * 0.5];
  const left = [tip[0] - size * (ux + uy * 0.6), tip[1] - size * (uy - ux * 0.6)];
  const right = [tip[0] - size * (ux - uy * 0.6), tip[1] - size * (uy + ux * 0.6)];
  return `<path class="${cls}" d="M${tip.map((v) => v.toFixed(1)).join(' ')}L${left.map((v) => v.toFixed(1)).join(' ')}L${right.map((v) => v.toFixed(1)).join(' ')}Z"/>`;
}

// the points a field's conditions leave out, as marks: found by testing small boxes, not by guessing where they are
export function holeMarks(fld, fr, box, { grid = 36, cls = 'c3-hole' } = {}) {
  if (!fld.conditions.length) return { svg: '', found: 0 };
  const hx = (box.x[1] - box.x[0]) / grid, hy = (box.y[1] - box.y[0]) / grid;
  const found = [];
  for (let i = 0; i < grid; i++) {
    for (let j = 0; j < grid; j++) {
      const b = [[box.x[0] + i * hx, box.x[0] + (i + 1) * hx], [box.y[0] + j * hy, box.y[0] + (j + 1) * hy]];
      let v = 'inside';
      try { v = fld.definedOn(b); } catch (e) { v = 'unknown'; }
      if (v !== 'inside') found.push([(b[0][0] + b[0][1]) / 2, (b[1][0] + b[1][1]) / 2]);
    }
  }
  const svg = found.slice(0, 400).map((p) => { const q = fr.T(p); return `<circle class="${cls}" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="3.2"/>`; }).join('');
  return { svg, found: found.length };
}

// a short reading of a result for a readout line
export const resultLine = (r, { digits = 7 } = {}) => {
  if (!r) return '—';
  if (r.kind === 'exact') return `${r.text}${/[π√/]/.test(r.text || '') ? ` ≈ ${num(r.value, digits)}` : ''} (exact)`;
  if (r.kind === 'approx') return `≈ ${num(r.value, digits)} (estimate${r.error && Number.isFinite(r.error.value) ? `, error about ${num(r.error.value, 2)}` : ''})`;
  return r.reason ? `not computed: ${r.reason}` : `${r.kind}`;
};
const num = (v, d) => (Number.isFinite(v) ? Number(v.toPrecision(d)).toString() : '—');

export const textOf = (e) => S.text(e);

// ---------------------------------------------------------------- the background runner (Milestone 3D.4)
// The surface and theorem integrals take a few hundred milliseconds each, which on a phone is long enough to be felt,
// so they run off the page as the multiple-integral explorers' do (intkit.integrals). Same shape: run(items) sends a
// job, onDone(results by key) runs for the newest request only, Cancel ends it, and the status line says what is
// happening without being a live region.
export function vectorJobs({ status, cancel, onDone }) {
  let started = 0, slowTimer = 0, req = 0;
  // 4A.0: while a new calculation runs, the readouts still show the previous settings' numbers. The 3D view is
  // left alone - blanking it on every change makes the page worse to use - but the readouts are marked, so a
  // stale number is never read as the answer to what was just asked.
  const stale = (on) => {
    for (const dl of document.querySelectorAll('.c3-readouts')) dl.toggleAttribute('data-c3-stale', on);
  };
  const busy = (on) => {
    if (cancel) {
      if (!on && document.activeElement === cancel && status) { status.tabIndex = -1; status.focus({ preventScroll: true }); }
      cancel.hidden = !on;
    }
    document.documentElement.toggleAttribute('data-c3-busy', on);
    if (!on) { clearTimeout(slowTimer); stale(false); }
  };
  const runner = jobRunner(new URL('./vector-worker.js', import.meta.url), runVectorJob, {
    onDone: (out) => {
      busy(false); stale(false); setText(status, '');
      const by = {};
      for (const it of out.items) by[it.key] = it.result;
      onDone(by, { cancelled: false });
    },
    onError: (m) => { busy(false); stale(false); setText(status, `The calculation failed: ${m}`); announce(`The calculation failed: ${m}`); onDone({}, { failed: m }); },
    onProgress: (p) => {
      const secs = ((performance.now() - started) / 1000).toFixed(1);
      setText(status, `Calculating${p.of > 1 ? ` (${p.item + 1} of ${p.of})` : ''}: ${p.phase} (${secs} s).`);
    },
  });
  if (cancel) {
    cancel.addEventListener('click', () => {
      req++; runner.cancel(); busy(false); stale(false);
      const t = 'Cancelled. Nothing was computed for these settings; change a setting or choose an example to start again.';
      setText(status, t); announce(t); onDone({}, { cancelled: true });
    });
  }
  const api = {
    run(items) {
      req++; started = performance.now(); busy(true); stale(true); setText(status, 'Calculating…'); runner.request({ items });
      clearTimeout(slowTimer);
      slowTimer = setTimeout(() => { if (document.documentElement.hasAttribute('data-c3-busy')) announce('Still calculating. The Cancel button stops the calculation.'); }, 1500);
    },
    get usingWorker() { return runner.usingWorker; },
    // 4A.0 regression tests watch these: that a supersede normally frees the worker by asking it to stop, and
    // that rapid interaction does not churn through workers.
    get spawns() { return runner.spawns; },
    get terminations() { return runner.terminations; },
    get sent() { return runner.sent; },
    cancel() { req++; runner.cancel(); busy(false); setText(status, ''); },
  };
  // Read by the browser tests, as window.kvView3d is (explorer.js). It changes nothing on its own.
  if (typeof window !== 'undefined') window.kvJobs = api;
  return api;
}

// The scene can remain visible during an edit. Its previous numbers, comparisons,
// breakdowns and descriptions cannot be carried over to the new field.
export function clearVectorResults(view, ids, primary, message) {
  for (const id of ids) setText(document.getElementById('c3-' + id), '');
  document.getElementById('c3-pieces')?.replaceChildren();
  setText(document.getElementById('c3-' + primary), message);
  setText(document.getElementById('c3-notes'), 'Any previous drawing is for earlier settings. No new result is available.');
  view?.describe();
}
