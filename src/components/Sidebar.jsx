import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Search, Clock, LogOut, ChevronUp, Users, MessageSquare, Sliders } from 'lucide-react';
import API_BASE_URL from '../apiConfig';

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showLogout, setShowLogout] = useState(false);

  const handleLogout = async () => {
    try {
      const accessToken = sessionStorage.getItem('accessToken');
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ access_token: accessToken }),
      });
      sessionStorage.clear();
      navigate('/auth');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const isAdminRoute = location.pathname.startsWith('/admin');
  const userEmail = sessionStorage.getItem('userEmail') || 'guest@example.com';
  const userName = isAdminRoute ? 'Administrator' : userEmail.split('@')[0];
  const initial = isAdminRoute ? 'A' : userEmail.charAt(0).toUpperCase();

  const navBtn = (path) => {
    const currentPath = `${location.pathname}${location.search}`;
    const isActive = currentPath === path || currentPath.startsWith(`${path}&`);
    return (
    `flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left font-semibold transition-colors ${
      isActive
        ? 'bg-[#2d1b6b] text-white shadow-lg shadow-violet-900/25'
        : 'text-slate-600 hover:bg-slate-100'
    }`
    );
  };

  return (
    <nav className="fixed left-4 top-4 z-30 hidden h-[calc(100vh-2rem)] w-[260px] flex-col rounded-3xl border border-white/60 bg-white/85 p-6 shadow-[0_10px_40px_0_rgba(45,27,107,0.08)] backdrop-blur-xl backdrop-saturate-150 lg:flex lg:w-[252px]">
      <div className="mb-8 cursor-pointer" onClick={() => navigate('/dashboard')}>
        <img src="/logo.png" alt="SkilliFire" className="h-12 w-auto object-contain" />
      </div>
      <div className="flex flex-1 flex-col gap-2">
        {!isAdminRoute && (
          <>
            <button type="button" className={navBtn('/dashboard')} onClick={() => navigate('/dashboard')}>
              <Search size={20} />
              <span>Find Jobs</span>
            </button>
            <button type="button" className={navBtn('/history')} onClick={() => navigate('/history')}>
              <Clock size={20} />
              <span>History</span>
            </button>
          </>
        )}
        {isAdminRoute && (
          <>
            <button type="button" className={navBtn('/admin?tab=students')} onClick={() => navigate('/admin?tab=students')}>
              <Users size={20} />
              <span>Students</span>
            </button>
            <button type="button" className={navBtn('/admin?tab=prompts')} onClick={() => navigate('/admin?tab=prompts')}>
              <MessageSquare size={20} />
              <span>Prompt Center</span>
            </button>
            <button type="button" className={navBtn('/admin?tab=thresholds')} onClick={() => navigate('/admin?tab=thresholds')}>
              <Sliders size={20} />
              <span>Thresholds</span>
            </button>
          </>
        )}
      </div>

      <div className="relative mt-auto pt-4">
        {showLogout && (
          <div className="absolute bottom-full left-0 right-0 mb-2 animate-[fadeIn_0.6s_cubic-bezier(0.16,1,0.3,1)_forwards] rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
              onClick={handleLogout}
            >
              <LogOut size={16} />
              <span>Log Out</span>
            </button>
          </div>
        )}

        <button
          type="button"
          className={`flex w-full cursor-pointer items-center gap-3 rounded-xl p-2 transition-colors hover:bg-slate-100 ${showLogout ? 'bg-slate-50' : ''}`}
          onClick={() => setShowLogout(!showLogout)}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-[#ff4d00] text-sm font-bold text-white">
            {initial}
          </div>
          <div className="min-w-0 flex-1 text-left">
            <span className="block truncate text-sm font-semibold text-slate-800">{userName}</span>
            <span className="text-xs text-slate-500">{isAdminRoute ? 'Admin' : 'Student'}</span>
          </div>
          <ChevronUp size={16} className={`shrink-0 text-slate-400 transition-transform ${showLogout ? 'rotate-180' : ''}`} />
        </button>
      </div>
    </nav>
  );
};

export default Sidebar;
