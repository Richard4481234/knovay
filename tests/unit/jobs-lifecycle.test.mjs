// The calculation lifecycle in jobs.js (4A.0 final hardening).
//
// Milestone 4A.0 measured a 29.7-second wait after superseding a heavy calculation with a trivial one: the
// obsolete job was left to run and the new one queued behind it. The runner now detaches from obsolete work.
// These tests pin the parts that must not regress, with a stub worker so that each case is deterministic:
// a browser cannot be asked to fail a worker's construction on cue, or to deliver a result from a job that was
// already cancelled.
//
// The browser half, against the real worker and the real pages, is tests/e2e/worker-lifecycle.spec.mjs.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jobRunner, JOB_STATES } from '../../assets/kv/calc3d/jobs.js';

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));

/**
 * Wait for something to become true, rather than for a fixed number of milliseconds.
 * A loaded machine can take longer than any sleep short enough to keep the suite quick: CI failed on a 15 ms
 * wait for a worker to be constructed. Polling keeps these tests about behaviour instead of about speed.
 */
async function until(predicate, { timeout = 2000, step = 5 } = {}) {
  const t0 = Date.now();
  for (;;) {
    if (predicate()) return;
    if (Date.now() - t0 > timeout) throw new Error(`timed out waiting for ${predicate}`);
    await tick(step);
  }
}
const madeOne = (made) => until(() => made.length > 0);
const gotJob = (made, n = 1) => until(() => made.length > 0 && made[0].jobs.length >= n);

/**
 * A worker that answers when told to, so a test decides exactly when a job finishes.
 * `mode` controls how it behaves: 'manual' waits to be released, 'deaf' never answers a cancel (a worker deep
 * inside one numerical step), 'prompt' answers a cancel at once.
 */
function stubWorker({ mode = 'manual' } = {}) {
  const made = [];
  class W {
    constructor() {
      this.jobs = [];
      this.terminated = false;
      this.onmessage = null;
      this.onerror = null;
      made.push(this);
    }

    postMessage(d) {
      if (d && d.cancel !== undefined) {
        this.cancelled = d.cancel;
        // A deaf worker is inside one long step and never reads this message at all, so its job carries on.
        // Any other worker drops the cancelled job rather than keeping it queued.
        if (mode === 'deaf') return;
        this.jobs = this.jobs.filter((j) => j.id !== d.cancel);
        if (mode === 'prompt') queueMicrotask(() => this.say({ id: d.cancel, cancelled: true }));
        return;
      }
      this.jobs.push(d);
    }

    /** Deliver a message as the real worker would. */
    say(data) { if (!this.terminated && this.onmessage) this.onmessage({ data }); }

    /** Finish the job this worker is holding. */
    finish(result) { const j = this.jobs.shift(); if (j) this.say({ id: j.id, result }); }

    terminate() { this.terminated = true; }
  }
  return { W, made };
}

// The body is async, so this must await it: restoring the global when fn() merely returns its promise would
// take the stub away before the code under test ever reached it.
async function withWorker(W, fn) {
  const had = Object.prototype.hasOwnProperty.call(globalThis, 'Worker');
  const old = globalThis.Worker;
  globalThis.Worker = W;
  try { return await fn(); } finally { if (had) globalThis.Worker = old; else delete globalThis.Worker; }
}

const collect = () => { const seen = []; return { seen, on: (s, r) => seen.push(`${s}:${r.id}`) }; };

// ---------------------------------------------------------------- the 29.7-second case
test('a superseded job does not hold up the next one: the worker is let go', async () => {
  const { W, made } = stubWorker({ mode: 'deaf' });
  await withWorker(W, async () => {
    const done = [];
    // graceMs 0: this stands for a job that has already been running a long time, as the 29.7-second case was
    const r = jobRunner('x', null, { onDone: (v, j) => done.push([v, j.id]), coalesceMs: 5, detachMs: 20, graceMs: 0 });
    r.request({ n: 1 });
    await gotJob(made);
    assert.equal(made.length, 1, 'the first job should be running');

    // supersede it; the stub never answers the request to stop, as a worker inside a numerical step cannot
    r.request({ n: 2 });
    await tick(60);

    assert.equal(made[0].terminated, true, 'the obsolete job\'s worker should have been let go');
    assert.equal(made.length, 2, 'a fresh worker should be serving the new request');
    assert.equal(r.terminations, 1);

    made[1].finish('second');
    await tick(5);
    assert.deepEqual(done, [['second', 2]], 'only the newest result reaches the page');
  });
});

test('a worker that can answer a cancel is reused, not terminated', async () => {
  const { W, made } = stubWorker({ mode: 'prompt' });
  await withWorker(W, async () => {
    const done = [];
    const r = jobRunner('x', null, { onDone: (v, j) => done.push([v, j.id]), coalesceMs: 5, detachMs: 200 });
    r.request({ n: 1 });
    await gotJob(made);
    r.request({ n: 2 });
    await tick(30); // well inside the detach deadline

    assert.equal(r.terminations, 0, 'a worker that stopped when asked should not be terminated');
    assert.equal(made.length, 1, 'and no second worker should be needed');
    made[0].finish('second');
    await tick(5);
    assert.deepEqual(done, [['second', 2]]);
  });
});

// ---------------------------------------------------------------- stale-result protection
test('a cancelled job that returns a result anyway is ignored', async () => {
  const { W, made } = stubWorker();
  await withWorker(W, async () => {
    const done = []; const errs = [];
    const r = jobRunner('x', null, { onDone: (v, j) => done.push([v, j.id]), onError: (m) => errs.push(m), coalesceMs: 5, detachMs: 500 });
    r.request({ n: 1 });
    await gotJob(made);
    r.cancel();
    // the worker was terminated by cancel(), but a real one could still have a message in flight
    made[0].terminated = false;
    made[0].say({ id: 1, result: 'late' });
    await tick(10);
    assert.deepEqual(done, [], 'a result for a cancelled job must never reach the page');
    assert.deepEqual(errs, []);
  });
});

test('an older job finishing after a newer one started is dropped', async () => {
  const { W, made } = stubWorker({ mode: 'prompt' });
  await withWorker(W, async () => {
    const done = [];
    const r = jobRunner('x', null, { onDone: (v, j) => done.push([v, j.id]), coalesceMs: 5, detachMs: 500 });
    r.request({ n: 1 });
    await gotJob(made);
    r.request({ n: 2 });
    await until(() => made[0].jobs.some((j) => j.id === 2));
    made[0].say({ id: 1, result: 'stale' });
    made[0].say({ id: 1, error: 'late error' });
    made[0].say({ id: 1, cancelled: true }); // the old job answers late
    await tick(5);
    assert.deepEqual(done, [], 'the superseded answer must not be shown');
    assert.equal(r.busy, true);
    made[0].finish('current');
    assert.deepEqual(done, [['current', 2]]);
    assert.equal(r.busy, false);
  });
});

test('an error from a terminated job is not reported as the current calculation failing', async () => {
  const { W, made } = stubWorker({ mode: 'deaf' });
  await withWorker(W, async () => {
    const errs = [];
    const r = jobRunner('x', null, { onError: (m) => errs.push(m), coalesceMs: 5, detachMs: 20, graceMs: 0 });
    r.request({ n: 1 });
    await gotJob(made);
    r.request({ n: 2 });
    await tick(60);
    // the discarded worker raises after being let go; its handlers are gone, so nothing reaches the page
    made[0].terminated = false;
    made[0].say({ id: 1, error: 'killed mid-flight' });
    await tick(10);
    assert.deepEqual(errs, [], 'a discarded worker\'s error must not surface as the current error');
  });
});

// ---------------------------------------------------------------- progress belongs to its own request
test('progress from a superseded job is not shown for the new one', async () => {
  const { W, made } = stubWorker({ mode: 'deaf' });
  await withWorker(W, async () => {
    const prog = [];
    const r = jobRunner('x', null, { onProgress: (p, j) => prog.push([p, j.id]), coalesceMs: 5, detachMs: 500 });
    r.request({ n: 1 });
    await gotJob(made);
    made[0].say({ id: 1, progress: 'first' });
    r.request({ n: 2 });
    await tick(10);
    made[0].say({ id: 1, progress: 'stale' });
    await tick(5);
    assert.deepEqual(prog, [['first', 1]], 'only the live request\'s progress is shown');
  });
});

// ---------------------------------------------------------------- coalescing
test('a burst of changes becomes one calculation, and one worker', async () => {
  const { W, made } = stubWorker();
  await withWorker(W, async () => {
    const r = jobRunner('x', null, { coalesceMs: 30, detachMs: 100 });
    for (let i = 0; i < 12; i += 1) r.request({ n: i });
    await tick(80);
    assert.equal(made.length, 1, 'a dragged slider must not start a worker per event');
    assert.equal(made[0].jobs.length, 1, 'only the last of the burst should be computed');
    assert.equal(made[0].jobs[0].job.n, 11);
    assert.equal(r.terminations, 0);
  });
});

test('rapid bursts while busy do not churn through workers', async () => {
  const { W, made } = stubWorker({ mode: 'deaf' });
  await withWorker(W, async () => {
    const r = jobRunner('x', null, { coalesceMs: 20, detachMs: 40, graceMs: 0 });
    r.request({ n: 0 });
    await tick(30);
    for (let i = 1; i <= 20; i += 1) { r.request({ n: i }); await tick(4); }
    await tick(120);
    // one worker let go for the whole burst, not twenty
    assert.ok(r.terminations <= 2, `terminated ${r.terminations} times during one burst`);
    assert.ok(made.length <= 3, `made ${made.length} workers during one burst`);
  });
});

// ---------------------------------------------------------------- the five states
test('a request passes through pending, calculating and completed', async () => {
  const { W, made } = stubWorker();
  await withWorker(W, async () => {
    const c = collect();
    const r = jobRunner('x', null, { onState: c.on, coalesceMs: 5, detachMs: 100 });
    r.request({ n: 1 });
    assert.deepEqual(c.seen, ['pending:1']);
    await tick(15);
    assert.deepEqual(c.seen, ['pending:1', 'calculating:1']);
    made[0].finish('ok');
    await tick(5);
    assert.deepEqual(c.seen, ['pending:1', 'calculating:1', 'completed:1']);
  });
});

test('a failed job reports failed, and a cancelled one reports cancelled', async () => {
  const { W, made } = stubWorker();
  await withWorker(W, async () => {
    const c = collect();
    const r = jobRunner('x', null, { onState: c.on, onError: () => {}, coalesceMs: 5, detachMs: 100 });
    r.request({ n: 1 });
    await gotJob(made);
    made[0].say({ id: 1, error: 'boom' });
    await tick(5);
    assert.ok(c.seen.includes('failed:1'));

    r.request({ n: 2 });
    await madeOne(made);
    r.cancel();
    await tick(5);
    assert.ok(c.seen.includes('cancelled:2'));
  });
});

test('every state the runner emits is one of the five it declares', async () => {
  const { W, made } = stubWorker({ mode: 'deaf' });
  await withWorker(W, async () => {
    const seen = new Set();
    const r = jobRunner('x', null, { onState: (s) => seen.add(s), onError: () => {}, coalesceMs: 5, detachMs: 20, graceMs: 0 });
    r.request({ n: 1 });
    await gotJob(made);
    r.request({ n: 2 });
    await tick(60);
    made[made.length - 1].finish('ok');
    await tick(5);
    r.request({ n: 3 });
    await tick(20);
    r.cancel();
    await tick(5);
    for (const s of seen) assert.ok(JOB_STATES.includes(s), `unexpected state ${s}`);
    assert.ok(seen.size >= 4);
  });
});

test('a page handler that throws does not break the runner', async () => {
  const { W, made } = stubWorker();
  await withWorker(W, async () => {
    const done = [];
    const r = jobRunner('x', null, {
      onState: () => { throw new Error('a page bug'); },
      onDone: (v) => done.push(v), coalesceMs: 5, detachMs: 100,
    });
    r.request({ n: 1 });
    await gotJob(made);
    made[0].finish('ok');
    await tick(5);
    assert.deepEqual(done, ['ok']);
  });
});

// ---------------------------------------------------------------- worker start-up failure
test('when a worker cannot be made, the work runs on the page instead', async () => {
  class Broken { constructor() { throw new Error('workers are blocked here'); } }
  await withWorker(Broken, async () => {
    const done = [];
    const r = jobRunner('x', (job) => `here:${job.n}`, { onDone: (v) => done.push(v), coalesceMs: 5 });
    r.request({ n: 7 });
    await until(() => done.length > 0);
    assert.deepEqual(done, ['here:7']);
    assert.equal(r.usingWorker, false);
    r.dispose();
  });
});

test('with no Worker at all, the work still runs and the newest still wins', async () => {
  const had = Object.prototype.hasOwnProperty.call(globalThis, 'Worker');
  const old = globalThis.Worker;
  delete globalThis.Worker;
  try {
    const done = [];
    const r = jobRunner('x', (job) => `here:${job.n}`, { onDone: (v) => done.push(v), coalesceMs: 5 });
    r.request({ n: 1 });
    r.request({ n: 2 });
    await tick(40);
    assert.deepEqual(done, ['here:2']);
  } finally { if (had) globalThis.Worker = old; }
});

// ---------------------------------------------------------------- cleanup
test('dispose lets the worker go and leaves no timer running', async () => {
  const { W, made } = stubWorker();
  await withWorker(W, async () => {
    const done = [];
    const r = jobRunner('x', null, { onDone: (v) => done.push(v), coalesceMs: 5, detachMs: 50 });
    r.request({ n: 1 });
    await gotJob(made);
    r.dispose();
    assert.equal(made[0].terminated, true);
    assert.equal(r.busy, false);
    await tick(80);
    assert.deepEqual(done, []);
  });
});

test('repeated cancelling is safe and leaves nothing running', async () => {
  const { W, made } = stubWorker();
  await withWorker(W, async () => {
    const r = jobRunner('x', null, { onError: () => {}, coalesceMs: 5, detachMs: 50 });
    for (let i = 0; i < 6; i += 1) {
      r.request({ n: i });
      await until(() => r.busy);
      await tick(10);
      r.cancel();
      assert.equal(r.busy, false, 'cancel must leave nothing in flight');
    }
    await tick(60);
    assert.ok(made.every((w) => w.terminated || w.jobs.length === 0));
  });
});

test('cancelling when nothing is running does nothing', async () => {
  const { W } = stubWorker();
  await withWorker(W, async () => {
    const c = collect();
    const r = jobRunner('x', null, { onState: c.on, coalesceMs: 5 });
    r.cancel();
    r.cancel();
    await tick(20);
    assert.deepEqual(c.seen, []);
    assert.equal(r.busy, false);
  });
});

test('busy is true from the moment a request is made, not only once it reaches the worker', async () => {
  const { W, made } = stubWorker();
  await withWorker(W, async () => {
    const r = jobRunner('x', null, { coalesceMs: 30, detachMs: 100 });
    r.request({ n: 1 });
    assert.equal(r.busy, true, 'the page must be able to say "calculating" at once');
    await tick(45);
    assert.equal(r.busy, true);
    made[0].finish('ok');
    await tick(5);
    assert.equal(r.busy, false);
  });
});

// ---------------------------------------------------------------- the grace rule
test('a job that has only just started is waited out rather than terminated', async () => {
  const { W, made } = stubWorker({ mode: 'deaf' });
  await withWorker(W, async () => {
    const done = [];
    const r = jobRunner('x', null, { onDone: (v, j) => done.push([v, j.id]), coalesceMs: 5, detachMs: 20, graceMs: 300 });
    r.request({ n: 1 });
    await tick(15); // the job is ~10 ms old
    r.request({ n: 2 });
    await tick(80); // well past detachMs, but well inside graceMs

    assert.equal(r.terminations, 0, 'a job this young should not cost a worker restart');
    // it finishes by itself, and the newest request then runs on the same worker
    made[0].finish('first');
    await tick(10);
    assert.equal(made.length, 1, 'no second worker should have been needed');
    made[0].finish('second');
    await tick(5);
    assert.deepEqual(done, [['second', 2]], 'only the newest answer is shown');
  });
});

test('a job past the grace period is still let go promptly', async () => {
  const { W, made } = stubWorker({ mode: 'deaf' });
  await withWorker(W, async () => {
    const r = jobRunner('x', null, { coalesceMs: 5, detachMs: 20, graceMs: 60 });
    r.request({ n: 1 });
    await tick(90); // older than graceMs, as a heavy calculation would be
    r.request({ n: 2 });
    await tick(60);
    assert.equal(r.terminations, 1, 'a long-running obsolete job should be let go');
    assert.equal(made.length, 2);
  });
});

// ---------------------------------------------------------------- every worker must tolerate the stop request
// Found by the existing 3B.1 browser test, not by anything written here. jobs.js asks a busy worker to stop
// before considering terminating it. opt-worker.js destructured that message as a job, computed on undefined,
// threw, and posted an error whose id matched nothing - which cleared the real job and left the Lagrange page
// saying "Calculating…" for ever. A worker need not act on the request, but it must not mistake it for work.
test('every worker reached through jobRunner ignores a stop request rather than treating it as a job', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  const dir = new URL('../../assets/kv/calc3d/', import.meta.url);

  const used = new Set();
  for (const f of readdirSync(dir)) {
    if (!f.endsWith('.js')) continue;
    const src = readFileSync(new URL(f, dir), 'utf8');
    for (const m of src.matchAll(/jobRunner\(\s*new URL\(\s*['"]\.\/([a-z0-9-]+\.js)['"]/g)) used.add(m[1]);
  }
  assert.ok(used.size >= 4, `expected several workers behind jobRunner, found ${[...used].join(', ')}`);

  for (const w of used) {
    const src = readFileSync(new URL(w, dir), 'utf8');
    assert.match(src, /cancel\s*!==\s*undefined/,
      `${w} is used through jobRunner but does not guard against the stop request jobs.js sends`);
  }
});

test('the final request has a deadline even just after a forced replacement', async () => {
  const { W, made } = stubWorker({ mode: 'deaf' });
  await withWorker(W, async () => {
    const done = [];
    const r = jobRunner('x', null, { onDone: (v) => done.push(v), coalesceMs: 5,
      detachMs: 15, graceMs: 0, minTerminateGapMs: 2000, maxWaitMs: 90 });
    r.request('old');
    await gotJob(made);
    r.request('replace');
    await until(() => r.sent === 2);
    r.request('final');
    await until(() => r.sent === 3, { timeout: 500 });
    made[2].finish(42);
    assert.deepEqual(done, [42]);
    r.dispose();
  });
});

test('disposing between fallback scheduling and execution suppresses the callback', async () => {
  const events = [], done = [];
  class Broken { constructor() { throw new Error('unsupported'); } }
  await withWorker(Broken, async () => {
    const r = jobRunner('x', () => 123, { onDone: (v) => done.push(v), onState: (s) => events.push(s) });
    r.request('test');
    await tick(0);
    assert.equal(r.usingWorker, false);
    assert.equal(r.busy, true);
    r.dispose();
    await tick(30);
    assert.equal(r.busy, false);
    assert.deepEqual(events, ['pending', 'cancelled']);
    assert.deepEqual(done, []);
  });
});

test('a failed post disposes the broken worker and completes through the fallback', async () => {
  const { W, made } = stubWorker();
  W.prototype.postMessage = () => { throw new Error('post failed'); };
  await withWorker(W, async () => {
    const done = [];
    const r = jobRunner('x', (n) => n * 2, { onDone: (v) => done.push(v) });
    r.request(14);
    await until(() => !r.busy);
    assert.equal(made[0].terminated, true);
    assert.deepEqual(done, [28]);
  });
});
