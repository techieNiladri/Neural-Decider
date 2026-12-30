import type { UserDecision } from '../types.ts';

export async function getAIAnalysis(decisions: UserDecision[]): Promise<{ archetype: string; insight: string }> {
  const response = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ decisions }),
    signal: AbortSignal.timeout(40_000)
  });
  if (!response.ok) throw new Error(response.status === 429 ? 'rate-limited' : 'unavailable');
  const profile = await response.json();
  if (!profile || typeof profile.archetype !== 'string' || !profile.archetype.trim() ||
      typeof profile.insight !== 'string' || !profile.insight.trim()) throw new Error('unavailable');
  return { archetype: profile.archetype, insight: profile.insight };
}
