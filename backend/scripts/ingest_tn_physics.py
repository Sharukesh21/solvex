"""
TN Physics Ingestion Script
============================
Reads all 5 TN State Board Physics JSON files and ingests into PostgreSQL:
  - tn_chapters
  - tn_topics
  - tn_subtopics
  - tn_formulas
  - tn_numericals
  - tn_questions
  - tn_lab_experiments
  - tn_tamil_glossary
  - content_embeddings (with Gemini vector embeddings)

Run from project root:
    python -m backend.scripts.ingest_tn_physics
"""

import json
import os
import sys
import logging
import time
import argparse
from pathlib import Path
from typing import Optional

# Add project root to path
PROJECT_ROOT_EARLY = Path(__file__).parent.parent.parent
sys.path.insert(0, str(PROJECT_ROOT_EARLY))

# ── Auto-load .env ──────────────────────────────────────────────────────────
_env_path = PROJECT_ROOT_EARLY / ".env"
if _env_path.exists():
    with open(_env_path, encoding="utf-8") as _f:
        for _line in _f:
            _line = _line.strip()
            if _line and not _line.startswith("#") and "=" in _line:
                _k, _v = _line.split("=", 1)
                os.environ.setdefault(_k.strip(), _v.strip())

from sqlalchemy.orm import Session
from google import genai

from google.genai import types

from backend.database import engine, SessionLocal, Base
from backend.models.content import (
    TNChapter, TNTopic, TNSubtopic, TNFormula, TNNumerical,
    TNQuestion, TNLabExperiment, TNTamilGlossary, ContentEmbedding
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger(__name__)

# JSON files at project root
PROJECT_ROOT = Path(__file__).parent.parent.parent
JSON_FILES = {
    6:  [PROJECT_ROOT / "class-6-physics.json"],
    7:  [PROJECT_ROOT / "class-7-physics.json"],
    8:  [PROJECT_ROOT / "class-8-physics.json"],
    9:  [PROJECT_ROOT / "class-9-physics.json"],
    10: [PROJECT_ROOT / "class-10-physics.json"],
    11: [PROJECT_ROOT / "class-11-physics.json"],
    12: [PROJECT_ROOT / "class-12-physics1.json", PROJECT_ROOT / "class-12-physics2.json"],
}

# Try both env var names
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY", "")
EMBED_MODEL = "models/gemini-embedding-001"
EMBED_DIMS = 768

client = None

def configure_gemini():
    global client
    if GOOGLE_API_KEY:
        client = genai.Client(api_key=GOOGLE_API_KEY)
        log.info(f"Gemini configured with key: {GOOGLE_API_KEY[:12]}...{GOOGLE_API_KEY[-4:]}")
        return True
    log.warning("GOOGLE_API_KEY / GEMINI_API_KEY not set — embeddings will be skipped.")
    return False

def generate_embedding(text: str) -> Optional[list]:
    """Generate a single embedding with 768 dimensions via Gemini."""
    try:
        if not client: return None
        result = client.models.embed_content(
            model=EMBED_MODEL,
            contents=text,
            config=types.EmbedContentConfig(output_dimensionality=768)
        )
        return result.embeddings[0].values
    except Exception as e:
        log.warning(f"Embedding failed: {e}")
        return None

def load_json(path: Path) -> list:
    """
    Load a TN Physics JSON file and return a flat list of chapter-like dicts.
    Handles 4 different schemas:
      - Class 9:  root = list of chapters (PascalCase)
      - Class 10: root = {"chapters": [...]}  (snake_case)
      - Class 11: root = {"volumes": [{"units": [...]}]}  each unit = chapter
      - Class 12: root = {"units": [...]}  each unit = chapter
    """
    with open(path, encoding="utf-8") as f:
        data = json.load(f)

    if isinstance(data, list):
        # Class 9: direct list of chapters
        return data

    if isinstance(data, dict):
        # Class 10: {"chapters": [...]}
        if "chapters" in data:
            return data["chapters"]

        # Class 11: {"volumes": [{"units": [...]}]}
        if "volumes" in data:
            chapters = []
            for vol in data.get("volumes", []):
                for unit in vol.get("units", []):
                    chapters.append(unit)
            return chapters

        # Class 12: {"units": [...]} — each unit is a chapter
        if "units" in data:
            return data["units"]

    return []


def normalize_chapter(raw: dict, file_student_class: int) -> dict:
    """
    Normalize all JSON schemas into one standard dict.
    Detects schema by key presence:
      - PascalCase (Class 9):  'Chapter Name', 'Topics', 'Formulae'
      - snake_case ch (Class 10): 'chapter_name', 'topics', 'formulae'
      - snake_case unit (Class 11/12): 'unit_name', 'unit_id', 'topics'
    """
    # Detect schema type
    is_unit_schema = "unit_name" in raw or "unit_id" in raw or "unit_number" in raw or ("title" in raw and "Chapter Name" not in raw)
    is_snake_ch = "chapter_name" in raw
    is_pascal = "Chapter Name" in raw or "Chapter" in raw

    # For Class 12 units: formulae are inside topics
    if is_unit_schema or is_snake_ch:
        # Common fields for both snake schemas
        if is_unit_schema:
            # Handle all unit schema variants:
            # Class 11: title + unit_number
            # Class 12: unit_name + unit_id
            chapter_name = raw.get("unit_name", raw.get("title", ""))
            chapter_number = raw.get("unit_id", raw.get("unit_number", 0))
            try:
                chapter_number = int(str(chapter_number).split(".")[0])
            except Exception:
                chapter_number = 0
        else:
            chapter_name = raw.get("chapter_name", "")
            chapter_number = raw.get("chapter_number", 0)

        # Normalize topics - handle list-of-dicts and list-of-strings
        raw_topics = raw.get("topics", [])
        normalized_topics = []
        for t in raw_topics:
            if isinstance(t, str):
                normalized_topics.append({"Topic Name": t, "Subtopics": []})
                continue
            if not isinstance(t, dict):
                continue
            topic_name = t.get("topic_name", t.get("name", t.get("unit_name", t.get("title", ""))))
            subtopics = []
            # Check for Class 6/7/8 'desc' field
            if "desc" in t and t["desc"]:
                subtopics.append({
                    "Subtopic Name": "Overview",
                    "Definition": "",
                    "Explanation": t["desc"],
                    "Key Points": "",
                    "Examples": [],
                })
            for st in t.get("subtopics", []):
                if isinstance(st, str):
                    subtopics.append({
                        "Subtopic Name": st,
                        "Definition": "", "Explanation": "", "Key Points": "", "Examples": [],
                    })
                elif isinstance(st, dict):
                    subtopics.append({
                        "Subtopic Name": st.get("subtopic_name", st.get("name", "")),
                        "Definition": st.get("definition", ""),
                        "Explanation": st.get("explanation", ""),
                        "Key Points": st.get("key_points", ""),
                        "Examples": st.get("examples", []),
                    })
            normalized_topics.append({
                "Topic Name": topic_name,
                "Subtopics": subtopics,
            })

        # Normalize formulae — also check key_formulas for Class 6, 7, 8
        raw_formulae = raw.get("formulae", raw.get("formulas", raw.get("key_formulas", [])))
        normalized_formulae = []
        for f in raw_formulae:
            if isinstance(f, dict):
                normalized_formulae.append({
                    "Formula Name": f.get("name", f.get("formula_name", f.get("Formula Name", ""))),
                    "Formula": f.get("equation", f.get("formula", f.get("Formula", ""))),
                    "Variables": f.get("variables", f.get("Variables", [])),
                    "Units": f.get("units", f.get("Units", [])),
                    "Usage": f.get("usage", f.get("Usage", "")),
                })

        # Normalize numericals
        raw_numericals = raw.get("numericals", [])
        normalized_numericals = []
        for n in raw_numericals:
            if isinstance(n, dict):
                normalized_numericals.append({
                    "Question": n.get("question", n.get("problem", n.get("Question", ""))),
                    "Difficulty": n.get("difficulty", "Medium"),
                    "Given": n.get("given", n.get("Given", [])),
                    "Formula": n.get("formula", n.get("Formula", "")),
                    "Solution": n.get("solution", n.get("Solution", "")),
                    "Answer": n.get("answer", n.get("Answer", "")),
                })

        # Normalize question bank — Class 12 uses 'question_bank' (snake)
        raw_qbank = raw.get("questionBank", raw.get("question_bank", raw.get("Question Bank", {})))

        # Normalize lab experiments
        raw_labs = raw.get("lab_experiments", [])
        normalized_labs = []
        for lab in raw_labs:
            if isinstance(lab, dict):
                normalized_labs.append({
                    "Experiment Name": lab.get("experiment_name", lab.get("name", "")),
                    "Aim": lab.get("aim", ""),
                    "Materials": lab.get("materials", lab.get("apparatus", [])),
                    "Procedure": lab.get("procedure", ""),
                    "Observation": lab.get("observation", ""),
                    "Result": lab.get("result", ""),
                })

        # Normalize Tamil glossary
        raw_glossary = raw.get("tamil_glossary", [])
        normalized_glossary = []
        if isinstance(raw_glossary, list):
            for g in raw_glossary:
                if isinstance(g, dict):
                    normalized_glossary.append({
                        "English": g.get("english_term", g.get("English", g.get("term", ""))),
                        "Tamil": g.get("tamil_term", g.get("Tamil", "")),
                        "Definition": g.get("definition", ""),
                    })

        return {
            "Board": "TN Board",
            "Class": file_student_class,
            "Chapter": chapter_number,
            "Chapter Name": chapter_name,
            "Learning Objectives": raw.get("learning_objectives", raw.get("objectives", [])),
            "Topics": normalized_topics,
            "Formulae": normalized_formulae,
            "Numericals": normalized_numericals,
            "Question Bank": raw_qbank,
            "Lab Experiments": normalized_labs,
            "Tamil Glossary": normalized_glossary,
            "Keywords": raw.get("keywords", []),
            "Revision Notes": raw.get("revision_notes", ""),
        }
    else:
        # PascalCase (Class 9 format) — return as is
        raw.setdefault("Class", file_student_class)
        return raw

def ingest_chapter(db: Session, chapter_data: dict, can_embed: bool, file_student_class: int = 0) -> TNChapter:
    # Normalize schema first
    chapter_data = normalize_chapter(chapter_data, file_student_class)

    board = chapter_data.get("Board", "TN Board")
    student_class = chapter_data.get("Class", file_student_class)
    chapter_number = chapter_data.get("Chapter", 0)
    chapter_name = chapter_data.get("Chapter Name", "")
    learning_objectives = chapter_data.get("Learning Objectives", [])
    revision_notes = chapter_data.get("Revision Notes", "")
    if isinstance(revision_notes, list):
        revision_notes = "\n".join(revision_notes)
    keywords = chapter_data.get("Keywords", [])
    metadata = chapter_data.get("Metadata", {})

    # Check if already exists (by class + chapter name to avoid 0/0 collision)
    existing = db.query(TNChapter).filter_by(
        student_class=student_class, chapter_name=chapter_name
    ).first()
    if existing:
        log.info(f"  Chapter Class {student_class} '{chapter_name}' already exists, skipping.")
        return existing

    chapter = TNChapter(
        board=board,
        student_class=student_class,
        chapter_number=chapter_number,
        chapter_name=chapter_name,
        learning_objectives=learning_objectives,
        revision_notes=revision_notes if isinstance(revision_notes, str) else None,
        keywords=keywords,
        metadata_=metadata if isinstance(metadata, dict) else None,
    )
    db.add(chapter)
    db.flush()

    # --- Topics & Subtopics ---
    for topic_data in chapter_data.get("Topics", []):
        topic_name = topic_data.get("Topic Name", "")
        topic = TNTopic(chapter_id=chapter.id, topic_name=topic_name)
        db.add(topic)
        db.flush()

        for st_data in topic_data.get("Subtopics", []):
            subtopic_name = st_data.get("Subtopic Name", "")
            definition = st_data.get("Definition", "")
            explanation = st_data.get("Explanation", "")
            key_points = st_data.get("Key Points", "")
            examples = st_data.get("Examples", [])

            if isinstance(key_points, list):
                key_points = " ".join(key_points)

            text_chunk = f"{chapter_name} > {topic_name} > {subtopic_name}\n"
            if definition:
                text_chunk += f"Definition: {definition}\n"
            if explanation:
                text_chunk += f"Explanation: {explanation}\n"
            if key_points:
                text_chunk += f"Key Points: {key_points}\n"

            embedding_vec = generate_embedding(text_chunk) if can_embed else None

            subtopic = TNSubtopic(
                topic_id=topic.id,
                subtopic_name=subtopic_name,
                definition=definition,
                explanation=explanation,
                key_points=key_points,
                examples=examples if isinstance(examples, list) else [],
                embedding=embedding_vec,
            )
            db.add(subtopic)
            db.flush()

            if embedding_vec:
                db.add(ContentEmbedding(
                    source_type="subtopic",
                    source_id=subtopic.id,
                    student_class=student_class,
                    chapter_number=chapter_number,
                    chapter_name=chapter_name,
                    topic_name=topic_name,
                    subtopic_name=subtopic_name,
                    text_chunk=text_chunk,
                    embedding=embedding_vec,
                ))

    # --- Formulae ---
    for f_data in chapter_data.get("Formulae", []):
        if not isinstance(f_data, dict):
            continue
        formula = TNFormula(
            chapter_id=chapter.id,
            formula_name=f_data.get("Formula Name", ""),
            formula=f_data.get("Formula", ""),
            variables=f_data.get("Variables", []),
            units=f_data.get("Units", []),
            usage=f_data.get("Usage", ""),
        )
        db.add(formula)
        db.flush()

        if can_embed:
            text = f"Formula: {formula.formula_name}\n{formula.formula}\nUsage: {formula.usage}"
            vec = generate_embedding(text)
            if vec:
                db.add(ContentEmbedding(
                    source_type="formula",
                    source_id=formula.id,
                    student_class=student_class,
                    chapter_number=chapter_number,
                    chapter_name=chapter_name,
                    text_chunk=text,
                    embedding=vec,
                ))

    # --- Numericals ---
    for n_data in chapter_data.get("Numericals", []):
        if not isinstance(n_data, dict):
            continue
        numerical = TNNumerical(
            chapter_id=chapter.id,
            question=n_data.get("Question", ""),
            difficulty=n_data.get("Difficulty", "Medium"),
            given=n_data.get("Given", []),
            formula=n_data.get("Formula", ""),
            solution=n_data.get("Solution", ""),
            answer=n_data.get("Answer", ""),
        )
        db.add(numerical)
        db.flush()

        if can_embed:
            text = f"Numerical Problem: {numerical.question}\nSolution: {numerical.solution}"
            vec = generate_embedding(text)
            if vec:
                db.add(ContentEmbedding(
                    source_type="numerical",
                    source_id=numerical.id,
                    student_class=student_class,
                    chapter_number=chapter_number,
                    chapter_name=chapter_name,
                    text_chunk=text,
                    embedding=vec,
                ))

    # --- Question Bank ---
    qbank_raw = chapter_data.get("Question Bank", {})
    if isinstance(qbank_raw, dict):
        for qtype, questions in qbank_raw.items():
            if isinstance(questions, list):
                for q_data in questions:
                    if isinstance(q_data, dict):
                        q = TNQuestion(
                            chapter_id=chapter.id,
                            question_type=qtype,
                            question=q_data.get("Question", ""),
                            options=q_data.get("Options", []),
                            answer=q_data.get("Answer", ""),
                            marks=q_data.get("Marks", None),
                        )
                        db.add(q)

    # --- Lab Experiments ---
    for lab_data in chapter_data.get("Lab Experiments", []):
        if not isinstance(lab_data, dict):
            continue
        lab = TNLabExperiment(
            chapter_id=chapter.id,
            experiment_name=lab_data.get("Experiment Name", lab_data.get("Name", "")),
            aim=lab_data.get("Aim", ""),
            materials=lab_data.get("Materials", lab_data.get("Apparatus", [])),
            procedure=lab_data.get("Procedure", ""),
            observation=lab_data.get("Observation", ""),
            result=lab_data.get("Result", ""),
        )
        db.add(lab)

    # --- Tamil Glossary ---
    glossary_raw = chapter_data.get("Tamil Glossary", [])
    if isinstance(glossary_raw, list):
        for g_data in glossary_raw:
            if isinstance(g_data, dict):
                g = TNTamilGlossary(
                    chapter_id=chapter.id,
                    english_term=g_data.get("English", g_data.get("Term", "")),
                    tamil_term=g_data.get("Tamil", ""),
                    definition=g_data.get("Definition", ""),
                )
                db.add(g)

    db.commit()
    log.info(f"  ✅ Class {student_class} Chapter {chapter_number}: {chapter_name}")
    return chapter

def embed_existing_chapters(db: Session):
    """Re-embed all existing chapters that have no content_embeddings yet."""
    chapters = db.query(TNChapter).all()
    log.info(f"Re-embedding {len(chapters)} existing chapters...")
    total = 0
    for chapter in chapters:
        # Clear existing embeddings for this chapter
        existing_ids = db.query(ContentEmbedding.source_id).filter(
            ContentEmbedding.student_class == chapter.student_class,
            ContentEmbedding.chapter_name == chapter.chapter_name
        ).all()
        if existing_ids:
            db.query(ContentEmbedding).filter(
                ContentEmbedding.student_class == chapter.student_class,
                ContentEmbedding.chapter_name == chapter.chapter_name
            ).delete()
            db.commit()

        for topic in chapter.topics:
            for subtopic in topic.subtopics:
                text_chunk = f"{chapter.chapter_name} > {topic.topic_name} > {subtopic.subtopic_name}\n"
                if subtopic.definition:
                    text_chunk += f"Definition: {subtopic.definition}\n"
                if subtopic.explanation:
                    text_chunk += f"Explanation: {subtopic.explanation}\n"
                if subtopic.key_points:
                    text_chunk += f"Key Points: {subtopic.key_points}\n"

                vec = generate_embedding(text_chunk)
                if vec:
                    db.add(ContentEmbedding(
                        source_type="subtopic",
                        source_id=subtopic.id,
                        student_class=chapter.student_class,
                        chapter_number=chapter.chapter_number,
                        chapter_name=chapter.chapter_name,
                        topic_name=topic.topic_name,
                        subtopic_name=subtopic.subtopic_name,
                        text_chunk=text_chunk,
                        embedding=vec,
                    ))
                    total += 1
                    time.sleep(0.1)  # rate limit

        for formula in chapter.formulas:
            text = f"Formula: {formula.formula_name}\n{formula.formula}\nUsage: {formula.usage}"
            vec = generate_embedding(text)
            if vec:
                db.add(ContentEmbedding(
                    source_type="formula",
                    source_id=formula.id,
                    student_class=chapter.student_class,
                    chapter_number=chapter.chapter_number,
                    chapter_name=chapter.chapter_name,
                    text_chunk=text,
                    embedding=vec,
                ))
                total += 1
                time.sleep(0.1)

        db.commit()
        log.info(f"  ✅ Embedded {chapter.student_class} — {chapter.chapter_name} ({total} vectors so far)")

    log.info(f"✅ Force-embed complete! {total} vectors generated.")


def main():
    parser = argparse.ArgumentParser(description="TN Physics Ingestion Pipeline")
    parser.add_argument("--force-embed", action="store_true",
                        help="Re-generate Gemini embeddings for all existing chapters")
    args = parser.parse_args()

    log.info("🚀 TN Physics Ingestion Pipeline starting...")

    # Enable pgvector extension only if using PostgreSQL
    from sqlalchemy import text
    if "postgres" in str(engine.url):
        try:
            with engine.connect() as conn:
                conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
                conn.commit()
            log.info("✅ pgvector extension enabled.")
        except Exception as e:
            log.warning(f"Could not enable pgvector: {e}")
    else:
        log.info("ℹ️ SQLite detected — skipping pgvector extension.")

    # Ensure all tables exist
    Base.metadata.create_all(bind=engine)
    log.info("✅ Database tables created/verified.")

    can_embed = configure_gemini()

    db: Session = SessionLocal()
    total_chapters = 0

    try:
        if args.force_embed and can_embed:
            log.info("\n🔄 --force-embed: Re-generating embeddings for all existing chapters...")
            embed_existing_chapters(db)
        else:
            for student_class, file_paths in JSON_FILES.items():
                for file_path in file_paths:
                    if not file_path.exists():
                        log.warning(f"⚠️  File not found: {file_path}")
                        continue
                    log.info(f"\n📖 Loading Class {student_class}: {file_path.name}")
                    chapters_data = load_json(file_path)
                    for chapter_data in chapters_data:
                        ingest_chapter(db, chapter_data, can_embed, file_student_class=student_class)
                        total_chapters += 1
                        if can_embed:
                            time.sleep(0.3)

    finally:
        db.close()

    log.info(f"\n🎉 Ingestion complete! Total chapters processed: {total_chapters}")

if __name__ == "__main__":
    main()
