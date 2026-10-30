"""
Chat API Route — TN Physics AI
================================
POST /api/chat        — Main RAG-powered chat endpoint
POST /api/chat/stream — Streaming AI response (SSE)
GET  /api/chat/history — Fetch chat history
"""

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
import uuid
import json
import hashlib
import asyncio
from datetime import datetime

from backend.database import get_db
from backend.ai.rag_pipeline import generate_answer, detect_class_from_query
from backend.core.limiter import limiter

router = APIRouter()


# ──────────────────────────────────────────────
# Redis Cache Helpers
# ──────────────────────────────────────────────

def get_redis():
    import os
    import redis
    r = redis.Redis.from_url(
        os.getenv("REDIS_URL", "redis://localhost:6379"),
        decode_responses=True,
    )
    return r


def get_cached_response(question: str) -> Optional[str]:
    """Return cached AI answer for a question, or None if not cached."""
    try:
        r = get_redis()
        key = f"ai:chat:{hashlib.sha256(question.lower().strip().encode()).hexdigest()}"
        return r.get(key)
    except Exception:
        return None


def cache_response(question: str, response: str, ttl: int = 3600):
    """Cache an AI answer keyed by question hash. TTL defaults to 1 hour."""
    try:
        r = get_redis()
        key = f"ai:chat:{hashlib.sha256(question.lower().strip().encode()).hexdigest()}"
        r.setex(key, ttl, response)
    except Exception:
        pass  # Cache failures are non-fatal


class ChatRequest(BaseModel):
    message: str
    mode: Optional[str] = "learn"           # learn | revision | formula | numerical | quiz | lab | socratic | solver
    student_class: Optional[int] = None     # 6, 7, 8, 9, 10, 11, 12
    language: Optional[str] = "english"     # english | tamil | tanglish
    session_id: Optional[str] = None
    image_base64: Optional[str] = None      # Optional base64-encoded image for OCR/vision analysis


class ChatResponse(BaseModel):
    answer: str
    sources: list
    mode: str
    student_class: Optional[int]
    retrieved_chunks: int
    session_id: str


@router.post("", response_model=ChatResponse)
@limiter.limit("20/minute")
async def chat(request: Request, payload: ChatRequest, db: Session = Depends(get_db)):
    """Main TN Physics AI chat endpoint with RAG."""

    # Detect class from message if not provided
    student_class = payload.student_class
    if not student_class:
        student_class = detect_class_from_query(payload.message)

    # Validate class
    if student_class and student_class not in {6, 7, 8, 9, 10, 11, 12}:
        raise HTTPException(status_code=400, detail="Only Classes 6 to 12 are supported.")

    # Validate mode
    valid_modes = {"learn", "revision", "formula", "numerical", "quiz", "lab", "socratic", "solver"}
    mode = (payload.mode or "learn").lower()
    if mode not in valid_modes:
        mode = "learn"

    try:
        # Check Redis cache before calling AI
        cached = get_cached_response(payload.message)
        if cached:
            cached_data = json.loads(cached)
            return ChatResponse(
                answer=cached_data["answer"],
                sources=cached_data.get("sources", []),
                mode=cached_data.get("mode", mode),
                student_class=cached_data.get("student_class", student_class),
                retrieved_chunks=cached_data.get("retrieved_chunks", 0),
                session_id=payload.session_id or str(uuid.uuid4()),
            )

        result = await generate_answer(
            query=payload.message,
            mode=mode,
            student_class=student_class,
            language=payload.language or "english",
            image_base64=payload.image_base64,
            db=db,
        )

        # Cache the result for future identical questions
        cache_response(payload.message, json.dumps({
            "answer": result["answer"],
            "sources": result["sources"],
            "mode": result["mode"],
            "student_class": result["student_class"],
            "retrieved_chunks": result["retrieved_chunks"],
        }))
    except ValueError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI engine error: {str(e)}")

    return ChatResponse(
        answer=result["answer"],
        sources=result["sources"],
        mode=result["mode"],
        student_class=result["student_class"],
        retrieved_chunks=result["retrieved_chunks"],
        session_id=payload.session_id or str(uuid.uuid4()),
    )


@router.get("/modes")
def get_modes():
    """Return all available chat modes."""
    return {
        "modes": [
            {"id": "learn",    "name": "Learn",          "icon": "📖", "description": "Teach me a concept"},
            {"id": "revision", "name": "Revision",       "icon": "📝", "description": "Quick chapter summary"},
            {"id": "formula",  "name": "Formula",        "icon": "🧮", "description": "Show formulas"},
            {"id": "numerical","name": "Numerical",      "icon": "🔢", "description": "Solve numericals step-by-step"},
            {"id": "quiz",     "name": "Quiz",           "icon": "❓", "description": "Test my knowledge"},
            {"id": "lab",      "name": "Lab",            "icon": "🔬", "description": "Explain experiments"},
            {"id": "socratic", "name": "Socratic Coach", "icon": "🧠", "description": "Guide me with questions"},
            {"id": "solver",   "name": "Direct Solver",  "icon": "⚡", "description": "Give full step-by-step solution"},
        ]
    }


@router.post("/stream")
async def stream_chat(request: Request, payload: ChatRequest):
    """Stream AI response token by token using Server-Sent Events (SSE)."""

    async def generate():
        try:
            from google import genai
            import os
            api_key = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY")
            client = genai.Client(api_key=api_key)
            stream_model = os.getenv("GEMINI_STREAM_MODEL", "gemini-3.5-flash")

            mode_label = {
                "socratic": "You are a Socratic physics coach. Guide the student step-by-step with questions. DO NOT give the answer directly.",
                "solver": "You are a direct physics solver. Give the full rigorous step-by-step mathematical solution with boxed final answer and SI units.",
            }.get(payload.mode or "learn", "You are a Tamil Nadu Board Physics expert tutor.")

            prompt = (
                f"{mode_label} "
                f"Answer in {payload.language or 'english'}. "
                f"Question: {payload.message}"
            )
            response = client.models.generate_content_stream(
                model=stream_model,
                contents=prompt
            )

            for chunk in response:
                if chunk.text:
                    data = json.dumps({"token": chunk.text, "done": False})
                    yield f"data: {data}\n\n"
                    await asyncio.sleep(0)  # yield control to event loop

            yield f"data: {json.dumps({'token': '', 'done': True})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e), 'done': True})}\n\n"

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
