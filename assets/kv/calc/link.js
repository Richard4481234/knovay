// Shareable links for Calculo 3D pages (Milestone 3A.0): the state lives in the address's fragment, which never
// reaches a server, as "#f=<expression>&p=<x>,<y>". Anything read from a link is untrusted text: it is length-limited,
// decoded defensively, parsed by the same safe reader as typed input (no eval, no property access), and refused with
// a message if it is not a valid expression in the page's variables; the page then keeps its defaults.
import * as S from './sym.js';
import { coordinate } from './evaluate.js';

export const MAX_FRAGMENT = 600;
const KEYS = /^[a-z]{1,8}$/;

export function readFragment(hash, { variables, expressions = ['f'], point = 'p', dims = variables.length } = {}) {
  const out = { errors: [] };
  if (typeof hash !== 'string' || !hash.startsWith('#')) return out;
  if (hash.length > MAX_FRAGMENT) { out.errors.push('The link is too long to read; the page shows its defaults.'); return out; }
  const pairs = new Map();
  for (const part of hash.slice(1).split('&')) {
    const i = part.indexOf('='); if (i < 1) continue;
    const k = part.slice(0, i); if (!KEYS.test(k) || pairs.has(k)) continue;
    let v; try { v = decodeURIComponent(part.slice(i + 1).replace(/\+/g, ' ')); } catch (e) { out.errors.push(`The link's "${k}" could not be decoded.`); continue; }
    pairs.set(k, v);
  }
  for (const k of expressions) {
    if (!pairs.has(k)) continue;
    try { out[k] = S.fromText(pairs.get(k), variables); } catch (e) { out.errors.push(`The link's ${k} could not be used: ${e.message}`); }
  }
  if (pairs.has(point)) {
    const parts = pairs.get(point).split(',');
    if (parts.length !== dims) out.errors.push(`The link's point needs ${dims} coordinates.`);
    else {
      const cs = parts.map((t) => coordinate(t.trim()));
      if (cs.some((c) => c.error || (c.float !== undefined && !Number.isFinite(c.float)))) out.errors.push('The link\'s point could not be read.');
      else out[point] = parts.map((t) => t.trim());
    }
  }
  return out;
}
export function writeFragment(state) {
  return '#' + Object.entries(state).filter(([, v]) => v != null && v !== '').map(([k, v]) => `${k}=${encodeURIComponent(Array.isArray(v) ? v.join(',') : v)}`).join('&');
}
