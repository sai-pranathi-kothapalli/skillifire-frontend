import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Search, Clock, Star, LogOut, ChevronUp, BookOpen } from 'lucide-react';
import { supabase } from '../supabaseClient';
import './Sidebar.css';

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showLogout, setShowLogout] = useState(false);

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      sessionStorage.clear();
      navigate('/auth');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const userEmail = sessionStorage.getItem('userEmail') || 'guest@example.com';
  const userName = userEmail.split('@')[0];
  const initial = userEmail.charAt(0).toUpperCase();

  return (
    <nav className="dashboard-nav glass-panel">
      <div className="nav-logo" onClick={() => navigate('/dashboard')} style={{ cursor: 'pointer' }}>
        <img src="/logo.png" alt="SkilliFire Logo" className="logo-img" />
      </div>
      
      <div className="nav-links">
        <button 
          className={`nav-link-btn ${location.pathname === '/dashboard' ? 'active' : ''}`}
          onClick={() => navigate('/dashboard')}
        >
          <Search size={20} />
          <span>Find Jobs</span>
        </button>
        <button 
          className={`nav-link-btn ${location.pathname === '/history' ? 'active' : ''}`}
          onClick={() => navigate('/history')}
        >
          <Clock size={20} />
          <span>History</span>
        </button>
      </div>
      
      <div className="nav-user-container">
        {showLogout && (
          <div className="logout-popover animate-fade-in">
            <button className="logout-btn" onClick={handleLogout}>
              <LogOut size={16} />
              <span>Log Out</span>
            </button>
          </div>
        )}
        
        <div 
          className={`nav-user ${showLogout ? 'active' : ''}`} 
          onClick={() => setShowLogout(!showLogout)}
        >
          <div className="avatar">{initial}</div>
          <div className="user-info">
            <span className="user-name">{userName}</span>
            <span className="user-role">Student</span>
          </div>
          <ChevronUp size={16} className={`chevron-icon ${showLogout ? 'rotate' : ''}`} />
        </div>
      </div>
    </nav>
  );
};

export default Sidebar;
