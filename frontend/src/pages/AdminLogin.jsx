import React, { useState } from 'react';
import { Eye, EyeOff, ArrowLeft } from 'lucide-react';
import VedicLogo from '../components/VedicLogo';
import { api, setAdminToken } from '../api';

export default function AdminLogin({ logoUrl, onLoginSuccess, onBackToStudent }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api.adminLogin(username, password);
      setAdminToken(data.token);
      onLoginSuccess(data.admin);
    } catch (err) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0b1426] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-[420px] px-8 py-10 sm:px-10">
        <div className="flex flex-col items-center text-center mb-7">
          <VedicLogo logoUrl={logoUrl} size="md" className="mb-4" />
          <h1 className="text-2xl font-extrabold text-[#0f172a] tracking-tight">
            Admin Back-End Login
          </h1>
          <p className="text-sm text-slate-500 mt-1.5">
            Manage papers, categories, students &amp; settings
          </p>
        </div>

        {error && (
          <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Admin Username"
              autoComplete="username"
              required
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/20 focus:border-[#0f1c36] transition"
            />
          </div>

          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Admin Password"
              autoComplete="current-password"
              required
              className="w-full px-4 py-3 pr-11 rounded-xl border border-slate-300 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0f1c36]/20 focus:border-[#0f1c36] transition"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-[#0f1c36] hover:bg-[#172a4f] disabled:opacity-60 text-[#facc15] font-semibold text-sm shadow-sm transition cursor-pointer"
          >
            {loading ? 'Signing In...' : 'Sign In as Admin'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={onBackToStudent}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-[#0f1c36] transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Student Portal
          </button>
        </div>
      </div>
    </div>
  );
}

