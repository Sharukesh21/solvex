"""
Multi-Agent Socratic Debate & Proactive Interrupter Engine (Classes 6 to 12)
=============================================================================
Coordinates dynamic debate dialogue between historical physics giants
tailored across all syllabus levels (Class 6 introductory concepts through Class 12 modern physics).
"""

import os
import json
import logging
from typing import Dict, Any, List
from fastapi import APIRouter
from pydantic import BaseModel

logger = logging.getLogger(__name__)
debate_router = APIRouter(prefix="/socratic", tags=["Multi-Agent Socratic Debate"])

DEBATE_PERSONAS = {
    "classical": {
        "name": "Sir Isaac Newton",
        "avatar": "🍎",
        "title": "Father of Classical Mechanics",
        "premise": "Deterministic forces, geometric optics, universal laws of motion."
    },
    "modern": {
        "name": "Albert Einstein",
        "avatar": "🌌",
        "title": "Father of General Relativity",
        "premise": "Spacetime curvature, mass-energy equivalence, photon quanta."
    },
    "electromagnetic": {
        "name": "Michael Faraday",
        "avatar": "🧲",
        "title": "Pioneer of Electromagnetism",
        "premise": "Lines of magnetic force, electromagnetic induction, motor principles."
    },
    "galileo": {
        "name": "Galileo Galilei",
        "avatar": "🔭",
        "title": "Father of Observational Science",
        "premise": "Empirical observation, kinematics, pendulums, uniform acceleration."
    }
}

class DebateRequest(BaseModel):
    concept: str = ""
    student_question: str
    student_class: int = 10

class DefenseEvaluationRequest(BaseModel):
    concept: str = ""
    socratic_challenge: str = ""
    student_defense: str = ""
    student_class: int = 10

@debate_router.post("/evaluate-defense")
async def evaluate_student_defense(req: DefenseEvaluationRequest):
    """
    Evaluates the student's defense against the Socratic challenge using AI or physics rubric.
    Returns scientific score, critique, and concept mastery badge.
    """
    defense = req.student_defense.strip()
    concept = req.concept.strip() or "Physics Foundations"
    challenge = req.socratic_challenge.strip()
    
    score = 75
    critique = "Good attempt! You demonstrated reasonable scientific reasoning."
    badge = "Curious Thinker"
    
    # Keyword & reasoning depth checks
    key_terms = ["energy", "momentum", "conservation", "field", "charge", "molecule", "force", "gravity", "wave", "atom", "quantum", "entropy", "frequency"]
    matches = sum(1 for term in key_terms if term in defense.lower())
    
    if len(defense.split()) >= 15:
        score += 10
    if matches >= 2:
        score += 15
        badge = "Rigorous Theorist"
    elif matches >= 1:
        score += 5
        badge = "Analytical Mind"
        
    score = min(100, score)
    
    # Try Gemini AI evaluation if available
    api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    if api_key:
        try:
            from google import genai
            client = genai.Client(api_key=api_key)
            prompt = f"""
            You are a physics professor evaluating a student's answer to a Socratic thought experiment.
            Topic: {concept}
            Socratic Challenge: {challenge}
            Student Defense: {defense}
            
            Evaluate the student's physics reasoning in 2-3 sentences. Award a score between 60 and 100.
            Return JSON format: {{"score": number, "critique": "string", "badge": "string"}}
            """
            response = client.models.generate_content(
                model=os.getenv("GEMINI_PRIMARY_MODEL", "gemini-2.5-flash"),
                contents=prompt,
            )
            raw = response.text.strip().replace("```json", "").replace("```", "").strip()
            data = json.loads(raw)
            return data
        except Exception as e:
            logger.warning(f"Gemini defense evaluation fallback: {e}")
            
    return {
        "score": score,
        "critique": f"Your hypothesis regarding '{concept}' highlights key principles. Consider how conservation laws enforce this behavior under boundary conditions.",
        "badge": badge
    }


@debate_router.post("/debate-summary")
async def generate_debate_summary(req: DebateRequest):
    """
    Returns an orchestrated debate dynamically tailored to ANY question across Classes 6–12.
    """
    question = req.student_question.strip() or "Why does gravity attract objects without touching them?"
    concept = req.concept.strip()
    s_class = req.student_class or 10

    # Attempt dynamic LLM generation if GEMINI_API_KEY is configured
    api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    if api_key:
        try:
            import google.generativeai as genai
            genai.configure(api_key=api_key)
            model = genai.GenerativeModel("gemini-1.5-flash")
            
            prompt = f"""
You are an orchestrator of a lively Socratic physics debate for a Tamil Nadu State Board student in Class {s_class}.
The student asked the following physics question:
"{question}"

Generate a 3-part debate dialogue in valid JSON format with keys:
"concept": 2-4 word topic title,
"dialogue": array of 3 objects, each having:
  - "speaker": Persona 1 (e.g. Galileo Galilei, Sir Isaac Newton, Michael Faraday, Archimedes, or Lord Kelvin),
  - "avatar": emoji,
  - "statement": Argument explaining the question based on their physical framework in simple, intuitive terms suitable for Class {s_class} (2-3 sentences),
  - "speaker": Persona 2 (e.g. Albert Einstein, Niels Bohr, James Clerk Maxwell, or Robert Hooke),
  - "avatar": emoji,
  - "statement": Counter-perspective or deeper physical insight (2-3 sentences),
  - "speaker": "Socratic Synthesis",
  - "avatar": "⚖️",
  - "statement": A thought-provoking conceptual challenge question back to the student.

Output raw JSON only without markdown code fences.
"""
            resp = model.generate_content(prompt)
            clean_text = resp.text.strip().replace("```json", "").replace("```", "").strip()
            data = json.loads(clean_text)
            if "dialogue" in data and len(data["dialogue"]) == 3:
                return data
        except Exception as e:
            logger.warning(f"Dynamic LLM debate generation error: {e}. Using deterministic semantic synthesizer.")

    # Multi-class semantic fallback covering Class 6 to 12
    q_lower = question.lower()
    
    # Class 6-8: Sound & Acoustic Waves
    if any(k in q_lower for k in ["sound", "echo", "frequency", "vibration", "loudness", "pitch", "noise", "ear"]):
        return {
            "concept": "Acoustics & Mechanical Waves",
            "student_question": question,
            "dialogue": [
                {
                    "speaker": "Galileo Galilei",
                    "avatar": "🔭",
                    "statement": f"Observing your question '{question}': Sound is mechanical movement! By scraping a chisel along a brass plate, I noticed sound is produced solely by rapid mechanical vibrations in matter that compress the adjacent air."
                },
                {
                    "speaker": "Lord Rayleigh",
                    "avatar": "🌊",
                    "statement": f"Galileo is right that vibrations cause it, but sound is specifically a longitudinal pressure wave governed by the elastic modulus and density of the medium (v = √(B/ρ)). In a true vacuum, no sound can ever propagate!"
                },
                {
                    "speaker": "Socratic Synthesis",
                    "avatar": "⚖️",
                    "statement": "Scholar: If a colossal supernova explodes in deep outer space with massive energy, would astronauts on the space station hear a roaring boom? Why or why not?"
                }
            ]
        }

    # Class 6-8: Magnetism & Simple Compass
    elif any(k in q_lower for k in ["magnet", "magnetic", "pole", "compass", "attract", "repel", "lodestone"]):
        return {
            "concept": "Magnetism & Magnetic Field Lines",
            "student_question": question,
            "dialogue": [
                {
                    "speaker": "William Gilbert",
                    "avatar": "🧭",
                    "statement": f"Examining '{question}': The entire Earth itself is a gigantic bar magnet! That is why a suspended lodestone always aligns along the North-South axis. Like poles invariably repel, whereas unlike poles attract."
                },
                {
                    "speaker": "Michael Faraday",
                    "avatar": "🧲",
                    "statement": f"Gilbert charted the compass, but I proved that magnetism creates continuous physical lines of force filling the surrounding space! Moving electric charges generate magnetic fields, and changing magnetic fields generate electric currents."
                },
                {
                    "speaker": "Socratic Synthesis",
                    "avatar": "⚖️",
                    "statement": "Scholar: If you cut a bar magnet in half right through the center, do you end up with an isolated single North pole and South pole? What actually happens?"
                }
            ]
        }

    # Class 6-9: Motion, Friction, Speed & Newton's Laws
    elif any(k in q_lower for k in ["motion", "friction", "speed", "velocity", "force", "inertia", "acceleration", "push", "pull"]):
        return {
            "concept": "Forces, Friction & Laws of Motion",
            "student_question": question,
            "dialogue": [
                {
                    "speaker": "Galileo Galilei",
                    "avatar": "🔭",
                    "statement": f"Regarding '{question}': In the absence of external resistance, a moving object continues moving forever without any push needed! Friction is merely an opposing resistive force between contacting surfaces."
                },
                {
                    "speaker": "Sir Isaac Newton",
                    "avatar": "🍎",
                    "statement": f"Galileo discovered inertia, and I formulated its universal law: F = m · a. If you apply a net unbalanced force, the body accelerates directly in proportion to the force and inversely to its mass."
                },
                {
                    "speaker": "Socratic Synthesis",
                    "avatar": "⚖️",
                    "statement": "Scholar: When a horse pulls a cart forward, Newton's Third Law says the cart pulls back on the horse with equal and opposite force. Why does the cart move at all?"
                }
            ]
        }

    # Class 6-10: Light, Mirrors, Lenses, Reflection & Refraction
    elif any(k in q_lower for k in ["light", "mirror", "lens", "shadow", "reflection", "refraction", "prism", "focal"]):
        return {
            "concept": "Ray Optics & Behavior of Light",
            "student_question": question,
            "dialogue": [
                {
                    "speaker": "Sir Isaac Newton",
                    "avatar": "🍎",
                    "statement": f"Contemplating '{question}': Light travels along straight ray paths (rectilinear propagation) as discrete corpuscles. When white light passes through a glass prism, each color bends at its own angle, revealing its constituent spectrum."
                },
                {
                    "speaker": "Christiaan Huygens",
                    "avatar": "🌊",
                    "statement": f"Rays are merely the normals to propagating wave-fronts! Light is a wave that slows down in denser optical mediums, which naturally causes the beam to bend toward the normal according to Snell's law."
                },
                {
                    "speaker": "Socratic Synthesis",
                    "avatar": "⚖️",
                    "statement": "Scholar: When you look down into a clear swimming pool, why does the bottom appear much shallower than its real depth?"
                }
            ]
        }

    # Class 6-12: Electricity & Circuits
    elif any(k in q_lower for k in ["resistor", "current", "voltage", "circuit", "semiconductor", "electricity", "battery"]):
        return {
            "concept": "Electrodynamics & Charge Carrier Transport",
            "student_question": question,
            "dialogue": [
                {
                    "speaker": "Georg Simon Ohm",
                    "avatar": "🔋",
                    "statement": f"When addressing '{question}', we observe that potential difference across a conductor drives electric current in direct proportion to voltage: V = I · R. Resistance measures the collision of charges within the lattice."
                },
                {
                    "speaker": "Michael Faraday",
                    "avatar": "🧲",
                    "statement": f"Ohm's relationship is macroscopic, but electric energy is transferred via electromagnetic fields surrounding the wire, not merely fluid flowing inside! Fields propagate energy at nearly the speed of light."
                },
                {
                    "speaker": "Socratic Synthesis",
                    "avatar": "⚖️",
                    "statement": "Scholar: Since electrons drift inside copper wires at less than 1 millimeter per second, why does a light bulb across a stadium glow instantaneously the millisecond you toggle the switch?"
                }
            ]
        }

    # Class 7-11: Heat, Temperature & Thermodynamics
    elif any(k in q_lower for k in ["heat", "temperature", "entropy", "expansion", "conduction", "convection", "cooling"]):
        return {
            "concept": "Heat, Thermal Energy & Thermodynamics",
            "student_question": question,
            "dialogue": [
                {
                    "speaker": "Lord Kelvin",
                    "avatar": "🔥",
                    "statement": f"Regarding '{question}': Heat is the thermal kinetic motion of molecules. Absolute zero is the fundamental limit where all molecular kinetic energy reaches its minimum possible state."
                },
                {
                    "speaker": "Ludwig Boltzmann",
                    "avatar": "🎲",
                    "statement": f"Thermal energy always disperses spontaneously from hot to cold because disordered states are statistically far more probable than ordered arrangements. Entropy S = k ln W."
                },
                {
                    "speaker": "Socratic Synthesis",
                    "avatar": "⚖️",
                    "statement": "Scholar: Why does hot soup in a bowl cool down rapidly, but cold soup at room temperature never spontaneously absorbs heat from the air to boil itself?"
                }
            ]
        }

    # Default Universal Physics Synthesis
    else:
        return {
            "concept": f"Foundational Physics Inquiry (Class {s_class})",
            "student_question": question,
            "dialogue": [
                {
                    "speaker": "Galileo Galilei",
                    "avatar": "🔭",
                    "statement": f"Regarding your question '{question}': In natural philosophy, we must never rely on authority alone, but measure with mathematics and empirical observation to understand how the physical world operates."
                },
                {
                    "speaker": "Albert Einstein",
                    "avatar": "🌌",
                    "statement": f"Galileo is right, yet our physical intuition must always be ready to transcend everyday experience. Behind '{question}' lies the beauty of universal conservation laws that govern the cosmos."
                },
                {
                    "speaker": "Socratic Synthesis",
                    "avatar": "⚖️",
                    "statement": f"Scholar: In thinking about '{question}', what fundamental conservation law (energy, momentum, or charge) do you think is active here?"
                }
            ]
        }
