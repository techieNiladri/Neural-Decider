import { QUESTIONS } from '../constants.ts';
import { Category, type UserDecision } from '../types.ts';

const axes = {
  [Category.ACTION_DELAY]: 'Action',
  [Category.COMFORT_GROWTH]: 'Risk',
  [Category.CONTROL_TRUST]: 'Control',
  [Category.PRESSURE_RESPONSE]: 'Speed',
  [Category.LOGIC_INTUITION]: 'Intuition'
};

export function calculateRadarScores(decisions: UserDecision[]) {
  const responses = new Map(decisions.map(d => [d.questionId, d]));
  const totals = new Map(Object.values(axes).map(name => [name, { points: 0, count: 0 }]));

  for (const question of QUESTIONS) {
    const response = responses.get(question.id);
    const { optionA, optionB } = question;
    if (!response || (optionA.radarScore === 'unscored' && optionB.radarScore === 'unscored')) continue;

    const total = totals.get(axes[question.category])!;
    total.count++;
    if (response.timedOut) continue;

    const option = [optionA, optionB].find(o => o.text === response.choice);
    if (option?.radarScore === 1 || (option?.radarScore === 'timed' && response.timeTaken < 2.5)) {
      total.points++;
    }
  }

  return Array.from(totals, ([name, { points, count }]) => ({
    name, value: count ? 100 * points / count : 50, fullMark: 100
  }));
}
