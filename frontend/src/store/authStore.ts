/**
 * Auth Store — EV
 * ====================
 * Persists user session and token in sessionStorage so page refresh (F5)
 * does not log the student or teacher out. 
 * sessionStorage is isolated per tab and cleared on tab close (safer than localStorage).
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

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
  login: (user: User, token: string) => void;
  logout: () => void;
  setToken: (token: string) => void;
  updateUser: (user: User) => void;
}

const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      login: (user, token) => set({ user, token, isAuthenticated: true }),
      logout: () => {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('token');
          localStorage.removeItem('auth_token');
          document.cookie = 'access_token=; path=/; max-age=0; SameSite=Lax';
        }
        set({ user: null, token: null, isAuthenticated: false });
      },
      setToken: (token) => set({ token, isAuthenticated: true }),
      updateUser: (user) => set({ user }),
    }),
    {
      name: 'ev-auth-session',
      storage: createJSONStorage(() => sessionStorage),
      // Persist user and token so F5 refresh preserves active login
      partialize: (state) => ({ user: state.user, token: state.token, isAuthenticated: !!state.token }),
    }
  )
);

export { useAuthStore };
