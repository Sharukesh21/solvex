import datetime

LEVEL_THRESHOLDS = [0, 500, 1500, 3500, 7000, 15000, 30000, 60000, 100000, 250000]
LEVEL_TITLES = ["Beginner", "Formula Explorer", "Physics Warrior", "Problem Crusher", "Concept Master", "Rank Hunter", "Physics Titan", "Quantum Legend", "Einstein Rank", "God Tier"]

RANK_TIERS = [
    {"name": "Bronze", "min_xp": 0, "color": "#CD7F32"},
    {"name": "Silver", "min_xp": 5000, "color": "#C0C0C0"},
    {"name": "Gold", "min_xp": 15000, "color": "#FFD700"},
    {"name": "Platinum", "min_xp": 40000, "color": "#E5E4E2"},
    {"name": "Diamond", "min_xp": 80000, "color": "#b9f2ff"},
    {"name": "Titan", "min_xp": 200000, "color": "#FF3131"}
]

class GamificationEngine:
    @staticmethod
    def initialize_gamification(username, users_db):
        """Initializes the core gamification stats for a user."""
        user = users_db.setdefault(username, {})
        stats = user.setdefault("stats", {})
        if "gamification" not in stats:
            stats["gamification"] = {
                "xp": stats.get("xp", 0), # migrate old xp
                "coins": stats.get("coins", 0),
                "gems": 0,
                "level": 1,
                "level_title": "Beginner",
                "rank_tier": "Bronze",
                "achievements": [],
                "daily_quests": [],
                "last_quest_gen_date": "",
                "boss_battles_won": 0,
                "accuracy_streak": 0,
                "max_accuracy_streak": 0
            }
        return users_db

    @staticmethod
    def add_xp(username, users_db, base_xp, action_type, chapter=None):
        """
        The Smart XP Engine.
        Applies emotional & weakness multipliers to base XP.
        Handles leveling up and rank progression dynamically.
        """
        users_db = GamificationEngine.initialize_gamification(username, users_db)
        gamify = users_db[username]["stats"]["gamification"]
        profile = users_db[username]["stats"].get("cognitive_profile", {})
        
        # SMART XP MULTIPLIERS
        multiplier = 1.0
        details = []
        
        # Weakness Bonus (attacking a feared chapter yields 2x XP)
        if chapter:
            weakness = profile.get("weakness_scores", {}).get(chapter, {}).get("total_score", 0)
            if weakness > 60:
                multiplier += 1.0
                details.append("Weakness Master Bonus (+100%)")
                
        # Accuracy Streak Bonus (Combo System)
        if gamify.get("accuracy_streak", 0) >= 3:
            multiplier += 0.5
            details.append("Combo Streak Bonus (+50%)")
            
        final_xp = int(base_xp * multiplier)
        gamify["xp"] += final_xp
        gamify["coins"] += int(final_xp * 0.1)
        
        # Level Up Logic
        old_level = gamify["level"]
        new_level = 1
        for idx, thresh in enumerate(LEVEL_THRESHOLDS):
            if gamify["xp"] >= thresh:
                new_level = idx + 1
        
        leveled_up = False
        if new_level > old_level:
            gamify["level"] = new_level
            gamify["level_title"] = LEVEL_TITLES[min(new_level-1, len(LEVEL_TITLES)-1)]
            gamify["gems"] += 5
            leveled_up = True
            
        # Rank Tier Update
        for tier in reversed(RANK_TIERS):
            if gamify["xp"] >= tier["min_xp"]:
                gamify["rank_tier"] = tier["name"]
                break
                
        GamificationEngine.check_achievements(username, users_db)
        return users_db, {"earned": final_xp, "details": details, "leveled_up": leveled_up, "new_level": gamify["level"], "new_title": gamify["level_title"]}

    @staticmethod
    def update_accuracy_streak(username, users_db, is_correct):
        """Updates the consecutive combo tracker."""
        users_db = GamificationEngine.initialize_gamification(username, users_db)
        gamify = users_db[username]["stats"]["gamification"]
        if is_correct:
            gamify["accuracy_streak"] = gamify.get("accuracy_streak", 0) + 1
            if gamify["accuracy_streak"] > gamify.get("max_accuracy_streak", 0):
                gamify["max_accuracy_streak"] = gamify["accuracy_streak"]
        else:
            gamify["accuracy_streak"] = 0
        return users_db

    @staticmethod
    def check_achievements(username, users_db):
        """
        Achievement Engine. Unlocks Badges based on consistency, 
        performance, and hidden triggers.
        """
        gamify = users_db[username]["stats"]["gamification"]
        stats = users_db[username]["stats"]
        achievements = gamify.get("achievements", [])
        new_unlocks = []
        
        unlocked_names = [a["name"] for a in achievements]
        
        # Consistency Achievements
        if stats.get("streak", 0) >= 7 and "7-Day Streak" not in unlocked_names:
            achievements.append({"name": "7-Day Streak", "rarity": "Rare", "desc": "Study 7 days consistently", "date": datetime.datetime.now().isoformat()})
            new_unlocks.append("7-Day Streak")
            gamify["gems"] += 10
            
        if stats.get("streak", 0) >= 30 and "Iron Discipline" not in unlocked_names:
            achievements.append({"name": "Iron Discipline", "rarity": "Epic", "desc": "30-day streak", "date": datetime.datetime.now().isoformat()})
            new_unlocks.append("Iron Discipline")
            gamify["gems"] += 50
            
        # Performance Achievements
        if gamify.get("max_accuracy_streak", 0) >= 10 and "Untouchable" not in unlocked_names:
            achievements.append({"name": "Untouchable", "rarity": "Legendary", "desc": "10 correct answers in a row", "date": datetime.datetime.now().isoformat()})
            new_unlocks.append("Untouchable")
            gamify["gems"] += 100
            
        if gamify.get("boss_battles_won", 0) >= 1 and "Boss Slayer" not in unlocked_names:
            achievements.append({"name": "Boss Slayer", "rarity": "Rare", "desc": "Defeat your first AI Boss", "date": datetime.datetime.now().isoformat()})
            new_unlocks.append("Boss Slayer")
            gamify["gems"] += 15

        gamify["achievements"] = achievements
        return users_db, new_unlocks

    @staticmethod
    def generate_daily_quests(username, users_db):
        """Generates engaging daily quests to drive retention."""
        users_db = GamificationEngine.initialize_gamification(username, users_db)
        gamify = users_db[username]["stats"]["gamification"]
        today = datetime.datetime.now().date().isoformat()
        
        if gamify.get("last_quest_gen_date") != today:
            quests = [
                {"id": "q1", "desc": "Solve 5 Physics Questions", "target": 5, "progress": 0, "xp_reward": 150, "completed": False},
                {"id": "q2", "desc": "Maintain a 3x Combo Streak", "target": 3, "progress": 0, "xp_reward": 200, "completed": False},
                {"id": "q3", "desc": "Survive an AI Boss Battle", "target": 1, "progress": 0, "xp_reward": 500, "completed": False}
            ]
            gamify["daily_quests"] = quests
            gamify["last_quest_gen_date"] = today
            
        return users_db

    @staticmethod
    def progress_quest(username, users_db, quest_id, amount=1):
        """Increments a daily quest and grants XP if completed."""
        gamify = users_db[username]["stats"]["gamification"]
        quests = gamify.get("daily_quests", [])
        
        for q in quests:
            if q["id"] == quest_id and not q["completed"]:
                q["progress"] += amount
                if q["progress"] >= q["target"]:
                    q["completed"] = True
                    # Grant XP instantly
                    users_db, _ = GamificationEngine.add_xp(username, users_db, q["xp_reward"], "quest_completion")
        return users_db

    @staticmethod
    def get_boss_data(chapter):
        """AI Boss Generation System."""
        bosses = {
            "Electrostatics": {"name": "Coulomb The Absolute", "max_hp": 100, "type": "Electric", "color": "#32D6FF"},
            "Current Electricity": {"name": "Ohm's Vengeance", "max_hp": 150, "type": "Resistive", "color": "#FFD700"},
            "Electromagnetic Waves": {"name": "Maxwell's Ghost", "max_hp": 200, "type": "Radiant", "color": "#A06BFF"},
            "Optics": {"name": "Newton's Prism", "max_hp": 180, "type": "Light", "color": "#FF3131"}
        }
        return bosses.get(chapter, {"name": f"The Phantom of {chapter}", "max_hp": 100, "type": "Unknown", "color": "#FF3131"})
