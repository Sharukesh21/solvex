# Part 9 — Placement Interview Preparation (Chapters 79–92)

- **30-Second & 2-Minute Pitch**: Explain EV's problem (STEM hallucinations), architecture (Next.js → FastAPI → Gemini + SymPy + PostgreSQL), and production hardening.
- **Top Technical Questions**:
  1. Why Next.js `/api/*` rewrites? (Eliminates cross-origin CORS issues in production.)
  2. How do you prevent LLM math hallucinations? (SymPy deterministic `physics_calculator` pre-check.)
  3. How do you secure WebSockets? (30-second single-use Redis `GETDEL` tickets, fail-closed in production.)
  4. How do you handle multi-turn context? (Last 8 `ChatMessage` rows loaded from PostgreSQL per `session_id`.)
- **DSA & Coding**: Practice Reverse String, Palindrome, Two Sum, Valid Parentheses, Merge Sorted Arrays, and Longest Substring in Python/Java with Big-O analysis.
- **HR Prep**: Connect EV's real debugging (PostgreSQL `length(json)`, CORS, WebSocket tickets, CI/CD) to ownership and problem-solving.
