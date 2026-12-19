# SOLVEX 2.0 — Current State Audit (Phase 0)

- **Repository**: `Sharukesh21/solvex` (branch: `master`)
- **Frontend**: Next.js 16 + React 19 + Tailwind CSS (`https://ev-ai-ecru.vercel.app`)
- **Backend**: FastAPI + Gunicorn/Uvicorn (`https://ev-chatbot-backend.onrender.com`)
- **Database**: Supabase PostgreSQL (`ap-south-1` pooler)
- **AI Provider**: Google Gemini (`gemini-3.1-flash-lite` + `GEMINI_REASONING_MODEL`)

## Key Audit Findings
1. **Chat Monolith (`backend/api/routes/chat.py`)**: ~900 lines combining SSE streaming, intent routing, guardrails, SymPy pre-check, 1h in-process definition cache, and feedback endpoints. Should be modularized into services in Phase 1–3.
2. **In-Process Definition Cache (`_DEF_CACHE`)**: Stored in process-local dict; works on `--workers 1` but not shared across multiple workers without Redis.
3. **Curriculum Data**: BM25 keyword RAG over TN State Board Classes 6–12 (`rag_pipeline.py`); `pgvector` semantic embeddings not yet populated.
4. **Security**: `SECRET_KEY` enforced in production (`backend/auth/security.py`); WebSocket tickets fail-closed in production (`backend/auth/ws_tickets.py`); `DEBUG_LOGIN_ERROR` removed.
