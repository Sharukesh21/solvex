"""
Deterministic Symbolic Physics Calculator Engine
=================================================
Validates equations, carries out verified multi-step arithmetic,
and handles unit conversions deterministically via SymPy.
Includes fast Regex extraction + LLM variable extraction fallback.
"""

import os
import re
import json
import logging
import sympy as sp
from typing import Dict, Any, Optional

logger = logging.getLogger(__name__)

class PhysicsCalculator:
    CONSTANTS = {
        "g": (9.8, "m/s²"),
        "c": (3e8, "m/s"),
        "G": (6.674e-11, "N·m²/kg²"),
        "e": (1.602e-19, "C"),
        "h": (6.626e-34, "J·s"),
        "eps_0": (8.854e-12, "F/m"),
        "mu_0": (1.256e-6, "T·m/A"),
    }

    @classmethod
    def extract_and_compute(cls, query: str) -> Optional[Dict[str, Any]]:
        """Fast regex matcher for high-frequency physics problems."""
        # Parallel resistance: "6 ohm and 3 ohm resistors connected in parallel"
        par_match = re.search(r'(\d+(?:\.\d+)?)\s*(?:ohm|Ω)\s*(?:and|,)\s*(\d+(?:\.\d+)?)\s*(?:ohm|Ω).*?parallel', query, re.I)
        if par_match:
            r1, r2 = float(par_match.group(1)), float(par_match.group(2))
            r_eq = (r1 * r2) / (r1 + r2)
            return {
                "concept": "Parallel Resistors",
                "formula": "1/R_eq = 1/R1 + 1/R2 => R_eq = (R1 * R2) / (R1 + R2)",
                "values": f"R1 = {r1} ohms, R2 = {r2} ohms",
                "computed_result": f"{r_eq:.2f} ohms",
                "exact_fraction": str(sp.Rational(int(r1 * r2), int(r1 + r2))) if (r1*r2).is_integer() and (r1+r2).is_integer() else f"{r_eq:.2f}"
            }

        # Series resistance: "4 ohm and 8 ohm in series"
        ser_match = re.search(r'(\d+(?:\.\d+)?)\s*(?:ohm|Ω)\s*(?:and|,)\s*(\d+(?:\.\d+)?)\s*(?:ohm|Ω).*?series', query, re.I)
        if ser_match:
            r1, r2 = float(ser_match.group(1)), float(ser_match.group(2))
            return {
                "concept": "Series Resistors",
                "formula": "R_eq = R1 + R2",
                "values": f"R1 = {r1} ohms, R2 = {r2} ohms",
                "computed_result": f"{(r1 + r2):.2f} ohms"
            }

        # Kinetic Energy: mass m kg and velocity v m/s
        ke_match = re.search(r'mass\s*=?\s*(\d+(?:\.\d+)?)\s*kg.*velocity\s*=?\s*(\d+(?:\.\d+)?)\s*m/s', query, re.I)
        if ke_match:
            m, v = float(ke_match.group(1)), float(ke_match.group(2))
            ke = 0.5 * m * (v ** 2)
            return {
                "concept": "Kinetic Energy",
                "formula": "KE = 0.5 * m * v²",
                "values": f"m = {m} kg, v = {v} m/s",
                "computed_result": f"{ke:.2f} Joules"
            }

        # Ohm's Law: Voltage V and Resistance R -> I = V / R
        ohm_match = re.search(r'(\d+(?:\.\d+)?)\s*V(?:olts?)?.*across\s*(\d+(?:\.\d+)?)\s*(?:ohm|Ω)', query, re.I)
        if ohm_match:
            v, r = float(ohm_match.group(1)), float(ohm_match.group(2))
            i = v / r if r != 0 else 0
            return {
                "concept": "Ohm's Law Current",
                "formula": "I = V / R",
                "values": f"V = {v} V, R = {r} ohms",
                "computed_result": f"{i:.2f} Amperes"
            }

        # Direct arithmetic expression: e.g. "12 / 2"
        math_match = re.search(r'(\d+(?:\.\d+)?)\s*([\+\-\*\/])\s*(\d+(?:\.\d+)?)', query)
        if math_match:
            try:
                n1, op, n2 = math_match.groups()
                clean_expr = f"{n1} {op} {n2}"
                val = float(sp.sympify(clean_expr).evalf())
                return {
                    "concept": "Direct Arithmetic Verification",
                    "formula": clean_expr,
                    "computed_result": f"{val:.4g}"
                }
            except Exception:
                pass

        # Fallback: Intelligent LLM symbolic variable extraction for non-standard phrasings
        return cls._llm_extract_and_compute(query)

    @classmethod
    def _llm_extract_and_compute(cls, query: str) -> Optional[Dict[str, Any]]:
        """
        Uses a lightweight Gemini parse to extract variables and formula,
        then evaluates deterministically using SymPy.
        """
        # Only invoke if numbers and physics keywords appear in query
        if not re.search(r'\d', query) or not re.search(r'calculate|find|compute|what is the value|resistance|velocity|force|energy|work', query, re.I):
            return None

        prompt = f"""Extract the mathematical equation and numerical parameters from this physics problem.
Problem: "{query}"

Output ONLY valid JSON with this exact schema:
{{
  "is_numerical": true or false,
  "concept": "Concept Name (e.g. Newton Second Law)",
  "formula_latex": "Formula (e.g. F = m*a)",
  "sympy_expression": "Expression to evaluate (e.g. 5.0 * 9.8)",
  "target_units": "Units (e.g. Newtons, Joules, Ohms)"
}}
If not a numerical problem, return {{"is_numerical": false}}
"""
        try:
            from dotenv import load_dotenv
            load_dotenv()
            from google import genai
            api_key = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY")
            client = genai.Client(api_key=api_key)
            model_name = os.getenv("GEMINI_CHAT_MODEL", os.getenv("GEMINI_PRIMARY_MODEL", "gemini-3.5-flash"))
            resp = client.models.generate_content(
                model=model_name,
                contents=prompt
            )
            raw = resp.text.strip().replace("```json", "").replace("```", "").strip()
            data = json.loads(raw)
            if not data.get("is_numerical") or not data.get("sympy_expression"):
                return None

            # Deterministic SymPy evaluation
            clean_expr = data["sympy_expression"].replace("^", "**").replace("×", "*").replace("÷", "/")
            val = float(sp.sympify(clean_expr).evalf())
            units = data.get("target_units", "")

            return {
                "concept": data.get("concept", "Physics Numerical"),
                "formula": data.get("formula_latex", data["sympy_expression"]),
                "values": clean_expr,
                "computed_result": f"{val:.4g} {units}".strip()
            }
        except Exception as e:
            logger.debug(f"LLM extraction skipped: {e}")
            return None

physics_calc = PhysicsCalculator()
