# Chapter 03 — EV System Architecture
*(Part 1 · Intermediate → Production)*

## 1. Complete System Diagram
```
Student / Teacher / Admin (Browser · Desktop · Mobile)
        │
        ▼
Frontend — Next.js 16 + React 19 + TypeScript (Vercel: ev-ai-ecru.vercel.app)
   ├── /api/* rewrite proxy (next.config.ts) ──► HTTP / SSE
   └── Direct WebSocket (wss://ev-chatbot-backend.onrender.com)
        │
        ▼
Backend — FastAPI + Gunicorn/Uvicorn (Render: ev-chatbot-backend.onrender.com)
   ├── Auth & Security (JWT, OAuth 2.0, slowapi, ws_tickets.py)
   ├── AI Orchestrator (orchestrator.py, tools/registry.py, rag_pipeline.py)
   └── Real-Time Engines (battle_engine.py, classroom_poll.py, voice_stream.py)
        │
        ├──► Supabase PostgreSQL (Users, Chats, Curriculum, Notifications, ELO)
        ├──► Redis (Atomic WebSocket tickets, readiness check)
        └──► Google Gemini 3.1 (Streaming text + Multimodal Vision)
```

## 2. Request Lifecycle (Chat Example)
1. User types a question in `ChatInput.tsx` and clicks Send.
2. Browser sends `POST /api/chat/stream` with `Authorization: Bearer <token>`.
3. Vercel rewrites `/api/chat/stream` → `https://ev-chatbot-backend.onrender.com/api/chat/stream`.
4. FastAPI validates JWT (`get_current_user`), checks `@limiter.limit("20/minute")`, runs `apply_input_guardrails()`, classifies intent (`classify_intent()`), runs SymPy (`execute_tool("physics_calculator", ...)`), loads 8-turn history from Supabase, and streams Gemini SSE tokens back to `ChatMessage.tsx`.
