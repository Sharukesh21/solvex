'use client';

import { useAuthStore } from '@/store/authStore';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useState } from 'react';

const CLASSES = [
  { id: 6, name: 'Class 6', badge: 'Primary', color: 'text-sky-400' },
  { id: 7, name: 'Class 7', badge: 'Middle I', color: 'text-teal-400' },
  { id: 8, name: 'Class 8', badge: 'Middle II', color: 'text-green-400' },
  { id: 9, name: 'Class 9', badge: 'Foundations', color: 'text-blue-400' },
  { id: 10, name: 'Class 10', badge: 'Secondary', color: 'text-emerald-400' },
  { id: 11, name: 'Class 11', badge: 'Higher Sec I', color: 'text-purple-400' },
  { id: 12, name: 'Class 12', badge: 'Board Final', color: 'text-rose-400' },
];

export function Sidebar() {
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <aside
      className={`h-screen sticky top-0 flex flex-col justify-between border-r border-white/5 bg-[#0b0f19]/90 backdrop-blur-2xl transition-all duration-300 z-50 ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      <div className="flex flex-col h-full overflow-y-auto px-3.5 py-4 space-y-6">
        {/* Brand & Collapse Header */}
        <div className="flex items-center justify-between px-1">
          <Link href="/dashboard" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-cyan-400 p-[1.5px] shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform flex-shrink-0">
              <div className="w-full h-full bg-[#0d121f] rounded-[11px] flex items-center justify-center text-lg">
                ⚛️
              </div>
            </div>
            {!collapsed && (
              <div className="flex flex-col">
                <span className="font-extrabold text-base tracking-tight text-white group-hover:text-indigo-300 transition-colors">
                  Zyricon AI
                </span>
                <span className="text-[10px] font-mono text-slate-400 tracking-wider">
                  Physics Intelligence
                </span>
              </div>
            )}
          </Link>

          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
            title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {collapsed ? '→' : '◫'}
          </button>
        </div>

        {/* Primary Action Button: New Session */}
        <Link
          href="/dashboard"
          className="flex items-center justify-center gap-2.5 w-full py-2.5 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-200 text-xs font-semibold tracking-wide shadow-sm hover:border-indigo-400/40 transition-all group"
        >
          <span className="text-indigo-400 group-hover:rotate-90 transition-transform">＋</span>
          {!collapsed && <span>New Session</span>}
        </Link>

        {/* Section 1: Core AI Suite */}
        <div className="space-y-1">
          {!collapsed && (
            <span className="px-2 text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block mb-1">
              Core Capabilities
            </span>
          )}

          <Link
            href="/dashboard"
            className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all ${
              pathname === '/dashboard' || pathname === '/chat'
                ? 'bg-gradient-to-r from-indigo-600/80 to-purple-600/80 text-white shadow-md shadow-indigo-500/20 border border-white/15'
                : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
            }`}
          >
            <span className="text-base flex-shrink-0">💬</span>
            {!collapsed && <span>AI Chat Landing</span>}
          </Link>

          <Link
            href="/labs"
            className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all ${
              pathname.startsWith('/labs')
                ? 'bg-gradient-to-r from-emerald-600/80 to-teal-600/80 text-white shadow-md shadow-emerald-500/20 border border-white/15'
                : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
            }`}
          >
            <span className="text-base flex-shrink-0">🔬</span>
            {!collapsed && <span>3D Virtual Labs</span>}
          </Link>

          <Link
            href="/practice"
            className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all ${
              pathname === '/practice'
                ? 'bg-gradient-to-r from-amber-600/80 to-orange-600/80 text-white shadow-md shadow-amber-500/20 border border-white/15'
                : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
            }`}
          >
            <span className="text-base flex-shrink-0">🎯</span>
            {!collapsed && <span>Practice & Mastery</span>}
          </Link>
        </div>

        {/* Section 2: Dedicated Class Portions 6 to 12 */}
        <div className="space-y-1">
          {!collapsed && (
            <span className="px-2 text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block mb-1">
              Class Syllabus (6–12)
            </span>
          )}

          {CLASSES.map((cls) => {
            const isSelected = pathname === `/class/${cls.id}`;
            return (
              <Link
                key={cls.id}
                href={`/class/${cls.id}`}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                  isSelected
                    ? 'bg-white/15 text-white border border-white/25 shadow-sm shadow-indigo-950'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-sm">📁</span>
                  {!collapsed && <span className="font-semibold text-slate-300">{cls.name}</span>}
                </div>
                {!collapsed && (
                  <span className={`text-[10px] font-mono font-medium ${cls.color}`}>
                    {cls.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Bottom User Profile Section */}
      <div className="p-3 border-t border-white/5 bg-[#090d16]/80 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white/[0.03] border border-white/5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
              {user?.full_name?.charAt(0) || user?.username?.charAt(0) || 'U'}
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-200 truncate">
                  {user?.full_name || user?.username || 'Guest'}
                </p>
                <p className="text-[10px] font-mono text-indigo-400 uppercase tracking-wider">
                  {user?.role || 'Free Tier'}
                </p>
              </div>
            )}
          </div>

          {!collapsed && (
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors text-xs"
              title="Sign Out"
            >
              ⎋
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
