import { api } from './client';

export const physicsApi = {
  getChapters: (studentClass: number) =>
    api.get(`/chapters?class=${studentClass}`),
};
