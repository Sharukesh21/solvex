import { api } from './client';

export interface ChatSession {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  message_count?: number;
}

export interface ChatMessage {
  id: string;
  session_id: string;
  role: string;
  content: string;
  metadata_json?: Record<string, unknown>;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: string;
  link?: string;
  is_read: boolean;
  created_at: string;
}

export interface UserProfileData {
  id: string;
  email: string;
  username: string;
  full_name: string;
  role: string;
  board?: string;
  student_class?: number;
  xp: number;
  level: number;
  streak: number;
  bio?: string;
  avatar_url?: string;
  preferred_language: string;
  target_exam?: string;
  daily_goal_minutes: string;
  notifications_enabled: boolean;
  email_digest_enabled: boolean;
}

export interface LeaderboardUser {
  user_id: string;
  username: string;
  full_name: string;
  elo: number;
  wins: number;
  losses: number;
  draws: number;
  rank_tier: string;
  rank_number: number;
}

export interface StudyPlanTask {
  id: string;
  day_number: number;
  chapter_name: string;
  topic_description: string;
  estimated_minutes: number;
  task_type: string;
  is_completed: boolean;
}

export interface StudyPlan {
  id: string;
  title: string;
  target_exam: string;
  start_date: string;
  end_date: string;
  tasks: StudyPlanTask[];
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  chapter_id?: string;
  tags?: string[];
  created_at: string;
  updated_at: string;
}

export interface BookmarkItem {
  id: string;
  question_id: string;
  question_text: string;
  explanation?: string;
  chapter?: string;
  difficulty?: string;
  created_at: string;
}

export interface VideoItem {
  id: string;
  chapter_id: string;
  chapter_title: string;
  video_title: string;
  youtube_id: string;
  duration_seconds: number;
  language: string;
  class_level: number;
  thumbnail_url?: string;
}

export interface StudyGroupItem {
  id: string;
  name: string;
  description?: string;
  invite_code: string;
  created_at: string;
  member_count: number;
}

export interface GroupMessageItem {
  id: string;
  group_id: string;
  sender_name: string;
  content: string;
  is_ai: boolean;
  created_at: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// API Methods
// ─────────────────────────────────────────────────────────────────────────────

export const featuresApi = {
  // Chat History
  getSessions: () => api.get<ChatSession[]>('/chat-history/sessions'),
  createSession: (title: string) => api.post<ChatSession>(`/chat-history/sessions?title=${encodeURIComponent(title)}`),
  getSessionMessages: (sessionId: string) => api.get<ChatMessage[]>(`/chat-history/sessions/${sessionId}/messages`),
  deleteSession: (sessionId: string) => api.delete(`/chat-history/sessions/${sessionId}`),
  saveMessage: (sessionId: string | null, role: string, content: string, metadata?: Record<string, unknown>) =>
    api.post<ChatMessage>('/chat-history/messages', {
      session_id: sessionId,
      role,
      content,
      metadata,
    }),

  // Notifications
  getNotifications: () => api.get<NotificationItem[]>('/notifications'),
  markRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.post('/notifications/mark-all-read'),

  // Profile
  getProfile: () => api.get<UserProfileData>('/profile/me'),
  updateProfile: (data: Partial<UserProfileData>) => api.patch('/profile/me', data),
  changePassword: (old_password: string, new_password: string) =>
    api.post('/profile/change-password', { old_password, new_password }),

  // Leaderboard
  getLeaderboard: (limit = 50) => api.get<LeaderboardUser[]>(`/leaderboard?limit=${limit}`),
  getMyRating: () => api.get<Record<string, unknown>>('/leaderboard/me'),

  // Study Planner
  getActivePlan: () => api.get<StudyPlan | null>('/study-planner/active'),
  generatePlan: (target_exam: string, total_days = 14, daily_minutes = 60) =>
    api.post<StudyPlan>('/study-planner/generate', { target_exam, total_days, daily_minutes }),
  toggleTask: (taskId: string) => api.patch(`/study-planner/tasks/${taskId}/toggle`),

  // Notes & Bookmarks
  getNotes: () => api.get<NoteItem[]>('/notes'),
  createNote: (note: { title: string; content: string; chapter_id?: string; tags?: string[] }) =>
    api.post<NoteItem>('/notes', note),
  deleteNote: (id: string) => api.delete(`/notes/${id}`),
  getBookmarks: () => api.get<BookmarkItem[]>('/notes/bookmarks'),
  createBookmark: (bm: { question_id?: string; question_text: string; explanation?: string; chapter?: string; difficulty?: string; source?: string; options?: Record<string, string>; correct_answer?: string }) =>
    api.post<BookmarkItem>('/notes/bookmarks', bm),
  deleteBookmark: (id: string) => api.delete(`/notes/bookmarks/${id}`),

  // Videos
  getVideos: (class_level = 12, language = 'ta') =>
    api.get<VideoItem[]>(`/videos?class_level=${class_level}&language=${language}`),
  uploadVideo: (payload: { chapter_id: string; chapter_title: string; video_title: string; youtube_id: string; duration_seconds?: number; language?: string; class_level?: number }) =>
    api.post<VideoItem>('/videos', payload),

  // Study Groups
  getMyGroups: () => api.get<StudyGroupItem[]>('/study-groups'),
  createGroup: (name: string, description?: string) =>
    api.post<StudyGroupItem>('/study-groups', { name, description }),
  joinGroup: (inviteCode: string) => api.post(`/study-groups/join/${inviteCode}`),
  getGroupMessages: (groupId: string) => api.get<GroupMessageItem[]>(`/study-groups/${groupId}/messages`),
  sendGroupMessage: (groupId: string, content: string) =>
    api.post<GroupMessageItem>(`/study-groups/${groupId}/messages`, { content }),

  // Payments & Subscription
  getPlans: () => api.get<Record<string, unknown>[]>('/payments/plans'),
  getSubscription: () => api.get<Record<string, unknown>>('/payments/subscription'),
  createOrder: (plan_tier: string) => api.post<Record<string, unknown>>('/payments/create-order', { plan_tier }),
  verifyPayment: (data: { order_id: string; payment_id: string; signature: string }) =>
    api.post<Record<string, unknown>>('/payments/verify', data),

  // Dashboard summary
  getDashboardSummary: () => api.get<Record<string, unknown>>('/dashboard-summary'),
};
