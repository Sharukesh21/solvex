"""
Patch backend/ai/rag_pipeline.py:
1. Replace the strict closed-book guardrail with a soft fallback that lets Gemini
   answer even when RAG finds no chunks (fixes 'what is physics' type queries).
2. Already done in previous session: answer None-guard.
"""
import re

path = "backend/ai/rag_pipeline.py"
with open(path, "r", encoding="utf-8") as f:
    content = f.read()

# ------------------------------------------------------------------
# FIX 1: Replace strict "Out of Syllabus" block with soft RAG fallback
# ------------------------------------------------------------------
OLD_GUARDRAIL = '''    # Step 1b: Strict Grounding Check (Closed-Book Guardrail)
    if not context_data["context"] or context_data["retrieved"] == 0:
        return {
            "answer": "⚠️ **Out of Syllabus Notice**:\\n\\nThis concept is not found in your provided Tamil Nadu State Board Physics curriculum. SOLVEX operates under strict syllabus grounding and cannot answer questions outside your textbook chapters. Please ask a question related to Classes 6 through 12 physics.",
            "sources": [],
            "mode": mode,
            "student_class": student_class,
            "retrieved_chunks": 0,
        }'''

NEW_GUARDRAIL = '''    # Step 1b: Soft Grounding — if RAG finds no chunks, let Gemini answer anyway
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
        }'''

if OLD_GUARDRAIL in content:
    content = content.replace(OLD_GUARDRAIL, NEW_GUARDRAIL)
    print("SUCCESS: replaced strict guardrail with soft fallback")
else:
    # Try normalizing line endings
    content_lf = content.replace("\r\n", "\n")
    old_lf = OLD_GUARDRAIL.replace("\r\n", "\n")
    if old_lf in content_lf:
        content_lf = content_lf.replace(old_lf, NEW_GUARDRAIL)
        content = content_lf
        print("SUCCESS (after LF normalization): replaced strict guardrail")
    else:
        print("WARNING: OLD_GUARDRAIL not found — checking context around 'Step 1b'")
        idx = content.find("Step 1b:")
        print(repr(content[idx-4:idx+300]))

with open(path, "w", encoding="utf-8") as f:
    f.write(content)

print("Patch script complete.")
