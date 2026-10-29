import { api } from './client';

export const chatApi = {
  sendMessage: (payload: {
    message: string;
    mode: string;
    student_class: number | null;
    language: string;
    image_base64?: string | null;
  }) => api.post('/chat', payload),
  
  askMentor: (message: string) => api.post('/chat', { 
    message, 
    mode: 'learn', 
    student_class: null, 
    language: 'english' 
  }),

  downloadRevisionPdfUrl: (studentClass: number) => 
    `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/physics/revision-pdf/${studentClass}`,
};
