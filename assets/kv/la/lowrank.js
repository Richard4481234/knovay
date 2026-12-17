// Low-rank approximation (Linearia, Milestone 2D). Aₖ = σ₁u₁v₁ᵀ + … + σₖuₖvₖᵀ for a picture (a built-in original
// image drawn by this code, the same with noise, or the learner's own image, processed in the browser only) or for a
// small matrix. Errors in both norms (Eckart–Young–Mirsky: σₖ₊₁ and √(σₖ₊₁² + …)), checked against A − Aₖ computed
// directly; energy kept; numbers to store k(m + n + 1) against mn, never presented as a file size.
// The picture's SVD runs in a Web Worker (progress, Stop); if workers are unavailable it runs here, in steps.

import { Q } from './rational.js';
import * as L from './linalg.js';
import { $, $$, h, readEntry, numText, isExact, matrixHTML, announcer, labProgress, investigations, collapseOnPhones } from './ui.js';
import { readHash, decodeMatrix, link } from './share.js';
import { svd, svdSteps } from './numeric.js';
import { errorFacts } from './lowrankmath.js';

const E = L.EXACT;
const num = (x) => (isExact(x) ? x.toNumber() : x);
const clone = (o) => JSON.parse(JSON.stringify(o));
const MAXSIDE = 128;
// Release review (image safety): limits checked before a picture is decoded, and a smaller picture when the SVD has
// to run on the page's own thread (no Web Workers, or the worker failed), so the page never freezes on a big job.
const FALLBACK_SIDE = 64;                 // without a worker: at most 64 × 64 (about 16 ms here, well under 0.1 s on a slow phone)
const MAX_FILE_BYTES = 40 * 1024 * 1024;  // larger files are refused before reading
const MAX_PIXELS = 50e6;                  // larger images are refused from their header, before decoding
const PRESETS = {
  nearly: [['1', '2', '3'], ['2', '4', '6'], ['3', '6', '9.5']], table: [['1', '2', '3'], ['2', '4', '6'], ['3', '6', '9']],
  ident: [['1', '0', '0'], ['0', '1', '0'], ['0', '0', '1']], zero: [['0', '0', '0'], ['0', '0', '0'], ['0', '0', '0']], wide: [['1', '2', '0', '1'], ['2', '1', '1', '0']],
};
const st = { mode: 'img', src: 'builtin', k: 8, A: clone(PRESETS.nearly), kMat: 1, origin: 'preset', job: 0, upload: 0, running: null };
const cache = {};   // src → { m, n, data (Float64Array), svd: { U, S, V, rank, tol, sweeps, ms } }
let IMG = null, MAT = null, checkInv = () => {};
const live = announcer($('#la-live'));

// ------------------------------------------------------------------ the built-in picture (drawn here: an original image)

function builtinPicture(N = 96) {
  const A = new Float64Array(N * N);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const y = i / N, x = j / N;
    let v = 0.82 - 0.35 * y;                                                         // sky, lighter at the top
    if ((x - 0.74) ** 2 + (y - 0.22) ** 2 < 0.011) v = 0.98;                          // the sun
    const hill = 0.62 + 0.06 * Math.sin(x * 9) + 0.03 * Math.sin(x * 23 + 1);
    if (y > hill) v = 0.38 + 0.08 * Math.sin((x + y) * 40) ** 2;                       // field, with furrows
    if (x > 0.16 && x < 0.46 && y > 0.5 && y < 0.82) v = 0.62;                         // house
    if (y <= 0.5 && y > 0.5 - (0.15 - Math.abs(x - 0.31)) && Math.abs(x - 0.31) < 0.17) v = 0.18;   // roof
    if ((x > 0.2 && x < 0.27 && y > 0.56 && y < 0.64) || (x > 0.35 && x < 0.42 && y > 0.56 && y < 0.64)) v = 0.12;   // windows
    if (x > 0.28 && x < 0.34 && y > 0.68 && y < 0.82) v = 0.08;                        // door
    if (x > 0.62 && x < 0.66 && y > 0.48 && y < 0.7) v = 0.25;                          // tree trunk
    if ((x - 0.64) ** 2 / 0.006 + (y - 0.44) ** 2 / 0.008 < 1) v = 0.3;                // tree crown
    A[i * N + j] = v;
  }
  return { m: N, n: N, data: A };
}
function noisyPicture() {
  const b = builtinPicture(), out = new Float64Array(b.data.length);
  let s = 12345;
  const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = 0; i < out.length; i++) { const g = Math.sqrt(-2 * Math.log(rnd() || 1e-12)) * Math.cos(2 * Math.PI * rnd()); out[i] = b.data[i] + 0.12 * g; }
  return { m: b.m, n: b.n, data: out, clean: b.data };
}
const rowsOf = (P) => Array.from({ length: P.m }, (_, i) => Array.from(P.data.subarray(i * P.n, (i + 1) * P.n)));

// ------------------------------------------------------------------ the SVD of the picture, in a worker

let worker = null;
function newWorker() { try { worker = new Worker(new URL('./svd-worker.js', import.meta.url), { type: 'module' }); } catch { worker = null; } }
function computeSVD(src, P) {
  const job = ++st.job; st.running = src;
  $('#la-stop').hidden = false;
  $('#la-status').textContent = `Computing the SVD of a ${P.m} × ${P.n} picture…`;
  const done = (d) => { if (job !== st.job) return; st.running = null; cache[src].svd = d; $('#la-stop').hidden = true; $('#la-status').textContent = `Computed in ${Math.round(d.ms)} ms (${d.sweeps} sweeps)${d.here ? ` on this page, at the reduced size ${cache[src].m} × ${cache[src].n}, because background computation is not available` : ''}.${d.converged === false ? ` The iteration did not settle within ${d.maxSweeps} sweeps, so the decomposition is unconfirmed; the errors below are computed directly from A − Aₖ.` : ''}`; st.k = Math.min(st.k, Math.min(P.m, P.n)); if (st.mode === 'img' && st.src === src) updateImg(false); };   // a result that arrives after the learner switched to matrix mode (or to another picture) is kept, not shown
  const fail = (msg) => { if (job !== st.job) return; st.running = null; $('#la-stop').hidden = true; $('#la-status').textContent = ''; $('#la-msgImg').textContent = msg; };
  if (!worker) newWorker();
  if (worker) {
    worker.onmessage = (e) => {
      const d = e.data; if (d.id !== job) return;
      if (d.progress) $('#la-status').textContent = `Computing the SVD of a ${P.m} × ${P.n} picture… sweep ${d.progress}`;
      else if (d.error) fail(`The computation failed: ${d.error}`);
      else if (d.done) done(d);
    };
    worker.onerror = () => { worker = null; computeHere(src, P, job, done); };
    worker.postMessage({ id: job, rows: rowsOf(P) });
  } else computeHere(src, P, job, done);
}
// Fallback when no worker can run: the picture is reduced to at most FALLBACK_SIDE pixels on its longer side (box
// averages), replaces the cached one so every drawing and number refers to the same picture, and the page says so.
function shrink(P, side) {
  const f = Math.max(P.m, P.n) / side;
  if (f <= 1) return P;
  const m = Math.max(2, Math.round(P.m / f)), n = Math.max(2, Math.round(P.n / f));
  const avg = (src) => { const out = new Float64Array(m * n); for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
    const i0 = Math.floor(i * P.m / m), i1 = Math.max(i0 + 1, Math.floor((i + 1) * P.m / m)), j0 = Math.floor(j * P.n / n), j1 = Math.max(j0 + 1, Math.floor((j + 1) * P.n / n));
    let t = 0; for (let a = i0; a < i1; a++) for (let b = j0; b < j1; b++) t += src[a * P.n + b]; out[i * n + j] = t / ((i1 - i0) * (j1 - j0)); } return out; };
  return { m, n, data: avg(P.data), ...(P.clean ? { clean: avg(P.clean) } : {}), reduced: { from: [P.m, P.n] } };
}
function computeHere(src, P, job, done) {
  const R = shrink(P, FALLBACK_SIDE);
  if (R !== P) cache[src] = R;
  $('#la-status').textContent = `Background computation is not available in this browser, so the picture is reduced to ${R.m} × ${R.n} pixels and computed here…`;
  // in slices of about 8 ms (at least one sweep each), yielding to the browser in between: Stop and every other
  // control keep working while it runs
  const g = svdSteps(rowsOf(R)), t0 = performance.now();
  const slice = () => {
    if (job !== st.job) return;
    const t = performance.now(); let r;
    do r = g.next(); while (!r.done && performance.now() - t < 8);
    if (r.done) return done({ ...r.value, ms: performance.now() - t0, here: true });
    $('#la-status').textContent = `Computing here at the reduced size ${R.m} × ${R.n} (background computation is not available)… sweep ${r.value}`;
    setTimeout(slice, 0);
  };
  setTimeout(slice, 30);
}
function stopJob() { st.job++; st.running = null; if (worker) { worker.terminate(); worker = null; } $('#la-stop').hidden = true; $('#la-status').textContent = 'Stopped. Choose a picture to start again.'; }

// ------------------------------------------------------------------ the picture's numbers and drawings

function approxPicture(P, d, k) {
  const { m, n } = P, out = new Float64Array(m * n);
  for (let t = 0; t < k; t++) { const s = d.S[t]; if (!s) continue; for (let i = 0; i < m; i++) { const a = s * d.U[i][t]; if (!a) continue; const row = i * n; for (let j = 0; j < n; j++) out[row + j] += a * d.V[j][t]; } }
  return out;
}
function paint(canvas, m, n, val) {
  canvas.width = n; canvas.height = m;
  const ctx = canvas.getContext('2d'), img = ctx.createImageData(n, m);
  for (let p = 0; p < m * n; p++) { const g = Math.round(255 * Math.max(0, Math.min(1, val(p)))); img.data[4 * p] = img.data[4 * p + 1] = img.data[4 * p + 2] = g; img.data[4 * p + 3] = 255; }
  ctx.putImageData(img, 0, 0);
}
function spectrum(svgEl, S, k, { tol = 0 } = {}) {
  const pos = S.filter((s) => s > 0), r = S.length;
  if (!pos.length) { svgEl.querySelector('desc').textContent = 'Every singular value is 0.'; svgEl.innerHTML = svgEl.innerHTML.replace(/<g[\s\S]*$/, '') + '<g><text class="la-tick" x="300" y="110" text-anchor="middle">All singular values are 0</text></g>'; return; }
  // σ far below rounding level (under 10⁻¹⁶ σ₁) are drawn at the floor: they are 0 as far as floating point can tell
  const hi = Math.log10(Math.max(...pos)), lo = Math.max(Math.floor(hi) - 16, Math.min(hi - 1, Math.floor(Math.log10(Math.min(...pos)))));
  const X0 = 60, X1 = 585, Y0 = 14, Y1 = 186, w = (X1 - X0) / r;
  const y = (s) => (s > 10 ** lo ? Y1 - ((Math.log10(s) - lo) / (hi - lo)) * (Y1 - Y0) : Y1 - 2);
  const every = Math.max(1, Math.ceil((hi - lo) / 6));
  const parts = [`<g>`];
  for (let e = Math.ceil(lo); e <= Math.floor(hi); e += every) parts.push(`<path class="la-grid" d="M${X0} ${y(10 ** e).toFixed(1)}H${X1}"/><text class="la-tick" x="${X0 - 6}" y="${(y(10 ** e) + 4).toFixed(1)}" text-anchor="end">10${e < 0 ? '⁻' : ''}${[...String(Math.abs(e))].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')}</text>`);
  S.forEach((s, i) => { const yy = y(s); parts.push(`<rect class="${i < k ? 'la-sv-kept' : 'la-sv-left'}" x="${(X0 + i * w + w * 0.15).toFixed(1)}" y="${yy.toFixed(1)}" width="${Math.max(1, w * 0.7).toFixed(1)}" height="${(Y1 - yy).toFixed(1)}"/>`); });
  if (k > 0 && k < r) parts.push(`<path class="la-sv-cut" d="M${(X0 + k * w).toFixed(1)} ${Y0}V${Y1}"/>`);
  parts.push(`<text class="la-tick" x="${X0}" y="${Y1 + 22}">σ₁</text><text class="la-tick" x="${X1}" y="${Y1 + 22}" text-anchor="end">σ${[...String(r)].map((c) => '₀₁₂₃₄₅₆₇₈₉'[c]).join('')}</text><text class="la-tick" x="300" y="${Y1 + 22}" text-anchor="middle">${k} kept (dark), ${r - k} left out</text></g>`);
  svgEl.innerHTML = svgEl.innerHTML.replace(/<g[\s\S]*$/, '') + parts.join('');
  svgEl.querySelector('desc').textContent = `${r} singular values, from ${numText(S[0]).replace('≈', 'about ')} down to ${numText(S[r - 1]).replace('≈', 'about ')}. The first ${k} are kept.`;
}
const pct = (x) => `${(100 * x).toFixed(x > 0.999 || x < 0.001 ? 2 : 1)}%`;
function readErrors(e, { exactZero = false } = {}) {
  $('#la-e2').innerHTML = e.e2 === 0 ? '0: nothing is left out' : `‖A − Aₖ‖₂ = σₖ₊₁ ${numText(e.e2)}, the largest singular value left out`;
  $('#la-ef').innerHTML = e.ef === 0 ? `0${exactZero ? ' (exactly)' : ''}` : `‖A − Aₖ‖_F = √(σₖ₊₁² + …) ${numText(e.ef)}, which is ${pct(e.rel)} of ‖A‖_F${e.direct !== undefined ? ` (computed directly from A − Aₖ: ${numText(e.direct)})` : ''}`;
  $('#la-energy').innerHTML = `(σ₁² + … + σₖ²)/(σ₁² + … + σᵣ²) ≈ ${pct(e.energy)}`;
  $('#la-store').innerHTML = `k(m + n + 1) = ${e.store} numbers for the factors, against mn = ${e.full} for A itself${e.store > e.full ? ': <b>more</b> than A' : ` (${pct(e.store / e.full)})`}. A count of numbers, not a file size.`;
}

function updateImg(byLearner) {
  const C = cache[st.src];
  if (!C || !C.svd) { IMG = null; return; }
  const { m, n } = C, d = C.svd, kmax = Math.min(m, n);
  st.k = Math.max(0, Math.min(st.k, kmax));
  $('#la-k').max = String(kmax); $('#la-k').value = String(st.k); $('#la-k-out').textContent = String(st.k);
  const Ak = approxPicture(C, d, st.k);
  let maxE = 0, dir2 = 0;
  for (let p = 0; p < Ak.length; p++) { const e = C.data[p] - Ak[p]; dir2 += e * e; maxE = Math.max(maxE, Math.abs(e)); }
  const gain = maxE > 0 ? Math.min(20, 0.5 / maxE) : 1;
  paint($('#la-orig'), m, n, (p) => C.data[p]);
  paint($('#la-rec'), m, n, (p) => Ak[p]);
  paint($('#la-err'), m, n, (p) => 0.5 + gain * (C.data[p] - Ak[p]));
  const e = errorFacts(d.S.slice(0, kmax), st.k, m, n, Math.sqrt(dir2));
  readErrors(e);
  const name = { builtin: 'the built-in picture', noisy: 'the built-in picture with noise', file: 'your picture' }[st.src];
  $('#la-cap-rec').textContent = `Rank ${st.k} approximation`;
  $('#la-cap-err').textContent = `The error A − Aₖ (brightened ×${gain.toFixed(gain < 10 ? 1 : 0)})`;
  $('#la-orig-desc').textContent = `${name}, ${m} by ${n} pixels.`;
  $('#la-rec-desc').textContent = `The rank ${st.k} approximation of ${name}: it keeps ${pct(e.energy)} of the energy; the relative error is ${pct(e.rel)}.`;
  $('#la-err-desc').textContent = `The difference between the picture and its approximation, mid-grey where they agree.`;
  spectrum($('#la-spec'), d.S.slice(0, kmax), st.k);
  let noiseText = '';
  if (C.clean) {
    let a = 0, b = 0; for (let p = 0; p < Ak.length; p++) { a += (Ak[p] - C.clean[p]) ** 2; b += (C.data[p] - C.clean[p]) ** 2; }
    IMG = { ...e, toClean: Math.sqrt(a), noisyToClean: Math.sqrt(b) };
    noiseText = ` Distance from Aₖ to the clean picture: ${numText(IMG.toClean)}; from the noisy picture itself: ${numText(IMG.noisyToClean)}${IMG.toClean < IMG.noisyToClean ? ': Aₖ is closer to the clean picture than the noisy one is.' : '.'}`;
  } else IMG = { ...e };
  IMG.src = st.src; IMG.k = st.k; IMG.m = m; IMG.n = n;
  IMG.k90 = (() => { const S = d.S.slice(0, kmax), tot = S.reduce((s, x) => s + x * x, 0); let acc = 0; for (let i = 0; i < S.length; i++) { acc += S[i] ** 2; if (acc >= 0.9 * tot) return i + 1; } return S.length; })();
  $('#la-ey').innerHTML = `No matrix of rank ${st.k} or less is closer to this picture than Aₖ, in either measure (Eckart–Young–Mirsky).${noiseText}`;
  $('#la-method').innerHTML = `Floating point, one-sided Jacobi on the ${m} × ${n} picture (${d.sweeps} sweeps${d.ms ? `, ${Math.round(d.ms)} ms` : ''}). Numerical rank ${d.rank}. The errors from the σs and from A − Aₖ directly agree to ${numText(Math.abs(e.ef - e.direct) / Math.max(e.normF, 1e-300))} (relative).`;
  if (byLearner) live(`Rank ${st.k}: ${pct(e.energy)} of the energy kept, relative error ${pct(e.rel)}.`);
  checkInv({ mode: 'img', img: IMG }, byLearner);
}
function loadSource(src) {
  st.src = src; $('#la-msgImg').textContent = '';
  $('#la-builtin').setAttribute('aria-pressed', String(src === 'builtin')); $('#la-noisy').setAttribute('aria-pressed', String(src === 'noisy'));
  if (!cache[src]) cache[src] = src === 'noisy' ? noisyPicture() : builtinPicture();
  if (cache[src].svd) updateImg(false);
  else if (st.running !== src) computeSVD(src, cache[src]);   // already being computed: let that job finish
}
// Width and height from the file's header (PNG, GIF, JPEG, WebP), read from its first bytes only, so that a huge image
// can be refused before it is decoded. null when the format is not recognized (the browser then decides).
async function imageSize(file) {
  const b = new Uint8Array(await file.slice(0, 512 * 1024).arrayBuffer()), u16 = (i) => (b[i] << 8) | b[i + 1], le16 = (i) => b[i] | (b[i + 1] << 8);
  const u32 = (i) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3], le24 = (i) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);
  if (b.length >= 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { w: u32(16), h: u32(20) };
  if (b.length >= 10 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return { w: le16(6), h: le16(8) };
  if (b.length >= 30 && String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP') {
    const kind = String.fromCharCode(...b.slice(12, 16));
    if (kind === 'VP8X') return { w: le24(24) + 1, h: le24(27) + 1 };
    if (kind === 'VP8L') { const v = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24); return { w: (v & 0x3fff) + 1, h: ((v >>> 14) & 0x3fff) + 1 }; }
    if (kind === 'VP8 ') return { w: le16(26) & 0x3fff, h: le16(28) & 0x3fff };
  }
  if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i + 9 < b.length;) {
      if (b[i] !== 0xff) { i++; continue; }
      const mk = b[i + 1];
      if (mk === 0xd8 || mk === 0x01 || (mk >= 0xd0 && mk <= 0xd7) || mk === 0xff) { i += mk === 0xff ? 1 : 2; continue; }
      if (mk >= 0xc0 && mk <= 0xcf && mk !== 0xc4 && mk !== 0xc8 && mk !== 0xcc) return { w: u16(i + 7), h: u16(i + 5) };
      i += 2 + u16(i + 2);
    }
  }
  return null;
}
async function loadFile(file) {
  $('#la-msgImg').textContent = '';
  if (!file) return;
  const token = ++st.upload;   // a newer choice wins over one still being read
  const msg = (t) => { if (token === st.upload) $('#la-msgImg').textContent = t; };
  if (!/^image\//.test(file.type)) return msg('That file is not an image. Choose a PNG, JPEG, GIF or WebP picture.');
  if (file.size > MAX_FILE_BYTES) return msg(`That file is ${Math.round(file.size / 1048576)} MB; files up to 40 MB can be read here. A smaller copy of the picture works just as well, since it is shrunk to ${MAXSIDE} pixels anyway.`);
  if (typeof createImageBitmap !== 'function') return msg('This browser cannot read pictures for this page. The built-in picture and the noisy one still work.');
  let size = null;
  try { size = await imageSize(file); } catch { size = null; }
  if (token !== st.upload) return;
  if (size && (!(size.w > 0) || !(size.h > 0))) return msg('That image file looks damaged: its size could not be read.');
  if (size && size.w * size.h > MAX_PIXELS) return msg(`That image has ${Math.round(size.w * size.h / 1e6)} million pixels; up to 50 million can be read safely here. A smaller copy works just as well.`);
  const fit = (w, h) => { const sc = Math.min(1, MAXSIDE / Math.max(w, h)); return [Math.max(2, Math.round(w * sc)), Math.max(2, Math.round(h * sc))]; };
  let bmp;
  try {
    // with the size known, ask the browser to decode straight to the small size (less memory); else decode, then check
    if (size) { const [n0, m0] = fit(size.w, size.h); try { bmp = await createImageBitmap(file, { resizeWidth: n0, resizeHeight: m0, resizeQuality: 'high' }); } catch { bmp = await createImageBitmap(file); } }
    else bmp = await createImageBitmap(file);
  } catch { return msg('This browser could not read that image. Try another file or format (PNG, JPEG, GIF or WebP).'); }
  if (token !== st.upload) { if (bmp.close) bmp.close(); return; }
  if (!size && bmp.width * bmp.height > MAX_PIXELS) { if (bmp.close) bmp.close(); return msg('That image is too large to process safely here. A smaller copy works just as well.'); }
  const [n, m] = fit(bmp.width, bmp.height);
  const cv = document.createElement('canvas'); cv.width = n; cv.height = m;
  const ctx = cv.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bmp, 0, 0, n, m); if (bmp.close) bmp.close();
  const px = ctx.getImageData(0, 0, n, m).data, data = new Float64Array(m * n);
  for (let p = 0; p < m * n; p++) data[p] = (0.2126 * px[4 * p] + 0.7152 * px[4 * p + 1] + 0.0722 * px[4 * p + 2]) / 255;   // brightness from the stored values
  cache.file = { m, n, data };
  st.src = 'file'; st.origin = 'learner';
  $('#la-builtin').setAttribute('aria-pressed', 'false'); $('#la-noisy').setAttribute('aria-pressed', 'false');
  computeSVD('file', cache.file);
}

// ------------------------------------------------------------------ matrix mode

const mm = () => st.A.length, nn = () => st.A[0].length;
function buildGrid() {
  const g = $('#la-grid'); g.innerHTML = ''; g.style.gridTemplateColumns = `repeat(${nn()}, minmax(0, 1fr))`;
  st.A.forEach((row, i) => row.forEach((t, j) => {
    const id = `la-e-${i}-${j}`, inp = h('input', { class: 'la-entry', id, autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'la-grid-help la-msgMat' });
    inp.value = t; inp.addEventListener('input', () => { st.A[i][j] = inp.value; st.origin = 'learner'; updateMat(true); });
    g.append(h('label', { class: 'kv-visually-hidden', for: id, text: `Row ${i + 1}, column ${j + 1}` }), inp);
  }));
  $('#la-rows').value = String(mm()); $('#la-cols').value = String(nn());
}
function updateMat(byLearner) {
  const rd = st.A.map((r) => r.map((t) => readEntry(t, { allowApprox: true })));
  const bad = rd.flat().find((r) => !r.ok);
  if (bad) { $('#la-msgMat').textContent = bad.error; return; }
  $('#la-msgMat').textContent = '';
  const A = rd.map((r) => r.map((x) => x.value)), exact = A.flat().every(isExact), Af = A.map((r) => r.map(num));
  const m = A.length, n = A[0].length, kmax = Math.min(m, n), d = svd(Af);
  const rank = exact ? L.rank(E, A) : d.rank;
  if (!d.converged) $('#la-msgMat').textContent = `The decomposition did not settle within ${d.maxSweeps} sweeps: the numbers below are unconfirmed; the errors computed directly from A − Aₖ are the ones to trust.`;
  const S = d.S.slice(0, kmax).map((s, i) => (exact && i >= rank ? 0 : s));
  st.kMat = Math.max(0, Math.min(st.kMat, kmax));
  $('#la-k').max = String(kmax); $('#la-k').value = String(st.kMat); $('#la-k-out').textContent = String(st.kMat);
  const k = st.kMat;
  const term = (t) => Af.map((_, i) => Array.from({ length: n }, (_, j) => S[t] * d.U[i][t] * d.V[j][t]));
  const Ak = Af.map((_, i) => Array.from({ length: n }, (_, j) => { let s = 0; for (let t = 0; t < k; t++) s += S[t] * d.U[i][t] * d.V[j][t]; return s; }));
  const Em = Af.map((r, i) => r.map((x, j) => x - Ak[i][j]));
  const dE = svd(Em), direct2 = dE.S[0] || 0, directF = Math.sqrt(Em.flat().reduce((s, x) => s + x * x, 0));
  const full = exact && k >= rank;
  const e = errorFacts(S, k, m, n, directF);
  readErrors(e, { exactZero: full });
  if (!full) $('#la-e2').innerHTML += ` (computed directly: ${numText(direct2)})`;
  const tie = k > 0 && k < kmax && S[k] > 0 && Math.abs(S[k - 1] - S[k]) <= 1e-9 * S[0];
  const pieces = Array.from({ length: rank }, (_, t) => `<div class="la-term ${t < k ? 'is-kept' : 'is-left'}"><p>σ${'₁₂₃₄'[t]}u${'₁₂₃₄'[t]}v${'₁₂₃₄'[t]}ᵀ, σ${'₁₂₃₄'[t]} ${numText(S[t])}${t < k ? ' (kept)' : ' (left out)'}</p>${matrixHTML(term(t), { label: `term ${t + 1}`, cls: 'la-matrix-inline' })}</div>`).join('');
  $('#la-terms').innerHTML = `<div class="la-term-row">${pieces || '<p>A is the zero matrix: there are no pieces, and Aₖ = 0 for every k.</p>'}</div><div class="la-qr-eq">A${'ₖ'} = ${full ? matrixHTML(A, { label: 'A k, equal to A', cls: 'la-matrix-inline' }) + ' = A exactly (k is at least the rank)' : matrixHTML(Ak, { label: 'A k', cls: 'la-matrix-inline' })}</div>${tie ? `<p class="la-help">σ${'₁₂₃₄'[k - 1]} = σ${'₁₂₃₄'[k]}: the best rank ${k} approximation is not unique here; the page shows one of them.</p>` : ''}`;
  spectrum($('#la-mspec'), S, k);
  $('#la-ey').innerHTML = `Among all matrices of rank at most ${k}, none is closer to A than Aₖ: the smallest possible errors are σₖ₊₁ in the largest-stretch norm and √(σₖ₊₁² + …) in the Frobenius norm, and Aₖ reaches both.`;
  $('#la-method').innerHTML = `${exact ? `Rank ${rank}, decided exactly from the fractions; ` : `Numerical rank ${d.rank}; `}σ, U and V in floating point (≈). The errors from the σs are checked against A − Aₖ computed directly.`;
  MAT = { exact, m, n, rank, k, A, ...e, noZero: A.flat().every((x) => num(x) !== 0) };
  const lk = [];
  if (exact && m >= 2 && n >= 2 && m <= 3 && n <= 3) { const href = link('/linear-algebra/singular-value-decomposition/', { matrix: A }); if (href) lk.push(`<a href="${href}">The SVD of A, drawn</a>`); }
  $('#la-links').innerHTML = lk.length ? `Open in another explorer: ${lk.join(' · ')}` : '';
  if (byLearner) live(`Rank ${k}: error ${numText(e.ef)}, ${pct(e.energy)} of the energy kept.`);
  checkInv({ mode: 'mat', mat: MAT, origin: st.origin }, byLearner);
}

// ------------------------------------------------------------------ modes, investigations, start

function setMode(mode) {
  st.mode = mode;
  $('#la-modeImg').setAttribute('aria-pressed', String(mode === 'img')); $('#la-modeMat').setAttribute('aria-pressed', String(mode === 'mat'));
  $('#la-imgfig').hidden = mode !== 'img'; $('#la-panelImg').hidden = mode !== 'img'; $('#la-matfig').hidden = mode !== 'mat'; $('#la-panelMat').hidden = mode !== 'mat';
  if (mode === 'img') { $('#la-links').innerHTML = ''; if (!cache[st.src] || !cache[st.src].svd) loadSource(st.src); else updateImg(false); } else { buildGrid(); updateMat(false); }
}
const INV = [
  { id: 'ninety', title: 'Ninety per cent', when: (s) => s.mode === 'img' && s.img && s.img.src === 'builtin' && s.img.k === s.img.k90 },
  { id: 'noise', title: 'Less is more', when: (s) => s.mode === 'img' && s.img && s.img.src === 'noisy' && s.img.toClean < s.img.noisyToClean },
  { id: 'exact', title: 'No error', when: (s) => s.mode === 'mat' && s.origin === 'learner' && s.mat.exact && s.mat.m === 3 && s.mat.n === 3 && s.mat.noZero && s.mat.rank === 1 && s.mat.k >= 1 },
  { id: 'costly', title: 'Not always smaller', when: (s) => (s.mode === 'img' ? s.img && s.img.store > s.img.full : s.mat && s.mat.store > s.mat.full) },
];
$('#la-modeImg').addEventListener('click', () => setMode('img'));
$('#la-modeMat').addEventListener('click', () => setMode('mat'));
$('#la-builtin').addEventListener('click', () => loadSource('builtin'));
$('#la-noisy').addEventListener('click', () => loadSource('noisy'));
$('#la-file').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; loadFile(f); });   // cleared, so the same file can be chosen again
$('#la-stop').addEventListener('click', stopJob);
$('#la-k').addEventListener('input', (e) => { const k = +e.target.value; if (st.mode === 'img') { st.k = k; updateImg(true); } else { st.kMat = k; updateMat(true); } });
$('#la-rows').addEventListener('change', (e) => { const r = +e.target.value; st.A = Array.from({ length: r }, (_, i) => Array.from({ length: nn() }, (_, j) => (st.A[i] && st.A[i][j] !== undefined ? st.A[i][j] : '0'))); st.origin = 'learner'; buildGrid(); updateMat(true); });
$('#la-cols').addEventListener('change', (e) => { const c = +e.target.value; st.A = st.A.map((row) => Array.from({ length: c }, (_, j) => (row[j] !== undefined ? row[j] : '0'))); st.origin = 'learner'; buildGrid(); updateMat(true); });
$$('[data-preset]').forEach((b) => b.addEventListener('click', () => { st.A = clone(PRESETS[b.dataset.preset]); st.origin = 'preset'; buildGrid(); updateMat(false); }));

function fromHash() {
  const hm = readHash(); if (!hm.has('matrix')) return false;
  const r = decodeMatrix(hm.get('matrix'), { maxRows: 4, maxCols: 4 });
  if (!r.ok) return false;
  st.A = r.M.map((row) => row.map((x) => x.toInput())); st.origin = 'link'; st.mode = 'mat';
  return true;
}
fromHash();
addEventListener('hashchange', () => { if (fromHash()) setMode('mat'); });
labProgress('low-rank-approximation').then((p) => { p.visit(); checkInv = investigations(document, INV, p, live); });
setMode(st.mode);
document.documentElement.classList.add('la-ready');
collapseOnPhones();
window.__la = { st, get img() { return IMG; }, get mat() { return MAT; }, cache, loadSource, setMode };
