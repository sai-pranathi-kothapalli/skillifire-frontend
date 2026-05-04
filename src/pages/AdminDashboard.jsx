import React, { useState, useEffect } from 'react';
import { Users, FileText, CheckCircle, XCircle, Search, TrendingUp, ExternalLink, ArrowLeft } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import DetailedATSReport from '../components/DetailedATSReport';
import DetailedQuizReport from '../components/DetailedQuizReport';
import './Dashboard.css';
import './AdminDashboard.css';
import API_BASE_URL from '../apiConfig';

const AdminDashboard = () => {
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
    }, []);

    const fetchAdminData = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/admin/student-analytics`);
            const data = await response.json();
            if (data && data.students) {
                setStudents(data.students);
            }
        } catch (error) {
            console.error("Failed to fetch admin data:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const filteredStudents = students.filter(s => 
        s.user_id.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const stats = {
        totalStudents: students.length,
        avgAts: Math.round(students.reduce((acc, s) => acc + (s.latest_ats?.match_score || 0), 0) / (students.length || 1)),
        quizPassRate: Math.round((students.filter(s => s.latest_quiz?.passed).length / (students.length || 1)) * 100)
    };

    if (selectedReport) {
        return (
            <div className="dashboard-layout">
                <Sidebar />
                <main className="dashboard-main">
                    <div className="report-view-header animate-fade-in" style={{ marginBottom: '24px' }}>
                        <button className="btn btn-outline btn-sm btn-icon-text" onClick={() => setSelectedReport(null)}>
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
            <div className="dashboard-layout">
                <Sidebar />
                <main className="dashboard-main">
                    <div className="report-view-header animate-fade-in" style={{ marginBottom: '24px' }}>
                        <button className="btn btn-outline btn-sm btn-icon-text" onClick={() => setSelectedQuiz(null)}>
                            <ArrowLeft size={16} /> Back to Analytics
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
            <main className="dashboard-main admin-main">
                <div className="main-header animate-fade-in">
                    <div className="flex justify-between items-center w-full">
                        <div>
                            <h1>Admin Analytics Portal</h1>
                            <p className="subtitle">Real-time student performance tracking across ATS and Assessments.</p>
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
                </div>

                {/* Main Table Section */}
                <div className="admin-content-section glass-panel animate-fade-in animate-delay-2">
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
                                        <th>Latest ATS Status</th>
                                        <th>Technical Quiz</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredStudents.map((student) => (
                                        <tr key={student.user_id}>
                                            <td className="student-id-cell">
                                                <div className="avatar-small">{student.user_id.charAt(0).toUpperCase()}</div>
                                                <span>{student.user_id}</span>
                                            </td>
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
                                            <td>
                                                {student.latest_ats && (
                                                    <button 
                                                        className="btn-icon-link" 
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
