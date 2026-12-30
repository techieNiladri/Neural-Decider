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

export async function POST(request: Request) {
  const decisions = await readDecisions(request);
  if (decisions instanceof Response) return decisions;
  const { GEMINI_API_KEY: key, UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token } = process.env;
  if (!key?.trim() || !url?.trim() || !token?.trim()) return failure(503, 'Analysis unavailable.');
  try {
    const retryAfter = await analysisRetryAfter(request, url, token);
    if (retryAfter) return failure(429, 'Too many requests.', { 'Retry-After': String(retryAfter) });
  } catch {
    return failure(503, 'Analysis unavailable.');
  }

  const summary = decisions.map(d => `${d.category}: ${d.choice}, ${d.timeTaken.toFixed(2)}s, timeout=${d.timedOut}`).join('\n');
  const deadline = AbortSignal.timeout(25_000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      signal: deadline,
      body: JSON.stringify({
        contents: [{ parts: [{ text: 'Reflect on these rapid decisions. Give five distinct single-word descriptors of these choices and a three-sentence reflection grounded in the responses. Avoid personality or diagnostic claims.\n' + summary }] }],
        generationConfig: {
          temperature: 0.8, topP: 0.9, maxOutputTokens: 2048, responseMimeType: 'application/json',
          responseSchema: { type: 'OBJECT', required: ['words', 'insight'], properties: {
            words: { type: 'ARRAY', items: { type: 'STRING' }, minItems: 5, maxItems: 5 },
            insight: { type: 'STRING' }
          } }
        }
      })
    });
    if (!response.ok) return failure(response.status === 429 ? 503 : 502, 'Analysis unavailable.');
    const candidate = (await response.json()).candidates?.[0];
    if (candidate?.finishReason !== 'STOP') return failure(502, 'Incomplete analysis.');
    const output = candidate.content.parts.filter((part: { thought?: boolean }) => !part.thought)
      .map((part: { text?: string }) => part.text).join('');
    const { words, insight } = JSON.parse(output);
    if (!Array.isArray(words) || words.length !== 5 ||
        !words.every(w => typeof w === 'string' && /^[a-z][a-z-]{0,39}$/i.test(w)) ||
        new Set(words.map(w => w.toUpperCase())).size !== 5 ||
        typeof insight !== 'string' || !insight.trim() || insight.length > 3000) return failure(502, 'Invalid analysis.');
    const profile = { archetype: words.join('. ').toUpperCase() + '.', insight: insight.trim() };
    if ([key, token].some(secret => profile.archetype.includes(secret) || profile.insight.includes(secret)))
      return failure(502, 'Invalid analysis.');
    return Response.json(profile,
      { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return failure(deadline.aborted ? 504 : 502, 'Analysis unavailable.');
  }
}
