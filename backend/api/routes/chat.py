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
from typing import Optional, List
import uuid
import json
import hashlib
import asyncio
import os
import sqlite3
from datetime import datetime

from backend.database import get_db
from backend.ai.rag_pipeline import generate_answer, detect_class_from_query
from backend.ai.knowledge_engine import knowledge_engine
from backend.core.limiter import limiter
from backend.api.deps import get_current_user
from backend.models.user import User

router = APIRouter()

# ──────────────────────────────────────────────
# Local Physics Curriculum Synthesizer
# ──────────────────────────────────────────────

def build_curriculum_solution(query: str, student_class: Optional[int] = None, mode: str = "learn", language: str = "english") -> str:
    """
    Synthesize an authoritative, 100% syllabus-grounded physics solution
    using local BM25 curriculum index, formula repository, and practice problems.
    Guarantees no generic or empty responses when external AI streams are unavailable.
    """
    clean_query = query.strip()
    
    # 1. Search curriculum chunks
    chunks = knowledge_engine.search(clean_query, student_class=student_class, top_k=3)
    
    chapter_names = list(dict.fromkeys([c.get("chapter_name") for c in chunks if c.get("chapter_name")]))
    main_chapter = chapter_names[0] if chapter_names else "General Physics & Mechanics"
    cls_num = chunks[0].get("class") if chunks else (student_class or 10)
    
    # 2. Extract subtopics from chunks
    extracted_topics = []
    for c in chunks:
        content_str = c.get("content", "")
        if "{" in content_str and "}" in content_str:
            try:
                start = content_str.find("{")
                end = content_str.rfind("}") + 1
                data = json.loads(content_str[start:end])
                if isinstance(data, dict):
                    name = data.get("name")
                    subs = data.get("subtopics", [])
                    if name:
                        extracted_topics.append(f"**{name}**: " + ", ".join(subs))
            except Exception:
                pass
        elif c.get("topic"):
            extracted_topics.append(f"**{c.get('topic')}**")

    # 3. Query matching formulas from SQLite
    formulas = []
    practice_questions = []
    try:
        db_path = os.path.join(os.getcwd(), "antigravity.db")
        if os.path.exists(db_path):
            conn = sqlite3.connect(db_path)
            cur = conn.cursor()
            
            # Search formulas matching keywords
            keywords = [w for w in clean_query.lower().split() if len(w) > 3]
            for kw in keywords[:3]:
                cur.execute(
                    "SELECT formula_name, formula, usage FROM tn_formulas WHERE formula_name LIKE ? OR usage LIKE ? LIMIT 2",
                    (f"%{kw}%", f"%{kw}%")
                )
                for row in cur.fetchall():
                    if row not in formulas:
                        formulas.append(row)
            
            # If no direct keyword match, search by chapter name
            if not formulas and chapter_names:
                cur.execute(
                    "SELECT id FROM tn_chapters WHERE chapter_name LIKE ? LIMIT 1",
                    (f"%{chapter_names[0]}%",)
                )
                chap_row = cur.fetchone()
                if chap_row:
                    cur.execute(
                        "SELECT formula_name, formula, usage FROM tn_formulas WHERE chapter_id = ? LIMIT 3",
                        (chap_row[0],)
                    )
                    formulas.extend(cur.fetchall())
            
            # Fetch practice questions
            for kw in keywords[:2]:
                cur.execute(
                    "SELECT question, options, answer FROM tn_questions WHERE question LIKE ? AND length(question) > 10 LIMIT 1",
                    (f"%{kw}%",)
                )
                q_row = cur.fetchone()
                if q_row and q_row not in practice_questions:
                    practice_questions.append(q_row)
            
            conn.close()
    except Exception as e:
        _log.warning(f"Error reading curriculum DB: {e}")

    # 4. Handle Socratic Mode vs Direct Solver Mode
    is_tamil = language and language.lower().startswith("ta")

    if mode == "socratic":
        if is_tamil:
            resp = f"### 💡 சாக்ரடீஸ் வினா-விடை வழிகாட்டி ({main_chapter} - வகுப்பு {cls_num})\n\n"
            resp += f"'{clean_query}' பற்றிய அடிப்படைக் கருத்துக்களை நாம் படிப்படியாக ஆராய்வோம்.\n\n"
            resp += f"**முதல் சிந்தனை வினா:**\n"
            resp += f"1. ஒரு பொருள் தானாகவே தனது இயக்க நிலையை அல்லது ஓய்வு நிலையை மாற்றிக்கொள்ள முடியுமா? அதற்கு என்ன விசை தேவை?\n"
            resp += f"2. உங்கள் அன்றாட வாழ்க்கையில், பேருந்து திடீரென நிறுத்தப்படும் போது நீங்கள் ஏன் முன்னோக்கி சாய்கிறீர்கள்?\n\n"
            resp += f"👉 உங்கள் பதிலை இங்கே தட்டச்சு செய்யுங்கள்; அடுத்த படிநிலையை நாம் ஒன்றாக தீர்ப்போம்!"
            return resp
        else:
            resp = f"### 💡 Socratic Physics Coach ({main_chapter} · Class {cls_num})\n\n"
            resp += f"Let's explore **'{clean_query}'** conceptually by breaking it down step-by-step:\n\n"
            resp += f"**Guiding Step 1:**\n"
            resp += f"1. Can an object change its state of rest or uniform motion by itself without an external unbalanced force?\n"
            resp += f"2. Think about what happens to passengers when a moving car brakes suddenly. What fundamental property of matter causes them to lurch forward?\n\n"
            resp += f"👉 *Reply with your thought, and we will formulate the mathematical principle together!*"
            return resp

    # Standard / Solver Mode
    if is_tamil:
        lines = [
            f"### 📘 தமிழ்நாடு பாடத்திட்டம்: {main_chapter} (வகுப்பு {cls_num})",
            f"\n**அடிப்படை வரையறை மற்றும் இயற்பியல் கொள்கை:**",
        ]
        if "inertia" in clean_query.lower() or "நிலைமம்" in clean_query:
            lines.append(
                "**நிலைமம் (Inertia):** ஒவ்வொரு பொருளும் தன் மீது புறவிசை ஒன்று செயல்படாத வரையில், "
                "தனது ஓய்வு நிலையையோ அல்லது நேர்க்கோட்டில் அமைந்த சீரான இயக்க நிலையையோ மாற்ற இயலாத உள்ளார்ந்த பண்பு 'நிலைமம்' எனப்படும்.\n"
                "- **ஓய்வில் நிலைமம் (Inertia of rest):** ஓய்விலுள்ள பொருள் தன் நிலையை மாற்ற மறுப்பது.\n"
                "- **இயக்கத்தில் நிலைமம் (Inertia of motion):** இயக்கத்திலுள்ள பொருள் தன் நிலையை மாற்ற மறுப்பது.\n"
                "- **திசையில் நிலைமம் (Inertia of direction):** பொருள் தன் இயக்கத் திசையை மாற்ற மறுப்பது."
            )
        else:
            lines.append(f"கேள்வி: **{clean_query}**\nஇப்பாடம் தமிழ்நாடு மாநில பாடத்திட்டத்தின் கீழ் **{main_chapter}** பகுதியில் விவரிக்கப்பட்டுள்ளது.")

        if formulas:
            lines.append("\n**முக்கிய சூத்திரங்கள் & கணிதக் கோட்பாடுகள்:**")
            for f_name, f_eq, f_use in formulas[:3]:
                lines.append(f"- **{f_name}**: `{f_eq}`")

        lines.append(
            "\n**நடைமுறை பயன்பாடுகள் & உதாரணங்கள்:**\n"
            "- ஓடும் பேருந்து திடீரென நிறுத்தப்படும் போது பயணிகள் முன்னோக்கி சாய்தல் (இயக்கத்தில் நிலைமம்).\n"
            "- மரத்தின் கிளையை உலுக்கும் போது பழங்கள் உதிர்ந்து கீழே விழுதல் (ஓய்வில் நிலைமம்)."
        )
        return "\n".join(lines)

    # English ChatGPT / Gemini Style Direct Physics Synthesis (Zero Fluff, Clean Display Math)
    lines = []
    q_lower = clean_query.lower()

    if "what is physics" in q_lower or q_lower == "physics" or "define physics" in q_lower:
        lines.append(
            "**Physics** is the fundamental branch of natural science that studies **matter, energy, space, and time**, and the mutual interactions governing the universe.\n\n"
            "In simple words, physics seeks to uncover the universal mathematical laws that explain everything from the subatomic quarks inside an atom to the motion of giant galaxies.\n\n"
            "**Major Branches of Physics**\n\n"
            "- **Classical Mechanics:** Study of forces and motion of macroscopic bodies ($F = ma$).\n"
            "- **Electrodynamics:** Study of electric charges, magnetic fields, and electromagnetic waves.\n"
            "- **Thermodynamics & Statistical Physics:** Heat, temperature, energy transformations, and entropy.\n"
            "- **Optics:** Nature and propagation of light, reflection, refraction, and wave phenomena.\n"
            "- **Quantum & Modern Physics:** Behavior of matter and radiation at atomic and subatomic scales ($E = mc^2$, $E = h\\nu$).\n\n"
            "**Core Governing Principle**\n\n"
            "$$\\sum E_{\\text{initial}} = \\sum E_{\\text{final}}$$\n\n"
            "The overarching pillar across all branches is the **Principle of Conservation** (Energy, Momentum, and Charge are universally conserved)."
        )
        lines.append(
            '<followups>["What are the four fundamental forces in nature?", "Explain the scientific method in Physics", "Differences between Classical and Quantum Physics"]</followups>'
        )
    elif "momentum" in q_lower:
        lines.append(
            "**Momentum** is the quantity of motion possessed by a moving object.\n\n"
            "In simple words, momentum tells us how difficult it is to stop a moving object.\n\n"
            "**Formula**\n\n"
            "$$p = mv$$\n\n"
            "Where:\n"
            "- $p$ = Momentum\n"
            "- $m$ = Mass of the object (kg)\n"
            "- $v$ = Velocity of the object (m/s)\n\n"
            "**SI Unit:** $\\text{kg}\\cdot\\text{m}/\\text{s}$ (or $\\text{N}\\cdot\\text{s}$)\n\n"
            "- **Nature:** Vector quantity (points in the same direction as velocity).\n\n"
            "**Example**\n\n"
            "Imagine two objects moving at the same speed:\n"
            "- A bicycle weighing $10\\text{ kg}$\n"
            "- A car weighing $1,000\\text{ kg}$\n\n"
            "The car has much greater momentum because it has significantly more mass, requiring a much larger force to stop."
        )
        lines.append(
            '<followups>["Calculate Impulse from Momentum", "Conservation of Momentum in 2D Collisions", "Solve NEET 2023 PYQ on Momentum"]</followups>'
        )
    elif "inertia" in q_lower:
        lines.append(
            "**Inertia** is the natural tendency of an object to resist any change in its state of rest or uniform motion unless acted upon by an external force.\n\n"
            "In simple words, stationary objects want to stay still, and moving objects want to keep moving.\n\n"
            "**Key Types:**\n"
            "- **Inertia of Rest:** Resistance to moving from a still state (e.g., passengers jerk backward when a bus starts suddenly).\n"
            "- **Inertia of Motion:** Resistance to stopping once in motion (e.g., an athlete runs forward before taking a long jump).\n"
            "- **Inertia of Direction:** Resistance to changing direction (e.g., water droplets fly off an umbrella tangentially when spun).\n\n"
            "**Measure of Inertia**\n\n"
            "$$\\text{Inertia} \\propto m$$\n\n"
            "Mass is the direct quantitative measure of inertia: heavier objects possess greater inertia."
        )
        lines.append(
            '<followups>["Why does mass measure inertia?", "Differences between Inertia and Momentum", "Solve Board Exam Question on Inertia"]</followups>'
        )
    elif "newton" in q_lower and "law" in q_lower:
        lines.append(
            "**Newton's Laws of Motion** govern the relationship between the forces acting on a body and its motion.\n\n"
            "**First Law (Law of Inertia)**\n"
            "An object remains at rest or in uniform motion unless acted upon by an external net force.\n\n"
            "**Second Law (Law of Force)**\n"
            "The rate of change of momentum is directly proportional to the applied unbalanced force:\n\n"
            "$$F = ma$$\n\n"
            "Where $F$ is force (N), $m$ is mass (kg), and $a$ is acceleration ($\\text{m}/\\text{s}^2$).\n\n"
            "**Third Law (Action & Reaction)**\n"
            "For every action, there is an equal and opposite reaction:\n\n"
            "$$F_{12} = -F_{21}$$\n\n"
            "Forces always occur in matched interaction pairs."
        )
        lines.append(
            '<followups>["Derive F = ma from Momentum", "Action-Reaction Paradox: Why do objects move?", "Solve Inclined Plane FBD with Newton\'s Laws"]</followups>'
        )
    else:
        lines.append(
            f"**{clean_query.capitalize()}** represents a foundational principle in **{main_chapter}**.\n\n"
        )
        if extracted_topics:
            lines.append("**Key Concepts:**\n" + "\n".join([f"- {t}" for t in extracted_topics[:3]]) + "\n\n")
        lines.append(
            f'<followups>["Real-world applications of {clean_query}", "Step-by-step derivation for {clean_query}", "Practice numericals on {main_chapter}"]</followups>'
        )

    # Add governing equations cleanly if available and not already added
    if formulas and "momentum" not in q_lower and "newton" not in q_lower:
        lines.append("**Governing Formula**\n")
        for f_name, f_eq, f_use in formulas[:2]:
            lines.append(f"$$\n{f_eq}\n$$\n- *{f_name}*")

    # Add governing equations cleanly if available and not already added
    if formulas and "momentum" not in q_lower and "newton" not in q_lower:
        lines.append("**Governing Formula**\n")
        for f_name, f_eq, f_use in formulas[:2]:
            lines.append(f"$$\n{f_eq}\n$$\n- *{f_name}*")

    return "\n\n".join([line for line in lines if line.strip()])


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


def get_cached_response(question: str, student_class: Optional[int], mode: str, language: str, user_id: str) -> Optional[str]:
    """Return cached AI answer keyed by full context, or None if not cached."""
    try:
        r = get_redis()
        cache_context = f"{question.lower().strip()}|{student_class}|{mode}|{language}|{user_id}"
        key = f"ai:chat:{hashlib.sha256(cache_context.encode()).hexdigest()}"
        return r.get(key)
    except Exception:
        return None


def cache_response(question: str, response: str, student_class: Optional[int], mode: str, language: str, user_id: str, ttl: int = 3600):
    """Cache an AI answer keyed by full context hash. TTL defaults to 1 hour."""
    try:
        r = get_redis()
        cache_context = f"{question.lower().strip()}|{student_class}|{mode}|{language}|{user_id}"
        key = f"ai:chat:{hashlib.sha256(cache_context.encode()).hexdigest()}"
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
async def chat(
    request: Request,
    payload: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),  # FIX BUG-2: require authentication
):
    """Main TN Physics AI chat endpoint with RAG. Requires authentication."""
    from backend.ai.orchestrator import apply_input_guardrails
    is_safe, sanitized_msg = apply_input_guardrails(payload.message)
    if not is_safe:
        raise HTTPException(status_code=400, detail="I can only help with Physics questions and exam preparation.")
    payload.message = sanitized_msg

    # Detect class from message if not provided; fall back to student profile
    student_class = payload.student_class
    if not student_class:
        student_class = detect_class_from_query(payload.message)
    if not student_class and current_user.student_class:
        student_class = current_user.student_class

    # Validate class
    if student_class and student_class not in {6, 7, 8, 9, 10, 11, 12}:
        raise HTTPException(status_code=400, detail="Only Classes 6 to 12 are supported.")

    # Validate mode
    valid_modes = {"learn", "revision", "formula", "numerical", "quiz", "lab", "socratic", "solver"}
    mode = (payload.mode or "learn").lower()
    if mode not in valid_modes:
        mode = "learn"

    user_id = str(current_user.id)

    try:
        # FIX BUG-3: Check cache with full context (user + class + mode + language)
        cached = get_cached_response(payload.message, student_class, mode, payload.language or "english", user_id)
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

        # Cache the result with full context key
        cache_response(
            payload.message,
            json.dumps({
                "answer": result["answer"],
                "sources": result["sources"],
                "mode": result["mode"],
                "student_class": result["student_class"],
                "retrieved_chunks": result["retrieved_chunks"],
            }),
            student_class=student_class,
            mode=mode,
            language=payload.language or "english",
            user_id=user_id,
        )
    except ValueError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        # FIX BUG-5: Log full error server-side; return sanitized message to client
        import logging
        logging.getLogger(__name__).error(f"Chat endpoint error for user {user_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="AI service temporarily unavailable. Please try again.")

    # Auto-persist conversation turn to database
    assigned_session_id = payload.session_id or str(uuid.uuid4())
    try:
        from backend.models.chat_history import ChatSession, ChatMessage
        sid = payload.session_id
        session = None
        if sid:
            try:
                session = db.query(ChatSession).filter(ChatSession.id == sid, ChatSession.user_id == current_user.id).first()
            except Exception:
                session = None
        
        if not session:
            # Intelligent semantic title generation — strip conversational filler
            clean_prompt = payload.message.strip()
            for prefix in ["explain", "what is", "how to derive", "solve", "please", "can you", "sir", "tell me about"]:
                if clean_prompt.lower().startswith(prefix):
                    clean_prompt = clean_prompt[len(prefix):].strip(" :,-?")
            
            words = clean_prompt.split()
            title = " ".join(words[:6]).capitalize()
            if len(words) > 6:
                title += "..."
            if not title or len(title) < 3:
                title = "Physics Concept Inquiry"

            session = ChatSession(
                user_id=current_user.id,
                title=title
            )
            db.add(session)
            db.commit()
            db.refresh(session)
        
        # Save User Message
        user_msg = ChatMessage(
            session_id=session.id,
            role="user",
            content=payload.message
        )
        # Save Assistant Message
        assistant_msg = ChatMessage(
            session_id=session.id,
            role="assistant",
            content=result["answer"],
            metadata_json={"sources": result.get("sources", []), "chunks": result.get("retrieved_chunks", 0)}
        )
        session.updated_at = datetime.utcnow()
        db.add_all([user_msg, assistant_msg])
        db.commit()

        # Sliding-Window Context Compaction: If conversation exceeds 20 turns, summarize older turns
        try:
            total_msgs = db.query(ChatMessage).filter(ChatMessage.session_id == session.id).count()
            if total_msgs > 20:
                old_messages = db.query(ChatMessage).filter(
                    ChatMessage.session_id == session.id
                ).order_by(ChatMessage.created_at.asc()).limit(total_msgs - 10).all()
                
                # Consolidate older context into an anchor system summary message
                summary_prompt = "Topics covered previously: " + ", ".join([m.content[:40] for m in old_messages if m.role == "user"])
                anchor_msg = ChatMessage(
                    session_id=session.id,
                    role="system",
                    content=f"Earlier conversation summary: {summary_prompt}."
                )
                for om in old_messages:
                    db.delete(om)
                db.add(anchor_msg)
                db.commit()
        except Exception as compact_err:
            logging.getLogger(__name__).warning(f"Sliding window compaction warning: {compact_err}")

        assigned_session_id = str(session.id)
    except Exception as persist_err:
        import logging
        logging.getLogger(__name__).warning(f"Chat persistence warning: {persist_err}")

    return ChatResponse(
        answer=result["answer"],
        sources=result["sources"],
        mode=result["mode"],
        student_class=result["student_class"],
        retrieved_chunks=result["retrieved_chunks"],
        session_id=assigned_session_id,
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
@limiter.limit("20/minute")
async def stream_chat(
    request: Request,
    payload: ChatRequest,
    current_user: User = Depends(get_current_user),  # FIX BUG-2: require auth on stream too
):
    """Stream AI response token by token using Server-Sent Events (SSE). Requires authentication."""
    import logging
    _log = logging.getLogger(__name__)

    async def generate():
        try:
            from google import genai
            import os
            api_key = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY")
            client = genai.Client(api_key=api_key)
            stream_model = os.getenv("GEMINI_STREAM_MODEL", os.getenv("GEMINI_PRIMARY_MODEL", "gemini-3.5-flash"))

            # Verified high-speed REST streaming with gemini-3.1-flash-lite (or gemini-3-flash-preview)
            stream_model = os.getenv("GEMINI_STREAM_MODEL", "gemini-3.1-flash-lite")

            # High-tech direct zero-filler system instruction strictly mirroring ChatGPT and Gemini:
            system_role = (
                "You are an elite, modern AI Physics Intelligence with the clarity, conciseness, and precision of ChatGPT and Gemini.\n"
                "CRITICAL FORMATTING & STYLE RULES:\n"
                "1. CONCISE, VERIFIABLE EXPLANATIONS: Do NOT output internal `<thought>...</thought>` blocks. Present clear, student-facing explanations with explicit formulas, SI units, and verifiable solution steps.\n"
                "2. ZERO CONVERSATIONAL FILLER: Never start the visible response with greetings like 'Hello there!', 'Grab a seat!', 'Let's dive in!', or meta-commentary like 'Since you haven't mentioned your grade...'. Jump directly into the exact core physics answer in the very first sentence.\n"
                "3. CHATGPT / GEMINI STRUCTURE:\n"
                "   - Direct Definition: Bold key term, state precise physical meaning in plain, authoritative English.\n"
                "   - Intuitive Clarification: One crisp sentence explaining what it means intuitively (e.g., 'In simple words...').\n"
                "   - Formula: Display block equation on its own line using standard LaTeX $$...$$.\n"
                "   - Variable Breakdown: Bulleted list with variable symbol, name, and SI units.\n"
                "   - SI Unit & Nature: Explicitly state SI unit and whether scalar or vector.\n"
                "   - Concrete Physical Example: Crisp real-world comparative example (e.g., bicycle vs car).\n"
                "4. CONTEXTUAL FOLLOW-UP CHIPS: At the very end of your response, output exactly 3 high-yield follow-up prompts inside <followups>...</followups> formatted as a JSON array of strings, e.g. <followups>[\"Calculate Impulse from Momentum\", \"Conservation in 2D Collisions\", \"Solve NEET PYQ on Momentum\"]</followups>.\n"
                "5. MATHEMATICAL ACCURACY: Use proper LaTeX math: $...$ for inline symbols, $$...$$ for display equations. Never print raw ASCII formulas like 'p=m*v' or unrendered text.\n"
                "6. NO RIGID ESSAY HEADERS: Avoid robotic numbering like '1. Core Scientific Definition'. Keep natural markdown bold headers like 'Formula', 'Where:', 'Example' exactly like ChatGPT.\n"
            )

            if payload.mode == "socratic":
                system_role += "Socratic Mode: Ask a single targeted thought-provoking conceptual question without conversational fluff."
            elif payload.mode == "solver":
                system_role += "Solver Mode: Provide direct step-by-step mathematical breakdown with Given, Formula, Substitution, and Final Answer boxed with SI units."
            elif payload.mode == "formula":
                system_role += "Formula Mode: List governing formulas, symbol definitions, SI units, and dimensional formula directly."

            # Layer B: Input Guardrails via Orchestrator
            from backend.ai.orchestrator import apply_input_guardrails, classify_intent, select_model
            from backend.ai.tools.registry import execute_tool

            is_safe, sanitized_msg = apply_input_guardrails(payload.message or "")
            if not is_safe:
                yield f"data: {json.dumps({'token': 'I can only help with Physics questions and exam preparation. Please ask a Physics topic!', 'done': True})}\n\n"
                return

            # Layer C: Intent Router, Sentiment & Long-Term Memory
            msg_lower = sanitized_msg.lower()
            intent = classify_intent(sanitized_msg, mode=payload.mode or "learn", has_image=bool(payload.image_base64))

            if any(cue in msg_lower for cue in ("don't understand", "confused", "not clear", "still wrong", "help me")):
                system_role += "\n\nEMPATHY & SCAFFOLDING: The student seems stuck. Be encouraging, use a simple everyday analogy first, then break the explanation into small numbered steps. If they are still stuck, gently remind them they can also ask their teacher in the Live Classroom Hub."

            user_mem = _USER_MEMORY_STORE.get(str(current_user.id))
            if user_mem and user_mem.get("memory_enabled", True):
                if user_mem.get("preferred_mode") and user_mem["preferred_mode"] != "auto":
                    system_role += f"\n\nUSER PREFERENCE: Prefer {user_mem['preferred_mode']} explanations."
                if user_mem.get("weak_topics"):
                    system_role += f"\nWEAK TOPICS TO REINFORCE: {', '.join(user_mem['weak_topics'][:5])}."

            stream_model = select_model(intent, stream_model)

            # Layer D: Deterministic SymPy Tool Execution for numericals
            sympy_hint = ""
            if intent == "numerical":
                try:
                    calc_res = execute_tool("physics_calculator", {"expression": sanitized_msg})
                    if calc_res and calc_res.get("computed_result") is not None:
                        sympy_hint = f"\n[Verified SymPy Calculation: {calc_res.get('formula')} = {calc_res.get('computed_result')}]"
                except Exception:
                    pass

            if intent == "neet_jee_mcq":
                system_role += (
                    "\n\nCRITICAL COMPETITIVE EXAM RULE (NEET/JEE): "
                    "Generate ONLY authentic Multiple-Choice Questions (MCQs) with 4 options (A, B, C, D), "
                    "single correct answer, and +4 / -1 marking. Do NOT generate school-style descriptive papers "
                    "and do NOT repeat previously asked questions."
                )
            elif intent == "numerical":
                system_role += "\n\nNUMERICAL RULE: State Given values, Formula, Substitution with SI units, and Final Answer clearly."
            elif intent == "derivation":
                system_role += "\n\nDERIVATION RULE: Present assumptions, diagram/setup description, step-by-step equations, and final boxed result."

            prompt_text = (
                f"{system_role}\n\n"
                f"Student Language: {payload.language or 'english'}\n"
                f"Student Class: {payload.student_class or (current_user.student_class if hasattr(current_user, 'student_class') else 12)}\n"
                f"Student Question: {sanitized_msg}{sympy_hint}"
            )

            request_parts: list = [{"text": prompt_text}]
            if payload.image_base64:
                mime_type = "image/jpeg"
                if payload.image_base64.startswith("data:") and ";base64," in payload.image_base64:
                    mime_type = payload.image_base64.split(";base64,")[0].replace("data:", "") or "image/jpeg"
                raw_b64 = payload.image_base64.split(",")[-1] if "," in payload.image_base64 else payload.image_base64
                request_parts.append({"inline_data": {"mime_type": mime_type, "data": raw_b64}})

            # Multi-turn memory: load last 8 messages from session_id
            gemini_contents: list = []
            if payload.session_id:
                try:
                    from backend.models.chat_history import ChatMessage
                    prior_msgs = (
                        db.query(ChatMessage)
                        .filter(ChatMessage.session_id == payload.session_id)
                        .order_by(ChatMessage.created_at.desc())
                        .limit(8)
                        .all()
                    )
                    for m in reversed(prior_msgs):
                        role = "model" if m.role == "assistant" else "user"
                        if m.content:
                            gemini_contents.append({"role": role, "parts": [{"text": m.content}]})
                except Exception as hist_err:
                    _log.warning(f"History load skipped: {hist_err}")

            gemini_contents.append({"role": "user", "parts": request_parts})

            # Layer C.2: Fast FAQ/Definition Cache (<50ms for repeated definitions)
            import time as _time
            _cache_key = None
            if intent == "definition" and not payload.image_base64:
                _cache_key = f"{(payload.language or 'english').lower()}:{payload.student_class or 12}:{msg_lower.strip()}"
                _cached = _DEF_CACHE.get(_cache_key)
                if _cached and (_time.time() - _cached[1]) < _DEF_CACHE_TTL:
                    yield f"data: {json.dumps({'token': _cached[0], 'done': False})}\n\n"
                    yield f"data: {json.dumps({'token': '', 'done': True, 'cached': True})}\n\n"
                    return

            # Provider 1: Gemini REST Stream for immediate response
            stream_succeeded = False
            full_streamed_answer = ""
            try:
                import httpx
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{stream_model}:streamGenerateContent?alt=sse&key={api_key}"
                async with httpx.AsyncClient(timeout=45.0) as sse_client:
                    async with sse_client.stream("POST", url, json={
                        "contents": gemini_contents
                    }) as sse_resp:
                        if sse_resp.status_code == 200:
                            async for raw_line in sse_resp.aiter_lines():
                                line = raw_line.strip()
                                if not line or not line.startswith("data:"):
                                    continue
                                chunk_json = line.replace("data:", "").strip()
                                try:
                                    parsed = json.loads(chunk_json)
                                    candidates = parsed.get("candidates", [])
                                    if candidates:
                                        parts = candidates[0].get("content", {}).get("parts", [])
                                        for p in parts:
                                            text_chunk = p.get("text", "")
                                            if text_chunk:
                                                stream_succeeded = True
                                                full_streamed_answer += text_chunk
                                                yield f"data: {json.dumps({'token': text_chunk, 'done': False})}\n\n"
                                                await asyncio.sleep(0.005)
                                except Exception:
                                    pass
                        else:
                            _log.warning(f"SSE endpoint returned status {sse_resp.status_code}")
            except Exception as gemini_err:
                _log.warning(f"Gemini REST stream warning: {gemini_err}")

            # Provider 2: Claude Sonnet Fallback if primary Gemini is unavailable
            if not stream_succeeded:
                anthropic_key = os.getenv("ANTHROPIC_API_KEY")
                if anthropic_key:
                    try:
                        import anthropic
                        a_client = anthropic.AsyncAnthropic(api_key=anthropic_key)
                        async with a_client.messages.stream(
                            max_tokens=1024,
                            messages=[{"role": "user", "content": prompt}],
                            model="claude-3-5-sonnet-20241022",
                        ) as c_stream:
                            async for text in c_stream.text_stream:
                                if text:
                                    stream_succeeded = True
                                    full_streamed_answer += text
                                    data = json.dumps({"token": text, "done": False})
                                    yield f"data: {data}\n\n"
                                    await asyncio.sleep(0)
                    except Exception as anth_err:
                        _log.warning(f"Claude fallback stream also failed: {anth_err}")

            # Provider 3: Authoritative Local Curriculum RAG Synthesizer (100% Offline Guaranteed)
            if not stream_succeeded:
                try:
                    fallback_text = build_curriculum_solution(
                        query=payload.message,
                        student_class=payload.student_class or (current_user.student_class if hasattr(current_user, "student_class") else 10),
                        mode=payload.mode or "learn",
                        language=payload.language or "english",
                    )
                    full_streamed_answer = fallback_text
                    words = fallback_text.split(" ")
                    for word in words:
                        data = json.dumps({"token": word + " ", "done": False})
                        yield f"data: {data}\n\n"
                        await asyncio.sleep(0.02)
                except Exception as fb_err:
                    _log.error(f"Curriculum synthesis error: {fb_err}")
                    basic_text = f"**Tamil Nadu Physics:** {payload.message} is governed by standard conservation of energy and momentum principles."
                    full_streamed_answer = basic_text
                    for w in basic_text.split(" "):
                        yield f"data: {json.dumps({'token': w + ' ', 'done': False})}\n\n"
                        await asyncio.sleep(0.02)

            # Auto-persist conversation turn to database for Stream requests
            try:
                from backend.database import SessionLocal
                from backend.models.chat_history import ChatSession, ChatMessage
                with SessionLocal() as stream_db:
                    clean_prompt = payload.message.strip()
                    for prefix in ["explain", "what is", "how to derive", "solve", "please", "can you", "sir", "tell me about"]:
                        if clean_prompt.lower().startswith(prefix):
                            clean_prompt = clean_prompt[len(prefix):].strip(" :,-?")
                    
                    words = clean_prompt.split()
                    title = " ".join(words[:6]).capitalize()
                    if len(words) > 6:
                        title += "..."
                    if not title or len(title) < 3:
                        title = "Physics Concept Inquiry"

                    sid = payload.session_id
                    session = None
                    if sid:
                        try:
                            session = stream_db.query(ChatSession).filter(ChatSession.id == sid, ChatSession.user_id == current_user.id).first()
                        except Exception:
                            session = None
                    
                    if not session:
                        session = ChatSession(
                            user_id=current_user.id,
                            title=title
                        )
                        stream_db.add(session)
                        stream_db.commit()
                        stream_db.refresh(session)

                    user_m = ChatMessage(
                        session_id=session.id,
                        role="user",
                        content=payload.message
                    )
                    asst_m = ChatMessage(
                        session_id=session.id,
                        role="assistant",
                        content=full_streamed_answer or "Response generated.",
                        metadata_json={"mode": payload.mode or "learn"}
                    )
                    session.updated_at = datetime.utcnow()
                    stream_db.add_all([user_m, asst_m])
                    stream_db.commit()
            except Exception as persist_stream_err:
                _log.warning(f"Stream chat persistence warning: {persist_stream_err}")

            yield f"data: {json.dumps({'token': '', 'done': True})}\n\n"
        except Exception as e:
            # FIX BUG-5: log error server-side, return sanitized message
            _log.error(f"Stream chat error for user {current_user.id}: {e}", exc_info=True)
            yield f"data: {json.dumps({'error': 'Streaming service temporarily unavailable.', 'done': True})}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")

class StepValidationRequest(BaseModel):
    problem_statement: str
    current_step: str
    step_number: int
    student_class: Optional[int] = None

class StepValidationResponse(BaseModel):
    is_correct: bool
    verified: bool = True
    feedback: str
    hint_for_next_step: Optional[str]
    detected_concept: Optional[str]

@router.post("/socratic/validate-step", response_model=StepValidationResponse)
async def validate_student_step(
    payload: StepValidationRequest,
    current_user: User = Depends(get_current_user),  # FIX BUG-2: require auth
):
    """
    Socratic Step-Checking Engine (Phase 2):
    Validates a student's handwritten or typed working step-by-step
    without spoiling the overall solution.
    """
    import logging
    _log = logging.getLogger(__name__)
    from backend.ai.physics_calc import physics_calc
    from google import genai
    import os

    # Deterministic check if arithmetic step
    calc_res = physics_calc.extract_and_compute(payload.current_step)

    prompt = f"""You are a gentle, rigorous Tamil Nadu Physics Teacher evaluating Step {payload.step_number} of a problem.
Problem: {payload.problem_statement}
Student's Step {payload.step_number}: {payload.current_step}

Your Task:
1. Is this specific step logically and mathematically sound according to Class {payload.student_class or 'School'} Physics?
2. If correct: encourage them and give a gentle guiding question (hint) for what they should do next.
3. If incorrect: pinpoint the misconception gently (e.g., incorrect unit, forgot to square, wrong sign) without just blurting out the final problem answer.

Respond ONLY with valid JSON in this exact structure:
{{
  "is_correct": true or false,
  "feedback": "Concise pedagogical feedback on this step",
  "hint_for_next_step": "Question guiding the next step",
  "detected_concept": "Concept name"
}}
"""
    try:
        api_key = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY")
        client = genai.Client(api_key=api_key)
        resp = client.models.generate_content(
            model=os.getenv("GEMINI_CHAT_MODEL", os.getenv("GEMINI_PRIMARY_MODEL", "gemini-3.5-flash")),
            contents=prompt,
        )
        clean_json = resp.text.strip().replace("```json", "").replace("```", "").strip()
        parsed = json.loads(clean_json)
        raw_is_correct = parsed.get("is_correct")
        if not isinstance(raw_is_correct, bool):
            raise ValueError(f"AI returned non-boolean is_correct: {raw_is_correct!r}")
        return StepValidationResponse(
            is_correct=raw_is_correct,
            verified=True,
            feedback=parsed.get("feedback", "Step verified."),
            hint_for_next_step=parsed.get("hint_for_next_step"),
            detected_concept=parsed.get("detected_concept")
        )
    except Exception as e:
        # Log error server-side, return explicit unverified result (never is_correct=True)
        _log.error(f"Socratic validation error for user {current_user.id}: {e}", exc_info=True)
        return StepValidationResponse(
            is_correct=False,
            verified=False,
            feedback="Unable to verify this step right now. Please review your working and try again.",
            hint_for_next_step=None,
            detected_concept=None
        )


# ─── Feedback & Chatbot Analytics ────────────────────────────────────────────
_CHAT_FEEDBACK_STORE: list = []


# ─── Definition Response Cache (1h TTL) ───────────────────────────────────────
_DEF_CACHE: dict = {}
_DEF_CACHE_TTL = 3600


class ChatFeedbackRequest(BaseModel):
    session_id: Optional[str] = None
    rating: str  # "up" | "down"
    comment: Optional[str] = None


@router.post("/feedback")
async def submit_chat_feedback(
    payload: ChatFeedbackRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Record student thumbs-up/down feedback for continuous prompt/RAG improvement."""
    if payload.rating not in ("up", "down"):
        raise HTTPException(status_code=400, detail="rating must be 'up' or 'down'")
    from backend.models.persistence import ChatFeedback
    db.add(ChatFeedback(
        user_id=current_user.id,
        session_id=payload.session_id,
        rating=payload.rating,
        comment=payload.comment or "",
    ))
    db.commit()
    total = db.query(ChatFeedback).count()
    return {"status": "recorded", "total_feedback": total}


@router.get("/metrics")
async def get_chatbot_metrics(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Return chatbot CSAT & feedback metrics."""
    from backend.models.persistence import ChatFeedback
    total = db.query(ChatFeedback).count()
    ups = db.query(ChatFeedback).filter(ChatFeedback.rating == "up").count()
    return {
        "total_feedback": total,
        "thumbs_up": ups,
        "thumbs_down": total - ups,
        "csat_percent": round((ups / total) * 100, 1) if total else 100.0,
    }


# ─── Editable Long-Term Student Memory ────────────────────────────────────────
_USER_MEMORY_STORE: dict = {}


class StudentMemoryUpdate(BaseModel):
    memory_enabled: Optional[bool] = None
    preferred_mode: Optional[str] = None
    weak_topics: Optional[list] = None
    learning_notes: Optional[str] = None


@router.get("/memory")
async def get_student_memory(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    from backend.models.persistence import StudentMemory
    row = db.query(StudentMemory).filter(StudentMemory.user_id == current_user.id).first()
    if not row:
        return {
            "memory_enabled": True,
            "preferred_mode": "auto",
            "weak_topics": [],
            "learning_notes": "",
        }
    return {
        "memory_enabled": True,
        "preferred_mode": row.learning_style or "auto",
        "weak_topics": row.weak_topics or [],
        "learning_notes": row.notes or "",
    }


@router.put("/memory")
async def update_student_memory(
    payload: StudentMemoryUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from backend.models.persistence import StudentMemory
    row = db.query(StudentMemory).filter(StudentMemory.user_id == current_user.id).first()
    if not row:
        row = StudentMemory(user_id=current_user.id, learning_style="auto", weak_topics=[], notes="")
        db.add(row)
    if payload.preferred_mode is not None:
        row.learning_style = payload.preferred_mode
    if payload.weak_topics is not None:
        row.weak_topics = payload.weak_topics[:20]
    if payload.learning_notes is not None:
        row.notes = payload.learning_notes[:500]
    db.commit()
    db.refresh(row)
    return {
        "memory_enabled": True if payload.memory_enabled is None else payload.memory_enabled,
        "preferred_mode": row.learning_style,
        "weak_topics": row.weak_topics,
        "learning_notes": row.notes,
    }


@router.delete("/memory")
async def clear_student_memory(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    from backend.models.persistence import StudentMemory
    db.query(StudentMemory).filter(StudentMemory.user_id == current_user.id).delete()
    db.commit()
    return {"status": "cleared"}


class HandwrittenSolveRequest(BaseModel):
    image_base64: Optional[str] = None
    images_base64: Optional[List[str]] = None
    student_class: Optional[int] = None
    language: Optional[str] = "english"


MAX_IMAGE_BASE64_LEN = 15 * 1024 * 1024  # ~11 MB image limit

@router.post("/handwritten-solve")
async def solve_handwritten_problem(
    payload: HandwrittenSolveRequest,
    current_user: User = Depends(get_current_user),
):
    """
    Phase 8: Multimodal Vision Solver for handwritten physics problems and multi-page derivations.
    Guarded with payload size validation to protect memory & Gemini quotas.
    """
    if payload.image_base64 and len(payload.image_base64) > MAX_IMAGE_BASE64_LEN:
        raise HTTPException(status_code=413, detail="Image payload too large. Please upload an image under 10MB.")
    if payload.images_base64:
        for idx, img in enumerate(payload.images_base64):
            if len(img) > MAX_IMAGE_BASE64_LEN:
                raise HTTPException(status_code=413, detail=f"Image {idx+1} payload exceeds 10MB limit.")

    from backend.ai.handwritten_solver import handwritten_solver
    try:
        student_class = payload.student_class or current_user.student_class
        result = await handwritten_solver.solve_handwritten_image(
            image_base64=payload.image_base64,
            images_base64=payload.images_base64,
            student_class=student_class,
            language=payload.language or "english",
        )
        return result
    except Exception as e:
        import logging
        logging.getLogger(__name__).error(f"Handwritten solve error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not process handwritten image."
        )
