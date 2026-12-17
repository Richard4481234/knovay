// Knovay 2.3: the homepage's introduction video. It is served from knovay.com itself (no video host, no third-party
// player), loads nothing but its poster until it is played, has captions and a description in words, and stays small.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const home = read('index.html');
const section = (home.match(/<section[^>]*id="intro-video"[\s\S]*?<\/section>/) || [''])[0];
const video = (section.match(/<video\b[^>]*>/) || [''])[0];
const local = (u) => path.join(ROOT, u.replace(/^\//, ''));

test('the homepage has the video section, after the hero and before the labs', () => {
  assert.ok(section, 'section#intro-video');
  const i = home.indexOf('id="intro-video"');
  assert.ok(i > home.indexOf('class="kv-hero') && i < home.indexOf('id="labs"'));
  assert.match(section, /<h2 id="video-h">/);
});

test('the player waits to be asked: controls, no autoplay, nothing preloaded but the poster, a fixed shape', () => {
  for (const a of ['controls', 'preload="none"', 'playsinline', 'width="1280"', 'height="720"', 'aria-label="']) assert.ok(video.includes(a), a);
  assert.doesNotMatch(video, /\bautoplay\b|\bloop\b|\bmuted\b/);
});

test('every file it names is on knovay.com and exists: poster, video, captions', () => {
  const urls = [...section.matchAll(/(?:src|poster|href)="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(urls.length >= 4);
  for (const u of urls) { assert.match(u, /^\/assets\/kv\/media\//, u); assert.ok(fs.existsSync(local(u)), u); }
});

test('the video is web-ready and small: H.264 MP4 with its index first, under 8 MB; the poster under 60 KB', () => {
  const mp4 = fs.readFileSync(local('/assets/kv/media/knovay-intro.mp4'));
  assert.ok(mp4.length < 8 * 1024 * 1024, `${mp4.length} bytes`);
  assert.equal(mp4.toString('latin1', 4, 8), 'ftyp');
  const moov = mp4.indexOf('moov', 0, 'latin1'), mdat = mp4.indexOf('mdat', 0, 'latin1');
  assert.ok(moov > 0 && moov < mdat, 'moov before mdat (plays while it downloads)');
  assert.ok(mp4.includes('avc1', 0, 'latin1'), 'H.264');
  assert.ok(fs.statSync(local('/assets/kv/media/knovay-intro-poster.webp')).size < 60 * 1024);
});

test('captions and a description in words', () => {
  assert.match(section, /<track kind="captions" src="[^"]+\.vtt" srclang="en" label="English">/);
  const vtt = read('assets/kv/media/knovay-intro.en.vtt');
  assert.match(vtt, /^WEBVTT\n/);
  assert.match(vtt, /00:00:00\.000 --> 00:00:40\.000\n\[Instrumental music; no narration\]/);
  const words = section.match(/<details class="kv-video-words">[\s\S]*?<\/details>/)[0];
  assert.equal((words.match(/<li>/g) || []).length, 7, 'one item per scene');
  for (const fact of ['35.3 m', '180°', '6.3, 6.09375 and 6.039', 'The exact area is 6', '1 square unit']) assert.ok(words.includes(fact), fact);
});

test('the numbers the video shows are right (ideal projectile, g = 9.81 m/s²; the homepage cubic f on [0, 4])', () => {
  const g = 9.81, range = (v, deg) => v * v * Math.sin(2 * deg * Math.PI / 180) / g, height = (v, deg) => (v * Math.sin(deg * Math.PI / 180)) ** 2 / (2 * g);
  assert.equal(range(20, 30).toFixed(1), '35.3'); assert.equal(range(20, 60).toFixed(1), '35.3');
  assert.equal(range(20, 15).toFixed(1), '20.4'); assert.equal(height(20, 15).toFixed(1), '1.4');
  assert.equal(range(20, 20).toFixed(1), '26.2'); assert.equal(height(20, 20).toFixed(1), '2.4');
  assert.equal(height(20, 30).toFixed(1), '5.1');
  assert.ok(range(20, 45) > 35.3, '"Can you beat 35.3 m?" has an answer: 45° gives 40.8 m');
  const f = (x) => 0.125 * x ** 3 - 0.9 * x ** 2 + 1.4 * x + 1.5;   // the homepage Figure 1 model, which the video shows
  const left = (n) => { let s = 0; for (let i = 0; i < n; i++) s += f(4 * i / n); return s * 4 / n; };
  // exact values (a cubic's left sums are rational): 6.3, 6.09375, 6.039. The video rounds the second to 6.0937 (report).
  for (const [n, v] of [[4, 6.3], [16, 6.09375], [40, 6.039]]) assert.ok(Math.abs(left(n) - v) < 1e-12, `${n}: ${left(n)}`);
  assert.ok(home.includes('0.125<var>x</var>³ − 0.9<var>x</var>² + 1.4<var>x</var> + 1.5'), 'the same model as Figure 1');
});

test('the Content Security Policy allows the video from knovay.com only', () => {
  const csp = home.match(/Content-Security-Policy" content="([^"]+)"/)[1];
  assert.match(csp, /default-src 'self'/);
  assert.doesNotMatch(csp, /media-src/);
});
