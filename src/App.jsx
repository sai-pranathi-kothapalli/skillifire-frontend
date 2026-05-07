import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import JobDetails from './pages/JobDetails';
import History from './pages/History';
import Quiz from './pages/Quiz';
import AdminDashboard from './pages/AdminDashboard';
import AdminLogin from './pages/AdminLogin';
import Homepage from './pages/Homepage';
import InterviewReport from './pages/InterviewReport';
import './index.css';

function App() {
  useEffect(() => {
    if (!sessionStorage.getItem('userId')) {
      sessionStorage.removeItem('userEmail');
      sessionStorage.removeItem('jobsFetched');
      sessionStorage.removeItem('fetchedJobsData');
    }
  }, []);

  return (
    <Router>
      <div className="app-container flex min-h-screen flex-col bg-slate-50 bg-fixed font-sans text-slate-900 antialiased bg-[radial-gradient(at_0%_0%,rgba(0,119,255,0.1)_0px,transparent_50%),radial-gradient(at_100%_0%,rgba(255,77,0,0.1)_0px,transparent_50%),radial-gradient(at_50%_100%,rgba(45,27,107,0.1)_0px,transparent_50%)]">
        <Routes>
          <Route path="/" element={<Homepage />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/dashboard/job/:id" element={<JobDetails />} />
          <Route path="/dashboard/job/:id/interview-report" element={<InterviewReport />} />
          <Route path="/history" element={<History />} />
          <Route path="/quiz" element={<Quiz />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/login" element={<AdminLogin />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
