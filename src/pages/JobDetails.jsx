import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Upload, CheckCircle, Sparkles, Briefcase, 
  AlertCircle, BookOpen, FileText, Clock, Trophy, ArrowRight, XCircle
} from 'lucide-react';
import DetailedATSReport from '../components/DetailedATSReport';
import DetailedQuizReport from '../components/DetailedQuizReport';
import Sidebar from '../components/Sidebar';
import SuccessModal from '../components/SuccessModal';
import './Dashboard.css';
import './JobDetails.css';
import './Quiz.css';
import API_BASE_URL from '../apiConfig';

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
  const [showSuccessModal, setShowSuccessModal] = useState(false);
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
      <div className="experience-flow-container animate-fade-in">
        <div className="flow-steps">
          {stages.map((s, i) => {
            const isCompleted = stages.findIndex(st => st.id === highestStage) > i || (s.id === 'match' && matchComplete) || (s.id === 'ats' && matchComplete) || (s.id === 'quiz' && ((quizStep === 'result' && quizScore >= 5) || quizAttemptData?.passed));
            const isActive = activeStage === s.id;
            const isLocked = stages.findIndex(st => st.id === highestStage) < i;

            return (
              <React.Fragment key={s.id}>
                <div 
                  className={`flow-step-item ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''} ${isLocked ? 'locked' : ''}`}
                  onClick={() => !isLocked && setActiveStage(s.id)}
                >
                  <div className="step-icon-wrapper">
                    {isCompleted ? <CheckCircle size={22} /> : s.icon}
                  </div>
                  <div className="step-info">
                    <span className="step-subtext">{s.sub}</span>
                    <span className="step-label">{s.label}</span>
                  </div>
                </div>
                {i < stages.length - 1 && (
                    <div className={`flow-divider ${isCompleted ? 'completed' : ''}`}>
                        <div className="divider-line"></div>
                    </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    );
  };

  if (!job) return <div className="loading-state">Loading job details...</div>;

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main job-details-main">
        <div className="back-nav animate-fade-in">
          <button className="btn-icon-text back-btn" onClick={() => navigate('/dashboard')}>
            <ArrowLeft size={20} /> Back to Jobs
          </button>
        </div>

        <div className="job-details-container animate-fade-in">
          {/* Hero Section */}
          <div className="job-header glass-panel">
            <div className="job-title-row">
              <h2>{job.title}</h2>
              <span className="job-type">{job.employmentType?.replace(/_/g, ' ') || job.type}</span>
            </div>
            <p className="job-company-location">
              {job.company_name || job.company} • {(Array.isArray(job?.location) ? job.location : [job?.location || 'Remote']).join(' | ')}
            </p>
          </div>

          {/* Integrated Flow */}
          {renderStageFlow()}

          <div className="stage-content-wrapper animate-fade-in">
            {activeStage === 'match' && (
              <div className="details-grid">
                <div className="jd-section glass-panel">
                  <div className="section-header">
                    <h3><Briefcase size={24} className="text-primary" /> Job Description</h3>
                    <div className="job-highlights-grid">
                      <div className="highlight-item">
                        <span className="h-label">Work Mode</span>
                        <span className="h-value">{job.workMode}</span>
                      </div>
                      <div className="highlight-item">
                        <span className="h-label">Experience</span>
                        <span className="h-value">{job.experienceLevel}</span>
                      </div>
                      <div className="highlight-item">
                        <span className="h-label">Salary (Full-time)</span>
                        <span className="h-value">
                          {job.salaryRangeFullTime ? `${job.salaryRangeFullTime.currency} ${job.salaryRangeFullTime.min.toLocaleString()} - ${job.salaryRangeFullTime.max.toLocaleString()}` : "Not Disclosed"}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="jd-content mt-6">
                    <div className="jd-description-text">
                      <p>{job.description}</p>
                    </div>

                    {job.requiredSkills && job.requiredSkills.length > 0 && (
                      <div className="jd-skills-section mt-6">
                        <h4 className="flex items-center gap-2 mb-3"><Trophy size={18} className="text-accent" /> Required Skills</h4>
                        <div className="skill-badges-flex">
                          {job.requiredSkills.map(skill => (
                            <span key={skill} className="skill-pill">{skill}</span>
                          ))}
                        </div>
                      </div>
                    )}

                    {job.education && (
                      <div className="jd-education-section mt-6">
                        <h4 className="flex items-center gap-2 mb-3"><BookOpen size={18} className="text-primary" /> Education Requirements</h4>
                        <div className="edu-details">
                          <p><strong>Qualification:</strong> {job.education.ugBranch?.join(', ') || 'Any Graduate'}</p>
                          <p><strong>Passing Years:</strong> {job.education.passingYearFrom} - {job.education.passingYearTo}</p>
                          <p><strong>Min. Percentage:</strong> {job.education.minimumPercentage}%</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="match-section glass-panel">
                  <h3><Sparkles size={24} className="text-accent" /> Resume Compatibility</h3>
                  <p className="subtitle mb-4">Our AI reads every line the same way a real recruiter would. Match your profile to unlock the next stage.</p>
                  
                  {uiError && <div className="ui-error-message"><AlertCircle size={18} /> {uiError}</div>}
                  
                  <div className="resume-upload-area mb-4">
                    <input type="file" ref={fileInputRef} style={{display:'none'}} onChange={handleFileChange} />
                    <div className="upload-placeholder" onClick={() => fileInputRef.current?.click()}>
                      <div className="upload-icon-circle">
                        <Upload size={32} />
                      </div>
                      <div className="upload-text">
                        <span>{resumeFile ? resumeFile.name : "Drop your resume here"}</span>
                        <p>Support for PDF, DOCX (Max 5MB)</p>
                      </div>
                    </div>
                    <div className="or-divider">OR PASTE RESUME</div>
                    <textarea 
                        className="resume-textarea" 
                        placeholder="Paste your professional summary or full resume text here..."
                        rows={8}
                        value={resumeText}
                        onChange={e => setResumeText(e.target.value)}
                    />
                  </div>
                  <button 
                    className={`btn btn-primary w-full ${isMatching ? 'loading' : ''}`}
                    onClick={handleMatchResume}
                    disabled={isMatching || (matchComplete && currentScore >= 75)}
                  >
                    {isMatching ? (
                        <div className="flex items-center justify-center gap-2">
                            <div className="spinner-small"></div> Analyzing Profile...
                        </div>
                    ) : matchComplete && currentScore >= 75 ? (
                        "✅ MATCHED: " + currentScore + "%"
                    ) : (
                        "Calculate ATS Compatibility"
                    )}
                  </button>
                </div>
              </div>
            )}

            {activeStage === 'ats' && (
              <div className="ats-report-stage animate-fade-in">
                <div className="ats-status-banner glass-panel mb-4">
                  <div className="status-flex">
                    <div className="score-badge-container">
                      <div className="score-badge">
                        <span className="score-val">{currentScore}%</span>
                        <span className="score-label">ATS Score</span>
                      </div>
                      <div className="score-progress-wrapper">
                        <div className="score-progress-bar">
                          <div 
                            className="score-progress-fill" 
                            style={{ width: `${currentScore}%` }}
                          >
                            <span className="fire-emoji">🔥</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="status-text">
                      <h3 className={currentScore >= 75 ? "status-success" : "status-error"}>
                        {currentScore >= 75 ? "✅ ATS Cleared!" : "❌ Below Threshold"}
                      </h3>
                      <p className="status-desc">
                        {currentScore >= 75 
                          ? "Your profile is a strong match. Quiz stage unlocked." 
                          : "Your resume needs a few more keywords to stand out to recruiters."}
                      </p>
                      {currentScore < 75 && (
                        <div className="motivational-quote">
                          <Sparkles size={16} className="quote-icon" />
                          <span>Don't worry! Make changes by looking at the suggestions below and reupload. You've got this!</span>
                        </div>
                      )}
                    </div>
                    {currentScore >= 75 && (
                        <button className="btn btn-success ml-auto" onClick={() => setActiveStage('quiz')}>
                            Proceed to Quiz <ArrowRight size={18} />
                        </button>
                    )}
                  </div>
                </div>
                {atsResult && <DetailedATSReport report={atsResult} />}
              </div>
            )}

            {activeStage === 'quiz' && (
              <div className="quiz-stage-container animate-fade-in">
                {quizStep === 'rejected' ? (
                    <div className="quiz-card glass-panel text-center p-5 animate-fade-in">
                        <XCircle size={64} className="text-error mb-3" />
                        <h2>Application Withdrawn</h2>
                        <p className="mt-3">
                            {quizAttemptData?.feedback || "Sorry, these are mandatory requirements for this position. Because you don't meet these criteria at this time, we cannot proceed with your application."}
                        </p>
                        <div className="flex gap-3 justify-center mt-4">
                            <button className="btn btn-outline" onClick={() => navigate('/dashboard')}>Back to Dashboard</button>
                            <button className="btn btn-primary" onClick={() => setActiveStage('match')}>View Job Again</button>
                        </div>
                    </div>
                ) : quizAttempted ? (
                    <div className="quiz-card glass-panel text-center p-5 animate-fade-in">
                        {quizAttemptData?.passed ? (
                            <CheckCircle size={64} className="text-success mb-3" />
                        ) : (
                            <AlertCircle size={64} className="text-primary mb-3" />
                        )}
                        <h2>{quizAttemptData?.passed ? "Assessment Cleared!" : "Assessment Result"}</h2>
                        <div className="final-score-display">
                            <span className="score-big">{quizAttemptData ? Math.round((quizAttemptData.score / 100) * 6) : 0}</span>/6
                        </div>
                        <p className="mt-2 text-muted">
                            {quizAttemptData?.feedback}
                        </p>
                        {quizAttemptData?.passed ? (
                            <button className="btn btn-primary mt-4" onClick={() => setActiveStage('interview')}>
                                Proceed to Interview <ArrowRight size={18} />
                            </button>
                        ) : (
                            <button className="btn btn-outline mt-4" onClick={() => setActiveStage('match')}>Back to Job Details</button>
                        )}
                    </div>
                ) : !quizData ? (
                    <div className="quiz-start-view glass-panel text-center p-5">
                        <BookOpen size={64} className="text-accent mb-3" />
                        <h2>Technical Assessment</h2>
                        <p>6 Adaptive questions. 10 seconds each. One shot.</p>
                        <button className={`btn btn-primary btn-lg mt-4 ${isQuizLoading ? 'loading' : ''}`} onClick={startQuiz}>
                            {isQuizLoading ? "Preparing Quiz..." : "Start Assessment Now"}
                        </button>
                    </div>
                ) : quizStep === 'screening' && screeningQuestions.length > 0 ? (
                    <div className="quiz-card glass-panel text-center p-5 animate-fade-in">
                        <div className="step-badge mb-3">Requirement {currentScreeningIndex + 1}/{screeningQuestions.length}</div>
                        <h4 className="text-accent mb-2 uppercase text-xs tracking-widest">{screeningQuestions[currentScreeningIndex].category}</h4>
                        <h2>{screeningQuestions[currentScreeningIndex].question}</h2>
                        <div className="flex gap-4 justify-center mt-6">
                            <button className="btn btn-success px-8" onClick={() => handleScreeningResponse('Yes')}>Yes, I Agree</button>
                            <button className="btn btn-success px-8" onClick={() => handleScreeningResponse('No')}>No</button>
                        </div>
                    </div>
                ) : quizStep === 'mcq' ? (
                    <div className="quiz-card glass-panel">
                        <div className="quiz-header">
                            <span className="q-progress">Question {answers.length + 1} of 6</span>
                            <div className="timer-pill">
                                <Clock size={16} />
                                <span className={timer < 4 ? 'text-red' : ''}>{timer}s</span>
                            </div>
                        </div>
                        <div className="timer-line">
                            <div className="timer-fill" style={{width: `${(timer/10)*100}%`}}></div>
                        </div>
                        <h2 className="q-text mt-4">{adaptiveQuestions[currentQuestionIndex].question}</h2>
                        <div className="options-stack mt-4">
                            {adaptiveQuestions[currentQuestionIndex].options.map((opt, idx) => (
                                <button key={idx} className="option-row" onClick={() => handleAnswer(opt.charAt(0))}>
                                    {opt}
                                </button>
                            ))}
                        </div>
                    </div>
                ) : (
                     <div className="animate-fade-in">
                        <DetailedQuizReport quizAttempt={{ score: Math.round((quizScore/6)*100), passed: quizScore >= 5, answers: answers }} />
                        
                        <div className="actions mt-6 flex justify-center gap-4">
                            {quizScore >= 5 ? (
                                <button className="btn btn-primary btn-lg" onClick={() => setActiveStage('interview')}>
                                    Proceed to Interview <ArrowRight size={18} />
                                </button>
                            ) : (
                                <button className="btn btn-outline" onClick={() => setActiveStage('match')}>Back to Job Matcher</button>
                            )}
                        </div>
                    </div>
                )}
              </div>
            )}

            {activeStage === 'interview' && (
              <div className="interview-stage animate-fade-in">
                <div className="interview-card glass-panel text-center p-5">
                    <Briefcase size={64} className="text-success mb-3" />
                    <h2>Final Stage: AI Interview</h2>
                    <p>You have cleared all technical hurdles. A real-time AI agent is ready to interview you.</p>
                    <button className="btn btn-success btn-lg mt-4" onClick={() => navigate('/interview')}>
                        Start AI Interview Round
                    </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default JobDetails;
