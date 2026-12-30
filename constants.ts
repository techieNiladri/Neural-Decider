
import { Category, type Question } from './types.ts';

export const QUESTIONS: Question[] = [
  // ACTION vs DELAY
  { id: 'q1', category: Category.ACTION_DELAY, text: "You have an idea. Act now or wait to refine?", optionA: { text: "Act now", trait: "Action-Oriented", radarScore: 1 }, optionB: { text: "Wait to refine", trait: "Cautious", radarScore: 0 }, timeLimit: 8 },
  { id: 'q2', category: Category.ACTION_DELAY, text: "Message needs a reply. Respond immediately or later?", optionA: { text: "Reply now", trait: "Action-Oriented", radarScore: 1 }, optionB: { text: "Reply later", trait: "Hesitant", radarScore: 0 }, timeLimit: 6 },
  { id: 'q3', category: Category.ACTION_DELAY, text: "Small mistake noticed. Fix it now or ignore it?", optionA: { text: "Fix now", trait: "Action-Oriented", radarScore: 1 }, optionB: { text: "Ignore", trait: "Delay-Prone", radarScore: 0 }, timeLimit: 7 },
  { id: 'q4', category: Category.ACTION_DELAY, text: "A door is closing. Run for it or wait for the next?", optionA: { text: "Run for it", trait: "Action-Oriented", radarScore: 1 }, optionB: { text: "Wait", trait: "Patient", radarScore: 0 }, timeLimit: 5 },
  { id: 'q5', category: Category.ACTION_DELAY, text: "New task arrives. Start immediately or schedule it?", optionA: { text: "Start now", trait: "Impulsive", radarScore: 1 }, optionB: { text: "Schedule", trait: "Planner", radarScore: 0 }, timeLimit: 6 },

  // COMFORT vs GROWTH
  { id: 'q6', category: Category.COMFORT_GROWTH, text: "Stay comfortable or try something uncertain?", optionA: { text: "Stay comfortable", trait: "Stability", radarScore: 0 }, optionB: { text: "Try uncertain", trait: "Growth", radarScore: 1 }, timeLimit: 8 },
  { id: 'q7', category: Category.COMFORT_GROWTH, text: "Repeat what works or experiment?", optionA: { text: "Repeat", trait: "Stability", radarScore: 0 }, optionB: { text: "Experiment", trait: "Growth", radarScore: 1 }, timeLimit: 7 },
  { id: 'q8', category: Category.COMFORT_GROWTH, text: "Master one skill or be a novice in three?", optionA: { text: "Master one", trait: "Specialist", radarScore: 'unscored' }, optionB: { text: "Novice in three", trait: "Generalist", radarScore: 'unscored' }, timeLimit: 8 },
  { id: 'q9', category: Category.COMFORT_GROWTH, text: "Predictable routine or unexpected adventure?", optionA: { text: "Routine", trait: "Stability", radarScore: 0 }, optionB: { text: "Adventure", trait: "Growth", radarScore: 1 }, timeLimit: 7 },
  { id: 'q10', category: Category.COMFORT_GROWTH, text: "Safety in numbers or go it alone?", optionA: { text: "Numbers", trait: "Safety", radarScore: 0 }, optionB: { text: "Alone", trait: "Growth", radarScore: 1 }, timeLimit: 6 },

  // CONTROL vs TRUST
  { id: 'q11', category: Category.CONTROL_TRUST, text: "Do it yourself or delegate?", optionA: { text: "Do it myself", trait: "Perfectionist", radarScore: 1 }, optionB: { text: "Delegate", trait: "Adaptive", radarScore: 0 }, timeLimit: 8 },
  { id: 'q12', category: Category.CONTROL_TRUST, text: "Plan everything or adapt as you go?", optionA: { text: "Plan", trait: "Control", radarScore: 1 }, optionB: { text: "Adapt", trait: "Adaptive", radarScore: 0 }, timeLimit: 6 },
  { id: 'q13', category: Category.CONTROL_TRUST, text: "Micromanage the details or trust the process?", optionA: { text: "Micromanage", trait: "Control", radarScore: 1 }, optionB: { text: "Trust", trait: "Adaptive", radarScore: 0 }, timeLimit: 7 },
  { id: 'q14', category: Category.CONTROL_TRUST, text: "Follow the manual or find your own way?", optionA: { text: "Manual", trait: "Control", radarScore: 'unscored' }, optionB: { text: "Own way", trait: "Instinct", radarScore: 'unscored' }, timeLimit: 7 },
  { id: 'q15', category: Category.CONTROL_TRUST, text: "Own the failure or share the credit?", optionA: { text: "Own failure", trait: "Extreme Control", radarScore: 'unscored' }, optionB: { text: "Share credit", trait: "Collaborative", radarScore: 'unscored' }, timeLimit: 8 },

  // PRESSURE RESPONSE
  { id: 'q16', category: Category.PRESSURE_RESPONSE, text: "Time is running out. Choose.", optionA: { text: "Quickly", trait: "Calm", radarScore: 'timed' }, optionB: { text: "Freeze", trait: "Panic", radarScore: 'timed' }, timeLimit: 5 },
  { id: 'q17', category: Category.PRESSURE_RESPONSE, text: "Incoming deadline. Rush or stay methodical?", optionA: { text: "Rush", trait: "Hustle", radarScore: 'timed' }, optionB: { text: "Methodical", trait: "Stable", radarScore: 'timed' }, timeLimit: 5 },
  { id: 'q18', category: Category.PRESSURE_RESPONSE, text: "Crisis occurs. Lead or follow instructions?", optionA: { text: "Lead", trait: "Assertive", radarScore: 'timed' }, optionB: { text: "Follow", trait: "Reliable", radarScore: 'timed' }, timeLimit: 6 },
  { id: 'q19', category: Category.PRESSURE_RESPONSE, text: "The alarm sounds. Evacuate or verify?", optionA: { text: "Evacuate", trait: "Instinct", radarScore: 'timed' }, optionB: { text: "Verify", trait: "Analytical", radarScore: 'timed' }, timeLimit: 5 },
  { id: 'q20', category: Category.PRESSURE_RESPONSE, text: "A sudden split path. Left or Right?", optionA: { text: "Left", trait: "Intuitive", radarScore: 'timed' }, optionB: { text: "Right", trait: "Intuitive", radarScore: 'timed' }, timeLimit: 4 },

  // LOGIC vs INTUITION
  { id: 'q21', category: Category.LOGIC_INTUITION, text: "Trust the data or trust your gut?", optionA: { text: "Data", trait: "Logical", radarScore: 0 }, optionB: { text: "Gut", trait: "Intuitive", radarScore: 1 }, timeLimit: 8 },
  { id: 'q22', category: Category.LOGIC_INTUITION, text: "Analyze the pros/cons or feel the 'vibe'?", optionA: { text: "Analyze", trait: "Logical", radarScore: 0 }, optionB: { text: "Vibe", trait: "Intuitive", radarScore: 1 }, timeLimit: 7 },
  { id: 'q23', category: Category.LOGIC_INTUITION, text: "A mystery gift. Open it or research it?", optionA: { text: "Open it", trait: "Intuitive", radarScore: 1 }, optionB: { text: "Research", trait: "Logical", radarScore: 0 }, timeLimit: 6 },
  { id: 'q24', category: Category.LOGIC_INTUITION, text: "Pick a color. Sharp Blue or Deep Red?", optionA: { text: "Sharp Blue", trait: "Logical", radarScore: 'unscored' }, optionB: { text: "Deep Red", trait: "Emotional", radarScore: 'unscored' }, timeLimit: 5 },
  { id: 'q25', category: Category.LOGIC_INTUITION, text: "The final step. Double-check or Submit?", optionA: { text: "Double-check", trait: "Logical", radarScore: 'unscored' }, optionB: { text: "Submit", trait: "Decisive", radarScore: 'unscored' }, timeLimit: 7 }
];
