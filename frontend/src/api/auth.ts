import { api } from './client';

export const authApi = {
  login: async ({ email, password }: { email: string; password: string }) => {
    const formData = new URLSearchParams();
    formData.append('username', email);
    formData.append('password', password);

    return api.post('/auth/login', formData, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
  },

  getMe: async () => {
    return api.get('/auth/me');
  },

  register: async (userData: any) => {
    return api.post('/auth/register', userData);
  },

  completeOnboarding: async (data: {
    full_name: string;
    role: 'student' | 'teacher';
    student_class?: number;
  }) => {
    return api.post('/auth/onboarding', data);
  },
};
