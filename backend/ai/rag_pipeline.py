"""
TN Physics RAG Pipeline
========================
Retrieves relevant textbook content from PostgreSQL (pgvector) and builds
a structured context for the AI to generate answers.

Priority:
1. TN Textbook Subtopics (definition, explanation, key points)
2. TN Formulas
3. TN Numericals
4. General model knowledge (last resort, clearly labeled)
"""

import os
import logging
from typing import Optional
from sqlalchemy.orm import Session
from google import genai
from google.genai import types
from pgvector.sqlalchemy import Vector

from backend.database import SessionLocal
from backend.models.content import ContentEmbedding, TNFormula, TNNumerical, TNChapter

from dotenv import load_dotenv

# Ensure environment variables are loaded
load_dotenv()

log = logging.getLogger(__name__)

GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY") or ""
EMBED_MODEL = "text-embedding-004"
PRIMARY_MODEL = os.getenv("GEMINI_PRIMARY_MODEL", "gemini-3.5-flash")
FALLBACK_MODEL = os.getenv("GEMINI_FALLBACK_MODEL", "gemini-3.5-flash")

# Supported classes
VALID_CLASSES = {6, 7, 8, 9, 10, 11, 12}

client = None

def _configure():
    global client
    if GOOGLE_API_KEY and client is None:
        client = genai.Client(api_key=GOOGLE_API_KEY)
    elif not GOOGLE_API_KEY:
        raise ValueError("GOOGLE_API_KEY environment variable is not set.")

def _get_embedding(text: str) -> list:
    _configure()
    result = client.models.embed_content(model=EMBED_MODEL, contents=text)
    return result.embeddings[0].values

def detect_class_from_query(query: str) -> Optional[int]:
    """Try to detect student class from query text."""
    import re
    match = re.search(r'\bclass\s*(\d+)\b', query, re.IGNORECASE)
    if match:
        cls = int(match.group(1))
        if cls in VALID_CLASSES:
            return cls
    return None

def retrieve_context(
    query: str,
    student_class: Optional[int] = None,
    top_k: int = 5,
    db: Optional[Session] = None,
) -> dict:
    """
    Core RAG retrieval:
    1. Generate query embedding
    2. Cosine similarity search on content_embeddings
    3. Filter by class if known
    4. Return structured context dict
    Falls back gracefully if pgvector or DB is unavailable.
    """
    # Primary: Deterministic Syllabus Knowledge Engine (Classes 6-12)
    try:
        from backend.ai.knowledge_engine import knowledge_engine
        ke_results = knowledge_engine.search(query, student_class=student_class, top_k=top_k)
        if ke_results:
            context_chunks = [r["content"] for r in ke_results]
            sources = [{
                "Board": "Tamil Nadu State Board",
                "Class": r["class"],
                "Chapter": r["chapter_number"],
                "Chapter Name": r["chapter_name"],
                "Topic": r["topic"],
                "Type": "Textbook Section"
            } for r in ke_results]
            return {
                "context": "\n\n---\n\n".join(context_chunks),
                "sources": sources,
                "retrieved": len(ke_results),
            }
    except Exception as ke_err:
        log.warning(f"Knowledge engine search encountered issue: {ke_err}")

    # Secondary: DB / PgVector (if configured)
    try:
        close_db = db is None  # FIX BUG-1: define close_db before the inner try block
        if db is None:
            db = SessionLocal()

        try:
            query_vec = _get_embedding(query)

            # Build cosine distance query
            q = db.query(ContentEmbedding).order_by(
                ContentEmbedding.embedding.op("<->")(query_vec)
            )

            if student_class and student_class in VALID_CLASSES:
                q = q.filter(ContentEmbedding.student_class == student_class)

            results = q.limit(top_k).all()

            context_chunks = []
            sources = []
            for r in results:
                context_chunks.append(r.text_chunk)
                sources.append({
                    "Board": "Tamil Nadu State Board",
                    "Class": r.student_class,
                    "Chapter": r.chapter_number,
                    "Chapter Name": r.chapter_name,
                    "Topic": r.topic_name or "",
                    "Subtopic": r.subtopic_name or "",
                    "Type": r.source_type,
                })

            return {
                "context": "\n\n---\n\n".join(context_chunks),
                "sources": sources,
                "retrieved": len(results),
            }
        finally:
            if close_db:
                db.close()
    except Exception as e:
        log.warning(f"RAG retrieval unavailable (pgvector/DB not configured): {e}")
        return {"context": "", "sources": [], "retrieved": 0}

def retrieve_formulas(student_class: int, keyword: str, db: Optional[Session] = None) -> list:
    """Retrieve formulas by class and keyword."""
    close_db = db is None
    if db is None:
        db = SessionLocal()
    try:
        results = (
            db.query(TNFormula)
            .join(TNChapter)
            .filter(TNChapter.student_class == student_class)
            .filter(
                TNFormula.formula_name.ilike(f"%{keyword}%") |
                TNFormula.formula.ilike(f"%{keyword}%") |
                TNFormula.usage.ilike(f"%{keyword}%")
            )
            .limit(10)
            .all()
        )
        return results
    finally:
        if close_db:
            db.close()

def retrieve_numericals(student_class: int, keyword: str, db: Optional[Session] = None) -> list:
    """Retrieve numericals by class and keyword."""
    close_db = db is None
    if db is None:
        db = SessionLocal()
    try:
        results = (
            db.query(TNNumerical)
            .join(TNChapter)
            .filter(TNChapter.student_class == student_class)
            .filter(TNNumerical.question.ilike(f"%{keyword}%"))
            .limit(5)
            .all()
        )
        return results
    finally:
        if close_db:
            db.close()

async def generate_answer(
    query: str,
    mode: str,
    student_class: Optional[int],
    language: str = "english",
    image_base64: Optional[str] = None,
    db: Optional[Session] = None,
) -> dict:
    """
    Full RAG → LLM pipeline.
    Supports Multimodal OCR Image inputs and Socratic/Solver modes.
    Returns: { answer, sources, mode, class }
    """
    from backend.ai.prompt_manager import build_system_prompt, build_user_prompt
    import base64

    # Step 1: Retrieve context
    context_data = {"context": "", "sources": [], "retrieved": 0}
    try:
        context_data = retrieve_context(query, student_class=student_class, db=db)
    except Exception as e:
        log.warning(f"RAG retrieval skipped or failed: {e}")

    # Step 1b: Soft Grounding — if RAG finds no chunks, let Gemini answer anyway
    # using an open TN Physics system prompt. This prevents spurious Out-of-Syllabus
    # errors for valid topics whose embeddings were not indexed yet.
    if not context_data["context"] or context_data["retrieved"] == 0:
        log.info(f"No RAG context found — using open-domain Gemini fallback for: {query[:60]}")
        context_data = {
            "context": (
                "You are EV AI, an elite Tamil Nadu State Board Physics tutor (Classes 6-12). "
                "No pre-indexed context was found for this query. "
                "Answer comprehensively from your training knowledge, following the system prompt "
                "structure exactly: thought block, definition, formula, variable breakdown, example, followups."
            ),
            "sources": [],
            "retrieved": 0,
        }

    # Step 1c: Deterministic Numerical Pre-computation (SymPy)
    from backend.ai.physics_calc import physics_calc
    computed_numerical = physics_calc.extract_and_compute(query)

    # Step 2: Build prompts
    system_prompt = build_system_prompt(mode=mode, language=language)
    user_prompt = build_user_prompt(
        query=query,
        context=context_data["context"],
        sources=context_data["sources"],
        mode=mode,
        student_class=student_class,
        computed_numerical=computed_numerical,
    )

    # Step 3: Prepare contents (with optional image)
    contents = [user_prompt]
    if image_base64:
        try:
            # Handle data URL format data:image/...;base64,
            mime_type = "image/jpeg"
            if image_base64.startswith("data:") and ";base64," in image_base64:
                mime_type = image_base64.split(";base64,")[0].replace("data:", "") or "image/jpeg"
            raw_b64 = image_base64.split(",")[-1] if "," in image_base64 else image_base64
            img_bytes = base64.b64decode(raw_b64)
            contents.append(
                types.Part.from_bytes(
                    data=img_bytes,
                    mime_type=mime_type,
                )
            )
        except Exception as img_err:
            log.warning(f"Failed to decode image attachment: {img_err}")

    # Step 4: Generate with Gemini
    _configure()
    config = types.GenerateContentConfig(system_instruction=system_prompt)
    try:
        response = client.models.generate_content(
            model=PRIMARY_MODEL,
            contents=contents,
            config=config,
        )
        answer = response.text
    except Exception as e:
        log.warning(f"Primary model failed: {e}. Using fallback.")
        response = client.models.generate_content(
            model=FALLBACK_MODEL,
            contents=contents,
            config=config,
        )
        answer = response.text

    # Safety guard: Gemini may return None if the response was blocked.
    # Ensure answer is always a valid string.
    if not answer or not isinstance(answer, str):
        answer = (
            f"⚠️ The AI response was filtered or could not be generated for this query. "
            f"Please try rephrasing your question about **{query.strip()[:60]}** or switch to a different mode."
        )

    return {
        "answer": answer,
        "sources": context_data["sources"],
        "mode": mode,
        "student_class": student_class,
        "retrieved_chunks": context_data["retrieved"],
        "confidence_level": "high" if context_data["retrieved"] >= 3 else "medium" if context_data["retrieved"] >= 1 else "low",
    }
