# SOLVEX 2.0 — Feature Inventory (Phase 0)

| Feature | Main File Paths | Status | Notes |
|---|---|---|---|
| **AI Chat Streaming** | `backend/api/routes/chat.py`, `frontend/src/components/chat/ChatMessage.tsx` | WORKING | SSE streaming, 8-turn memory, Intent Router, SymPy pre-check, 👍/👎 feedback |
| **Multimodal Image Solving** | `backend/api/routes/chat.py`, `backend/ai/rag_pipeline.py`, `handwritten_solver.py` | WORKING | Sends `inline_data` with parsed `mime_type` |
| **Socratic Step Validator** | `backend/api/routes/chat.py` (`/socratic/validate-step`) | WORKING | Strict boolean validation (`is_correct=False, verified=False` on error) |
| **1v1 Quiz Battle** | `backend/websocket/battle_engine.py`, `frontend/src/app/(dashboard)/battle/page.tsx` | WORKING | Fixed PostgreSQL `length(CAST(q.options AS TEXT)) > 2`; requires `--workers 1` without Redis |
| **Virtual Labs** | `backend/api/routes/labs.py`, `frontend/src/app/(dashboard)/labs/` | UNVERIFIED | WebSocket ticket auth wired; needs E2E verification |
| **Hybrid RAG (`pgvector`)** | `backend/ai/rag_pipeline.py` | PARTIAL | BM25 active; `pgvector` embeddings not populated |
| **Voice Tutoring** | `backend/websocket/voice_stream.py` | PARTIAL | WebSocket ticket auth active; Tamil TTS depends on OS voice pack |
| **Auth & OAuth** | `backend/api/routes/auth.py`, `oauth.py` | WORKING | Email/password + Google/Microsoft/GitHub OAuth |
