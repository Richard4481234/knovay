// Validation and error wording in assets/kv/kv-feedback.js (the browser behaviour is in tests/e2e/feedback.spec.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function load(env) {
  const html = { getAttribute: (k) => (k === 'data-kv-env' ? env || null : null) };
  const document = { documentElement: html, getElementById: () => null, addEventListener() {}, querySelectorAll: () => [], body: null };
  const window = { console: { info() {}, warn() {} } };
  window.window = window; window.document = document;
  vm.runInNewContext(fs.readFileSync(new URL('../../assets/kv/kv-feedback.js', import.meta.url), 'utf8'), { window, document, navigator: { onLine: true }, setTimeout, clearTimeout, console: window.console });
  return window;
}
const w = load();
const { validateFeedback, validateSurvey, explain, LIMIT } = w.__kvFeedback;

test('an issue report needs a message; email is optional but must look like one', () => {
  assert.equal(validateFeedback({ message: '   ' }).ok, false);
  assert.equal(validateFeedback({ message: 'ok' }).ok, true);
  assert.equal(validateFeedback({ message: 'ok', email: 'a@b.co' }).ok, true);
  for (const bad of ['a@', '@b.co', 'a b@c.d', 'no-at-sign']) assert.equal(validateFeedback({ message: 'ok', email: bad }).errors[0].field, 'email', bad);
});

test('lengths are limited before anything is sent', () => {
  const long = 'x'.repeat(LIMIT.message + 1);
  assert.equal(validateFeedback({ message: long }).ok, false);
  const v = validateFeedback({ message: 'ok', page: 'p'.repeat(5000), ua: 'u'.repeat(5000), site: 's'.repeat(99) });
  assert.equal(v.doc.page.length, LIMIT.page);
  assert.equal(v.doc.ua.length, LIMIT.ua);
  assert.equal(v.doc.site.length, LIMIT.site);
  assert.deepEqual(Object.keys(v.doc).sort(), ['email', 'message', 'page', 'site', 'ua']);
});

test('a survey needs a whole-number rating from 1 to 5', () => {
  for (const r of [0, 6, 2.5, '3x', null, undefined, -1]) assert.equal(validateSurvey({ rating: r }).ok, false, String(r));
  for (const r of [1, 3, 5, '4']) assert.equal(validateSurvey({ rating: r }).ok, true, String(r));
  assert.equal(validateSurvey({ rating: 5 }).doc.rating, 5);
  assert.deepEqual(Object.keys(validateSurvey({ rating: 5 }).doc).sort(), ['email', 'message', 'rating', 'ua']);
});

test('every failure has a specific, actionable message', () => {
  const msgs = ['offline', 'not-confirmed', 'sdk-load', 'permission-denied', 'unavailable'].map((c) => explain({ code: c }));
  assert.equal(new Set(msgs).size, msgs.length);
  assert.match(explain({ code: 'offline' }), /offline.*nothing was sent/i);
  assert.match(explain({ code: 'not-confirmed' }), /may arrive twice/);
  assert.match(explain({ kvCode: 'invalid', errors: [{ text: 'Describe the issue before sending.' }] }), /Describe the issue/);
});

test('the environment flag is read from the page', () => {
  assert.equal(w.__kvFeedback.ENV, 'production');
  assert.equal(load('staging').__kvFeedback.ENV, 'staging');
});
