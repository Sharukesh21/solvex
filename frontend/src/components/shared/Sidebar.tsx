'use client';

import { useAuthStore } from '@/store/authStore';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';

const RECENT_CHATS = [
  { id: '1', title: 'Electric Field & Gauss Theorem', time: 'Today' },
  { id: '2', title: "Ohm's Law Circuit Verification", time: 'Today' },
  { id: '3', title: 'Simple Pendulum Planetary Gravity', time: 'Yesterday' },
  { id: '4', title: 'Wave Optics Interference Fringe', time: '2 days ago' },
];

export function Sidebar() {
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <aside className="w-64 h-screen sticky top-0 flex flex-col justify-between border-r border-purple-500/10 bg-[#0e0822]/80 backdrop-blur-3xl z-50 p-4 select-none">
      <div className="flex flex-col h-full overflow-y-auto space-y-5 pr-1">
        {/* Brand Header — Exact ChatGPT / Astra Style */}
        <div className="flex items-center gap-3 px-2 pt-1">
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-purple-500 via-indigo-500 to-cyan-400 p-[1.5px] shadow-lg shadow-purple-500/30 flex items-center justify-center">
            <div className="w-full h-full bg-[#120a2e] rounded-full flex items-center justify-center text-sm font-black text-white">
              ⚛
            </div>
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-base tracking-tight text-white flex items-center gap-1">
              ChatGPT <span className="text-[10px] text-purple-300 font-normal">Astra</span>
            </span>
          </div>
        </div>

        {/* Primary Navigation Pills */}
        <div className="space-y-1">
          <Link
            href="/dashboard"
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-semibold tracking-wide transition-all ${
              pathname === '/dashboard' || pathname === '/chat'
                ? 'bg-gradient-to-r from-purple-600/80 to-indigo-600/80 text-white shadow-lg shadow-purple-600/30 border border-purple-400/30'
                : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <span className="text-sm">🏠</span>
            <span>Home</span>
          </Link>

          <Link
            href="/labs"
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-semibold tracking-wide transition-all ${
              pathname.startsWith('/labs')
                ? 'bg-gradient-to-r from-purple-600/80 to-indigo-600/80 text-white shadow-lg shadow-purple-600/30 border border-purple-400/30'
                : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <span className="text-sm">🔬</span>
            <span>Virtual Labs</span>
          </Link>

          <Link
            href="/practice"
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-semibold tracking-wide transition-all ${
              pathname.startsWith('/practice')
                ? 'bg-gradient-to-r from-purple-600/80 to-indigo-600/80 text-white shadow-lg shadow-purple-600/30 border border-purple-400/30'
                : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <span className="text-sm">🧮</span>
            <span>Formula Matrix</span>
          </Link>

          <Link
            href="/teacher-dashboard"
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-semibold tracking-wide transition-all ${
              pathname.startsWith('/teacher-dashboard')
                ? 'bg-gradient-to-r from-purple-600/80 to-indigo-600/80 text-white shadow-lg shadow-purple-600/30 border border-purple-400/30'
                : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <span className="text-sm">📊</span>
            <span>Teacher Portal</span>
          </Link>

          <Link
            href="/admin-dashboard"
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-semibold tracking-wide transition-all ${
              pathname.startsWith('/admin-dashboard')
                ? 'bg-gradient-to-r from-purple-600/80 to-indigo-600/80 text-white shadow-lg shadow-purple-600/30 border border-purple-400/30'
                : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <span className="text-sm">⚙️</span>
            <span>Admin Settings</span>
          </Link>
        </div>

        {/* Classes 6–12 Quick Jump Pills */}
        <div className="pt-2">
          <span className="px-2 text-[10px] font-mono uppercase tracking-wider text-purple-300/60 font-bold block mb-1.5">
            Syllabus Portals
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {[6, 7, 8, 9, 10, 11, 12].map((cls) => (
              <Link
                key={cls}
                href={`/class/${cls}`}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-mono text-center transition-all ${
                  pathname === `/class/${cls}`
                    ? 'bg-purple-500/30 text-white border border-purple-400/40 shadow-sm'
                    : 'bg-white/[0.03] text-slate-400 hover:text-white hover:bg-white/[0.07] border border-white/5'
                }`}
              >
                Class {cls}
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Chats Section — Exact Image Layout */}
        <div className="pt-3 border-t border-purple-500/10 space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-semibold text-slate-400">Recent Chats</span>
            <span className="text-xs text-purple-400">✦</span>
          </div>

          <div className="space-y-1">
            {RECENT_CHATS.map((c) => (
              <div
                key={c.id}
                className="group p-2 rounded-xl hover:bg-white/[0.04] cursor-pointer transition-all flex flex-col"
              >
                <span className="text-xs text-slate-300 group-hover:text-white truncate font-medium">
                  {c.title}
                </span>
                <span className="text-[10px] text-slate-500 font-mono mt-0.5">
                  {c.time}
                </span>
              </div>
            ))}
          </div>

          <button
            onClick={() => router.push('/dashboard')}
            className="w-full mt-2 py-2 rounded-xl astra-card text-center text-xs text-slate-300 hover:text-white flex items-center justify-center gap-1.5"
          >
            <span>View all chats</span>
            <span>→</span>
          </button>
        </div>
      </div>

      {/* Persistent User Profile Card at Bottom */}
      <div className="pt-3 border-t border-purple-500/10 flex items-center justify-between px-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-500 text-white flex items-center justify-center text-xs font-bold flex-shrink-0 shadow-md">
            {user?.full_name ? user.full_name[0].toUpperCase() : 'U'}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-bold text-white truncate">
              {user?.full_name || 'Physics Scholar'}
            </span>
            <span className="text-[10px] text-purple-300/70 font-mono truncate">
              {user?.email || 'Student'}
            </span>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors text-xs"
          title="Sign out"
        >
          ⏻
        </button>
      </div>
    </aside>
  );
}
