// The device-check measurement engine, shared by every kit from 4A.0 onward.
//
// It was extracted from dev/device-test/3d/device-check-3d.js, which is the most-corrected version: the 3C.3
// hidden-tab test, the 3C.4 tap-target work and the five 3D.1-3D.3 kit fixes are all in it. The 3B.1, 3C and 3D
// kits are left in place, frozen, as the records of what was measured at those milestones; nothing here changes
// them.
//
// Everything in this file is either pure or takes its world as an argument, so that the harness itself can be
// tested (4A.0 section 3). The parts that touch a real browser live in runner.js.

// ---------------------------------------------------------------- small helpers
export const r0 = (n) => (n == null ? null : Math.round(n));
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Merge overlapping spans and return how much of [a, b] any of them covers. */
export function coveredMs(spans, a, b) {
  const clipped = spans
    .map(([x, y]) => [Math.max(x, a), Math.min(y, b)])
    .filter(([x, y]) => y > x)
    .sort((u, v) => u[0] - v[0]);
  let total = 0;
  let end = -Infinity;
  for (const [x, y] of clipped) {
    if (y <= end) continue;
    total += y - Math.max(x, end);
    end = y;
  }
  return r0(total);
}

// ---------------------------------------------------------------- result status
// Five states, kept distinct everywhere. The authorization requires that a result which was never valid is never
// reported as a pass or a failure, and that an untested item is never reported as either.
export const STATUS = {
  passed: 'passed',
  failed: 'failed',
  invalid: 'invalid', // measured, but the conditions made the measurement meaningless (hidden tab, no frame drawn)
  untested: 'untested',
  skipped: 'skipped', // genuinely not applicable on this device (no WebGL, browser cannot simulate a reset)
};
export const STATUS_ORDER = ['failed', 'invalid', 'untested', 'skipped', 'passed'];

/** True when a recorded result counts as evidence and need not be repeated. */
export function isValid(result) {
  return !!result && (result.status === STATUS.passed || result.status === STATUS.failed);
}

/** Roll a set of results up to the worst status present, worst first. */
export function worstOf(results) {
  const present = new Set(results.map((r) => (r && r.status) || STATUS.untested));
  return STATUS_ORDER.find((s) => present.has(s)) || STATUS.untested;
}

// ---------------------------------------------------------------- routes
// A route item's `kind` decides where its page lives: an explorer under the lab, a guided activity under /learn/.
// Getting this wrong is what made every 3D.1 activity measurement a 404; it is now one function with a test.
export const ROUTE_3C = [
  { id: 'C1', slug: 'double-integrals-volume', title: 'Double integrals as volume', kind: 'explorer', milestone: '3C', cancel: true },
  { id: 'C2', slug: 'iterated-integrals', title: 'Iterated integrals and the order of integration', kind: 'explorer', milestone: '3C' },
  { id: 'C3', slug: 'polar-double-integrals', title: 'Double integrals in polar coordinates', kind: 'explorer', milestone: '3C' },
  { id: 'C4', slug: 'triple-integrals', title: 'Triple integrals', kind: 'explorer', milestone: '3C' },
  { id: 'C5', slug: 'cylindrical-spherical-integrals', title: 'Cylindrical and spherical integrals', kind: 'explorer', milestone: '3C' },
  { id: 'C6', slug: 'jacobian-transformations', title: 'The Jacobian and changes of variables', kind: 'explorer', milestone: '3C', flat: true },
  { id: 'C7', slug: 'mass-centre-of-mass', title: 'Volume, mass and centre of mass', kind: 'explorer', milestone: '3C' },
];

export const ROUTE_3D = [
  { id: 'D1', slug: 'vector-fields', title: 'Vector fields, divergence and curl', kind: 'explorer', milestone: '3D' },
  { id: 'D2', slug: 'line-integrals', title: 'Line integrals and work', kind: 'explorer', milestone: '3D' },
  { id: 'D3', slug: 'conservative-fields', title: 'Conservative fields and potentials', kind: 'explorer', milestone: '3D', flat: true },
  { id: 'D4', slug: 'greens-theorem', title: 'Green\u2019s theorem', kind: 'explorer', milestone: '3D', flat: true },
  { id: 'D5', slug: 'parametric-surfaces', title: 'Parametric surfaces', kind: 'explorer', milestone: '3D' },
  { id: 'D6', slug: 'surface-integrals', title: 'Surface integrals and flux', kind: 'explorer', milestone: '3D', cancel: true },
  { id: 'D7', slug: 'stokes-theorem', title: 'Stokes\u2019 theorem', kind: 'explorer', milestone: '3D' },
  { id: 'D8', slug: 'divergence-theorem', title: 'The divergence theorem', kind: 'explorer', milestone: '3D' },
  { id: 'A1', slug: 'where-does-the-fluid-go', title: 'Where does the fluid go? (activity)', kind: 'activity', milestone: '3D' },
  { id: 'A2', slug: 'does-the-path-matter', title: 'Does the path matter? (activity)', kind: 'activity', milestone: '3D' },
  { id: 'A3', slug: 'the-boundary-tells-the-story', title: 'The boundary tells the story (activity)', kind: 'activity', milestone: '3D' },
];

export const ROUTE = [...ROUTE_3C, ...ROUTE_3D];

/**
 * Where a route item's page lives.
 * An explorer sits under the lab; an activity sits under /learn/ and must be opened at the stage that holds its
 * simulation, which is why the #explore fragment is not optional. `canvas` asks the page for its simpler
 * drawing; `copy` is the packaged claude.ai copy, where each page is a file rather than a directory.
 */
export function urlOf(page, base, { canvas = false, copy = false } = {}) {
  if (!base) return null;
  const root = page.kind === 'activity' ? base.learn : base.lab;
  const file = copy ? 'index.html' : '';
  const query = canvas ? '?renderer=canvas' : '';
  const hash = page.kind === 'activity' ? '#explore' : '';
  return `${root}${page.slug}/${file}${query}${hash}`;
}

// ---------------------------------------------------------------- by-hand questions
const commonFor = (ms, heavy, cancelPages) => [
  ['touch', 'Turning the 3D views with one finger and zooming with two fingers (or the + and \u2212 buttons) works smoothly'],
  ['buttons', 'Buttons, sliders, the examples and the text boxes are easy to tap, and nothing needs a mouse'],
  ['read', 'All text, results and explanations are readable without zooming, and nothing is cut off at the right edge'],
  ['zoom', 'Zooming the browser in (pinch, or Ctrl/Cmd and +) to twice the size keeps everything readable without scrolling sideways'],
  ['rotate', 'Turning the device between portrait and landscape keeps every page usable'],
  ['away', 'Switching to another app or tab for a minute and coming back leaves the 3D views drawn correctly'],
  ['calc', `On ${heavy}, \u201cCalculating\u2026\u201d is replaced by the results within a few seconds, and the page scrolls and responds meanwhile`],
  ['cancel', `On ${cancelPages}, when a calculation takes long enough for a Cancel button to appear, pressing it stops it at once and the page says it was cancelled (answer Works if it is always too quick for the button to appear)`],
  ['rapid', 'Tapping several examples quickly one after another ends with the last one shown, with its own results'],
  ['heat', 'After all this, the device is not uncomfortably hot and the pages still respond'],
].map(([id, text]) => ({ id: `${ms}-${id}`, text, milestone: ms, kind: 'common' }));

export const COMMON_3C = commonFor('3C', 'C4, C5 and C6', 'C1');
export const COMMON_3D = commonFor('3D', 'D6, D7 and D8', 'D5 to D8');

/** Every by-hand question, page questions and common questions together, in route order. */
export function byHandQuestions() {
  const pageQ = (p) => ({ id: `page-${p.id}`, text: `${p.id}: ${p.title} worked as described`, milestone: p.milestone, kind: 'page', page: p.id });
  return [
    ...ROUTE_3C.map(pageQ), ...COMMON_3C,
    ...ROUTE_3D.map(pageQ), ...COMMON_3D,
  ];
}

// ---------------------------------------------------------------- targets
export const TARGET = { firstPictureMs: 2500, settledMs: 4000, fps: 30, restoreMs: 2000, cancelMs: 300, tapMs: 400 };

// Grade a measured row independently of the table, summary and download format.
// Time limits refer to the event they measure, not to total elapsed test time.
export function grade(r) {
  const failed = [];
  const result = (status) => ({ status, failed });
  if (!r) return result(STATUS.untested);
  if (r.hiddenMs > 300 || r.reset?.status === 'not valid') return result(STATUS.invalid);
  if (r.error) { failed.push(r.error); return result(STATUS.failed); }
  if (!Number.isFinite(r.firstPictureMs) || r.firstPictureMs > TARGET.firstPictureMs) failed.push('first picture');
  if (r.turn?.smooth != null && r.turn.smooth < TARGET.fps) failed.push('frame rate');
  if (r.fit?.fits === false) failed.push('fits the screen');
  if (r.loadTimedOut || r.calcMaxMs > TARGET.settledMs || r.examples?.some((e) => e.calcMs == null)) failed.push('example timing');
  if (r.tapMedianMs > TARGET.tapMs) failed.push('tap response');
  if (r.activity?.found === false) failed.push('activity missing');
  const slowOrFailed = (v, limit) => v && (['slow', 'fail'].includes(v.status) || v.ms > limit);
  if (slowOrFailed(r.cancel, TARGET.cancelMs) || r.cancel?.stayedCancelled === false) failed.push('cancel');
  if (slowOrFailed(r.reset, TARGET.restoreMs)) failed.push('graphics reset');
  if (r.rapid && (r.rapid.showsLast !== true || r.rapid.timedOut || r.rapid.settledMs == null
    || r.rapid.settledMs > TARGET.settledMs)) failed.push('rapid taps');
  if (r.errors?.length) failed.push('script errors');
  if (failed.length) return result(STATUS.failed);
  const required = !r.canvas && ROUTE.some((p) => p.id === r.page && p.cancel);
  if (required && (r.cancel?.status !== 'pass' || !Number.isFinite(r.cancel.ms) || r.cancel.stayedCancelled !== true)) {
    return result(STATUS.invalid);
  }
  return result(STATUS.passed);
}

// Preserve the full evidence for every attempt in a flat chronological list.
// In particular an invalid retry cannot displace the last usable measurement.
export function retain(old, next) {
  if (!old) return next;
  const keep = isValid(grade(old)) && !isValid(grade(next));
  const { previous = [], ...row } = old;
  const archived = keep ? next : row;
  return { ...(keep ? row : next), previous: [...previous, { ...archived, state: grade(archived).status }] };
}

// The old 3D kit once used the 3C key. Only page-specific evidence can
// disambiguate that key. A common answer alone belongs to neither kit yet.
export function legacyAnswers(key, form, rows) {
  const values = {};
  const origin = new Set();
  for (const p of ROUTE) {
    const id = `page-${p.id}`;
    if (id in form || `${id}-note` in form || rows.some((r) => r.page === p.id)) origin.add(p.milestone);
  }
  const common = key === 'kv-device-check-3d1' ? '3D'
    : key === 'kv-device-check-3c1' && origin.size === 1 ? [...origin][0] : null;
  for (const q of byHandQuestions()) {
    if (q.kind === 'common' && q.milestone !== common) continue;
    const name = q.kind === 'page' ? q.id : q.id.slice(3);
    if (['Works', 'Problem', 'Not tried'].includes(form[name])) values[q.id] = form[name];
    if (typeof form[`${name}-note`] === 'string' && form[`${name}-note`].trim()) {
      values[`${q.id}-note`] = form[`${name}-note`];
    }
  }
  return values;
}
