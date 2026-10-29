# backend/spaced_repetition.py
import math
from datetime import datetime, timedelta

class SpacedRepetitionSM2:
    @staticmethod
    def map_quality_score(is_correct: bool, seconds_taken: float, avg_speed: float) -> int:
        """
        Maps user answer correctness and solving speed to a 0-5 quality score (q).
        q = 5: perfect response, fast recall.
        q = 4: correct response after some hesitation.
        q = 3: correct response with serious difficulty.
        q = 2: incorrect response; where the correct one seemed easy to recall.
        q = 1: incorrect response; the correct one remembered.
        q = 0: complete blackout.
        """
        if not is_correct:
            if seconds_taken > 90:
                return 0  # Complete blackout / timed out
            elif seconds_taken > 45:
                return 1  # Incorrect, very confused
            else:
                return 2  # Incorrect, but fast (likely a careless slip or near-miss)
        else:
            if seconds_taken <= max(15.0, avg_speed):
                return 5  # Immediate perfect recall
            elif seconds_taken <= 45:
                return 4  # Correct with moderate hesitation
            else:
                return 3  # Correct with extreme hesitation / struggle

    @staticmethod
    def update_sm2_vars(q: int, repetitions: int, ease_factor: float, interval: int) -> tuple:
        """
        Implements the classic SuperMemo-2 (SM-2) algorithm updates.
        Returns: (new_repetitions, new_ease_factor, new_interval)
        """
        # Bounds check on input E-factor
        if ease_factor < 1.3:
            ease_factor = 1.3

        if q >= 3:
            if repetitions == 0:
                new_interval = 1
            elif repetitions == 1:
                new_interval = 6
            else:
                new_interval = int(math.ceil(interval * ease_factor))
            new_repetitions = repetitions + 1
        else:
            new_repetitions = 0
            new_interval = 1

        # Ease factor formula
        new_ease_factor = ease_factor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
        if new_ease_factor < 1.3:
            new_ease_factor = 1.3

        return new_repetitions, round(new_ease_factor, 2), new_interval

    @staticmethod
    def calculate_retention_score(days_passed: float, interval: int) -> float:
        """
        Calculates memory retention score (0-100) using exponential Ebbinghaus decay
        with the SM-2 interval as the half-life scaling factor.
        """
        if interval <= 0:
            interval = 1
        # Bounded exponential decay
        retention = 100.0 * math.exp(-days_passed / (interval * 1.2))
        return max(0.0, min(100.0, round(retention, 2)))

    @staticmethod
    def recalculate_spaced_repetition(username: str, users_db: dict) -> dict:
        """
        Processes SM-2 spaced repetition updates for all chapters in a user's profile.
        Simulates dynamic memory decay and recomputes revision schedules.
        """
        user_data = users_db.setdefault(username, {})
        stats = user_data.setdefault("stats", {})
        profile = stats.setdefault("cognitive_profile", {})
        tracker = profile.setdefault("revision_tracker", [])
        weakness_scores = profile.setdefault("weakness_scores", {})

        chapters = [
            "Electrostatics", "Current Electricity", "Magnetism", "Optics",
            "Modern Physics", "Atoms and Nuclei", "Electronic Devices", "EMI", "AC"
        ]
        importance_map = {
            "Electrostatics": 3, "Current Electricity": 2, "Magnetism": 2, "Optics": 4,
            "Modern Physics": 3, "Atoms and Nuclei": 2, "Electronic Devices": 1, "EMI": 3, "AC": 3
        }

        # Initialize missing chapters with standard SM-2 defaults
        for ch in chapters:
            if not any(r.get("chapter") == ch for r in tracker):
                tracker.append({
                    "chapter": ch,
                    "last_revised": (datetime.now() - timedelta(days=14)).isoformat(),
                    "repetitions": 0,
                    "ease_factor": 2.5,
                    "interval": 1,
                    "retention_score": 30.0,
                    "forgetting_risk": 70
                })

        for r in tracker:
            ch = r["chapter"]
            last_revised_dt = datetime.fromisoformat(r["last_revised"])
            days_passed = max(0.1, (datetime.now() - last_revised_dt).days)

            # Retrieve dynamic stats to feed quality scoring
            ch_weakness = weakness_scores.setdefault(ch, {
                "conceptual": 0, "numerical": 0, "memory": 0, "confidence": 0, "total_score": 0
            })
            speed_history = profile.setdefault("solving_speed_history", {}).setdefault(ch, [])
            avg_speed = sum(speed_history) / len(speed_history) if speed_history else 30.0

            # Derive an implied quality score based on weakness metrics
            conceptual_fail = ch_weakness.get("conceptual", 0) > 40
            memory_fail = ch_weakness.get("memory", 0) > 40
            is_correct = not (conceptual_fail or memory_fail)

            q = SpacedRepetitionSM2.map_quality_score(is_correct, avg_speed, avg_speed)

            # Pull current SM-2 states or assign default values
            reps = r.setdefault("repetitions", 0)
            ef = r.setdefault("ease_factor", 2.5)
            interval = r.setdefault("interval", 1)

            # Update variables using the SM-2 transition function
            new_reps, new_ef, new_interval = SpacedRepetitionSM2.update_sm2_vars(q, reps, ef, interval)
            r["repetitions"] = new_reps
            r["ease_factor"] = new_ef
            r["interval"] = new_interval

            # Compute actual memory retention decay
            ret = SpacedRepetitionSM2.calculate_retention_score(days_passed, new_interval)
            r["retention_score"] = int(ret)
            r["forgetting_risk"] = int(100 - ret)

            # Set revision warning states
            if r["forgetting_risk"] > 60:
                ch_weakness["memory"] = min(100, ch_weakness.get("memory", 0) + 15)

            # Update Priority calculation
            imp = importance_map.get(ch, 2)
            priority = (r["forgetting_risk"] * 1.5) + (ch_weakness.get("total_score", 0) * 1.2) + (imp * 10)
            r["priority_score"] = min(100, int(priority))

        # Re-sort tracker items based on calculated urgency priority
        profile["revision_tracker"] = sorted(tracker, key=lambda x: x.get("priority_score", 0), reverse=True)
        return users_db
