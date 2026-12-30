import assert from 'node:assert/strict';
import { test } from 'node:test';
import { QUESTIONS } from '../constants.ts';
import { calculateRadarScores } from '../services/radarScores.ts';

const axes = ['Action', 'Risk', 'Control', 'Speed', 'Intuition'];

// Five blocks in quiz order. A/B select a displayed option and T lets the timer expire.
function answers(blocks, pressureTimes = [3, 3, 3, 3, 3]) {
  const selections = blocks.join('');
  assert.match(selections, /^[ABT]{25}$/);
  return QUESTIONS.map((q, i) => {
    const selection = selections[i];
    const timedOut = selection === 'T';
    const seconds = i >= 15 && i < 20 ? pressureTimes[i - 15] : 1;
    return {
      questionId: q.id,
      category: q.category,
      choice: timedOut ? 'Timed Out' : (selection === 'A' ? q.optionA : q.optionB).text,
      timeTaken: timedOut ? q.timeLimit : seconds,
      timedOut
    };
  });
}

function check(decisions, expected) {
  assert.deepEqual(calculateRadarScores(decisions), axes.map((name, i) => ({
    name, value: expected[i], fullMark: 100
  })));
}

test('completed quiz can score zero on every axis', () => {
  check(answers(['BBBBB', 'AAAAA', 'BBBBB', 'AAAAA', 'AABAA']), [0, 0, 0, 0, 0]);
});

test('maximum attainable with the 25 displayed questions', () => {
  // All eligible answers earn a point: 5 Action, 4 Risk, 3 Control, 5 Speed, 3 Intuition.
  check(answers(['AAAAA', 'BBBBB', 'AAAAA', 'BBBBB', 'BBABB'], [1, 1, 1, 1, 1]),
    [100, 100, 100, 100, 100]);
});

test('mixed choices, strict speed threshold and timeout denominators', () => {
  // Hits: q1; q6/q9/q10; q11/q12; q16/q19; q22.
  check(answers(['ABTBB', 'BATBB', 'AABAT', 'ABBAT', 'ABBBB'], [2.499, 2.5, 2.501, 0, 5]),
    [20, 75, 200 / 3, 40, 100 / 3]);
});

test('all 25 timeouts produce zero on every axis', () => {
  check(answers(Array(5).fill('TTTTT')), [0, 0, 0, 0, 0]);
});

test('a category with no observations defaults to 50', () => {
  check([], [50, 50, 50, 50, 50]);
});

test('ambiguous choices and their timeouts have no effect on either side of the fraction', () => {
  for (const choice of ['A', 'B', 'T']) {
    const decisions = answers(['ABTBB', 'BATBB', 'AABAT', 'ABBAT', 'ABBBB']);
    for (const number of [8, 14, 15, 24, 25]) {
      const q = QUESTIONS[number - 1];
      decisions[number - 1] = { questionId: q.id, category: q.category,
        choice: choice === 'T' ? 'Timed Out' : (choice === 'A' ? q.optionA : q.optionB).text,
        timedOut: choice === 'T', timeTaken: choice === 'T' ? q.timeLimit : 1 };
    }
    check(decisions, [20, 75, 200 / 3, 0, 100 / 3]);
  }
});

test('one timeout on each axis costs one eligible point, including on Speed', () => {
  check(answers(['TAAAA', 'TBBBB', 'TAAAA', 'TBBBB', 'TBABB'], [5, 1, 1, 1, 1]),
    [80, 75, 200 / 3, 80, 200 / 3]);
});
