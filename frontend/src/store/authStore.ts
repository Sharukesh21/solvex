/**
 * Auth Store — EV
 * ====================
 * Keeps only non-sensitive user metadata in memory.
 * Authentication tokens are managed via HttpOnly, Secure, SameSite cookies
 * set by the backend — never persisted in sessionStorage or localStorage.
 */

import { create } from 'zustand';

type UserRole = 'student' | 'teacher' | 'admin';

export interface User {
  id: string;
  email: string;
  username: string;
  full_name: string | null;
  role: UserRole;
  board?: string | null;
  student_class?: number | null;
  is_onboarded?: boolean;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (user: User, token?: string | null) => void;
  logout: () => void;
  setToken: (token: string | null) => void;
  updateUser: (user: User) => void;
}

const useAuthStore = create<AuthState>()((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  login: (user, token = null) => set({ user, token, isAuthenticated: true }),
  logout: () => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('ev-auth-session');
      localStorage.removeItem('token');
      localStorage.removeItem('auth_token');
      // Ask backend to clear HttpOnly auth & CSRF cookies
      fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    }
    set({ user: null, token: null, isAuthenticated: false });
  },
  setToken: (token) => set((state) => ({ token, isAuthenticated: Boolean(token || state.user) })),
  updateUser: (user) => set({ user }),
}));

export { useAuthStore };
