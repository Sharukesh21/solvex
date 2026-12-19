# Part 2 — Frontend (Chapters 07–19)

- **Ch 07–09 (HTML/CSS/JS/TS)**: Semantic HTML, Tailwind CSS Claymorphism tokens (`globals.css`), `100dvh` + `viewportFit: "cover"` (`layout.tsx`), TypeScript interfaces (`ChatSession`, `User`).
- **Ch 10–11 (React & Next.js 16)**: App Router (`(dashboard)/layout.tsx` auth guard, `/login`, `/auth/callback`), `useState`, `useEffect`, `useRef` (WebSockets/SSE), `<Suspense>` boundaries around `useSearchParams()`.
- **Ch 12–13 (UI & State)**: Zustand `useAuthStore` (`sessionStorage` persistence, `logout()` clears `localStorage` + cookie), `Sidebar.tsx` mobile `☰` drawer (`< lg`) + 30s unread notification polling.
- **Ch 14–19 (Auth, Chat, Streaming, API & Responsive)**:
  - `login/page.tsx` → `POST /api/auth/login-json`
  - `ChatMessage.tsx` → Markdown + KaTeX math + Copy + Flashcards + 👍/👎 (`POST /api/chat/feedback`)
  - `next.config.ts` → `/api/*` rewrite proxy to `https://ev-chatbot-backend.onrender.com/api/*` (eliminates CORS in production).
