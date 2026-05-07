import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Upload, CheckCircle, Sparkles, Briefcase, 
  AlertCircle, BookOpen, FileText, Clock, Trophy, ArrowRight, XCircle, Calendar
} from 'lucide-react';
import DetailedATSReport from '../components/DetailedATSReport';
import DetailedQuizReport from '../components/DetailedQuizReport';
import Sidebar from '../components/Sidebar';
import SuccessModal from '../components/SuccessModal';
import VideoQuestion from '../components/VideoQuestion';
import './Dashboard.css';
import './JobDetails.css';
import './Quiz.css';
import API_BASE_URL from '../apiConfig';
import { supabase } from '../supabaseClient';

const JobDetails = () => {
  const TOTAL_QUESTIONS = 7;
  const PASS_PERCENT = 70;
  const PASS_MIN_SCORE = Math.ceil((TOTAL_QUESTIONS * PASS_PERCENT) / 100);

  const { id } = useParams();
  const BASE_URL = API_BASE_URL;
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
  const [timer, setTimer] = useState(15);
  const [answers, setAnswers] = useState([]);
  const [quizScore, setQuizScore] = useState(0);
  const [showVideoRound, setShowVideoRound] = useState(false);
  const [adaptiveQuestions, setAdaptiveQuestions] = useState([]);
  const timerRef = useRef(null);
  const [isQuizLoading, setIsQuizLoading] = useState(false);
  const [quizAttempted, setQuizAttempted] = useState(false);
  const [quizAttemptData, setQuizAttemptData] = useState(null);
  const [screeningQuestions, setScreeningQuestions] = useState([]);
  const [currentScreeningIndex, setCurrentScreeningIndex] = useState(0);
  const [showScreeningButtons, setShowScreeningButtons] = useState(false);

  // Interview Slots State
  const [interviewSubStage, setInterviewSubStage] = useState('idle');
  // values: 'idle' | 'initializing' | 'selecting' | 'booking' | 'booked' | 'error'
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [bookedInterview, setBookedInterview] = useState(null);
  const [interviewError, setInterviewError] = useState('');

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

    (async () => {
      try {
        // Check sessionStorage cache first (instant)
        const cached = sessionStorage.getItem(`interviewBooking_${id}`);
        if (cached) {
          setBookedInterview(JSON.parse(cached));
          setInterviewSubStage('booked');
          return;
        }
        // Check database for persistent booking
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;
        const res = await fetch(`${API_BASE_URL}/interviews/my-booking?job_id=${id}`, {
          headers: { 'Authorization': `Bearer ${session.access_token}` }
        });
        const data = await res.json();
        if (data.booking?.interview_link) {
          const b = {
            interviewLink: data.booking.interview_link,
            slotTime: data.booking.interview_slot_time,
            endTime: data.booking.slot_end_time,
            date: data.booking.interview_slot_time?.split('T')[0]
          };
          setBookedInterview(b);
          sessionStorage.setItem(`interviewBooking_${id}`, JSON.stringify(b));
          setInterviewSubStage('booked');
        }
      } catch (e) {
        console.error('Booking check failed:', e);
      }
    })();
  }, [id]);

  // Delay screening buttons
  useEffect(() => {
    if (quizStep === 'screening') {
      setShowScreeningButtons(false);
      const timer = setTimeout(() => {
        setShowScreeningButtons(true);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [quizStep, currentScreeningIndex]);



  // Fetch Slots when reaching interview stage
  useEffect(() => {
    if (activeStage === 'interview' && interviewSubStage === 'idle') {
      fetchAvailableSlots();
    }
  }, [activeStage, interviewSubStage]);

  const handleProceedToInterview = async () => {
    // If already booked, just show the interview stage
    if (interviewSubStage === 'booked') {
      setActiveStage('interview');
      return;
    }

    setActiveStage('interview');
    setInterviewSubStage('initializing');
    setInterviewError('');

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      const initRes = await fetch(`${API_BASE_URL}/interviews/initialize`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          student_id: sessionStorage.getItem('userId'),
          student_email: sessionStorage.getItem('userEmail'),
          student_name: sessionStorage.getItem('userName'),
          job_id: id
        })
      });

      if (!initRes.ok) throw new Error('Could not initialize interview. Please try again.');
      await fetchAvailableSlots(token);

    } catch (err) {
      setInterviewError(err.message);
      setInterviewSubStage('error');
    }
  };

  const fetchAvailableSlots = async (tokenArg) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = tokenArg || session?.access_token;

      const res = await fetch(`${API_BASE_URL}/interviews/slots?job_id=${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();

      // data is array from external platform
      const slots = Array.isArray(data) ? data : (data.slots || []);
      const now = new Date();
      const future = slots.filter(s => new Date(s.slot_time || s.slot_datetime) > now);

      if (future.length === 0) {
        setInterviewError('No slots available right now. Please check back later.');
        setInterviewSubStage('error');
        return;
      }

      setAvailableSlots(future);
      const firstDate = new Date(future[0].slot_time).toDateString();
      setSelectedDate(firstDate);
      setInterviewSubStage('selecting');

    } catch (err) {
      setInterviewError('Could not load interview slots. Please try again.');
      setInterviewSubStage('error');
    }
  };

  const handleBookSlot = async () => {
    if (!selectedSlot) return;
    setInterviewSubStage('booking');

    try {
      const { data: { session } } = await supabase.auth.getSession();

      const res = await fetch(`${API_BASE_URL}/interviews/book`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({
          student_id: sessionStorage.getItem('userId'),
          student_email: sessionStorage.getItem('userEmail'),
          student_name: sessionStorage.getItem('userName'),
          job_id: id,
          slot_id: selectedSlot.slot_id
        })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || 'Booking failed. Please try a different slot.');
      }

      const data = await res.json();
      const bookingData = {
        interviewLink: data.interviewLink,
        bookingToken: data.bookingToken,
        slotTime: data.slotTime,
        endTime: data.endTime,
        date: data.date
      };

      setBookedInterview(bookingData);
      sessionStorage.setItem(`interviewBooking_${id}`, JSON.stringify(bookingData));
      setInterviewSubStage('booked');

    } catch (err) {
      setInterviewError(err.message);
      setInterviewSubStage('error');
    }
  };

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
      saveQuizResults(TOTAL_QUESTIONS, 0, [{ type: 'screening_failure', category: failedCategory }], `Withdrawn: Did not meet mandatory ${failedCategory} requirements.`);
      setQuizStep('rejected');
    } else {
      if (currentScreeningIndex < screeningQuestions.length - 1) {
        setCurrentScreeningIndex(prev => prev + 1);
      } else {
        setQuizStep('mcq');
        setTimer(15);
      }
    }
  };

  const startTimer = () => {
    setTimer(15);
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimer(prev => {
        if (prev <= 1) {
            handleAnswer(null);
            return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  useEffect(() => {
      if (quizStep === 'mcq' && !showVideoRound) {
          startTimer();
      }
      return () => clearInterval(timerRef.current);
  }, [quizStep, showVideoRound, currentQuestionIndex]);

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

    // Trigger Video Round after 3rd question
    if (newAnswers.length === 3 && !showVideoRound) {
       setShowVideoRound(true);
       clearInterval(timerRef.current);
       return;
    }

    if (newAnswers.length < TOTAL_QUESTIONS) {
      const nextDiff = getNextDifficulty(isCorrect, currentQ.difficulty, newAnswers);
      const nextQ = getNextQuestionFromPool(nextDiff, newAnswers.map(a => a.qId), quizData.mcqs);
      setAdaptiveQuestions([...adaptiveQuestions, nextQ]);
      setCurrentQuestionIndex(prev => prev + 1);
      startTimer();
    } else {
      clearInterval(timerRef.current);
      setQuizStep('result');
      const finalScoreCount = isCorrect ? quizScore + 1 : quizScore;
      saveQuizResults(TOTAL_QUESTIONS, finalScoreCount, newAnswers);
    }
  };

  const handleVideoComplete = async (videoBlob, transcript) => {
     try {
         const response = await fetch(`${API_BASE_URL}/quiz/evaluate-communication`, {
             method: 'POST',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify({
                 job_id: job?.id || 'unknown',
                 transcript: transcript
             })
         });
         const result = await response.json();

         setShowVideoRound(false);
         const videoAnswer = {
            qId: 'video_comm_1',
            correct: result.score === 1,
            user_answer: transcript,
            question: 'Communication Challenge: Explain why you are a great fit.',
            options: ['Video Submitted'],
            correct_answer: 'Professional and coherent pitch',
            difficulty: 'medium',
            feedback: result.feedback
         };
         setAnswers(prev => [...prev, videoAnswer]);
         if (result.score === 1) {
             setQuizScore(prev => prev + 1);
         }
         
     } catch (err) {
         console.error("Failed to evaluate video:", err);
         setShowVideoRound(false);
         // Fallback on failure
         setAnswers(prev => [...prev, {
            qId: 'video_comm_1', correct: true, user_answer: transcript, question: 'Communication Challenge', options: [], correct_answer: 'Passed', difficulty: 'medium'
         }]);
         setQuizScore(prev => prev + 1);
     }

     // Resume MCQ
     const nextDiff = getNextDifficulty(true, 'medium', answers);
     const nextQ = getNextQuestionFromPool(nextDiff, [...answers.map(a => a.qId), 'video_comm_1'], quizData.mcqs);
     setAdaptiveQuestions([...adaptiveQuestions, nextQ]);
     setCurrentQuestionIndex(prev => prev + 1);
     startTimer();
  };

  const getNextDifficulty = (lastCorrect, lastDiff, currentAnswers) => {
    if (lastCorrect) {
      if (lastDiff === 'easy') return 'medium';
      return 'hard';
    } else {
      const recentFailures = currentAnswers.filter(a => !a.correct && quizData.mcqs.find(q => q.id === a.qId)?.difficulty === 'medium');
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
    const passed = (finalScore / total) >= (PASS_PERCENT / 100);
    const userId = sessionStorage.getItem('userId');
    
    let feedback = customFeedback;
    if (!feedback) {
        feedback = passed 
            ? `Cleared: Successfully met requirements and passed technical assessment with ${finalScore}/${total}.`
            : `Failed: Scored ${finalScore}/${total}. Minimum ${PASS_MIN_SCORE} correct answers (${PASS_PERCENT}%) required to pass.`;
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
            const isCompleted = stages.findIndex(st => st.id === highestStage) > i || (s.id === 'match' && matchComplete) || (s.id === 'ats' && matchComplete) || (s.id === 'quiz' && ((quizStep === 'result' && quizScore >= PASS_MIN_SCORE) || quizAttemptData?.passed));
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
                            <span className="score-big">{quizAttemptData ? Math.round((quizAttemptData.score / 100) * TOTAL_QUESTIONS) : 0}</span>/{TOTAL_QUESTIONS}
                        </div>
                        <p className="mt-2 text-muted">
                            {quizAttemptData?.feedback}
                        </p>
                        {quizAttemptData?.passed ? (
                            <button 
                                className={`btn btn-primary mt-4 ${interviewSubStage === 'initializing' ? 'loading' : ''}`} 
                                onClick={handleProceedToInterview}
                                disabled={interviewSubStage === 'initializing'}
                            >
                                {interviewSubStage === 'initializing' ? "Setting up platform..." : "Proceed to Interview"} <ArrowRight size={18} />
                            </button>
                        ) : (
                            <button className="btn btn-outline mt-4" onClick={() => setActiveStage('match')}>Back to Job Details</button>
                        )}
                    </div>
                ) : !quizData ? (
                    <div className="quiz-start-view glass-panel text-center p-5">
                        <BookOpen size={64} className="text-accent mb-3" />
                        <h2>Technical Assessment</h2>
                        <p>{TOTAL_QUESTIONS} total rounds (including communication). 15 seconds each MCQ. One shot.</p>
                        <button className={`btn btn-primary btn-lg mt-4 ${isQuizLoading ? 'loading' : ''}`} onClick={startQuiz}>
                            {isQuizLoading ? "Preparing Quiz..." : "Start Assessment Now"}
                        </button>
                    </div>
                ) : quizStep === 'screening' && screeningQuestions.length > 0 ? (
                    <div className="quiz-card glass-panel text-center p-5 animate-fade-in">
                        <div className="step-badge mb-3">Requirement {currentScreeningIndex + 1}/{screeningQuestions.length}</div>
                        <h4 className="text-accent mb-2 uppercase text-xs tracking-widest">{screeningQuestions[currentScreeningIndex].category}</h4>
                        <h2>{screeningQuestions[currentScreeningIndex].question}</h2>
                        <div className="flex gap-4 justify-center mt-6" style={{ minHeight: '48px' }}>
                            {showScreeningButtons && (
                                <>
                                    <button className="btn btn-success px-8 animate-fade-in" onClick={() => handleScreeningResponse('Yes')}>Yes, I Agree</button>
                                    <button className="btn btn-success px-8 animate-fade-in" onClick={() => handleScreeningResponse('No')}>No</button>
                                </>
                            )}
                        </div>
                    </div>
                ) : quizStep === 'mcq' ? (
                  <div className="job-quiz animate-fade-in">
                    <div className="quiz-card glass-panel">
                      {showVideoRound ? (
                        <VideoQuestion onComplete={handleVideoComplete} />
                      ) : (
                        <>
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
                            <div className="timer-bar" style={{ width: `${(timer / 15) * 100}%` }}></div>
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
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                     <div className="animate-fade-in">
                        <DetailedQuizReport quizAttempt={{ score: Math.round((quizScore / TOTAL_QUESTIONS) * 100), passed: quizScore >= PASS_MIN_SCORE, answers: answers }} />
                        
                        <div className="actions mt-6 flex justify-center gap-4">
                            {quizScore >= PASS_MIN_SCORE ? (
                                <button 
                                    className={`btn btn-primary btn-lg ${interviewSubStage === 'initializing' ? 'loading' : ''}`} 
                                    onClick={handleProceedToInterview}
                                    disabled={interviewSubStage === 'initializing'}
                                >
                                    {interviewSubStage === 'initializing' ? "Setting up platform..." : "Proceed to Interview"} <ArrowRight size={18} />
                                </button>
                            ) : (
                                <button className="btn btn-outline" onClick={() => setActiveStage('match')}>Back to Job Matcher</button>
                            )}
                        </div>
                    </div>
                )}
              </div>
            )}

            {activeStage === 'interview' && (() => {
              // Group slots by date
              const slotsByDate = availableSlots.reduce((acc, slot) => {
                const key = new Date(slot.slot_time).toDateString();
                if (!acc[key]) acc[key] = [];
                acc[key].push(slot);
                return acc;
              }, {});
              const dateKeys = Object.keys(slotsByDate);

              return (
                <div className="interview-stage animate-fade-in">
                  <div className="interview-card glass-panel">
                    {(interviewSubStage === 'idle' || interviewSubStage === 'initializing') && (
                      <div className="interview-init-card">
                        <div className="interview-spinner mx-auto mb-4"></div>
                        <h3>Setting up your interview...</h3>
                        <p>Enrolling you and preparing available time slots for this role. Just a moment.</p>
                      </div>
                    )}

                    {interviewSubStage === 'selecting' && (
                      <div className="slot-selection-wrapper">
                        <h3>Choose Your Interview Slot</h3>
                        <p className="mb-4 text-muted">Select a date and time that works for you</p>
                        
                        <div className="slot-date-tabs">
                          {dateKeys.map(dateKey => (
                            <button
                              key={dateKey}
                              className={`slot-date-tab ${selectedDate === dateKey ? 'active' : ''}`}
                              onClick={() => { setSelectedDate(dateKey); setSelectedSlot(null); }}
                            >
                              {new Date(dateKey).toLocaleDateString('en-IN', { 
                                weekday: 'short', month: 'short', day: 'numeric' 
                              })}
                            </button>
                          ))}
                        </div>

                        <div className="slot-time-grid mt-6">
                          {(slotsByDate[selectedDate] || []).map(slot => {
                            const isFull = slot.available === 0;
                            const isSelected = selectedSlot?.slot_id === slot.slot_id;
                            return (
                              <button
                                key={slot.slot_id}
                                className={`slot-time-btn ${isSelected ? 'selected' : ''} ${isFull ? 'full' : ''}`}
                                disabled={isFull}
                                onClick={() => setSelectedSlot(slot)}
                              >
                                <span className="slot-time-label font-bold text-lg">
                                  {new Date(slot.slot_time).toLocaleTimeString('en-IN', { 
                                    hour: '2-digit', minute: '2-digit' 
                                  })}
                                </span>
                                <span className={`slot-capacity-label ${slot.available <= 5 ? 'low' : ''} ${isFull ? 'full' : ''}`}>
                                  {isFull ? 'Full' : `${slot.available} spots left`}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        <button
                          className="slot-confirm-btn"
                          disabled={!selectedSlot}
                          onClick={handleBookSlot}
                        >
                          Confirm & Book This Slot
                        </button>

                        <button className="slot-refresh-btn" onClick={() => fetchAvailableSlots()}>
                          Refresh slots
                        </button>
                      </div>
                    )}

                    {interviewSubStage === 'booking' && (
                      <div className="interview-init-card">
                        <div className="interview-spinner mx-auto mb-4"></div>
                        <h3>Securing your slot...</h3>
                        <p>Please wait while we confirm your booking.</p>
                      </div>
                    )}

                    {interviewSubStage === 'booked' && (
                      <div className="interview-booked-card p-6 text-center">
                        <div className="booked-icon mb-4" style={{ fontSize: '48px' }}>✅</div>
                        <h3>Interview Scheduled!</h3>
                        <p className="booked-slot-time my-3 font-semibold text-lg text-success">
                          {new Date(bookedInterview?.slotTime).toLocaleString('en-IN', { 
                            dateStyle: 'full', timeStyle: 'short' 
                          })}
                        </p>
                        {bookedInterview?.interviewLink ? (
                          <>
                            <button 
                              className="join-interview-btn"
                              onClick={() => window.open(bookedInterview.interviewLink, '_blank')}
                            >
                              Join Interview Room
                            </button>
                            <button
                              className="view-report-btn"
                              onClick={() => navigate(`/dashboard/job/${id}/interview-report`)}
                            >
                              View Interview Report
                            </button>
                          </>
                        ) : (
                          <p>Your slot is confirmed. The interview link will be sent to your email.</p>
                        )}
                        <p className="booked-email-note">
                          A confirmation has been sent to your registered email.
                        </p>
                        {bookedInterview?.slotTime && (
                          <a 
                            className="add-calendar-btn"
                            href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=AI+Interview+-+SkilliFire&dates=${
                              new Date(bookedInterview.slotTime).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
                            }/${
                              new Date(bookedInterview.endTime || bookedInterview.slotTime).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
                            }&details=Join+here:+${encodeURIComponent(bookedInterview.interviewLink || '')}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            + Add to Google Calendar
                          </a>
                        )}
                      </div>
                    )}

                    {interviewSubStage === 'error' && (
                      <div className="interview-error-card text-center p-6">
                        <div className="error-icon mb-4" style={{ fontSize: '48px' }}>❌</div>
                        <h3>Something went wrong</h3>
                        <p className="my-3 text-red-500">{interviewError}</p>
                        <button 
                          className="interview-retry-btn"
                          onClick={() => {
                            setInterviewError('');
                            fetchAvailableSlots();
                          }}
                        >
                          Try Again
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </main>
    </div>
  );
};

export default JobDetails;
