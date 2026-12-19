import { api, API_BASE_URL, SERVER_ORIGIN } from './client';
import { ChapterSource } from '@/types';
import { useAuthStore } from '@/store/authStore';

export interface ChatMessagePayload {
  message: string;
  mode: string;
  student_class: number | null;
  language: string;
  image_base64?: string | null;
  session_id?: string | null;
}

export const chatApi = {
  sendMessage: (payload: ChatMessagePayload) => api.post<{ answer: string; sources?: ChapterSource[] }>('/chat', payload),
  
  askMentor: (message: string) => api.post<{ answer: string; sources?: ChapterSource[] }>('/chat', { 
    message, 
    mode: 'learn', 
    student_class: null, 
    language: 'english' 
  }),

  downloadRevisionPdfUrl: (studentClass: number) => 
    `${SERVER_ORIGIN}/api/physics/revision-pdf/${studentClass}`,

  /**
   * Stream response token by token using SSE (ChatGPT / Gemini style)
   */
  streamChat: async function* (
    payload: ChatMessagePayload,
    signal?: AbortSignal
  ): AsyncGenerator<string, void, unknown> {
    const token = useAuthStore.getState().token;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'text/event-stream',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/chat/stream`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal,
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Streaming failed (${response.status}): ${err}`);
    }

    if (!response.body) {
      throw new Error('ReadableStream not supported on this response.');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data:')) continue;

          const jsonStr = trimmed.replace(/^data:\s*/, '');
          if (!jsonStr) continue;

          try {
            const data = JSON.parse(jsonStr);
            if (data.error) {
              throw new Error(data.error);
            }
            if (data.token) {
              yield data.token;
            }
            if (data.done) {
              return;
            }
          } catch (pe) {
            // Non-JSON SSE line or malformed chunk, skip
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  },
};
