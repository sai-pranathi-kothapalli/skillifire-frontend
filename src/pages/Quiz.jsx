import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Clock, Trophy } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import SuccessModal from '../components/SuccessModal';
import API_BASE_URL from '../apiConfig';

const glass =
  'rounded-3xl border border-white/60 bg-white/85 shadow-[0_10px_40px_0_rgba(45,27,107,0.08)] backdrop-blur-xl backdrop-saturate-150';

const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-orange-400 via-[#ff4d00] to-pink-600 px-6 py-3 font-semibold text-white shadow-[0_4px_15px_rgba(255,77,0,0.3)] transition hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-50';
const btnOutline =
  'inline-flex items-center justify-center gap-2 rounded-xl border-2 border-slate-200 bg-white px-6 py-3 font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50';
const btnSuccess =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-emerald-700';

const Quiz = () => {
  const TOTAL_QUESTIONS = 7;
  const PASS_PERCENT = 75;
  const PASS_MIN_SCORE = Math.ceil((TOTAL_QUESTIONS * PASS_PERCENT) / 100);

  const navigate = useNavigate();
  const [step, setStep] = useState('selection');
  const [selectedJob, setSelectedJob] = useState(null);
  const [unlockedJobs, setUnlockedJobs] = useState([]);

  const [quizData, setQuizData] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timer, setTimer] = useState(10);
  const [answers, setAnswers] = useState([]);
  const [score, setScore] = useState(0);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const [adaptiveQuestions, setAdaptiveQuestions] = useState([]);

  const timerRef = useRef(null);

  useEffect(() => {
    fetchUnlockedJobs();
  }, []);

  const fetchUnlockedJobs = async () => {
    try {
      const userId = sessionStorage.getItem('userId');
      const response = await fetch(`${API_BASE_URL}/evaluations/${userId}`);
      const data = await response.json();

      if (data && data.history) {
        const passedEvaluations = data.history.filter(h => (h.ats_report?.match_score || 0) >= 75);
        
        // For each passed job, check if already attempted
        const jobsWithStatus = await Promise.all(passedEvaluations.map(async (job) => {
          const statusRes = await fetch(`${API_BASE_URL}/quiz/${userId}/${job.job_id}/status`);
          const statusData = await statusRes.json();
          return { ...job, already_attempted: statusData.already_attempted };
        }));
        
        setUnlockedJobs(jobsWithStatus);
      }
    } catch (error) {
      console.error('Failed to fetch unlocked jobs:', error);
    }
  };

  const startQuiz = async (job) => {
    setSelectedJob(job);
    try {
      const response = await fetch(`${API_BASE_URL}/jobs/${job.job_id}/quiz`);
      const data = await response.json();
      setQuizData(data.questions);
      setStep('screening');
    } catch (error) {
      console.error('Failed to load quiz:', error);
      alert('Could not load the quiz for this job.');
    }
  };

  const handleScreeningResponse = (response) => {
    if (response === 'No') {
      alert('Application Withdrawn: You must meet all job requirements to proceed.');
      setStep('selection');
    } else {
      prepareAdaptivePool();
      setStep('mcq');
      startTimer();
    }
  };

  // Stage 2: Prepare the adaptive question pool
  const prepareAdaptivePool = () => {
    // In a real adaptive test, we pick the first question (Easy)
    // and then decide the next one based on correctness.
    const easyPool = quizData.mcqs.filter(q => q.difficulty === 'easy');
    const firstQuestion = easyPool.length > 0 
      ? easyPool[Math.floor(Math.random() * easyPool.length)]
      : quizData.mcqs[0];
    setAdaptiveQuestions([firstQuestion]);
    setCurrentQuestionIndex(0);
  };

  const startTimer = () => {
    setTimer(10);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          handleAnswer(null);
          return 10;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleAnswer = (selectedOption) => {
    const currentQ = adaptiveQuestions[currentQuestionIndex];
    const isCorrect = selectedOption === currentQ.correct;
    const newAnswers = [
      ...answers,
      {
        qId: currentQ.id,
        correct: isCorrect,
        user_answer: selectedOption,
        question: currentQ.question,
        options: currentQ.options,
        correct_answer: currentQ.correct,
        difficulty: currentQ.difficulty,
      },
    ];
    setAnswers(newAnswers);

    // Adaptive Selection Logic
    if (newAnswers.length < TOTAL_QUESTIONS) {
      const nextDiff = getNextDifficulty(isCorrect, currentQ.difficulty);
      const nextQ = getNextQuestionFromPool(nextDiff, newAnswers.map((a) => a.qId));
      setAdaptiveQuestions([...adaptiveQuestions, nextQ]);
      setCurrentQuestionIndex((prev) => prev + 1);
      startTimer();
    } else {
      clearInterval(timerRef.current);
      const finalScore = newAnswers.filter((a) => a.correct).length;
      setScore(finalScore);
      setStep('result');
      saveResults(newAnswers);
    }
  };

  const getNextDifficulty = (lastCorrect, lastDiff) => {
    if (lastCorrect) {
      if (lastDiff === 'easy') return 'medium';
      return 'hard';
    } else {
      const recentFailures = answers.filter(
        (a) => !a.correct && quizData.mcqs.find((q) => q.id === a.qId).difficulty === 'medium'
      );
      if (recentFailures.length >= 2) return 'easy';
      if (lastDiff === 'hard') return 'medium';
      return 'easy';
    }
  };

  const getNextQuestionFromPool = (difficulty, usedIds) => {
    const pool = quizData.mcqs.filter((q) => q.difficulty === difficulty && !usedIds.includes(q.id));
    if (pool.length === 0) return quizData.mcqs.find((q) => !usedIds.includes(q.id));
    return pool[Math.floor(Math.random() * pool.length)];
  };

  const saveResults = async (finalAnswers) => {
    const total = finalAnswers.length;
    const correctCount = finalAnswers.filter(a => a.correct).length;
    const scorePercentage = Math.round((correctCount / total) * 100);
    const passed = scorePercentage >= PASS_PERCENT;
    const userId = sessionStorage.getItem('userId');
    
    // Update local score state for the final UI display
    setScore(correctCount);

    const formData = new FormData();
    formData.append('student_id', userId);
    formData.append('job_id', selectedJob.job_id);
    formData.append('score', scorePercentage);
    formData.append('passed', passed);
    formData.append('answers', JSON.stringify(finalAnswers));
    formData.append('feedback', passed ? "Passed Technical Assessment" : `Failed: Scored ${correctCount}/${total}. Minimum ${PASS_MIN_SCORE}/${TOTAL_QUESTIONS} required.`);

    await fetch(`${API_BASE_URL}/quiz/submit`, {
      method: 'POST',
      body: formData,
    });

    if (passed) {
      setShowSuccessModal(true);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      
      <SuccessModal 
        isOpen={showSuccessModal} 
        onClose={() => setShowSuccessModal(false)} 
        score={Math.round((score / TOTAL_QUESTIONS) * 100)} 
        type="quiz"
      />

      <main className="min-h-screen flex-1 px-4 py-8 sm:px-8 lg:ml-[280px] lg:px-10 lg:py-12">
        {step === 'selection' && (
          <div className="animate-[fadeIn_0.6s_cubic-bezier(0.16,1,0.3,1)_forwards]">
            <h1 className="text-4xl font-black text-slate-900">Technical Assessments</h1>
            <p className="mt-2 text-lg text-slate-500">Select an unlocked job to begin your adaptive technical quiz.</p>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {unlockedJobs.length > 0 ? (
                unlockedJobs.map((job) => (
                  <div
                    key={job.id}
                    className={`${glass} flex animate-[popIn_0.5s_cubic-bezier(0.34,1.56,0.64,1)_forwards] flex-col gap-4 p-6`}
                  >
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">
                        {job.job_description_preview.split('\n')[0].replace(/[#*]/g, '').trim() || 'Role'}
                      </h3>
                      <p className="mt-1 text-sm font-semibold text-[#ff4d00]">ATS Score: {job.match_score}%</p>
                    </div>
                    <button
                      type="button"
                      className={job.already_attempted ? `${btnPrimary} opacity-50` : btnPrimary}
                      onClick={() => !job.already_attempted && startQuiz(job)}
                      disabled={job.already_attempted}
                    >
                      {job.already_attempted ? 'Already Attempted' : 'Start Quiz'}
                    </button>
                  </div>
                ))
              ) : (
                <div className={`${glass} col-span-full flex max-w-lg flex-col items-center p-10 text-center`}>
                  <AlertCircle size={48} className="text-amber-500" />
                  <h3 className="mt-4 text-xl font-bold text-slate-900">Quizzes Locked</h3>
                  <p className="mt-2 text-slate-600">
                    You must score at least 75% in the ATS Resume Matcher to unlock the technical quiz for a job.
                  </p>
                  <button type="button" className={`${btnOutline} mt-6`} onClick={() => navigate('/dashboard')}>
                    Go to Job Matcher
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {step === 'screening' && quizData && (
          <div className="mx-auto max-w-xl animate-[fadeIn_0.6s_cubic-bezier(0.16,1,0.3,1)_forwards]">
            <div className={`${glass} p-8 text-center`}>
              <span className="text-xs font-bold uppercase tracking-widest text-slate-500">Stage 1: Requirement Check</span>
              <h2 className="mt-4 text-2xl font-black text-slate-900">Mandatory Requirement</h2>
              <p className="mt-4 text-slate-600">
                {quizData.screening_questions[0]?.question || 'Do you meet the requirements for this role?'}
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <button type="button" className={btnSuccess} onClick={() => handleScreeningResponse('Yes')}>
                  Yes, I Agree
                </button>
                <button type="button" className={btnOutline} onClick={() => handleScreeningResponse('No')}>
                  No
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 'mcq' && (
          <div className="quiz-container mcq-view animate-fade-in">
            <div className="quiz-card glass-panel">
              <div className="quiz-header">
                <div className="quiz-stats">
                  <span className="q-count">Question {answers.length + 1} of {TOTAL_QUESTIONS}</span>
                  <span className={`difficulty-badge ${adaptiveQuestions[currentQuestionIndex].difficulty}`}>
                    {adaptiveQuestions[currentQuestionIndex].difficulty}
                  </span>
                </div>
                <div className="timer-wrapper">
                  <Clock size={18} />
                  <span className={timer < 4 ? 'text-red-600' : ''}>{timer}s</span>
                </div>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-orange-400 to-[#ff4d00] transition-all duration-300"
                  style={{ width: `${(timer / 10) * 100}%` }}
                />
              </div>
              <h2 className="mt-8 text-xl font-bold leading-snug text-slate-900">
                {adaptiveQuestions[currentQuestionIndex].question}
              </h2>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {adaptiveQuestions[currentQuestionIndex].options.map((option, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="rounded-xl border-2 border-slate-100 bg-slate-50 px-4 py-4 text-left text-sm font-semibold text-slate-800 transition hover:border-[#ff4d00]/40 hover:bg-white"
                    onClick={() => handleAnswer(option.charAt(0))}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 'result' && (
          <div className="quiz-container result-view animate-fade-in">
            <div className="quiz-card glass-panel text-center">
               <Trophy size={64} className={score >= PASS_MIN_SCORE ? 'text-success' : 'text-primary'} />
               <h1>{score >= PASS_MIN_SCORE ? "Congratulations!" : "Quiz Completed"}</h1>
               <div className="final-score">
                  <span className={score >= PASS_MIN_SCORE ? "score-num success" : "score-num failure"}>{score}</span>
                  <span className="score-total">/ {TOTAL_QUESTIONS}</span>
               </div>
               <p className="result-text">
                  {score >= PASS_MIN_SCORE 
                    ? "Fantastic! You've successfully cleared the technical assessment." 
                    : "Sorry, you couldn't clear the assessment this time. Review your skills and try for other roles."}
               </p>
               
               {score >= PASS_MIN_SCORE ? (
                 <button className="btn btn-primary btn-lg mt-4 btn-icon-text" onClick={() => navigate('/interview')}>
                    Proceed to Interview <ArrowRight size={20} />
                 </button>
               ) : (
                 <div className="failure-actions mt-4">
                    <p className="text-muted mb-3">You have used your single attempt for this job.</p>
                    <button className="btn btn-outline" onClick={() => navigate('/dashboard')}>
                        Find Other Jobs
                    </button>
                 </div>
               )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Quiz;
