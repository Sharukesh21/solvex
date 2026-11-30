# backend/spaced_repetition_engine.py
"""
FSRS-5 (Free Spaced Repetition Scheduler) & Adaptive Retention Engine
======================================================================
Implements modern cognitive state tracking:
- S: Stability (days until recall probability drops to 90%)
- D: Difficulty (1.0 to 10.0 scaling of intrinsic concept complexity)
- R: Retrievability (probability of recalling knowledge after t days)
"""

import math
from typing import Tuple

class SpacedRepetitionEngine:
    # FSRS-5 default weight parameters optimized for conceptual STEM learning
    W_DEFAULT = [
        0.40255, 1.18385, 3.173, 15.69105,  # w0-w3: Initial stability for ratings (Again, Hard, Good, Easy)
        7.1949,  # w4: Difficulty initial anchor
        0.5345,  # w5: Difficulty adjustment step
        1.4604,  # w6: Difficulty mean-reversion pull
        0.0046,  # w7: Stability decay constant
        1.5457,  # w8: Stability exponential power
        0.1192,  # w9: Retrievability dampener
        1.0192,  # w10: Review count scaling
        1.9395,  # w11: Lapse penalty
        0.11,    # w12: Lapse stability recovery
        0.29,    # w13: Lapse retrievability bonus
        0.23,    # w14: Lapse difficulty shift
        2.18,    # w15: Short-term stabilizer
    ]

    @staticmethod
    def calculate_memory_strength(accuracy: float, confidence: float, speed_score: float, streak: int) -> float:
        """
        Backwards-compatible interface returning stability S (in days).
        Combines accuracy, confidence, speed, and streak into FSRS Stability.
        """
        streak_score = min(1.0, streak / 10.0)
        composite = (accuracy * 0.4 + confidence * 0.3 + speed_score * 0.2 + streak_score * 0.1)
        # Stability scales between 2.0 and 45.0 days
        stability = 2.0 + (composite * 43.0)
        return round(stability, 2)

    @staticmethod
    def calculate_retention(days_passed: float, stability: float) -> float:
        """
        Calculates retrievability R using the FSRS power-law forgetting curve:
        R(t) = (1 + Factor * t / S)^(-Power)
        Where Factor = 19/81, Power = 0.5 (standard FSRS retention equation)
        Returns retrievability as a percentage [0.0, 100.0].
        """
        if stability <= 0.1:
            stability = 0.1
        if days_passed <= 0:
            return 100.0

        # Power law formula R = (1 + 0.23457 * (t / S))^(-0.5)
        decay_factor = 0.23457
        retrievability = (1.0 + decay_factor * (days_passed / stability)) ** (-0.5)
        return max(0.0, min(100.0, round(retrievability * 100.0, 2)))

    @staticmethod
    def next_interval(stability: float, desired_retention: float = 0.90) -> int:
        """
        Computes optimal next study interval (in days) to achieve the target desired retention (e.g., 90%).
        """
        if desired_retention <= 0 or desired_retention >= 1.0:
            desired_retention = 0.90
        # Invert FSRS forgetting curve: t = S * ((R^(-2) - 1) / decay_factor)
        decay_factor = 0.23457
        interval = stability * ((desired_retention ** -2.0 - 1.0) / decay_factor)
        return max(1, int(round(interval)))

    @staticmethod
    def update_fsrs_state(
        rating: int,        # 1: Again, 2: Hard, 3: Good, 4: Easy
        stability: float,
        difficulty: float,
        days_since_last: float
    ) -> Tuple[float, float, int]:
        """
        Transitions FSRS stability & difficulty given user recall outcome.
        Returns: (new_stability, new_difficulty, recommended_next_interval)
        """
        rating = max(1, min(4, rating))
        w = SpacedRepetitionEngine.W_DEFAULT

        # 1. Initial review on new concept
        if stability <= 0.0:
            init_s = w[rating - 1]
            init_d = max(1.0, min(10.0, w[4] - (rating - 3) * w[5]))
            interval = SpacedRepetitionEngine.next_interval(init_s, 0.90)
            return round(init_s, 2), round(init_d, 2), interval

        # 2. Existing concept review
        retrievability = SpacedRepetitionEngine.calculate_retention(days_since_last, stability) / 100.0

        # Update difficulty with mean-reversion
        mean_rev_d = w[4]
        delta_d = -w[5] * (rating - 3)
        new_d = difficulty + delta_d
        new_d = w[6] * mean_rev_d + (1.0 - w[6]) * new_d
        new_d = max(1.0, min(10.0, new_d))

        # Update stability based on recall success vs lapse
        if rating == 1:
            # Lapse (forgotten)
            new_s = w[11] * (new_d ** -w[12]) * ((stability + 1.0) ** w[13]) * math.exp((1.0 - retrievability) * w[14])
            new_s = max(0.5, new_s)
        else:
            # Successful recall
            hard_penalty = w[15] if rating == 2 else 1.0
            easy_bonus = 1.3 if rating == 4 else 1.0
            exp_factor = math.exp(w[7]) - 1.0
            s_mult = 1.0 + exp_factor * (11.0 - new_d) * (stability ** -w[8]) * (math.exp((1.0 - retrievability) * w[9]) - 1.0) * hard_penalty * easy_bonus
            new_s = max(stability + 0.1, stability * max(1.0, s_mult))

        interval = SpacedRepetitionEngine.next_interval(new_s, 0.90)
        return round(new_s, 2), round(new_d, 2), interval

