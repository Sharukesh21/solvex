class MistakeIntelligence:
    @staticmethod
    def identify_error_dna(seconds_taken: float, avg_speed: float, confidence: float, is_correct: bool) -> str:
        """
        Identifies the type of mistake made by the user based on time and confidence.
        """
        if is_correct:
            return ""
            
        if seconds_taken > avg_speed * 1.5:
            return "numerical"
        elif seconds_taken < avg_speed * 0.5 and confidence > 70:
            return "careless"
        else:
            return "conceptual"
