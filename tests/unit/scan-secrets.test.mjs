// The secret scanner used in CI: catches real credential formats, allows public Firebase web config.
import test from 'node:test';
import assert from 'node:assert/strict';
import { scanText } from '../../tools/scan-secrets.mjs';

const fake = (parts) => parts.join('');   // assembled at run time so this file itself never contains a token
test('credential formats are caught', () => {
  assert.equal(scanText(fake(['-----BEGIN ', 'PRIVATE KEY-----\nabc'])).length, 1);
  assert.equal(scanText(fake(['token = "gh', 'p_', 'a'.repeat(36), '"']))[0].name, 'GitHub token');
  assert.equal(scanText(fake(['AKI', 'A', 'ABCDEFGHIJKLMNOP']))[0].name, 'AWS access key');
  assert.equal(scanText(fake(['{"type": "service_account", "project_id": "x", "private', '_key": "k"}']))[0].name, 'Google service-account key');
  assert.equal(scanText(fake(['const pass', 'word = "hunter2', 'hunter2"']))[0].name, 'password assignment');
});
test('public Firebase web config is not a finding', () => {
  assert.deepEqual(scanText('const firebaseConfig = { apiKey: "AIzaSyB2YooHATeNcu_3lYzL7vOjTwpDDlP6I1U", projectId: "geoproof-a2db0" };'), []);
});
test('a line can be explicitly allowed', () => {
  assert.deepEqual(scanText(fake(['const pass', 'word = "example-only"; // scan-secrets', ': allow'])), []);
});
