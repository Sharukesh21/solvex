import { api } from './client';
import { User } from '@/store/authStore';

export const authApi = {
  login: async ({ email, password }: { email: string; password: string }) => {
    const formData = new URLSearchParams();
    formData.append('username', email);
    formData.append('password', password);

    return api.post<{ access_token: string; token_type: string }>('/auth/login', formData, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
  },

  getMe: async () => {
    return api.get<User>('/auth/me');
  },

  register: async (userData: Record<string, unknown>) => {
    return api.post('/auth/register', userData);
  },

  completeOnboarding: async (data: {
    full_name: string;
    role: 'student' | 'teacher';
    student_class?: number;
  }) => {
    return api.post<User>('/auth/onboarding', data);
  },
};
