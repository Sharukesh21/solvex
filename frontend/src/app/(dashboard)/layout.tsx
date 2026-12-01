'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { Sidebar } from '@/components/shared/Sidebar';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, user } = useAuthStore();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) {
      if (!isAuthenticated) {
        router.push('/login');
      } else if (user && user.is_onboarded === false && user.role !== 'admin') {
        router.push('/onboarding');
      }
    }
  }, [mounted, isAuthenticated, user, router]);

  if (!mounted || !isAuthenticated || (user && user.is_onboarded === false && user.role !== 'admin')) {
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
