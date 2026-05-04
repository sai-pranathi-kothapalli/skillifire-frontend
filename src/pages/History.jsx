import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, ChevronRight, FileText, ArrowLeft } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import DetailedATSReport from '../components/DetailedATSReport';
import DetailedQuizReport from '../components/DetailedQuizReport';
import './Dashboard.css';
import './History.css';
import API_BASE_URL from '../apiConfig';

const History = () => {
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState(null);
  const [selectedQuiz, setSelectedQuiz] = useState(null);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    setIsLoading(true);
    try {
      const userId = sessionStorage.getItem('userId');
      if (!userId) {
        setIsLoading(false);
        return;
      }

      const response = await fetch(`${API_BASE_URL}/evaluations/${userId}`);
      const data = await response.json();
      
      if (data && data.history) {
        setHistory(data.history);
      }
    } catch (error) {
      console.error("Failed to fetch history:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  const getScoreStatus = (score) => {
    if (score >= 90) return 'Excellent Match';
    if (score >= 75) return 'Good Match';
    if (score >= 50) return 'Needs Work';
    return 'Poor Match';
  };

  // Helper to extract a job title from the JD preview if possible
  const getJobTitle = (jdPreview) => {
    if (!jdPreview || typeof jdPreview !== 'string') return 'Job Application';
    // Simple logic: the first line is often the title
    const firstLine = jdPreview.split('\n')[0].replace(/[#*]/g, '').trim();
    if (firstLine.length < 50 && firstLine.length > 0) return firstLine;
    return 'Job Application';
  };

  if (selectedReport) {
    return (
      <div className="dashboard-layout">
        <Sidebar />
        <main className="dashboard-main">
          <div className="report-view-header animate-fade-in" style={{ marginBottom: '24px' }}>
            <button className="btn btn-outline btn-sm btn-icon-text" onClick={() => setSelectedReport(null)}>
              <ArrowLeft size={16} /> Back to History
            </button>
          </div>
          <DetailedATSReport report={selectedReport} />
        </main>
      </div>
    );
  }

  if (selectedQuiz) {
    return (
      <div className="dashboard-layout">
        <Sidebar />
        <main className="dashboard-main">
          <div className="report-view-header animate-fade-in" style={{ marginBottom: '24px' }}>
            <button className="btn btn-outline btn-sm btn-icon-text" onClick={() => setSelectedQuiz(null)}>
              <ArrowLeft size={16} /> Back to History
            </button>
          </div>
          <DetailedQuizReport quizAttempt={selectedQuiz} />
        </main>
      </div>
    );
  }

  return (
    <div className="dashboard-layout">
      <Sidebar />

      {/* Main Content */}
      <main className="dashboard-main history-main">
        <div className="main-header animate-fade-in">
          <h1>ATS Evaluation History</h1>
          <p className="subtitle">
            Review your past resume evaluations, track your compatibility scores, and revisit improvement suggestions.
          </p>
        </div>

        <div className="history-container animate-fade-in animate-delay-1">
          {isLoading ? (
            <div className="loading-state">
              <div className="spinner"></div>
              <p>Loading your evaluation history...</p>
            </div>
          ) : history.length > 0 ? (
            <div className="history-list">
              {history.map((app) => (
                <div 
                  key={app.job_id} 
                  className="history-card glass-panel animate-fade-in"
                >
                  <div className="history-card-header-row">
                    <div className="history-details">
                      <h4>{app.ats_report ? getJobTitle(app.ats_report.job_description_preview) : 'Job Application'}</h4>
                      <p>Last activity on {formatDate(app.latest_activity)}</p>
                    </div>
                  </div>

                  <div className="history-status-grid mt-3">
                    {/* Resume Section */}
                    <div className="status-block">
                        <div className="status-label"><FileText size={14} /> Resume Match</div>
                        {app.ats_report ? (
                            <div className="status-content">
                                <div className="flex flex-col">
                                    <span className={`text-sm font-bold ${app.ats_report.match_score >= 75 ? 'text-success' : 'text-error'}`}>
                                        {app.ats_report.match_score >= 75 ? 'PASS' : 'FAIL'} ({app.ats_report.match_score}%)
                                    </span>
                                </div>
                                <button className="btn-link" onClick={() => setSelectedReport(app.ats_report.report)}>View Report</button>
                            </div>
                        ) : (
                            <div className="text-muted italic text-sm">No resume data</div>
                        )}
                    </div>

                    {/* Quiz Section */}
                    <div className="status-block">
                        <div className="status-label"><Clock size={14} /> Technical Quiz</div>
                        {app.quiz_attempt ? (
                            <div className="status-content">
                                <span className={`status-tag ${app.quiz_attempt.passed ? 'tag-success' : 'tag-error'}`}>
                                    {app.quiz_attempt.passed ? 'CLEARED' : 'FAILED'}
                                </span>
                                <button className="btn-link" onClick={() => setSelectedQuiz(app.quiz_attempt)}>View Feedback</button>
                            </div>
                        ) : (
                            <div className="text-muted italic text-sm">Not attempted</div>
                        )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state glass-panel">
              <Clock size={48} className="empty-icon" />
              <h3>No evaluations yet</h3>
              <p>Run your first ATS check to see your history here.</p>
              <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>
                Explore Jobs
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default History;
