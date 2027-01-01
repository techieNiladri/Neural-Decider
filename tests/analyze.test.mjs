import assert from 'node:assert/strict';
import { beforeEach, afterEach, test, mock } from 'node:test';
import { POST } from '../api/analyze.ts';
import { QUESTIONS } from '../constants.ts';
import { getAIAnalysis } from '../services/geminiService.ts';

const env = {
  GEMINI_API_KEY: 'test-gemini-secret',
  UPSTASH_REDIS_REST_URL: 'https://limiter.invalid',
  UPSTASH_REDIS_REST_TOKEN: 'test-redis-secret'
};
const original = Object.fromEntries([...Object.keys(env), 'GEMINI_DAILY_REQUEST_BUDGET'].map(k => [k, process.env[k]]));
let logOutput;
beforeEach(() => {
  logOutput = mock.method(console, 'info', () => {});
  Object.assign(process.env, env);
  delete process.env.GEMINI_DAILY_REQUEST_BUDGET;
});
afterEach(() => {
  mock.restoreAll();
  for (const [k, v] of Object.entries(original)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
});

const decisions = QUESTIONS.map((q, i) => ({
  questionId: q.id, category: q.category, choice: i ? q.optionB.text : 'Timed Out',
  timeTaken: i ? 1.25 : q.timeLimit, timedOut: !i
}));
const payload = JSON.stringify({ decisions });
const request = (body = payload, headers = {}) => new Request('https://app.invalid/api/analyze', {
  method: 'POST', body, headers: { 'Content-Type': 'application/json', ...headers }
});
const profile = { words: ['Calm', 'Keen', 'Quick', 'Curious', 'Patient'], insight: 'You paused. You explored. You adapted.' };
const generated = (data = profile, finishReason = 'STOP') => Response.json({
  candidates: [{ finishReason, content: { parts: [{ text: JSON.stringify(data) }] } }]
});

function upstream(gemini = generated, limiter = () => Response.json({ result: 1 })) {
  return mock.method(globalThis, 'fetch', async (url, options) => {
    if (url === env.UPSTASH_REDIS_REST_URL) return limiter(options);
    assert.equal(new URL(url).hostname, 'generativelanguage.googleapis.com');
    assert.equal(options.headers['x-goog-api-key'], env.GEMINI_API_KEY);
    assert.equal(new URL(url).search, '');
    assert.ok(options.signal instanceof AbortSignal);
    return gemini();
  });
}

function diagnostics() {
  return logOutput.mock.calls.map(call => {
    assert.equal(call.arguments.length, 1);
    return JSON.parse(call.arguments[0]);
  });
}

test('complete quiz produces only the validated reflection', async () => {
  const network = upstream();
  const response = await POST(request());
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(await response.json(), { archetype: 'CALM. KEEN. QUICK. CURIOUS. PATIENT.', insight: profile.insight });
  assert.equal(network.mock.callCount(), 2);
  const logs = diagnostics();
  assert.deepEqual(logs.map(l => l.event), [
    'validation.complete', 'redis.complete', 'gemini.start', 'gemini.headers', 'endpoint.complete'
  ]);
  assert.equal(new Set(logs.map(l => l.requestId)).size, 1);
  assert.match(logs[0].requestId, /^[a-f0-9-]{36}$/);
  assert.equal(logs[3].status, 200);
  assert.equal(logs[4].status, 200);
  for (const entry of logs) {
    assert.equal(entry.component, 'analyze');
    assert.ok(Number.isInteger(entry.elapsedMs) && entry.elapsedMs >= 0 && entry.elapsedMs <= logs[4].elapsedMs);
    assert.ok(Object.keys(entry).every(k => ['component', 'requestId', 'event', 'outcome', 'status', 'elapsedMs'].includes(k)));
  }
});

test('outgoing Gemini Flash preview request specifies minimal thinking', async () => {
  const network = upstream();
  assert.equal((await POST(request())).status, 200);
  const gemini = network.mock.calls.find(({ arguments: [url] }) =>
    url === 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent');
  assert.ok(gemini, 'Expected a Gemini generateContent request');
  const { generationConfig } = JSON.parse(gemini.arguments[1].body);
  assert.deepEqual(generationConfig.thinkingConfig, { thinkingLevel: 'minimal' });
});

test('rejects malformed, incomplete, altered and out-of-order decisions before contacting services', async () => {
  const network = upstream();
  for (const first of [{ choice: 'free text' }, { questionId: 'q2' }, { category: 'unknown' },
                       { timeTaken: -1 }, { timeTaken: 9 }, { timeTaken: '8' }, { timedOut: false }]) {
    const body = JSON.stringify({ decisions: [{ ...decisions[0], ...first }, ...decisions.slice(1)] });
    assert.equal((await POST(request(body))).status, 400);
  }
  for (const body of ['{', 'null', '{}', '{"decisions":[]}', JSON.stringify({ decisions: decisions.toReversed() })]) {
    assert.equal((await POST(request(body))).status, 400);
  }
  assert.equal(network.mock.callCount(), 0);
});

test('rejects unsupported media and enforces declared and streamed byte limits', async () => {
  const network = upstream();
  assert.equal((await POST(request(payload, { 'Content-Type': 'text/plain' }))).status, 415);
  assert.equal((await POST(request(payload, { 'Content-Length': '17000' }))).status, 413);
  assert.equal((await POST(request('é'.repeat(8200), { 'Content-Length': '1' }))).status, 413);
  assert.equal(network.mock.callCount(), 0);
});

test('each missing required setting fails closed', async () => {
  const network = upstream();
  for (const k of Object.keys(env)) {
    delete process.env[k];
    const response = await POST(request());
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: 'Analysis unavailable.' });
    process.env[k] = env[k];
  }
  assert.equal(network.mock.callCount(), 0);
});

test('shared limiter denies exhausted budgets and fails closed on store errors', async () => {
  for (const [result, status] of [[{ result: [[1, 12401]] }, 429], [{ error: env.UPSTASH_REDIS_REST_TOKEN }, 503]]) {
    const network = upstream(generated, () => Response.json(result));
    const response = await POST(request());
    assert.equal(response.status, status);
    if (status === 429) assert.equal(response.headers.get('Retry-After'), '13');
    assert.equal((await response.text()).includes(env.UPSTASH_REDIS_REST_TOKEN), false);
    assert.equal(network.mock.callCount(), 1);
    network.mock.restore();
  }
});

test('provider failures, blocked or invalid output never become a profile', async () => {
  for (const gemini of [() => new Response(env.GEMINI_API_KEY, { status: 500 }),
    () => { throw new Error(env.GEMINI_API_KEY); }, () => generated(profile, 'SAFETY'),
    () => generated({ words: [], insight: '' }), () => generated({ ...profile, insight: env.GEMINI_API_KEY })]) {
    const network = upstream(gemini);
    const response = await POST(request());
    assert.equal(response.status, 502);
    assert.deepEqual(Object.keys(await response.json()), ['error']);
    network.mock.restore();
  }
});

test('client posts to the same-origin API and propagates failure', async () => {
  const network = mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/analyze');
    assert.equal(options.method, 'POST');
    assert.deepEqual(JSON.parse(options.body), { decisions });
    return new Response(null, { status: 429 });
  });
  await assert.rejects(getAIAnalysis(decisions), /rate-limited/);
  assert.equal(network.mock.callCount(), 1);
});

test('Gemini deadline returns 504 without exposing the upstream exception', async () => {
  const timeout = AbortSignal.timeout.bind(AbortSignal);
  mock.method(AbortSignal, 'timeout', ms => ms === 25_000
    ? AbortSignal.abort(new DOMException(env.GEMINI_API_KEY, 'TimeoutError'))
    : timeout(ms));
  upstream(() => { throw new DOMException(env.GEMINI_API_KEY, 'TimeoutError'); });
  const response = await POST(request());
  assert.equal(response.status, 504);
  assert.equal(diagnostics().at(-2).outcome, 'timeout_before_headers');
  assert.equal(diagnostics().at(-1).status, 504);
  assert.deepEqual(await response.json(), { error: 'Analysis unavailable.' });
});

test('daily budget defaults to 100 in the same reservation as both minute limits', async () => {
  let command;
  upstream(generated, options => {
    command = JSON.parse(options.body);
    return Response.json({ result: 1 });
  });
  assert.equal((await POST(request())).status, 200);
  assert.equal(command[0], 'EVAL');
  assert.equal(command[2], 3);
  assert.match(command[5], /^neural-decider:\{analyze\}:day:\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(command.slice(6), [5, 60, 100, 60, 60, 86400]);
});

test('exhausted daily budget blocks another client until the next UTC day', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 0, 1, 23, 59, 30) });
  process.env.GEMINI_DAILY_REQUEST_BUDGET = '1';
  const counts = new Map();
  const gemini = mock.fn(generated);
  upstream(gemini, options => {
    const [, , , , , dayKey, , , limit] = JSON.parse(options.body);
    const used = counts.get(dayKey) ?? 0;
    if (used >= limit) return Response.json({ result: [[3, 86400000]] });
    counts.set(dayKey, used + 1);
    return Response.json({ result: 1 });
  });
  assert.equal((await POST(request())).status, 200);
  const denied = await POST(request(payload, { 'x-vercel-forwarded-for': '192.0.2.7' }));
  assert.equal(denied.status, 429);
  assert.equal(denied.headers.get('Retry-After'), '30');
  assert.equal(gemini.mock.callCount(), 1);
  t.mock.timers.tick(30_000);
  assert.equal((await POST(request())).status, 200);
  assert.equal(gemini.mock.callCount(), 2);
});

test('invalid daily budget fails closed before any outbound call', async () => {
  const network = upstream();
  for (const invalid of ['', '-1', '1.5', '1e3', '9007199254740992']) {
    process.env.GEMINI_DAILY_REQUEST_BUDGET = invalid;
    assert.equal((await POST(request())).status, 503);
  }
  assert.equal(network.mock.callCount(), 0);
});

test('Gemini body timeout preserves received HTTP status and logs only safe metadata', async () => {
  const controller = new AbortController();
  const timeout = AbortSignal.timeout.bind(AbortSignal);
  mock.method(AbortSignal, 'timeout', ms => ms === 25_000 ? controller.signal : timeout(ms));
  upstream(() => ({
    status: 200, ok: true,
    async json() {
      controller.abort();
      throw new Error('private-provider-content');
    }
  }));
  const response = await POST(request(payload, {
    Authorization: 'Bearer private-authorization', 'x-request-id': 'private-participant'
  }));
  const logs = diagnostics();
  assert.equal(response.status, 504);
  assert.equal(logs.find(l => l.event === 'gemini.headers').status, 200);
  assert.equal(logs.at(-2).outcome, 'timeout_reading_body');
  assert.equal(logs.at(-1).event, 'endpoint.complete');
  for (const value of [...Object.values(env), 'private-', ...decisions.map(d => d.choice)]) {
    assert.equal(JSON.stringify(logs).includes(value), false);
  }
});

test('rejected validation and a Redis timeout identify the failing stage and total duration', async () => {
  const invalid = await POST(request('{'));
  assert.equal(invalid.status, 400);
  assert.deepEqual(diagnostics().map(l => l.event), ['validation.complete', 'endpoint.complete']);
  assert.equal(diagnostics()[0].outcome, 'invalid_request');
  logOutput.mock.resetCalls();

  const timeout = AbortSignal.timeout.bind(AbortSignal);
  mock.method(AbortSignal, 'timeout', ms => ms === 3000 ? AbortSignal.abort() : timeout(ms));
  upstream(generated, ({signal}) => { signal.throwIfAborted(); });
  assert.equal((await POST(request())).status, 503);
  assert.deepEqual(diagnostics().map(l => l.event), ['validation.complete', 'redis.complete', 'endpoint.complete']);
  assert.equal(diagnostics()[1].outcome, 'timeout');
  assert.equal(diagnostics()[2].status, 503);
});

test('Retry-After rounds up the longest exhausted window and leaves Gemini untouched', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 0, 1, 23, 59, 30) });
  for (const [blocked, expected] of [
    [[[1, 0]], 1],
    [[[2, 1]], 1],
    [[[1, 1750], [2, 18400]], 19],
    [[[1, 38400], [2, 27000], [3, 84000000]], 39],
    [[[1, 750], [2, 27000], [3, 84000000]], 30],
    [[[1, -1], [2, 12600]], 60],
    [[[2, -2]], 60],
    [[[3, -2]], 30]
  ]) {
    const network = upstream(generated, () => Response.json({ result: blocked }));
    const response = await POST(request());
    assert.equal(response.status, 429);
    assert.equal(response.headers.get('Retry-After'), String(expected));
    assert.equal(network.mock.callCount(), 1);
    network.mock.restore();
  }
});

test('malformed Redis TTL records fail closed', async () => {
  for (const blocked of [[], [[1]], [[1, null]], [[1, -3]], [[2, 1.5]], [[4, 100]], [[1, '500']]]) {
    const network = upstream(generated, () => Response.json({ result: blocked }));
    const response = await POST(request());
    assert.equal(response.status, 503);
    assert.equal(response.headers.get('Retry-After'), null);
    assert.equal(network.mock.callCount(), 1);
    network.mock.restore();
  }
});
