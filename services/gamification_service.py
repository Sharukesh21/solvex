# services/gamification_service.py
import streamlit as st
from datetime import datetime
from utils.state import get_users, mark_dirty

RANKS = {
    "Beginner": {"xp": 0, "color": "#888888", "mentor": "Friendly Mentor"},
    "Scholar": {"xp": 500, "color": "#32D6FF", "mentor": "Exam Coach"},
    "Achiever": {"xp": 2000, "color": "#FFD700", "mentor": "Problem Solver"},
    "Master": {"xp": 5000, "color": "#A06BFF", "mentor": "IIT Strategist"},
    "Legend": {"xp": 10000, "color": "#FF4B4B", "mentor": "Quantum Master AI"}
}

class GamificationService:
    @staticmethod
    def sync_user_streak(username):
        users = get_users()
        if username not in users: return
        stats = users[username].setdefault("stats", {})
        today = str(datetime.now().date())
        if stats.get("last_active") != today:
            if stats.get("last_active"):
                last_date = datetime.strptime(stats["last_active"], "%Y-%m-%d").date()
                if (datetime.now().date() - last_date).days == 1:
                    stats["streak"] = stats.get("streak", 1) + 1
                else:
                    stats["streak"] = 1
            else:
                stats["streak"] = 1
            stats["last_active"] = today
            mark_dirty()

    @staticmethod
    def get_rank_info(xp):
        current = "Beginner"
        for rank, data in RANKS.items():
            if xp >= data["xp"]: current = rank
        
        r_list = list(RANKS.keys())
        idx = r_list.index(current)
        if idx < len(r_list) - 1:
            next_r = r_list[idx+1]
            threshold = RANKS[next_r]["xp"]
            prev_threshold = RANKS[current]["xp"]
            progress = (xp - prev_threshold) / (threshold - prev_threshold)
            return current, next_r, min(progress, 1.0)
        return current, None, 1.0

    @staticmethod
    def add_xp(amount, username):
        users = get_users()
        if username not in users: return
        stats = users[username]["stats"]
        old_xp = stats.get("xp", 0)
        new_xp = old_xp + amount
        stats["xp"] = new_xp
        stats["coins"] = stats.get("coins", 0) + (amount // 2)
        stats["level"] = (new_xp // 500) + 1
        
        old_rank, _, _ = GamificationService.get_rank_info(old_xp)
        new_rank, _, _ = GamificationService.get_rank_info(new_xp)
        if old_rank != new_rank:
            st.toast(f"🏆 Rank Up! You are now a {new_rank}!", icon="🎉")
        mark_dirty()

    @staticmethod
    def buy_item(name, price, username):
        users = get_users()
        if username not in users: return False
        stats = users[username]["stats"]
        if stats.get("coins", 0) >= price:
            stats["coins"] -= price
            stats.setdefault("inventory", []).append(name)
            mark_dirty()
            return True
        return False

    @staticmethod
    def get_leaderboard():
        users = get_users()
        board = []
        for u, data in users.items():
            board.append({
                "User": u, 
                "XP": data["stats"].get("xp", 0), 
                "Level": data["stats"].get("level", 1)
            })
        return sorted(board, key=lambda x: x["XP"], reverse=True)
