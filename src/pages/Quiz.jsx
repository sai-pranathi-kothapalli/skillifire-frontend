import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, AlertCircle, CheckCircle, XCircle, ArrowRight, Clock, Trophy } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import SuccessModal from '../components/SuccessModal';
import './Dashboard.css';
import './Quiz.css';
import API_BASE_URL from '../apiConfig';

const Quiz = () => {
  const TOTAL_QUESTIONS = 7;
  const PASS_PERCENT = 75;
  const PASS_MIN_SCORE = Math.ceil((TOTAL_QUESTIONS * PASS_PERCENT) / 100);

  const navigate = useNavigate();
  const [step, setStep] = useState('selection'); // selection, screening, mcq, result
  const [selectedJob, setSelectedJob] = useState(null);
  const [unlockedJobs, setUnlockedJobs] = useState([]);
  
  const [quizData, setQuizData] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timer, setTimer] = useState(10);
  const [answers, setAnswers] = useState([]);
  const [score, setScore] = useState(0);
  
  // Adaptive Logic State
  const [adaptiveQuestions, setAdaptiveQuestions] = useState([]);
  const [difficultyHistory, setDifficultyHistory] = useState([]); // ['easy', 'medium', ...]
  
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
      console.error("Failed to fetch unlocked jobs:", error);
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
      console.error("Failed to load quiz:", error);
      alert("Could not load the quiz for this job.");
    }
  };

  // Stage 1: Screening Questions
  const handleScreeningResponse = (response) => {
    if (response === 'No') {
      alert("Application Withdrawn: You must meet all job requirements to proceed.");
      setStep('selection');
    } else {
      // If all screening done (simplified here for brevity)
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
      setTimer(prev => {
        if (prev <= 1) {
          handleAnswer(null); // Time out = wrong
          return 10;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleAnswer = (selectedOption) => {
    const currentQ = adaptiveQuestions[currentQuestionIndex];
    const isCorrect = selectedOption === currentQ.correct;
    
    const newAnswers = [...answers, { 
      qId: currentQ.id, 
      correct: isCorrect,
      user_answer: selectedOption,
      question: currentQ.question,
      options: currentQ.options,
      correct_answer: currentQ.correct,
      difficulty: currentQ.difficulty
    }];
    setAnswers(newAnswers);
    if (isCorrect) setScore(prev => prev + 1);

    // Adaptive Selection Logic
    if (newAnswers.length < TOTAL_QUESTIONS) {
      const nextDiff = getNextDifficulty(isCorrect, currentQ.difficulty);
      const nextQ = getNextQuestionFromPool(nextDiff, newAnswers.map(a => a.qId));
      setAdaptiveQuestions([...adaptiveQuestions, nextQ]);
      setCurrentQuestionIndex(prev => prev + 1);
      startTimer();
    } else {
      clearInterval(timerRef.current);
      setStep('result');
      saveResults(newAnswers);
    }
  };

  const getNextDifficulty = (lastCorrect, lastDiff) => {
    if (lastCorrect) {
      if (lastDiff === 'easy') return 'medium';
      return 'hard';
    } else {
      // Logic: 2 Medium failures -> Easy
      const recentFailures = answers.filter(a => !a.correct && quizData.mcqs.find(q => q.id === a.qId).difficulty === 'medium');
      if (recentFailures.length >= 2) return 'easy';
      if (lastDiff === 'hard') return 'medium';
      return 'easy';
    }
  };

  const getNextQuestionFromPool = (difficulty, usedIds) => {
    const pool = quizData.mcqs.filter(q => q.difficulty === difficulty && !usedIds.includes(q.id));
    // If pool empty, try adjacent difficulty
    if (pool.length === 0) return quizData.mcqs.find(q => !usedIds.includes(q.id));
    return pool[Math.floor(Math.random() * pool.length)];
  };

  const [showSuccessModal, setShowSuccessModal] = useState(false);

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
      body: formData
    });

    if (passed) {
      setShowSuccessModal(true);
    }
  };

  return (
    <div className="dashboard-layout">
      <Sidebar />
      
      <SuccessModal 
        isOpen={showSuccessModal} 
        onClose={() => setShowSuccessModal(false)} 
        score={Math.round((score / TOTAL_QUESTIONS) * 100)} 
        type="quiz"
      />
      
      <main className="dashboard-main quiz-main">
        {step === 'selection' && (
          <div className="quiz-selection animate-fade-in">
            <div className="main-header">
              <h1>Technical Assessments</h1>
              <p className="subtitle">Select an unlocked job to begin your adaptive technical quiz.</p>
            </div>
            
            <div className="unlocked-jobs-grid">
              {unlockedJobs.length > 0 ? unlockedJobs.map(job => (
                <div key={job.id} className="quiz-job-card glass-panel animate-pop-in">
                  <div className="job-info">
                    <h3>{job.job_description_preview.split('\n')[0].replace(/[#*]/g, '').trim() || 'Role'}</h3>
                    <p className="score-tag">ATS Score: {job.match_score}%</p>
                  </div>
                  <button 
                    className={`btn ${job.already_attempted ? 'btn-disabled' : 'btn-primary'}`} 
                    onClick={() => !job.already_attempted && startQuiz(job)}
                    disabled={job.already_attempted}
                  >
                    {job.already_attempted ? "Already Attempted" : "Start Quiz"}
                  </button>
                </div>
              )) : (
                <div className="empty-quiz-state glass-panel">
                  <AlertCircle size={48} className="empty-icon" />
                  <h3>Quizzes Locked</h3>
                  <p>You must score at least 75% in the ATS Resume Matcher to unlock the technical quiz for a job.</p>
                  <button className="btn btn-outline mt-3" onClick={() => navigate('/dashboard')}>
                    Go to Job Matcher
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {step === 'screening' && quizData && (
          <div className="quiz-container screening-view animate-fade-in">
             <div className="quiz-card glass-panel">
                <div className="card-header">
                    <span className="step-indicator">Stage 1: Requirement Check</span>
                </div>
                <h2>Mandatory Requirement</h2>
                <p className="question-text">{quizData.screening_questions[0]?.question || "Do you meet the requirements for this role?"}</p>
                <div className="action-buttons">
                    <button className="btn btn-success" onClick={() => handleScreeningResponse('Yes')}>Yes, I Agree</button>
                    <button className="btn btn-outline" onClick={() => handleScreeningResponse('No')}>No</button>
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
                  <span className={`timer-text ${timer < 4 ? 'warning' : ''}`}>{timer}s</span>
                </div>
              </div>
              
              <div className="timer-bar-container">
                <div className="timer-bar" style={{ width: `${(timer / 10) * 100}%` }}></div>
              </div>

              <h2 className="question-text">{adaptiveQuestions[currentQuestionIndex].question}</h2>
              
              <div className="options-grid">
                {adaptiveQuestions[currentQuestionIndex].options.map((option, idx) => (
                  <button 
                    key={idx} 
                    className="option-btn"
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
