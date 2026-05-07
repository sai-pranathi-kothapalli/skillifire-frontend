import React, { useState, useEffect } from 'react';
import { Users, FileText, CheckCircle, Search, TrendingUp, ArrowLeft } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import DetailedATSReport from '../components/DetailedATSReport';
import DetailedQuizReport from '../components/DetailedQuizReport';
import API_BASE_URL from '../apiConfig';
import { useNavigate, useLocation } from 'react-router-dom';

const glass =
  'rounded-3xl border border-white/60 bg-white/85 shadow-[0_10px_40px_0_rgba(45,27,107,0.08)] backdrop-blur-xl backdrop-saturate-150';

const backBtn =
  'inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 shadow-sm transition hover:border-slate-300 hover:bg-slate-50';

const AdminDashboard = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const searchParams = new URLSearchParams(location.search);
    const activeTab = searchParams.get('tab') || 'students';

    const [students, setStudents] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isPromptsLoading, setIsPromptsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedReport, setSelectedReport] = useState(null);
    const [selectedQuiz, setSelectedQuiz] = useState(null);
    const [prompts, setPrompts] = useState({
        ats_prompts: [],
        quiz_generation_prompt_template: '',
        quiz_communication_prompt_template: ''
    });
    const [selectedStudentId, setSelectedStudentId] = useState(null);
    const [apiNotice, setApiNotice] = useState('');
    
    // Threshold state
    const [atsThreshold, setAtsThreshold] = useState(75);
    const [quizThreshold, setQuizThreshold] = useState(75);
    const [thresholdSaved, setThresholdSaved] = useState(false);

    useEffect(() => {
        const isAuthenticated = sessionStorage.getItem('isAdminAuthenticated') === 'true';
        if (!isAuthenticated) {
            navigate('/admin/login');
            return;
        }
        fetchAdminData();
        fetchPrompts();
    }, []);

    const fetchAdminData = async () => {
        setIsLoading(true);
        setApiNotice('');
        try {
            const response = await fetch(`${API_BASE_URL}/admin/overview`);
            if (response.ok) {
                const data = await response.json();
                if (data && data.students) {
                    setStudents(data.students);
                    if (!selectedStudentId && data.students.length > 0) {
                        setSelectedStudentId(data.students[0].user_id);
                    }
                }
            } else {
                // Backward-compatible fallback when backend is not restarted with new APIs.
                const fallbackRes = await fetch(`${API_BASE_URL}/admin/student-analytics`);
                const fallbackData = await fallbackRes.json();
                setStudents(fallbackData.students || []);
                setApiNotice('Running on older backend API. Restart backend to load full student applications, resume text, prompts, and reattempt controls.');
            }
        } catch (error) {
            console.error("Failed to fetch admin data:", error);
            setApiNotice('Could not fetch admin data. Check backend server and API URL.');
        } finally {
            setIsLoading(false);
        }
    };

    const fetchPrompts = async () => {
        setIsPromptsLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/admin/prompts`);
            const data = await response.json();
            setPrompts({
                ats_prompts: data.ats_prompts || [],
                quiz_generation_prompt_template: data.quiz_generation_prompt_template || '',
                quiz_communication_prompt_template: data.quiz_communication_prompt_template || ''
            });
        } catch (error) {
            console.error("Failed to fetch admin prompts:", error);
        } finally {
            setIsPromptsLoading(false);
        }
    };

    const grantQuizReattempt = async (studentId, jobId) => {
        const confirmed = window.confirm(`Allow reattempt for student ${studentId} on job ${jobId}?`);
        if (!confirmed) return;
        try {
            const response = await fetch(`${API_BASE_URL}/admin/quiz/reset-attempt`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ student_id: studentId, job_id: String(jobId) })
            });
            if (!response.ok) {
                throw new Error("Failed to reset quiz attempt");
            }
            await fetchAdminData();
        } catch (error) {
            console.error("Failed to grant quiz reattempt:", error);
            alert("Could not reset quiz attempt. Please try again.");
        }
    };

    const filteredStudents = students.filter(s => 
        s.user_id.toLowerCase().includes(searchTerm.toLowerCase())
    );
    const selectedStudent = students.find(s => s.user_id === selectedStudentId) || null;

    const stats = {
        totalStudents: students.length,
        avgAts: Math.round(students.reduce((acc, s) => acc + (s.latest_ats?.match_score || 0), 0) / (students.length || 1)),
        quizPassRate: Math.round((students.filter(s => s.latest_quiz?.passed).length / (students.length || 1)) * 100),
        totalApplications: students.reduce((acc, s) => acc + (s.application_count || 0), 0)
    };

  if (selectedReport) {
    return (
        <div className="dashboard-layout">
            <Sidebar />
            <main className="dashboard-main admin-main">
                <div className="main-header animate-fade-in">
                    <div className="flex justify-between items-center w-full">
                        <div>
                            <h1>Admin Analytics Portal</h1>
                            <p className="subtitle">Real-time student performance tracking across ATS and Assessments.</p>
                            {apiNotice && <p className="text-muted" style={{ marginTop: '8px', color: '#b45309' }}>{apiNotice}</p>}
                        </div>
                        <button className="btn btn-primary btn-sm" onClick={fetchAdminData}>Refresh Data</button>
                    </div>
                </div>

                {/* Stats Grid */}
                <div className="admin-stats-grid animate-fade-in animate-delay-1">
                    <div className="admin-stat-card glass-panel">
                        <div className="stat-icon-wrapper blue"><Users size={24} /></div>
                        <div className="stat-info">
                            <span className="label">Total Students</span>
                            <span className="value">{stats.totalStudents}</span>
                        </div>
                    </div>
                    <div className="admin-stat-card glass-panel">
                        <div className="stat-icon-wrapper purple"><TrendingUp size={24} /></div>
                        <div className="stat-info">
                            <span className="label">Avg ATS Score</span>
                            <span className="value">{stats.avgAts}%</span>
                        </div>
                    </div>
                    <div className="admin-stat-card glass-panel">
                        <div className="stat-icon-wrapper green"><CheckCircle size={24} /></div>
                        <div className="stat-info">
                            <span className="label">Quiz Pass Rate</span>
                            <span className="value">{stats.quizPassRate}%</span>
                        </div>
                    </div>
                    <div className="admin-stat-card glass-panel">
                        <div className="stat-icon-wrapper blue"><FileText size={24} /></div>
                        <div className="stat-info">
                            <span className="label">Total Applications</span>
                            <span className="value">{stats.totalApplications}</span>
                        </div>
                    </div>
                </div>

                {activeTab === 'students' && (
                    <div className="admin-grid-layout animate-fade-in animate-delay-2" style={{ gridTemplateColumns: '1fr', gap: '24px' }}>
                        <section className="admin-content-section glass-panel">
                            <div className="table-header">
                                <div className="search-box">
                                    <Search size={18} />
                                    <input 
                                        type="text" 
                                        placeholder="Search by Student ID..." 
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="admin-table-wrapper">
                                {isLoading ? (
                                    <div className="loading-state py-10">
                                        <div className="spinner"></div>
                                        <p>Aggregating student reports...</p>
                                    </div>
                                ) : (
                                    <table className="admin-table">
                                        <thead>
                                            <tr>
                                                <th>Student ID</th>
                                                <th>Applications</th>
                                                <th>Latest ATS Status</th>
                                                <th>Technical Quiz</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredStudents.map((student) => (
                                                <tr
                                                    key={student.user_id}
                                                    className={selectedStudentId === student.user_id ? 'active-row' : ''}
                                                >
                                                    <td className="student-id-cell">
                                                        <div className="avatar-small">{student.user_id.charAt(0).toUpperCase()}</div>
                                                        <button
                                                            className="student-link-btn"
                                                            onClick={() => setSelectedStudentId(student.user_id)}
                                                            title="Open student details"
                                                        >
                                                            {student.user_id}
                                                        </button>
                                                    </td>
                                                    <td>{student.application_count || 0}</td>
                                                    <td>
                                                        {student.latest_ats ? (
                                                            <div className="flex flex-col">
                                                                <span className={`badge ${student.latest_ats.match_score >= 75 ? 'badge-success' : 'badge-warning'}`}>
                                                                    {student.latest_ats.match_score}% Match
                                                                </span>
                                                                <span className="text-xs text-muted mt-1">
                                                                    {new Date(student.latest_ats.created_at).toLocaleDateString()}
                                                                </span>
                                                            </div>
                                                        ) : <span className="text-muted italic">No evaluation</span>}
                                                    </td>
                                                    <td>
                                                        {student.latest_quiz ? (
                                                            <div className="flex flex-col">
                                                                <span className={`status-tag ${student.latest_quiz.passed ? 'tag-success' : 'tag-error'}`}>
                                                                    {student.latest_quiz.passed ? 'PASSED' : 'FAILED'} ({student.latest_quiz.score}%)
                                                                </span>
                                                                <button 
                                                                    className="btn-link text-xs mt-1" 
                                                                    onClick={() => setSelectedQuiz(student.latest_quiz)}
                                                                >
                                                                    View Detailed Quiz
                                                                </button>
                                                            </div>
                                                        ) : <span className="text-muted italic">Not attempted</span>}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </section>

                        {selectedStudentId && (
                            <div className="admin-content-section glass-panel animate-fade-in">
                                <h3 className="mb-3">Student Applications: {selectedStudentId}</h3>
                                {(selectedStudent?.applications || []).length === 0 ? (
                                    <p className="text-muted">No applications found.</p>
                                ) : (
                                    <div className="space-y-4">
                                        {(selectedStudent?.applications || []).map((app) => (
                                            <div key={`${selectedStudentId}-${app.job_id}`} className="glass-panel p-4" style={{ marginBottom: '12px' }}>
                                                <div className="flex justify-between items-center mb-2">
                                                    <h4>Job ID: {app.job_id}</h4>
                                                    <div style={{ display: 'flex', gap: '10px' }}>
                                                        {app.ats_report?.report && (
                                                            <button className="btn btn-outline btn-sm" onClick={() => setSelectedReport(app.ats_report.report)}>
                                                                ATS Report
                                                            </button>
                                                        )}
                                                        {app.quiz_attempt && (
                                                            <button className="btn btn-outline btn-sm" onClick={() => setSelectedQuiz(app.quiz_attempt)}>
                                                                Quiz Details
                                                            </button>
                                                        )}
                                                        {app.quiz_attempt && !app.quiz_attempt.passed && (
                                                            <button className="btn btn-primary btn-sm" onClick={() => grantQuizReattempt(selectedStudentId, app.job_id)}>
                                                                Give Reattempt
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="grid grid-cols-2 gap-4">
                                                    <div>
                                                        <p><strong>ATS Score:</strong> {app.ats_report?.match_score ?? 'N/A'}%</p>
                                                        <p><strong>ATS Grade:</strong> {app.ats_report?.grade ?? 'N/A'}</p>
                                                        <p><strong>ATS Time:</strong> {app.ats_report?.created_at ? new Date(app.ats_report.created_at).toLocaleString() : 'N/A'}</p>
                                                    </div>
                                                    <div>
                                                        <p><strong>Quiz Score:</strong> {app.quiz_attempt?.score ?? 'Not attempted'}{app.quiz_attempt ? '%' : ''}</p>
                                                        <p><strong>Quiz Status:</strong> {app.quiz_attempt ? (app.quiz_attempt.passed ? 'PASSED' : 'FAILED') : 'Not attempted'}</p>
                                                        <p><strong>Quiz Time:</strong> {app.quiz_attempt?.created_at ? new Date(app.quiz_attempt.created_at).toLocaleString() : 'N/A'}</p>
                                                    </div>
                                                </div>
                                                <div style={{ marginTop: '10px' }}>
                                                    <p><strong>Resume Preview:</strong></p>
                                                    <p className="text-muted">{app.ats_report?.resume_text_preview || 'No resume preview available.'}</p>
                                                    {app.ats_report?.resume_text_full && (
                                                        <details style={{ marginTop: '6px' }}>
                                                            <summary style={{ cursor: 'pointer' }}>View Full Resume Text</summary>
                                                            <pre style={{ whiteSpace: 'pre-wrap', fontSize: '12px', marginTop: '8px', maxHeight: '220px', overflow: 'auto' }}>
                                                                {app.ats_report.resume_text_full}
                                                            </pre>
                                                        </details>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'prompts' && (
                    <div className="admin-grid-layout animate-fade-in animate-delay-2" style={{ gridTemplateColumns: '1fr' }}>
                        <section className="admin-content-section glass-panel prompt-panel">
                            <h3 className="mb-4">Prompt Center</h3>
                            {isPromptsLoading ? (
                                <p className="text-muted">Loading prompts...</p>
                            ) : (
                                <div className="space-y-4">
                                    <div className="glass-panel p-4" style={{ marginBottom: '16px' }}>
                                        <h4>ATS Evaluation Prompts (DB)</h4>
                                        {(prompts.ats_prompts || []).length === 0 ? (
                                            <p className="text-muted">No ATS prompts found in DB.</p>
                                        ) : (
                                            prompts.ats_prompts.map((p) => (
                                                <details key={p.id} style={{ marginTop: '10px' }}>
                                                    <summary style={{ cursor: 'pointer' }}>
                                                        {p.key || 'default'} — {p.updated_at ? new Date(p.updated_at).toLocaleString() : 'no date'}
                                                    </summary>
                                                    <pre style={{ whiteSpace: 'pre-wrap', fontSize: '12px', marginTop: '8px', maxHeight: '350px', overflow: 'auto' }}>
                                                        {p.content}
                                                    </pre>
                                                </details>
                                            ))
                                        )}
                                    </div>
                                    <div className="glass-panel p-4" style={{ marginBottom: '16px' }}>
                                        <h4>Quiz Generation Prompt (Template in Backend)</h4>
                                        <pre style={{ whiteSpace: 'pre-wrap', fontSize: '12px', maxHeight: '350px', overflow: 'auto' }}>
                                            {prompts.quiz_generation_prompt_template}
                                        </pre>
                                    </div>
                                    <div className="glass-panel p-4">
                                        <h4>Quiz Communication Evaluation Prompt (Template in Backend)</h4>
                                        <pre style={{ whiteSpace: 'pre-wrap', fontSize: '12px', maxHeight: '350px', overflow: 'auto' }}>
                                            {prompts.quiz_communication_prompt_template}
                                        </pre>
                                    </div>
                                </div>
                            )}
                        </section>
                    </div>
                )}

                {activeTab === 'thresholds' && (
                    <div className="admin-grid-layout animate-fade-in animate-delay-2" style={{ gridTemplateColumns: '1fr' }}>
                        <section className="admin-content-section glass-panel" style={{ maxWidth: '600px' }}>
                            <h3 className="mb-2">System Thresholds</h3>
                            <p className="text-muted mb-6">Adjust the passing criteria for the different evaluation stages. These settings will apply to all future student assessments.</p>
                            
                            <div className="form-group mb-4">
                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>ATS Match Pass Mark (%)</label>
                                <input 
                                    type="number" 
                                    min="0" max="100" 
                                    value={atsThreshold} 
                                    onChange={(e) => { setAtsThreshold(e.target.value); setThresholdSaved(false); }}
                                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ccc' }}
                                />
                                <p className="text-muted text-sm mt-1">Minimum resume match score required to unlock the quiz stage.</p>
                            </div>

                            <div className="form-group mb-6">
                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Quiz Pass Mark (%)</label>
                                <input 
                                    type="number" 
                                    min="0" max="100" 
                                    value={quizThreshold} 
                                    onChange={(e) => { setQuizThreshold(e.target.value); setThresholdSaved(false); }}
                                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ccc' }}
                                />
                                <p className="text-muted text-sm mt-1">Minimum technical quiz score required to proceed to the interview.</p>
                            </div>

                            <button 
                                className="btn btn-primary w-full"
                                onClick={() => {
                                    // In a real scenario, you'd send this to the backend
                                    setTimeout(() => setThresholdSaved(true), 500);
                                }}
                            >
                                {thresholdSaved ? "✅ Thresholds Saved" : "Save Changes"}
                            </button>
                        </section>
                    </div>
                )}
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
