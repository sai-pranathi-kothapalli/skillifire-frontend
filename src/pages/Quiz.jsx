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
        const passedEvaluations = data.history.filter((h) => h.match_score >= 75);

        const jobsWithStatus = await Promise.all(
          passedEvaluations.map(async (job) => {
            const statusRes = await fetch(`${API_BASE_URL}/quiz/${userId}/${job.job_id}/status`);
            const statusData = await statusRes.json();
            return { ...job, already_attempted: statusData.already_attempted };
          })
        );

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

  const prepareAdaptivePool = () => {
    const firstQuestion = quizData.mcqs.find((q) => q.difficulty === 'easy');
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
    if (isCorrect) setScore((prev) => prev + 1);

    if (newAnswers.length < 6) {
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
      saveResults(newAnswers.length, finalScore, newAnswers);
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

  const saveResults = async (total, finalScore, answersPayload) => {
    const passed = finalScore / total >= 0.75;
    const userId = sessionStorage.getItem('userId');

    const formData = new FormData();
    formData.append('student_id', userId);
    formData.append('job_id', selectedJob.job_id);
    formData.append('score', Math.round((finalScore / total) * 100));
    formData.append('passed', passed);
    formData.append('answers', JSON.stringify(answersPayload ?? answers));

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
        score={Math.round((score / 6) * 100)}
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
          <div className="mx-auto max-w-2xl animate-[fadeIn_0.6s_cubic-bezier(0.16,1,0.3,1)_forwards]">
            <div className={`${glass} p-8`}>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <span className="text-sm font-bold text-slate-600">
                  Question {answers.length + 1} of 6
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-extrabold uppercase ${
                    adaptiveQuestions[currentQuestionIndex].difficulty === 'easy'
                      ? 'bg-emerald-100 text-emerald-800'
                      : adaptiveQuestions[currentQuestionIndex].difficulty === 'medium'
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-red-100 text-red-800'
                  }`}
                >
                  {adaptiveQuestions[currentQuestionIndex].difficulty}
                </span>
                <div className="flex items-center gap-2 font-bold text-slate-800">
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
          <div className="mx-auto max-w-xl animate-[fadeIn_0.6s_cubic-bezier(0.16,1,0.3,1)_forwards]">
            <div className={`${glass} p-10 text-center`}>
              <Trophy size={64} className={`mx-auto ${score >= 5 ? 'text-emerald-500' : 'text-[#ff4d00]'}`} />
              <h1 className="mt-4 text-3xl font-black text-slate-900">{score >= 5 ? 'Congratulations!' : 'Quiz Completed'}</h1>
              <div className="mt-4 flex items-baseline justify-center gap-1">
                <span className={`text-5xl font-black ${score >= 5 ? 'text-emerald-600' : 'text-red-600'}`}>{score}</span>
                <span className="text-2xl font-bold text-slate-400">/ 6</span>
              </div>
              <p className="mt-4 text-slate-600">
                {score >= 5
                  ? "Fantastic! You've successfully cleared the technical assessment."
                  : "Sorry, you couldn't clear the assessment this time. Review your skills and try for other roles."}
              </p>
              {score >= 5 ? (
                <button type="button" className={`${btnPrimary} mt-8 text-lg`} onClick={() => navigate('/interview')}>
                  Proceed to Interview <ArrowRight size={20} />
                </button>
              ) : (
                <div className="mt-8">
                  <p className="text-sm text-slate-500">You have used your single attempt for this job.</p>
                  <button type="button" className={`${btnOutline} mt-4`} onClick={() => navigate('/dashboard')}>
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
