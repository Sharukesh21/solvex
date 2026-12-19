# Part 6 — EV Educational Features & Internal Implementation

| Feature | Frontend | Backend | Data / AI |
|---|---|---|---|
| **AI Chat Workspace** | `dashboard/page.tsx`, `ChatMessage.tsx` | `chat.py` (`/stream`, `/feedback`, `/memory`) | Gemini 3.1 + SymPy + BM25 |
| **1v1 Quiz Battle** | `battle/page.tsx` | `battle_engine.py` | `tn_questions` + `PlayerRating` ELO |
| **Live Classroom** | `classroom/page.tsx` | `classroom_poll.py` | WebSocket room + live histogram |
| **AI Study Planner** | `study-planner/page.tsx` | `study_planner.py` | Optimistic toggle + `STUDY`/`MCQ`/`REVISION` prompts |
| **Handwritten Grader** | `handwritten-evaluator/page.tsx` | `handwritten_solver.py` | Gemini Vision + 4-tier rubric |
| **Notifications** | `Sidebar.tsx`, `notifications/page.tsx` | `notifications.py` (`/unread-count`) | Supabase `notifications` table |
