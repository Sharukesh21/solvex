# SOLVEX 2.0 — Phased Implementation Roadmap (Phase 0)

- **Phase 1 — Chat Foundation**: Extract `chat.py` orchestration into services, add conversation summary for long threads, verify session ownership in `chat_history.py`.
- **Phase 2 — Educational Intelligence**: Adaptive response modes (`AUTO`, `SIMPLE`, `DETAILED`, `EXAM`, `NUMERICAL`, `SOCRATIC`).
- **Phase 3 — AI Orchestration**: Typed Pydantic tool registry (`physics_calculator`, `unit_converter`, `formula_search`, `curriculum_search`).
- **Phase 4 — Curriculum RAG**: Populate `pgvector` embeddings in Supabase + hybrid RRF reranking + citation validation.
- **Phase 5–7 — Scientific, Multimodal & Frontend Polish**: Stop/regenerate, interactive MCQ cards, PDF upload, lab context awareness.
- **Phase 8–9 — Evaluation, Security & Production**: 200+ question physics benchmark, load testing, DB backup/restore verification.
