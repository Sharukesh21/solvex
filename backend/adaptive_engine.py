class AdaptiveEngine:
    LEVELS = ["Easy", "Medium", "Hard", "Expert"]
    
    @staticmethod
    def determine_difficulty(quiz_state: dict, is_correct: bool) -> None:
        """
        Updates the difficulty level inside quiz_state based on consecutive correct or wrong answers.
        """
        current = quiz_state.get("current_difficulty", "Medium")
        if current not in AdaptiveEngine.LEVELS:
            current = "Medium"
        curr_idx = AdaptiveEngine.LEVELS.index(current)
        
        quiz_state.setdefault("consecutive_correct", 0)
        quiz_state.setdefault("consecutive_wrong", 0)
        
        if is_correct:
            quiz_state["consecutive_correct"] += 1
            quiz_state["consecutive_wrong"] = 0
            if quiz_state["consecutive_correct"] >= 2 and curr_idx < len(AdaptiveEngine.LEVELS) - 1:
                quiz_state["current_difficulty"] = AdaptiveEngine.LEVELS[curr_idx + 1]
                quiz_state["consecutive_correct"] = 0
        else:
            quiz_state["consecutive_wrong"] += 1
            quiz_state["consecutive_correct"] = 0
            if quiz_state["consecutive_wrong"] >= 1 and curr_idx > 0:
                quiz_state["current_difficulty"] = AdaptiveEngine.LEVELS[curr_idx - 1]
                quiz_state["consecutive_wrong"] = 0
