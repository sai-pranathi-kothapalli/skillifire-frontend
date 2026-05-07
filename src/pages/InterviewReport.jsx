import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import API_BASE_URL from '../apiConfig';
import './InterviewReport.css';

const InterviewReport = () => {
  const { id } = useParams(); // job_id
  const navigate = useNavigate();
  
  const [reportData, setReportData] = useState(null);
  const [reportStatus, setReportStatus] = useState('loading'); // 'loading' | 'pending' | 'report_ready' | 'not_booked' | 'error'
  const [error, setError] = useState('');
  const [jobTitle, setJobTitle] = useState('');

  // Fetch job details to display real job title
  useEffect(() => {
    const fetchJobDetails = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const res = await fetch(`${API_BASE_URL}/jobs/${id}`, {
          headers: { 'Authorization': `Bearer ${session?.access_token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setJobTitle(data.title || data.role || '');
        }
      } catch (err) {
        console.error("Failed to fetch job title:", err);
      }
    };
    fetchJobDetails();
  }, [id]);

  useEffect(() => {
    fetchReport();
  }, [id]);

  const fetchReport = async (isSimulate = false) => {
    setReportStatus('loading');
    setError('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const url = `${API_BASE_URL}/interviews/report?job_id=${id}${isSimulate ? '&simulate=true' : ''}`;
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${session?.access_token}` }
      });
      
      if (!res.ok) {
        throw new Error('Failed to load report');
      }
      
      const data = await res.json();
      setReportStatus(data.status); // 'pending' | 'report_ready' | 'not_booked'
      
      if (data.report) {
        setReportData(data);
      }
    } catch (err) {
      setReportStatus('error');
      setError('Could not load report. Please try again.');
    }
  };

  const getScoreColor = (score) => {
    if (score === null || score === undefined) return '#94a3b8'; // Slate 400 fallback
    if (score >= 70) return '#22c55e'; // Green
    if (score >= 50) return '#f97316'; // Orange
    return '#ef4444'; // Red
  };

  if (reportStatus === 'loading') {
    return (
      <div className="report-loading-container">
        <div className="report-spinner"></div>
        <p className="loading-text">Loading your interview report...</p>
      </div>
    );
  }

  if (reportStatus === 'not_booked') {
    return (
      <div className="report-state-container">
        <div className="not-booked-card">
          <div className="state-icon">🚫</div>
          <h2>No Interview Found</h2>
          <p>You haven't scheduled or booked any interview for this job description yet.</p>
          <div className="state-actions">
            <button className="back-btn" onClick={() => navigate(-1)}>
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (reportStatus === 'pending') {
    return (
      <div className="report-state-container">
        <div className="pending-card">
          <div className="state-icon animated-bounce">⏳</div>
          <h2>Report Not Ready Yet</h2>
          <p>
            Your interview report is currently being generated. This process typically takes a few 
            minutes after completing your interview.
          </p>
          <div className="state-actions">
            <button className="rejoin-btn" onClick={() => fetchReport(false)}>
              Check Again
            </button>
            <button className="simulate-btn" onClick={() => fetchReport(true)}>
              Simulate AI Evaluation (Demo)
            </button>
            <button className="back-btn" onClick={() => navigate(`/dashboard/job/${id}`)}>
              Go Back to Job
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (reportStatus === 'error' || !reportData || !reportData.report) {
    return (
      <div className="report-state-container">
        <div className="not-booked-card">
          <div className="state-icon">⚠️</div>
          <h2>Something Went Wrong</h2>
          <p className="error-text">{error || 'Could not load your interview scorecard.'}</p>
          <div className="state-actions">
            <button className="rejoin-btn" onClick={fetchReport}>
              Try Again
            </button>
            <button className="back-btn" onClick={() => navigate(-1)}>
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { report, interview_link } = reportData;
  const overallScore = report.overall_score;

  // Horizontal metric score values and tags
  const breakdownMetrics = [
    { label: 'Communication Quality', value: report.communication_quality },
    { label: 'Technical Knowledge', value: report.technical_knowledge },
    { label: 'Problem Solving', value: report.problem_solving },
    { label: 'Coding Score', value: report.coding_score },
    { label: 'Confidence Level', value: report.confidence_level },
  ];

  return (
    <div className="report-page-wrapper">
      <div className="report-page">
        {/* HEADER CARD */}
        <div className="report-header-card">
          <div className="header-info">
            <span className="badge-completed">Interview Completed</span>
            <h2>{jobTitle || `Job ID: ${id}`}</h2>
            <p className="candidate-meta">
              <strong>Candidate:</strong> {report.booking?.name || 'N/A'} ({report.booking?.email || 'N/A'})
            </p>
            <p className="date-meta">
              <strong>Interview Date:</strong> {report.booking?.scheduled_at ? new Date(report.booking.scheduled_at).toLocaleString('en-IN', {
                dateStyle: 'full',
                timeStyle: 'short'
              }) : 'N/A'}
            </p>
          </div>
          <div className="overall-score-section">
            <p className="score-label">Overall Score</p>
            <div 
              className="overall-score"
              style={{ color: getScoreColor(overallScore) }}
            >
              {overallScore !== null ? `${overallScore.toFixed(1)}` : 'N/A'}
              <span className="score-denominator">/100</span>
            </div>
          </div>
        </div>

        {/* SCORE BREAKDOWN CARD */}
        <div className="score-breakdown-card">
          <h3>Performance Metrics</h3>
          <div className="metrics-list">
            {breakdownMetrics.map((metric, idx) => {
              const hasVal = metric.value !== null && metric.value !== undefined;
              return (
                <div key={idx} className="score-bar-row">
                  <span className="score-bar-label">{metric.label}</span>
                  <div className="score-bar-track">
                    <div 
                      className="score-bar-fill"
                      style={{ 
                        width: hasVal ? `${metric.value}%` : '0%', 
                        backgroundColor: getScoreColor(metric.value)
                      }}
                    />
                  </div>
                  <span 
                    className="score-bar-value"
                    style={{ color: getScoreColor(metric.value) }}
                  >
                    {hasVal ? `${metric.value}` : 'N/A'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* STRENGTHS & AREAS FOR IMPROVEMENT CARD */}
        <div className="strengths-card">
          <div className="strengths-column">
            <h4>✅ Strengths</h4>
            {report.strengths && report.strengths.length > 0 ? (
              <ul>
                {report.strengths.map((str, idx) => (
                  <li key={idx} className="strength-item">{str}</li>
                ))}
              </ul>
            ) : (
              <p className="no-items-text">No strengths noted.</p>
            )}
          </div>
          <div className="improvements-column">
            <h4>🔧 Areas for Improvement</h4>
            {report.areas_for_improvement && report.areas_for_improvement.length > 0 ? (
              <ul>
                {report.areas_for_improvement.map((imp, idx) => (
                  <li key={idx} className="improvement-item">{imp}</li>
                ))}
              </ul>
            ) : (
              <p className="no-items-text">No major improvements noted.</p>
            )}
          </div>
        </div>

        {/* OVERALL FEEDBACK CARD */}
        <div className="feedback-card">
          <h3>AI Detailed Feedback</h3>
          <p className="feedback-text">{report.overall_feedback || 'No detailed feedback provided.'}</p>
        </div>

        {/* ACTION BUTTONS */}
        <div className="report-actions">
          {interview_link && (
            <button 
              className="rejoin-btn"
              onClick={() => window.open(interview_link, '_blank')}
            >
              Rejoin Interview Room
            </button>
          )}
          <button className="back-btn" onClick={() => navigate('/dashboard')}>
            Back to Jobs
          </button>
        </div>
      </div>
    </div>
  );
};

export default InterviewReport;
