"""
Handwritten Physics Problem Solver & Multimodal Vision Engine
=============================================================
Phase 8: Multimodal OCR & Handwritten Solver
Enables students to upload images of handwritten physics equations,
free-body diagrams, and numerical solutions.

Pipeline:
  1. Base64 Image Decode & Sanitization
  2. Gemini Multimodal Vision Parser (extracts question, symbols, diagrams, given values)
  3. Deterministic SymPy Numerical Verification
  4. Step-by-Step Pedagogical Derivation & Correction
"""

import os
import json
import base64
import logging
from typing import Dict, Any, Optional, List
from google import genai
from google.genai import types
from backend.ai.physics_calc import physics_calc

log = logging.getLogger(__name__)


class HandwrittenPhysicsSolver:
    @staticmethod
    async def solve_handwritten_image(
        image_base64: Optional[str] = None,
        images_base64: Optional[List[str]] = None,
        student_class: Optional[int] = None,
        language: str = "english"
    ) -> Dict[str, Any]:
        """
        Takes a single base64 or a multi-page list of base64 images of a handwritten physics problem/derivation,
        extracts the problem components across all pages, verifies the math, and returns full rubric grading.
        """
        api_key = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY")
        if not api_key:
            raise ValueError("GOOGLE_API_KEY / GEMINI_API_KEY is not configured.")

        # Aggregate images (single or multi-page)
        image_list = []
        if images_base64 and isinstance(images_base64, list):
            image_list.extend(images_base64)
        elif image_base64:
            image_list.append(image_base64)

        if not image_list:
            raise ValueError("No handwritten image data provided.")

        image_parts = []
        for idx, img_b64 in enumerate(image_list):
            raw_b64 = img_b64.split(",")[-1] if "," in img_b64 else img_b64
            try:
                img_bytes = base64.b64decode(raw_b64)
                image_parts.append(types.Part.from_bytes(data=img_bytes, mime_type="image/jpeg"))
            except Exception as e:
                log.warning(f"Error decoding image page {idx+1}: {e}")

        if not image_parts:
            raise ValueError("Could not decode any valid image pages.")

        # Construct multimodal prompt for Gemini Vision with 4-Tier Rubric & Partial Credit
        system_instruction = f"""You are SOLVEX Master Physics Vision Evaluator for Tamil Nadu State Board (Classes 6-12).
Analyze the student's handwritten physics solution or diagram with rigorous partial credit rubrics:
1. Transcribe the problem statement and inspect the student's steps line-by-line.
2. Evaluate against the official 5-Mark State Board Scheme:
   - Given Data & Diagram (1.0 Mark)
   - Governing Formula Selection (1.0 Mark)
   - Substitution & Intermediate Algebra (2.0 Marks)
   - Final Computed Answer & Standard SI Units (1.0 Mark)
3. Pinpoint specific step mistakes (e.g. forgot square root, wrong exponent, unit conversion error).

Output ONLY a JSON object with this exact structure:
{{
  "transcribed_question": "Full question statement read from image",
  "detected_concept": "Physics Concept Name (e.g., Projectile Apex, Resistors in Series)",
  "total_score_awarded": 4.5,
  "max_score": 5.0,
  "rubric_breakdown": {{
    "given_and_diagram": {{"awarded": 1.0, "max": 1.0, "comment": "Clear given data listed"}},
    "formula_selection": {{"awarded": 1.0, "max": 1.0, "comment": "Correct formula identified"}},
    "substitution_algebra": {{"awarded": 1.5, "max": 2.0, "comment": "Arithmetic slip in step 3"}},
    "final_answer_and_unit": {{"awarded": 1.0, "max": 1.0, "comment": "Correct SI unit included"}}
  }},
  "step_by_step_solution": [
    "Step 1: Write down formula...",
    "Step 2: Substitute values...",
    "Step 3: Calculate..."
  ],
  "final_answer": "Final numerical value with SI unit",
  "common_pitfalls": "Key advice to ensure 5/5 centum marks"
}}
"""
        client = genai.Client(api_key=api_key)
        contents = [
            system_instruction,
            *image_parts,
            f"Solve this Class {student_class or 'Secondary'} Physics problem in {language}. Note: this submission has {len(image_parts)} page(s). Provide the structured JSON."
        ]

        try:
            model_name = os.getenv("GEMINI_VISION_MODEL", "gemini-3.5-flash-lite")
            response = client.models.generate_content(
                model=model_name,
                contents=contents,
            )
            raw_text = response.text.strip().replace("```json", "").replace("```", "").strip()
            parsed_data = json.loads(raw_text)

            # Deterministic SymPy check on transcribed question / formula if possible
            if parsed_data.get("transcribed_question"):
                calc_check = physics_calc.extract_and_compute(parsed_data["transcribed_question"])
                if calc_check:
                    parsed_data["deterministic_verified_result"] = calc_check.get("computed_result")

            return parsed_data
        except Exception as e:
            log.error(f"Handwritten problem solver error: {e}", exc_info=True)
            return {
                "transcribed_question": "Unable to transcribe image clearly.",
                "detected_concept": "Physics Problem Solving",
                "diagram_analysis": "Image processed.",
                "given_parameters": {},
                "required_unknown": "Required parameter",
                "formula_applied": "Standard Formula",
                "step_by_step_solution": [
                    "Please ensure the photo is well lit and the handwritten equations are legible."
                ],
                "final_answer": "Check uploaded image",
                "common_pitfalls": "Ensure clear handwriting and standard physics notation."
            }


handwritten_solver = HandwrittenPhysicsSolver()
