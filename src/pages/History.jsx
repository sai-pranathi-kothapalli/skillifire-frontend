import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, FileText, ArrowLeft } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import DetailedATSReport from '../components/DetailedATSReport';
import DetailedQuizReport from '../components/DetailedQuizReport';
import API_BASE_URL from '../apiConfig';

const glass =
  'rounded-3xl border border-white/60 bg-white/85 shadow-[0_10px_40px_0_rgba(45,27,107,0.08)] backdrop-blur-xl backdrop-saturate-150';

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
      console.error('Failed to fetch history:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  const getJobTitle = (jdPreview) => {
    if (!jdPreview || typeof jdPreview !== 'string') return 'Job Application';
    const firstLine = jdPreview.split('\n')[0].replace(/[#*]/g, '').trim();
    if (firstLine.length < 50 && firstLine.length > 0) return firstLine;
    return 'Job Application';
  };

  const backBtn =
    'inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900';

  if (selectedReport) {
    return (
      <div className="flex min-h-screen bg-slate-50">
        <Sidebar />
        <main className="min-h-screen flex-1 px-4 py-8 sm:px-8 lg:ml-[280px] lg:px-10 lg:py-12">
          <div className="mb-6 animate-[fadeIn_0.6s_cubic-bezier(0.16,1,0.3,1)_forwards]">
            <button type="button" className={backBtn} onClick={() => setSelectedReport(null)}>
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
      <div className="flex min-h-screen bg-slate-50">
        <Sidebar />
        <main className="min-h-screen flex-1 px-4 py-8 sm:px-8 lg:ml-[280px] lg:px-10 lg:py-12">
          <div className="mb-6 animate-[fadeIn_0.6s_cubic-bezier(0.16,1,0.3,1)_forwards]">
            <button type="button" className={backBtn} onClick={() => setSelectedQuiz(null)}>
              <ArrowLeft size={16} /> Back to History
            </button>
          </div>
          <DetailedQuizReport quizAttempt={selectedQuiz} />
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="min-h-screen flex-1 px-4 py-8 sm:px-8 lg:ml-[280px] lg:px-10 lg:py-12">
        <div className="animate-[fadeIn_0.6s_cubic-bezier(0.16,1,0.3,1)_forwards]">
          <h1 className="text-4xl font-black tracking-tight text-slate-900">ATS Evaluation History</h1>
          <p className="mt-2 text-lg font-medium text-slate-500">
            Review your past resume evaluations, track your compatibility scores, and revisit improvement suggestions.
          </p>
        </div>

        <div className="mt-10 animate-[fadeIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.1s_forwards] opacity-0 [animation-fill-mode:forwards]">
          {isLoading ? (
            <div className={`${glass} flex flex-col items-center px-8 py-16 text-center`}>
              <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-200 border-t-[#ff4d00]" />
              <p className="mt-4 font-medium text-slate-600">Loading your evaluation history...</p>
            </div>
          ) : history.length > 0 ? (
            <div className="flex flex-col gap-4">
              {history.map((app) => (
                <div key={app.job_id} className={`${glass} p-6 sm:p-8`}>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h4 className="text-lg font-black text-slate-900">
                        {app.ats_report ? getJobTitle(app.ats_report.job_description_preview) : 'Job Application'}
                      </h4>
                      <p className="text-sm font-medium text-slate-500">Last activity on {formatDate(app.latest_activity)}</p>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
                      <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                        <FileText size={14} /> Resume Match
                      </div>
                      {app.ats_report ? (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`text-sm font-bold ${app.ats_report.match_score >= 75 ? 'text-emerald-600' : 'text-red-600'}`}
                          >
                            {app.ats_report.match_score >= 75 ? 'PASS' : 'FAIL'} ({app.ats_report.match_score}%)
                          </span>
                          <button
                            type="button"
                            className="text-sm font-bold text-[#ff4d00] underline decoration-2 underline-offset-2 hover:text-orange-600"
                            onClick={() => setSelectedReport(app.ats_report.report)}
                          >
                            View Report
                          </button>
                        </div>
                      ) : (
                        <p className="text-sm italic text-slate-400">No resume data</p>
                      )}
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
                      <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                        <Clock size={14} /> Technical Quiz
                      </div>
                      {app.quiz_attempt ? (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-extrabold uppercase ${
                              app.quiz_attempt.passed ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {app.quiz_attempt.passed ? 'CLEARED' : 'FAILED'}
                          </span>
                          <button
                            type="button"
                            className="text-sm font-bold text-[#ff4d00] underline decoration-2 underline-offset-2 hover:text-orange-600"
                            onClick={() => setSelectedQuiz(app.quiz_attempt)}
                          >
                            View Feedback
                          </button>
                        </div>
                      ) : (
                        <p className="text-sm italic text-slate-400">Not attempted</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className={`${glass} flex flex-col items-center px-8 py-16 text-center`}>
              <Clock size={48} className="text-slate-300" />
              <h3 className="mt-4 text-xl font-bold text-slate-900">No evaluations yet</h3>
              <p className="mt-2 text-slate-500">Run your first ATS check to see your history here.</p>
              <button
                type="button"
                className="mt-6 rounded-xl bg-gradient-to-br from-orange-400 via-[#ff4d00] to-pink-600 px-8 py-3 font-semibold text-white shadow-lg shadow-orange-500/25 transition hover:-translate-y-0.5"
                onClick={() => navigate('/dashboard')}
              >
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
