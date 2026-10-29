# utils/state.py
import streamlit as st
import uuid
from backend.db_engine import load_users, save_users

class AppState:
    """
    Enterprise-grade State Manager for PhysicsAI.
    Encapsulates namespaced variables (user, ui, ai, battle, cache, db)
    with strict typing, validation, and transparent flat synchronization.
    """
    
    @staticmethod
    def initialize():
        """Initializes namespaced schemas inside Streamlit's session_state proxy."""
        # 1. User Identity Namespace
        if "user" not in st.session_state:
            st.session_state.user = {
                "logged_in": False,
                "username": "",
                "xp": 0,
                "coins": 0,
                "rank": "Beginner"
            }
            
        # 2. UI Navigation & Aesthetics Namespace
        if "ui" not in st.session_state:
            st.session_state.ui = {
                "current_view": "dashboard",
                "focus_mode": False,
                "sidebar_open": True,
                "theme": "dark"
            }
            
        # 3. AI Cognitive Mentorship Namespace
        if "ai" not in st.session_state:
            st.session_state.ai = {
                "messages": [],
                "personality": "Friendly Mentor",
                "chat_id": str(uuid.uuid4()),
                "selected_chapter": "Electrostatics",
                "attempt_count": 0,
                "hint_level": 0,
                "last_behavior_alert": None
            }
            
        # 4. PvP Competitive Battle Namespace
        if "battle" not in st.session_state:
            st.session_state.battle = {
                "status": "lobby",
                "opponent": None,
                "qs": [],
                "round": 0,
                "scores": {"user": 0, "opponent": 0}
            }
            
        # 5. Volatile Frontend File/Image Cache Namespace
        if "cache" not in st.session_state:
            st.session_state.cache = {
                "vision_data": None,
                "doc_data": None
            }
            
        # 6. Database & Transactional State Namespace
        if "db" not in st.session_state:
            st.session_state.db = {
                "users_db": None,
                "dirty": False
            }
            
        # Run standard flat synchronization on startup
        AppState.sync_namespaces_to_flat()

    @staticmethod
    def sync_namespaces_to_flat():
        """Bridges namespaced data back to flat session state keys for 100% backwards-compatibility."""
        # Flat state is the primary source of truth for UI interactions.
        # If flat state exists, update namespace. If not, seed from namespace.
        def sync(flat_key, namespace, ns_key):
            if flat_key in st.session_state:
                st.session_state[namespace][ns_key] = st.session_state[flat_key]
            else:
                st.session_state[flat_key] = st.session_state[namespace][ns_key]

        sync("logged_in", "user", "logged_in")
        sync("username", "user", "username")
        
        sync("current_view", "ui", "current_view")
        
        sync("personality", "ai", "personality")
        sync("messages", "ai", "messages")
        sync("chat_id", "ai", "chat_id")
        sync("selected_chapter", "ai", "selected_chapter")
        sync("attempt_count", "ai", "attempt_count")
        sync("hint_level", "ai", "hint_level")
        sync("last_behavior_alert", "ai", "last_behavior_alert")
        
        sync("battle_status", "battle", "status")
        sync("opponent", "battle", "opponent")
        sync("battle_qs", "battle", "qs")
        sync("battle_round", "battle", "round")
        sync("battle_scores", "battle", "scores")
        
        sync("users_db", "db", "users_db")
        sync("db_dirty", "db", "dirty")

    # ── User Getters / Setters ──
    @property
    def user(self):
        return st.session_state.user

    @property
    def logged_in(self):
        return st.session_state.user["logged_in"]
        
    @logged_in.setter
    def logged_in(self, val: bool):
        st.session_state.user["logged_in"] = val
        st.session_state["logged_in"] = val

    @property
    def username(self):
        return st.session_state.user["username"]
        
    @username.setter
    def username(self, val: str):
        st.session_state.user["username"] = val
        st.session_state["username"] = val

    # ── UI Getters / Setters ──
    @property
    def ui(self):
        return st.session_state.ui

    @property
    def current_view(self):
        return st.session_state.ui["current_view"]
        
    @current_view.setter
    def current_view(self, val: str):
        allowed = [
            "dashboard", "chat", "learn", "lab_view", "mock_test", 
            "planner", "battle", "leaderboard", "store", 
            "analytics", "export", "roadmap", "vision", "document_ai", 
            "pvp_arena", "digital_twin"
        ]
        # Validate central state transitions
        if val in allowed:
            st.session_state.ui["current_view"] = val
            st.session_state["current_view"] = val

    # ── AI Getters / Setters ──
    @property
    def ai(self):
        return st.session_state.ai

    @property
    def messages(self):
        return st.session_state.ai["messages"]
        
    @messages.setter
    def messages(self, val: list):
        st.session_state.ai["messages"] = val
        st.session_state["messages"] = val

    @property
    def personality(self):
        return st.session_state.ai["personality"]
        
    @personality.setter
    def personality(self, val: str):
        st.session_state.ai["personality"] = val
        st.session_state["personality"] = val

    # ── Battle Getters / Setters ──
    @property
    def battle(self):
        return st.session_state.battle

    # ── Cache Getters / Setters ──
    @property
    def cache(self):
        return st.session_state.cache

# ── Global API Functions (Maintained for backward compatibility) ──

def init_session_state():
    """Initializes and synchronizes the namespaced structured state manager."""
    AppState.initialize()
    if st.session_state.db["users_db"] is None:
        st.session_state.db["users_db"] = load_users()
        st.session_state["users_db"] = st.session_state.db["users_db"]

def get_users():
    """Retrieves in-memory database of all registered users."""
    if "db" not in st.session_state or st.session_state.db["users_db"] is None:
        init_session_state()
    return st.session_state.db["users_db"]

def mark_dirty():
    """Flags in-memory state mutations as requiring transactional disk commits."""
    st.session_state.db["dirty"] = True
    st.session_state["db_dirty"] = True

def commit_db():
    """Saves any dirty namespaced user profiles back to persistent SQLite/JSON."""
    if st.session_state.get("db_dirty", False) and st.session_state.db["users_db"] is not None:
        save_users(st.session_state.db["users_db"])
        st.session_state.db["dirty"] = False
        st.session_state["db_dirty"] = False
