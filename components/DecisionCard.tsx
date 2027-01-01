import React from 'react';
import { Question } from '../types.ts';

interface DecisionCardProps {
  question: Question;
  timeLeft: number;
  onSelect: (choice: string) => void;
}

const DecisionCard: React.FC<DecisionCardProps> = ({ question, timeLeft, onSelect }) => {
  const progress = (timeLeft / question.timeLimit) * 100;

  return (
    <section className="quiz-question animate-in fade-in slide-in-from-bottom-4 duration-1000 ease-out" aria-labelledby="quiz-prompt">
      <div className="quiz-timer">
        <div className="quiz-timer-track" aria-hidden="true">
          <div className="quiz-timer-fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="quiz-time font-display" role="timer">
          Time left <span className={timeLeft < 2 ? 'text-white' : ''}>{timeLeft.toFixed(1)}s</span>
        </div>
      </div>

      <h2 id="quiz-prompt" className="quiz-prompt font-display">{question.text}</h2>

      <div className="quiz-answers">
        {[question.optionA, question.optionB].map((option, index) => (
          <button key={index} className="quiz-answer" onClick={() => onSelect(option.text)}>
            <span className="quiz-option-label font-display">{index === 0 ? 'Option alpha' : 'Option beta'}</span>
            <span className="quiz-option-text">{option.text}</span>
          </button>
        ))}
      </div>
    </section>
  );
};

export default DecisionCard;
