import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { supabase } from './supabaseClient';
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
    // Sync Supabase session with sessionStorage for the backend to use
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) {
        sessionStorage.setItem('userEmail', session.user.email);
        sessionStorage.setItem('userId', session.user.id);
      } else {
        sessionStorage.removeItem('userEmail');
        sessionStorage.removeItem('userId');
        sessionStorage.removeItem('jobsFetched');
        sessionStorage.removeItem('fetchedJobsData');
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return (
    <Router>
      <div className="app-container">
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
