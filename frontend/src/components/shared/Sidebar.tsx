'use client';

import { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';

export function Sidebar() {
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    const fetchUnread = async () => {
      try {
        const token = useAuthStore.getState().token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
        if (!token) return;
        const res = await fetch('/api/notifications/unread-count', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok && active) {
          const data = await res.json();
          setUnreadCount(data.unread_count || 0);
        }
      } catch {}
    };
    fetchUnread();
    const id = setInterval(fetchUnread, 30000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [pathname]);

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const role = user?.role || 'student';

  // Strict Separation of Roles for Real-World School SaaS:
  // 1. Students: Learning, practicing, revision, battles, personal study planning, notes
  // 2. Teachers: Exam creation, rubric grading, roster analytics, live clicker poll hosting
  // 3. Admins: Tenant management, institutional subscriptions, system settings

  const studentNavItems = [
    { href: '/dashboard', label: 'AI Study Workspace', icon: '✦' },
    { href: '/battle', label: '1v1 Live Quiz Battle', icon: '⚔️' },
    { href: '/study-planner', label: 'My Study Planner', icon: '📅' },
    { href: '/notes', label: 'Notes & Bookmarks', icon: '🔖' },
    { href: '/leaderboard', label: 'Global ELO Arena', icon: '🏆' },
    { href: '/study-groups', label: 'Study Squads', icon: '👥' },
    { href: '/chat-history', label: 'Chat Archive', icon: '💬' },
    { href: '/video-library', label: 'Video Lectures', icon: '📺' },
    { href: '/exam-predictor', label: 'NEET & JEE Predictor', icon: '🎯' },
    { href: '/classroom', label: 'Join Live Class & Poll', icon: '🏫' },
    { href: '/socratic-debate', label: 'Socratic AI Debate', icon: '🎭' },
    { href: '/sandbox', label: 'Physics Sandbox Studio', icon: '⚡' },
    { href: '/bilingual', label: 'Tamil Glossary', icon: '🌐' },
    { href: '/labs', label: 'Virtual Laboratories', icon: '⚛' },
    { href: '/practice', label: 'Formula & MCQ Bank', icon: '∑' },
    { href: '/notifications', label: 'Notifications', icon: '🔔' },
    { href: '/profile', label: 'Student Profile', icon: '👤' },
  ];

  const teacherNavItems = [
    { href: '/teacher-dashboard', label: 'Faculty Command Center', icon: '◈' },
    { href: '/question-paper-generator', label: 'Question Paper Generator', icon: '📋' },
    { href: '/handwritten-evaluator', label: 'Handwritten Answer Grader', icon: '📸' },
    { href: '/classroom', label: 'Live Poll & Clicker Host', icon: '🏫' },
    { href: '/dashboard', label: 'Curriculum AI Engine', icon: '✦' },
    { href: '/study-groups', label: 'Class Study Groups', icon: '👥' },
    { href: '/practice', label: 'Question Bank Curator', icon: '∑' },
    { href: '/labs', label: 'Lab Demonstrator', icon: '⚛' },
    { href: '/bilingual', label: 'Curriculum Glossary', icon: '🌐' },
    { href: '/sandbox', label: 'Sandbox Studio', icon: '⚡' },
    { href: '/notifications', label: 'Faculty Alerts', icon: '🔔' },
    { href: '/profile', label: 'Faculty Profile', icon: '👤' },
  ];

  const adminNavItems = [
    // Institutional & Management Controls
    { href: '/admin-dashboard', label: 'Institution Console', icon: '⚙' },
    { href: '/teacher-dashboard', label: 'Faculty Portal', icon: '◈' },
    
    // Core Educational & AI Engines
    { href: '/dashboard', label: 'AI Workspace', icon: '✦' },
    { href: '/chat-history', label: 'All Chat Archives', icon: '💬' },
    { href: '/question-paper-generator', label: 'Question Paper Generator', icon: '📋' },
    { href: '/handwritten-evaluator', label: 'Handwritten Answer Grader', icon: '📸' },
    { href: '/classroom', label: 'Classroom & Clicker Hub', icon: '🏫' },
    
    // Student & Competitive Portals
    { href: '/battle', label: '1v1 Live Quiz Battle', icon: '⚔️' },
    { href: '/leaderboard', label: 'Global ELO Arena', icon: '🏆' },
    { href: '/study-planner', label: 'AI Study Planner', icon: '📅' },
    { href: '/study-groups', label: 'Study Squads', icon: '👥' },
    { href: '/notes', label: 'Notes & Bookmarks', icon: '🔖' },
    { href: '/video-library', label: 'Video Lecture Library', icon: '📺' },
    { href: '/exam-predictor', label: 'NEET & JEE Predictor', icon: '🎯' },
    { href: '/socratic-debate', label: 'Socratic AI Debate', icon: '🎭' },
    { href: '/sandbox', label: 'Physics Sandbox Studio', icon: '⚡' },
    { href: '/bilingual', label: 'Tamil + English Glossary', icon: '🌐' },
    { href: '/labs', label: 'Virtual Laboratories', icon: '⚛' },
    { href: '/practice', label: 'Formula & Question Bank', icon: '∑' },
    
    // System & Alerts
    { href: '/notifications', label: 'System Broadcasts', icon: '🔔' },
    { href: '/profile', label: 'Admin Profile', icon: '👤' },
  ];

  const navItems = role === 'admin' 
    ? adminNavItems 
    : role === 'teacher' 
      ? teacherNavItems 
      : studentNavItems;

  return (
    <>
      {/* Mobile Hamburger Button (< lg) */}
      <button
        type="button"
        aria-label="Open navigation menu"
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-3 left-3 z-40 w-10 h-10 rounded-xl flex items-center justify-center shadow-md border border-black/10"
        style={{ background: 'var(--dp-color-surface)', color: 'var(--dp-color-ink)' }}
      >
        <span className="text-lg font-bold">☰</span>
      </button>

      {/* Mobile Slide-Over Backdrop */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/40 backdrop-blur-xs"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`${
          mobileOpen ? 'fixed inset-y-0 left-0 flex' : 'hidden'
        } lg:flex w-64 h-[100dvh] lg:sticky top-0 flex-col justify-between z-50 select-none transition-transform`}
        style={{
          background: 'var(--dp-color-surface)',
          boxShadow: '4px 0 24px -4px rgba(56,49,57,0.10), inset -2px 0 6px rgba(255,255,255,0.60)',
          padding: '20px 16px',
          fontFamily: 'var(--dp-typography-face)',
        }}
      >
      <div className="flex flex-col h-full overflow-y-auto space-y-5 pr-1">

        {/* Brand — logo image */}
        <div className="flex items-center gap-3 px-2 pt-1">
          <img
            src="/navbar-sidebar-logo.svg"
            alt="EV Platform Logo"
            className="w-10 h-10 object-contain rounded-xl flex-shrink-0 drop-shadow-sm"
          />
          <div className="flex flex-col">
            <span
              className="font-extrabold text-sm tracking-tight flex items-center gap-1.5"
              style={{ color: 'var(--dp-color-ink)', letterSpacing: '-0.03em' }}
            >
              EV
              <span
                className="text-[9px] font-bold px-1.5 py-0.5"
                style={{
                  borderRadius: 'var(--dp-radius-control)',
                  background: 'var(--dp-color-surface-compare)',
                  color: 'var(--dp-color-ink)',
                }}
              >
                AI
              </span>
            </span>
            <span
              className="text-[10px] tracking-wide"
              style={{ color: 'var(--dp-color-ink-secondary)', fontFamily: 'var(--dp-typography-face)' }}
            >
              Physics Intelligence
            </span>
          </div>
        </div>

        {/* Primary Navigation */}
        <nav className="space-y-1.5" aria-label="Primary navigation">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== '/dashboard' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                onMouseEnter={() => router.prefetch(item.href)}
                className="flex items-center gap-3 px-3.5 py-2.5 text-xs font-semibold tracking-wide transition-all focus-visible:outline-none"
                style={{
                  borderRadius: '20px',
                  color: isActive ? 'var(--dp-color-ink)' : 'var(--dp-color-ink-secondary)',
                  background: isActive ? 'var(--dp-color-accent)' : 'transparent',
                  boxShadow: isActive
                    ? '0 4px 14px -4px rgba(56,49,57,0.18), inset 2px 2px 4px rgba(255,255,255,0.65), inset -2px -2px 4px rgba(56,49,57,0.12)'
                    : 'none',
                  transition: 'all 180ms ease',
                  outline: 'none',
                }}
                aria-current={isActive ? 'page' : undefined}
                onFocus={(e) => { (e.currentTarget as HTMLElement).style.boxShadow = `0 0 0 3px var(--dp-color-ink), 0 4px 14px -4px rgba(56,49,57,0.18)`; }}
                onBlur={(e) => {
                  if (isActive) {
                    (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 14px -4px rgba(56,49,57,0.18), inset 2px 2px 4px rgba(255,255,255,0.65), inset -2px -2px 4px rgba(56,49,57,0.12)';
                  } else {
                    (e.currentTarget as HTMLElement).style.boxShadow = 'none';
                  }
                }}
              >
                <span className="text-sm w-5 text-center flex-shrink-0">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Classes 6–12 Quick Jump */}
        <div
          className="pt-4"
          style={{ borderTop: '1px solid rgba(56,49,57,0.10)' }}
        >
          <span
            className="px-2 text-[10px] font-bold uppercase tracking-wider block mb-2"
            style={{ color: 'var(--dp-color-ink-secondary)' }}
          >
            Curriculum (TN Board)
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {[6, 7, 8, 9, 10, 11, 12].map((cls) => {
              const isActive = pathname === `/class/${cls}`;
              return (
                <Link
                  key={cls}
                  href={`/class/${cls}`}
                  prefetch={true}
                  onMouseEnter={() => router.prefetch(`/class/${cls}`)}
                  className="px-2.5 py-2 text-[11px] font-semibold text-center transition-all focus-visible:outline-none"
                  style={{
                    borderRadius: '14px',
                    color: isActive ? 'var(--dp-color-ink)' : 'var(--dp-color-ink-secondary)',
                    background: isActive ? 'var(--dp-color-surface-warm)' : 'var(--dp-color-ground)',
                    boxShadow: isActive
                      ? '0 3px 10px -3px rgba(56,49,57,0.16), inset 2px 2px 4px rgba(255,255,255,0.65), inset -1px -1px 3px rgba(56,49,57,0.10)'
                      : 'inset 1px 1px 3px rgba(255,255,255,0.55), inset -1px -1px 2px rgba(56,49,57,0.07)',
                    fontWeight: isActive ? 700 : 500,
                  }}
                  aria-current={isActive ? 'page' : undefined}
                >
                  Class {cls}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* User Profile Footer */}
      <div
        className="pt-3 flex items-center justify-between px-1"
        style={{ borderTop: '1px solid rgba(56,49,57,0.10)' }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-8 h-8 flex items-center justify-center text-xs font-bold flex-shrink-0"
            style={{
              borderRadius: '12px',
              background: 'var(--dp-color-surface-support)',
              color: 'var(--dp-color-ink)',
              boxShadow: '0 3px 10px -3px rgba(56,49,57,0.14), inset 2px 2px 4px rgba(255,255,255,0.65), inset -1px -1px 3px rgba(56,49,57,0.10)',
            }}
          >
            {user?.full_name ? user.full_name[0].toUpperCase() : 'U'}
          </div>
          <div className="flex flex-col min-w-0">
            <span
              className="text-xs font-bold truncate flex items-center gap-1.5"
              style={{ color: 'var(--dp-color-ink)' }}
            >
              {user?.full_name || 'Physics Scholar'}
              <span
                className="text-[9px] font-extrabold px-1.5 py-0.2 rounded-full uppercase"
                style={{
                  background: role === 'teacher' ? 'var(--dp-color-surface-warm)' : role === 'admin' ? 'var(--dp-color-accent)' : 'var(--dp-color-surface-compare)',
                  color: 'var(--dp-color-ink)'
                }}
              >
                {role}
              </span>
            </span>
            <span
              className="text-[10px] truncate"
              style={{ color: 'var(--dp-color-ink-secondary)' }}
            >
              {user?.email || 'Logged In'}
            </span>
          </div>
        </div>

        <button
          onClick={handleLogout}
          title="Sign Out"
          className="p-2 transition-all focus-visible:outline focus-visible:outline-3 focus-visible:outline-[var(--dp-color-ink)]"
          style={{
            borderRadius: '12px',
            background: 'var(--dp-color-surface-cool)',
            color: 'var(--dp-color-ink)',
            boxShadow: '0 3px 10px -3px rgba(56,49,57,0.14), inset 2px 2px 4px rgba(255,255,255,0.65), inset -1px -1px 3px rgba(56,49,57,0.10)',
            border: 'none',
            cursor: 'pointer',
            fontSize: '14px',
          }}
        >
          ⏻
        </button>
      </div>
    </aside>
    </>
  );
}
