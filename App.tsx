
import React, { useState, useEffect, useRef } from 'react';
import { QUESTIONS } from './constants.ts';
import { type UserDecision, type AnalysisResult } from './types.ts';
import { calculateRadarScores } from './services/radarScores.ts';
import DecisionCard from './components/DecisionCard.tsx';
import AnalysisView from './components/AnalysisView.tsx';
import { getAIAnalysis } from './services/geminiService.ts';
import { startQuiz, type QuizTurn } from './services/quiz.ts';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<'START' | 'NAME_ENTRY' | 'PLAYING' | 'ANALYZING' | 'RESULT'>('START');
  const [userName, setUserName] = useState('');
  const [turn, setTurn] = useState<QuizTurn | null>(null);
  const quizStarted = useRef(false);
  const currentIndex = turn?.index ?? 0;
  const [timeLeft, setTimeLeft] = useState(8);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  
  const currentQuestion = QUESTIONS[currentIndex];

  const processAnalysis = async (allDecisions: UserDecision[]) => {
    setGameState('ANALYZING');
    
    const finalScores = calculateRadarScores(allDecisions);

    let profile: Awaited<ReturnType<typeof getAIAnalysis>> | undefined;
    let analysisError: string | undefined;
    try {
      profile = await getAIAnalysis(allDecisions);
    } catch (error) {
      analysisError = error instanceof Error && error.message === 'rate-limited'
        ? 'Too many analysis requests. Please try again later.'
        : 'The AI reflection is unavailable. You can still view your decision scores.';
    }

    setAnalysisResult({
      userName: userName || "Participant",
      fiveWordProfile: profile?.archetype,
      title: "Decision reflection",
      description: "Based on your real-time responses.",
      scores: finalScores,
      geminiProfile: profile?.insight,
      analysisError
    });
    setGameState('RESULT');
  };

  useEffect(() => {
    if (gameState !== 'PLAYING' || !turn) return;
    const timer = setInterval(() => {
      const remaining = turn.remaining();
      if (remaining === 0) turn.submit();
      else setTimeLeft(remaining);
    }, 100);
    return () => clearInterval(timer);
  }, [gameState, turn]);

  const startNameEntry = () => setGameState('NAME_ENTRY');
  
  const startTest = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!userName.trim() || quizStarted.current) return;
    quizStarted.current = true;
    startQuiz(nextTurn => {
      setTurn(nextTurn);
      setTimeLeft(QUESTIONS[nextTurn.index].timeLimit);
    }, processAnalysis);
    setGameState('PLAYING');
  };

  return (
    <div className={`min-h-screen flex flex-col items-center justify-center relative transition-all duration-[2000ms] ease-in-out overflow-hidden bg-ethereal`}>
      <div className="absolute inset-0 pointer-events-none -z-10">
        <div className="absolute top-[10%] left-[10%] w-[80%] h-[80%] bg-[radial-gradient(circle_at_center,rgba(79,70,229,0.05)_0%,transparent_70%)] bg-glow-soft" />
      </div>
      
      {gameState === 'START' && (
        <div className="text-center px-6 animate-in fade-in zoom-in duration-[1500ms] z-10">
          <div className="mb-12 flex justify-center">
            <div className="relative">
               <div className="w-32 h-32 rounded-full border border-white/10 flex items-center justify-center relative">
                 <div className="absolute inset-0 flex items-center justify-center">
                   <div className="w-[1.5px] h-24 animate-[spin_20s_linear_infinite] flex flex-col items-center">
                     <div className="w-full h-1/2 bg-white/40 rounded-full" />
                     <div className="w-full h-1/2" />
                   </div>
                 </div>
                 <div className="w-1.5 h-1.5 bg-white/20 rounded-full z-10" />
               </div>
               <div className="absolute inset-0 rounded-full border border-white/5 scale-125 opacity-20" />
            </div>
          </div>
          <h1 className="text-6xl md:text-9xl font-display font-bold tracking-tighter mb-8 text-white leading-none">
            NEURAL<br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-slate-200 via-white to-slate-400">DECIDER</span>
          </h1>
          <p className="text-xl md:text-2xl font-light text-slate-400 mb-20 max-w-xl mx-auto italic tracking-[0.15em] uppercase opacity-60">
            Explore how you choose under time pressure.
          </p>
          <button
            onClick={startNameEntry}
            className="group relative px-20 py-7 bg-white text-slate-950 rounded-full font-display font-bold text-xl tracking-[0.3em] transition-all duration-500 hover:scale-[1.02] active:scale-95 shadow-[0_0_80px_rgba(255,255,255,0.05)] overflow-hidden"
          >
            <span className="relative z-10 uppercase">GET STARTED</span>
            <div className="absolute inset-0 bg-slate-200 opacity-0 group-hover:opacity-20 transition-opacity" />
          </button>
        </div>
      )}

      {gameState === 'NAME_ENTRY' && (
        <div className="text-center w-full max-w-2xl px-8 animate-in fade-in slide-in-from-bottom-12 duration-1000">
          <h2 className="text-slate-500 font-display font-bold tracking-[0.6em] uppercase text-[10px] mb-12 opacity-40">Your display name</h2>
          <form onSubmit={startTest} className="space-y-16">
            <div className="relative max-w-lg mx-auto">
              <input 
                autoFocus
                type="text" 
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="TYPE NAME..."
                className="w-full bg-transparent border-b-2 border-white/10 py-6 text-3xl md:text-5xl text-center font-display font-bold text-white placeholder:text-white/5 focus:outline-none focus:border-cyan-500/50 transition-all uppercase tracking-tighter"
              />
            </div>
            <p className="max-w-lg mx-auto text-sm leading-relaxed text-slate-300">
              Your choices and response times are sent to Google Gemini for an AI-assisted reflection.
              The results are not a validated psychological assessment.
            </p>
            <button
              type="submit"
              disabled={!userName.trim()}
              className="px-16 py-6 bg-white text-black font-display font-bold tracking-[0.4em] uppercase text-sm rounded-full disabled:opacity-20 transition-all hover:scale-105 active:scale-95 shadow-2xl"
            >
              START QUIZ
            </button>
          </form>
        </div>
      )}

      {gameState === 'PLAYING' && turn && (
        <>
          <div className="absolute top-12 left-0 right-0 flex flex-col items-center gap-3">
            <div className="text-slate-500 font-display font-bold tracking-[0.6em] uppercase text-[9px] opacity-40">
              Quiz progress for {userName}
            </div>
            <div className="flex gap-1.5">
              {QUESTIONS.map((_, i) => (
                <div 
                  key={i} 
                  className={`h-[1px] transition-all duration-700 rounded-full ${
                    i === currentIndex ? 'w-10 bg-white shadow-[0_0_10px_white]' : 
                    i < currentIndex ? 'w-2 bg-slate-700' : 'w-1.5 bg-slate-900'
                  }`}
                />
              ))}
            </div>
          </div>
          <DecisionCard 
            key={currentIndex} 
            question={currentQuestion} 
            timeLeft={timeLeft} 
            onSelect={turn.submit}
          />
        </>
      )}

      {gameState === 'ANALYZING' && (
        <div className="flex flex-col items-center gap-12 animate-in fade-in duration-1000">
          <div className="relative">
            <div className="w-20 h-20 border-[0.5px] border-white/10 rounded-full animate-pulse" />
            <div className="absolute inset-0 w-20 h-20 border-t-[0.5px] border-white/60 rounded-full animate-spin" style={{ animationDuration: '3s' }} />
          </div>
          <div className="text-center space-y-6">
            <h2 className="text-2xl font-display font-medium text-white tracking-[0.4em] uppercase">Preparing your reflection</h2>
            <p className="text-slate-600 font-display text-sm italic tracking-[0.3em] uppercase">Reflecting on your choices</p>
          </div>
        </div>
      )}

      {gameState === 'RESULT' && analysisResult && (
        <AnalysisView 
          result={analysisResult} 
          onRestart={() => { quizStarted.current = false; setGameState('START'); setUserName(''); }}
        />
      )}

      <footer className="fixed bottom-10 left-10 flex items-center gap-6 opacity-20">
        <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
        <span className="text-slate-400 text-[9px] font-display tracking-[0.5em] uppercase">Neural.Protocol.V2</span>
      </footer>
    </div>
  );
};

export default App;