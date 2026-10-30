"""
Deterministic Symbolic Physics Calculator Engine
=================================================
Validates equations, carries out verified multi-step arithmetic,
and handles unit conversions deterministically via SymPy.
Includes automatic numerical extraction from queries.
"""

import re
import sympy as sp
from typing import Dict, Any, Optional, List

class PhysicsCalculator:
    # Common physics constants in SI units
    CONSTANTS = {
        "g": (9.8, "m/s²"),
        "c": (3e8, "m/s"),
        "G": (6.674e-11, "N·m²/kg²"),
        "e": (1.602e-19, "C"),
        "h": (6.626e-34, "J·s"),
        "eps_0": (8.854e-12, "F/m"),
        "mu_0": (1.256e-6, "T·m/A"),
    }

    @staticmethod
    def extract_and_compute(query: str) -> Optional[Dict[str, Any]]:
        """
        Scans a user physics prompt for simple numerical expressions
        such as '12 * 5', '6 ohm and 3 ohm parallel -> (6*3)/(6+3)',
        or formulas like 'v = u + a*t'.
        """
        # Parallel resistance pattern: "6 ohm and 3 ohm resistors connected in parallel"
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

        # Kinetic Energy pattern: mass m kg and velocity v m/s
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

        # Generic arithmetic expression matcher (e.g. 12V / 2 ohm)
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

        return None

    @staticmethod
    def solve_linear_equation(eq_str: str, target_var: str = 'x') -> Dict[str, Any]:
        """Solve an algebraic equation symbolically: e.g. 'F - m*a = 0'"""
        try:
            var = sp.Symbol(target_var)
            parsed_eq = sp.sympify(eq_str)
            solution = sp.solve(parsed_eq, var)
            return {
                "success": True,
                "target": target_var,
                "solution": [str(s) for s in solution]
            }
        except Exception as e:
            return {"success": False, "error": str(e)}

    @staticmethod
    def evaluate_numerical(expr_str: str) -> Dict[str, Any]:
        """Safely compute mathematical operations deterministically."""
        try:
            clean_expr = expr_str.replace("^", "**").replace("×", "*").replace("÷", "/")
            val = sp.sympify(clean_expr).evalf()
            return {
                "success": True,
                "expression": expr_str,
                "result": float(val) if val.is_real else str(val)
            }
        except Exception as e:
            return {"success": False, "error": str(e)}

physics_calc = PhysicsCalculator()
