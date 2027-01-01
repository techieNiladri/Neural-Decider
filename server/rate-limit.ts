import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';

// Check all budgets and reserve a slot in one atomic operation.
const reserve = `
  local blocked = {}
  for i = 1, #KEYS do
    if tonumber(redis.call('GET', KEYS[i]) or '0') >= tonumber(ARGV[i]) then
      local ttl = redis.call('PTTL', KEYS[i])
      if ttl == -1 then
        redis.call('EXPIRE', KEYS[i], ARGV[#KEYS + i])
        ttl = redis.call('PTTL', KEYS[i])
      end
      table.insert(blocked, {i, ttl})
    end
  end
  if #blocked > 0 then return blocked end
  for i = 1, #KEYS do
    if redis.call('INCR', KEYS[i]) == 1 then redis.call('EXPIRE', KEYS[i], ARGV[#KEYS + i]) end
  end
  return 1
`;

export async function analysisRetryAfter(request: Request, url: string, token: string, signal: AbortSignal) {
  if (new URL(url).protocol !== 'https:') throw new Error('Invalid limiter configuration');
  const address = request.headers.get('x-vercel-forwarded-for')?.trim();
  // Requests without an identifiable Vercel client share a single budget.
  const client = address && isIP(address) ? address : 'unknown';
  const id = createHmac('sha256', token).update(client).digest('hex');
  const prefix = 'neural-decider:{analyze}:';
  const setting = process.env.GEMINI_DAILY_REQUEST_BUDGET ?? '100';
  const dailyBudget = Number(setting);
  if (!/^\d+$/.test(setting) || !Number.isSafeInteger(dailyBudget))
    throw new Error('Invalid daily budget');
  const now = new Date();
  const day = now.toISOString().slice(0, 10);
  const secondsUntilMidnight = 86400 - Math.floor(now.getTime() / 1000) % 86400;
  const response = await fetch(url, {
    method: 'POST',
    redirect: 'error',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(['EVAL', reserve, 3, prefix + id, prefix + 'global', prefix + 'day:' + day,
      5, 60, dailyBudget, 60, 60, 86400]),
    signal
  });
  if (!response.ok) throw new Error('Limiter unavailable');
  const { result } = await response.json();
  if (result === 1) return 0;
  if (!Array.isArray(result) || !result.length) throw new Error('Invalid limiter response');
  let wait = 1;
  for (const entry of result) {
    if (!Array.isArray(entry) || entry.length !== 2) throw new Error('Invalid limiter response');
    const [bucket, ttlMs] = entry;
    if (![1, 2, 3].includes(bucket) || !Number.isSafeInteger(ttlMs) || ttlMs < -2)
      throw new Error('Invalid limiter response');
    // A date-keyed daily budget rolls over at midnight even if the old key lives longer.
    // A missing key can also be exhausted when the configured daily budget is zero.
    const seconds = bucket === 3 ? secondsUntilMidnight : ttlMs < 0 ? 60 : Math.ceil(ttlMs / 1000);
    wait = Math.max(wait, seconds);
  }
  return wait;
}
