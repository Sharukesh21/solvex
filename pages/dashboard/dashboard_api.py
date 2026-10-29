class DashboardAI:
    @staticmethod
    def get_focus_score(user):
        stats = user.get("stats", {})
        study_time = stats.get("study_time", 0)
        quizzes = stats.get("quiz_attempts", 0)

        # Basic formula to start with
        score = min(100, int((study_time * 0.4) + (quizzes * 3)))
        return score
