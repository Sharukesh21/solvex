"""
Mistake Intelligence & Error DNA Diagnostic Engine
===================================================
Classifies mistake types and provides targeted remediation advice:
- Careless slip (fast response, high confidence)
- Numerical calculation breakdown (excessive time, equation struggle)
- Deep conceptual gap (moderate time, low confidence)
- Reading / Unit comprehension error (dimensional unit confusion)
"""

from typing import Dict, Any, List

class MistakeIntelligence:
    ERROR_TYPES = ["careless", "numerical", "conceptual", "unit_dimension"]

    REMEDIATION_STRATEGIES = {
        "careless": {
            "title": "Speed Trap Warning",
            "advice": "You answered rapidly with high confidence. Slow down, re-read the boundary conditions and check for sign changes.",
            "action": "Highlight given variables and double-check before submission."
        },
        "numerical": {
            "title": "Mathematical / Algebraic Bottleneck",
            "advice": "You spent extensive time calculating. Work on breaking algebraic simplification into isolated stages before inserting decimal numbers.",
            "action": "Use scientific notation (powers of 10) and substitute values only in the final formula step."
        },
        "conceptual": {
            "title": "Core Physics Misconception",
            "advice": "The fundamental law or theorem wasn't applied correctly.",
            "action": "Review the concept derivation and practice 2 guided examples before trying numericals."
        },
        "unit_dimension": {
            "title": "Dimensional & SI Unit Slip",
            "advice": "Check unit prefixes (cm to m, μC to C, mA to A) before solving.",
            "action": "Always write SI units alongside each variable in your given list."
        }
    }

    @staticmethod
    def identify_error_dna(
        seconds_taken: float,
        avg_speed: float,
        confidence: float,
        is_correct: bool,
        error_context: str = ""
    ) -> str:
        """
        Identifies the type of mistake made by the user based on response dynamics and question context.
        """
        if is_correct:
            return ""

        context_lower = (error_context or "").lower()
        if any(unit_term in context_lower for unit_term in ["unit", "dimension", "prefix", "cm", "mm", "si unit"]):
            return "unit_dimension"

        if seconds_taken > avg_speed * 1.5:
            return "numerical"
        elif seconds_taken < avg_speed * 0.5 and confidence > 70:
            return "careless"
        else:
            return "conceptual"

    @staticmethod
    def get_diagnostic_remediation(error_dna: str) -> Dict[str, str]:
        """Returns structured teacher feedback for the diagnosed error type."""
        return MistakeIntelligence.REMEDIATION_STRATEGIES.get(
            error_dna,
            MistakeIntelligence.REMEDIATION_STRATEGIES["conceptual"]
        )

    @staticmethod
    def cluster_error_patterns(mistake_history: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Analyzes a student's mistake history to calculate top error frequencies.
        Returns percentage breakdown and targeted focus recommendation.
        """
        if not mistake_history:
            return {
                "total_mistakes": 0,
                "dominant_error": "None",
                "distribution": {},
                "recommendation": "Great accuracy! Keep up consistent daily problem solving."
            }

        counts: Dict[str, int] = {k: 0 for k in MistakeIntelligence.ERROR_TYPES}
        for item in mistake_history:
            dna = item.get("error_dna", "conceptual")
            if dna in counts:
                counts[dna] += 1
            else:
                counts["conceptual"] += 1

        total = len(mistake_history)
        distribution = {k: round((v / total) * 100, 1) for k, v in counts.items()}
        dominant = max(counts.items(), key=lambda x: x[1])[0]

        return {
            "total_mistakes": total,
            "dominant_error": dominant,
            "distribution": distribution,
            "remediation": MistakeIntelligence.get_diagnostic_remediation(dominant)
        }

