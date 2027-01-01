import type { UserDecision } from '../types.ts';

export class AnalysisRateLimitError extends Error {
  readonly retryAt?: number;

  constructor(header: string | null) {
    super('rate-limited');
    const seconds = Number(header);
    const deadline = Date.now() + seconds * 1000;
    if (header && /^\d+$/.test(header) && seconds > 0 && Number.isSafeInteger(deadline)) {
      this.retryAt = deadline;
    }
  }
}

export async function getAIAnalysis(decisions: UserDecision[]): Promise<{ archetype: string; insight: string }> {
  const response = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ decisions }),
    signal: AbortSignal.timeout(40_000)
  });
  if (response.status === 429) throw new AnalysisRateLimitError(response.headers.get('Retry-After'));
  if (!response.ok) throw new Error('unavailable');
  const profile = await response.json();
  if (!profile || typeof profile.archetype !== 'string' || !profile.archetype.trim() ||
      typeof profile.insight !== 'string' || !profile.insight.trim()) throw new Error('unavailable');
  return { archetype: profile.archetype, insight: profile.insight };
}
