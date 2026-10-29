'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { authApi } from '@/api/auth';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const login = useAuthStore((state) => state.login);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const data = await authApi.login({ email, password });
      useAuthStore.getState().token = data.access_token;
      const userData = await authApi.getMe();
      login(userData, data.access_token);

      if (userData.role === 'teacher') {
        router.push('/teacher-dashboard');
      } else if (userData.role === 'admin' || userData.role === 'ADMIN') {
        router.push('/admin-dashboard');
      } else {
        router.push('/dashboard');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to authenticate');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B3037] text-teal-50 flex flex-col justify-center items-center px-4 relative overflow-hidden select-none">
      {/* Deep Teal Silk Aurora Accents */}
      <div className="absolute top-1/4 -left-48 w-96 h-96 bg-[#134E5E]/40 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-[#0B3037]/60 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-teal-500/10 rounded-full blur-[160px] pointer-events-none" />

      {/* Subtle Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

      {/* Main Liquid Glass Portal */}
      <div className="relative z-10 w-full max-w-md">
        <div className="liquid-glass rounded-3xl p-8 sm:p-10 shadow-2xl relative border border-teal-400/20">
          {/* Header */}
          <div className="text-center space-y-3 mb-8">
            <div className="inline-flex w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#134E5E] to-[#2DD4BF] p-[1.5px] shadow-xl shadow-teal-950/60">
              <div className="w-full h-full bg-[#0B3037] backdrop-blur-md rounded-[14px] flex items-center justify-center text-2xl font-black text-teal-300">
                S
              </div>
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-white font-sans">
                SOLVEX
              </h1>
              <p className="text-xs text-teal-200/70 font-mono mt-1 tracking-wide">
                Physics Intelligence & Learning Platform
              </p>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-5">
            {error && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs font-medium flex items-center gap-2">
                <span>✕</span>
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-teal-100 tracking-wide">
                Account ID / Email
              </label>
              <input
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                className="w-full px-4 py-3 rounded-xl bg-[#082329]/80 border border-teal-500/20 text-white placeholder-teal-300/30 text-sm focus:outline-none focus:border-teal-400 focus:ring-1 focus:ring-teal-400 transition-all font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-teal-100 tracking-wide">
                Security Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl bg-[#082329]/80 border border-teal-500/20 text-white placeholder-teal-300/30 text-sm focus:outline-none focus:border-teal-400 focus:ring-1 focus:ring-teal-400 transition-all font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl liquid-glass-button text-sm font-bold text-white tracking-wide uppercase shadow-lg shadow-teal-950/60 flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Portal</span>
                  <span>→</span>
                </>
              )}
            </button>
          </form>

          {/* Clean Footer */}
          <div className="mt-8 pt-5 border-t border-teal-500/10 text-center">
            <p className="text-[11px] font-mono text-teal-200/50">
              SOLVEX · Secure Academic Portal · v2.5
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
