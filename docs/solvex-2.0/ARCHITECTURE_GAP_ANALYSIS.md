# SOLVEX 2.0 — Architecture Gap Analysis (Phase 0)

| Layer | Current State | SOLVEX 2.0 Target |
|---|---|---|
| **Orchestration** | Inline in `chat.py` | Dedicated `ai/orchestrator/` service with typed tool registry |
| **Context & Memory** | 8-turn `ChatMessage` history | Sliding window + conversation summary + user-controlled long-term memory |
| **RAG** | BM25 keyword search | Hybrid (BM25 + Supabase `pgvector`) + reranking + citation validation |
| **Scientific Engine** | `physics_calc.py` pre-check | Explicit tool-calling + dimensional/unit validation |
| **Frontend UX** | Streaming + KaTeX + 👍/👎 | Stop/regenerate, searchable sidebar, interactive MCQ/lab cards |
