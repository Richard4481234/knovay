// The technology page (/about/technology/) describes the simulations' code. These tests check each quoted fact
// against the simulation files themselves, so the write-up cannot drift from what the pages actually run, and check
// that the verification results it shows are the latest run and all pass.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SIB = path.resolve(ROOT, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const lab = (p) => fs.readFileSync(path.join(SIB, p), 'utf8');
const hasLabs = ['physica', 'geoproof', 'calculo'].every((r) => fs.existsSync(path.join(SIB, r, 'index.html')));
const doc = read('content/technology.html');
const has = (s, re, what) => assert.ok(re.test(s), what);

test('double pendulum: RK4, 8 steps per frame, frames of at most 0.03 s, g = 9.8, damping as described', { skip: !hasLabs && 'labs not checked out' }, () => {
  const s = lab('physica/double_pendulum_simulator.html');
  has(s, /const N=8, h=dt\/N;/, '8 substeps'); has(s, /Math\.min\(0\.03,/, 'frame cap 0.03 s'); has(s, /const G=9\.8;/, 'g = 9.8');
  has(s, /function rk4\(s,h\)\{[\s\S]*?h\/6\*\(k1\[i\]\+2\*k2\[i\]\+2\*k3\[i\]\+k4\[i\]\)/, 'classical RK4');
  has(s, /o\[2\]\*=\(1-st\.damp\*h\); o\[3\]\*=\(1-st\.damp\*h\);/, 'damping multiplies both angular velocities by (1 − c·h)');
  for (const t of ['split into\n8 RK4 steps', 'at most 3.75 ms', 'at most 0.03 s', 'g is 9.8 m/s²', '(1 − c·h)']) assert.ok(doc.replace(/\s+/g, ' ').includes(t.replace(/\s+/g, ' ')), t);
});

test('orbital: velocity Verlet, softening 3 units, G = 1, 80 steps per frame, warning within 4ε', { skip: !hasLabs && 'labs not checked out' }, () => {
  const s = lab('physica/orbital_simulator.html');
  has(s, /const G=1, SOFT=3;/, 'G = 1, ε = 3'); has(s, /const sub=80;/, '80 substeps'); has(s, /if\(dt>0\.05\)dt=0\.05;/, 'frame cap 0.05 s');
  has(s, /function vstep\(dt\)\{\s*let \[ax,ay\]=acc\(sat\.x,sat\.y\);\s*sat\.vx\+=0\.5\*ax\*dt; sat\.vy\+=0\.5\*ay\*dt;\s*sat\.x\+=sat\.vx\*dt; sat\.y\+=sat\.vy\*dt;\s*let \[ax2,ay2\]=acc\(sat\.x,sat\.y\);\s*sat\.vx\+=0\.5\*ax2\*dt; sat\.vy\+=0\.5\*ay2\*dt;/, 'velocity Verlet');
  has(s, /const r2=x\*x\+y\*y\+SOFT\*SOFT; const r3=Math\.pow\(r2,1\.5\)/, 'softened inverse square');
  has(s, /el\.peri<4\*SOFT/, 'warning within 4ε');
  const t = doc.replace(/\s+/g, ' ');
  for (const q of ['ε = 3 units', 'G = 1', '80 steps per animation frame', 'within 4ε']) assert.ok(t.includes(q), q);
});

test('Morley: trisection by a third of the signed angle, 2×2 line intersection, 10⁻¹² guard', { skip: !hasLabs && 'labs not checked out' }, () => {
  const s = lab('geoproof/Morley-Visual.html');
  has(s, /var ang=Math\.atan2\(cross\(d1,d2\),dot\(d1,d2\)\);\s*return rot\(d1, ang\/3\);/, 'signed angle / 3');
  has(s, /var den=cross\(dP,dQ\); if\(Math\.abs\(den\)<1e-12\) return null;/, 'parallel guard');
  has(s, /if\(!P\|\|!Q\|\|!R\) return;/, 'keeps the last valid drawing');
  assert.ok(doc.includes('10⁻¹²'));
});

test('epsilon–delta: 400 samples by integer steps, δ searched in steps of 0.005 up to 2, L from c ± 10⁻⁶', { skip: !hasLabs && 'labs not checked out' }, () => {
  const s = lab('calculo/epsilon_delta.html');
  has(s, /for\(var k=-200;k<=200;k\+\+\)\{\s*if\(k === 0\) continue;\s*var x = c \+ d\*\(k\/200\);/, '400 integer-stepped samples');
  has(s, /Math\.abs\(f\(x\) - L\) > eps \+ 1e-9/, 'tolerance 1e-9');
  has(s, /var step = 0\.005, best = 0;\s*for\(var i=1; i<=400; i\+\+\)/, 'δ steps of 0.005 up to 2');
  has(s, /var e = 1e-6, fn = FNS\[fi\];/, 'L from c ± 1e-6'); has(s, /Math\.abs\(f\(c-e\) - f\(c\+e\)\) > 1e-3/, 'jump threshold 1e-3');
  has(s, /Largest &delta; found/, 'the page calls it "found", not "possible"');
  // the bug described on the page: the old loop really stopped at 0.99
  let last; for (let x = -1; x <= 1; x += 0.01) last = x;
  assert.ok(last < 1 && Math.abs(last - 0.99) < 1e-12);
  assert.ok(doc.includes(String(last)), `the page quotes the actual last value ${last}`);
});

test('Taylor: closed-form coefficients as quoted, degree up to 14, radii as described', { skip: !hasLabs && 'labs not checked out' }, () => {
  const s = lab('calculo/taylor_series.html');
  has(s, /coef:function\(k,a\)\{ return Math\.sin\(a \+ k\*Math\.PI\/2\)\/fact\(k\); \}/, 'sin coefficient');
  has(s, /return k===0 \? Math\.log\(1\+a\) : Math\.pow\(-1,k-1\)\/\(k\*Math\.pow\(1\+a,k\)\);/, 'ln(1+x) coefficient');
  has(s, /id="n" min="0" max="14"/, 'degree up to 14');
  has(s, /name:"ln\(1\+x\)"[\s\S]*?rad:function\(a\)\{ return 1\+a; \}/, 'R = 1 + a for ln(1+x)');
  has(s, /name:"1\/\(1-x\)"[\s\S]*?rad:function\(a\)\{ return Math\.abs\(1-a\); \}/, 'R = |1 − a| for 1/(1 − x)');
  assert.ok(doc.includes('The degree goes up to 14'));
});

test('the verification results quoted on the page are the latest run, and every check passed', () => {
  const V = JSON.parse(read('data/verification.json'));
  assert.equal(V.failed, 0); assert.ok(V.results.every((r) => r.ok));
  const page = read('about/technology/index.html');
  assert.ok(page.includes(`on ${V.ranOn}`));
  for (const r of V.results) assert.ok(page.includes(r.name.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')), r.name);
  for (const sim of new Set(V.results.map((r) => r.sim))) assert.ok(doc.includes(`{{checks:${sim}}}`), `case study shows the checks for ${sim}`);
});
