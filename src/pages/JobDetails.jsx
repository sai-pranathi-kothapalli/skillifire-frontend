import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Upload, CheckCircle, Sparkles, Briefcase, 
  AlertCircle, BookOpen, FileText, Clock, Trophy, ArrowRight, XCircle
} from 'lucide-react';
import DetailedATSReport from '../components/DetailedATSReport';
import DetailedQuizReport from '../components/DetailedQuizReport';
import Sidebar from '../components/Sidebar';
import API_BASE_URL from '../apiConfig';

const glass =
  'rounded-3xl border border-slate-200/80 bg-white shadow-[0_20px_40px_-10px_rgba(0,0,0,0.05)]';

const mainShell =
  'min-h-screen flex-1 bg-slate-50 bg-[radial-gradient(at_0%_0%,rgba(79,70,229,0.05)_0px,transparent_50%),radial-gradient(at_100%_100%,rgba(249,115,22,0.05)_0px,transparent_50%)] px-4 py-8 sm:px-8 lg:ml-[280px] lg:px-10 lg:py-10';

const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-orange-400 via-[#ff4d00] to-pink-600 px-5 py-3 font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:-translate-y-0.5 disabled:opacity-60';
const btnOutline =
  'inline-flex items-center justify-center gap-2 rounded-xl border-2 border-slate-200 bg-white px-5 py-3 font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50';
const btnSuccess =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-emerald-700';

const JobDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [activeStage, setActiveStage] = useState('match'); // match, ats, quiz, interview
  const [highestStage, setHighestStage] = useState('match');
  
  // ATS State
  const [isMatching, setIsMatching] = useState(false);
  const [matchComplete, setMatchComplete] = useState(false);
  const [uiError, setUiError] = useState(null);
  const [currentScore, setCurrentScore] = useState(0);
  const [atsResult, setAtsResult] = useState(null);
  const fileInputRef = useRef(null);
  const [resumeFile, setResumeFile] = useState(null);
  const [resumeText, setResumeText] = useState('');

  // Quiz State
  const [quizStep, setQuizStep] = useState('screening'); // screening, mcq, result
  const [quizData, setQuizData] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timer, setTimer] = useState(10);
  const [answers, setAnswers] = useState([]);
  const [quizScore, setQuizScore] = useState(0);
  const [adaptiveQuestions, setAdaptiveQuestions] = useState([]);
  const timerRef = useRef(null);
  const [isQuizLoading, setIsQuizLoading] = useState(false);
  const [quizAttempted, setQuizAttempted] = useState(false);
  const [quizAttemptData, setQuizAttemptData] = useState(null);
  const [screeningQuestions, setScreeningQuestions] = useState([]);
  const [currentScreeningIndex, setCurrentScreeningIndex] = useState(0);

  useEffect(() => {
    const savedJobs = sessionStorage.getItem('fetchedJobsData');
    if (savedJobs) {
      const parsedJobs = JSON.parse(savedJobs);
      const foundJob = parsedJobs.find(j => String(j.id) === String(id));
      if (foundJob) {
        setJob(foundJob);
        checkExistingAttempt(foundJob.id);
      }
    }
  }, [id]);

  const checkExistingAttempt = async (jobId) => {
    try {
      const userId = sessionStorage.getItem('userId');
      
      // 1. Check Quiz Status
      const quizResp = await fetch(`${API_BASE_URL}/quiz/${userId}/${jobId}/status`);
      const quizData = await quizResp.json();
      if (quizData.already_attempted) {
        setQuizAttempted(true);
        setQuizAttemptData(quizData.attempt_details);
        
        // If they failed at the screening stage specifically
        const isScreeningFailure = quizData.attempt_details.answers?.some(a => a.type === 'screening_failure');
        if (isScreeningFailure) {
          setQuizStep('rejected');
        } else if (quizData.attempt_details.passed) {
          setHighestStage('interview');
        }
      }

      // 2. Check ATS Status
      const atsResp = await fetch(`${API_BASE_URL}/ats/${userId}/${jobId}/status`);
      const atsData = await atsResp.json();
      if (atsData.passed) {
        setCurrentScore(atsData.score);
        setMatchComplete(true);
        setHighestStage('quiz');
      }
    } catch (error) {
      console.error("Failed to check status:", error);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setResumeFile(e.target.files[0]);
      setResumeText(''); 
      setUiError(null);
    }
  };

  const handleMatchResume = async () => {
    if (!resumeFile && !resumeText.trim()) {
      setUiError("Please upload a resume or paste your resume text.");
      return;
    }

    setUiError(null);
    setIsMatching(true);
    
    try {
      const formData = new FormData();
      if (resumeFile) formData.append('resume_file', resumeFile);
      else formData.append('resume_text', resumeText);
      
      formData.append('job_description', JSON.stringify(job));
      formData.append('job_id', job.id.toString());
      const userId = sessionStorage.getItem('userId') || '00000000-0000-0000-0000-000000000000';
      formData.append('student_id', userId);

      const response = await fetch(`${API_BASE_URL}/evaluate`, {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();
      
      if (result.status === 'duplicate' || result.status === 'passed_already') {
        setUiError(result.message);
        setIsMatching(false);
        // If they already passed, we should still let them see the quiz if they haven't attempted it
        if (result.status === 'passed_already') {
            setCurrentScore(result.match_score);
            setMatchComplete(true);
            setHighestStage('quiz');
            setActiveStage('ats');
        }
        return;
      }

      const score = result.report.overall.match_score;
      setCurrentScore(score);
      setAtsResult(result.report);
      setMatchComplete(true);

      if (score >= 75) {
        setHighestStage('quiz');
        setActiveStage('ats');
      } else {
        setActiveStage('ats');
      }
    } catch (error) {
      setUiError(error.message || "An error occurred while evaluating the resume.");
    } finally {
      setIsMatching(false);
    }
  };

  const startQuiz = async () => {
    setIsQuizLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/jobs/${job.id}/quiz`);
      const data = await response.json();
      
      setQuizData(data.questions);
      setScreeningQuestions(data.screening_questions || []);
      setCurrentScreeningIndex(0);
      
      // Initialize first question (Easy)
      const firstQuestion = data.questions.mcqs.find(q => q.difficulty === 'easy');
      setAdaptiveQuestions([firstQuestion]);
      setCurrentQuestionIndex(0);
      setQuizStep('screening');
    } catch (error) {
      console.error("Failed to load quiz:", error);
      alert("Could not load the quiz.");
    } finally {
      setIsQuizLoading(false);
    }
  };

  const handleScreeningResponse = (response) => {
    if (response === 'No') {
      const failedCategory = screeningQuestions[currentScreeningIndex]?.category || 'requirements';
      saveQuizResults(6, 0, [{ type: 'screening_failure', category: failedCategory }], `Withdrawn: Did not meet mandatory ${failedCategory} requirements.`);
      setQuizStep('rejected');
    } else {
      if (currentScreeningIndex < screeningQuestions.length - 1) {
        setCurrentScreeningIndex(prev => prev + 1);
      } else {
        setQuizStep('mcq');
        setTimer(10);
      }
    }
  };

  useEffect(() => {
    let interval = null;
    if (quizStep === 'mcq' && timer > 0) {
      interval = setInterval(() => {
        setTimer(prev => prev - 1);
      }, 1000);
    } else if (timer === 0 && quizStep === 'mcq') {
      handleAnswer(null);
    }
    return () => clearInterval(interval);
  }, [quizStep, timer]);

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
    if (isCorrect) setQuizScore(prev => prev + 1);

    if (newAnswers.length < 6) {
      const nextDiff = getNextDifficulty(isCorrect, currentQ.difficulty, newAnswers);
      const nextQ = getNextQuestionFromPool(nextDiff, newAnswers.map(a => a.qId), quizData.mcqs);
      setAdaptiveQuestions([...adaptiveQuestions, nextQ]);
      setCurrentQuestionIndex(prev => prev + 1);
      setTimer(10);
    } else {
      clearInterval(timerRef.current);
      setQuizStep('result');
      const finalScoreCount = isCorrect ? quizScore + 1 : quizScore;
      saveQuizResults(6, finalScoreCount, newAnswers);
    }
  };

  const getNextDifficulty = (lastCorrect, lastDiff, currentAnswers) => {
    if (lastCorrect) {
      if (lastDiff === 'easy') return 'medium';
      return 'hard';
    } else {
      const recentFailures = currentAnswers.filter(a => !a.correct && quizData.mcqs.find(q => q.id === a.qId).difficulty === 'medium');
      if (recentFailures.length >= 2) return 'easy';
      if (lastDiff === 'hard') return 'medium';
      return 'easy';
    }
  };

  const getNextQuestionFromPool = (difficulty, usedIds, pool) => {
    const candidates = pool.filter(q => q.difficulty === difficulty && !usedIds.includes(q.id));
    if (candidates.length === 0) return pool.find(q => !usedIds.includes(q.id));
    return candidates[Math.floor(Math.random() * candidates.length)];
  };

  const saveQuizResults = async (total, finalScore, finalAnswers, customFeedback = null) => {
    const passed = (finalScore / total) >= 0.75;
    const userId = sessionStorage.getItem('userId');
    
    // Default feedback if not provided
    let feedback = customFeedback;
    if (!feedback) {
        feedback = passed 
            ? `Cleared: Successfully met requirements and passed technical assessment with ${finalScore}/${total}.`
            : `Failed: Scored ${finalScore}/${total}. Minimum 5 correct answers (75%) required to pass.`;
    }

    const formData = new FormData();
    formData.append('student_id', userId);
    formData.append('job_id', job.id);
    formData.append('score', Math.round((finalScore / total) * 100));
    formData.append('passed', passed);
    formData.append('answers', JSON.stringify(finalAnswers));
    formData.append('feedback', feedback);

    await fetch(`${API_BASE_URL}/quiz/submit`, {
      method: 'POST',
      body: formData
    });

    if (passed) {
      setHighestStage('interview');
    }
  };

  const renderStageFlow = () => {
    const stages = [
      { id: 'match', label: 'Resume Match', icon: <Upload size={20} />, sub: 'Step 01' },
      { id: 'ats', label: 'ATS Analysis', icon: <FileText size={20} />, sub: 'Step 02' },
      { id: 'quiz', label: 'Technical Quiz', icon: <BookOpen size={20} />, sub: 'Step 03' },
      { id: 'interview', label: 'AI Interview', icon: <Briefcase size={20} />, sub: 'Step 04' }
    ];

    return (
      <div className={`${glass} animate-[fadeIn_0.6s_ease_forwards] p-6 sm:p-8`}>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {stages.map((s) => {
            const isCompleted =
              stages.findIndex((st) => st.id === highestStage) > i ||
              (s.id === 'match' && matchComplete) ||
              (s.id === 'ats' && matchComplete) ||
              (s.id === 'quiz' && ((quizStep === 'result' && quizScore >= 5) || quizAttemptData?.passed));
            const isActive = activeStage === s.id;
            const isLocked = stages.findIndex((st) => st.id === highestStage) < i;

            return (
              <button
                key={s.id}
                type="button"
                disabled={isLocked}
                className={`flex items-center gap-3 rounded-2xl border-2 p-3 text-left transition-all sm:gap-4 sm:p-4 ${
                  isActive ? 'border-slate-900 bg-slate-100' : 'border-transparent bg-slate-50/80 hover:bg-slate-100'
                } ${isLocked ? 'cursor-not-allowed opacity-45' : ''}`}
                onClick={() => !isLocked && setActiveStage(s.id)}
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 sm:h-[52px] sm:w-[52px] ${
                    isCompleted
                      ? 'border-emerald-500 bg-emerald-500 text-white'
                      : isActive
                        ? 'border-slate-900 bg-slate-900 text-white shadow-lg shadow-slate-900/20'
                        : 'border-slate-200 bg-white text-slate-400'
                  }`}
                >
                  {isCompleted ? <CheckCircle size={22} /> : s.icon}
                </div>
                <div className="min-w-0 flex flex-col gap-1">
                  <span className="w-fit rounded bg-slate-200/80 px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-wider text-slate-500 sm:text-[0.65rem]">
                    {s.sub}
                  </span>
                  <span className="text-sm font-extrabold leading-tight text-slate-900 sm:text-base">{s.label}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  if (!job)
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600">Loading job details...</div>
    );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />

      <main className={mainShell}>
        <div className="mb-6 animate-[fadeIn_0.6s_ease_forwards]">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-600 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
            onClick={() => navigate('/dashboard')}
          >
            <ArrowLeft size={20} /> Back to Jobs
          </button>
        </div>

        <div className="mx-auto flex max-w-6xl flex-col gap-8 animate-[fadeIn_0.6s_ease_forwards]">
          <div className={`${glass} relative overflow-hidden border-l-4 border-l-indigo-500 p-8 sm:p-10`}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <h2 className="text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">{job.title}</h2>
              <span className="w-fit rounded-full bg-slate-100 px-4 py-1.5 text-xs font-extrabold uppercase text-slate-800">
                {job.employmentType?.replace(/_/g, ' ') || job.type}
              </span>
            </div>
            <p className="mt-2 text-lg font-medium text-slate-500">
              {job.company_name || job.company} • {(Array.isArray(job?.location) ? job.location : [job?.location || 'Remote']).join(' | ')}
            </p>
          </div>

          {/* Integrated Flow */}
          {renderStageFlow()}

          <div className="animate-[fadeIn_0.6s_ease_forwards]">
            {activeStage === 'match' && (
              <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
                <div className={`${glass} p-8 sm:p-10`}>
                  <h3 className="mb-6 flex items-center gap-3 text-xl font-extrabold text-slate-900">
                    <Briefcase size={24} className="text-indigo-600" /> Job Description
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl bg-slate-50 p-4">
                      <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Work Mode</span>
                      <p className="mt-1 font-semibold text-slate-900">{job.workMode}</p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 p-4">
                      <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Experience</span>
                      <p className="mt-1 font-semibold text-slate-900">{job.experienceLevel}</p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 p-4">
                      <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Salary (Full-time)</span>
                      <p className="mt-1 font-semibold text-slate-900">
                        {job.salaryRangeFullTime
                          ? `${job.salaryRangeFullTime.currency} ${job.salaryRangeFullTime.min.toLocaleString()} - ${job.salaryRangeFullTime.max.toLocaleString()}`
                          : 'Not Disclosed'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-8">
                    <p className="leading-relaxed text-slate-600">{job.description}</p>

                    {job.requiredSkills && job.requiredSkills.length > 0 && (
                      <div className="mt-8">
                        <h4 className="mb-3 flex items-center gap-2 font-bold text-slate-900">
                          <Trophy size={18} className="text-orange-500" /> Required Skills
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {job.requiredSkills.map((skill) => (
                            <span key={skill} className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-700">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {job.education && (
                      <div className="mt-8">
                        <h4 className="mb-3 flex items-center gap-2 font-bold text-slate-900">
                          <BookOpen size={18} className="text-indigo-600" /> Education Requirements
                        </h4>
                        <div className="space-y-2 text-sm text-slate-600">
                          <p>
                            <strong className="text-slate-800">Qualification:</strong>{' '}
                            {job.education.ugBranch?.join(', ') || 'Any Graduate'}
                          </p>
                          <p>
                            <strong className="text-slate-800">Passing Years:</strong> {job.education.passingYearFrom} -{' '}
                            {job.education.passingYearTo}
                          </p>
                          <p>
                            <strong className="text-slate-800">Min. Percentage:</strong> {job.education.minimumPercentage}%
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className={`${glass} h-fit p-8 sm:p-10`}>
                  <h3 className="mb-2 flex items-center gap-3 text-xl font-extrabold text-slate-900">
                    <Sparkles size={24} className="text-orange-500" /> Resume Compatibility
                  </h3>
                  <p className="mb-6 text-slate-600">
                    Our AI reads every line the same way a real recruiter would. Match your profile to unlock the next stage.
                  </p>

                  {uiError && (
                    <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
                      <AlertCircle size={18} className="shrink-0" /> {uiError}
                    </div>
                  )}

                  <div className="mb-6">
                    <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileChange} />
                    <button
                      type="button"
                      className="flex w-full cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 p-8 text-center transition hover:border-indigo-400 hover:bg-white"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-sm">
                        <Upload size={32} className="text-indigo-600" />
                      </div>
                      <div>
                        <span className="block font-semibold text-slate-800">{resumeFile ? resumeFile.name : 'Drop your resume here'}</span>
                        <p className="mt-1 text-sm text-slate-500">Support for PDF, DOCX (Max 5MB)</p>
                      </div>
                    </button>
                    <div className="my-4 text-center text-xs font-bold uppercase tracking-widest text-slate-400">Or paste resume</div>
                    <textarea
                      className="w-full resize-none rounded-2xl border-2 border-slate-200 bg-slate-50 p-4 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white"
                      placeholder="Paste your professional summary or full resume text here..."
                      rows={8}
                      value={resumeText}
                      onChange={(e) => setResumeText(e.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    className={`${btnPrimary} w-full`}
                    onClick={handleMatchResume}
                    disabled={isMatching || (matchComplete && currentScore >= 75)}
                  >
                    {isMatching ? (
                      <span className="flex items-center justify-center gap-2">
                        <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                        Analyzing Profile...
                      </span>
                    ) : matchComplete && currentScore >= 75 ? (
                      `✅ MATCHED: ${currentScore}%`
                    ) : (
                      'Calculate ATS Compatibility'
                    )}
                  </button>
                </div>
              </div>
            )}

            {activeStage === 'ats' && (
              <div className="animate-[fadeIn_0.6s_ease_forwards]">
                <div className={`${glass} mb-6 p-6 sm:p-8`}>
                  <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
                    <div className="flex flex-1 flex-col gap-4 sm:flex-row sm:items-center">
                      <div className="text-center sm:text-left">
                        <div className="text-4xl font-black text-slate-900">{currentScore}%</div>
                        <div className="text-xs font-bold uppercase tracking-wide text-slate-500">ATS Score</div>
                      </div>
                      <div className="min-h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="relative flex h-3 items-center justify-end rounded-full bg-gradient-to-r from-orange-400 to-[#ff4d00] pr-1 transition-all"
                          style={{ width: `${currentScore}%` }}
                        >
                          <span className="text-xs">🔥</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex-1">
                      <h3 className={`text-xl font-black ${currentScore >= 75 ? 'text-emerald-600' : 'text-red-600'}`}>
                        {currentScore >= 75 ? '✅ ATS Cleared!' : '❌ Below Threshold'}
                      </h3>
                      <p className="mt-2 text-slate-600">
                        {currentScore >= 75
                          ? 'Your profile is a strong match. Quiz stage unlocked.'
                          : 'Your resume needs a few more keywords to stand out to recruiters.'}
                      </p>
                      {currentScore < 75 && (
                        <div className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
                          <Sparkles size={16} className="shrink-0" />
                          <span>
                            Don&apos;t worry! Make changes by looking at the suggestions below and reupload. You&apos;ve got this!
                          </span>
                        </div>
                      )}
                    </div>
                    {currentScore >= 75 && (
                      <button type="button" className={`${btnSuccess} shrink-0 self-start lg:ml-auto`} onClick={() => setActiveStage('quiz')}>
                        Proceed to Quiz <ArrowRight size={18} />
                      </button>
                    )}
                  </div>
                </div>
                {atsResult && <DetailedATSReport report={atsResult} />}
              </div>
            )}

            {activeStage === 'quiz' && (
              <div className="animate-[fadeIn_0.6s_ease_forwards]">
                {quizStep === 'rejected' ? (
                  <div className={`${glass} p-8 text-center sm:p-10`}>
                    <XCircle size={64} className="mx-auto text-red-500" />
                    <h2 className="mt-4 text-2xl font-black text-slate-900">Application Withdrawn</h2>
                    <p className="mt-4 text-slate-600">
                      {quizAttemptData?.feedback ||
                        "Sorry, these are mandatory requirements for this position. Because you don't meet these criteria at this time, we cannot proceed with your application."}
                    </p>
                    <div className="mt-6 flex flex-wrap justify-center gap-3">
                      <button type="button" className={btnOutline} onClick={() => navigate('/dashboard')}>
                        Back to Dashboard
                      </button>
                      <button type="button" className={btnPrimary} onClick={() => setActiveStage('match')}>
                        View Job Again
                      </button>
                    </div>
                  </div>
                ) : quizAttempted ? (
                  <div className={`${glass} p-8 text-center sm:p-10`}>
                    {quizAttemptData?.passed ? (
                      <CheckCircle size={64} className="mx-auto text-emerald-500" />
                    ) : (
                      <AlertCircle size={64} className="mx-auto text-[#ff4d00]" />
                    )}
                    <h2 className="mt-4 text-2xl font-black text-slate-900">
                      {quizAttemptData?.passed ? 'Assessment Cleared!' : 'Assessment Result'}
                    </h2>
                    <div className="mt-4 text-4xl font-black text-[#ff4d00]">
                      {quizAttemptData ? Math.round((quizAttemptData.score / 100) * 6) : 0}
                      <span className="text-2xl font-bold text-slate-400">/6</span>
                    </div>
                    <p className="mt-4 text-slate-600">{quizAttemptData?.feedback}</p>
                    {quizAttemptData?.passed ? (
                      <button type="button" className={`${btnPrimary} mt-6`} onClick={() => setActiveStage('interview')}>
                        Proceed to Interview <ArrowRight size={18} />
                      </button>
                    ) : (
                      <button type="button" className={`${btnOutline} mt-6`} onClick={() => setActiveStage('match')}>
                        Back to Job Details
                      </button>
                    )}
                  </div>
                ) : !quizData ? (
                  <div className={`${glass} p-8 text-center sm:p-10`}>
                    <BookOpen size={64} className="mx-auto text-orange-500" />
                    <h2 className="mt-4 text-2xl font-black text-slate-900">Technical Assessment</h2>
                    <p className="mt-2 text-slate-600">6 Adaptive questions. 10 seconds each. One shot.</p>
                    <button
                      type="button"
                      className={`${btnPrimary} mt-6 px-8 py-4 text-lg ${isQuizLoading ? 'opacity-70' : ''}`}
                      onClick={startQuiz}
                      disabled={isQuizLoading}
                    >
                      {isQuizLoading ? 'Preparing Quiz...' : 'Start Assessment Now'}
                    </button>
                  </div>
                ) : quizStep === 'screening' && screeningQuestions.length > 0 ? (
                  <div className={`${glass} p-8 text-center sm:p-10`}>
                    <div className="mb-4 inline-block rounded-full bg-slate-100 px-4 py-1 text-xs font-bold text-slate-600">
                      Requirement {currentScreeningIndex + 1}/{screeningQuestions.length}
                    </div>
                    <h4 className="mb-2 text-xs font-bold uppercase tracking-widest text-orange-500">
                      {screeningQuestions[currentScreeningIndex].category}
                    </h4>
                    <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">{screeningQuestions[currentScreeningIndex].question}</h2>
                    <div className="mt-8 flex flex-wrap justify-center gap-4">
                      <button type="button" className={`${btnSuccess} px-8`} onClick={() => handleScreeningResponse('Yes')}>
                        Yes, I Agree
                      </button>
                      <button type="button" className={`${btnOutline} px-8`} onClick={() => handleScreeningResponse('No')}>
                        No
                      </button>
                    </div>
                  </div>
                ) : quizStep === 'mcq' ? (
                  <div className={`${glass} p-8 sm:p-10`}>
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <span className="text-sm font-bold text-slate-600">Question {answers.length + 1} of 6</span>
                      <div className="flex items-center gap-2 font-bold text-slate-800">
                        <Clock size={16} />
                        <span className={timer < 4 ? 'text-red-600' : ''}>{timer}s</span>
                      </div>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-orange-400 to-[#ff4d00] transition-all"
                        style={{ width: `${(timer / 10) * 100}%` }}
                      />
                    </div>
                    <h2 className="mt-8 text-xl font-bold text-slate-900">{adaptiveQuestions[currentQuestionIndex].question}</h2>
                    <div className="mt-6 flex flex-col gap-3">
                      {adaptiveQuestions[currentQuestionIndex].options.map((opt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className="rounded-xl border-2 border-slate-100 bg-slate-50 px-4 py-4 text-left text-sm font-semibold text-slate-800 transition hover:border-orange-300 hover:bg-white"
                          onClick={() => handleAnswer(opt.charAt(0))}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div>
                    <DetailedQuizReport
                      quizAttempt={{ score: Math.round((quizScore / 6) * 100), passed: quizScore >= 5, answers: answers }}
                    />
                    <div className="mt-8 flex justify-center gap-4">
                      {quizScore >= 5 ? (
                        <button type="button" className={`${btnPrimary} px-8 py-4 text-lg`} onClick={() => setActiveStage('interview')}>
                          Proceed to Interview <ArrowRight size={18} />
                        </button>
                      ) : (
                        <button type="button" className={btnOutline} onClick={() => setActiveStage('match')}>
                          Back to Job Matcher
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeStage === 'interview' && (
              <div className={`${glass} p-8 text-center sm:p-10`}>
                <Briefcase size={64} className="mx-auto text-emerald-500" />
                <h2 className="mt-4 text-2xl font-black text-slate-900">Final Stage: AI Interview</h2>
                <p className="mt-2 text-slate-600">
                  You have cleared all technical hurdles. A real-time AI agent is ready to interview you.
                </p>
                <button type="button" className={`${btnSuccess} mt-6 px-8 py-4 text-lg`} onClick={() => navigate('/interview')}>
                  Start AI Interview Round
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default JobDetails;
