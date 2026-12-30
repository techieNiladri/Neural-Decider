import { randomUUID } from 'node:crypto';
import { QUESTIONS } from '../constants.ts';
import { analysisRetryAfter } from '../server/rate-limit.ts';
import type { UserDecision } from '../types.ts';

const maxBytes = 16 * 1024;
const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent';

function failure(status: number, error: string, headers: Record<string, string> = {}) {
  return Response.json({ error }, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

async function readDecisions(request: Request): Promise<UserDecision[] | Response> {
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json')
    return failure(415, 'Expected application/json.');
  if (Number(request.headers.get('content-length')) > maxBytes) return failure(413, 'Request too large.');
  const reader = request.body?.getReader();
  if (!reader) return failure(400, 'Missing decisions.');
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  const deadline = AbortSignal.timeout(5000);
  const cancel = () => { void reader.cancel().catch(() => {}); };
  deadline.addEventListener('abort', cancel, { once: true });
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (deadline.aborted) return failure(408, 'Request timed out.');
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        cancel();
        return failure(413, 'Request too large.');
      }
      chunks.push(value);
    }
    const { decisions } = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!Array.isArray(decisions) || decisions.length !== QUESTIONS.length ||
        !QUESTIONS.every((q, i) => {
          const d = decisions[i];
          return d?.questionId === q.id && d.category === q.category &&
            Number.isFinite(d.timeTaken) && d.timeTaken >= 0 && d.timeTaken <= q.timeLimit &&
            ((d.timedOut === true && d.choice === 'Timed Out' && d.timeTaken === q.timeLimit) ||
             (d.timedOut === false && [q.optionA.text, q.optionB.text].includes(d.choice)));
        })) return failure(400, 'Invalid decisions.');
    return decisions;
  } catch {
    return failure(400, 'Invalid request body.');
  } finally {
    deadline.removeEventListener('abort', cancel);
    reader.releaseLock();
  }
}

type DiagnosticEvent = 'validation.complete' | 'redis.complete' | 'gemini.start' |
  'gemini.headers' | 'gemini.failure' | 'configuration.failure' | 'endpoint.complete';

type Outcome = 'ok' | 'invalid_request' | 'timeout' | 'rate_limited' | 'unavailable' |
  'missing_configuration' | 'http_error' | 'incomplete' | 'invalid_response' |
  'network_error' | 'timeout_before_headers' | 'timeout_reading_body' | 'internal_error';

type Log = (event: DiagnosticEvent, start: number, outcome?: Outcome, status?: number) => void;

export async function POST(request: Request) {
  const start = performance.now();
  const requestId = randomUUID();
  const log: Log = (event, since, outcome, status) => {
    console.info(JSON.stringify({ component: 'analyze', requestId, event, outcome, status,
      elapsedMs: Math.round(performance.now() - since) }));
  };
  try {
    const response = await analyze(request, log);
    log('endpoint.complete', start, undefined, response.status);
    return response;
  } catch {
    log('endpoint.complete', start, 'internal_error', 500);
    return failure(500, 'Analysis unavailable.');
  }
}

async function analyze(request: Request, log: Log) {
  const validationStart = performance.now();
  const decisions = await readDecisions(request);
  if (decisions instanceof Response) {
    log('validation.complete', validationStart, decisions.status === 408 ? 'timeout' : 'invalid_request', decisions.status);
    return decisions;
  }
  log('validation.complete', validationStart, 'ok');
  const { GEMINI_API_KEY: key, UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token } = process.env;
  if (!key?.trim() || !url?.trim() || !token?.trim()) {
    log('configuration.failure', validationStart, 'missing_configuration', 503);
    return failure(503, 'Analysis unavailable.');
  }
  const redisStart = performance.now();
  const redisDeadline = AbortSignal.timeout(3000);
  try {
    const retryAfter = await analysisRetryAfter(request, url, token, redisDeadline);
    log('redis.complete', redisStart, retryAfter ? 'rate_limited' : 'ok');
    if (retryAfter) return failure(429, 'Too many requests.', { 'Retry-After': String(retryAfter) });
  } catch {
    log('redis.complete', redisStart, redisDeadline.aborted ? 'timeout' : 'unavailable');
    return failure(503, 'Analysis unavailable.');
  }

  const summary = decisions.map(d => `${d.category}: ${d.choice}, ${d.timeTaken.toFixed(2)}s, timeout=${d.timedOut}`).join('\n');
  const geminiStart = performance.now();
  const deadline = AbortSignal.timeout(25_000);
  let receivedHeaders = false;
  function geminiFailure(status: number, outcome: Outcome, message: string) {
    log('gemini.failure', geminiStart, outcome, status);
    return failure(status, message);
  }
  log('gemini.start', geminiStart);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      signal: deadline,
      body: JSON.stringify({
        contents: [{ parts: [{ text: 'Reflect on these rapid decisions. Give five distinct single-word descriptors of these choices and a three-sentence reflection grounded in the responses. Avoid personality or diagnostic claims.\n' + summary }] }],
        generationConfig: {
          thinkingConfig: { thinkingLevel: 'minimal' },
          temperature: 0.8, topP: 0.9, maxOutputTokens: 2048, responseMimeType: 'application/json',
          responseSchema: { type: 'OBJECT', required: ['words', 'insight'], properties: {
            words: { type: 'ARRAY', items: { type: 'STRING' }, minItems: 5, maxItems: 5 },
            insight: { type: 'STRING' }
          } }
        }
      })
    });
    receivedHeaders = true;
    log('gemini.headers', geminiStart, undefined, response.status);
    if (!response.ok) return geminiFailure(response.status === 429 ? 503 : 502, 'http_error', 'Analysis unavailable.');
    const candidate = (await response.json()).candidates?.[0];
    if (candidate?.finishReason !== 'STOP') return geminiFailure(502, 'incomplete', 'Incomplete analysis.');
    const output = candidate.content.parts.filter((part: { thought?: boolean }) => !part.thought)
      .map((part: { text?: string }) => part.text).join('');
    const { words, insight } = JSON.parse(output);
    if (!Array.isArray(words) || words.length !== 5 ||
        !words.every(w => typeof w === 'string' && /^[a-z][a-z-]{0,39}$/i.test(w)) ||
        new Set(words.map(w => w.toUpperCase())).size !== 5 ||
        typeof insight !== 'string' || !insight.trim() || insight.length > 3000) return geminiFailure(502, 'invalid_response', 'Invalid analysis.');
    const profile = { archetype: words.join('. ').toUpperCase() + '.', insight: insight.trim() };
    if ([key, token].some(secret => profile.archetype.includes(secret) || profile.insight.includes(secret)))
      return geminiFailure(502, 'invalid_response', 'Invalid analysis.');
    return Response.json(profile,
      { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    if (deadline.aborted) {
      return geminiFailure(504, receivedHeaders ? 'timeout_reading_body' : 'timeout_before_headers', 'Analysis unavailable.');
    }
    return geminiFailure(502, receivedHeaders ? 'invalid_response' : 'network_error', 'Analysis unavailable.');
  }
}
