'use client';

import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { authApi } from '@/api/auth';

/**
 * /auth/callback
 * ──────────────
 * Backend redirects here after OAuth with:
 * ?token=JWT&role=...&needs_onboarding=true|false
 *
 * If needs_onboarding is true, routes to /onboarding for one-time role/name setup.
 * Otherwise, routes straight to the corresponding dashboard.
 */
function AuthCallbackInner() {
  const router = useRouter();
  const params = useSearchParams();
  const login  = useAuthStore((s) => s.login);

  useEffect(() => {
    const token = params.get('token');
    const role  = params.get('role');
    const needsOnboarding = params.get('needs_onboarding') === 'true';

    if (!token) {
      router.replace('/login');
      return;
    }

    // Temporarily store token so the /me request can attach the Bearer header
    useAuthStore.getState().token = token;

    authApi.getMe()
      .then((user) => {
        login(user, token);
        if (needsOnboarding || !user.is_onboarded) {
          router.replace('/onboarding');
        } else if (role === 'admin' || user.role === 'admin') {
          router.replace('/admin-dashboard');
        } else if (role === 'teacher' || user.role === 'teacher') {
          router.replace('/teacher-dashboard');
        } else {
          router.replace('/dashboard');
        }
      })
      .catch(() => {
        router.replace('/login?error=auth_failed');
      });
  }, [router, params, login]);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center gap-4"
      style={{ background: 'var(--dp-color-ground)' }}
    >
      <span
        className="w-10 h-10 border-4 rounded-full animate-spin"
        style={{
          borderColor: 'rgba(56,49,57,0.15)',
          borderTopColor: 'var(--dp-color-accent)',
        }}
      />
      <p
        className="text-sm font-semibold"
        style={{ color: 'var(--dp-color-ink-secondary)' }}
      >
        Signing you in…
      </p>
    </div>
  );
}

export default function AuthCallback() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <p className="text-sm font-semibold">Signing you in…</p>
        </div>
      }
    >
      <AuthCallbackInner />
    </Suspense>
  );
}
