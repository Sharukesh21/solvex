import { api } from './client';

export const physicsApi = {
  getChapters: (studentClass: number) =>
    api.get(`/physics/chapters?class=${studentClass}`),
  getChapterTopics: (chapterId: string) =>
    api.get(`/physics/chapters/${chapterId}/topics`),
};
