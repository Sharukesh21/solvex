class DashboardAI:
    @staticmethod
    def generate_dashboard_brief(user):
        stats = user.get("stats", {})
        accuracy = stats.get("accuracy", 0)
        streak = stats.get("streak", 0)
        weak_topics = user.get("weak_topics", [])

        brief = []

        if accuracy < 70 and accuracy > 0:
            brief.append("Your conceptual clarity needs attention.")
        
        if streak > 7:
            brief.append("Excellent consistency detected.")
            
        if weak_topics:
            brief.append(f"Focus on {weak_topics[0]}")
            
        if not brief:
            brief.append("All cognitive models are stable.")

        return brief
