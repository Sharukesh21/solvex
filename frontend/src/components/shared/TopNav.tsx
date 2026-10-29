'use client';

import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function TopNav() {
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const navLinks = [
    { href: '/dashboard', label: 'Command Center', icon: '⚡' },
    { href: '/chat', label: 'AI Astra Tutor', icon: '✨' },
    { href: '/labs', label: '3D Physics Labs', icon: '🔬' },
    { href: '/practice', label: 'Adaptive Practice', icon: '🎯' },
  ];

  return (
    <header className="sticky top-0 z-50 px-4 py-3 sm:px-8">
      <div className="max-w-7xl mx-auto rounded-2xl liquid-glass px-5 py-3 flex items-center justify-between">
        {/* Brand */}
        <Link href="/dashboard" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-cyan-400 p-[1px] shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform">
            <div className="w-full h-full bg-slate-950/80 backdrop-blur-md rounded-[11px] flex items-center justify-center text-lg">
              ⚛️
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-base tracking-tight bg-gradient-to-r from-white via-indigo-100 to-cyan-300 bg-clip-text text-transparent">
                PhysicsAI
              </span>
              <span className="px-1.5 py-0.5 text-[10px] font-mono tracking-wider font-semibold rounded-full bg-indigo-500/10 border border-indigo-400/30 text-indigo-300 uppercase">
                Astra v2.5
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-mono tracking-wide">
              TN Board Physics Neural Hub
            </p>
          </div>
        </Link>

        {/* Floating Capsule Nav */}
        <nav className="hidden md:flex items-center gap-1 bg-slate-900/60 border border-white/5 rounded-xl p-1.5 backdrop-blur-xl">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600/80 to-purple-600/80 text-white shadow-md shadow-indigo-500/20 border border-white/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                }`}
              >
                <span>{link.icon}</span>
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right User Bar */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-900/40 border border-white/5">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <div className="text-right">
              <p className="text-xs font-bold text-slate-200 leading-none">
                {user?.full_name || user?.username || 'Student'}
              </p>
              <p className="text-[10px] font-mono text-cyan-400 uppercase leading-tight mt-0.5">
                {user?.role || 'Guest'}
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            title="Sign Out"
            className="px-3 py-1.5 text-xs font-medium rounded-xl text-rose-300 hover:text-white bg-rose-500/10 hover:bg-rose-600 border border-rose-500/20 hover:border-rose-500 transition-all duration-200"
          >
            Sign Out
          </button>
        </div>
      </div>
    </header>
  );
}
