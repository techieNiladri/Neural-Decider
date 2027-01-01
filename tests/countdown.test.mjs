import assert from 'node:assert/strict';
import { test } from 'node:test';
import { QUESTIONS } from '../constants.ts';
import { buildAnalysisResult } from '../services/analysisResult.ts';
import { countdownMessage, watchCountdown } from '../services/countdown.ts';

const decisions = QUESTIONS.map(q => ({
  questionId: q.id, category: q.category, choice: q.optionA.text, timedOut: false, timeTaken: 1
}));

test('a 429 preserves local scores, counts down to expiry and never resubmits', async t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 10000 });
  const network = t.mock.method(globalThis, 'fetch', () => new Response(null, {
    status: 429, headers: { 'Retry-After': '3' }
  }));
  const result = await buildAnalysisResult('Participant', decisions);
  assert.equal(result.retryAt, 13000);
  assert.deepEqual(result.scores.map(s => s.value), [100, 0, 100, 100, 100 / 3]);
  assert.match(result.analysisError, /request limit/);
  assert.equal(result.geminiProfile, undefined);

  const updates = [];
  watchCountdown(result.retryAt, seconds => updates.push(countdownMessage(seconds)));
  t.mock.timers.tick(1000);
  // Simulate a suspended tab. The next tick must use the deadline.
  t.mock.timers.setTime(50000);
  t.mock.timers.tick(1000);
  t.mock.timers.tick(10000);
  assert.deepEqual(updates, [
    'Time until you can request another reflection: 00:03',
    'Time until you can request another reflection: 00:02',
    'The waiting period has ended. You can start another quiz.'
  ]);
  assert.equal(network.mock.callCount(), 1);
});

test('absent and invalid Retry-After headers show a rate-limit message without a false countdown', async t => {
  for (const header of [null, '', '0', '-2', '1.5', 'NaN', '99999999999999999']) {
    const network = t.mock.method(globalThis, 'fetch', () => new Response(null, {
      status: 429, headers: header === null ? {} : { 'Retry-After': header }
    }));
    const result = await buildAnalysisResult('Participant', decisions);
    assert.equal(result.retryAt, undefined);
    assert.match(result.analysisError, /try again later/i);
    assert.equal(result.scores.length, 5);
    assert.equal(network.mock.callCount(), 1);
    network.mock.restore();
  }
});

test('daily waits show hours and leaving the results view stops countdown updates', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 0 });
  const updates = [];
  const stop = watchCountdown(3661000, seconds => updates.push(countdownMessage(seconds)));
  stop();
  t.mock.timers.tick(5000);
  assert.deepEqual(updates, ['Time until you can request another reflection: 1:01:01']);
});
