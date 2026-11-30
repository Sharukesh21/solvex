"""
NEET & JEE Main Score & Percentile Prediction Engine
=====================================================
Combines:
1. Historical chapter weightages from 10-year question paper distributions
2. Student Bayesian Knowledge Tracing (BKT) concept mastery probabilities
3. FSRS-5 memory retrievability decay penalties
"""

from typing import Dict, Any, List

# Historical mark distribution & question count averages (NEET: 180 marks total, JEE Main: 100 marks Physics total)
EXAM_WEIGHTAGES = {
    "NEET": {
        "total_marks": 180,
        "chapters": {
            "Electrostatics": {"marks": 16, "weight": 0.088},
            "Current Electricity": {"marks": 16, "weight": 0.088},
            "Magnetism": {"marks": 12, "weight": 0.066},
            "EMI": {"marks": 8, "weight": 0.044},
            "AC": {"marks": 8, "weight": 0.044},
            "Optics": {"marks": 20, "weight": 0.111},
            "Modern Physics": {"marks": 16, "weight": 0.088},
            "Atoms and Nuclei": {"marks": 12, "weight": 0.066},
            "Electronic Devices": {"marks": 12, "weight": 0.066},
            "Mechanics": {"marks": 36, "weight": 0.200},
            "Thermodynamics": {"marks": 12, "weight": 0.066},
            "Oscillations and Waves": {"marks": 12, "weight": 0.066},
        }
    },
    "JEE_MAIN": {
        "total_marks": 100,
        "chapters": {
            "Electrostatics": {"marks": 8, "weight": 0.08},
            "Current Electricity": {"marks": 8, "weight": 0.08},
            "Magnetism": {"marks": 8, "weight": 0.08},
            "EMI": {"marks": 4, "weight": 0.04},
            "AC": {"marks": 4, "weight": 0.04},
            "Optics": {"marks": 12, "weight": 0.12},
            "Modern Physics": {"marks": 12, "weight": 0.12},
            "Atoms and Nuclei": {"marks": 8, "weight": 0.08},
            "Electronic Devices": {"marks": 4, "weight": 0.04},
            "Mechanics": {"marks": 20, "weight": 0.20},
            "Thermodynamics": {"marks": 8, "weight": 0.08},
            "Oscillations and Waves": {"marks": 4, "weight": 0.04},
        }
    }
}

class ExamPredictionEngine:
    @staticmethod
    def calculate_exam_readiness(
        target_exam: str,
        chapter_mastery: Dict[str, float],   # BKT mastery score per chapter [0.0 - 1.0]
        chapter_retention: Dict[str, float]  # FSRS retrievability score per chapter [0 - 100]
    ) -> Dict[str, Any]:
        exam = EXAM_WEIGHTAGES.get(target_exam.upper(), EXAM_WEIGHTAGES["NEET"])
        total_marks = exam["total_marks"]
        chapter_specs = exam["chapters"]

        predicted_marks = 0.0
        chapter_breakdown = []
        high_yield_recommendations = []

        for ch_name, spec in chapter_specs.items():
            ch_marks = spec["marks"]
            # Default mastery to 0.45 if student hasn't practiced yet
            bkt_score = chapter_mastery.get(ch_name, 0.45)
            # Default retention to 80% if not yet scheduled
            retention_pct = chapter_retention.get(ch_name, 80.0) / 100.0

            # Effective expected accuracy considering memory decay
            effective_acc = bkt_score * (0.85 + 0.15 * retention_pct)
            expected_mark = ch_marks * effective_acc
            lost_mark = ch_marks - expected_mark

            predicted_marks += expected_mark

            chapter_breakdown.append({
                "chapter": ch_name,
                "total_marks": ch_marks,
                "expected_marks": round(expected_mark, 1),
                "mastery_pct": int(bkt_score * 100),
                "retention_pct": int(retention_pct * 100),
                "marks_opportunity": round(lost_mark, 1)
            })

            # High yield ROI recommendations
            if lost_mark >= 4.0:
                high_yield_recommendations.append({
                    "chapter": ch_name,
                    "marks_to_gain": round(lost_mark, 1),
                    "study_effort_hours": round(lost_mark * 0.75, 1),
                    "urgency": "CRITICAL" if lost_mark > 8.0 else "RECOMMENDED"
                })

        # Calculate estimated national percentile using calibrated sigmoid curve
        percentage = (predicted_marks / total_marks) * 100
        if target_exam.upper() == "NEET":
            # Calibrated percentile mapping for NEET Physics
            if percentage >= 90:
                percentile = 99.2 + (percentage - 90) * 0.08
            elif percentage >= 75:
                percentile = 95.0 + (percentage - 75) * 0.28
            elif percentage >= 50:
                percentile = 80.0 + (percentage - 50) * 0.60
            else:
                percentile = max(10.0, percentage * 1.6)
        else:
            # JEE Main calibrated percentile mapping
            if percentage >= 85:
                percentile = 99.0 + (percentage - 85) * 0.06
            elif percentage >= 60:
                percentile = 92.0 + (percentage - 60) * 0.28
            elif percentage >= 40:
                percentile = 75.0 + (percentage - 40) * 0.85
            else:
                percentile = max(10.0, percentage * 1.8)

        high_yield_recommendations.sort(key=lambda x: x["marks_to_gain"], reverse=True)

        return {
            "target_exam": target_exam.upper(),
            "total_marks": total_marks,
            "predicted_score": round(predicted_marks, 1),
            "predicted_percentile": round(min(99.99, percentile), 2),
            "readiness_index": round(percentage, 1),
            "chapter_breakdown": sorted(chapter_breakdown, key=lambda x: x["marks_opportunity"], reverse=True),
            "high_yield_recommendations": high_yield_recommendations[:4]
        }
