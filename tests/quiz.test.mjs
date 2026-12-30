import assert from 'node:assert/strict';
import { test, mock } from 'node:test';
import { QUESTIONS } from '../constants.ts';
import { startQuiz } from '../services/quiz.ts';
import { getAIAnalysis } from '../services/geminiService.ts';

function quiz() {
  const turns = [];
  const finish = mock.fn();
  let time = 0;
  startQuiz(turn => turns.push(turn), finish, () => time);
  return { turns, finish, advance(ms) { time += ms; } };
}

test('rapid submissions send one complete analysis request while Gemini is pending', async t => {
  const { promise, resolve } = Promise.withResolvers();
  const network = t.mock.method(globalThis, 'fetch', () => promise);
  const turns = [];
  let analysis;
  startQuiz(turn => turns.push(turn), decisions => { analysis = getAIAnalysis(decisions); }, () => 0);

  for (const [index, question] of QUESTIONS.entries()) {
    const turn = turns[index];
    turn.submit(question.optionA.text);
    turn.submit(question.optionB.text);
  }
  for (const turn of turns) turn.submit();

  assert.equal(network.mock.callCount(), 1);
  const [url, options] = network.mock.calls[0].arguments;
  assert.equal(url, '/api/analyze');
  assert.equal(options.method, 'POST');
  const body = JSON.parse(options.body);
  assert.deepEqual(Object.keys(body), ['decisions']);
  assert.deepEqual(body.decisions.map(d => d.questionId),
    Array.from({ length: 25 }, (_, i) => 'q' + (i + 1)));
  // Exact object equality also rejects participant names or other extra fields in each entry.
  assert.deepEqual(body.decisions, QUESTIONS.map(q => ({
    questionId: q.id, category: q.category, choice: q.optionA.text, timeTaken: 0, timedOut: false
  })));
  resolve(Response.json({ archetype: 'Quick choices', insight: 'You answered immediately.' }));
  await analysis;
});

test('two clicks and a queued timeout can settle a question only once', () => {
  const { turns, advance, finish } = quiz();
  const first = turns[0];
  advance(250);
  first.submit(QUESTIONS[0].optionA.text);
  first.submit(QUESTIONS[0].optionB.text);
  advance(QUESTIONS[0].timeLimit * 1000);
  first.submit();
  assert.deepEqual(turns.map(turn => turn.index), [0, 1]);
  for (let i = 1; i < QUESTIONS.length; i++) turns[i].submit(QUESTIONS[i].optionA.text);
  assert.equal(finish.mock.callCount(), 1);
  const [recorded] = finish.mock.calls[0].arguments;
  assert.deepEqual(recorded.map(d => d.questionId), QUESTIONS.map(q => q.id));
  assert.equal(recorded[0].choice, QUESTIONS[0].optionA.text);
  assert.equal(recorded[0].timeTaken, 0.25);
});

for (const firstEvent of ['click', 'timeout']) {
  test(`final-question ${firstEvent} at the deadline triggers exactly one analysis`, () => {
    const { turns, advance, finish } = quiz();
    for (let i = 0; i < QUESTIONS.length - 1; i++) turns[i].submit(QUESTIONS[i].optionA.text);
    const last = turns.at(-1);
    const q = QUESTIONS.at(-1);
    last.submit(); // Early timer tick.
    assert.equal(finish.mock.callCount(), 0);
    advance(q.timeLimit * 1000);
    last.submit(firstEvent === 'click' ? q.optionA.text : undefined);
    last.submit(q.optionB.text);
    last.submit();
    assert.equal(finish.mock.callCount(), 1);
    const [recorded] = finish.mock.calls[0].arguments;
    assert.equal(recorded.length, QUESTIONS.length);
    assert.deepEqual(recorded.at(-1), { questionId: q.id, category: q.category,
      timeTaken: q.timeLimit, timedOut: true, choice: 'Timed Out' });
  });
}
