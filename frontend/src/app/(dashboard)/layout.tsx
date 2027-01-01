'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { Sidebar } from '@/components/shared/Sidebar';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, isInitializing, user, restoreSession } = useAuthStore();
  const router = useRouter();
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  useEffect(() => {
    if (mounted && !isInitializing) {
      if (!isAuthenticated) {
        router.push('/login');
      } else if (user && user.is_onboarded === false && user.role !== 'admin') {
        router.push('/onboarding');
      }
    }
  }, [mounted, isInitializing, isAuthenticated, user, router]);

  if (!mounted || isInitializing || !isAuthenticated || (user && user.is_onboarded === false && user.role !== 'admin')) {
    return null;
  }

  return (
    <div
      className="min-h-[100dvh] flex relative"
      style={{ background: 'var(--dp-color-ground)', color: 'var(--dp-color-ink)' }}
    >
      {/* Vertical Navigation Sidebar */}
      <Sidebar />

      {/* Main View Area */}
      <main className="flex-1 min-w-0 overflow-y-auto h-[100dvh] pb-[env(safe-area-inset-bottom)] flex flex-col">
        <div className="flex-1 flex flex-col">
          {children}
        </div>
      </main>
    </div>
  );
}
