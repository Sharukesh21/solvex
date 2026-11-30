"""
Unified Student Intelligence Engine
===================================
Consolidates:
  - Adaptive difficulty scaling (AdaptiveEngine)
  - Misconception & Error DNA tracking (MistakeIntelligence)
  - Spaced repetition & Ebbinghaus retention prediction (ForgettingEngine)
  - Cognitive learning profiles & Student Digital Twin (MemoryEngine)
"""

import math
import logging
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from backend.ai.knowledge_graph import physics_knowledge_graph

log = logging.getLogger(__name__)


class StudentIntelligenceEngine:
    DIFFICULTY_LEVELS = ["Easy", "Medium", "Hard", "Expert"]

    @classmethod
    def analyze_learning_step(
        cls,
        user_profile: Dict[str, Any],
        chapter_name: str,
        is_correct: bool,
        seconds_taken: float,
        avg_speed: float = 45.0,
        confidence: float = 70.0,
        student_text: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Processes a single student learning interaction and returns updated
        mastery, adaptive difficulty recommendation, retention probability,
        and diagnosed misconceptions.
        """
        # 1. Error DNA diagnosis
        error_dna = ""
        misconception_info = None

        if not is_correct:
            if seconds_taken > avg_speed * 1.5:
                error_dna = "numerical_calculation"
            elif seconds_taken < avg_speed * 0.5 and confidence > 70:
                error_dna = "careless_rush"
            else:
                error_dna = "conceptual_misunderstanding"

            # Check knowledge graph for conceptual misconception
            if student_text:
                misconception_info = physics_knowledge_graph.diagnose_misconception(student_text)

        # 2. Adaptive difficulty adjustment
        curr_diff = user_profile.get("current_difficulty", "Medium")
        if curr_diff not in cls.DIFFICULTY_LEVELS:
            curr_diff = "Medium"
        curr_idx = cls.DIFFICULTY_LEVELS.index(curr_diff)

        consec_correct = user_profile.get("consecutive_correct", 0)
        consec_wrong = user_profile.get("consecutive_wrong", 0)

        if is_correct:
            consec_correct += 1
            consec_wrong = 0
            if consec_correct >= 2 and curr_idx < len(cls.DIFFICULTY_LEVELS) - 1:
                curr_diff = cls.DIFFICULTY_LEVELS[curr_idx + 1]
                consec_correct = 0
        else:
            consec_wrong += 1
            consec_correct = 0
            if consec_wrong >= 1 and curr_idx > 0:
                curr_diff = cls.DIFFICULTY_LEVELS[curr_idx - 1]
                consec_wrong = 0

        # 3. Dynamic concept mastery update
        mastery_map = user_profile.setdefault("concept_mastery", {})
        current_mastery = mastery_map.get(chapter_name, 50.0)

        if is_correct:
            delta = 10.0 if curr_diff in ["Hard", "Expert"] else 5.0
            current_mastery = min(100.0, current_mastery + delta)
        else:
            delta = 8.0 if error_dna == "conceptual_misunderstanding" else 4.0
            current_mastery = max(0.0, current_mastery - delta)

        mastery_map[chapter_name] = round(current_mastery, 1)

        # 4. Forgetting curve predictions (Ebbinghaus decay)
        # Memory strength scales with concept mastery (days to decay to 36.8%)
        memory_strength = max(1.0, current_mastery / 10.0)
        retention_predictions = {}
        for days in [1, 3, 7, 14]:
            retention = 100.0 * math.exp(-days / memory_strength)
            retention_predictions[f"{days}_days"] = int(max(0, min(100, retention)))

        # 5. Compile updated learning DNA snapshot
        update_result = {
            "chapter_name": chapter_name,
            "concept_mastery": current_mastery,
            "recommended_difficulty": curr_diff,
            "error_dna": error_dna,
            "misconception_detected": misconception_info,
            "retention_predictions": retention_predictions,
            "exam_readiness_score": int(min(100, current_mastery * 0.85 + (consec_correct * 3))),
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }

        # Update profile state
        user_profile["current_difficulty"] = curr_diff
        user_profile["consecutive_correct"] = consec_correct
        user_profile["consecutive_wrong"] = consec_wrong

        return update_result


student_intelligence = StudentIntelligenceEngine()
