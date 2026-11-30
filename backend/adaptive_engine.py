"""
Adaptive Learning & Bayesian Knowledge Tracing (BKT) Engine
============================================================
Calculates probability of student concept mastery:
- P(L0): Prior mastery probability
- P(T): Transition probability (learning from practice)
- P(G): Guess probability (getting it right by chance)
- P(S): Slip probability (knowing it, but making a careless error)
"""

from typing import Dict, Any

class AdaptiveEngine:
    LEVELS = ["Easy", "Medium", "Hard", "Expert"]
    
    # Standard cognitive science parameters for STEM problem solving
    DEFAULT_BKT_PARAMS = {
        "p_init": 0.25,        # Prior probability of knowing concept
        "p_transit": 0.15,     # Probability of learning concept after attempting
        "p_guess": 0.20,       # Probability of guessing right on a 4-choice MCQ
        "p_slip": 0.10,        # Probability of making a careless mistake despite knowing
    }

    @staticmethod
    def calculate_bkt_mastery(
        p_known: float,
        is_correct: bool,
        p_transit: float = 0.15,
        p_guess: float = 0.20,
        p_slip: float = 0.10,
    ) -> float:
        """
        Bayesian Knowledge Tracing (BKT) Bayesian update step.
        Returns: updated posterior P(L_t) bounded in [0.01, 0.99]
        """
        p_known = max(0.01, min(0.99, p_known))

        if is_correct:
            # Bayes theorem: P(L | correct)
            numerator = p_known * (1.0 - p_slip)
            denominator = numerator + (1.0 - p_known) * p_guess
        else:
            # Bayes theorem: P(L | incorrect)
            numerator = p_known * p_slip
            denominator = numerator + (1.0 - p_known) * (1.0 - p_guess)

        if denominator <= 0:
            p_posterior = p_known
        else:
            p_posterior = numerator / denominator

        # Knowledge transition step: student might have learned from the attempt
        p_next = p_posterior + (1.0 - p_posterior) * p_transit
        return max(0.01, min(0.99, round(p_next, 4)))

    @staticmethod
    def get_difficulty_from_mastery(p_mastery: float) -> str:
        """Translates continuous BKT mastery probability into adaptive question difficulty."""
        if p_mastery < 0.35:
            return "Easy"
        elif p_mastery < 0.65:
            return "Medium"
        elif p_mastery < 0.85:
            return "Hard"
        else:
            return "Expert"

    @staticmethod
    def determine_difficulty(quiz_state: dict, is_correct: bool) -> None:
        """
        Updates both streak counters and continuous BKT mastery inside quiz_state.
        Maintains backwards compatibility with existing frontend expectations.
        """
        current = quiz_state.get("current_difficulty", "Medium")
        if current not in AdaptiveEngine.LEVELS:
            current = "Medium"
        curr_idx = AdaptiveEngine.LEVELS.index(current)
        
        quiz_state.setdefault("consecutive_correct", 0)
        quiz_state.setdefault("consecutive_wrong", 0)

        # 1. Update Continuous Bayesian Knowledge Tracing score
        p_mastery = quiz_state.get("bkt_mastery", AdaptiveEngine.DEFAULT_BKT_PARAMS["p_init"])
        updated_mastery = AdaptiveEngine.calculate_bkt_mastery(
            p_known=p_mastery,
            is_correct=is_correct,
            p_transit=AdaptiveEngine.DEFAULT_BKT_PARAMS["p_transit"],
            p_guess=AdaptiveEngine.DEFAULT_BKT_PARAMS["p_guess"],
            p_slip=AdaptiveEngine.DEFAULT_BKT_PARAMS["p_slip"]
        )
        quiz_state["bkt_mastery"] = updated_mastery
        
        # 2. Update Streak & Ladder Mechanics
        if is_correct:
            quiz_state["consecutive_correct"] += 1
            quiz_state["consecutive_wrong"] = 0
            if (quiz_state["consecutive_correct"] >= 2 or updated_mastery > 0.70) and curr_idx < len(AdaptiveEngine.LEVELS) - 1:
                quiz_state["current_difficulty"] = AdaptiveEngine.LEVELS[curr_idx + 1]
                quiz_state["consecutive_correct"] = 0
        else:
            quiz_state["consecutive_wrong"] += 1
            quiz_state["consecutive_correct"] = 0
            if (quiz_state["consecutive_wrong"] >= 1 or updated_mastery < 0.30) and curr_idx > 0:
                quiz_state["current_difficulty"] = AdaptiveEngine.LEVELS[curr_idx - 1]
                quiz_state["consecutive_wrong"] = 0

