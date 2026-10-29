# backend/event_listeners.py
from backend.event_broker import EventBroker, EventTypes
from backend.gamification_engine import GamificationEngine
from utils.state import mark_dirty

def handle_boss_defeated(data: dict):
    """
    Decoupled listener triggered upon a boss victory.
    Updates game records, awards 1,000 XP, and advances relevant quests.
    """
    username = data["username"]
    users_db = data["users_db"]
    
    # 1. Update Game Profile Stats
    users_db = GamificationEngine.initialize_gamification(username, users_db)
    gamify = users_db[username]["stats"]["gamification"]
    gamify["boss_battles_won"] = gamify.get("boss_battles_won", 0) + 1
    
    # 2. Award Boss Win XP (Synchronously)
    GamificationEngine.add_xp(username, users_db, 1000, "boss_win")
    
    # 3. Increment daily quest progress
    GamificationEngine.progress_quest(username, users_db, "q3", 1)
    
    # Mark state dirty to trigger DB commit
    mark_dirty()

def handle_quiz_completed(data: dict):
    """
    Decoupled listener triggered when a spaced practice session or quiz completes.
    Recalculates mastery level, awards score-scaled XP, and advances quests.
    """
    username = data["username"]
    users_db = data["users_db"]
    chapter = data["chapter"]
    score = data["score"] # 0 - 100
    
    # 1. Award XP scaled by answer precision & chapter difficulty
    GamificationEngine.add_xp(username, users_db, int(score * 3), "quiz_completion", chapter)
    
    # 2. Advance "Solve Physics Questions" quest
    GamificationEngine.progress_quest(username, users_db, "q1", 5)
    
    # Mark state dirty to trigger DB commit
    mark_dirty()

def handle_revision_completed(data: dict):
    """
    Decoupled listener triggered when a student marks a chapter as revised in their planner.
    Awards 100 XP and marks daily revision quest progress.
    """
    username = data["username"]
    users_db = data["users_db"]
    chapter = data["chapter"]
    
    # 1. Award 100 XP for structured revision
    GamificationEngine.add_xp(username, users_db, 100, "revision", chapter)
    
    # 2. Advance quest
    GamificationEngine.progress_quest(username, users_db, "q1", 1)
    
    # Mark state dirty to trigger DB commit
    mark_dirty()

def register_listeners():
    """
    Centralized router that wires up event subscriptions at system initialization.
    Call this function once when the API or Streamlit process boots.
    """
    EventBroker.subscribe(EventTypes.BOSS_DEFEATED, handle_boss_defeated)
    EventBroker.subscribe(EventTypes.QUIZ_COMPLETED, handle_quiz_completed)
    EventBroker.subscribe(EventTypes.REVISION_COMPLETED, handle_revision_completed)
