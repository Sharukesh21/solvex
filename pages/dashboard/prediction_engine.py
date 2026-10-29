import numpy as np

class PredictionEngine:
    @staticmethod
    def predict_exam_score(user):
        stats = user.get("stats", {})
        accuracy = stats.get("accuracy", 0)
        streak = stats.get("streak", 0)
        study_time = stats.get("study_time", 0)

        prediction = (
            accuracy * 0.6
            + streak * 1.2
            + study_time * 0.3
        )
        return min(100, int(prediction))

    @staticmethod
    def burnout_risk(user):
        stats = user.get("stats", {})
        daily_hours = stats.get("daily_hours", 0)

        if daily_hours > 10:
            return "High"
        if daily_hours > 6:
            return "Moderate"
        return "Low"
