import { api } from './client';

export const analyticsApi = {
  getAnalytics: () => api.get('/analytics'),
  askMentor: (message: string) => api.post('/mentor/chat', { message }),
};
