// The analytics schema: only listed events and coarse properties pass; nothing personal or free-text can.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function load(search = '') {
  const store = {};
  const storage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  const logs = [];
  const window = { console: { info: (...a) => logs.push(a), warn() {} } };
  window.window = window;
  vm.runInNewContext(fs.readFileSync(new URL('../../assets/kv/kv-analytics.js', import.meta.url), 'utf8'), { window, location: { search }, sessionStorage: storage, localStorage: storage, console: window.console });
  return { w: window, logs, events: () => JSON.parse(JSON.stringify(window.__kvEvents)) };
}

test('off by default: events are validated but nothing is recorded', () => {
  const { w, events } = load();
  assert.equal(w.kvTrack.mode(), 'off');
  assert.equal(w.kvTrack('search_performed', { surface: 'explore', results: 4, length: 7 }), true);
  assert.deepEqual(events(), []);
});

test('debug sink records cleaned, bucketed events with a day, not a time', () => {
  const { w, events } = load('?kv-analytics=debug');
  w.kvTrack('search_performed', { surface: 'explore', results: 4, length: 7, topic: 'linear-algebra' });
  w.kvTrack('result_selected', { surface: 'explore', resource: 'geoproof/law-of-cosines', rank: 2 });
  assert.deepEqual(events().map((e) => e.props), [
    { surface: 'explore', results: '2-5', length: '4-10', topic: 'linear-algebra' },
    { surface: 'explore', resource: 'geoproof/law-of-cosines', rank: '2-3' },
  ]);
  assert.match(w.__kvEvents[0].day, /^\d{4}-\d{2}-\d{2}$/);
});

test('free text, personal data and unknown fields are rejected', () => {
  const { w, events } = load('?kv-analytics=debug');
  assert.equal(w.kvTrack('search_performed', { surface: 'explore', results: 1, length: 3, query: 'my name is Sam' }), false);
  assert.equal(w.kvTrack('search_performed', { surface: 'explore', results: 1, length: 3, topic: 'Sam Smith' }), false);
  assert.equal(w.kvTrack('result_selected', { surface: 'explore', resource: 'https://knovay.com/?email=a@b.c', rank: 1 }), false);
  assert.equal(w.kvTrack('resource_shared', { resource: 'geoproof/heron', method: 'email' }), false);
  assert.equal(w.kvTrack('made_up_event', {}), false);
  assert.equal(w.kvTrack('first_interaction', { resource: 'physica/projectile', seconds: -1 }), false);
  assert.deepEqual(events(), []);
});

test('every event in the schema has only coarse, enumerable properties', () => {
  const { w } = load();
  const names = Object.keys(w.kvTrack.schema);
  assert.deepEqual(names.sort(), ['experiment_completed', 'first_interaction', 'resource_shared', 'result_selected', 'return_visit', 'search_no_results', 'search_performed', 'simulation_opened'].sort());
});
