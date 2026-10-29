# backend/spaced_repetition_engine.py
import math

class SpacedRepetitionEngine:
    @staticmethod
    def calculate_memory_strength(accuracy: float, confidence: float, speed_score: float, streak: int) -> float:
        """
        Calculates user memory strength index for a topic based on multi-dimensional inputs.
        Formula: strength = (accuracy * 0.4 + confidence * 0.3 + speed_score * 0.2 + streak * 0.1)
        """
        streak_score = min(1.0, streak / 10.0)
        strength_index = (accuracy * 0.4 + confidence * 0.3 + speed_score * 0.2 + streak_score * 0.1)
        # S is the memory strength parameter (half-life in days). S scales from 2.0 to 30.0 days.
        S = 2.0 + (strength_index * 28.0)
        return S

    @staticmethod
    def calculate_retention(days_passed: float, memory_strength: float) -> float:
        """
        Calculates memory retention using Ebbinghaus Forgetting Curve formula: R = e^(-t/S)
        Returns retention as a percentage [0, 100].
        """
        if memory_strength <= 0:
            memory_strength = 2.0
        retention = 100.0 * math.exp(-days_passed / memory_strength)
        return max(0.0, min(100.0, retention))
