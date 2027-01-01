import type { AnalysisResult, UserDecision } from '../types.ts';
import { AnalysisRateLimitError, getAIAnalysis } from './geminiService.ts';
import { calculateRadarScores } from './radarScores.ts';

export async function buildAnalysisResult(userName: string, decisions: UserDecision[]): Promise<AnalysisResult> {
  const result: AnalysisResult = {
    userName: userName || 'Participant',
    title: 'Decision reflection',
    description: 'Based on your real-time responses.',
    scores: calculateRadarScores(decisions)
  };
  try {
    const profile = await getAIAnalysis(decisions);
    result.fiveWordProfile = profile.archetype;
    result.geminiProfile = profile.insight;
  } catch (error) {
    if (error instanceof AnalysisRateLimitError) {
      result.analysisError = 'The AI reflection request limit was reached. Your quiz scores are available.';
      result.retryAt = error.retryAt;
      if (error.retryAt === undefined) result.analysisError += ' Please try again later.';
    } else {
      result.analysisError = 'The AI reflection is unavailable. You can still view your decision scores.';
    }
  }
  return result;
}
