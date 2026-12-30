import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';

// Check all budgets and reserve a slot in one atomic operation.
const reserve = `
  for i = #KEYS, 1, -1 do
    if tonumber(redis.call('GET', KEYS[i]) or '0') >= tonumber(ARGV[i]) then
      if i == 3 then return -1 end
      return 0
    end
  end
  for i = 1, #KEYS do
    if redis.call('INCR', KEYS[i]) == 1 then redis.call('EXPIRE', KEYS[i], ARGV[#KEYS + i]) end
  end
  return 1
`;

export async function analysisRetryAfter(request: Request, url: string, token: string) {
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
    signal: AbortSignal.timeout(3000)
  });
  if (!response.ok) throw new Error('Limiter unavailable');
  const { result } = await response.json();
  if (result === 1) return 0;
  if (result === 0) return 60;
  if (result === -1) return secondsUntilMidnight;
  throw new Error('Invalid limiter response');
}
