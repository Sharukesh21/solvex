# backend/forgetting_engine.py
import math

class ForgettingEngine:
    @staticmethod
    def get_decay_predictions(memory_strength: float) -> dict:
        """
        Predicts how memory retention degrades over future time horizons.
        Uses Ebbinghaus curve values for 1, 3, 7, and 14 days.
        """
        predictions = {}
        for days in [1, 3, 7, 14]:
            retention = 100.0 * math.exp(-days / memory_strength)
            predictions[f"{days}_days"] = int(max(0, min(100, retention)))
        return predictions
