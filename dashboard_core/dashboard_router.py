class DashboardRouter:
    @staticmethod
    def get_active_widgets(user):
        widgets = []
        widgets.append("hero")
        widgets.append("analytics")
        widgets.append("focus")
        widgets.append("command_center")

        stats = user.get("stats", {})
        accuracy = stats.get("accuracy", 0)
        streak = stats.get("streak", 0)

        if accuracy < 70 and accuracy > 0:
            widgets.append("weak_topic_alert")

        if streak > 5:
            widgets.append("streak_bonus")
            
        widgets.append("retention_heatmap")
        return widgets
