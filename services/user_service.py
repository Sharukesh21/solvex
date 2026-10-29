# services/user_service.py
import logging
from datetime import datetime
from utils.state import get_users, mark_dirty
from services.gamification_service import GamificationService

class UserService:
    @staticmethod
    def update_quiz_score(username, ch, score, accuracy):
        users = get_users()
        stats = users.get(username, {}).setdefault("stats", {})
        stats.setdefault("quiz_scores", {}).setdefault(ch, []).append(score)
        stats.setdefault("quiz_history", []).append({"date": str(datetime.now()), "topic": ch, "accuracy": accuracy})
        mark_dirty()

    @staticmethod
    def get_exam_readiness(username):
        users = get_users()
        stats = users.get(username, {}).get("stats", {})
        scores = stats.get("quiz_scores", {})
        if not scores: return 0
        avg_m = sum([sum(s)/len(s) for s in scores.values() if s]) / len(scores)
        return min(int(avg_m * 0.8 + stats.get("streak", 1) * 2), 100)

    @staticmethod
    def log_study_time(username, duration_minutes):
        try:
            users = get_users()
            stats = users.get(username, {}).setdefault("stats", {})
            today = str(datetime.now().date())
            logs = stats.setdefault("study_logs", [])
            found = False
            for log in logs:
                if log["date"] == today:
                    log["duration"] += duration_minutes
                    found = True
                    break
            if not found:
                logs.append({"date": today, "duration": duration_minutes})
            mark_dirty()
        except Exception as e:
            logging.exception(f"Failed to log study time for {duration_minutes} minutes")

    @staticmethod
    def mark_topic_completed(username, ch_name, topic):
        try:
            users = get_users()
            stats = users.get(username, {}).setdefault("stats", {})
            completed = stats.setdefault("completed_topics", {})
            ch_completed = completed.setdefault(ch_name, [])
            if topic not in ch_completed:
                ch_completed.append(topic)
                GamificationService.add_xp(50, username)
            mark_dirty()
        except Exception as e:
            logging.exception(f"Failed to mark topic {topic} completed in chapter {ch_name}")

    @staticmethod
    def get_daily_mission(username):
        return "Complete the Electrostatics Quiz with >80% accuracy."

    @staticmethod
    def save_chat_history(username, chat_id, messages):
        if not messages: return
        users = get_users()
        if username not in users: return
        history = users[username].setdefault("history", [])
        found = False
        filtered_messages = [m for m in messages if "image" not in m]
        for c in history:
            if c["id"] == chat_id:
                c["messages"] = filtered_messages
                found = True
                break
        if not found:
            history.insert(0, {"id": chat_id, "messages": filtered_messages})
        mark_dirty()

    @staticmethod
    def detect_weak_topics(stats):
        weak = []
        scores = stats.get("quiz_scores", {})
        for topic, vals in scores.items():
            if not vals: continue
            avg = sum(vals) / len(vals)
            if avg < 60: weak.append(topic)
        return weak

    @staticmethod
    def get_daily_targets(weak_topics, days_left):
        targets = ["Review one high-weightage formula", "Solve 5 PYQs from any chapter"]
        if weak_topics: targets.append(f"Focus session on {weak_topics[0]}")
        if days_left < 30: targets.append("Take a timed 10-question mock test")
        else: targets.append("Deep dive into one conceptual derivation")
        return targets

    @staticmethod
    def log_activity(username, activity):
        try:
            users = get_users()
            stats = users.get(username, {}).setdefault("stats", {})
            history = stats.setdefault("activity_log", [])
            history.insert(0, {"time": str(datetime.now()), "text": activity})
            if len(history) > 10: history.pop()
            mark_dirty()
        except Exception as e:
            logging.exception(f"Failed to log activity: {activity}")
