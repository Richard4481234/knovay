// Shareable configurations for Linearia's explorers (Milestone 2C): a matrix or vectors carried in the address,
// "#matrix=1,2;3,4&v=1/2,1", so one explorer can open another with the same exact numbers.
//
// Safety: the address is untrusted input. It is read with parseRational only (integers, fractions, decimals and
// exponents: no expressions, no functions, nothing evaluated), with limits on its total length, on each entry's
// length and on the matrix size. Anything else is refused and the page keeps its default. Only exact matrices are
// written into links, so a transfer never turns an exact value into an approximation.

import { Q, parseRational } from './rational.js';

export const URL_LIMITS = { chars: 800, entryChars: 40, rows: 6, cols: 7 };

// "#a=1&b=2" → Map. Returns an empty Map for an address that is too long or malformed.
export function readHash(hash = (typeof location !== 'undefined' ? location.hash : '')) {
  const out = new Map();
  const s = String(hash || '').replace(/^#/, '');
  if (!s || s.length > URL_LIMITS.chars) return out;
  for (const part of s.split('&')) {
    const i = part.indexOf('='); if (i < 1) continue;
    let k, v; try { k = decodeURIComponent(part.slice(0, i)); v = decodeURIComponent(part.slice(i + 1)); } catch { continue; }
    if (/^[a-z][a-z0-9]{0,11}$/.test(k)) out.set(k, v);
  }
  return out;
}

const entry = (t) => {
  const s = String(t).trim();
  if (!s || s.length > URL_LIMITS.entryChars || !/^[-+0-9./eE]+$/.test(s)) return null;   // plain numbers only
  const r = parseRational(s);
  return r && r.ok !== false && (r.value || r) instanceof Q ? (r.value || r) : null;
};

// "1,2;3,4" → { ok, M } with exact entries, within the size limits (and, if given, an exact shape).
export function decodeMatrix(text, { maxRows = URL_LIMITS.rows, maxCols = URL_LIMITS.cols, rows, cols } = {}) {
  if (typeof text !== 'string' || !text || text.length > URL_LIMITS.chars) return { ok: false };
  const R = text.split(';').map((r) => r.split(',').map(entry));
  if (!R.length || R.length > maxRows || R.some((r) => r.length !== R[0].length || r.some((x) => x === null)) || R[0].length > maxCols) return { ok: false };
  if ((rows && R.length !== rows) || (cols && R[0].length !== cols)) return { ok: false };
  return { ok: true, M: R };
}
export function decodeVector(text, n) {
  const r = decodeMatrix(text, { maxRows: 1, maxCols: n || URL_LIMITS.cols });
  return r.ok && (!n || r.M[0].length === n) ? { ok: true, v: r.M[0] } : { ok: false };
}

// Exact values only: null when any entry is a float, so a link is never offered for an approximate matrix.
export function encodeMatrix(M) {
  if (!M.flat().every((x) => x instanceof Q)) return null;
  return M.map((r) => r.map((x) => x.toInput()).join(',')).join(';');
}
export const encodeVector = (v) => encodeMatrix([v]);

// "/linear-algebra/eigenvalues-eigenvectors/" + { matrix: [[…]] } → a link, or null when something is not exact.
export function link(path, params) {
  const parts = [];
  for (const [k, val] of Object.entries(params)) {
    const enc = Array.isArray(val[0]) ? encodeMatrix(val) : encodeVector(val);
    if (enc === null) return null;
    parts.push(`${k}=${encodeURIComponent(enc).replace(/%2C/g, ',').replace(/%3B/g, ';').replace(/%2F/g, '/')}`);
  }
  const href = `${path}#${parts.join('&')}`;
  return href.length <= URL_LIMITS.chars + path.length ? href : null;
}
