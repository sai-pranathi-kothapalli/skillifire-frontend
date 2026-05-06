import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock, ArrowRight } from 'lucide-react';
import API_BASE_URL from '../apiConfig';

const Auth = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.detail || data?.error || 'Login failed');

      sessionStorage.setItem('userEmail', data.user.email);
      sessionStorage.setItem('userId', data.user.id);
      if (data.access_token) {
        sessionStorage.setItem('accessToken', data.access_token);
      }
      sessionStorage.removeItem('jobsFetched');
      sessionStorage.removeItem('fetchedJobsData');
      navigate('/dashboard');
    } catch (error) {
      console.error('Auth error:', error);
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-8">
      <div className="pointer-events-none absolute -left-24 -top-24 h-[400px] w-[400px] animate-[float_10s_ease-in-out_infinite_alternate] rounded-full bg-[#2d1b6b] opacity-50 blur-[80px]" />
      <div className="pointer-events-none absolute -bottom-12 -right-12 h-[300px] w-[300px] animate-[float_10s_ease-in-out_infinite_alternate] rounded-full bg-[#ff4d00] opacity-50 blur-[80px] [animation-delay:-5s]" />
      <style>{`@keyframes float { 0%{transform:translate(0,0) scale(1)} 100%{transform:translate(50px,30px) scale(1.1)} }`}</style>

      <div className="relative z-[1] w-full max-w-md animate-[fadeIn_0.6s_cubic-bezier(0.16,1,0.3,1)_forwards]">
        <div className="mb-8 text-center">
          <div className="mb-2 flex justify-center">
            <img src="/logo.png" alt="SkilliFire Logo" className="max-h-[120px] w-auto max-w-[250px] rounded-xl" />
          </div>
          <p className="mb-2 inline-block rounded-md bg-gradient-to-br from-orange-500 to-[#ff4d00] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
            Codegnan
          </p>
          <p className="text-lg text-slate-600">Sign in with your Codegnan account</p>
        </div>

        <div className="rounded-3xl border border-white/60 bg-white/85 p-10 shadow-[0_10px_40px_0_rgba(45,27,107,0.08)] backdrop-blur-xl backdrop-saturate-150 animate-[fadeIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.1s_forwards] opacity-0 [animation-fill-mode:forwards]">
          <form onSubmit={handleLogin} className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-slate-600">Username</label>
              <div className="relative flex items-center">
                <User className="pointer-events-none absolute left-3.5 text-slate-400" size={18} />
                <input
                  type="text"
                  className="w-full rounded-xl border-[1.5px] border-[rgba(45,27,107,0.1)] bg-white py-3.5 pl-11 pr-4 font-sans text-base text-slate-900 transition-all placeholder:text-slate-400 focus:border-[#0077ff] focus:outline-none focus:ring-4 focus:ring-blue-500/15"
                  placeholder="Your Codegnan username or email"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoComplete="username"
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-slate-600">Password</label>
              <div className="relative flex items-center">
                <Lock className="pointer-events-none absolute left-3.5 text-slate-400" size={18} />
                <input
                  type="password"
                  className="w-full rounded-xl border-[1.5px] border-[rgba(45,27,107,0.1)] bg-white py-3.5 pl-11 pr-4 font-sans text-base text-slate-900 transition-all placeholder:text-slate-400 focus:border-[#0077ff] focus:outline-none focus:ring-4 focus:ring-blue-500/15"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
              </div>
            </div>

            <button
              type="submit"
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl border-0 bg-gradient-to-br from-orange-400 via-[#ff4d00] to-pink-600 px-6 py-3 text-base font-medium text-white shadow-[0_4px_15px_rgba(255,77,0,0.3)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_8px_25px_rgba(255,77,0,0.4)] active:translate-y-0 disabled:pointer-events-none disabled:opacity-60"
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign in'}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Auth;
