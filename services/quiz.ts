import { QUESTIONS } from '../constants.ts';
import type { UserDecision } from '../types.ts';

export interface QuizTurn {
  index: number;
  remaining: () => number;
  submit: (choice?: string) => void;
}

export function startQuiz(
  showQuestion: (turn: QuizTurn) => void,
  finish: (decisions: UserDecision[]) => void,
  now = () => performance.now()
) {
  const decisions: UserDecision[] = [];

  function openQuestion(index: number) {
    const question = QUESTIONS[index];
    const deadline = now() + question.timeLimit * 1000;
    let settled = false;
    const remaining = () => settled ? 0 : Math.max(0, (deadline - now()) / 1000);

    function submit(choice?: string) {
      if (settled) return;
      const secondsLeft = remaining();
      if (choice === undefined && secondsLeft > 0) return;
      // Claim this turn before advancing or starting any asynchronous work.
      settled = true;
      const timedOut = secondsLeft === 0;
      decisions.push({
        questionId: question.id, category: question.category,
        choice: timedOut ? 'Timed Out' : choice,
        timeTaken: question.timeLimit - secondsLeft, timedOut
      });
      if (decisions.length === QUESTIONS.length) finish(decisions);
      else openQuestion(index + 1);
    }

    showQuestion({ index, remaining, submit });
  }

  openQuestion(0);
}
