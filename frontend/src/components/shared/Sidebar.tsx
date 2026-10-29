'use client';

import { useAuthStore } from '@/store/authStore';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';

export function Sidebar() {
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const navItems = [
    { href: '/dashboard', label: 'AI Workspace', icon: '✦' },
    { href: '/labs', label: 'Virtual Laboratories', icon: '⚛' },
    { href: '/practice', label: 'Formula & Numerical Bank', icon: '∑' },
    { href: '/teacher-dashboard', label: 'Faculty Portal', icon: '◈' },
    { href: '/admin-dashboard', label: 'System Console', icon: '⚙' },
  ];

  return (
    <aside className="w-64 h-screen sticky top-0 flex flex-col justify-between border-r border-teal-500/10 bg-[#0B3037]/85 backdrop-blur-2xl z-50 p-4 select-none shadow-2xl">
      <div className="flex flex-col h-full overflow-y-auto space-y-6 pr-1">
        {/* Brand Header — SOLVEX AI with Deep Teal Silk Badge */}
        <div className="flex items-center gap-3 px-2 pt-1">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#134E5E] to-[#2DD4BF] p-[1.5px] shadow-lg shadow-teal-900/40 flex items-center justify-center">
            <div className="w-full h-full bg-[#0B3037] rounded-[10px] flex items-center justify-center text-sm font-black text-teal-300">
              S
            </div>
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-base tracking-tight text-white flex items-center gap-1.5 font-sans">
              SOLVEX <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 font-semibold border border-teal-500/30">AI</span>
            </span>
            <span className="text-[10px] font-mono text-teal-200/70">Physics Intelligence</span>
          </div>
        </div>

        {/* Primary Navigation Pills */}
        <div className="space-y-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-[#134E5E] to-[#0B3037] text-white border border-teal-400/40 shadow-md shadow-teal-950/40'
                    : 'text-teal-100/70 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <span className={`text-sm font-mono ${isActive ? 'text-teal-300' : 'text-teal-400/80'}`}>{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Classes 6–12 Quick Jump Pills */}
        <div className="pt-2 border-t border-teal-500/10">
          <span className="px-2 text-[10px] font-mono uppercase tracking-wider text-teal-300/80 font-bold block mb-2">
            Curriculum (TN Board)
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {[6, 7, 8, 9, 10, 11, 12].map((cls) => (
              <Link
                key={cls}
                href={`/class/${cls}`}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono text-center transition-all ${
                  pathname === `/class/${cls}`
                    ? 'bg-[#134E5E] text-white border border-teal-400/50 shadow-sm font-bold'
                    : 'bg-white/[0.02] text-teal-100/70 hover:text-white hover:bg-white/[0.06] border border-white/[0.04]'
                }`}
              >
                Class {cls}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Persistent User Profile Card at Bottom */}
      <div className="pt-3 border-t border-teal-500/10 flex items-center justify-between px-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#134E5E] to-[#2DD4BF] text-[#0B3037] flex items-center justify-center text-xs font-bold flex-shrink-0 shadow-md">
            {user?.full_name ? user.full_name[0].toUpperCase() : 'U'}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-bold text-white truncate">
              {user?.full_name || 'Physics Scholar'}
            </span>
            <span className="text-[10px] text-teal-200/60 font-mono truncate">
              {user?.email || 'Logged In'}
            </span>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="p-1.5 rounded-lg text-teal-200/50 hover:text-rose-400 hover:bg-rose-500/10 transition"
          title="Sign Out"
        >
          ⏻
        </button>
      </div>
    </aside>
  );
}
