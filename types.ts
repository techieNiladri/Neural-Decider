
export const Category = {
  ACTION_DELAY: 'Action vs Delay',
  COMFORT_GROWTH: 'Comfort vs Growth',
  CONTROL_TRUST: 'Control vs Trust',
  PRESSURE_RESPONSE: 'Pressure Response',
  LOGIC_INTUITION: 'Logic vs Intuition'
} as const;

export type Category = typeof Category[keyof typeof Category];

export interface Choice {
  text: string;
  trait: string;
  radarScore: 0 | 1 | 'timed' | 'unscored';
}

export interface Question {
  id: string;
  category: Category;
  text: string;
  optionA: Choice;
  optionB: Choice;
  timeLimit: number;
}

export interface UserDecision {
  questionId: string;
  choice: string;
  timeTaken: number;
  category: Category;
  timedOut: boolean;
}

export interface AnalysisResult {
  userName: string;
  fiveWordProfile?: string;
  title: string;
  description: string;
  scores: {
    name: string;
    value: number;
    fullMark: number;
  }[];
  analysisError?: string;
  retryAt?: number;
  geminiProfile?: string;
}
