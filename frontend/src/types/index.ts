// Shared TypeScript types for the application

export type UserRole = 'student' | 'teacher' | 'admin' | 'STUDENT' | 'TEACHER' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  username: string;
  full_name: string | null;
  role: UserRole;
  board?: string | null;
  student_class?: number | null;
  xp?: number;
  level?: number;
  streak?: number;
  is_active?: boolean;
  created_at?: string;
}

export interface Chapter {
  id?: string;
  student_class: number;
  chapter_name: string;
  chapter_number: number;
  learning_objectives?: string[];
}

/** Chat message — alias for ChatMessage for convenience */
export interface Message {
  role: 'user' | 'assistant';
  content: string;
  sources?: ChapterSource[];
  image?: string | null;
}

export type ChatMessage = Message;

export interface ChapterSource {
  Class: number;
  Chapter: number;
  'Chapter Name': string;
  Topic: string;
  Subtopic?: string;
  Board?: string;
  Type?: string;
}

export interface AuthToken {
  access_token: string;
  token_type: string;
}

export interface ApiError {
  status: number;
  message: string;
  data?: unknown;
}
