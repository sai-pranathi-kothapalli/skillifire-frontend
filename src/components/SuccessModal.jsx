import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trophy, ArrowRight, X, Sparkles } from 'lucide-react';
import './SuccessModal.css';

const SuccessModal = ({ isOpen, onClose, score, type = 'resume' }) => {
  const navigate = useNavigate();
  const [confetti, setConfetti] = useState([]);

  useEffect(() => {
    if (isOpen) {
      const particles = Array.from({ length: 50 }).map((_, i) => ({
        id: i,
        left: Math.random() * 100 + '%',
        top: Math.random() * 20 - 20 + '%',
        color: ['#f97316', '#ef4444', '#f59e0b', '#10b981', '#3b82f6'][Math.floor(Math.random() * 5)],
        delay: Math.random() * 3 + 's',
        size: Math.random() * 10 + 5 + 'px',
        rotation: Math.random() * 360 + 'deg'
      }));
      setConfetti(particles);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isQuiz = type === 'quiz';

  return (
    <div className="modal-overlay animate-fade-in">
      <div className="confetti-container">
        {confetti.map(p => (
          <div 
            key={p.id} 
            className="confetti-piece"
            style={{
              left: p.left,
              backgroundColor: p.color,
              animationDelay: p.delay,
              width: p.size,
              height: p.size,
              transform: `rotate(${p.rotation})`
            }}
          />
        ))}
      </div>
      
      <div className="modal-content animate-pop-in">
        <button className="close-modal-btn" onClick={onClose}>
          <X size={24} />
        </button>
        
        <div className="success-header">
          <div className="trophy-wrapper">
            <Trophy size={54} className="trophy-icon" />
            <div className="sparkle-effects">
                <Sparkles className="sparkle s1" size={20} />
                <Sparkles className="sparkle s2" size={24} />
                <Sparkles className="sparkle s3" size={18} />
            </div>
          </div>
          <h2>{isQuiz ? "QUIZ PASSED!" : "BULLSEYE!"}</h2>
          <p className="success-subtitle">
            {isQuiz 
              ? "You've successfully cleared the technical assessment." 
              : "Your resume is a perfect match for this role."}
          </p>
        </div>

        <div className="score-summary-v2">
          <div className="score-circle-wrapper">
             <svg className="progress-ring" width="160" height="160">
                <circle className="progress-ring__circle-bg" stroke="#f1f5f9" strokeWidth="12" fill="transparent" r="70" cx="80" cy="80"/>
                <circle className="progress-ring__circle" stroke="url(#scoreGradient)" strokeWidth="12" strokeDasharray="440" strokeDashoffset={440 - (440 * score / 100)} strokeLinecap="round" fill="transparent" r="70" cx="80" cy="80"/>
                <defs>
                    <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#f97316" />
                        <stop offset="100%" stopColor="#ef4444" />
                    </linearGradient>
                </defs>
             </svg>
             <div className="score-content">
                <span className="score-val">{score}</span>
                <span className="score-pct">%</span>
             </div>
          </div>
          <div className="badge-excellent">{isQuiz ? "Expert Proficiency" : "Top 1% Candidate"}</div>
        </div>

        <div className="next-steps-v2">
          <p className="ready-text">
            {isQuiz 
              ? "You are now eligible for the final AI-powered interview!" 
              : "You've unlocked the next stage of the application!"}
          </p>
          
          <button 
            className="btn btn-primary btn-xl btn-icon-text celebration-btn" 
            onClick={() => isQuiz ? navigate('/interview') : navigate('/quiz')}
          >
            {isQuiz ? "Go to Interview" : "Start Your Assessment"} <ArrowRight size={24} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default SuccessModal;
