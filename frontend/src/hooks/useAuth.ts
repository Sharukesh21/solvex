'use client';

import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { authApi } from '@/api/auth';

/**
 * useAuth — Centralized auth hook wrapping Zustand authStore.
 * Provides typed user, token, auth state, login, and logout.
 */
export function useAuth() {
  const { user, token, isAuthenticated, login, logout } = useAuthStore();
  const router = useRouter();

  const handleLogin = useCallback(
    async (email: string, password: string) => {
      // 1. Get token
      const tokenData = await authApi.login({ email, password });
      // 2. Temporarily persist token so client.ts interceptor can pick it up for the /me call
      useAuthStore.getState().token = tokenData.access_token;
      // 3. Fetch full user
      const me = await authApi.getMe();
      // 4. Persist with full user
      login(me, tokenData.access_token);
      return me;
    },
    [login]
  );

  const handleLogout = useCallback(() => {
    logout();
    router.push('/login');
  }, [logout, router]);

  return {
    user,
    token,
    isAuthenticated,
    login: handleLogin,
    logout: handleLogout,
  };
}
