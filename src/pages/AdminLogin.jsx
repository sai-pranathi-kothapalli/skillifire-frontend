import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck, ArrowRight, AlertCircle } from 'lucide-react';

const glass =
  'relative z-10 w-full max-w-md rounded-3xl border border-white/60 bg-white/90 p-10 shadow-[0_25px_80px_-20px_rgba(15,23,42,0.35)] backdrop-blur-xl';

const AdminLogin = () => {
  const navigate = useNavigate();
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    if (credentials.username === 'admin' && credentials.password === 'Admin@123') {
      setTimeout(() => {
        sessionStorage.setItem('isAdminAuthenticated', 'true');
        navigate('/admin');
      }, 800);
    } else {
      setTimeout(() => {
        setError('Invalid administrative credentials. Access denied.');
        setIsLoading(false);
      }, 500);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-12">
      <div
        className="pointer-events-none absolute -left-32 top-1/4 h-96 w-96 rounded-full bg-orange-500/20 blur-[100px]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-32 bottom-1/4 h-96 w-96 rounded-full bg-indigo-500/25 blur-[100px]"
        aria-hidden
      />

      <div className={glass}>
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-orange-500 text-white shadow-lg">
            <ShieldCheck size={40} />
          </div>
          <h1 className="mt-6 text-2xl font-black tracking-tight text-slate-900">Administrative Access</h1>
          <p className="mt-2 text-sm text-slate-600">Enter your system credentials to access student analytics.</p>
        </div>

        <form onSubmit={handleLogin} className="mt-8 space-y-5">
          <div>
            <label htmlFor="admin-user" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">
              Username
            </label>
            <input
              id="admin-user"
              type="text"
              placeholder="admin"
              value={credentials.username}
              onChange={(e) => setCredentials({ ...credentials, username: e.target.value })}
              required
              className="w-full rounded-xl border-2 border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white"
            />
          </div>
          <div>
            <label htmlFor="admin-pass" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">
              Password
            </label>
            <div className="relative">
              <Lock size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="admin-pass"
                type="password"
                placeholder="••••••••"
                value={credentials.password}
                onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                required
                className="w-full rounded-xl border-2 border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 animate-[shake_0.4s_ease]">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-800 py-3.5 font-bold text-white shadow-lg shadow-indigo-500/30 transition hover:-translate-y-0.5 disabled:opacity-60"
            disabled={isLoading}
          >
            {isLoading ? (
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            ) : (
              <>
                Authenticate Access <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        <div className="mt-8 text-center">
          <button
            type="button"
            className="text-sm font-semibold text-indigo-600 underline-offset-2 hover:underline"
            onClick={() => navigate('/')}
          >
            Return to Homepage
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
