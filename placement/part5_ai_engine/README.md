# Part 5 — AI Engine (Chapters 43–55)

- **Ch 43–46 (LLMs, Gemini, Prompts, Orchestration)**:
  - `backend/ai/providers/base.py` & `gemini_provider.py`: `LLMProvider` abstraction.
  - `backend/ai/orchestrator.py`: `apply_input_guardrails()` (blocks prompt injection, redacts email PII), `classify_intent()` (`definition`, `numerical`, `derivation`, `neet_jee_mcq`, `image_solve`), `select_model()` (`gemini-3.1-flash-lite` vs `GEMINI_REASONING_MODEL`).
- **Ch 47–55 (RAG, Tools, Memory, Quality & Reliability)**:
  - `rag_pipeline.py`: BM25 keyword retrieval over TN State Board Classes 6–12 + `inline_data` multimodal image solving.
  - `tools/registry.py`: Typed Pydantic tools (`physics_calculator` via SymPy, `unit_converter`).
  - `chat.py`: 8-turn `ChatMessage` history, 1h definition cache, sentiment scaffolding, strict boolean validation (`isinstance(..., bool)`) on `/socratic/validate-step`.
