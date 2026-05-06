import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, FileText, CheckCircle, Search, TrendingUp, ArrowLeft } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import DetailedATSReport from '../components/DetailedATSReport';
import DetailedQuizReport from '../components/DetailedQuizReport';
import API_BASE_URL from '../apiConfig';

const glass =
  'rounded-3xl border border-white/60 bg-white/85 shadow-[0_10px_40px_0_rgba(45,27,107,0.08)] backdrop-blur-xl backdrop-saturate-150';

const backBtn =
  'inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 shadow-sm transition hover:border-slate-300 hover:bg-slate-50';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedReport, setSelectedReport] = useState(null);
  const [selectedQuiz, setSelectedQuiz] = useState(null);

  useEffect(() => {
    const isAuthenticated = sessionStorage.getItem('isAdminAuthenticated') === 'true';
    if (!isAuthenticated) {
      navigate('/admin/login');
      return;
    }
    fetchAdminData();
  }, [navigate]);

  const fetchAdminData = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/admin/student-analytics`);
      const data = await response.json();
      if (data && data.students) {
        setStudents(data.students);
      }
    } catch (error) {
      console.error('Failed to fetch admin data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredStudents = students.filter((s) => s.user_id.toLowerCase().includes(searchTerm.toLowerCase()));

  const stats = {
    totalStudents: students.length,
    avgAts: Math.round(
      students.reduce((acc, s) => acc + (s.latest_ats?.match_score || 0), 0) / (students.length || 1)
    ),
    quizPassRate: Math.round((students.filter((s) => s.latest_quiz?.passed).length / (students.length || 1)) * 100),
  };

  if (selectedReport) {
    return (
      <div className="flex min-h-screen bg-slate-50">
        <Sidebar />
        <main className="min-h-screen flex-1 px-4 py-8 sm:px-8 lg:ml-[280px] lg:px-10 lg:py-12">
          <div className="mb-6 animate-[fadeIn_0.6s_cubic-bezier(0.16,1,0.3,1)_forwards]">
            <button type="button" className={backBtn} onClick={() => setSelectedReport(null)}>
              <ArrowLeft size={16} /> Back to Analytics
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
              <ArrowLeft size={16} /> Back to Analytics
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
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="text-4xl font-black tracking-tight text-slate-900">Admin Analytics Portal</h1>
              <p className="mt-2 text-lg text-slate-500">Real-time student performance tracking across ATS and Assessments.</p>
            </div>
            <button
              type="button"
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800"
              onClick={fetchAdminData}
            >
              Refresh Data
            </button>
          </div>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-3 animate-[fadeIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.05s_forwards] opacity-0 [animation-fill-mode:forwards]">
          <div className={`${glass} flex items-center gap-4 p-6`}>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
              <Users size={24} />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Total Students</span>
              <p className="text-2xl font-black text-slate-900">{stats.totalStudents}</p>
            </div>
          </div>
          <div className={`${glass} flex items-center gap-4 p-6`}>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-600">
              <TrendingUp size={24} />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Avg ATS Score</span>
              <p className="text-2xl font-black text-slate-900">{stats.avgAts}%</p>
            </div>
          </div>
          <div className={`${glass} flex items-center gap-4 p-6`}>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
              <CheckCircle size={24} />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Quiz Pass Rate</span>
              <p className="text-2xl font-black text-slate-900">{stats.quizPassRate}%</p>
            </div>
          </div>
        </div>

        <div
          className={`${glass} mt-8 overflow-hidden animate-[fadeIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.1s_forwards] opacity-0 [animation-fill-mode:forwards]`}
        >
          <div className="border-b border-slate-100 p-4 sm:p-6">
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Search by Student ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-xl border-2 border-slate-100 bg-slate-50 py-3 pl-11 pr-4 text-sm font-semibold outline-none transition focus:border-slate-900 focus:bg-white"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            {isLoading ? (
              <div className="flex flex-col items-center py-16">
                <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-200 border-t-[#ff4d00]" />
                <p className="mt-4 font-medium text-slate-600">Aggregating student reports...</p>
              </div>
            ) : (
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80">
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">Student ID</th>
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">Latest ATS Status</th>
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">Technical Quiz</th>
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((student) => (
                    <tr key={student.user_id} className="border-b border-slate-50 transition hover:bg-slate-50/50">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">
                            {student.user_id.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-mono text-xs font-semibold text-slate-800 sm:text-sm">{student.user_id}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {student.latest_ats ? (
                          <div className="flex flex-col gap-1">
                            <span
                              className={`w-fit rounded-full px-3 py-1 text-xs font-extrabold ${
                                student.latest_ats.match_score >= 75
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-900'
                              }`}
                            >
                              {student.latest_ats.match_score}% Match
                            </span>
                            <span className="text-xs text-slate-500">
                              {new Date(student.latest_ats.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        ) : (
                          <span className="text-sm italic text-slate-400">No evaluation</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {student.latest_quiz ? (
                          <div className="flex flex-col gap-1">
                            <span
                              className={`w-fit rounded-full px-3 py-1 text-xs font-extrabold ${
                                student.latest_quiz.passed ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                              }`}
                            >
                              {student.latest_quiz.passed ? 'PASSED' : 'FAILED'} ({student.latest_quiz.score}%)
                            </span>
                            <button
                              type="button"
                              className="w-fit text-left text-xs font-bold text-[#ff4d00] underline underline-offset-2"
                              onClick={() => setSelectedQuiz(student.latest_quiz)}
                            >
                              View Detailed Quiz
                            </button>
                          </div>
                        ) : (
                          <span className="text-sm italic text-slate-400">Not attempted</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {student.latest_ats && (
                          <button
                            type="button"
                            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-slate-300"
                            title="View Full Report"
                            onClick={() => setSelectedReport(student.latest_ats.report)}
                          >
                            <FileText size={18} /> View AI Report
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;
