import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trophy, ArrowRight, X, Sparkles } from 'lucide-react';

const SuccessModal = ({ isOpen, onClose, score, type = 'resume' }) => {
  const navigate = useNavigate();
  const [confetti, setConfetti] = useState([]);

  useEffect(() => {
    if (isOpen) {
      const particles = Array.from({ length: 50 }).map((_, i) => ({
        id: i,
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 20 - 20}%`,
        color: ['#f97316', '#ef4444', '#f59e0b', '#10b981', '#3b82f6'][Math.floor(Math.random() * 5)],
        delay: `${Math.random() * 3}s`,
        size: `${Math.random() * 10 + 5}px`,
        rotation: `${Math.random() * 360}deg`,
      }));
      setConfetti(particles);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isQuiz = type === 'quiz';

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center overflow-hidden bg-slate-900/85 p-5 backdrop-blur-md animate-[fadeIn_0.3s_ease_forwards]">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        {confetti.map((p) => (
          <div
            key={p.id}
            className="absolute top-[-10px] opacity-0 animate-[fall_3s_linear_infinite]"
            style={{
              left: p.left,
              backgroundColor: p.color,
              animationDelay: p.delay,
              width: p.size,
              height: p.size,
              transform: `rotate(${p.rotation})`,
            }}
          />
        ))}
      </div>

      <div className="relative w-full max-w-[550px] rounded-[40px] border border-white/20 bg-white px-10 py-14 text-center shadow-[0_30px_100px_-20px_rgba(0,0,0,0.4)] animate-[popIn_0.6s_cubic-bezier(0.34,1.56,0.64,1)_forwards] sm:px-12">
        <button
          type="button"
          className="absolute right-5 top-5 rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          onClick={onClose}
          aria-label="Close"
        >
          <X size={24} />
        </button>

        <div className="relative mx-auto flex h-[120px] w-[120px] items-center justify-center rounded-full bg-[radial-gradient(circle,#fff7ed_0%,#ffedd5_100%)] shadow-[0_10px_25px_rgba(249,115,22,0.2)]">
          <Trophy
            size={54}
            className="relative z-[2] text-amber-500 drop-shadow-[0_0_15px_rgba(245,158,11,0.6)] animate-[trophyBounce_2s_ease-in-out_infinite]"
          />
          <Sparkles
            className="pointer-events-none absolute left-[10%] top-[10%] text-amber-400 animate-[sparkleFloat_2s_ease-in-out_infinite]"
            style={{ animationDelay: '0.1s' }}
            size={20}
          />
          <Sparkles
            className="pointer-events-none absolute right-[10%] top-[20%] text-amber-400 animate-[sparkleFloat_2s_ease-in-out_infinite]"
            style={{ animationDelay: '0.4s' }}
            size={24}
          />
          <Sparkles
            className="pointer-events-none absolute bottom-[15%] left-[20%] text-amber-400 animate-[sparkleFloat_2s_ease-in-out_infinite]"
            style={{ animationDelay: '0.7s' }}
            size={18}
          />
        </div>

        <h2 className="mt-5 bg-gradient-to-br from-orange-500 via-red-500 to-amber-500 bg-clip-text text-4xl font-black tracking-tight text-transparent sm:text-[3.5rem] animate-[scaleUp_0.5s_cubic-bezier(0.175,0.885,0.32,1.275)_forwards]">
          {isQuiz ? 'QUIZ PASSED!' : 'BULLSEYE!'}
        </h2>
        <p className="mt-2 text-lg font-medium text-slate-600">
          {isQuiz ? "You've successfully cleared the technical assessment." : 'Your resume is a perfect match for this role.'}
        </p>

        <div className="my-10 flex flex-col items-center">
          <div className="relative flex h-40 w-40 items-center justify-center">
            <svg className="h-40 w-40 -rotate-90" width="160" height="160" viewBox="0 0 160 160">
              <circle className="text-slate-100" stroke="currentColor" strokeWidth="12" fill="transparent" r="70" cx="80" cy="80" />
              <circle
                stroke="url(#scoreGradient)"
                strokeWidth="12"
                strokeDasharray={440}
                strokeDashoffset={440 - (440 * score) / 100}
                strokeLinecap="round"
                fill="transparent"
                r="70"
                cx="80"
                cy="80"
                className="transition-[stroke-dashoffset] duration-1000 ease-out"
              />
              <defs>
                <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#f97316" />
                  <stop offset="100%" stopColor="#ef4444" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute flex items-baseline">
              <span className="text-6xl font-extrabold text-slate-900">{score}</span>
              <span className="text-2xl font-semibold text-slate-400">%</span>
            </div>
          </div>
          <div className="mt-4 rounded-full border border-emerald-200 bg-emerald-50 px-5 py-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
            {isQuiz ? 'Expert Proficiency' : 'Top 1% Candidate'}
          </div>
        </div>

        <div className="mt-5">
          <p className="mb-8 text-lg font-medium text-slate-500">
            {isQuiz ? 'You are now eligible for the final AI-powered interview!' : "You've unlocked the next stage of the application!"}
          </p>
          <button
            type="button"
            className="inline-flex w-full items-center justify-center gap-2 rounded-[20px] bg-gradient-to-br from-orange-500 to-red-500 px-10 py-5 text-lg font-bold text-white shadow-[0_15px_30px_rgba(249,115,22,0.4)] transition hover:-translate-y-1 hover:scale-105 hover:shadow-[0_20px_40px_rgba(249,115,22,0.5)] sm:w-auto"
            onClick={() => (isQuiz ? navigate('/interview') : navigate('/quiz'))}
          >
            {isQuiz ? 'Go to Interview' : 'Start Your Assessment'} <ArrowRight size={24} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default SuccessModal;
