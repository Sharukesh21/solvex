"""
SOLVEX AI Mentor — Gemini + RAG-backed Tutor
=============================================
Replaces the previous placeholder that used OpenAI GPT-4o and a
commented-out Qdrant stub. Now uses:
  - Google Gemini (consistent with the rest of the system)
  - backend.ai.rag_pipeline.retrieve_context (pgvector + knowledge engine)
  - Socratic guidance by default (no direct answer giveaway)

Entry point: ask_mentor(message, student_class, mode, language, history)
"""

import os
import logging
from typing import Optional

from backend.ai.rag_pipeline import retrieve_context, detect_class_from_query
from backend.ai.prompt_manager import build_system_prompt

log = logging.getLogger(__name__)

GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY") or ""
MENTOR_MODEL = os.getenv("GEMINI_MENTOR_MODEL", os.getenv("GEMINI_PRIMARY_MODEL", "gemini-3.5-flash"))


def _get_client():
    """Return a configured Gemini client."""
    from google import genai
    if not GOOGLE_API_KEY:
        raise ValueError("GOOGLE_API_KEY / GEMINI_API_KEY is not set.")
    return genai.Client(api_key=GOOGLE_API_KEY)


def ask_mentor(
    message: str,
    student_class: Optional[int] = None,
    mode: str = "socratic",
    language: str = "english",
    history: Optional[list] = None,
    db=None,
) -> str:
    """
    Main entry point for the AI Mentor.

    Args:
        message:       Student's current question or statement.
        student_class: TN Board class (6-12). Auto-detected if None.
        mode:          Tutor mode — 'socratic' (default), 'learn', 'solver', etc.
        language:      Response language — 'english' | 'tamil' | 'tanglish'.
        history:       List of prior turn dicts: [{"role": "user"|"model", "text": "..."}]
        db:            Optional SQLAlchemy session (passed through to RAG retrieval).

    Returns:
        AI-generated mentor response as a string.
    """
    history = history or []

    # Auto-detect class from message if not supplied
    if not student_class:
        student_class = detect_class_from_query(message)

    # Step 1 — Retrieve relevant TN textbook context via RAG
    context_data = {"context": "", "sources": [], "retrieved": 0}
    try:
        context_data = retrieve_context(message, student_class=student_class, db=db)
    except Exception as e:
        log.warning(f"RAG retrieval skipped in mentor: {e}")

    # Step 2 — Build system prompt
    system_prompt = build_system_prompt(mode=mode, language=language)

    # Augment system prompt with retrieved context if available
    if context_data["context"]:
        system_prompt += (
            "\n\n---\nRelevant Tamil Nadu Textbook Context:\n"
            + context_data["context"]
        )

    # Step 3 — Build conversation history for Gemini
    from google.genai import types

    contents = []
    # Truncate history to last 20 turns to stay within context window limits
    MAX_HISTORY_TURNS = 20
    history = history[-MAX_HISTORY_TURNS:] if len(history) > MAX_HISTORY_TURNS else history
    for turn in history:
        role = turn.get("role", "user")
        text = turn.get("text", "")
        if role in ("user", "model") and text:
            contents.append(types.Content(role=role, parts=[types.Part(text=text)]))

    # Append the current message
    contents.append(types.Content(role="user", parts=[types.Part(text=message)]))

    # Step 4 — Generate response
    try:
        client = _get_client()
        config = types.GenerateContentConfig(system_instruction=system_prompt)
        response = client.models.generate_content(
            model=MENTOR_MODEL,
            contents=contents,
            config=config,
        )
        return response.text
    except Exception as e:
        log.error(f"Mentor generation failed: {e}", exc_info=True)
        raise RuntimeError("AI Mentor service temporarily unavailable.") from e
