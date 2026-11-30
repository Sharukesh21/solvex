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
      <div
        className="max-w-7xl mx-auto px-5 py-3 flex items-center justify-between"
        style={{
          background: 'var(--dp-color-surface)',
          borderRadius: 'var(--dp-radius-control)',
          boxShadow: '0 8px 32px -4px rgba(56,49,57,0.12), inset 2px 2px 6px rgba(255,255,255,0.85), inset -2px -2px 6px rgba(56,49,57,0.08)',
        }}
      >
        {/* Brand */}
        <Link href="/dashboard" className="flex items-center gap-3 group">
          <img
            src="/navbar-sidebar-logo.svg"
            alt="EV Platform Logo"
            className="w-10 h-10 object-contain rounded-xl flex-shrink-0 drop-shadow-sm"
          />
          <div>
            <div className="flex items-center gap-1.5">
              <span
                className="font-extrabold text-base tracking-tight"
                style={{ color: 'var(--dp-color-ink)' }}
              >
                EV
              </span>
              <span
                className="px-2 py-0.5 text-[10px] font-bold rounded-full uppercase"
                style={{
                  background: 'var(--dp-color-surface-warm)',
                  color: 'var(--dp-color-ink)',
                  boxShadow: 'inset 1px 1px 2px rgba(255,255,255,0.7)',
                }}
              >
                Astra v2.5
              </span>
            </div>
            <p className="text-[10px] font-medium" style={{ color: 'var(--dp-color-ink-secondary)' }}>
              TN Board Physics Neural Hub
            </p>
          </div>
        </Link>

        {/* Floating Capsule Nav */}
        <nav
          className="hidden md:flex items-center gap-1 p-1.5 rounded-full"
          style={{
            background: 'var(--dp-color-ground)',
            boxShadow: 'inset 2px 2px 4px rgba(56,49,57,0.06), inset -2px -2px 4px rgba(255,255,255,0.8)',
          }}
        >
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all"
                style={{
                  background: isActive ? 'var(--dp-color-accent)' : 'transparent',
                  color: 'var(--dp-color-ink)',
                  boxShadow: isActive
                    ? '0 3px 10px -2px rgba(56,49,57,0.18), inset 1px 1px 2px rgba(255,255,255,0.8), inset -1px -1px 2px rgba(56,49,57,0.1)'
                    : 'none',
                }}
              >
                <span>{link.icon}</span>
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right User Bar */}
        <div className="flex items-center gap-3">
          <div
            className="flex items-center gap-2.5 px-3 py-1.5 rounded-full"
            style={{
              background: 'var(--dp-color-ground)',
              boxShadow: 'inset 1px 1px 3px rgba(255,255,255,0.8), inset -1px -1px 3px rgba(56,49,57,0.05)',
            }}
          >
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#2e7d32' }} />
            <div className="text-right">
              <p className="text-xs font-bold leading-none" style={{ color: 'var(--dp-color-ink)' }}>
                {user?.full_name || user?.username || 'Student'}
              </p>
              <p className="text-[10px] uppercase font-semibold leading-tight mt-0.5" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                {user?.role || 'Guest'}
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            title="Sign Out"
            className="clay-btn clay-btn-warm px-3.5 py-1.5 text-xs font-bold"
          >
            Sign Out
          </button>
        </div>
      </div>
    </header>
  );
}
